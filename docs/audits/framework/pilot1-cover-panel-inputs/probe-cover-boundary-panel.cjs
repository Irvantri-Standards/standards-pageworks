// Draft probe for the 12 cover length-boundary and 3 waiver panel rows. Not an accepted harness; acceptance is a freeze decision.
// Usage: NODE_PATH=<global node_modules> node probe-cover-boundary-panel.cjs <subject>/dist
const {chromium}=require('playwright');
const fs=require('fs'),http=require('http'),path=require('path');
const root=process.argv[2];
const pre=JSON.parse(fs.readFileSync(path.join(__dirname,'..','pilot1-storage-import-inputs/cover-preflight-inputs.json')));
const bnd=JSON.parse(fs.readFileSync(path.join(__dirname,'..','pilot1-storage-import-inputs/cover-boundary-inputs.json')));
const bundle=JSON.parse(fs.readFileSync(path.join(__dirname,'..','pilot1-reconciliation/workspace-roundtrip.pageworks.json')));
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let p=path.join(root,q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();}else{r.writeHead(200,{'content-type':types[path.extname(p)]||'application/octet-stream'});r.end(d);}});});
(async()=>{
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port;
const br=await chromium.launch();
async function run(over){
 const items=JSON.parse(JSON.stringify(bundle.items));
 const d=items.find(x=>x.id===pre.documentId);
 Object.assign(d.draft.cover,over);
 const ctx=await br.newContext({viewport:{width:1440,height:900}});
 const pg=await ctx.newPage();
 await pg.addInitScript(([k,v,tk,tv])=>{localStorage.setItem(k,JSON.stringify(v));localStorage.setItem(tk,tv);},['pageworks-workspace-library-v1',items,'pageworks-theme-v1','light']);
 await pg.goto(base+'/#doc/'+pre.documentId);
 await pg.waitForSelector('#btn-pages-tab-preflight',{timeout:8000});
 await pg.click('#btn-pages-tab-preflight');
 await pg.waitForSelector('#pw-doc-preflight-panel');
 const t=await pg.locator('#pw-doc-preflight-panel').innerText();
 await ctx.close();return t;
}
const base0={...pre.controlOverrides,...bnd.controlOverrides};
const out={control:await run(base0),length:{},waiver:{}};
const lenLines=(t)=>t.split('\n').filter(l=>/characters; it fits/.test(l));
out.controlLengthLines=lenLines(out.control);
for(const [n,c] of Object.entries(bnd.lengthBoundaries)){
 const atMax=c.control||c.repeat.repeat(c.max), over=c.trigger||c.repeat.repeat(c.max+1);
 const a=await run({...base0,[c.field]:atMax}), b=await run({...base0,[c.field]:over});
 out.length[n]={max:c.max,atMaxLen:atMax.length,overLen:over.length,atMaxLines:lenLines(a),overLines:lenLines(b),overHasTag:b.includes('E01 §5.5.4')};
}
for(const [n,c] of Object.entries(bnd.waiverChecks)){
 out.waiver[n]=[];
 for(const v of c.values){const t=await run({...base0,[c.field]:v});out.waiver[n].push({value:v,hit:t.includes(c.message),tag:t.includes('E02 §5.3.5'),ctl:out.control.includes(c.message)});}
}
console.log(JSON.stringify(out,null,1));
await br.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
