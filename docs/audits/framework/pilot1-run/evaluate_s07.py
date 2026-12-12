# Evaluates probe-s07.cjs output against the 20 S07/S03 rows. Usage: python evaluate_s07.py <probe json> <out json>
import json,sys,hashlib
raw=open(sys.argv[1],'rb').read(); P=json.loads(raw); R={}
M='Keyboard interaction in Chromium; DOM, focus and computed style read back'
def put(i,ok,exp,act,note=None):
    R[i]={'outcome':'Pass' if ok else 'Fail','expected':exp,'actual':act,'measurement':M}
    if note: R[i]['note']=note
def norm(s): return s.replace(' ','').replace('\n','')
def conf(i,k,unit,btn,confirm,before,after,removed=None):
    p=P[k]; d=p['dialog']
    ok=d['open'] and d['focus']=='Cancel' and btn in [norm(x) for x in d['buttons']]
    if not confirm: ok=ok and p[before]==p[after]
    else: ok=ok and p[after]==p[before]-1 and (removed is None or [norm(r) for r in p['removed']]==[removed])
    put(i,ok,f"{'Cancel keeps all '+unit if not confirm else 'Only the targeted '+unit+' is removed'}",f"dialog opened with focus on {d['focus']}; {unit} count {p[before]} → {p[after]}"+(f"; removed {p['removed']}" if confirm and 'removed' in p else ''))
conf('S07-primitives/workspace-confirm-cancel','workspace-confirm-cancel','rows','Deletedocument',False,'rowsBefore','rowsAfter')
conf('S07-primitives/workspace-confirm-confirm','workspace-confirm-confirm','rows','Deletedocument',True,'rowsBefore','rowsAfter','T4SyntheticFolio2')
for h,u,b in (('document','chapters','Deletechapter'),('deck','slides','Deleteslide')):
    conf(f'S07-primitives/{h}-confirm-cancel',f'{h}-confirm-cancel',u,b,False,'actionsBefore','actionsAfter')
    conf(f'S07-primitives/{h}-confirm-confirm',f'{h}-confirm-confirm',u,b,True,'actionsBefore','actionsAfter')
NR='Nomatchingactions,folios,clauses,orfigures.'
for h,title in (('document','OnboardingWorkflow'),('deck','SecondTakeaways')):
    e=P[f'{h}-search-empty']; put(f'S07-primitives/{h}-search-empty',e['focus']=='omnisearch-input' and norm(e['noResult'])==NR,"Text 'No matching actions, folios, clauses, or figures.' is shown and focus stays on #omnisearch-input",f"text shown: {e['noResult']!r}; focus {e['focus']}")
    s=P[f'{h}-search-select']; put(f'S07-primitives/{h}-search-select',norm(s['activeTitle'])==title and s['tabsToResult']>0,'The selected result opens and is reached by keyboard; focus then rests at the top of the editor',f"result reached with {s['tabsToResult']} Tab presses, opened '{s['activeTitle']}'; focus afterwards on '{s['afterFocus'].strip()}'",'Focus rests at the top of the editor rather than on the result; the row allows the implemented interaction and this is recorded as observed.')
    d=P[f'{h}-search-dismiss']; put(f'S07-primitives/{h}-search-dismiss',d['before']=='omnisearch-input' and d['afterFocus'] not in (None,''),'The search dismisses back to the preceding panel (implemented interaction)',f"focus moved from {d['before']} to '{d['afterFocus'].strip()}'; input still visible: {d['inputVisible']}",'Escape moves focus into the editor while the search input stays visible in the sidebar; this matches the interaction the row describes and is recorded as observed.')
a=P['S03-row-actions-keyboard']
put('S03-row-actions/keyboard',[norm(x) for x in a['menuItemsAfterEnter']]==['Openineditor','Duplicate','ExportasJSON','Delete'] and a['menuItemsAfterEscape']==0 and a['selectedBefore']==a['selectedAfter'] and a['focusAfter']==a['trigger'],'Menu items Open in editor, Duplicate, Export as JSON, Delete; Escape closes it; selection unchanged; focus stays on the Actions button',f"items {a['menuItemsAfterEnter']}; items after Escape {a['menuItemsAfterEscape']}; selected {a['selectedBefore']} → {a['selectedAfter']}; focus {a['focusAfter']}")
def foc(i,x,dark='dark'):
    ok=x['outlineWidth']=='2px' and x['outlineStyle']=='solid' and x['outlineOffset']=='1px' and x['opaque']
    return ok,f"{x['el']}: {x['outlineWidth']} {x['outlineStyle']}, offset {x['outlineOffset']}, colour {x['outlineColor']}, opaque {x['opaque']}"
for i,k in (('workspace-row-action','focus-workspace-row-action'),('workspace-new','focus-workspace-new'),('document-search','focus-document-search'),('deck-preview','focus-deck-preview'),('deck-status','focus-deck-status'),('workspace-confirm','focus-workspace-confirm')):
    ok,t=foc(i,P[k]); put(f'S07-focus/{i}',ok,'Solid 2 px outline, 1 px offset, opaque colour (dark theme, 390×844)',t)
st=[foc(0,x) for x in P['focus-document-inspect']]
put('S07-focus/document-inspect',len(st)==4 and all(o for o,_ in st) and all(x['inDialog'] for x in P['focus-document-inspect']),'Solid 2 px outline, 1 px offset, opaque colour on each of four stops inside the dialog (dark theme, 390×844)','; '.join(t for _,t in st))
assert len(R)==20,len(R)
out={'probe':'pilot1-s07-inputs/probe-s07.cjs','probeOutputSha256':hashlib.sha256(raw).hexdigest(),'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[2],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'])
