const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "app.mjs"), "utf8")
  .split('if (typeof window !== "undefined" && typeof document !== "undefined")')[0];
const app = { window: { BLOCK_CATALOG: [] }, Intl, URL, console };
vm.createContext(app);
vm.runInContext(source, app);

function calculate(rows) {
  const state = app.createDefaultState();
  state.m2CalcMode = "Somar materiais iguais";
  state.m2Items = rows.map((row, index) => ({
    ...app.createDefaultM2Row(index),
    productId: "digital-cut",
    widthMm: 20,
    heightMm: 50,
    quantity: 1,
    ...row,
  }));
  return app.calculateM2WorkbookFromConfig(state, app.createDefaultConfig());
}

test("adesivo brilho e fosco não compartilham o valor mínimo", () => {
  const different = calculate([
    { mediaId: "adesivo-branco-brilho" },
    { mediaId: "adesivo-branco-fosco" },
  ]);
  assert.equal(different.totals.totalGeneral, 66);
  assert.deepEqual(Array.from(different.activeRows, (row) => row.total), [33, 33]);
  assert.deepEqual(Array.from(different.activeRows, (row) => row.minimumApplied), [true, true]);

  const same = calculate([
    { mediaId: "adesivo-branco-brilho" },
    { mediaId: "adesivo-branco-brilho" },
  ]);
  assert.equal(same.totals.totalGeneral, 33);
});

test("faixas de preço consideram produto e mídia juntos", () => {
  const result = calculate([
    { mediaId: "adesivo-branco-brilho", widthMm: 100, heightMm: 150 },
    { mediaId: "adesivo-branco-brilho", widthMm: 100, heightMm: 150 },
    { mediaId: "adesivo-branco-fosco", widthMm: 100, heightMm: 150 },
  ]);
  assert.deepEqual(Array.from(result.activeRows, (row) => row.tierValue), [93.5, 93.5, 99]);
  assert.equal(result.activeRows[0].groupedPricingArea, result.activeRows[1].groupedPricingArea);
  assert.equal(result.activeRows[2].groupedPricingArea, result.activeRows[2].effectiveArea);
});

test("item sem mídia selecionada não se mistura com mídia definida", () => {
  const result = calculate([
    { mediaId: "" },
    { mediaId: "adesivo-branco-brilho" },
  ]);
  assert.equal(result.totals.totalGeneral, 66);
});
