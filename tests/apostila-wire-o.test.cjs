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

function quote({ pages = 100, quantity = 1, ...overrides } = {}, config = app.createDefaultConfig()) {
  const state = app.createDefaultState();
  state.rows = [{ ...app.createDefaultRow(0), description: "Apostila", finishing: "Encadernação wire-o", pages, quantity, ...overrides }];
  return app.calculateWorkbook(state, config);
}

test("wire-o aplica as quatro faixas por folhas e quantidade de encadernações", () => {
  const cases = [
    [100, 1, 14.4], [100, 10, 14.4], [100, 11, 12.65],
    [101, 1, 19.8], [150, 11, 19.8], [151, 1, 29], [250, 11, 29],
  ];
  for (const [pages, quantity, unit] of cases) {
    const row = quote({ pages, quantity }).activeRows[0];
    assert.equal(row.bindingSheetsPerCopy, pages);
    assert.equal(row.finishingUnit, unit, `${pages} folhas, ${quantity} unidades`);
    assert.equal(row.finishingTotal, Math.round(quantity * unit * 100) / 100);
  }
});

test("wire-o usa folhas após imposição e não aplica desconto de capas plásticas", () => {
  const row = quote({ pages: 202, printMode: "Frente e verso", pagesPerSheet: 2, spiralOption: "Sem capas plásticas" }).activeRows[0];
  assert.equal(row.bindingSheetsPerCopy, 51);
  assert.equal(row.finishingUnit, 14.4);
  assert.equal(quote({ pages: 100, size: "A3" }).activeRows[0].finishingUnit, 14.4);
});

test("grupo wire-o soma as folhas e cobra um acabamento por exemplar", () => {
  const state = app.createDefaultState();
  state.rows = [
    { ...app.createDefaultRow(0), pages: 60, quantity: 11, finishing: "Encadernação wire-o", bindingGroup: "A" },
    { ...app.createDefaultRow(1), pages: 60, quantity: 11, finishing: "Encadernação wire-o", bindingGroup: "A" },
  ];
  const rows = app.calculateWorkbook(state, app.createDefaultConfig()).activeRows;
  assert.equal(rows[0].groupedSheetsPerCopy, 120);
  assert.equal(rows[0].finishingTotal, 11 * 19.8);
  assert.equal(rows[1].finishingTotal, 0);
  state.rows[1].finishing = "Encadernação espiral";
  const split = app.calculateWorkbook(state, app.createDefaultConfig());
  assert.equal(split.activeRows[0].finishingUnit, 12.65);
  assert.ok(split.activeRows[1].finishingUnit > 0);
  assert.match(split.warnings.join(" "), /encadernados separadamente/);
});

test("acima de 250 folhas mostra aviso e tabela pode ser editada nas configurações", () => {
  const config = app.createDefaultConfig();
  const overLimit = quote({ pages: 251 }, config);
  assert.equal(overLimit.activeRows[0].finishingUnit, 0);
  assert.match(overLimit.warnings.join(" "), /wire-o.*250 folhas/);
  const settings = app.createConfigSectionsMarkup(config, "basic", "calculo");
  assert.match(settings, /data-config-prefix="wire-o" data-config-key="upTo100"/);
  assert.match(settings, /data-config-prefix="wire-o" data-config-key="above10UpTo100"/);
  assert.match(settings, /data-config-prefix="wire-o" data-config-key="from101To150"/);
  assert.match(settings, /data-config-prefix="wire-o" data-config-key="from151To250"/);
  const saved = app.mergeConfig({ wireOPricing: { above10UpTo100: 13.5 } });
  assert.equal(quote({ pages: 100, quantity: 11 }, saved).activeRows[0].finishingUnit, 13.5);
  assert.equal(saved.wireOPricing.from101To150, 19.8);
  const legacy = app.createDefaultConfig();
  delete legacy.wireOPricing;
  assert.equal(app.mergeConfig(legacy).wireOPricing.upTo100, 14.4);
});
