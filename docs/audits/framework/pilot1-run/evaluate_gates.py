# Evaluates the captured check-static and e2e outputs against the six R02 gate rows.
# Usage: python evaluate_gates.py <check-static output txt> <e2e output txt> <frozen ledger json> <out json>
import json,sys,re,hashlib
rs=open(sys.argv[1],'rb').read(); re2=open(sys.argv[2],'rb').read(); S=rs.decode(); E=re2.decode()
L={r['id']:r for r in json.load(open(sys.argv[3]))['rows']}
R={}
def row(rid,ok,act,meas):
    R[rid]={'outcome':'Pass' if ok else 'Fail','expected':L[rid+':a']['definition']['criterion']['expectation'],'actual':act,'measurement':meas}
MS='scripts/check-static.mjs --check-dist run in the approved subject checkout on Node 22.24.0; captured output'
ME='scripts/e2e/verify-pageworks.mjs run in the approved subject checkout against its dist, Chromium 156.0.8078.79, Node 22.24.0, axe-core 4.14.1 (the version the workflow pins); captured output'
g=lambda p:re.search(p,S)
t1=g(r'T1 spacing tokens\s*: (OK) \((\d+) tokens\)'); row('R02-T1',bool(t1) and 'PASS: all static checks passed.' in S,f"line: {t1.group(0) if t1 else None}; gate verdict PASS",MS)
t2=g(r'T2 off-4px grid ratchet\s*: (\d+) \(baseline (\d+)\)'); row('R02-T2',bool(t2) and int(t2.group(1))<=int(t2.group(2)),f"observed {t2.group(1)} off-grid uses, frozen baseline {t2.group(2)}; the underlying deviations remain findings (PW-INSP-20261207-F14)",MS)
t3=g(r'T3 theme contrast pairs\s*: (\d+) checked \(OK\)'); info=g(r'\[info\] T3/theme-contrast: failing pairs shrank from (\d+) to (\d+)[^\n]*')
row('R02-T3',bool(t3) and bool(info),f"{t3.group(1)} pairs checked, gate OK. The gate also reported: '{info.group(0).strip()}'. One failing pair remains within its per-pair floor; that is gate compliance with the ratchet, not normative colour conformance (PW-INSP-20261207-F09)",MS)
t6=g(r'T6 nomenclature ratchet\s*: (\d+) \(baseline (\d+)\)'); h=g(r'Retired UI nomenclature\s*: (\d+)'); row('R02-T6',bool(t6) and bool(h) and int(h.group(1))==0 and int(t6.group(1))<=int(t6.group(2)),f"hard-fail retired UI terms {h.group(1)}; extended nomenclature observed {t6.group(1)}, frozen baseline {t6.group(2)}",MS)
widths=[320,359,360,479,480]; groups=['hero','sticky search','selection','Actions']
miss=[(w,gp) for w in widths for gp in groups if not re.search(rf'^PASS \[T4 F02 {gp}\] {w}px',E,re.M)]
sumline='PASS [T4 F02] all four populated-workspace regressions at 320/359/360/479/480px' in E
reflow=len(re.findall(r'^PASS \[reflow\]',E,re.M))
row('R02-T4',not miss and sumline and 'rc=0' in E and 'PASS: all Standards Pageworks E2E' in E,f"all 20 group x width checks present and passed: {not miss}; the F02 summary line passed; {reflow} editor and workspace reflow checks passed; run exit code 0",ME)
d=re.search(r'PASS \[dialog\] AssetInspectDialog traps Tab focus \((\d+) stops\) and restores trigger focus on Escape \(T5\)',E); row('R02-T5',bool(d),f"{d.group(0) if d else None}",ME)
assert len(R)==6
out={'probe':'npm run check:static equivalent (node scripts/check-static.mjs --check-dist) and node scripts/e2e/verify-pageworks.mjs','probeOutputSha256':{'checkStatic':hashlib.sha256(rs).hexdigest(),'e2e':hashlib.sha256(re2).hexdigest()},'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[4],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts']); [print(k,v['outcome'],v['actual'][:200]) for k,v in R.items()]
