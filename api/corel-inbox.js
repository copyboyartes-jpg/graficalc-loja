"use strict";
const {createCorelApi,supabaseQueue,postBody} = require("../server/corel-inbox.js");
module.exports = async (req,res) => {
  res.setHeader("Cache-Control","no-store, private");
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options","nosniff");
  if(req.method!=="POST") {
    res.setHeader("Allow","POST");
    res.statusCode=405;
    return res.end(JSON.stringify({error:"Método inválido."}));
  }
  try {
    const body=await postBody(req);
    if(body?.action==="register" && req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"]!=="same-origin") {
      res.statusCode=403;
      return res.end(JSON.stringify({error:"Cadastre o Corel dentro do GrafiCalc."}));
    }
    const run=createCorelApi({db:supabaseQueue(process.env),password:process.env.CONFIG_ACCESS_PASSWORD});
    const data=await run(body,req.headers.authorization?.replace(/^Bearer /,""));
    res.statusCode=200;
    if (body.action==="catalog" && req.headers.accept==="text/plain") {
      res.setHeader("Content-Type","text/plain; charset=utf-8");
      return res.end(data.catalog.map(x=>[x.tab,x.field,x.parent,x.id,x.label].join("\t")).join("\n"));
    }
    return res.end(JSON.stringify(data));
  } catch(e) {
    res.statusCode=e.status || 503;
    return res.end(JSON.stringify({error:e.status ? e.message : "Fila temporariamente indisponível."}));
  }
};
