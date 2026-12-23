const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const app = { window: { BLOCK_CATALOG: [] }, document: {}, URLSearchParams, Intl };
vm.createContext(app);
const source = fs.readFileSync(path.join(__dirname, "..", "app.mjs"), "utf8")
  .split('if (typeof window !== "undefined" && typeof document !== "undefined")')[0];
vm.runInContext(source, app);

const sampleId = "0123456789abcdeffedcba9876543210";
const sample = (tab = "m2", params = "") =>
  `#corel?v=1&tab=${tab}&w=1000.50&h=700.25&q=3&id=${sampleId}${params}`;
const plain = (obj) => JSON.parse(JSON.stringify(obj));

test("handshake validates route, precision, quantity, and exact fields", () => {
  assert.equal(app.parseCorelDrawHandoff("#other"), null);
  assert.deepEqual(plain(app.parseCorelDrawHandoff(sample())), {
    tab: "m2", widthMm: 1000.5, heightMm: 700.25, quantity: 3, id: sampleId,
  });
  for (const bad of [
    sample("historico"), sample("__proto__"), sample("m2", "&q=1"), sample("m2", "&secret=abc"),
    sample().replace("q=3", "q=0"), sample().replace("q=3", "q=3.5"), sample().replace("q=3", "q=1000000"),
    sample().replace("1000.50", "0"), sample().replace("1000.50", "1e3"), sample().replace("1000.50", "100000.01"),
    sample().replace("1000.50", "-100"), sample().replace(sampleId, "bad"), sample().replace("v=1", "v=2"),
  ]) assert.throws(() => app.parseCorelDrawHandoff(bad));
});

test("five destinations preserve the actual units and drafts", () => {
  const routes = {
    "m2": ["m2Items", { widthMm: 100.05, heightMm: 70.025, measureUnit: "cm", quantity: 3 }],
    "metro-linear": ["linearMeterItems", { widthCm: 100.05, heightCm: 70.025, linearMeters: 0, quantity: 3 }],
    "impressos": ["colorPrintItems", { widthMm: 100.05, heightMm: 70.025, size: "Tamanho personalizado", quantity: 3 }],
    "credenciais": ["credentialItems", { widthCm: "100.05", heightCm: "70.025", quantity: "3" }],
    "resinados": ["resinItems", { widthMm: 1000.5, heightMm: 700.25, quantity: 3 }],
  };
  for (const [tab, [list, fields]] of Object.entries(routes)) {
    const s = app.createDefaultState();
    s[list][0].description = "Item anterior";
    s.quoteNotes = "Preservar";
    const before = plain(s);
    const data = app.parseCorelDrawHandoff(sample(tab));
    const r = app.appendCorelDrawDraft(s, data);
    const row = s[list][r.index];
    assert.equal(r.added, true);
    for (const [key, value] of Object.entries(fields)) assert.equal(row[key], value);
    assert.equal(r.index, 1);
    assert.equal(s[list].length, 2);
    assert.deepEqual(plain(s[list][0]), before[list][0]);
    for (const key of Object.keys(before)) if (key !== list) assert.deepEqual(plain(s[key]), before[key]);
    const afterReload = app.mergeState(plain(s));
    assert.equal(app.appendCorelDrawDraft(afterReload, data).added, false);
    assert.equal(afterReload[list].filter(x => x.id === `corel-${sampleId}`).length, 1);
  }
});
