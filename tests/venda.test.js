const fs = require("fs"), vm = require("vm"), assert = require("assert");
const store = {}; let created = [];
const ctx = {
  console,
  React: { createElement: (...a) => ({ a }), useState: v => [typeof v === "function" ? v() : v, () => {}], useEffect: () => {}, useRef: v => ({ current: v }) },
  localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } },
  window: { dispatchEvent: () => {}, addEventListener: () => {}, removeEventListener: () => {}, crypto: require("crypto").webcrypto },
  CustomEvent: class { constructor(n, o) { this.detail = o && o.detail; } },
  SB_URL: "http://127.0.0.1", H: () => ({}),
  sbGet: async () => created.map(t => ({ titulo: t, status: "pendente", id: "id-" + t })),
  fn: async (name, body) => { if (body.action === "create") { created.push(body.body.titulo); return { id: "id" + created.length }; } return {}; },
  fetch: async () => ({ ok: true, text: async () => "", json: async () => [] }),
  crypto: require("crypto").webcrypto, TextEncoder, Blob, URL,
  document: { createElement: () => ({ click() {}, remove() {} }), body: { appendChild() {} } }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("js/venda.js", "utf8"), ctx);
(async () => {
  const V = ctx.window.VendaGE, now = Date.now();
  const cards = [{ col_id: "pendente", grav: "emergencia", created_at: new Date(now - 90 * 60000).toISOString(), nome: "NAO_DEVE_APARECER" }];
  const txt = V.textoAgregado(cards, [{ id: "pendente", label: "Pendente" }]);
  assert(!txt.includes("NAO_DEVE_APARECER"), "nome vazou no agregado");
  const row = { data_solicitacao: "2026-01-01", horario_solicitacao: "08:00", data_resposta_cross: "2026-01-01", horario_resposta_cross: "10:00", data_saida_ambulancia: "2026-01-01", hora_solic_ambulancia: "11:00", data_saida_real: "2026-01-01", horario_saida_ambulancia: "11:30", data_retorno: "2026-01-01", horario_retorno: "13:00", min_finalizacao_pedido_amb: 60, gravidade: "VERMELHO", status: "CONCLUIDO", ficha_cross: "1", instituicao_destino: "X", permaneceu: true, tipo_ambulancia: "Basica" };
  const r = V.resumirRemocoes([row], [
    { chave: "sla_vermelho_min", valor: 120, vigente_desde: "2025-01-01" },
    { chave: "sla_vermelho_min", valor: 30, vigente_desde: "2027-01-01" }
  ]);
  assert.strictEqual(r.meta.dentro, 1, "meta futura não pode valer retroativamente");
  assert.strictEqual(r.etapas[0].mediana, 120);
  const s1 = await V.criarTarefasDemo({ id: "demo", nome: "Admin Demo" }, "demo");
  const s2 = await V.criarTarefasDemo({ id: "demo", nome: "Admin Demo" }, "demo");
  assert.deepStrictEqual([s1.criadas, s2.criadas, s2.jaExistiam], [6, 0, 6]);
  console.log("venda.test.js OK");
})().catch(e => { console.error(e); process.exit(1); });
