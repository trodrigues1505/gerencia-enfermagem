/* ─── MODAL ACEITE OBRIGATÓRIO ─── */
function AceiteModal({
  card,
  onConfirm,
  onCancel
}) {
  // O aceite da CROSS é o mesmo momento da finalização (vem da ficha). Aqui só se confirma o HOSPITAL DE DESTINO (`hosp` do card).
  // O servidor novo (cards-move v3) só usa `hosp`. receptor/data_aceite/hora_aceite seguem no envio apenas para o servidor ANTIGO,
  // que ainda os exige: depois que as colunas forem apagadas, nada disso é gravado.
  const [form, setForm] = useState({ hosp: card.hosp || "" });
  const [err, setErr] = useState("");
  const upd = (k, v) => setForm(p => ({
    ...p,
    [k]: v
  }));
  function confirm() {
    const hosp = form.hosp.trim();
    if (!hosp) {
      setErr("O hospital de destino é obrigatório.");
      return;
    }
    onConfirm({ hosp, receptor: hosp, data_aceite: todayStr(), hora_aceite: nowStr() });
  }
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      inset: 0,
      background: "rgba(15,23,42,.6)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 2000,
      padding: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: "#fff",
      borderRadius: 16,
      width: "100%",
      maxWidth: 420,
      boxShadow: "0 20px 60px rgba(0,0,0,.25)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "16px 20px",
      borderBottom: "1px solid #F1F5F9",
      background: "#F0FDF4",
      borderRadius: "16px 16px 0 0"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10,
      fontWeight: 600,
      color: "#16A34A",
      textTransform: "uppercase",
      letterSpacing: ".05em"
    }
  }, "Aceite Confirmado"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 700,
      fontSize: 15,
      color: "#0F172A",
      marginTop: 2
    }
  }, "Confirmar hospital de destino"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: "#64748B",
      marginTop: 2
    }
  }, card.nome)), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "16px 20px"
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 12,
      color: "#64748B",
      marginBottom: 14
    }
  }, "Confirme o hospital de destino (Unidade Receptora da ficha CROSS) antes de mover o paciente para esta coluna."), /*#__PURE__*/React.createElement(Field, {
    label: "Hospital de destino (Unidade Receptora) *",
    fieldKey: "hosp",
    value: form.hosp,
    onChange: upd,
    placeholder: "Ex.: HOSP DR ALBANO FRANCA ROCHA SOBRINHO"
  }), err && /*#__PURE__*/React.createElement("div", {
    style: {
      background: "#FEE2E2",
      color: "#991B1B",
      padding: "8px 12px",
      borderRadius: 8,
      fontSize: 12,
      marginTop: 8
    }
  }, err)), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: "10px 20px",
      borderTop: "1px solid #F1F5F9",
      display: "flex",
      gap: 8,
      justifyContent: "flex-end"
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    onClick: onCancel
  }, "Cancelar movimentação"), /*#__PURE__*/React.createElement(Btn, {
    onClick: confirm
  }, "✅ Confirmar aceite"))));
}

