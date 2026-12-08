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

function makeState(rows, mode = "Independente") {
  const state = app.createDefaultState();
  state.colorPrintCalcMode = mode;
  while (state.colorPrintItems.length < rows.length) {
    state.colorPrintItems.push(app.createDefaultColorPrintRow(state.colorPrintItems.length));
  }
  rows.forEach((row, index) => Object.assign(state.colorPrintItems[index], {
    description: `Impresso ${index + 1}`,
    quantity: 6,
    ...row,
  }));
  return state;
}

test("somar o mesmo papel usa a faixa conjunta sem unir acabamentos e descontos", () => {
  const config = app.createDefaultConfig();
  config.colorPrintPricing["Sulfite 75g"] = [{ min: 1, value: 10 }, { min: 11, value: 5 }];
  const rows = [
    { paperType: "Sulfite 75g", cutPriceOverride: 7, discountValue: 2 },
    { paperType: "Sulfite 75g", artCreationFee: 3 },
  ];
  const separate = app.calculateColorPrintWorkbook(makeState(rows), config);
  const summed = app.calculateColorPrintWorkbook(makeState(rows, "Somar mesmo papel"), config);
  assert.equal(separate.rows[0].printTotal, 60);
  assert.equal(separate.rows[1].printTotal, 60);
  assert.equal(summed.rows[0].printTotal, 30);
  assert.equal(summed.rows[1].printTotal, 30);
  assert.equal(summed.rows[0].total, 35);
  assert.equal(summed.rows[1].total, 33);
  assert.equal(summed.totals.totalGeneral, 68);
  assert.equal(summed.totals.activeLines, 2);
});

test("papéis diferentes e tabelas A3/A4 não compartilham a faixa", () => {
  const config = app.createDefaultConfig();
  config.colorPrintPricing["170g"] = [{ min: 1, value: 10 }, { min: 11, value: 5 }];
  config.colorPrintPricingA3["170g"] = [{ min: 1, value: 20 }, { min: 11, value: 15 }];
  const state = makeState([
    { paperType: "Couche 170g" },
    { paperType: "Offset 170g" },
    { paperType: "Couche 170g", size: "A3" },
  ], "Somar mesmo papel");
  const workbook = app.calculateColorPrintWorkbook(state, config);
  assert.deepEqual(Array.from(workbook.rows, (row) => row.printTotal), [60, 60, 120]);
});

test("frente e verso soma impressões; ímã soma folhas físicas", () => {
  const config = app.createDefaultConfig();
  config.colorPrintPricing["Sulfite 75g"] = [{ min: 1, value: 10 }, { min: 11, value: 5 }];
  const duplex = makeState([
    { paperType: "Sulfite 75g", quantity: 3, printMode: "Frente e verso" },
    { paperType: "Sulfite 75g", quantity: 5 },
  ], "Somar mesmo papel");
  assert.deepEqual(Array.from(app.calculateColorPrintWorkbook(duplex, config).rows, (row) => row.printTotal), [30, 25]);

  const magnet = makeState([
    { paperType: "Ímã de geladeira", quantity: 6, printMode: "Frente e verso" },
    { paperType: "Ímã de geladeira", quantity: 6 },
  ], "Somar mesmo papel");
  assert.deepEqual(Array.from(app.calculateColorPrintWorkbook(magnet, config).rows, (row) => row.printTotal), [192, 96]);
});

test("tamanho personalizado compartilha a faixa A4 do mesmo papel", () => {
  const config = app.createDefaultConfig();
  config.colorPrintPricing["Sulfite 75g"] = [{ min: 1, value: 10 }, { min: 11, value: 5 }];
  const state = makeState([
    { paperType: "Sulfite 75g", size: "A4", quantity: 10 },
    { paperType: "Sulfite 75g", size: "Tamanho personalizado", widthMm: 10, heightMm: 14, quantity: 4 },
  ], "Somar mesmo papel");
  const workbook = app.calculateColorPrintWorkbook(state, config);
  assert.equal(workbook.rows[0].printTotal, 50);
  assert.equal(workbook.rows[1].printTotal, workbook.rows[1].a4Impressions * 5);
});

test("modo de soma permanece ao salvar e reabrir orçamento", () => {
  const state = makeState([{ paperType: "Sulfite 75g" }], "Somar mesmo papel");
  const snapshot = app.createQuoteHistorySnapshot(state);
  const reopened = app.createDefaultState();
  assert.equal(app.applyQuoteHistorySnapshot(reopened, snapshot), true);
  assert.equal(reopened.colorPrintCalcMode, "Somar mesmo papel");
  assert.equal(app.mergeState(state).colorPrintCalcMode, "Somar mesmo papel");
  assert.equal(app.mergeState({}).colorPrintCalcMode, "Independente");
});
