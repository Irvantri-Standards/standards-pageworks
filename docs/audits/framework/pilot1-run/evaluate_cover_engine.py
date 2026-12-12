# Evaluates probe-cover-engine.mjs output against the 25 cover engine rows (10 field, 12 length, 3 waiver).
# Usage: python evaluate_cover_engine.py <probe json> <frozen ledger json> <out json>
import json,sys,hashlib
raw=open(sys.argv[1],'rb').read(); P=json.loads(raw); L={r['id']:r for r in json.load(open(sys.argv[2]))['rows']}
here='../pilot1-storage-import-inputs/'
pre=json.load(open(here+'cover-preflight-inputs.json')); bnd=json.load(open(here+'cover-boundary-inputs.json'))
R={}
M='Engine runDocumentPreflight through tsx on the approved subject source, same fixture and inputs as the panel rows, paired control'
def row(rid,ok,exp,act):
    assert rid+':a' in L, rid
    R[rid]={'outcome':'Pass' if ok else 'Fail','expected':exp,'actual':act,'measurement':M}
for n,c in pre['cases'].items():
    obs=P['fields'][n]; ok=len(obs)==len(c['values']) and all(o['hit'] and o['tag'] and not o['ctl'] for o in obs)
    row(f'X01-rule/{n}-engine',ok,f"Engine output holds '{c['message']}' tagged {c['rule']}; the control does not",f"{len(obs)} of {len(c['values'])} values: message and tag present {sum(o['hit'] and o['tag'] for o in obs)}; control showed it {sum(o['ctl'] for o in obs)}")
for n,v in P['length'].items():
    ok=v['atMaxLen']==v['max'] and v['overLen']==v['max']+1 and v['atMaxLines']==[] and len(v['overLines'])==1 and v['overLines'][0].startswith('E01 §5.5.4|') and f"is {v['max']+1} characters; it fits {v['max']}" in v['overLines'][0]
    row(f'X01-rule/length-{n}-engine',ok,f"{v['max']} characters adds no E01 §5.5.4 line; {v['max']+1} adds '<Field> is {v['max']+1} characters; it fits {v['max']}. Shorten it.'",f"at {v['atMaxLen']}: {len(v['atMaxLines'])} line(s); at {v['overLen']}: {v['overLines']}")
for n,c in bnd['waiverChecks'].items():
    obs=P['waiver'][n]; ok=len(obs)==len(c['values']) and all(o['hit'] and o['tag'] and not o['ctl'] for o in obs)
    row(f'X01-rule/{n}-engine',ok,f"Engine output holds '{c['message']}' tagged E02 §5.3.5 for each value; the control does not",f"{len(obs)} values {[o['value'] for o in obs]}: all hit with tag {ok}")
assert len(R)==25,len(R)
out={'probe':'pilot1-cover-panel-inputs/probe-cover-engine.mjs','probeOutputSha256':hashlib.sha256(raw).hexdigest(),'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[3],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'])
