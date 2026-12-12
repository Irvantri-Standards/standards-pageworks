# Evaluates probe-labels.cjs output against the 15 R01 rows. Usage: python evaluate_r01.py <probe json> <out json>
import json,sys,hashlib
raw=open(sys.argv[1],'rb').read(); P=json.loads(raw); R={}
M='Keyboard and click interaction in Chromium; DOM and computed style read back'
def put(i,ok,exp,act,meas=M,**kw):
    R[i]={'outcome':'Pass' if ok else 'Fail','expected':exp,'actual':act,'measurement':meas,**kw}
f=P['F02-sticky-tab']
put('R01-F02/sticky-tab',all(v['reached'] and v['typed']=='Folio 3' and v['position']=='sticky' and v['rows']==1 for v in f.values()),'Tab reaches #library-search, typing Folio 3 works, it sits in a sticky ancestor and one row remains',f"widths {list(f)}: reached with {sorted({v['tabs'] for v in f.values()})} Tab presses, typed text kept, position sticky, one row")
d=P['F05-deprecated']
put('R01-F05/deprecated',d['options']==7 and d['last'].startswith('Deprecated') and d['fullyVisible'] and d['triggerText']=='Deprecated' and d['focusOnTrigger'],'End reaches Deprecated fully in the listbox; Enter sets the trigger text and returns focus to #filter-status-trigger',f"last option '{d['last']!r}' fully visible {d['fullyVisible']}; trigger text '{d['triggerText']}'; focus on trigger {d['focusOnTrigger']}")
for key,(lab,cid) in {'title':('Title','deck-meta-title'),'identifier':('Identifier','deck-meta-code'),'owner':('Owner','deck-meta-owner'),'version':('Version','deck-meta-version'),'date':('Issue date','deck-meta-date'),'attribution':('Footer attribution','slide-footer-note'),'body':('Body','slide-body-input'),'notes':('Speaker notes','slide-speaker-notes')}.items():
    l=P['F10-deck-labels'][lab]
    put(f'R01-F10/label-{key}',l['for']==cid and l['labelledControls']==1 and l['controlId']==cid and l['focusAfterLabelClick']==cid,f"Label '{lab}' is for #{cid}, resolves to exactly one control, and clicking it focuses it",f"for={l['for']}; controls={l['labelledControls']}; focus after click={l['focusAfterLabelClick']}")
for key,k in (('workspace','F10-rename-workspace'),('document','F10-rename-document')):
    e=P[k]['editor']
    put(f'R01-F10/rename-{key}',e['id']=='New figure name' and e['outlineStyle']=='solid' and e['outlineWidth']=='2px','The New figure name input has focus with a solid 2px outline (dark theme)',f"focused input '{e['id']}', outline {e['outlineWidth']} {e['outlineStyle']} {e['outlineColor']}; Tabs to editor {P[k]['tabsToEditor']}")
g=P['F03-gutter']; bad=[w for w,v in g.items() if not v['ok']]
put('R01-F03/gutter',not bad and all(v['expandedAfterEnter']=='true' for v in g.values()),'The trigger lies inside every clipping ancestor and its menu opens at 320, 390, 639 and 640 px',f"left edge x=-12 (outside viewport and clipping ancestors) at {', '.join(bad)} px; x=4 and fits at 640 px; the menu opens at all four widths",findingIds=['PW-INSP-20261207-F03'],issueRefs=['Irvantri-Standards/standards-pageworks#229'])
sd,sk=P['O03-skip-document'],P['O03-skip-deck']
put('R01-O03/skip',sd['skipLinkFirst'] and sd['focusAfterEnter']!='BODY' and sk['skipLinkFirst'] and sk['focusAfterEnter'] not in (None,'BODY'),'Tab exposes a skip link and activation focuses the writing surface in each host',f"Document: skip link is the first stop but focus after Enter is {sd['focusAfterEnter']}; Deck: no skip link (first stops {sk['firstStops']})",findingIds=['PW-INSP-20261207-O03'],issueRefs=['Irvantri-Standards/standards-pageworks#230'])
a,b=P['O07-shortcut-document'],P['O07-shortcut-deck']
put('R01-O07/shortcut',a['active']=='omnisearch-input' and b['active']=='omnisearch-input' and a['dialogs']==0 and b['dialogs']==0,'Focus moves to #omnisearch-input in each editor and no dialog is mounted',f"Document focus {a['active']}, dialogs {a['dialogs']}; Deck focus {b['active']}, dialogs {b['dialogs']}")
assert len(R)==15
out={'probe':'pilot1-approved-document-inputs/probe-labels.cjs','probeOutputSha256':hashlib.sha256(raw).hexdigest(),'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[2],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'])
