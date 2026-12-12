# Evaluates probe-fixture-rules.mjs output against the 10 status, approved-version, empty-chapter, table-source and table-empty-cell rows.
# Usage: python evaluate_fixture_rules.py <probe json> <frozen ledger json> <out json>
import json,sys,hashlib,re
raw=open(sys.argv[1],'rb').read(); P=json.loads(raw); L={r['id']:r for r in json.load(open(sys.argv[2]))['rows']}
MSG={'status':'must be one of: Planned','approved-version':'Approved status requires a v1.0.0+ release version','empty-chapter':'Write the text of at least one chapter before export.','table-source':'is missing a Source: line','table-empty-cell':'is blank (use'}
R={}
for n,m in MSG.items():
    e=P[n]['engine']; p=P[n]['panel']
    eng_hits=[x for x in e['onlyInTrigger'] if m in x]; eng_ctl=[x for x in e['onlyInControl'] if m in x]
    pan_hit=any(m in x for x in p['onlyInTriggerLines']); pan_ctl=any(m in x for x in p['onlyInControlLines'])
    # the control may share the message only if it is in both (then it is in neither list); require the message absent from the control side
    for k in ('engine','panel'):
        rid=f'X01-rule/{n}-{k}'; c=L[rid+':a']['definition']['criterion']
        pin=None if c['source'].startswith('src/') else f"{c['source']} §{c['clause']}"
        if k=='engine':
            tag=eng_hits[0].split('|')[0].split(':')[-1] if eng_hits else None
            ok=len(eng_hits)==1 and not eng_ctl; clause_ok=pin is None or tag==pin
            act=f"trigger adds {len(eng_hits)} line(s) with '{m}' ({eng_hits}); control adds {len(eng_ctl)}; clause shown {tag}, row pins {pin or 'none (implemented rule)'}"
            exp='Violating input adds the matching clause/message at the affected field, section or slide; paired control omits that issue'
            meas='Engine runDocumentPreflight through tsx on the approved subject source; trigger and control fixture drafts from the freeze package swapped into the round-trip Document'
        else:
            ok=pan_hit and not pan_ctl
            sect=any('Ch. 1' in x for x in p['onlyInTriggerLines']) if n.startswith('table') else True
            ok=ok and sect; clause_ok=True
            act=f"trigger panel shows the message: {pan_hit}; control shows it: {pan_ctl}"+('; the panel names the affected section Ch. 1 and the control clears it: '+str(sect) if n.startswith('table') else '')+f"; the panel does not display the clause tag for this check (engine tag {pin and 'is checked in the engine row' or 'n/a'})" if n.startswith('table') else f"trigger panel shows the message: {pan_hit}; control shows it: {pan_ctl}"
            exp='Live check identifies the affected section or slide and clears when the condition is repaired'
            meas='Live Preflight panel in Chromium on the approved subject build; same fixtures, trigger and control'
        r={'outcome':'Pass' if ok and clause_ok else 'Fail','expected':exp,'actual':act,'measurement':meas}
        if ok and not clause_ok:
            r['actual']+=f"; the shown clause {tag} is not the pinned clause {pin}"
            r['findingIds']=['PW-INSP-20261207-X01-TABLE']; r['issueRefs']=['https://github.com/Irvantri-Standards/standards-pageworks/issues/275']
        if pin is None: r['note']=f"The row pins no standard clause (implemented rule); the subject tags it {tag if k=='engine' else 'in the engine row'}."
        R[rid]=r
assert len(R)==10
out={'probe':'pilot1-fixture-rule-inputs/probe-fixture-rules.mjs','probeOutputSha256':hashlib.sha256(raw).hexdigest(),'fixtureSha256':{n:P[n]['sha256'] for n in P},'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[3],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts']); [print(k,v['outcome'],v['actual'][:230]) for k,v in R.items()]
