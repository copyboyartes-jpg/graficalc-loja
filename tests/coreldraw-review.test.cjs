const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const vm=require("node:vm");
const {randomUUID}=require("node:crypto");
const {createCorelApi}=require("../server/corel-inbox.js");
const clone=structuredClone;
const box = {window:{BLOCK_CATALOG:[]},document:{},URLSearchParams,Intl,crypto:{randomUUID}};
vm.createContext(box);
vm.runInContext(readFileSync(require("node:path").join(__dirname,"..","app.mjs"),"utf8")
  .split('if (typeof window !== "undefined" && typeof document !== "undefined")')[0],box);
const cfg=box.createDefaultConfig();
const catalog=clone(box.corelReviewCatalog(cfg));
const makeId=n=>n.toString(16).padStart(32,"0");
const paper=catalog.find(x=>x.tab==="impressos"&&x.field==="media");
const job=(n)=>({id:makeId(n),tab:"impressos",w:"90",h:"50",q:25,product:"",media:paper.id});
function memory(){
  const db=new Map();
  return {read:async k=>clone(db.get(k)),create:async row=>db.set(row.id,clone(row)),compare:async(row,change)=>{
    if (db.get(row.id).revision!==row.revision) return false;
    db.set(row.id,clone({...row,...change,revision:row.revision+1}));return true;
  }};
}
test("caixas isoladas, somente envio pelo Corel, nenhum envio perdido em paralelo",async()=>{
  const run=createCorelApi({db:memory(),password:"senha-de-teste"});
  await assert.rejects(run({action:"register",password:"errada",catalog}), {status:401});
  const a=await run({action:"register",password:"senha-de-teste",catalog});
  const b=await run({action:"register",password:"senha-de-teste",catalog});
  const send=(item,token=a.sendToken)=>run({action:"append",item},token);
  await assert.rejects(run({action:"list"},a.sendToken),{status:401});
  await assert.rejects(send(job(10),a.readToken),{status:401});
  await assert.rejects(send({...job(10),media:"inexistente"}),{status:422});
  await assert.rejects(send({...job(10),name:"arquivo de cliente"}),{status:400});
  await Promise.all([send(job(11)),send(job(12)),send(job(13))]);
  assert.equal((await run({action:"list"},b.readToken)).items.length,0);
  assert.deepEqual((await run({action:"list"},a.readToken)).items.map(x=>x.id).sort(),[11,12,13].map(makeId));
  await run({action:"ack",ids:[makeId(12)]},a.readToken);
  assert.equal((await send(job(12))).duplicate,true);
  assert.equal((await run({action:"list"},a.readToken)).items.length,2);
  const updated=catalog.filter(x=>x.id!==paper.id);
  await run({action:"sync-catalog",catalog:updated},a.readToken);
  await assert.rejects(send(job(14)),{status:422});
  await assert.rejects(run({action:"revoke"},a.sendToken),{status:401});
  await run({action:"revoke"},a.readToken);
  await assert.rejects(send(job(15)),{status:401});
});
test("aprovar no atual preserva cliente; descartar abre outro e só remove o rascunho atual",()=>{
  const state=box.createDefaultState();
  state.client.name="Cliente A";
  state.quoteNotes="Não editar ao receber";
  state.editingQuoteId="historico-a";
  state.quoteHistory=[{id:"historico-a"}];
  const a=makeId(1), b=makeId(2), c=makeId(3);
  const book={version:2,workspace:makeId(8),active:a,drafts:[box.corelDraftRecord(state,a),box.corelDraftRecord(state,b)]};
  const j=job(20);
  const result=box.corelApplyReviewBatch(book,state,[j],"current",cfg,"");
  const updated=result.next.drafts.find(x=>x.id===a);
  assert.equal(updated.snapshot.client.name,"Cliente A");
  assert.equal(updated.snapshot.colorPrintItems[0].paperType,paper.id);
  assert.equal(updated.snapshot.colorPrintItems[0].widthMm,9);
  assert.equal(book.drafts[0].snapshot.colorPrintItems.length,2);
  assert.equal(state.quoteNotes,"Não editar ao receber");
  const next=box.corelApplyReviewBatch(result.next,state,[job(21)],"new",cfg,c).next;
  assert.equal(next.active,c);
  assert.equal(next.drafts.some(x=>x.id===a),false);
  assert.equal(next.drafts.find(x=>x.id===b).snapshot.client.name,"Cliente A");
  assert.equal(next.drafts.find(x=>x.id===c).snapshot.client.name,"");
  assert.equal(state.quoteHistory[0].id,"historico-a");
  assert.equal(box.corelApplyReviewBatch(next,state,[job(21)],"current",cfg,"").added,0);
});
test("m² encaminha produto e mídia reais, e mídia removida não permite descartar o rascunho",()=>{
  const p=catalog.find(x=>x.tab==="m2"&&x.field==="product");
  const m=catalog.find(x=>x.tab==="m2"&&x.field==="media");
  const j={...job(25),tab:"m2",product:p.id,media:m.id};
  const state=box.createDefaultState();state.client.name="Preservar";
  const b={active:makeId(1),drafts:[box.corelDraftRecord(state,makeId(1))]};
  const result=box.corelApplyReviewBatch(b,state,[j],"current",cfg,"");
  const row=result.next.drafts[0].snapshot.m2Items[0];
  assert.equal(row.productId,p.id);
  assert.equal(row.mediaId,m.id);
  assert.throws(()=>box.corelApplyReviewBatch(b,state,[{...j,media:"inexistente"}],"new",cfg,makeId(5)));
  assert.equal(b.drafts[0].snapshot.client.name,"Preservar");
});
test("fila ocupa primeiro os espaços vazios em cada uma das cinco abas e só depois acrescenta",()=>{
  const lists={"m2":"m2Items","metro-linear":"linearMeterItems","impressos":"colorPrintItems","credenciais":"credentialItems","resinados":"resinItems"};
  for(const [tab,list] of Object.entries(lists)){
    const product=catalog.find(x=>x.tab===tab&&x.field==="product");
    const media=catalog.find(x=>x.tab===tab&&x.field==="media"&&(x.parent===(tab==="metro-linear"?product.id:"")));
    const make=(n)=>({...job(n),tab,product:product?.id||"",media:media?.id||""});
    const state=box.createDefaultState(), a=makeId(1);
    const b={active:a,drafts:[box.corelDraftRecord(state,a)]};
    const s1=box.corelApplyReviewBatch(b,state,[make(90)],"current",cfg,"");
    let snap=s1.next.drafts[0].snapshot;
    assert.equal(snap[list].length,2,tab);
    assert.equal(snap[list][0].id,"corel-"+makeId(90),tab);
    const restored=box.mergeState(snap);
    const s2=box.corelApplyReviewBatch(s1.next,restored,[make(91),make(92)],"current",cfg,"");
    snap=s2.next.drafts[0].snapshot;
    assert.deepEqual(Array.from(snap[list],x=>x.id),[90,91,92].map(n=>"corel-"+makeId(n)),tab);
    assert.equal(box.corelApplyReviewBatch(s2.next,box.mergeState(snap),[make(90)],"current",cfg,"").added,0);
  }
});
test("não sobrescreve campos parciais, acabamentos, mídia escolhida ou linhas Corel já usadas",()=>{
  const fields=[["m2Items","m2",{widthMm:13}],["m2Items","m2",{finishIds:["laminacao"]}],["m2Items","m2",{mediaId:"escolhida"}],
    ["colorPrintItems","impressos",{size:"A3"}],["credentialItems","credenciais",{quantity:"2"}],
    ["resinItems","resinados",{description:"Personalizado"}],["linearMeterItems","metro-linear",{linearMeters:2}]];
  for(const [list,tab,change] of fields) {
    const state=box.createDefaultState();
    Object.assign(state[list][0],change);state[list][1].id="corel-"+makeId(100);
    const before=clone(state[list]);
    const r=box.appendCorelDrawDraft(state,{tab,id:makeId(101),widthMm:90,heightMm:50,quantity:2});
    assert.equal(r.index,2);
    assert.deepEqual(clone(state[list].slice(0,2)),before);
  }
  const state=box.createDefaultState();
  Object.assign(state.credentialItems[0],{widthCm:"0,0",heightCm:"0",quantity:"0"});
  assert.equal(box.appendCorelDrawDraft(state,{tab:"credenciais",id:makeId(102),widthMm:90,heightMm:50,quantity:2}).index,0);
});
