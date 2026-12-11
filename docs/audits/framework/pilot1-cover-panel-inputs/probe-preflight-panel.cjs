// Draft capability probe for the Pilot 1 cover Preflight panel rows. Not an accepted harness; acceptance is a freeze decision.
const {chromium}=require('playwright');
const fs=require('fs'),http=require('http'),path=require('path');
const root=process.argv[2];
const inputs=JSON.parse(fs.readFileSync(path.join(__dirname,'..','pilot1-storage-import-inputs/cover-preflight-inputs.json')));
const bundle=JSON.parse(fs.readFileSync(path.join(__dirname,'..','pilot1-reconciliation/workspace-roundtrip.pageworks.json')));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let p=path.join(root,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();}else{r.writeHead(200,{'content-type':types[path.extname(p)]||'application/octet-stream'});r.end(d);}});});
(async()=>{
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port;
const br=await chromium.launch();
async function run(over){
 const items=JSON.parse(JSON.stringify(bundle.items));
 const d=items.find(x=>x.id===inputs.documentId);
 Object.assign(d.draft.cover,over);
 const ctx=await br.newContext({viewport:{width:1440,height:900}});
 const pg=await ctx.newPage();
 await pg.addInitScript(([k,t,v,tk,tv])=>{localStorage.setItem(k,JSON.stringify(v));localStorage.setItem(tk,tv);},['pageworks-workspace-library-v1',0,items,'pageworks-theme-v1','light']);
 await pg.goto(base+'/#doc/'+inputs.documentId);
 await pg.waitForSelector('#btn-pages-tab-preflight',{timeout:8000});
 await pg.click('#btn-pages-tab-preflight');
 await pg.waitForSelector('#pw-doc-preflight-panel');
 const t=await pg.locator('#pw-doc-preflight-panel').innerText();
 await ctx.close();return t;
}
const out={};
out.control=await run(inputs.controlOverrides);
for(const [n,c] of Object.entries(inputs.cases)){
 for(const v of c.values){
  const t=await run({...inputs.controlOverrides,[c.field]:v});
  out[n+'='+JSON.stringify(v)]={hit:t.includes(c.message),tag:t.includes(c.rule),ctl:out.control.includes(c.message)};
 }
}
console.log(JSON.stringify(out,null,1));
await br.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
