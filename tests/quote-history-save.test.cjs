const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "app.mjs"), "utf8")
  .split('if (typeof window !== "undefined" && typeof document !== "undefined")')[0];
const app = { window: { BLOCK_CATALOG: [] }, document: { getElementById: () => ({ innerHTML: "" }) }, Intl, URL, console };
vm.createContext(app);
vm.runInContext(source, app);

const original = {
  id: "quote-1",
  title: "Adesivos",
  clientId: "client-1",
  total: 100,
  status: "Aprovado",
  approvedAt: "2026-11-20T10:00:00.000Z",
  createdAt: "2026-11-19T10:00:00.000Z",
  items: [{ description: "Adesivos", total: 100 }],
};
const edited = { title: "Adesivos e lona", clientId: "client-1", clientName: "Cliente Atualizado", total: 150, items: [{ description: "Lona", detail: "2 m²", total: 150 }], snapshot: { client: { name: "Cliente Atualizado", contact: "48 99999.0000", cnpj: "123" }, productionDeadline: "Amanhã", quoteNotes: "Revisado" } };

test("substituir orçamento mantém o registro, aprovação e data original", () => {
  const state = app.createDefaultState();
  state.quoteHistory = [{ ...original }];
  const saved = app.saveQuoteHistoryRecord(state, edited, { mode: "replace", quoteId: original.id, now: new Date("2026-11-30T10:00:00.000Z") });
  assert.equal(state.quoteHistory.length, 1);
  assert.equal(saved.id, original.id);
  assert.equal(saved.status, "Aprovado");
  assert.equal(saved.approvedAt, original.approvedAt);
  assert.equal(saved.createdAt, original.createdAt);
  assert.equal(saved.updatedAt, "2026-11-30T10:00:00.000Z");
  assert.equal(saved.total, 150);
  assert.equal(saved.items[0].description, "Lona");
  assert.equal(state.editingQuoteId, original.id);
  const restored = app.mergeState(state);
  assert.equal(restored.editingQuoteId, original.id);
  assert.equal(restored.quoteHistory[0].updatedAt, saved.updatedAt);
});

test("salvar novo cria orçamento pendente e mantém o original", () => {
  const state = app.createDefaultState();
  state.quoteHistory = [{ ...original }];
  state.editingQuoteId = original.id;
  const saved = app.saveQuoteHistoryRecord(state, edited, { mode: "new", now: new Date("2026-11-30T11:00:00.000Z") });
  assert.equal(state.quoteHistory.length, 2);
  assert.equal(state.quoteHistory[1].total, 100);
  assert.equal(state.quoteHistory[1].status, "Aprovado");
  assert.equal(saved.status, "Pendente");
  assert.equal(saved.approvedAt, "");
  assert.equal(saved.total, 150);
  assert.equal(state.editingQuoteId, saved.id);
});

test("substituir orçamento atualiza a O.S. sem alterar número, etapa, responsável e pagamento", () => {
  const state = app.createDefaultState();
  state.quoteHistory = [{ ...original }];
  state.serviceOrders = [{ id: "os-1", quoteId: original.id, number: "00001-2026", employeeName: "Ana", assignedMemberId: "member-1", status: "Em produção", paidAmount: 40, total: 100, createdAt: original.createdAt, items: original.items }];
  const saved = app.saveQuoteHistoryRecord(state, edited, { mode: "replace", quoteId: original.id, now: new Date("2026-11-30T12:00:00.000Z") });
  assert.equal(saved.id, original.id);
  assert.equal(state.quoteHistory.length, 1);
  const order = state.serviceOrders[0];
  assert.equal(order.number, "00001-2026");
  assert.equal(order.employeeName, "Ana");
  assert.equal(order.assignedMemberId, "member-1");
  assert.equal(order.status, "Em produção");
  assert.equal(order.paidAmount, 40);
  assert.equal(order.createdAt, original.createdAt);
  assert.equal(order.total, 150);
  assert.equal(app.getServiceOrderPayment(order).balanceDue, 110);
  assert.equal(order.items[0].description, "Lona");
  assert.equal(order.items[0].detail, "2 m²");
  assert.equal(order.clientName, "Cliente Atualizado");
  assert.equal(order.clientContact, "48 99999.0000");
  assert.equal(order.productionDeadline, "Amanhã");
  assert.equal(order.notes, "Revisado");
  assert.equal(order.updatedAt, "2026-11-30T12:00:00.000Z");
  assert.equal(app.mergeState(state).serviceOrders[0].total, 150);
});

test("salvar novo mantém a O.S. original; pagamento acima do novo total impede substituição", () => {
  const state = app.createDefaultState();
  state.quoteHistory = [{ ...original }];
  state.serviceOrders = [{ id: "os-1", quoteId: original.id, number: "00001-2026", total: 100, paidAmount: 90 }];
  assert.equal(app.saveQuoteHistoryRecord(state, edited, { mode: "replace", quoteId: "inexistente" }), null);
  assert.equal(app.saveQuoteHistoryRecord(state, { ...edited, total: 80 }, { mode: "replace", quoteId: original.id }), null);
  assert.equal(state.quoteHistory.length, 1);
  assert.equal(state.quoteHistory[0].total, 100);
  assert.equal(state.serviceOrders[0].total, 100);
  const copy = app.saveQuoteHistoryRecord(state, edited, { mode: "new", now: new Date("2026-11-30T12:00:00.000Z") });
  assert.equal(state.quoteHistory.length, 2);
  assert.equal(copy.status, "Pendente");
  assert.equal(state.quoteHistory[1].total, 100);
  assert.equal(state.serviceOrders[0].quoteId, original.id);
  assert.equal(state.serviceOrders[0].paidAmount, 90);
});
