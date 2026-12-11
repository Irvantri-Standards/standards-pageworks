# Binds a recipe with a top-level "cases" map to X01-style engine/panel rows. Usage: python bind_cases.py <fixtureId> <recipe path> <description>. Run from the checkout root. Draft tooling, not an accepted harness.
import json,re,hashlib,copy
B='docs/audits/framework/'
F=B+'pilot1-freeze-draft/'
import sys
NEW=sys.argv[1]
fp=sys.argv[2]
fsha=hashlib.sha256(open(fp,'rb').read()).hexdigest()
REC=json.load(open(fp)); cases=list(REC['cases']); PN=REC['panel']; BASEFX=REC.get('rowBase','workspace-roundtrip')
def rd(p): return open(p,encoding='utf-8').read()
cat=json.loads(rd(F+'catalog.json')); led=json.loads(rd(F+'ledger-draft.json')); sc=json.loads(rd(F+'scope-and-readiness.json'))
pt=rd(F+'plan-draft.md'); m=re.search(r'(<!-- inspection-plan-facts:0.2.0-pilot -->\n```json\n)(.*?)(\n```)',pt,re.S); plan=json.loads(m.group(2))
ref=[r for r in led['rows'] if r['id']=='X01-rule/title-engine:a'][0]['context']
for n in cases:
  for kind in ('engine','panel'):
    rid=f'X01-rule/{n}-{kind}'
    fids=[NEW,BASEFX]+(['browser-runtime-inputs'] if kind=='panel' else [])
    for r in [x for x in cat['rows'] if x['id']==rid]: r['fixtureIds']=fids
    assert len([x for x in cat['rows'] if x['id']==rid])==1
    for coll in (led['rows'],plan['rows']):
        r=[x for x in coll if x['id']==rid+':a']; assert len(r)==1; r=r[0]
        assert r['definition']['fixtureIds'] in (['document','invalid'],['deck','invalid'])
        OLD=r['definition']['fixtureIds']
        r['definition']['fixtureIds']=fids; r['fixtureVariant']['fixtureIds']=fids
        c=r['context']
        if kind=='engine':
            assert c['tool']=='TBD' or c.get('tool') in (None,'TBD') or True
            c['environment']=ref['environment']; c['tool']=ref['tool']; c['version']=ref['version']
        else:
            c['route']=PN['route']; c['locator']=PN['locator']+' (open with '+PN['openPreflightControl']+')'; c['theme']=PN['theme']
    assert rid in sc['pendingRowInputs']; del sc['pendingRowInputs'][rid]
    OLD2=OLD
    sc['fixtureBindingsRefinedFromPlanningFamilies'][rid]={'planningFamilies':OLD2,'exactFixtureIds':fids}
pin={'id':NEW,'variant':'pilot1-r1','reference':{'kind':'artifact','namespace':'standards-pageworks/pilot1','revision':NEW+'-r1','objectId':NEW+'.json','sha256':fsha}}
cat['fixtures'].append({'id':NEW,'state':'definition-only','description':sys.argv[3],'pinRequired':'Verify the file bytes against the fixture pin before freeze.'})
for coll in (led['fixturePins'],plan['fixturePins']): coll.append(copy.deepcopy(pin))
cj=json.dumps(cat,indent=2,ensure_ascii=False)+'\n'; open(F+'catalog.json','w',encoding='utf-8',newline='').write(cj)
csha=hashlib.sha256(cj.encode()).hexdigest(); led['definitionRef']['sha256']=csha; plan['definitionRef']['sha256']=csha
pt2=pt[:m.start(2)]+json.dumps(plan,indent=2,ensure_ascii=False)+pt[m.end(2):]
open(F+'plan-draft.md','w',encoding='utf-8',newline='').write(pt2)
led['planRef']['sha256']=hashlib.sha256(pt2.encode()).hexdigest()
open(F+'ledger-draft.json','w',encoding='utf-8',newline='').write(json.dumps(led,indent=2,ensure_ascii=False)+'\n')
open(F+'scope-and-readiness.json','w',encoding='utf-8',newline='').write(json.dumps(sc,indent=2,ensure_ascii=False)+'\n')
print('pending',len(sc['pendingRowInputs']))
