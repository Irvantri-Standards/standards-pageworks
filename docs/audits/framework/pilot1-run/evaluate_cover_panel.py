# Evaluates probe-preflight-panel.cjs (10 cover fields) and probe-cover-boundary-panel.cjs (12 length + 3 waiver) output.
# Usage: python evaluate_cover_panel.py <fields json> <boundary json> <frozen ledger json> <out json>
import json,sys,hashlib
rf=open(sys.argv[1],'rb').read(); rb=open(sys.argv[2],'rb').read(); F=json.loads(rf); B=json.loads(rb)
L={r['id']:r for r in json.load(open(sys.argv[3]))['rows']}
here='../pilot1-storage-import-inputs/'
pre=json.load(open(here+'cover-preflight-inputs.json')); bnd=json.load(open(here+'cover-boundary-inputs.json'))
R={}
def row(rid,ok,exp,act):
    assert rid+':a' in L, rid
    R[rid]={'outcome':'Pass' if ok else 'Fail','expected':exp,'actual':act,'measurement':'Live Preflight panel (#pw-doc-preflight-panel) in Chromium on the approved subject build, same fixture, paired control'}
for n,c in pre['cases'].items():
    obs=[v for k,v in F.items() if k!='control' and k.split('=')[0]==n]
    ok=len(obs)==len(c['values']) and all(o['hit'] and o['tag'] and not o['ctl'] for o in obs)
    row(f'X01-rule/{n}-panel',ok,f"Panel lists '{c['message']}' with {c['rule']}; the control does not",f"{len(obs)} of {len(c['values'])} values: message and rule tag present {sum(o['hit'] and o['tag'] for o in obs)}; control showed it {sum(o['ctl'] for o in obs)}")
ctl_ok=B['controlLengthLines']==[]
for n,v in B['length'].items():
    ok=ctl_ok and v['atMaxLen']==v['max'] and v['overLen']==v['max']+1 and v['atMaxLines']==[] and len(v['overLines'])==1 and v['overHasTag'] and f"is {v['max']+1} characters; it fits {v['max']}" in v['overLines'][0]
    row(f'X01-rule/length-{n}-panel',ok,f"{v['max']} characters shows no E01 §5.5.4 line; {v['max']+1} shows '<Field> is {v['max']+1} characters; it fits {v['max']}. Shorten it.'",f"at {v['atMaxLen']}: {len(v['atMaxLines'])} line(s); at {v['overLen']}: {v['overLines']} tag E01 §5.5.4 present: {v['overHasTag']}")
for n,c in bnd['waiverChecks'].items():
    obs=B['waiver'][n]; ok=len(obs)==len(c['values']) and all(o['hit'] and o['tag'] and not o['ctl'] for o in obs)
    row(f'X01-rule/{n}-panel',ok,f"Panel lists the waiver message '{c['message']}' with E02 §5.3.5 for each value; the control does not",f"{len(obs)} values {[o['value'] for o in obs]}: all hit with tag {ok}")
assert len(R)==25,len(R)
out={'probes':['pilot1-cover-panel-inputs/probe-preflight-panel.cjs','pilot1-cover-panel-inputs/probe-cover-boundary-panel.cjs'],'probeOutputSha256':{'fields':hashlib.sha256(rf).hexdigest(),'boundary':hashlib.sha256(rb).hexdigest()},'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[4],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'])
