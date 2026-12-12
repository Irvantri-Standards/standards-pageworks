# Evaluates probe-engine.ts and probe-x01.cjs output against the 12 X01 rule/gate/quick-fix rows. Usage: python evaluate_x01.py <engine json> <browser json> <out json>
import json,sys,hashlib
er=open(sys.argv[1],'rb').read(); br=open(sys.argv[2],'rb').read(); E=json.loads(er); B=json.loads(br); R={}
def put(i,ok,exp,act,meas,note=None):
    R[i]={'outcome':'Pass' if ok else 'Fail','expected':exp,'actual':act,'measurement':meas}
    if note: R[i]['note']=note
ME='Pure rule function called under tsx on the approved subject source'; MB='Browser run on the approved subject build; Export checks, button state and bundle diff read back'
def n(k): return len(E[k]['all'])
def it(k): return E[k]['all'][0]['item'] if E[k]['all'] else None
a=it('titleViolating')
put('X01-rule/cover-fit-title-engine',n('titleViolating')==1 and a['fieldId']=='cov-title' and a['standard']=='E01 §5.5.5' and E[ 'titleViolating']['all'][0]['sec']['id']=='cover' and n('titleControl')==0 and n('nullFit')==0,'Violating input adds one cov-title issue tagged E01 §5.5.5 on the cover; control and a null fit add none',f"violating {n('titleViolating')} issue ({a['fieldId']}, {a['standard']}, section cover); control {n('titleControl')}; null fit {n('nullFit')}",ME)
a=it('panelViolating')
put('X01-rule/cover-fit-panel-engine',n('panelViolating')==1 and a['fieldId']=='cov-owner' and a['standard']=='E01 §5.5.5' and E['panelViolating']['all'][0]['sec']['id']=='cover' and n('panelControl')==0,'Violating input adds one cov-owner issue tagged E01 §5.5.5 on the cover; control adds none',f"violating {n('panelViolating')} issue ({a['fieldId']}, {a['standard']}, section cover); control {n('panelControl')}",ME)
a=it('pageViolating')
put('X01-rule/page-overflow-engine',n('pageViolating')==1 and a['standard']=='E01 §5.2' and a['lineIdx']==3 and 'Page 2' in a['msg'] and E['pageViolating']['all'][0]['sec']['id']=='ch1' and n('pageControl')==0,'Violating input adds one issue tagged E01 §5.2 on ch1 with lineIdx 3 naming page 2; control adds none',f"violating {n('pageViolating')} issue ({a['standard']}, lineIdx {a['lineIdx']}, '{a['msg'][:7]}', section ch1); control {n('pageControl')}",ME)
def panel(i,k,words,exp):
    v,r=B[k]['violating'],B[k]['repaired']
    ok=all(w in v['preflight'] for w in words) and v['digital'] is False and v['press'] is False and v['pressText']=='Blocked' and 'All preflight checks pass' in r['preflight'] and r['digital'] and r['press']
    put(i,ok,exp,f"violating: {v['preflight'][:260]}; Digital eligible {v['digital']}, Press '{v['pressText']}'. Control: {r['preflight'][:60]}; Digital eligible {r['digital']}, Press '{r['pressText']}'",MB)
