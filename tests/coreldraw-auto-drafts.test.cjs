const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { randomUUID } = require("node:crypto");
const app = { window: { BLOCK_CATALOG: [] }, document: {}, URLSearchParams, Intl, crypto: { randomUUID } };
vm.createContext(app);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "app.mjs"), "utf8")
  .split('if (typeof window !== "undefined" && typeof document !== "undefined")')[0], app);

const id = (n) => n.toString(16).padStart(32, "0");
const A = id(1), B = id(2), C = id(3);
function book() {
  const a = app.createDefaultState();
  a.client.name = "Cliente A";
  a.quoteNotes = "Nota que deve ficar no rascunho";
  return {version:2, workspace:id(55), active:A, drafts:[app.corelDraftRecord(a,A)]};
}
function envelope(n, draft=A, mode="current", from=draft) {
  const data = {draft, from, mode, payload:`#corel?v=1&tab=impressos&w=90&h=50&q=25&id=${id(n)}`};
  return [`envio-${id(n)}.txt`, JSON.stringify(data)];
}
const send = (b, n, dest, mode, from) => app.corelApplySpool(b,app.corelParseSpool(...envelope(n,dest,mode,from)));
const imported = (draft) => Array.from(draft.snapshot.colorPrintItems).filter(x => x.id.startsWith("corel-"));
test("abrir novo preserva A e envia a arte para B; vínculo de A não segue a tela", () => {
  const b = book();
  assert.equal(send(b,10,B,"new",A).added,true);
  assert.equal(b.active,B);
  assert.equal(b.drafts[0].snapshot.client.name,"Cliente A");
  assert.equal(b.drafts[0].snapshot.quoteNotes,"Nota que deve ficar no rascunho");
  assert.equal(b.drafts[1].snapshot.client.name,"");
  assert.equal(imported(b.drafts[0]).length,0);
  assert.equal(imported(b.drafts[1])[0].widthMm,9);
  assert.equal(send(b,11,A).added,true);
  assert.equal(b.active,B);
  assert.equal(imported(b.drafts[0]).length,1);
  assert.equal(imported(b.drafts[1]).length,1);
});
test("rascunho novo vinculado a A não interrompe C aberto durante o envio", () => {
  const b=book();
  b.drafts.push(app.corelDraftRecord(app.createDefaultState(),C));
  b.active=C;
  assert.equal(send(b,13,B,"new",A).added,true);
  assert.equal(b.active,C);
  assert.equal(imported(b.drafts[1]).length,0);
  assert.equal(imported(b.drafts[2]).length,1);
});
test("envio sem destino não cai no orçamento aberto; repetição não recria item removido", () => {
  const b=book();
  assert.equal(send(b,14,B),null);
  assert.equal(imported(b.drafts[0]).length,0);
  assert.equal(send(b,15,A).added,true);
  b.drafts[0].snapshot.colorPrintItems=b.drafts[0].snapshot.colorPrintItems.filter(x=>!x.id.startsWith("corel-"));
  const restored=app.corelReadBook(JSON.stringify(b));
  assert.equal(send(restored,15,A).added,false);
  assert.equal(imported(restored.drafts[0]).length,0);
});
test("arquivo adulterado, id divergente e destino inconsistente são rejeitados",() => {
  const [name, raw]=envelope(16);
  assert.throws(()=>app.corelParseSpool(name,raw.replace(id(16),id(17))));
  assert.throws(()=>app.corelParseSpool(name,raw.replace(`"from":"${A}"`,`"from":"${B}"`)));
  assert.throws(()=>app.corelParseSpool("../ativo.txt",raw));
});
