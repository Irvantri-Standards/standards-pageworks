# Evaluates probe-cache-update.cjs output against C04-offline/cache-update.
# Usage: python evaluate_cache_update.py <probe json> <frozen ledger json> <out json>
import json,sys,hashlib
raw=open(sys.argv[1],'rb').read(); P=json.loads(raw); L={r['id']:r for r in json.load(open(sys.argv[2]))['rows']}
rid='C04-offline/cache-update'; c=L[rid+':a']['definition']['criterion']
w,a=P['warm'],P['afterUpdate']
checks={'builds differ only in build-info.json and sw.js':sorted(P['filesDifferingBetweenBuilds'])==['build-info.json','sw.js'],
 'approved build active, controlling, one cache':w['sw']['state']=='activated' and w['controlled'] and len(w['caches'])==1,
 'saved folio present before update':w['folios']==['Pilot 1 Approved Document'],
 'update found the new worker':P['updateCall']['installing'] or P['updateCall']['waiting'] or a['sw']['state']=='activated',
 'new cache present and old cache deleted':a['caches']==['pageworks-cand001-33850aca'],
 'new worker activated':a['sw']['active'] and a['sw']['state']=='activated',
 'saved folio retained after update':a['folios']==['Pilot 1 Approved Document'],
 'offline reload opens the saved folio':P['offlineAfterUpdate']['loaded'] and P['offlineAfterUpdate']['folios']==['Pilot 1 Approved Document']}
ok=all(checks.values())
R={rid:{'outcome':'Pass' if ok else 'Fail','expected':c['expectation'],'actual':'; '.join(f'{k}: {v}' for k,v in checks.items())+f"; caches {w['caches']} -> {a['caches']}",
 'measurement':'Approved build and the Owner-approved candidate (distinct manifest identity only) served from one loopback origin in Chromium; registration.update(), then offline reload'}}
out={'probe':'pilot1-cache-update-inputs/probe-cache-update.cjs','probeOutputSha256':hashlib.sha256(raw).hexdigest(),'rows':R,'counts':{'Pass':int(ok),'Fail':int(not ok)}}
open(sys.argv[3],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'])
