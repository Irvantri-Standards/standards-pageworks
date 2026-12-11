# Binds a recipe with a top-level "rows" map (per-row fixtureIds and either kind tsx|node, or a context patch) to rows. Usage: python bind_rows.py <fixtureId> <recipe path> <description> [<extraId> <extra path> <extra description>]... (extra fixtures are pinned too). Run from the checkout root. Draft tooling, not an accepted harness.
import json,re,hashlib,copy,sys
B='docs/audits/framework/'; F=B+'pilot1-freeze-draft/'
NEW=sys.argv[1]; fp=sys.argv[2]; DESC=sys.argv[3]; EX=[sys.argv[i:i+3] for i in range(4,len(sys.argv),3)]
REC=json.load(open(fp)); ROWS=REC['rows']
TOOLS={'tsx':('node --import tsx','Node 22.24.0 and tsx 4.23.15'),'node':('node','Node 22.24.0')}
rd=lambda p:open(p,encoding='utf-8').read()
cat=json.loads(rd(F+'catalog.json')); led=json.loads(rd(F+'ledger-draft.json')); sc=json.loads(rd(F+'scope-and-readiness.json'))
pt=rd(F+'plan-draft.md'); m=re.search(r'(<!-- inspection-plan-facts:0.2.0-pilot -->\n```json\n)(.*?)(\n```)',pt,re.S); plan=json.loads(m.group(2))
for rid,spec in ROWS.items():
    fids=spec['fixtureIds']; CTX=spec.get('context'); tool,ver=(None,None) if CTX else TOOLS[spec['kind']]
    c=[x for x in cat['rows'] if x['id']==rid]; assert len(c)==1; old=c[0]['fixtureIds']; c[0]['fixtureIds']=fids
    for coll in (led['rows'],plan['rows']):
        r=[x for x in coll if x['id']==rid+':a']; assert len(r)==1; r=r[0]
        assert r['definition']['fixtureIds']==old
        r['definition']['fixtureIds']=fids; r['fixtureVariant']['fixtureIds']=fids

        if CTX: r['context'].update(CTX)
        else: r['context']['tool']=tool; r['context']['version']=ver
    pr=sc['pendingRowInputs'][rid]; assert set(pr['unresolvedContextFields'])==(set(CTX) if CTX else {'tool','version'}),pr
    del sc['pendingRowInputs'][rid]
    sc['fixtureBindingsRefinedFromPlanningFamilies'][rid]={'planningFamilies':old,'exactFixtureIds':fids}
for fid,path,desc in [(NEW,fp,DESC)]+EX:
    h=hashlib.sha256(open(path,'rb').read()).hexdigest()
    pin={'id':fid,'variant':'pilot1-r1','reference':{'kind':'artifact','namespace':'standards-pageworks/pilot1','revision':fid+'-r1','objectId':fid+'.json','sha256':h}}
    cat['fixtures'].append({'id':fid,'state':'definition-only','description':desc,'pinRequired':'Verify the file bytes against the fixture pin before freeze.'})
    for coll in (led['fixturePins'],plan['fixturePins']): coll.append(copy.deepcopy(pin))
cj=json.dumps(cat,indent=2,ensure_ascii=False)+'\n'; open(F+'catalog.json','w',encoding='utf-8',newline='').write(cj)
csha=hashlib.sha256(cj.encode()).hexdigest(); led['definitionRef']['sha256']=csha; plan['definitionRef']['sha256']=csha
pt2=pt[:m.start(2)]+json.dumps(plan,indent=2,ensure_ascii=False)+pt[m.end(2):]
open(F+'plan-draft.md','w',encoding='utf-8',newline='').write(pt2)
led['planRef']['sha256']=hashlib.sha256(pt2.encode()).hexdigest()
open(F+'ledger-draft.json','w',encoding='utf-8',newline='').write(json.dumps(led,indent=2,ensure_ascii=False)+'\n')
open(F+'scope-and-readiness.json','w',encoding='utf-8',newline='').write(json.dumps(sc,indent=2,ensure_ascii=False)+'\n')
print('pending',len(sc['pendingRowInputs']))
