# Evaluates probe-deck.mjs output against the 8 X01 deck-rule rows (4 rules x engine and panel).
# Usage: python evaluate_deck.py <probe json> <deck-rule-inputs.json> <frozen ledger json> <out json>
import json,sys,hashlib
raw=open(sys.argv[1],'rb').read(); P=json.loads(raw); cases=json.load(open(sys.argv[2]))['cases']; L={r['id']:r for r in json.load(open(sys.argv[3]))['rows']}
R={}
for c,v in cases.items():
    obs=[P[f'{c}#{i+1}'] for i in range(len(v['triggers']))]
    pinned=L[f'X01-rule/{c}-engine:a']['definition']['criterion']
    pin=None if pinned['source'].startswith('src/') else f"{pinned['source']} §{pinned['clause']}"
    clause_ok = pin is None or v['rule']==pin
    for k in ('engine','panel'):
        ok=all(o[k] for o in obs) and all(o['controlsClean'] for o in obs) and clause_ok
        exp='Violating input adds the matching clause/message at the affected slide; the paired control omits that issue' if k=='engine' else 'The live Preflight panel names the affected slide with the matching clause/message and the paired controls omit it'
        act=f"message '{v['message']}' present in the {'engine output' if k=='engine' else 'Preflight panel'}; paired control(s) clean: {all(o['controlsClean'] for o in obs)}; clause shown {v['rule']}, row pins {pin or 'no standard clause (implemented rule)'}"
        r={'outcome':'Pass' if ok else 'Fail','expected':exp,'actual':act,'measurement':'Engine through tsx on the approved subject source and the live panel in Chromium on its build, same input'}
        if pin is None: r['note']=f"The row pins no standard clause (implemented rule); the subject tags it {v['rule']}."
        if c=='deck-fit' and k=='engine': r['note']+=' The overflow slide set is supplied to the engine as the recipe states, because the real overflow set comes from the browser render; the panel row observed the real render.'
        R[f'X01-rule/{c}-{k}']=r
assert len(R)==8
out={'probe':'pilot1-deck-rule-inputs/probe-deck.mjs','probeOutputSha256':hashlib.sha256(raw).hexdigest(),'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[4],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'])
