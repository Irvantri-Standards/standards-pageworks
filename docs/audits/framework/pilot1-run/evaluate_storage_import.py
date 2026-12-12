# Evaluates probe-storage-import.cjs and probe-keyboard-runtime.cjs output against 19 rows (C01 x3, C02 x4, S01 x6, S02 x2, C04 x4).
# Usage: python evaluate_storage_import.py <storage json> <keyboard json> <frozen ledger json> <out json>
import json,sys,hashlib
rs=open(sys.argv[1],'rb').read(); rk=open(sys.argv[2],'rb').read(); A=json.loads(rs); B=json.loads(rk)
L={r['id']:r for r in json.load(open(sys.argv[3]))['rows']}
R={}
def row(rid,ok,act,meas,find=None):
    c=L[rid+':a']['definition']['criterion']['expectation']
    r={'outcome':'Pass' if ok else 'Fail','expected':c,'actual':act,'measurement':meas}
    if not ok and find: r['findingIds']=[find[0]]; r['issueRefs']=[find[1]]
    R[rid]=r
MB='Chromium 156.0.8078.79 on the approved subject build, fresh isolated profile, real file chooser input and keyboard events; raw observations in the probe output'
a=A['C02-import/html-host']; row('C02-import/html-host',a['count']==1 and a['title']=='Synthetic HTML folio' and a['mode']=='Formal Document' and a['bodyHasMarker'] and a['noticeHasImported'] and a['visibleHasMarker'],f"{a['count']} folio '{a['title']}' ({a['mode']}); body holds the marker: {a['bodyHasMarker']}; notice names it: {a['noticeHasImported']}; visible on open: {a['visibleHasMarker']}",MB)
a=A['C02-import/json-round-trip']; ok=a['importedCount']==2 and a['ids']==a['srcIds'] and a['identity'] and a['docBodiesEqual'] and a['deckSlidesEqual'] and a['ch1Ref'] and 'pilot1-roundtrip.svg' in a['assetKeys'] and a['assetEqualsSource']
row('C02-import/json-round-trip',ok,f"export held {a['exportedItemCount']} folios; reimport in a fresh profile gave {a['importedCount']} with ids {a['ids']}; id/type/title equal: {a['identity']}; Document bodies equal: {a['docBodiesEqual']}; Deck slide titles and bodies equal: {a['deckSlidesEqual']}; ch1 asset reference kept: {a['ch1Ref']}; SVG bytes equal to source: {a['assetEqualsSource']}",MB)
a=A['C02-import/mixed-notice']; row('C02-import/mixed-notice',a['count']==1 and a['titles']==['Synthetic Markdown folio'] and a['noticeNamesAccepted'] and a['noticeHasError'],f"library holds {a['titles']}; notice: {a['noticeLine']}",MB)
a=A['C02-import/markdown-body']; row('C02-import/markdown-body',a['title']=='Synthetic local Figure folio' and a['bodyHasMarker'] and a['bodyHasAssetRef'] and a['assetPresent'] and a['visibleHasMarker'] and a['externalRequests']==[],f"title '{a['title']}'; body marker: {a['bodyHasMarker']}; asset reference kept: {a['bodyHasAssetRef']}; local SVG present: {a['assetPresent']}; visible: {a['visibleHasMarker']}; external requests: {len(a['externalRequests'])}",MB)
a=A['C01-storage/reload-document']; row('C01-storage/reload-document',a['firstHasMarker'] and not a['siblingHasMarker'] and a['siblingDraftUnchanged'] and a['count']==2 and a['visibleHasMarkerAfterReload'],f"edit restored on the matching Document after reload: {a['firstHasMarker']}; same-code sibling carries it: {a['siblingHasMarker']}; sibling draft unchanged: {a['siblingDraftUnchanged']}",MB)
a=A['C01-storage/reload-deck']; row('C01-storage/reload-deck',a['firstHasMarker'] and not a['siblingHasMarker'] and a['siblingUnchanged'] and a['count']==2 and a['visibleAfterReload'],f"edit restored on the matching Deck after reload: {a['firstHasMarker']}; same-code sibling carries it: {a['siblingHasMarker']}; sibling unchanged: {a['siblingUnchanged']}",MB)
a=A['C01-storage/quota-notice']; row('C01-storage/quota-notice',a['alertShown']==1 and a['hasDismissAction'] and a['retainedBytesUnchanged'] and a['persistsWithoutAction']==1 and a['goneAfterDismiss'],f"alert: '{a['alertText']}'; stored library bytes unchanged by the failed write: {a['retainedBytesUnchanged']}; still shown after 3 s without action: {a['persistsWithoutAction']==1}; gone after Dismiss: {a['goneAfterDismiss']}",MB)
F=('PW-INSP-20261207-O03','https://github.com/Irvantri-Standards/standards-pageworks/issues/230')
for n in ('workspace','document','deck'):
    s=B['S01-skip/'+n]; ft=s['firstTab'] or {}
    row(f'S01-skip/{n}-visible',s['revealedWithVisibleFocus'],f"skip link in DOM: {s['linkPresentInDom']}; first Tab stop: {ft.get('text') or ft.get('id')!r} ({ft.get('tag')}); visible: {ft.get('visible')}; focus-visible: {ft.get('focusVisible')}; outline {ft.get('outline')}",MB,F)
    ae=s['afterEnter']
    row(f'S01-skip/{n}-activate',bool(ae and ae['insideMain']),'Enter was not pressed because the first Tab stop was not the skip link' if ae is None else f"after Enter focus is on {ae['tag']}{'#'+ae['id'] if ae['id'] else ''} (inside main: {ae['insideMain']}); location hash {ae['hash']}",MB,F)