panel('X01-rule/cover-fit-title-panel','cover-fit-title-panel',['Cover:','taller than the cover title box'],'Export checks name the Cover with the title-box clipping message and print is blocked; the control passes and print is eligible')
panel('X01-rule/cover-fit-panel-panel','cover-fit-panel-panel',['Cover:','Cover metadata panel overlaps the title'],'Export checks name the Cover with the metadata-panel overlap message; the control passes')
R['X01-rule/cover-fit-panel-panel']['note']='The overlap message appears only with Owner and Approver values of 539 characters (field limit 60) and an over-tall title, so the same input also lists the two length checks and the title-box check. The row text states this. The overlap could not be isolated with in-limit values.'
panel('X01-rule/page-overflow-panel','page-overflow-panel',['Ch. 1:','Page 6 is taller than the 170 × 225 mm body box'],'Export checks name Ch. 1 with the page-overflow message and print is blocked; the control passes')
g=B['document-gate']
put('X01-rule/document-gate',g['clean']['digital'] and g['issueInWholeDocument']['digital'] is False and g['issueInWholeDocument']['press'] is False and 'Ch. 2' in g['issueInWholeDocument']['checks'] and g['issueOutsideSectionScope']['digital'] and 'Cover (p. 1)' in g['issueOutsideSectionScope']['checks'] and g['backToWholeDocument']['digital'] is False and g['afterRepair']['digital'] and g['afterRepair']['press'],'All sections: blocked by the Ch. 2 issue; Section only (Cover): eligible; All sections again: blocked; after Fix: eligible',f"clean eligible; with issue: blocked ('{g['issueInWholeDocument']['checks'][:70]}…'); Section only Cover: eligible ('{g['issueOutsideSectionScope']['checks']}'); All sections again: blocked; after Fix: eligible",MB)
d=B['deck-gate']
put('X01-rule/deck-gate',d['clean']['print'] and d['blocked']['print'] is False and 'Slide 1 is missing a headline' in d['blocked']['checks'] and d['repaired']['print'] is True,'Print is disabled and the checks name Slide 1 as missing a headline; with the title restored print is eligible',f"clean eligible; blocked: '{d['blocked']['checks']}', print disabled; restored: eligible",MB)
t=B['table-source-quick-fix']
put('X01-rule/table-source-quick-fix',t['issueBefore'] and not t['issueAfter'] and t['changedSectionIdx']==[4] and t['diff']==[[10,12]] and not t['assetsChanged'] and t['fixButtons']==1,"Only chapter 1 changes (10 → 12 lines: a blank line and 'Source: Internal register.') and the missing-Source issue clears",f"issue before {t['issueBefore']}, after {t['issueAfter']}; one section changed ({t['changedSectionIdx']}), lines {t['diff']}; assets changed {t['assetsChanged']}",MB)
t=B['chapter-h1-quick-fix']
put('X01-rule/chapter-h1-quick-fix',t['issueBefore'] and not t['issueAfter'] and t['changedSectionIdx']==[5] and t['diff']==[[15,15]] and not t['assetsChanged'],'Only chapter 2 changes (same line count, the heading becomes ##) and the chapter-start issue clears',f"issue before {t['issueBefore']}, after {t['issueAfter']}; one section changed ({t['changedSectionIdx']}), lines {t['diff']}; assets changed {t['assetsChanged']}",MB)
t=B['figure-svg-quick-fix']
put('X01-rule/figure-svg-quick-fix',t['issueBefore'] and not t['issueAfter'] and t['changedSectionIdx']==[] and t['assetsChanged'],'The workspace asset is rewritten, the chapter body is unchanged and the Diagram SVG issue clears',f"issue before {t['issueBefore']}, after {t['issueAfter']}; chapter bodies changed {t['changedSectionIdx']}; asset rewritten {t['assetsChanged']}",MB)
p=B['press-raster']
put('X01-rule/press-raster',p['clean']['press'] and p['clean']['digital'] and p['withRaster']['press'] is False and p['withRaster']['pressText']=='Blocked' and p['withRaster']['digital'] and p['withSvg']['press'] and p['withSvg']['digital'],'Clean: Press and Digital eligible. With a PNG: Press Blocked, Digital eligible. With a valid SVG: both eligible',f"clean: both eligible; PNG: Press '{p['withRaster']['pressText']}', Digital eligible {p['withRaster']['digital']}; SVG: both eligible",MB)
assert len(R)==12
out={'probes':['pilot1-x01-inputs/probe-engine.ts','pilot1-x01-inputs/probe-x01.cjs'],'engineOutputSha256':hashlib.sha256(er).hexdigest(),'browserOutputSha256':hashlib.sha256(br).hexdigest(),'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[3],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'])
