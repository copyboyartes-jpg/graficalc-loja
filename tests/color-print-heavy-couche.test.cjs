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

function calculate(paperType, size, quantity, extra = {}, config = app.createDefaultConfig()) {
  const state = app.createDefaultState();
  Object.assign(state.colorPrintItems[0], {
    description: "Teste de encaixe",
    paperType,
    size,
    widthMm: 15,
    heightMm: 15,
    quantity,
    ...extra,
  });
  return app.calculateColorPrintWorkbook(state, config).rows[0];
}

test("somente couche 250g e 300g usam 305 x 457 mm no lugar da folha A3", () => {
  const config = app.createDefaultConfig();
  for (const paper of ["Couche 250g", "Couche 300g", "Papel couche 250g", "Papel couche 300g"]) {
    const sheet = app.getColorPrintSheetDefinition("A3", config, paper);
    assert.equal(sheet.widthMm, 457, paper);
    assert.equal(sheet.heightMm, 305, paper);
    assert.equal(sheet.label, "305 x 457 mm (12 x 18 pol.)", paper);
  }
  for (const paper of ["Couche 170g", "Offset 240g", "Reciclato 240g"]) {
    const sheet = app.getColorPrintSheetDefinition("A3", config, paper);
    assert.equal(sheet.widthMm, 420, paper);
    assert.equal(sheet.heightMm, 297, paper);
  }
});

test("encaixe personalizado em couche 250g e 300g usa a folha maior e a tabela A3", () => {
  const config = app.createDefaultConfig();
  config.colorPrintPricingA3["250g"] = [{ min: 1, value: 7 }];
  config.colorPrintPricingA3["300g"] = [{ min: 1, value: 9 }];
  config.colorPrintPricing["250g"] = [{ min: 1, value: 99 }];
  config.colorPrintPricing["300g"] = [{ min: 1, value: 99 }];
  for (const [paper, unit] of [["Couche 250g", 7], ["Couche 300g", 9]]) {
    const row = calculate(paper, "Tamanho personalizado", 12, {}, config);
    assert.equal(row.itemsPerSheet, 6, paper); // seis peças de 15 x 15 cm por folha
    assert.equal(row.a4Sheets, 2, paper);
    assert.equal(row.printTotal, 2 * unit, paper);
    assert.equal(row.sheetSizeLabel, "305 x 457 mm (12 x 18 pol.)", paper);
    assert.match(app.getColorPrintQuoteDetail(row), /15 x 15 cm.*Folha 305 x 457 mm/);
  }
  const standard = calculate("Offset 240g", "Tamanho personalizado", 12, { specialCut: true }, config);
  assert.equal(standard.itemsPerSheet, 2); // A3 comum de 420 x 297 mm
});

test("A3 de couche aparece como 12 x 18 no orçamento e mantém uma impressão por folha", () => {
  const row = calculate("Couche 300g", "A3", 3);
  assert.equal(row.a4Sheets, 3);
  assert.equal(row.a4Impressions, 3);
  assert.match(app.getColorPrintQuoteDetail(row), /3 unidades \| 305 x 457 mm \(12 x 18 pol\.\) \| Couche 300g/);
  assert.match(app.buildColorPrintSizeOptions(row), /value="A3" selected>305 x 457 mm/);
});

test("somar o mesmo couche reúne personalizado e formato inteiro na faixa A3", () => {
  const config = app.createDefaultConfig();
  config.colorPrintPricingA3["250g"] = [{ min: 1, value: 10 }, { min: 11, value: 8 }];
  const state = app.createDefaultState();
  Object.assign(state.colorPrintItems[0], { description: "Folha", paperType: "Couche 250g", size: "A3", quantity: 6 });
  Object.assign(state.colorPrintItems[1], { description: "Peças", paperType: "Couche 250g", size: "Tamanho personalizado", widthMm: 15, heightMm: 15, quantity: 36 });
  state.colorPrintCalcMode = "Somar mesmo papel";
  const rows = app.calculateColorPrintWorkbook(state, config).rows;
  assert.equal(rows[0].printTotal, 48);
  assert.equal(rows[1].printTotal, 48);
});

test("apostilas identificam folha do miolo, capa e contracapa em couche pesado", () => {
  const row = {
    size: "A3", finishing: "Livreto", printType: "Colorido laser", innerPaper: "Couche 250g",
    coverType: "Colorida frente e verso", coverPaper: "Papel couche 300g",
    backCoverType: "Colorida só frente", backCoverPaper: "Papel couche 250g",
  };
  assert.match(app.getApostilaSizeDetail(row), /folha 305 x 457 mm/);
  const covers = app.buildApostilaCoverDetail(row);
  assert.match(covers, /Capa:.*Papel couche 300g \(folha 305 x 457 mm/);
  assert.match(covers, /Contracapa:.*Papel couche 250g \(folha 305 x 457 mm/);
});