/* ─── SHARE MODAL ─── */
function ShareModal({
  onClose,
  settings,
  cards,
  cols,
  showT,
  exportPNG,
  generatePDF,
  exportExcel,
  currentView,
  quem
}) {
  const [modo, setModo] = useState("agregado");
  const detalhado = buildText(cards, cols, settings);
  const agregado = window.VendaGE ? VendaGE.textoAgregado(cards, cols) : detalhado;
  const text = modo === "agregado" ? agregado : detalhado;
  function registrar(acao, resumo) { if (window.VendaGE) VendaGE.auditar(acao, resumo, quem); }
  function doShare() {
    window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
    registrar(modo === "agregado" ? "whatsapp_agregado" : "whatsapp_detalhado", modo === "agregado" ? "WhatsApp agregado aberto (sem nomes)." : "WhatsApp detalhado aberto (contém nomes/dados de saúde).");
    navigator.clipboard.writeText(text).catch(() => {});
    showT("✅ WhatsApp aberto!");
    onClose();
  }
  return /*#__PURE__*/React.createElement(ModalShell, {
    title: "Compartilhar no WhatsApp",
    onClose: onClose,
    maxWidth: 520
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: "#F0FDF4",
      border: "1px solid #86EFAC",
      borderRadius: 10,
      padding: "12px 14px",
      marginBottom: 14,
      fontSize: 12,
      color: "#166534",
      lineHeight: 1.8
    }
  }, /*#__PURE__*/React.createElement("strong", null, "Como funciona:"), /*#__PURE__*/React.createElement("br", null), "① WhatsApp Web abre com o texto já preenchido", /*#__PURE__*/React.createElement("br", null), "② Escolha o grupo na lista", /*#__PURE__*/React.createElement("br", null), "③ Clique em Enviar", settings?.app_url && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("br", null), "④ Link do app incluído automaticamente")), /*#__PURE__*/React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 } },
    /*#__PURE__*/React.createElement(Btn, { variant: modo === "agregado" ? "primary" : "ghost", "aria-pressed": modo === "agregado", onClick: () => setModo("agregado"), style: { fontSize: 12, padding: "10px" } }, "Resumo agregado sem nomes"),
    /*#__PURE__*/React.createElement(Btn, { variant: modo === "detalhado" ? "primary" : "ghost", "aria-pressed": modo === "detalhado", onClick: () => setModo("detalhado"), style: { fontSize: 12, padding: "10px" } }, "Detalhado com nomes")),
  modo === "detalhado" && /*#__PURE__*/React.createElement("div", { role: "alert", style: { background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 10, padding: "11px 13px", marginBottom: 12, fontSize: 12.5, color: "#7F1D1D", lineHeight: 1.55 } }, "Atenção LGPD: este texto contém nomes e dados de saúde. Envie só para grupo autorizado e prefira o resumo agregado quando ele bastar. O compartilhamento fica registrado na auditoria."), /*#__PURE__*/React.createElement("div", {
    style: {
      background: "#F8FAFC",
      borderRadius: 8,
      padding: "10px 12px",
      marginBottom: 14,
      maxHeight: 280,
      overflowY: "auto"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10,
      fontWeight: 600,
      color: "#94A3B8",
      marginBottom: 6,
      textTransform: "uppercase",
      letterSpacing: ".05em"
    }
  }, "Pré-visualização"), /*#__PURE__*/React.createElement("pre", {
    style: {
      fontSize: 11,
      color: "#374151",
      whiteSpace: "pre-wrap",
      fontFamily: "inherit",
      lineHeight: 1.7
    }
  }, text)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 8,
      marginBottom: 10
    }
  }, /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    onClick: () => {
      onClose();
      registrar("exportacao_png", "PNG da tela atual solicitado."); setTimeout(() => exportPNG(currentView), 200);
    },
    style: {
      fontSize: 12,
      padding: "9px",
      textAlign: "center"
    }
  }, "🖼 PNG da tela atual"), /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    onClick: () => {
      onClose();
      registrar("exportacao_excel", "Excel solicitado."); setTimeout(() => exportExcel(), 200);
    },
    style: {
      fontSize: 12,
      padding: "9px",
      textAlign: "center"
    }
  }, "📊 Exportar Excel"), /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    onClick: () => {
      onClose();
      registrar("exportacao_pdf", "PDF formatado solicitado."); setTimeout(() => generatePDF("text"), 200);
    },
    style: {
      fontSize: 12,
      padding: "9px",
      textAlign: "center"
    }
  }, "📄 PDF Formatado"), /*#__PURE__*/React.createElement(Btn, {
    variant: "ghost",
    onClick: () => {
      onClose();
      registrar("exportacao_pdf_visual", "PDF visual solicitado."); setTimeout(() => generatePDF("visual"), 200);
    },
    style: {
      fontSize: 12,
      padding: "9px",
      textAlign: "center"
    }
  }, "🗂 PDF Visual")), /*#__PURE__*/React.createElement(Btn, {
    variant: "wa",
    onClick: doShare,
    style: {
      width: "100%",
      justifyContent: "center",
      padding: "12px",
      fontSize: 14
    }
  }, "📤 Abrir WhatsApp com o texto"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: "#94A3B8",
      textAlign: "center",
      marginTop: 8
    }
  }, "Funciona no computador e no celular"));
}

