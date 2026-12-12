# Evaluates probe-body.mjs output against the 34 X01 body-rule rows (17 rules x engine and panel).
# Usage: python evaluate_body.py <probe json> <body-rule-inputs.json> <frozen ledger json> <out json>
import json,sys,hashlib
raw=open(sys.argv[1],'rb').read(); P=json.loads(raw); cases=json.load(open(sys.argv[2]))['cases']; L={r['id']:r for r in json.load(open(sys.argv[3]))['rows']}
FIND={'signoff':('PW-INSP-20261207-X01-SIGNOFF','Irvantri-Standards/standards-pageworks#255')}
R={}
for c,v in cases.items():
    obs=[P[f'{c}#{i+1}'] for i in range(len(v['triggers']))]
    pinned=L[f'X01-rule/{c}-engine:a']['definition']['criterion']
    pin=None if pinned['source'].startswith('src/') else f"{pinned['source']} §{pinned['clause']}"
    clause_ok = pin is None or v['rule']==pin
    for k in ('engine','panel'):
        ok=all(o[k] for o in obs) and all(o['controlClean'] for o in obs) and clause_ok
        exp='Violating input adds the matching clause/message at the affected section; the paired control omits that issue' if k=='engine' else 'The live Preflight panel names the affected section with the matching clause/message and the paired control omits it'
        act=f"{len(obs)} violating input(s): message '{v['message']}' present in the {'engine output' if k=='engine' else 'Preflight panel'} for all; paired control clean: {all(o['controlClean'] for o in obs)}; clause shown {v['rule']}, row pins {pin or 'no standard clause (implemented rule)'}"
        r={'outcome':'Pass' if ok else 'Fail','expected':exp,'actual':act,'measurement':'Engine through tsx on the approved subject source and the live panel in Chromium on its build, same input'}
        if not clause_ok:
            r['findingIds']=[FIND[c][0]]; r['issueRefs']=[FIND[c][1]]
            r['actual']+=f"; the shown clause {v['rule']} is not the pinned clause {pin}"
        if pin is None: r['note']=f"The row pins no standard clause (implemented rule); the subject tags it {v['rule']}."
        R[f'X01-rule/{c}-{k}']=r
assert len(R)==34
out={'probe':'pilot1-body-rule-inputs/probe-body.mjs','probeOutputSha256':hashlib.sha256(raw).hexdigest(),'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[4],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'])
