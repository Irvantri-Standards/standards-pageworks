# Evaluates probe-export.cjs output against the X02 export rows' expectations. Usage: python evaluate_x02_export.py <probe output json> <out json>
import json,sys,hashlib
raw=open(sys.argv[1],'rb').read(); d=json.loads(raw)
R={}
def row(i,ok,expected,actual,measurement): R[i]={'outcome':'Pass' if ok else 'Fail','expected':expected,'actual':actual,'measurement':measurement}
st=d['status']; names=['Planned','Draft','In Review','Approved','Sync Required','Deprecated']
for n,s in enumerate(names,1):
    want=(s=='Approved')
    row(f'X02-press/status-{n}',st[s]['press']==want and (st[s]['pressText']=='Print to press PDF')==want,
        'Press print is enabled' if want else 'Press print is locked and unavailable',
        f"Press button disabled={not st[s]['press']}, text '{st[s]['pressText']}'",'Button enabled state and label in the Export tab')
rg=d['range']
for host,key in (('digital','digital'),('press','press')):
    pre='X02-digital/digital' if host=='digital' else 'X02-preview/press'
    row(pre+'-whole',rg['whole'][key] is True and 'ready' in rg['whole']['checks'],'Whole scope enabled for all pages',f"enabled={rg['whole'][key]}; {rg['whole']['checks']}",'Export state with the default range')
    row(pre+'-custom',rg['custom'][key] is True and 'pages 1–2' in rg['custom']['checks'],'Valid subset enables export of exactly the selected pages',f"enabled={rg['custom'][key]}; {rg['custom']['checks']}",'Range 1-2 entered in #export-page-range')
    ok=rg['invalid'][key] is False and rg['malformed'][key] is False and 'Enter valid pages' in rg['invalid']['checks'] and 'Enter valid pages' in rg['malformed']['checks']
    row(pre+'-invalid',ok,'Range error shown and printing disabled',f"enabled={rg['invalid'][key]}/{rg['malformed'][key]}; {rg['invalid']['checks']}",'Out-of-bounds and malformed ranges')
pv=d['preview']; tm=pv['trimMm']; pg=pv['pageMm']; marks={m['c']:m for m in pv['marks']}
row('X02-preview/preview-scope',all(v['preview'] for k,v in st.items() if k=='Approved') and st['Approved']['press'],'Press Preview is discoverable alongside export for permitted status',f"Preview button enabled for Approved; Press enabled={st['Approved']['press']}",'#btn-press-preview enabled state')
row('X02-preview/preview-trim',tm['w']==210 and tm['h']==297,'Preview depicts a 210x297 mm trim rectangle',f"trim {tm['w']}x{tm['h']} mm at ({tm['l']},{tm['t']}) on a {pg['w']}x{pg['h']} mm sheet",'Measured trim box after normalizing to mm')
gap=tm['l']-(marks['pw-cm-tl-h']['l']+marks['pw-cm-tl-h']['w'])
row('X02-preview/preview-bleed',abs(gap-3)<=0.05 and 'bleed' in pv['label'],'The bleed zone extends 3 mm beyond each trim edge',f"Crop marks end {gap:.2f} mm outside the trim edge; label '{pv['label']}'; no separate bleed outline is drawn",'Crop-mark inner end to trim edge distance; judgment that the mark geometry declares the 3 mm bleed')
ok=abs(marks['pw-cm-tl-h']['t']-tm['t'])<=0.05 and abs(marks['pw-cm-tl-v']['l']-tm['l'])<=0.05
row('X02-preview/preview-crop',ok,'Crop marks align with the declared trim geometry',f"Top-left marks sit on trim lines t={marks['pw-cm-tl-h']['t']} and l={marks['pw-cm-tl-v']['l']} mm",'Mark offsets against the trim origin')
sec=d['section']['state']
row('X02-digital/section-scope','Cover (p. 1)' in sec['checks'] and 'Prints Cover only' in d['section']['sections'],'Print scope contains only the selected section\'s pages',d['section']['sections'][:120],'Scope label after choosing Section only')
out={'probe':'pilot1-approved-document-inputs/probe-export.cjs','probeOutputSha256':hashlib.sha256(raw).hexdigest(),'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail')}}
open(sys.argv[2],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'],len(R))
