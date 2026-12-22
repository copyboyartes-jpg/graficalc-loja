"use strict";
const { randomBytes, createHash, timingSafeEqual } = require("node:crypto");
const tokenPattern = /^ci3\.([a-f0-9]{32})\.([a-f0-9]{64})$/;
const itemId = /^[a-f0-9]{32}$/;
const tabs = new Set(["m2","metro-linear","impressos","credenciais","resinados"]);
const DAY = 86400000;
const RETENTION = 7 * DAY;
const LIMIT = 250;
const fail = (status, message) => Object.assign(new Error(message), { status });
const digest = (s) => createHash("sha256").update(s).digest("hex");
const equal = (a, b) => timingSafeEqual(Buffer.from(digest(String(a)), "hex"), Buffer.from(digest(String(b)), "hex"));
const generate = (n) => randomBytes(n).toString("hex");
const validString = (x, check) => typeof x === "string" && check.test(x);
function cleanJob(obj) {
  if (!obj || typeof obj !== "object" || Object.keys(obj).length !== 7
      || !validString(obj.id,itemId) || !tabs.has(obj.tab)) throw fail(400,"Envio inválido.");
  const measure = (x) => {
    if (!validString(x,/^[0-9]{1,6}(?:\.[0-9]{1,2})?$/) || +x < .01 || +x > 100000) throw fail(400,"Medida inválida.");
    return x;
  };
  if (!Number.isSafeInteger(obj.q) || obj.q < 1 || obj.q > 999999) throw fail(400,"Quantidade inválida.");
  if (!label(obj.product,true) || !label(obj.media,true)) throw fail(400,"Produto ou mídia inválidos.");
  return { id:obj.id, tab:obj.tab, w:measure(obj.w), h:measure(obj.h), q:obj.q, product:obj.product, media:obj.media };
}
const label = (x,empty=false) => typeof x==="string" && x.length <= 120 && (empty || x.length>0) && !/[\u0000-\u001f\u007f]/.test(x);
function normalizeCatalog(input) {
  if (!Array.isArray(input) || input.length > 500 || !input.length) throw fail(400,"Catálogo inválido.");
  const seen=new Set();
  return input.map(x=>{
    if (!x || !tabs.has(x.tab) || !["product","media"].includes(x.field) || !label(x.id) || !label(x.label) || !label(x.parent,true)) throw fail(400,"Catálogo inválido.");
    const key=JSON.stringify([x.tab,x.field,x.parent,x.id]);
    if (seen.has(key)) throw fail(400,"Produto duplicado no catálogo.");
    seen.add(key);
    return {tab:x.tab,field:x.field,id:x.id,label:x.label,parent:x.parent};
  });
}
function allowedJob(job,catalog) {
  const rows=catalog.filter(x=>x.tab===job.tab);
  const find = (field,id,parent) => rows.find(x=>x.field===field && x.id===id && x.parent===parent);
  const needsProduct = ["m2","metro-linear"].includes(job.tab);
  if (needsProduct ? !find("product",job.product,"") : Boolean(job.product)) return false;
  const parent = job.tab==="metro-linear" ? job.product : "";
  const options = rows.filter(x=>x.field==="media" && x.parent===parent);
  const needsMedia = job.tab!=="m2" && options.length>0;
  return job.media ? Boolean(find("media",job.media,parent)) : !needsMedia;
}
function createCorelApi({ db, password, clock = Date.now }) {
  const read = async (token, role) => {
    const match = typeof token === "string" && token.match(tokenPattern);
    if (!match) throw fail(401,"Código do Corel inválido.");
    const row = await db.read(match[1]);
    const hash = role === "send" ? row?.send_hash : row?.read_hash;
    if (!hash || !equal(hash,digest(match[2])) || row.revoked) throw fail(401,"Código do Corel inválido ou revogado.");
    return row;
  };
  return async function action(body, org) {
    if (!body || typeof body.action !== "string") throw fail(400,"Ação inválida.");
    if (body.action === "register") {
      if (!password || typeof body.password !== "string" || body.password.length > 300 || !equal(body.password,password)) {
        throw fail(401,"Senha das configurações incorreta ou não disponível.");
      }
      const id = generate(16), send = generate(32), browser = generate(32);
      await db.create({ id, send_hash:digest(send), read_hash:digest(browser), revision:0, items:[], receipts:[], catalog:normalizeCatalog(body.catalog), revoked:false });
      return { sendToken:`ci3.${id}.${send}`, readToken:`ci3.${id}.${browser}` };
    }
    const commands = new Set(["append","list","ack","revoke","catalog","sync-catalog"]);
    if (!commands.has(body.action)) throw fail(400,"Ação inválida.");
    const role = ["append","catalog"].includes(body.action) ? "send" : "read";
    const job = body.action === "append" ? cleanJob(body.item) : null;
    const selected = body.action === "ack" ? body.ids : null;
    if (body.action === "ack" && (!Array.isArray(selected) || selected.length < 1 || selected.length > LIMIT ||
      selected.some((id)=>!validString(id,itemId)))) throw fail(400,"Seleção inválida.");
    for (let retry=0; retry<10; retry++) {
      const row = await read(org,role);
      const now = clock();
      const pending = row.items.filter(x=>x.at > now-RETENTION);
      const seen = row.receipts.filter(x=>x.at > now-RETENTION).slice(-2000);
      if (body.action === "list") return { items:pending };
      if (body.action === "catalog") return { catalog:row.catalog };
      let change;
      if (body.action === "append") {
        if (seen.some(x=>x.id===job.id) || pending.some(x=>x.id===job.id)) return { accepted:true, duplicate:true };
        if (!allowedJob(job,row.catalog)) throw fail(422,"Produto ou mídia não constam no GrafiCalc. Atualize a lista e escolha novamente.");
        if (pending.length >= LIMIT) throw fail(409,"Fila cheia. Revise as medidas pendentes no GrafiCalc.");
        change = { items:[...pending,{...job,at:now}], receipts:seen };
      } else if (body.action === "ack") {
        const chosen = new Set(selected);
        const removed = pending.filter(x=>chosen.has(x.id));
        if (!removed.length) return { ok:true };
        change = { items:pending.filter(x=>!chosen.has(x.id)), receipts:[...seen,...removed.map(x=>({id:x.id,at:now}))].slice(-2000) };
      } else if (body.action === "sync-catalog") {
        const catalog=normalizeCatalog(body.catalog);
        if (JSON.stringify(catalog)===JSON.stringify(row.catalog)) return {ok:true};
        change={catalog};
      } else {
        change = { items:[], receipts:[], revoked:true };
      }
      if (await db.compare(row, change)) return body.action==="append" ? {accepted:true} : {ok:true};
    }
    throw fail(409,"A fila recebeu envios simultâneos. Tente novamente.");
  };
}
function supabaseQueue(env, fetcher = globalThis.fetch) {
  // Deliberately do not accept public/anon credentials for this table.
  const base = new URL(env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || "https://abiwcbjqlffgnrfenvwf.supabase.co");
  const token = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (base.protocol !== "https:" || !base.hostname.endsWith(".supabase.co") || !token) throw fail(503,"Fila indisponível nesta instalação.");
  const endpoint = new URL("/rest/v1/corel_review_inboxes",base);
  const request = async (method, fields, body, representation) => {
    const url = new URL(endpoint);
    for (const [k,v] of Object.entries(fields)) url.searchParams.set(k,v);
    const r=await fetcher(url,{method,headers:{
      apikey:token,Authorization:`Bearer ${token}`,"Content-Type":"application/json",
      Prefer:representation ? "return=representation" : "return=minimal",
    },body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",signal:AbortSignal.timeout(7000)});
    if (!r.ok) throw fail(503,"Fila temporariamente indisponível.");
    return representation ? r.json() : undefined;
  };
  return {
    read:async id=>(await request("GET",{id:`eq.${id}`,select:"id,send_hash,read_hash,revision,items,receipts,catalog,revoked",limit:"1"},undefined,true))[0] || null,
    create:row=>request("POST",{},row,false),
    compare:async (row,change)=>(await request("PATCH",{id:`eq.${row.id}`,revision:`eq.${row.revision}`,select:"id"},
      {...change,revision:row.revision+1,updated_at:new Date().toISOString()},true)).length===1,
  };
}
async function postBody(req) {
  let size=0;
  if (req.body && typeof req.body==="object" && !Buffer.isBuffer(req.body)) {
    if (Buffer.byteLength(JSON.stringify(req.body))>70000) throw fail(413,"Envio muito grande.");
    return req.body;
  }
  if (typeof req.body==="string" || Buffer.isBuffer(req.body)) {
    if (Buffer.byteLength(req.body)>70000) throw fail(413,"Envio muito grande.");
    try {return JSON.parse(req.body);} catch {throw fail(400,"Envio inválido.");}
  }
  const data=[];
  for await (const chunk of req) {
    size += Buffer.byteLength(chunk);
    if (size > 70000) throw fail(413,"Envio muito grande.");
    data.push(Buffer.from(chunk));
  }
  try {return JSON.parse(Buffer.concat(data).toString("utf8"));} catch {throw fail(400,"Envio inválido.");}
}
module.exports={createCorelApi,supabaseQueue,postBody};
