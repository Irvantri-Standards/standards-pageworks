# Evaluates probe-select.cjs output against the 24 S07 select rows. Usage: python evaluate_select.py <probe json> <out json>
# Rows cover both viewports (1440x900 primary, 390x844 repeat); a row passes only when both pass.
import json,sys,hashlib
raw=open(sys.argv[1],'rb').read(); P=json.loads(raw); R={}
CTRL=['workspace-status','workspace-format','workspace-sort','document-status','document-contents','document-export','deck-status','deck-layout']
EXP={'open':'Focus the trigger and press Enter: aria-expanded true, a visible listbox and exactly one selected option','select':'Open, ArrowDown, Enter: the list closes and the trigger text changes to the committed option','escape':'Open, Escape: the list closes, the trigger text is unchanged and focus is on the trigger'}
FIND={('deck-status','select'):('PW-INSP-20261207-S07','Irvantri-Standards/standards-pageworks#248')}
for c in CTRL:
    for k in ('open','select','escape'):
        w,cp=P['wide:'+c][k],P['compact:'+c][k]
        r={'outcome':'Pass' if w and cp else 'Fail','expected':EXP[k],'actual':f"1440×900: {'as expected' if w else 'not as expected'}; 390×844: {'as expected' if cp else 'not as expected'}",'measurement':'Keyboard script in Chromium; aria-expanded, visible listbox, trigger text and active element read back'}
        if (c,k) in FIND and not (w and cp):
            r['findingIds']=[FIND[(c,k)][0]]; r['issueRefs']=[FIND[(c,k)][1]]
            r['actual']+='; at 390×844 one ArrowDown then Enter closes the list without committing (the status stays Draft); a second ArrowDown, or a mouse click, commits. Reproduced on three consecutive runs.'
        R[f'S07-primitives/{c}-{k}']=r
assert len(R)==24
out={'probe':'pilot1-select-inputs/probe-select.cjs','probeOutputSha256':hashlib.sha256(raw).hexdigest(),'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[2],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'])