/* ─── SETTINGS MODAL ─── */
function SettingsModal({
  settings,
  onClose,
  onSave
}) {
  const [form, setForm] = useState({
    admin_nome: settings.admin_nome || "",
    admin_coren: settings.admin_coren || "",
    admin_zap: settings.admin_zap || "",
    app_url: settings.app_url || ""
  });
  const upd = (k, v) => setForm(p => ({
    ...p,
    [k]: v
  }));
  return /*#__PURE__*/React.createElement(ModalShell, {
    title: "Configurações",
    onClose: onClose,
    maxWidth: 440,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "ghost",
      onClick: onClose
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: () => onSave(form)
    }, "Salvar"))
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: "#0F172A",
      marginBottom: 12,
      textTransform: "uppercase"
    }
  }, "Administradora"), /*#__PURE__*/React.createElement(Field, {
    label: "Nome completo",
    fieldKey: "admin_nome",
    value: form.admin_nome,
    onChange: upd,
    placeholder: "Nome da pessoa administradora"
  }), /*#__PURE__*/React.createElement(Field, {
    label: "COREN",
    fieldKey: "admin_coren",
    value: form.admin_coren,
    onChange: upd,
    placeholder: "Registro profissional"
  }), /*#__PURE__*/React.createElement(Field, {
    label: "WhatsApp",
    fieldKey: "admin_zap",
    value: form.admin_zap,
    onChange: upd,
    placeholder: "(19) 99999-9999"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 1,
      background: "#F1F5F9",
      margin: "16px 0"
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: "#0F172A",
      marginBottom: 6,
      textTransform: "uppercase"
    }
  }, "Link do aplicativo"), /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 11,
      color: "#94A3B8",
      marginBottom: 10
    }
  }, "Incluído automaticamente nas mensagens do WhatsApp."), /*#__PURE__*/React.createElement(Field, {
    label: "URL do app",
    fieldKey: "app_url",
    value: form.app_url,
    onChange: upd,
    placeholder: "https://trodrigues1505.github.io/gerencia-enfermagem/"
  }));
}

/* ─── PUBLISH MODAL ─── */
function PubModal({
  onClose,
  onPub,
  cards,
  cols
}) {
  return /*#__PURE__*/React.createElement(ModalShell, {
    title: "Publicar atualização",
    onClose: onClose,
    maxWidth: 420,
    footer: /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Btn, {
      variant: "ghost",
      onClick: onClose
    }, "Cancelar"), /*#__PURE__*/React.createElement(Btn, {
      onClick: onPub
    }, "Publicar versão"))
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      fontSize: 13,
      color: "#64748B",
      marginBottom: 14
    }
  }, "Esta versão ficará visível para todos os profissionais."), cols.map(c => {
    const n = cards.filter(k => k.col_id === c.id).length;
    return /*#__PURE__*/React.createElement("div", {
      key: c.id,
      style: {
        display: "flex",
        justifyContent: "space-between",
        padding: "7px 0",
        borderBottom: "1px solid #F8FAFC"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        color: "#374151"
      }
    }, c.emoji, " ", c.label), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: 13,
        fontWeight: 700,
        color: "#0F172A"
      }
    }, n));
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      marginTop: 12,
      padding: "10px 14px",
      background: "#F0FDF4",
      borderRadius: 8,
      border: "1px solid #86EFAC"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 12,
      color: "#166534",
      fontWeight: 600
    }
  }, "Total: ", cards.length, " pacientes")));
}
