# Builds UNSIGNED draft Ledger attempt entries for every executed row from the batch result files.
# Not a Ledger edit and not schema-valid by design: fields that are Owner or verifier acts are marked OWNER-SET.
# Usage: python build_attempt_drafts.py <drive-ids.json> <out json>
import json,glob,hashlib,subprocess,re,sys,os
D=json.load(open(sys.argv[1]))
H=lambda f:hashlib.sha256(open(f,'rb').read()).hexdigest()
def drive(name): return {'driveObjectId':D[name],'title':name,'sha256':H(name) if os.path.exists(name) else None}
EV={'01':['batch-01-x02-export-probe-output.json'],'02':['batch-02-pdf-probe-output.json','batch-02-crop-output.json'],'03':['batch-03-components-probe-output.json'],
 '04':['batch-04-r01-probe-output.json'],'05':['batch-05-s07-probe-output.json'],'06':['batch-06-select-probe-output.json'],
 '07':['batch-07-x01-engine-output.json','batch-07-x01-browser-output.json'],'08':['batch-08-body-probe-output.json'],'09':['batch-09-deck-probe-output.json'],
 '10':['batch-10-structure-probe-output.json'],'11':['batch-11-technical-probe-output.json'],'12':['batch-12-cover-fields-probe-output.json','batch-12-cover-boundary-probe-output.json'],
 '13':['batch-13-cache-update-probe-output.json'],'14':['batch-14-cover-engine-probe-output.json'],'15':['batch-15-fixture-rules-probe-output.json'],'16':['batch-16-storage-import-probe-output.json','batch-16-keyboard-runtime-probe-output.json'],'17':['batch-17-check-static-output.txt','batch-17-e2e-output.txt'],
 '18':['batch-18-scripts-manifest-probe-output.json'],'19':['batch-19-types-probe-output.json'],
 '20':['batch-20-utils-contracts-probe-output.json','batch-20-utils-browser-probe-output.json'],'21':['batch-21-utils-tests-probe-output.json']}
FIND={'R01-F03/gutter':('PW-INSP-20261207-F03',229),'R01-O03/skip':('PW-INSP-20261207-O03',230),'S07-primitives/deck-status-select':('PW-INSP-20261207-S07',248),
 'X01-rule/signoff-engine':('PW-INSP-20261207-X01-SIGNOFF',255),'X01-rule/signoff-panel':('PW-INSP-20261207-X01-SIGNOFF',255)}
L={r['id'][:-2]:r for r in json.load(open('../pilot1-freeze-package/frozen/ledger-frozen.json'))['rows']}
OWN='OWNER-SET'
rows={}; per={}
for f in sorted(glob.glob('batch-*-results.json')):
    b=f.split('-')[1]; res=json.load(open(f))
    evn=EV[b]+[f if b!='02' else 'batch-02-pdf-results.json']
    ev=[]
    for n in evn:
        e=drive('batch-02-pdf-results-v2.json' if n=='batch-02-pdf-results.json' else n)
        e['repoFile']=n if os.path.exists(n) else None; e['sha256']=H(n); ev.append(e)
    per[b]=ev
    when=subprocess.run(['git','log','-1','--format=%cI','--',f],capture_output=True,text=True).stdout.strip() or None
    tool_ver = (
        'Node 22.24.0; tsx 4.23.15; Windows x64; Chromium 159.0.8154.58 (4 Batch 20 browser rows; Antigravity per ADR 0041)'
        if int(b) >= 18
        else 'Node 22.24.0; Chromium 156.0.8078.79'
    )
    for rid,r in res['rows'].items():
        assert rid in L,rid
        a={'attemptId':f'{rid}#1','kind':'execution','outcome':r['outcome'],'recordedAtCandidate':when,
         'execution':{'subjectRef':'git-commit 5370befa4c5236036cdce9fa3c8fe098252de9cf','executorId':OWN,'tool':'node + Playwright Chromium + tsx (draft probes)','toolVersion':tool_ver,'timestamp':OWN,'fixturePins':OWN,'build':OWN},
         'result':{'expected':r['expected'],'actual':r['actual'],'measurement':r['measurement'],'grade':'Measured','reproduction':f'See pilot1-run/README.md batch {b} and the named probe','evidence':[{**e,'classification':OWN,'sanitization':OWN,'retention':OWN} for e in ev],
           'findingIds':[],'issueRefs':[]},'dispositionProposal':OWN}
        if rid in FIND:
            fi,n=FIND[rid]; a['result']['findingIds']=[fi]; a['result']['issueRefs']=[f'https://github.com/Irvantri-Standards/standards-pageworks/issues/{n}']
        if r.get('findingIds'):
            a['result']['findingIds']=r['findingIds']; a['result']['issueRefs']=r['issueRefs']
        rows[rid]=a
out={'_status':'DRAFT: unsigned, not a Ledger edit, not schema-valid. Fields marked OWNER-SET are Owner or verifier acts (evidence receipts: integrity, access, retention, sanitization; executor identity; timestamps; fixture and build references; dispositions).',
 'runId':'PAGEWORKS-PILOT1-200','counts':{'rows':len(rows),'Pass':sum(a['outcome']=='Pass' for a in rows.values()),'Fail':sum(a['outcome']=='Fail' for a in rows.values()),'Blocked':sum(a['outcome']=='Blocked' for a in rows.values())},
 'evidenceFiles':per,'attempts':rows}
open(sys.argv[2],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=1,ensure_ascii=False)+'\n'); print(out['counts'])
