import json,os,re,hashlib,sys,copy
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),*['..']*5,'scripts/inspection'))
from inspection_core import digest
F='docs/audits/framework/pilot1-freeze-draft/'; D='docs/audits/framework/pilot1-freeze-package/fixtures/'
rd=lambda p:open(p,encoding='utf-8').read()
led=json.loads(rd(F+'ledger-draft.json')); cat=rd(F+'catalog.json')
pt=rd(F+'plan-draft.md'); m=re.search(r'(<!-- inspection-plan-facts:0.2.0-pilot -->\n```json\n)(.*?)(\n```)',pt,re.S); plan=json.loads(m.group(2))
have={p['id'] for p in led['fixturePins']}
for fid in ('populated','figures','storage'):
    if fid in have: continue
    h=hashlib.sha256(open(D+fid+'.json','rb').read()).hexdigest()
    pin={'id':fid,'variant':'pilot1-r1','reference':{'kind':'artifact','namespace':'standards-pageworks/pilot1','revision':fid+'-r1','objectId':fid+'.json','sha256':h}}
    for c in (led['fixturePins'],plan['fixturePins']): c.append(copy.deepcopy(pin))
allowed=sorted({digest(r['context']) for r in led['rows']})
led['policy']['allowedContextDigests']=allowed; plan['policy']['allowedContextDigests']=allowed
sha=hashlib.sha256(cat.encode()).hexdigest(); led['definitionRef']['sha256']=sha; plan['definitionRef']['sha256']=sha
pt2=pt[:m.start(2)]+json.dumps(plan,indent=2,ensure_ascii=False)+pt[m.end(2):]
open(F+'plan-draft.md','w',encoding='utf-8',newline='').write(pt2)
led['planRef']['sha256']=hashlib.sha256(pt2.encode()).hexdigest()
open(F+'ledger-draft.json','w',encoding='utf-8',newline='').write(json.dumps(led,indent=2,ensure_ascii=False)+'\n')
print(len(allowed),len(led['fixturePins']))
