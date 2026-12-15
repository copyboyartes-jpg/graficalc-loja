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

function calculate(paperType, quantity, options = {}, config = app.createDefaultConfig()) {
  const state = app.createDefaultState();
  Object.assign(state.colorPrintItems[0], {
    description: "Impresso com corte especial",
    paperType,
    size: "A3",
    quantity,
    specialCut: true,
    ...options,
  });
  return app.calculateColorPrintWorkbook(state, config);
}

test("todas as seis tabelas do print conservam seus preços por folha", () => {
  const cases = [
    ["Adesivo BOPP metalizado", [25, 18, 15, 16, 14, 12.5]],
    ["Adesivo vinil laser", [25, 17, 14, 13, 12, 11]],
    ["Adesivo papel", [20, 14, 13, 11, 10, 9.5]],
    ["Couche 250g", [20, 14, 12, 10, 9, 8.5]],
    ["Offset 240g", [20, 14, 12, 10, 9, 8.5]],
    ["Couche 300g", [25, 15, 13, 12, 11, 10]],
    ["Metalizado branco", [20, 15, 13, 12, 11, 9]],
    ["Metalizado amarelo", [20, 15, 13, 12, 11, 9]],
  ];
  for (const [paper, prices] of cases) {
    for (const [index, quantity] of [1, 2, 6, 11, 31, 101].entries()) {
      const row = calculate(paper, quantity).rows[0];
      assert.equal(row.printTotal, quantity * prices[index], `${paper}: ${quantity} folhas`);
      assert.equal(row.finalCutPrice, 0);
      assert.equal(row.size, paper.startsWith("Metalizado") ? "A4" : "A3");
    }
  }
});

test("tamanho personalizado usa folha do material e não cobra corte comum", () => {
  const row = calculate("Couche 250g", 12, {
    size: "Tamanho personalizado",
    widthMm: 10,
    heightMm: 14,
    cutPriceOverride: 99,
    printMode: "Frente e verso",
  }).rows[0];
  assert.equal(row.sheetSizeLabel, "A3");
  assert.equal(row.itemsPerSheet, 8);
  assert.equal(row.a4Sheets, 2);
  assert.equal(row.printTotal, 28);
  assert.equal(row.finalCutPrice, 0);
  assert.equal(row.printMode, "Só frente");
  assert.match(app.getColorPrintQuoteDetail(row), /Corte especial em máquina/);
});

test("corte especial mantém a impressão comum intacta quando desligado", () => {
  const regular = calculate("Couche 250g", 2, { specialCut: false }).rows[0];
  const special = calculate("Couche 250g", 2).rows[0];
  assert.equal(regular.specialCut, false);
  assert.equal(regular.printTotal, 17.6);
  assert.equal(special.printTotal, 28);
  assert.doesNotMatch(app.getColorPrintQuoteDetail(regular), /Corte especial/);
});

test("adesivos da tabela ativam corte especial e formato A3 ao serem escolhidos", () => {
  const row = calculate("Adesivo papel", 1, { specialCut: false, size: "A4" }).rows[0];
  assert.equal(row.specialCut, true);
  assert.equal(row.size, "A3");
  assert.equal(row.printTotal, 20);
});

test("somar mesmo papel usa a faixa conjunta sem misturar impressão comum", () => {
  const state = app.createDefaultState();
  state.colorPrintCalcMode = "Somar mesmo papel";
  Object.assign(state.colorPrintItems[0], { description: "Especial 1", paperType: "Couche 250g", size: "A3", quantity: 6, specialCut: true });
  Object.assign(state.colorPrintItems[1], { description: "Especial 2", paperType: "Couche 250g", size: "A3", quantity: 6, specialCut: true });
  let result = app.calculateColorPrintWorkbook(state, app.createDefaultConfig());
  assert.deepEqual(Array.from(result.activeRows, (row) => row.printTotal), [60, 60]);

  state.colorPrintItems[1].specialCut = false;
  result = app.calculateColorPrintWorkbook(state, app.createDefaultConfig());
  assert.equal(result.activeRows[0].printTotal, 72);
  assert.notEqual(result.activeRows[1].printTotal, 72);
});

test("configuração antiga ganha a tabela e edição permanece no cálculo", () => {
  const oldConfig = app.createDefaultConfig();
  delete oldConfig.colorSpecialCutPricing;
  const merged = app.mergeConfig(oldConfig);
  assert.equal(merged.colorSpecialCutPricing["papel-250-a3"][0].value, 20);
  merged.colorSpecialCutPricing["papel-250-a3"][0].value = 27;
  assert.equal(calculate("Couche 250g", 1, {}, merged).rows[0].printTotal, 27);
  const markup = app.createConfigSectionsMarkup(merged, "basic", "impressos");
  assert.match(markup, /Impressão com corte especial em máquina/);
  assert.match(markup, /data-config-prefix="special-cut-papel-250-a3"/);

  const state = app.createDefaultState();
  state.colorPrintItems[0].specialCut = true;
  state.colorPrintItems[0].paperType = "Couche 250g";
  assert.equal(app.mergeState(app.createQuoteHistorySnapshot(state)).colorPrintItems[0].specialCut, true);
});
