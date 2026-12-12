# Evaluates probe-structure.mjs output against the 14 X01 Distribution/Revision History rows (7 rules x engine and panel).
# Usage: python evaluate_structure.py <probe json> <structure-preflight-inputs.json> <frozen ledger json> <out json>
import json,sys,hashlib
raw=open(sys.argv[1],'rb').read(); P=json.loads(raw); cases=json.load(open(sys.argv[2]))['cases']; L={r['id']:r for r in json.load(open(sys.argv[3]))['rows']}
ctl=P['control']; ctl_ok=not ctl['engineHasStructureIssue'] and not ctl['panelHasStructureIssue']
R={}
for c,v in cases.items():
    obs=[x for k,x in P.items() if k.startswith(c+' ')]
    pinned=L[f'X01-rule/{c}-engine:a']['definition']['criterion']; pin=f"{pinned['source']} §{pinned['clause']}"
    n=len(v['paths'])*len(v['values']) if c not in ('missing-revision',) else 1
    n=len(obs)
    clause_ok = pin in v['rule']
    for k in ('engine','panel'):
        ok=n>=1 and all(o[k] for o in obs) and ctl_ok and clause_ok
        R[f'X01-rule/{c}-{k}']={'outcome':'Pass' if ok else 'Fail',
          'expected':'Violating input adds the matching clause/message at the affected row; the unmodified control omits it' if k=='engine' else 'The live Preflight panel names the affected row with the matching clause/message and the unmodified control omits it',
          'actual':f"{n} input value(s) ({', '.join(v['paths'])}): message '{v['message']}' present in the {'engine output' if k=='engine' else 'Preflight panel'} for {sum(1 for o in obs if o[k])} of {n}; control clean: {ctl_ok}; clause shown {v['rule']}, row pins {pin}",
          'measurement':'Engine through tsx on the approved subject source and the live panel in Chromium on its build, same input'}
assert len(R)==14
out={'probe':'pilot1-structure-inputs/probe-structure.mjs','probeOutputSha256':hashlib.sha256(raw).hexdigest(),'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[4],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'])
