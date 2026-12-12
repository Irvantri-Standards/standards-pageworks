# Evaluates probe-components.cjs output against the 21 component rows. Usage: python evaluate_components.py <probe json> <component-inputs.json> <out json>
import json,sys,hashlib
raw=open(sys.argv[1],'rb').read(); P=json.loads(raw); ids=list(json.load(open(sys.argv[2]))['rows'])
R={}
def pr(k): return f"print calls {P[k]['printsBefore']} → {P[k]['printsAfter']}"
def put(kid,obs,ok,exp,act,meas): R[kid]={'outcome':'Pass' if ok else 'Fail','expected':exp,'actual':act,'measurement':meas,'observations':obs}
def find(sub): return [i for i in ids if sub in i][0]
M='Keyboard focus and Enter (Space for the radio, typed text for the input); accessible name and resulting state captured'
def printrow(sub,k,name):
    p=P[k]; put(find(sub),[k],p['name']==name and p['printsAfter']==p['printsBefore']+1,f"Accessible name {name}; the print call count rises by one",f"name '{p['name']}'; {pr(k)}",M)
def chooser(sub,k,name='Choose saved PDF'):
    p=P[k]; put(find(sub),[k],p['name']==name and p['fileChooserOpened'] is True,f"Accessible name {name}; a file chooser opens",f"name '{p['name']}'; file chooser opened: {p['fileChooserOpened']}",M)
def dl(sub,k,name,file):
    p=P[k]; put(find(sub),[k],p['name']==name and p['download']==file,f"Accessible name {name}; a download named {file} starts",f"name '{p['name']}'; download '{p['download']}'",M)
printrow('print-again-l357','doc-print-again','Print again'); printrow('print-again-l129','deck-print-again','Print again')
printrow('btn-print-digital','doc-print-digital','Print to digital PDF'); printrow('btn-print-press','doc-print-press','Print to press PDF'); printrow('btn-print-deck','deck-print','Print to PDF')
chooser('btn-finish-pdf','doc-finish'); chooser('btn-finish-deck','deck-finish')
dl('btn-export-doc-json','doc-json','Export document as JSON','doc-approved-001.pageworks.json'); dl('btn-export-doc-md','doc-md','Export document as Markdown','doc-approved-001.md'); dl('btn-export-deck-json','deck-json','Export deck as JSON','dck-approved-001.pageworks.json')
def pf(sub,k):
    p=P[k]; put(find(sub),[k],p['name']=='Preflight' and p['preflightPanelVisible'] and not p['exportPanelVisible'],'Accessible name Preflight; the Preflight panel becomes visible and the Export panel hides',f"name '{p['name']}'; preflight panel visible {p['preflightPanelVisible']}; export panel visible {p['exportPanelVisible']}",M)
pf('preflight-l390','doc-preflight'); pf('preflight-l162','deck-preflight')
p=P['doc-fix']; put(find('fix-l411'),['doc-fix'],p['name']=='Fix' and p['sectionBefore']=='Purpose and Scope' and p['sectionAfter']=='Verification and Approval','Accessible name Fix; the editor opens section ch3 (title changes from Purpose and Scope to Verification and Approval)',f"name '{p['name']}'; section title '{p['sectionBefore']}' → '{p['sectionAfter']}'",M)
p=P['deck-fix']; put(find('fix-l180'),['deck-fix'],p['name']=='Fix' and p['activeSlideHeadlineBefore']=='Key Takeaways' and p['activeSlideHeadlineAfter']=='','Accessible name Fix; the active slide changes to slide 1 (Headline changes from Key Takeaways to empty)',f"name '{p['name']}'; headline '{p['activeSlideHeadlineBefore']}' → '{p['activeSlideHeadlineAfter']}'",M)
p=P['doc-scope-all']; put(find('onchangescopemode'),['doc-scope-all'],p['name']=='All sections' and p['before']=='false' and p['after']=='true','aria-checked on All sections changes from false to true',f"name '{p['name']}'; aria-checked {p['before']} → {p['after']}",M)
p=P['doc-page-range']; put(find('export-page-range'),['doc-page-range'],p['value']=='1-2' and p['checks'].startswith('All checks pass on pages 1–2'),'Value is 1-2 and the checks box reads All checks pass on pages 1–2',f"value '{p['value']}'; checks '{p['checks']}'",M)
p=P['doc-press-preview']; put(find('btn-press-preview'),['doc-press-preview'],p['nameBefore']=='Press preview' and p['nameAfter']=='Hide preview' and p['expanded']=='true' and p['panelVisible'],'Name Press preview becomes Hide preview, aria-expanded true, #press-preview-panel visible',f"name '{p['nameBefore']}' → '{p['nameAfter']}'; aria-expanded {p['expanded']}; panel visible {p['panelVisible']}",M)
p=P['doc-next']; put(find('next-l691'),['doc-next'],p['name']=='Next' and p['counterBefore']=='1/10' and p['counterAfter']=='2/10','Accessible name Next; page counter changes from 1/10 to 2/10',f"name '{p['name']}'; counter {p['counterBefore']} → {p['counterAfter']}",M)
a,b=P['wb-fix-document'],P['wb-fix-deck']
put(find('entry-onfix'),['wb-fix-document','wb-fix-deck'],a['name']=='Fix' and a['sectionBefore']=='Purpose and Scope' and a['sectionAfter']=='Verification and Approval' and b['name']=='Jump' and b['activeSlideHeadlineBefore']=='Key Takeaways' and b['activeSlideHeadlineAfter']=='','Document Fix opens section ch3; Deck control (named Jump while another slide is active) opens slide 1',f"Document '{a['name']}': '{a['sectionBefore']}' → '{a['sectionAfter']}'; Deck '{b['name']}': headline '{b['activeSlideHeadlineBefore']}' → '{b['activeSlideHeadlineAfter']}'",M)
for sub,k,pn in (('open-export-l112c11-document','wb-open-export-document','#pw-doc-export-panel'),('open-export-l112c11-deck','wb-open-export-deck','#pw-deck-export-panel')):
    p=P[k]; put(find(sub),[k],p['name']=='Open Export' and p['exportPanelVisible'] and not p['preflightPanelVisible'],f'Accessible name Open Export; {pn} becomes visible and the Preflight panel hides',f"name '{p['name']}'; export panel visible {p['exportPanelVisible']}; preflight panel visible {p['preflightPanelVisible']}",M)
assert set(R)==set(ids),set(ids)^set(R)
out={'probe':'pilot1-approved-document-inputs/probe-components.cjs','probeOutputSha256':hashlib.sha256(raw).hexdigest(),'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[3],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'],len(R))