for w in (479,480):
    s=B[f'S02-sticky/{w}']
    if w==479: ok='btn-import-file' not in s['collapsedStops'] and 'btn-import-file' in s['expandedStops'] and (s['expandedActivation'] or {}).get('expandedChooserOpened')
    else: ok='btn-import-file' in s['collapsedStops'] and (s['collapsedActivation'] or {}).get('collapsedChooserOpened')
    row(f'S02-sticky/import-{w}',bool(ok),f"collapsed Tab stops {s['collapsedStops']}; collapsed activation {s['collapsedActivation']}; expanded Tab stops {s['expandedStops']}; expanded activation {s['expandedActivation']}; six folios present: {s['folioCount']==6}",MB)
c=B['C04-offline']; g=c['register']
row('C04-offline/register',g['registered'] and g['active'] and g['state']=='activated' and g['caches']==[c['expectedCache']],f"worker registered and {g['state']}; controlled after warm reload: {c['warm']['controlled']}; caches {g['caches']}; expected {c['expectedCache']}",MB)
row('C04-offline/reload',c['reload']['shellOpened'] and c['reload']['hasTitle'] and c['reload']['failedRequests']==0,f"offline reload opened the shell and the Document title: {c['reload']['hasTitle']}; failed network requests: {c['reload']['failedRequests']}",MB)
row('C04-offline/edit',c['edit']['storedTitle']=='Pilot 1 offline synthetic title' and c['edit']['visibleAfterReload'],f"stored title '{c['edit']['storedTitle']}'; visible after offline reload: {c['edit']['visibleAfterReload']}",MB)
row('C04-offline/reconnect',c['reconnect']['manifestStatus']==200 and c['reconnect']['manifestSha']=='5370befa4c5236036cdce9fa3c8fe098252de9cf' and c['reconnect']['savedTitleRetained'] and c['reconnect']['visibleAfterReconnect'],f"after reconnect build-info.json?probe=reconnected returned {c['reconnect']['manifestStatus']} with sha {c['reconnect']['manifestSha']}; saved title retained: {c['reconnect']['savedTitleRetained']}; visible: {c['reconnect']['visibleAfterReconnect']}",MB)
assert len(R)==19,len(R)
out={'probes':['pilot1-storage-import-inputs/probe-storage-import.cjs','pilot1-storage-import-inputs/probe-keyboard-runtime.cjs'],'probeOutputSha256':{'storage':hashlib.sha256(rs).hexdigest(),'keyboard':hashlib.sha256(rk).hexdigest()},'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[4],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts']); print([k for k,v in R.items() if v['outcome']=='Fail'])
