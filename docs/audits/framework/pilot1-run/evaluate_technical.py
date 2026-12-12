# Evaluates probe-technical.mjs output against the 10 technical-utility rows.
# Usage: python evaluate_technical.py <probe json> <technical-util-inputs.json> <frozen ledger json> <out json>
import json,sys,hashlib
raw=open(sys.argv[1],'rb').read(); P=json.loads(raw); rec=json.load(open(sys.argv[2])); L={r['id']:r for r in json.load(open(sys.argv[3]))['rows']}
M={'INV:src/utils/exportScope.ts/full':'full','INV:src/utils/exportScope.ts/section':'section','INV:src/utils/exportScope.ts/pages':'pages','INV:src/utils/exportScope.ts/invalid':'invalid',
 'INV:src/utils/pdfFinish.ts/contract-press-sheet-width-pt':'pdfWidth','INV:src/utils/pdfFinish.ts/contract-press-sheet-height-pt':'pdfHeight',
 'INV:src/utils/preflight.ts/contract-countwordsintext':'countWords','INV:src/utils/preflight.ts/contract-stripmarkdownsyntaxforwords':'strip',
 'INV:src/utils/preflight.ts/contract-countrealiseddocumentwords':('realisedSingle','realisedSplit'),'INV:scripts/write-sw.mjs/cache':'cacheName'}
assert set(M)==set(rec['rows']), 'row set differs from recipe'
R={}
for rid,k in M.items():
    keys=k if isinstance(k,tuple) else (k,)
    ok=all(P.get(x) is True for x in keys)
    d=L[rid+':a']['definition']; c=d['criterion']
    R[rid]={'outcome':'Pass' if ok else 'Fail','expected':c['expectation'],
      'actual':'; '.join(f'probe check {x}: {P.get(x)}' for x in keys)+f" (document pages {P.get('_pages')})",
      'measurement':'Pure function or build artifact on the approved subject, expectation computed independently by the probe (recipe %s)'%sys.argv[2].split('/')[-1],
      'criterion':f"{c['source']} §{c['clause']}"}
assert len(R)==10
out={'probe':'pilot1-technical-util-inputs/probe-technical.mjs','probeOutputSha256':hashlib.sha256(raw).hexdigest(),'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[4],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'])
