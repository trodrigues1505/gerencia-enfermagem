/* ============================================================================
   Leva venda/confiança — demo, LGPD, backup, diretoria, TV, resumo e indicadores.
   Sem migration: configurações desta leva ficam neste aparelho (localStorage).
   Nenhuma tela agregada daqui mostra nome de paciente.
   ============================================================================ */
(function () {
  var h = React.createElement;
  var CFG_KEY = "ge_venda_cfg_v1";
  var PADRAO = {
    demo: true,
    contatoPrivacidade: "",
    retencao: "A definir pelo controlador. Enquanto não houver prazo aprovado, não apagar automaticamente.",
    backupAtivo: false,
    backupIntervaloMin: 30,
    ultimoBackup: null,
    ultimoBackupErro: "",
    onboarding: {}
  };
  var GRAV = {
    emergencia: { rotulo: "Emergência", simbolo: "●", cor: "#991b1b", fundo: "#fee2e2", borda: "#fca5a5" },
    urgencia: { rotulo: "Urgência", simbolo: "▲", cor: "#854d0e", fundo: "#fef9c3", borda: "#fde047" },
    menor_gravidade: { rotulo: "Menor gravidade", simbolo: "■", cor: "#14532d", fundo: "#dcfce7", borda: "#86efac" },
    agendamento: { rotulo: "Agendamento", simbolo: "◆", cor: "#334155", fundo: "#f1f5f9", borda: "#cbd5e1" },
    andamento_cor: { rotulo: "Em andamento", simbolo: "▶", cor: "#92400e", fundo: "#fef3c7", borda: "#fcd34d" },
    finalizado_cor: { rotulo: "Finalizado", simbolo: "✓", cor: "#581c87", fundo: "#f3e8ff", borda: "#d8b4fe" },
    retorno: { rotulo: "Retorno", simbolo: "↩", cor: "#831843", fundo: "#fdf2f8", borda: "#f9a8d4" }
  };
  var DICIONARIO = [
    ["Remoções no período", "Linhas da planilha cuja data de solicitação cai no período.", "Total de linhas do período (n). CROSS + outras = total."],
    ["Saídas de ambulância", "Linhas com data e horário de saída preenchidos.", "Numerador: saídas. Denominador de leitura: linhas do período; o cartão mostra os dois."],
    ["Dentro da meta", "Finalização da CROSS → saída dentro da meta cadastrada para a gravidade vigente na solicitação.", "Só remoções avaliadas: gravidade + finalização + saída + meta aplicável. Mostra dentro de avaliadas."],
    ["Tempo total (mediana)", "Solicitação à CROSS → retorno, calculado remoção por remoção; não é soma das etapas.", "n = remoções com solicitação e retorno válidos, em ordem e abaixo de 30 dias."],
    ["Mediana", "Tempo do meio: metade foi mais rápida, metade mais lenta. Com n par, o painel usa o elemento central superior.", "n = casos com os dois horários válidos da etapa."],
    ["Média aritmética", "Soma dos tempos dividida pela quantidade. Um caso extremo puxa a média; por isso o Dashboard prefere mediana.", "Na planilha, n = linhas filtradas com tempo_espera preenchido e interpretável."],
    ["P95", "Quase o pior caso: 95% levaram esse tempo ou menos.", "Só aparece com n ≥ 20 na etapa."],
    ["Permaneceu no destino", "Paciente ficou no destino e não voltou com a ambulância.", "Denominador: só linhas com Sim/Não registrado. Sem registro aparece separado, não vira Não."],
    ["Qualidade dos registros", "Linhas sem falha detectada pelas regras do painel.", "Denominador: linhas do período. Falhas por linha podem somar mais que linhas com falha."],
    ["Idade na fila", "Tempo desde a criação do card até agora, para quem ainda aguarda. Não é tempo de atendimento concluído.", "n = cards em Pendente de aceite ou Aceite confirmado com created_at válido."],
    ["n / denominador", "n é quantos casos entraram na conta. Denominador é a base da divisão. Sem os dois, percentual não é comparável.", "Todo cartão principal mostra numerador, denominador ou n."]
  ];

  function cfg() {
    try {
      var salvo = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
      return Object.assign({}, PADRAO, salvo || {}, { onboarding: Object.assign({}, (salvo || {}).onboarding || {}) });
    } catch (e) { return Object.assign({}, PADRAO); }
  }
  function salvarCfg(novo) {
    var atual = Object.assign({}, cfg(), novo || {});
    try { localStorage.setItem(CFG_KEY, JSON.stringify(atual)); } catch (e) {}
    window.dispatchEvent(new CustomEvent("ge-venda-cfg", { detail: atual }));
    return atual;
  }
  function usarCfg() {
    var s = React.useState(cfg), valor = s[0], setValor = s[1];
    React.useEffect(function () {
      function ouvir(e) { setValor(e.detail || cfg()); }
      window.addEventListener("ge-venda-cfg", ouvir);
      return function () { window.removeEventListener("ge-venda-cfg", ouvir); };
    }, []);
    return [valor, function (novo) { setValor(salvarCfg(novo)); }];
  }
  function fmtDataHora(iso) {
    if (!iso) return "nunca neste aparelho";
    var d = new Date(iso);
    return isNaN(d) ? "data inválida" : d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }
  function fmtMin(min) {
    if (min == null || isNaN(min)) return "—";
    min = Math.round(min);
    if (min < 60) return min + " min";
    var d = Math.floor(min / 1440), hh = Math.floor((min % 1440) / 60), mm = min % 60;
    if (d) return d + "d " + hh + "h" + (mm ? String(mm).padStart(2, "0") : "");
    return hh + "h" + (mm ? String(mm).padStart(2, "0") : "");
  }
  function mediana(valores) {
    var v = valores.filter(function (x) { return x != null && !isNaN(x) && x >= 0 && x < 43200; }).sort(function (a, b) { return a - b; });
    return { valor: v.length ? v[Math.floor(v.length / 2)] : null, n: v.length };
  }
  function quando(data, hora) {
    var d = String(data || "").slice(0, 10), t = String(hora || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{1,2}:\d{2}/.test(t)) return null;
    var p = t.split(":"), dt = new Date(d + "T" + String(p[0]).padStart(2, "0") + ":" + p[1].slice(0, 2) + ":00-03:00");
    return isNaN(dt) ? null : dt.getTime();
  }
  function intervalo(d1, h1, d2, h2) {
    var a = quando(d1, h1), b = quando(d2, h2);
    if (a == null || b == null) return null;
    var m = (b - a) / 60000;
    return m >= 0 && m < 43200 ? m : null;
  }
  function agregados(cards, cols) {
    cards = Array.isArray(cards) ? cards : []; cols = Array.isArray(cols) ? cols : [];
    var porColuna = cols.map(function (c) {
      return { id: c.id, rotulo: c.label || c.id, n: cards.filter(function (x) { return x.col_id === c.id; }).length };
    });
    var semColuna = cards.filter(function (x) { return !cols.some(function (c) { return c.id === x.col_id; }); }).length;
    if (semColuna) porColuna.push({ id: "_sem", rotulo: "Sem coluna reconhecida", n: semColuna });
    var aguardando = cards.filter(function (x) { return x.col_id === "pendente" || x.col_id === "aceite"; });
    var idades = aguardando.map(function (x) {
      var t = x.created_at ? new Date(x.created_at).getTime() : NaN;
      return isNaN(t) ? null : (Date.now() - t) / 60000;
    }).filter(function (x) { return x != null && x >= 0; });
    var gravidades = Object.keys(GRAV).map(function (k) {
      return Object.assign({ chave: k }, GRAV[k], { n: cards.filter(function (x) { return x.grav === k; }).length });
    }).filter(function (x) { return x.n > 0; });
    return {
      total: cards.length,
      porColuna: porColuna,
      aguardando: aguardando.length,
      pendente: cards.filter(function (x) { return x.col_id === "pendente"; }).length,
      aceite: cards.filter(function (x) { return x.col_id === "aceite"; }).length,
      emRemocao: cards.filter(function (x) { return x.col_id === "andamento"; }).length,
      finalizados: cards.filter(function (x) { return x.col_id === "finalizado"; }).length,
      emergenciaAguardando: aguardando.filter(function (x) { return x.grav === "emergencia"; }).length,
      acima60: idades.filter(function (x) { return x > 60; }).length,
      idadeMediana: mediana(idades),
      gravidades: gravidades,
      semGravidade: cards.filter(function (x) { return !GRAV[x.grav]; }).length
    };
  }
  function textoAgregado(cards, cols) {
    var a = agregados(cards, cols), c = cfg();
    var linhas = [
      "*GERÊNCIA DE ENFERMAGEM — RESUMO AGREGADO*",
      "Data: *" + new Date().toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) + "*",
      c.demo ? "Ambiente de demonstração — dados fictícios." : "Sem nomes ou dados identificáveis de pacientes.",
      "",
      "Total no quadro: *" + a.total + "*",
      "Aguardando ação: *" + a.aguardando + "* (" + a.pendente + " pendente de aceite · " + a.aceite + " aceite confirmado)",
      "Em remoção: *" + a.emRemocao + "*",
      "Emergências aguardando: *" + a.emergenciaAguardando + "*",
      "Aguardando há mais de 60 min: *" + a.acima60 + "* de " + a.idadeMediana.n + " com horário de criação",
      "Idade mediana na fila: *" + fmtMin(a.idadeMediana.valor) + "* (n=" + a.idadeMediana.n + ")",
      "",
      "*Por etapa*"
    ];
    a.porColuna.forEach(function (x) { linhas.push("• " + x.rotulo + ": " + x.n); });
    linhas.push("", "*Por gravidade (texto + símbolo, não só cor)*");
    if (a.gravidades.length) a.gravidades.forEach(function (x) { linhas.push("• " + x.simbolo + " " + x.rotulo + ": " + x.n); });
    else linhas.push("• Sem gravidade classificada: " + a.total);
    if (a.semGravidade && a.gravidades.length) linhas.push("• ? Sem prioridade/gravidade: " + a.semGravidade);
    return linhas.join("\n");
  }
  async function auditar(acao, resumo, quem) {
    try {
      var r = await fetch(SB_URL + "/rest/v1/painel_auditoria", {
        method: "POST",
        headers: Object.assign({}, H(), { Prefer: "return=minimal" }),
        body: JSON.stringify([{ usuario_nome: quem || null, acao: acao, entidade: "venda_confianca", entidade_id: null, resumo: resumo, antes: null, depois: null }])
      });
      if (!r.ok) throw new Error(await r.text());
      return { ok: true };
    } catch (e) { return { ok: false, erro: e.message || String(e) }; }
  }
  function baixar(nome, conteudo, tipo) {
    var blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo || "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  async function sha256(texto) {
    if (!window.crypto || !crypto.subtle) return null;
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }
  async function buscarTabela(tabela) {
    var saida = [], offset = 0;
    while (true) {
      var r = await fetch(SB_URL + "/rest/v1/" + tabela + (tabela.includes("?") ? "&" : "?select=*&") + "order=id.asc&limit=1000&offset=" + offset, {
        headers: Object.assign({}, H(), { Prefer: "count=exact" })
      });
      if (!r.ok) throw new Error(tabela + ": " + (await r.text()));
      var pagina = await r.json();
      if (!Array.isArray(pagina)) throw new Error(tabela + ": resposta inesperada");
      saida = saida.concat(pagina);
      var m = (r.headers.get("Content-Range") || "").match(/\/(\d+)$/);
      var total = m ? Number(m[1]) : null;
      offset += pagina.length;
      if (!pagina.length || (total != null && offset >= total) || pagina.length < 1000) break;
    }
    return saida;
  }
  var TABELAS_BACKUP = ["cards", "columns", "comments", "settings", "publications", "remocoes", "livro_saida", "acoes_enfermagem", "acoes_recorrentes", "painel_config"];
  async function gerarBackup(quem, origem) {
    try {
      var trava = Number(localStorage.getItem("ge_backup_trava") || 0);
      if (Date.now() - trava < 120000) throw new Error("Já há um backup sendo gerado em outra aba deste aparelho.");
      localStorage.setItem("ge_backup_trava", String(Date.now()));
    } catch (e) { if (/outra aba/.test(e.message)) throw e; }
    var tabelas = {}, contagens = {};
    try {
      for (var i = 0; i < TABELAS_BACKUP.length; i++) {
        var t = TABELAS_BACKUP[i];
        tabelas[t] = await buscarTabela(t);
        contagens[t] = tabelas[t].length;
      }
    } catch (e) { try { localStorage.removeItem("ge_backup_trava"); } catch (_) {} throw e; }
    var corpo = JSON.stringify(tabelas);
    var pacote = {
      formato: "gerencia-enfermagem-backup", versaoFormato: 1,
      geradoEm: new Date().toISOString(), origem: origem || "manual",
      tabelasIncluidas: TABELAS_BACKUP.slice(),
      tabelasExcluidas: ["users (contas, permissões e fotos ficam fora deste arquivo)", "painel_auditoria (trilha permanece no banco)", "auth (senhas nunca entram em backup)"],
      contagens: contagens,
      sha256Tabelas: await sha256(corpo),
      tabelas: tabelas
    };
    var carimbo = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    baixar("gerencia-enfermagem-backup-" + carimbo + ".json", JSON.stringify(pacote, null, 2));
    try { localStorage.removeItem("ge_backup_trava"); } catch (e) {}
    salvarCfg({ ultimoBackup: pacote.geradoEm, ultimoBackupErro: "" });
    var aud = await auditar("backup_gerado", "Backup " + pacote.origem + " gerado: " + TABELAS_BACKUP.map(function (t) { return t + "=" + contagens[t]; }).join(", ") + ".", quem);
    return { pacote: pacote, auditoria: aud };
  }
  async function validarBackupArquivo(arquivo) {
    var texto = await arquivo.text(), pacote;
    try { pacote = JSON.parse(texto); } catch (e) { throw new Error("O arquivo não é um JSON válido."); }
    if (!pacote || pacote.formato !== "gerencia-enfermagem-backup" || !pacote.tabelas) throw new Error("Formato não reconhecido como backup do Gerência de Enfermagem.");
    var contagens = {}, erros = [];
    if (!pacote.contagens) erros.push("Contagens ausentes: não dá para conferir a integridade das tabelas.");
    if (!pacote.sha256Tabelas) erros.push("SHA-256 ausente: não dá para conferir se o arquivo foi alterado.");
    TABELAS_BACKUP.forEach(function (t) {
      if (!Array.isArray(pacote.tabelas[t])) erros.push("Tabela ausente ou inválida: " + t);
      else contagens[t] = pacote.tabelas[t].length;
      if (pacote.contagens && pacote.contagens[t] !== contagens[t]) erros.push("Contagem diverge em " + t + ".");
    });
    var hash = await sha256(JSON.stringify(pacote.tabelas));
    if (pacote.sha256Tabelas && hash && pacote.sha256Tabelas !== hash) erros.push("SHA-256 não confere: o arquivo foi alterado ou corrompido.");
    return { pacote: pacote, contagens: contagens, erros: erros, hashConfere: !pacote.sha256Tabelas || !hash ? null : pacote.sha256Tabelas === hash };
  }

  function DemoBanner() {
    var par = usarCfg(), c = par[0];
    if (!c.demo) return null;
    return h("div", { className: "ge-demo-banner", role: "status" },
      h("span", { className: "ge-demo-pill" }, "Demonstração"),
      h("span", null, h("strong", null, "Ambiente de demonstração — dados fictícios. "), "Não use estes números como operação real."));
  }
  function GravChip(props) {
    var g = GRAV[props.chave] || { rotulo: "Sem prioridade/gravidade", simbolo: "?", cor: "#334155", fundo: "#f1f5f9", borda: "#cbd5e1" };
    return h("span", { className: "ge-grav", role: "img", "aria-label": "Gravidade: " + g.rotulo, style: { color: g.cor, background: g.fundo, borderColor: g.borda } },
      h("i", { "aria-hidden": "true" }, g.simbolo), g.rotulo, props.n != null ? " · " + props.n : "");
  }
  function Kpi(props) {
    return h("section", { className: "ge-card", "aria-label": props.rotulo },
      h("div", { className: "ge-kpi-label" }, props.rotulo),
      h("div", { className: "ge-kpi" }, props.valor),
      h("div", { className: "ge-kpi-sub" }, props.sub));
  }
  function DiretoriaView(props) {
    var a = agregados(props.cards, props.cols), c = cfg();
    return h("div", { className: "ge-diretoria" },
      h("div", { className: "ge-diretoria-head" },
        h("div", null,
          h("h2", null, "Diretoria — somente agregados"),
          h("p", null, "Fila, gravidade e espera sem nome de paciente, sem leito e sem detalhe clínico. ", props.selo ? "Base: " + props.selo + ". " : "",
            c.demo ? "Os dados exibidos são fictícios (demonstração)." : "Use para reunião e painel de parede; o detalhe operacional continua nas telas com permissão.")),
        h("div", { className: "ge-actions", style: { marginTop: 0 } },
          h("button", { type: "button", className: "ge-btn", onClick: props.onResumo }, "Resumo executivo"),
          h("button", { type: "button", className: "ge-btn primary", onClick: props.onTV }, "Modo TV"),
          props.onPrivacidade && h("button", { type: "button", className: "ge-btn", onClick: props.onPrivacidade }, "Privacidade e LGPD"))),
      h("div", { className: "ge-venda-grid" },
        h(Kpi, { rotulo: "Aguardando ação", valor: a.aguardando, sub: a.pendente + " pendente de aceite · " + a.aceite + " aceite confirmado · denominador: " + a.total + " cards no quadro." }),
        h(Kpi, { rotulo: "Emergências aguardando", valor: a.emergenciaAguardando, sub: "● Emergência ainda em Pendente/Aceite. Denominador: " + a.aguardando + " aguardando." }),
        h(Kpi, { rotulo: "Acima de 60 min na fila", valor: a.acima60, sub: "Idade do card, não tempo concluído. Denominador: " + a.idadeMediana.n + " aguardando com created_at válido." }),
        h(Kpi, { rotulo: "Idade mediana na fila", valor: fmtMin(a.idadeMediana.valor), sub: "Mediana da idade atual dos cards aguardando. n=" + a.idadeMediana.n + "." }),
        h(Kpi, { rotulo: "Em remoção", valor: a.emRemocao, sub: "Cards na etapa Remoção em andamento. Denominador: " + a.total + " cards." }),
        h(Kpi, { rotulo: "Finalizados no quadro", valor: a.finalizados, sub: "Cards ainda visíveis na etapa Finalizadas; não é produção histórica. Denominador: " + a.total + "." })),
      h("div", { className: "ge-venda-grid2", style: { marginTop: 14 } },
        h("section", { className: "ge-card" }, h("h3", null, "Por etapa"),
          h("table", { className: "ge-table" }, h("thead", null, h("tr", null, h("th", null, "Etapa"), h("th", null, "Cards"), h("th", null, "Base"))),
            h("tbody", null, a.porColuna.map(function (x) {
              return h("tr", { key: x.id }, h("td", null, x.rotulo), h("td", null, h("b", null, x.n)), h("td", null, "de " + a.total));
            })))),
        h("section", { className: "ge-card" }, h("h3", null, "Por gravidade — texto e símbolo"),
          h("p", null, "A cor ajuda, mas não carrega o significado sozinha."),
          h("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 } },
            a.gravidades.map(function (x) { return h(GravChip, { key: x.chave, chave: x.chave, n: x.n }); }),
            a.semGravidade ? h(GravChip, { chave: "_sem", n: a.semGravidade }) : null),
          h("div", { className: "ge-note warn" }, "Limite desta visão: ela esconde nomes na tela, mas ainda não é um papel separado no banco. Um papel Diretoria com RLS própria exige migration aprovada à parte."))));
  }
  function ModoTV(props) {
    var sCards = React.useState(props.cards || []), cards = sCards[0], setCards = sCards[1];
    var sHora = React.useState(new Date()), hora = sHora[0], setHora = sHora[1];
    var sErro = React.useState(""), erro = sErro[0], setErro = sErro[1];
    React.useEffect(function () { setCards(props.cards || []); }, [props.cards]);
    React.useEffect(function () {
      auditar("modo_tv_aberto", "Modo TV agregado aberto (sem nomes).", props.quem);
      function tecla(e) { if (e.key === "Escape") props.onClose(); }
      document.addEventListener("keydown", tecla);
      var iv = setInterval(async function () {
        setHora(new Date());
        if (props.sintetico || !props.isAdmin) return;
        try {
          var novos = await sbGet("cards", "select=col_id,grav,created_at&order=created_at.asc");
          if (Array.isArray(novos)) { setCards(novos); setErro(""); }
        } catch (e) { setErro("Não consegui atualizar agora; mostrando a última leitura."); }
      }, 30000);
      return function () { document.removeEventListener("keydown", tecla); clearInterval(iv); };
    }, []);
    var a = agregados(cards, props.cols), c = cfg();
    function cartao(rotulo, valor, sub, classe) {
      return h("section", { className: "ge-tv-card" + (classe ? " " + classe : ""), "aria-label": rotulo },
        h("div", { className: "rot" }, rotulo), h("div", { className: "num" }, valor), h("div", { className: "sub" }, sub));
    }
    return h("div", { className: "ge-tv", role: "dialog", "aria-modal": "true", "aria-label": "Modo TV agregado sem nomes" },
      h("div", { className: "ge-tv-top" },
        h("div", null, h("h2", null, "Regulação agora"),
          h("div", { className: "ge-tv-sub" }, (c.demo ? "Demonstração — dados fictícios · " : "") + "Sem nomes de pacientes · " + (props.isAdmin ? "atualiza a cada 30s" : "base publicada, sem atualização ao vivo") + (props.selo ? " · " + props.selo : "") + " · " + hora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
            erro ? h("div", null, erro) : null)),
        h("button", { type: "button", className: "ge-tv-close", onClick: props.onClose, autoFocus: true }, "Sair (Esc)")),
      h("div", { className: "ge-tv-grid" },
        cartao("Aguardando", a.aguardando, a.pendente + " pendente · " + a.aceite + " aceite confirmado", a.aguardando ? "alerta" : ""),
        cartao("● Emergências aguardando", a.emergenciaAguardando, "Denominador: " + a.aguardando + " aguardando", a.emergenciaAguardando ? "critico" : ""),
        cartao("Acima de 60 min", a.acima60, "de " + a.idadeMediana.n + " com horário de criação", a.acima60 ? "alerta" : ""),
        cartao("Idade mediana", fmtMin(a.idadeMediana.valor), "n=" + a.idadeMediana.n + " aguardando")),
      h("div", { className: "ge-tv-list" },
        h("section", { className: "ge-tv-card" }, h("div", { className: "rot" }, "Por etapa"),
          a.porColuna.map(function (x) { return h("div", { className: "ge-tv-row", key: x.id }, h("span", null, x.rotulo), h("b", null, x.n)); })),
        h("section", { className: "ge-tv-card" }, h("div", { className: "rot" }, "Por gravidade"),
          a.gravidades.map(function (x) { return h("div", { className: "ge-tv-row", key: x.chave }, h("span", null, x.simbolo + " " + x.rotulo), h("b", null, x.n)); }),
          a.semGravidade ? h("div", { className: "ge-tv-row" }, h("span", null, "? Sem prioridade/gravidade"), h("b", null, a.semGravidade)) : null)));
  }

  function normalizarGravidade(v) {
    var s = String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
    if (/VERMELHO|EMERGENCIA/.test(s)) return "Vermelho";
    if (/AMARELO|URGENCIA/.test(s)) return "Amarelo";
    if (/VERDE|MENOR/.test(s)) return "Verde";
    if (/CINZA|AGENDAMENTO/.test(s)) return "Cinza";
    return "";
  }
  function resumirRemocoes(linhas, painelCfg) {
    linhas = Array.isArray(linhas) ? linhas : [];
    var datas = linhas.map(function (r) { return String(r.data_solicitacao || "").slice(0, 10); }).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort();
    var etapas = [
      ["Solicitação → finalização CROSS", linhas.map(function (r) { return intervalo(r.data_solicitacao, r.horario_solicitacao, r.data_resposta_cross, r.horario_resposta_cross); })],
      ["Finalização → pedido da ambulância (tempo interno)", linhas.map(function (r) { return r.min_finalizacao_pedido_amb == null ? null : Number(r.min_finalizacao_pedido_amb); })],
      ["Pedido → saída da ambulância", linhas.map(function (r) { return intervalo(r.data_saida_ambulancia, r.hora_solic_ambulancia, r.data_saida_real, r.horario_saida_ambulancia); })],
      ["Finalização → saída (base da meta)", linhas.map(function (r) { return intervalo(r.data_resposta_cross, r.horario_resposta_cross, r.data_saida_real, r.horario_saida_ambulancia); })],
      ["Solicitação → retorno (tempo total)", linhas.map(function (r) { return intervalo(r.data_solicitacao, r.horario_solicitacao, r.data_retorno, r.horario_retorno); })]
    ].map(function (e) { var m = mediana(e[1]); return { rotulo: e[0], mediana: m.valor, n: m.n }; });
    var cfgOrdenada = (painelCfg || []).slice().sort(function (a, b) { return String(a.vigente_desde).localeCompare(String(b.vigente_desde)); });
    function metaVigente(chave, dia) {
      var valor = null;
      cfgOrdenada.forEach(function (r) { if (r.chave === chave && String(r.vigente_desde).slice(0, 10) <= dia) valor = Number(r.valor); });
      return valor;
    }
    var chaveMeta = { Vermelho: "sla_vermelho_min", Amarelo: "sla_amarelo_min", Verde: "sla_verde_min", Cinza: "sla_cinza_min" };
    var avaliadas = 0, dentro = 0;
    linhas.forEach(function (r) {
      var grav = normalizarGravidade(r.gravidade), meta = metaVigente(chaveMeta[grav], String(r.data_solicitacao || "").slice(0, 10));
      var tempo = intervalo(r.data_resposta_cross, r.horario_resposta_cross, r.data_saida_real, r.horario_saida_ambulancia);
      if (!grav || !meta || tempo == null) return;
      avaliadas++; if (tempo <= meta) dentro++;
    });
    function vazio(v) { return !String(v == null ? "" : v).trim(); }
    var qualidade = [
      ["Sem destino informado", linhas.filter(function (r) { return vazio(r.instituicao_destino); }).length],
      ["Sem gravidade classificada", linhas.filter(function (r) { return !normalizarGravidade(r.gravidade); }).length],
      ["Sem registro de permanência", linhas.filter(function (r) { return r.permaneceu !== true && r.permaneceu !== false; }).length],
      ["Sem tipo de ambulância", linhas.filter(function (r) { return vazio(r.tipo_ambulancia); }).length],
      ["Sem saída registrada", linhas.filter(function (r) { return !quando(r.data_saida_real, r.horario_saida_ambulancia); }).length]
    ];
    var excecoes = linhas.filter(function (r) { return /CANCEL|NAO REALIZADA|NÃO REALIZADA|EVAS|ALTA|REINSER|INSTAVEL|INSTÁVEL/i.test(String(r.status || "")); }).length;
    var comparativo = null;
    if (datas.length && datas[0] !== datas[datas.length - 1]) {
      var ini = new Date(datas[0] + "T12:00:00-03:00").getTime(), fim = new Date(datas[datas.length - 1] + "T12:00:00-03:00").getTime();
      if (fim - ini >= 14 * 86400000) {
        var meio = new Date((ini + fim) / 2).toISOString().slice(0, 10);
        var a = linhas.filter(function (r) { return String(r.data_solicitacao || "").slice(0, 10) <= meio; });
        var b = linhas.filter(function (r) { return String(r.data_solicitacao || "").slice(0, 10) > meio; });
        comparativo = { meio: meio, primeira: a.length, segunda: b.length,
          saidasPrimeira: a.filter(function (r) { return quando(r.data_saida_real, r.horario_saida_ambulancia); }).length,
          saidasSegunda: b.filter(function (r) { return quando(r.data_saida_real, r.horario_saida_ambulancia); }).length };
      }
    }
    return {
      total: linhas.length,
      cross: linhas.filter(function (r) { return !vazio(r.ficha_cross); }).length,
      outras: linhas.filter(function (r) { return vazio(r.ficha_cross); }).length,
      saidas: linhas.filter(function (r) { return quando(r.data_saida_real, r.horario_saida_ambulancia); }).length,
      periodo: datas.length ? { inicio: datas[0], fim: datas[datas.length - 1] } : null,
      etapas: etapas,
      meta: { avaliadas: avaliadas, dentro: dentro, pct: avaliadas ? Math.round(dentro / avaliadas * 100) : null, cadastrada: cfgOrdenada.some(function (r) { return /^sla_/.test(r.chave); }) },
      qualidade: qualidade,
      falhasSimples: qualidade.reduce(function (s, x) { return s + x[1]; }, 0),
      excecoes: excecoes,
      comparativo: comparativo
    };
  }
  function ResumoExecutivo(props) {
    var sDados = React.useState(props.sintetico || null), dados = sDados[0], setDados = sDados[1];
    var sErro = React.useState(""), erro = sErro[0], setErro = sErro[1];
    var sCopiado = React.useState(false), copiado = sCopiado[0], setCopiado = sCopiado[1];
    var fila = agregados(props.cards, props.cols), c = cfg();
    React.useEffect(function () {
      function tecla(e) { if (e.key === "Escape") props.onClose(); }
      document.addEventListener("keydown", tecla);
      if (!props.sintetico) {
        (async function () {
          try {
            var campos = "id,data_solicitacao,horario_solicitacao,data_resposta_cross,horario_resposta_cross,data_saida_ambulancia,hora_solic_ambulancia,data_saida_real,horario_saida_ambulancia,data_retorno,horario_retorno,min_finalizacao_pedido_amb,gravidade,status,ficha_cross,instituicao_destino,permaneceu,tipo_ambulancia";
            var linhas = await buscarTabela("remocoes?select=" + campos);
            var painel = [];
            try { painel = await buscarTabela("painel_config"); } catch (e) {}
            setDados(resumirRemocoes(linhas, painel));
          } catch (e) { setErro(e.message || "Não foi possível carregar os agregados."); }
        })();
      }
      return function () { document.removeEventListener("keydown", tecla); };
    }, []);
    function texto() {
      var base = textoAgregado(props.cards, props.cols);
      if (!dados) return base;
      return base + "\n\n*Histórico agregado*\n" +
        "Remoções: *" + dados.total + "* (" + dados.cross + " CROSS · " + dados.outras + " outras)\n" +
        "Saídas: *" + dados.saidas + "* de " + dados.total + " linhas\n" +
        "Dentro da meta: *" + (dados.meta.pct == null ? "sem meta avaliável" : dados.meta.pct + "%") + "* (" + dados.meta.dentro + " de " + dados.meta.avaliadas + " avaliadas)\n" +
        dados.etapas.map(function (e) { return "• " + e.rotulo + ": mediana " + fmtMin(e.mediana) + " (n=" + e.n + ")"; }).join("\n") +
        "\nExceções pelo status: *" + dados.excecoes + "* de " + dados.total + "\nFalhas simples de preenchimento: *" + dados.falhasSimples + "* ocorrências em " + dados.total + " linhas (uma linha pode ter mais de uma).";
    }
    async function copiar() {
      try { await navigator.clipboard.writeText(texto()); setCopiado(true); auditar("resumo_executivo_copiado", "Resumo executivo agregado copiado para compartilhamento (sem nomes).", props.quem); }
      catch (e) { setErro("Não consegui copiar automaticamente."); }
    }
    function imprimir() {
      auditar("resumo_executivo_impresso", "Resumo executivo agregado enviado para impressão/PDF (sem nomes).", props.quem);
      window.print();
    }
    var gargalo = dados ? dados.etapas.slice(0, 3).filter(function (e) { return e.mediana != null; }).sort(function (a, b) { return b.mediana - a.mediana; })[0] : null;
    return h("div", { className: "ge-venda-overlay", role: "dialog", "aria-modal": "true", "aria-label": "Resumo executivo agregado" },
      h("div", { className: "ge-resumo" },
        h("div", { className: "ge-resumo-tools" },
          h("b", null, "Resumo executivo — 1 página, sem nomes"),
          h("div", { className: "ge-actions", style: { marginTop: 0 } },
            h("button", { type: "button", className: "ge-btn", onClick: copiar }, copiado ? "Copiado ✓" : "Copiar texto agregado"),
            h("button", { type: "button", className: "ge-btn teal", onClick: imprimir }, "Imprimir / salvar PDF"),
            h("button", { type: "button", className: "ge-btn", onClick: props.onClose, autoFocus: true }, "Fechar"))),
        h("article", { className: "ge-resumo-page" },
          h("h2", null, "Gerência de Enfermagem"),
          h("p", { className: "sub" }, (c.demo ? "Ambiente de demonstração — dados fictícios. " : "") +
            "Resumo agregado para gestão: fila atual, meta, gargalo, exceções e qualidade. Nenhum nome de paciente nesta página." + (props.selo ? " Base da fila: " + props.selo + "." : "") +
            (dados && dados.periodo ? " Período histórico: " + dados.periodo.inicio.split("-").reverse().join("/") + " a " + dados.periodo.fim.split("-").reverse().join("/") + "." : "")),
          erro && h("div", { className: "ge-note err", role: "alert" }, erro),
          !dados && !erro && h("p", null, "Carregando agregados históricos…"),
          h("div", { className: "ge-resumo-grid" },
            h(Kpi, { rotulo: "Aguardando agora", valor: fila.aguardando, sub: fila.pendente + " pendente · " + fila.aceite + " aceite · base " + fila.total + " cards." }),
            h(Kpi, { rotulo: "Acima de 60 min", valor: fila.acima60, sub: "de " + fila.idadeMediana.n + " aguardando com horário." }),
            h(Kpi, { rotulo: "Remoções históricas", valor: dados ? dados.total : "…", sub: dados ? dados.cross + " CROSS · " + dados.outras + " outras." : "Carregando." }),
            h(Kpi, { rotulo: "Dentro da meta", valor: dados && dados.meta.pct != null ? dados.meta.pct + "%" : "—", sub: dados ? dados.meta.dentro + " de " + dados.meta.avaliadas + " avaliadas." : "Carregando." })),
          dados && h(React.Fragment, null,
            h("h3", null, "Onde o tempo fica"),
            gargalo && h("p", null, h("b", null, "Maior mediana entre as três primeiras etapas: "), gargalo.rotulo + " — " + fmtMin(gargalo.mediana) + " (n=" + gargalo.n + "). Leia junto do n: etapa com poucos horários não sustenta conclusão forte."),
            h("table", { className: "ge-table" },
              h("thead", null, h("tr", null, h("th", null, "Etapa"), h("th", null, "Mediana"), h("th", null, "n / denominador"))),
              h("tbody", null, dados.etapas.map(function (e) {
                return h("tr", { key: e.rotulo }, h("td", null, e.rotulo), h("td", null, h("b", null, fmtMin(e.mediana))), h("td", null, "n=" + e.n + " de " + dados.total + " linhas"));
              }))),
            h("h3", null, "Exceções e qualidade"),
            h("p", null, "Exceções pelo status (cancelada, não realizada, evasão, alta, reinserida ou instável): ", h("b", null, dados.excecoes + " de " + dados.total), ". Falhas simples de preenchimento: ", h("b", null, dados.falhasSimples + " ocorrências"), " — uma linha pode acumular mais de uma, por isso não é percentual de linhas ruins."),
            h("table", { className: "ge-table" },
              h("thead", null, h("tr", null, h("th", null, "Falha simples"), h("th", null, "Linhas"), h("th", null, "Base"))),
              h("tbody", null, dados.qualidade.map(function (q) {
                return h("tr", { key: q[0] }, h("td", null, q[0]), h("td", null, h("b", null, q[1])), h("td", null, "de " + dados.total));
              }))),
            dados.comparativo && h(React.Fragment, null, h("h3", null, "Comparativo do período"),
              h("p", null, "Primeira metade até " + dados.comparativo.meio.split("-").reverse().join("/") + ": " + dados.comparativo.primeira + " remoções e " + dados.comparativo.saidasPrimeira + " saídas. Segunda metade: " + dados.comparativo.segunda + " remoções e " + dados.comparativo.saidasSegunda + " saídas. Comparação descritiva, sem ajuste por gravidade ou frota.")),
            h("div", { className: "ge-note" }, "Método: medianas usam só casos com os dois horários válidos, em ordem e abaixo de 30 dias. Meta usa a configuração vigente cadastrada no painel; sem meta ou sem horários, o caso fica fora do denominador e aparece como não avaliado.")))));
  }

  var TAREFAS_DEMO = [
    ["[Demo] Revisar fila de aceite e prioridades", "Conferir pendências, gravidades e tempos de espera. Tarefa de demonstração, sem paciente identificado.", -1, true],
    ["[Demo] Conferir ambulâncias e escala do plantão", "Validar frota disponível, equipe e horários de saída/retorno.", 0, true],
    ["[Demo] Atualizar justificativas de exceções", "Revisar remoções não realizadas e registrar o motivo quando houver.", 1, false],
    ["[Demo] Auditar registros sem destino ou gravidade", "Corrigir falhas simples de preenchimento que afetam os indicadores.", 2, true],
    ["[Demo] Preparar resumo executivo da semana", "Gerar o resumo agregado sem nomes para a reunião de gestão.", 3, false],
    ["[Demo] Testar backup e validação do arquivo", "Baixar o backup, validar a estrutura e guardar em local aprovado pela instituição.", 4, true]
  ];
  async function criarTarefasDemo(currentUser, userId) {
    var existentes = await sbGet("acoes_enfermagem", "select=id,titulo,status&order=created_at.asc&limit=1000");
    var titulos = {};
    (existentes || []).forEach(function (x) { titulos[x.titulo] = x; });
    var criadas = 0, jaExistiam = 0;
    for (var i = 0; i < TAREFAS_DEMO.length; i++) {
      var t = TAREFAS_DEMO[i];
      if (titulos[t[0]]) {
        jaExistiam++;
        if (i === 1 && titulos[t[0]].id && titulos[t[0]].status === "pendente") { try { await fn("acoes-write", { action: "iniciar", id: titulos[t[0]].id }, userId); } catch (e) {} }
        continue;
      }
      var prazo = new Date(); prazo.setDate(prazo.getDate() + t[2]); prazo.setHours(17, 0, 0, 0);
      var row = await fn("acoes-write", { action: "create", body: {
        titulo: t[0], descricao: t[1], prioridade: null,
        responsavel_id: t[3] && currentUser ? currentUser.id : null,
        prazo: prazo.toISOString()
      } }, userId);
      criadas++;
      if (i === 1 && row && row.id) { try { await fn("acoes-write", { action: "iniciar", id: row.id }, userId); } catch (e) {} }
    }
    await auditar("tarefas_demo_criadas", "Tarefas de demonstração verificadas: " + criadas + " criadas, " + jaExistiam + " já existiam.", currentUser && currentUser.nome);
    return { criadas: criadas, jaExistiam: jaExistiam, total: TAREFAS_DEMO.length };
  }
  function BackupManager(props) {
    var par = usarCfg(), c = par[0];
    var sAgora = React.useState(Date.now()), agora = sAgora[0], setAgora = sAgora[1];
    var rodando = React.useRef(false);
    React.useEffect(function () {
      if (!props.isAdmin) return;
      var iv = setInterval(async function () {
        setAgora(Date.now());
        var atual = cfg();
        if (!atual.backupAtivo || rodando.current) return;
        var ultimo = atual.ultimoBackup ? new Date(atual.ultimoBackup).getTime() : 0;
        if (Date.now() - ultimo < atual.backupIntervaloMin * 60000) return;
        rodando.current = true;
        try { await gerarBackup(props.quem, "automático"); if (props.showT) props.showT("Backup automático baixado neste aparelho."); }
        catch (e) { salvarCfg({ ultimoBackupErro: e.message || String(e) }); if (props.showT) props.showT("Backup automático falhou: " + (e.message || e), "err"); }
        rodando.current = false;
      }, 30000);
      return function () { clearInterval(iv); };
    }, [props.isAdmin]);
    if (!props.isAdmin || !c.backupAtivo) return null;
    var ultimo = c.ultimoBackup ? new Date(c.ultimoBackup).getTime() : 0;
    var atrasado = agora - ultimo > (c.backupIntervaloMin + 5) * 60000;
    if (!atrasado && !c.ultimoBackupErro) return null;
    return h("div", { className: "ge-backup-alert", role: "alert" },
      h("span", null, c.ultimoBackupErro ? "Backup automático com erro: " + c.ultimoBackupErro : "Backup atrasado. Último: " + fmtDataHora(c.ultimoBackup) + "."),
      h("button", { type: "button", className: "ge-btn", onClick: props.onAbrir }, "Abrir backup"));
  }
  function CentralVenda(props) {
    var par = usarCfg(), c = par[0], setC = par[1];
    var sAba = React.useState(props.abaInicial || "visao"), aba = sAba[0], setAba = sAba[1];
    var sMsg = React.useState(""), msg = sMsg[0], setMsg = sMsg[1];
    var sErro = React.useState(""), erro = sErro[0], setErro = sErro[1];
    var sOcupado = React.useState(false), ocupado = sOcupado[0], setOcupado = sOcupado[1];
    var sValidacao = React.useState(null), validacao = sValidacao[0], setValidacao = sValidacao[1];
    var fila = agregados(props.cards, props.cols);
    React.useEffect(function () {
      function tecla(e) { if (e.key === "Escape") props.onClose(); }
      document.addEventListener("keydown", tecla);
      return function () { document.removeEventListener("keydown", tecla); };
    }, []);
    async function executar(fnAsync, sucesso) {
      setOcupado(true); setErro(""); setMsg("");
      try { var r = await fnAsync(); setMsg(typeof sucesso === "function" ? sucesso(r) : sucesso); }
      catch (e) { setErro(e.message || String(e)); }
      setOcupado(false);
    }
    var checklist = [
      ["demo", "Confirmar se este ambiente é demonstração ou operação real"],
      ["tarefas", "Criar/verificar tarefas de demonstração no Ações"],
      ["privacidade", "Definir contato do responsável e retenção aprovada"],
      ["backup", "Ativar backup neste aparelho e guardar o arquivo em local aprovado"],
      ["validacao", "Validar um arquivo de backup sem restaurar nada"],
      ["tv", "Abrir Modo TV e confirmar que nenhum nome aparece"],
      ["resumo", "Imprimir/salvar o resumo executivo em PDF"],
      ["permissoes", "Revisar permissões dos profissionais e quem pode exportar"]
    ];
    var abas = [["visao", "Visão e demo"], ["privacidade", "Privacidade/LGPD"], ["backup", "Backup"], ["resumo", "Resumo e TV"], ["indicadores", "Indicadores"], ["suporte", "Suporte e limites"]];
    var conteudo;
    if (aba === "visao") conteudo = h(React.Fragment, null,
      h("div", { className: "ge-venda-grid" },
        h(Kpi, { rotulo: "Aguardando", valor: fila.aguardando, sub: "de " + fila.total + " cards no quadro." }),
        h(Kpi, { rotulo: "Emergências aguardando", valor: fila.emergenciaAguardando, sub: "● Emergência em Pendente/Aceite." }),
        h(Kpi, { rotulo: "Acima de 60 min", valor: fila.acima60, sub: "de " + fila.idadeMediana.n + " com horário de criação." })),
      h("div", { className: "ge-venda-grid2", style: { marginTop: 14 } },
        h("section", { className: "ge-card" }, h("h3", null, "Ambiente de demonstração"),
          h("p", null, "Quando ligado, todas as telas desta leva mostram o selo “dados fictícios”. A configuração fica neste aparelho; para uma venda real, desligue aqui e confirme também nos outros aparelhos usados na apresentação."),
          h("label", { className: "ge-check" }, h("input", { type: "checkbox", checked: !!c.demo, disabled: !props.isAdmin, onChange: function (e) { setC({ demo: e.target.checked }); } }),
            h("span", null, h("b", null, "Mostrar selo de demonstração"), h("br", null), "Ambiente de demonstração — dados fictícios.")),
          h("div", { className: "ge-actions" },
            h("button", { type: "button", className: "ge-btn primary", disabled: ocupado || !props.isAdmin, onClick: function () {
              executar(function () { return criarTarefasDemo(props.currentUser, props.userId); }, function (r) {
                return "Tarefas demo verificadas: " + r.criadas + " criadas, " + r.jaExistiam + " já existiam, total esperado " + r.total + ".";
              });
            } }, "Criar/verificar tarefas demo"),
            h("button", { type: "button", className: "ge-btn", onClick: props.onAcoes }, "Abrir Ações"))),
        h("section", { className: "ge-card" }, h("h3", null, "Checklist de implantação/demo"),
          checklist.map(function (item) {
            return h("label", { className: "ge-check", key: item[0] },
              h("input", { type: "checkbox", checked: !!c.onboarding[item[0]], disabled: !props.isAdmin, onChange: function (e) {
                var novo = Object.assign({}, c.onboarding); novo[item[0]] = e.target.checked; setC({ onboarding: novo });
              } }), h("span", null, item[1]));
          }))));
    else if (aba === "privacidade") conteudo = h(React.Fragment, null,
      h("div", { className: "ge-note warn" }, "Isto é um aviso operacional configurável, não substitui contrato, DPO, RIPD ou parecer jurídico da instituição."),
      h("div", { className: "ge-venda-grid2" },
        h("section", { className: "ge-card" }, h("h3", null, "Privacidade e segurança"),
          h("h4", null, "Finalidade"), h("p", null, "Regular remoções, acompanhar fila e ambulância, registrar saída/retorno, organizar tarefas e produzir indicadores agregados de gestão."),
          h("h4", null, "Dados tratados"), h("p", null, "Identificação e dados de saúde necessários à remoção, horários, destino, gravidade, profissionais envolvidos, comentários operacionais e trilha de auditoria. Diretoria, TV e resumo agregado não exibem nomes."),
          h("h4", null, "Direitos e contato"), h("p", null, c.contatoPrivacidade ? "Contato configurado neste aparelho: " + c.contatoPrivacidade : "Contato do responsável ainda não configurado neste aparelho. Não inventamos DPO nem e-mail."),
          h("h4", null, "Retenção declarada"), h("p", null, c.retencao)),
        h("section", { className: "ge-card" }, h("h3", null, "Configurar neste aparelho"),
          h("label", { className: "ge-field" }, h("span", null, "Contato do responsável/privacidade"),
            h("input", { className: "ge-input", disabled: !props.isAdmin, value: c.contatoPrivacidade, placeholder: "Nome do setor, e-mail ou canal oficial aprovado", onChange: function (e) { setC({ contatoPrivacidade: e.target.value }); } }),
            h("small", null, "Fica só neste navegador. Publicar para todos exige campo no banco/migration aprovada.")),
          h("label", { className: "ge-field" }, h("span", null, "Retenção declarada"),
            h("textarea", { className: "ge-textarea", disabled: !props.isAdmin, value: c.retencao, onChange: function (e) { setC({ retencao: e.target.value }); } }),
            h("small", null, "Escreva o prazo aprovado pela instituição. O app não apaga automaticamente por este texto.")),
          h("h4", null, "Controles já existentes"), h("ul", null,
            h("li", null, "Login individual, aprovação de cadastro e permissões por módulo."),
            h("li", null, "RLS no banco e escrita por funções do servidor."),
            h("li", null, "Auditoria de configurações, justificativas, acesso e exportações desta leva."),
            h("li", null, "WhatsApp detalhado continua contendo nomes: use o resumo agregado sempre que bastar.")),
          h("h4", null, "MFA (verificação em duas etapas)"),
          h("p", null, "O Supabase tem TOTP habilitado, mas esta entrega não cadastra fator para ninguém nem força MFA. Ativar sem teste com conta descartável e plano de recuperação pode travar o admin; fica como etapa separada aprovada."))));
    else if (aba === "backup") conteudo = h(React.Fragment, null,
      h("div", { className: "ge-venda-grid2" },
        h("section", { className: "ge-card" }, h("h3", null, "Backup automático neste aparelho"),
          h("p", null, "Enquanto o app estiver aberto e o admin logado, baixa um JSON operacional completo no intervalo escolhido. Com o app fechado, nada baixa: backup no servidor exige destino, retenção e aprovação separados."),
          h("label", { className: "ge-check" }, h("input", { type: "checkbox", checked: !!c.backupAtivo, disabled: !props.isAdmin, onChange: function (e) { setC({ backupAtivo: e.target.checked, ultimoBackupErro: "" }); } }),
            h("span", null, h("b", null, "Ativar backup automático"), h("br", null), "O navegador pode pedir permissão para vários downloads.")),
          h("label", { className: "ge-field" }, h("span", null, "Intervalo"),
            h("select", { className: "ge-select", disabled: !props.isAdmin, value: c.backupIntervaloMin, onChange: function (e) { setC({ backupIntervaloMin: Number(e.target.value) }); } },
              [15, 30, 60, 120, 240].map(function (m) { return h("option", { key: m, value: m }, "A cada " + m + " minutos"); }))),
          h("p", null, h("b", null, "Último download de backup disparado: "), fmtDataHora(c.ultimoBackup)),
          c.ultimoBackupErro && h("div", { className: "ge-note err" }, c.ultimoBackupErro),
          h("div", { className: "ge-actions" }, h("button", { type: "button", className: "ge-btn primary", disabled: ocupado || !props.isAdmin, onClick: function () {
            executar(function () { return gerarBackup(props.quem, "manual"); }, function (r) {
              return "Download do backup disparado — confirme que o arquivo foi salvo. Contagens: " + TABELAS_BACKUP.map(function (t) { return t + "=" + r.pacote.contagens[t]; }).join(", ") + (r.auditoria.ok ? "." : ". Atenção: auditoria falhou (" + r.auditoria.erro + ").");
            });
          } }, ocupado ? "Gerando…" : "Baixar backup agora"))),
        h("section", { className: "ge-card" }, h("h3", null, "Validar restauração sem sobrescrever"),
          h("p", null, "Escolha um arquivo de backup. O app só lê, confere formato, tabelas, contagens e SHA-256. Nada é restaurado nem apagado."),
          h("label", { className: "ge-field" }, h("span", null, "Arquivo .json do backup"),
            h("input", { className: "ge-input", type: "file", accept: "application/json,.json", onChange: function (e) {
              var arquivo = e.target.files && e.target.files[0]; if (!arquivo) return;
              executar(async function () { var v = await validarBackupArquivo(arquivo); setValidacao(v); return v; }, function (v) {
                return v.erros.length ? "Arquivo lido, mas com problemas: " + v.erros.join(" ") : "Backup válido para leitura: estrutura, contagens e hash conferem. Nada foi restaurado.";
              });
            } })),
          validacao && h("div", null,
            h("p", null, h("b", null, "Gerado em: "), fmtDataHora(validacao.pacote.geradoEm)),
            h("table", { className: "ge-table" }, h("tbody", null, TABELAS_BACKUP.map(function (t) {
              return h("tr", { key: t }, h("td", null, t), h("td", null, validacao.contagens[t] == null ? "ausente" : validacao.contagens[t]));
            }))),
            h("p", null, "SHA-256: " + (validacao.hashConfere === null ? "não verificável neste navegador/arquivo" : validacao.hashConfere ? "confere" : "NÃO confere"))),
          h("div", { className: "ge-note warn" }, "O arquivo contém dados operacionais e de saúde. Guarde em local aprovado, com acesso restrito. Contas, senhas e fotos de profissionais ficam fora."))));
    else if (aba === "resumo") conteudo = h("div", { className: "ge-venda-grid2" },
      h("section", { className: "ge-card" }, h("h3", null, "Resumo executivo"),
        h("p", null, "Uma página para imprimir ou salvar em PDF: fila, meta com denominador, gargalo por etapa, exceções, qualidade e comparativo quando o período permite."),
        h("div", { className: "ge-actions" }, h("button", { type: "button", className: "ge-btn primary", onClick: props.onResumo }, "Abrir resumo executivo"))),
      h("section", { className: "ge-card" }, h("h3", null, "Modo TV / painel de parede"),
        h("p", null, "Fonte grande, fila, emergências, espera e etapas. Nenhum nome identificável. Atualiza a cada 30 segundos enquanto aberto."),
        h("div", { className: "ge-actions" }, h("button", { type: "button", className: "ge-btn primary", onClick: props.onTV }, "Abrir Modo TV"),
          h("button", { type: "button", className: "ge-btn", onClick: props.onDiretoria }, "Abrir Diretoria"))));
    else if (aba === "indicadores") conteudo = h("section", { className: "ge-card" }, h("h3", null, "Dicionário de indicadores"),
      h("p", null, "Definição, denominador e n. Média e mediana não são sinônimos."),
      h("table", { className: "ge-table" },
        h("thead", null, h("tr", null, h("th", null, "Indicador"), h("th", null, "Definição"), h("th", null, "Denominador / n"))),
        h("tbody", null, DICIONARIO.map(function (d) { return h("tr", { key: d[0] }, h("td", null, h("b", null, d[0])), h("td", null, d[1]), h("td", null, d[2])); }))));
    else conteudo = h("div", { className: "ge-venda-grid2" },
      h("section", { className: "ge-card" }, h("h3", null, "Suporte — modelo sem SLA inventado"),
        h("p", null, "Preencha comercialmente antes de vender: canal oficial, horário, tempo de primeira resposta, severidades, janela de manutenção, responsáveis e escalonamento."),
        h("table", { className: "ge-table" }, h("tbody", null,
          [["Canal", "A definir"], ["Horário", "A definir"], ["Primeira resposta", "A definir por severidade"], ["Manutenção", "A definir"], ["Backup/RPO/RTO", "Declarar só após destino e restauração testados"]].map(function (x) {
            return h("tr", { key: x[0] }, h("td", null, h("b", null, x[0])), h("td", null, x[1]));
          })))),
      h("section", { className: "ge-card" }, h("h3", null, "O que não entra sem decisão separada"),
        h("ul", null,
          h("li", null, "Papel Diretoria no banco/RLS: exige migration e revisão de policies."),
          h("li", null, "MFA forçado: exige teste com conta descartável e recuperação aprovada."),
          h("li", null, "Backup com app fechado/PITR: exige destino, retenção, custo e teste de restauração."),
          h("li", null, "Domínio próprio: exige domínio e DNS do cliente."),
          h("li", null, "SLA comercial: decisão comercial, não promessa de código."),
          h("li", null, "Multiunidade, SSO, HL7/FHIR e escrita offline: projetos próprios de arquitetura e segurança."),
          h("li", null, "Privatizar o repositório sem quebrar GitHub Pages: depende do plano e da hospedagem escolhida."))));
    return h("div", { className: "ge-venda-overlay", role: "dialog", "aria-modal": "true", "aria-label": "Central de venda e confiança" },
      h("div", { className: "ge-venda-modal" },
        h("div", { className: "ge-venda-head" },
          h("div", null, h("h2", null, "Central de venda e confiança"),
            h("p", null, "Demo identificada, privacidade, backup, resumo executivo, TV, indicadores e limites declarados — sem esconder o que ainda depende de decisão.")),
          h("button", { type: "button", className: "ge-venda-close", "aria-label": "Fechar central", onClick: props.onClose, autoFocus: true }, "×")),
        h("nav", { className: "ge-venda-tabs", role: "tablist", "aria-label": "Seções da central" }, abas.map(function (a) {
          return h("button", { key: a[0], type: "button", role: "tab", "aria-selected": aba === a[0], onClick: function () { setAba(a[0]); } }, a[1]);
        })),
        h("div", { className: "ge-venda-body" }, !props.isAdmin && h("div", { className: "ge-note" }, "Você está em modo de consulta: configurações, tarefas demo e backup são só do administrador. Privacidade, indicadores, resumo e TV continuam disponíveis conforme sua permissão."),
          msg && h("div", { className: "ge-note ok", role: "status" }, msg),
          erro && h("div", { className: "ge-note err", role: "alert" }, erro),
          conteudo)));
  }
  window.VendaGE = {
    cfg: cfg, salvarCfg: salvarCfg, DemoBanner: DemoBanner, CentralVenda: CentralVenda,
    DiretoriaView: DiretoriaView, ModoTV: ModoTV, ResumoExecutivo: ResumoExecutivo,
    BackupManager: BackupManager, textoAgregado: textoAgregado, auditar: auditar,
    criarTarefasDemo: criarTarefasDemo, agregados: agregados, resumirRemocoes: resumirRemocoes,
    DICIONARIO: DICIONARIO
  };
})();
