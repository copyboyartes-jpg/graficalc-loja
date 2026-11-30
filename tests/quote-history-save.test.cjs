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
const edited = { title: "Adesivos e lona", clientId: "client-1", total: 150, items: [{ description: "Lona", total: 150 }], snapshot: { client: { name: "Cliente" } } };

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

test("orçamento com O.S. ou ausente não pode ser substituído", () => {
  const state = app.createDefaultState();
  state.quoteHistory = [{ ...original }];
  state.serviceOrders = [{ id: "os-1", quoteId: original.id }];
  assert.equal(app.saveQuoteHistoryRecord(state, edited, { mode: "replace", quoteId: original.id }), null);
  assert.equal(app.saveQuoteHistoryRecord(state, edited, { mode: "replace", quoteId: "inexistente" }), null);
  assert.equal(state.quoteHistory.length, 1);
  assert.equal(state.quoteHistory[0].total, 100);
  const copy = app.saveQuoteHistoryRecord(state, edited, { mode: "new", now: new Date("2026-11-30T12:00:00.000Z") });
  assert.equal(state.quoteHistory.length, 2);
  assert.equal(copy.status, "Pendente");
  assert.equal(state.quoteHistory[1].total, 100);
});
