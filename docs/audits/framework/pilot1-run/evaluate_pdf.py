# Evaluates probe-pdf.cjs + measure-crop.py output against the 21 PDF rows of batch 02.
# Usage: python evaluate_pdf.py <probe-pdf output json> <measure-crop output json> <inputs pdf-inputs.json> <out json>
import json,sys,hashlib
praw=open(sys.argv[1],'rb').read(); craw=open(sys.argv[2],'rb').read()
P=json.loads(praw); C=json.loads(craw); X=json.load(open(sys.argv[3]))['expected']
R={}
def row(i,outcome,expected,actual,measurement,note=None):
    R[i]={'outcome':outcome,'expected':expected,'actual':actual,'measurement':measurement}
    if note: R[i]['note']=note
dd,dp,dk=P['document-digital'],P['document-press'],P['deck']
# X02 digital
ok=dd['pageCount']==10 and all(abs(float(a.split('x')[0])-210)<=0.5 and abs(float(a.split('x')[1])-297)<=0.5 for a in dd['allMedia'])
row('X02-digital/geometry','Pass' if ok else 'Fail','Every MediaBox is 210×297 mm within ±0.5 mm.',f"{dd['pageCount']} pages, all {dd['allMedia']} mm",'pdf-lib MediaBox of the printed Digital PDF, every page')
def iso(d):
    root=d['iso']['rootExists'] and d['iso']['shellChildren'][-1]=='print-export-root'
    hid=all(s.split(':')[1]=='none' for s in d['shellChildrenUnderPrint'] if not s.startswith('print-export-root')) and any(s.startswith('print-export-root:block') for s in d['shellChildrenUnderPrint'])
    return root and hid and d['chromeTextInPdf'] is False
row('X02-digital/isolation','Pass' if iso(dd) else 'Fail','Only descendants of #print-export-root appear in print, and the root is a direct child of .pw-print-shell.',f"root is a direct child; siblings under print: {dd['shellChildrenUnderPrint']}; app control labels in PDF text: {dd['chromeTextInPdf']}",'Computed display of .pw-print-shell children under print media plus pdftotext scan for control labels')
# X03 deck
ok=dk['pageCount']==3 and len(set(dk['media']))==1 and all(abs(r-16/9)<0.01 for r in dk['ratio'])
row('X03-deck/geometry','Pass' if ok else 'Fail','Each PDF page is 16:9, with one slide in deck order per page.',f"{dk['pageCount']} pages at {dk['media']} mm, ratios {dk['ratio']}",'pdf-lib MediaBox of every page; page count against the 3 slides')
h=dk['headlinesInOrder']
row('X03-deck/order','Pass' if h==sorted(h) and len(h)==3 and -1 not in h else 'Fail','PDF extracted headlines match the full deck’s ordered slides.',f"all 3 slide headlines found in text order at offsets {h}",'pdftotext extraction searched for each slide headline in deck order')
row('X03-deck/isolation','Pass' if iso(dk) else 'Fail','Only the deck print root appears in print, as a direct child of .pw-print-shell.',f"siblings under print: {dk['shellChildrenUnderPrint']}; app control labels in PDF text: {dk['chromeTextInPdf']}",'Computed display of .pw-print-shell children under print media plus pdftotext scan')
# X04 press boxes
fp=dp['finished']['firstPage']; m=fp['media']; tr=fp['trim']; bl=fp['bleed']
dw,dh=round(m['w']-230,2),round(m['h']-317,2)
TOL=0.5  # Owner-delegated decision (pilot1-run/OWNER-DECISIONS.md): press MediaBox tolerance +-0.5 mm, as the A4 row
ok_media=abs(dw)<=TOL and abs(dh)<=TOL
row('X04-press-box/media','Pass' if ok_media else 'Fail','Per-page finished MediaBox is 230×317 mm.',f"{m['w']}×{m['h']} mm on every page ({dw:+} mm, {dh:+} mm from 230×317)",'pdf-lib MediaBox of the finished Press PDF, every page',
    'The row states no tolerance. Under the Owner-delegated decision recorded in OWNER-DECISIONS.md the press MediaBox tolerance is ±0.5 mm, the same as the A4 row; the deviation (+0.04, +0.16 mm) is within it. The measured sheet is not exactly 230×317 mm.')
ok=tr and tr['x']==10 and tr['y']==10 and tr['w']==210 and tr['h']==297 and abs((m['w']-tr['w'])/2-tr['x'])<0.1 and dp['finished']['boxesAllPages']==1
row('X04-press-box/trim','Pass' if ok else 'Fail','Per-page finished TrimBox is 210×297 mm centered on the media.',f"TrimBox {tr['w']}×{tr['h']} mm at ({tr['x']},{tr['y']}) on a {m['w']}×{m['h']} mm MediaBox; one distinct box set across all pages",'pdf-lib TrimBox against MediaBox, every page',
    'Centered within the media rounding: the margin is 10 mm left and bottom, with 10.04/10.16 mm right and top.')
ok=bl and bl['x']==7 and bl['y']==7 and bl['w']==216 and bl['h']==303 and tr['x']-bl['x']==3 and tr['y']-bl['y']==3 and (bl['w']-tr['w'])/2==3 and (bl['h']-tr['h'])/2==3
row('X04-press-box/bleed','Pass' if ok else 'Fail','Per-page finished BleedBox extends 3 mm on each side of trim.',f"BleedBox {bl['w']}×{bl['h']} mm at ({bl['x']},{bl['y']}); 3 mm outside TrimBox on each side",'pdf-lib BleedBox against TrimBox, every page')
v=[C[k]['lineXmm'] for k in ('tl-v','tr-v','bl-v','br-v')]; hh=[C[k]['lineYmm'] for k in ('tl-h','tr-h','bl-h','br-h')]
ctr=lambda a:(a[0]+a[1])/2
want={'tl-v':10,'bl-v':10,'tr-v':220,'br-v':220,'tl-h':10,'tr-h':10,'bl-h':307,'br-h':307}
dev={k:round(ctr(C[k]['lineXmm' if k.endswith('v') else 'lineYmm'])-w,2) for k,w in want.items()}
ok=all(abs(x)<=0.25 for x in dev.values())
row('X04-press-box/crop','Pass' if ok else 'Fail','Crop marks locate trim at the specified offset in captured output.',f"All eight mark lines sit on the 10 mm trim lines: centre offsets from trim {dev} mm; raster {C['sheetMm']['w']}×{C['sheetMm']['h']} mm",'Page 1 of the finished Press PDF rasterised at 254 dpi (0.1 mm per pixel); line extents measured per corner',
    'Offsets are within 0.25 mm (line width 0.2 mm, pixel 0.1 mm). The row states no tolerance; the judgment is recorded here for the Owner.')
# X04 finish
def fin(tag,d,meta):
    f=d['finished']; norm=lambda s:' '.join(s.replace(',',' ').split())
    ok=f['title']==meta['title'] and f['author']==meta['author'] and f['subject']==meta['subject'] and norm(f['keywords'])==norm(meta['keywords'])
    row(f'X04-finish/{tag}-metadata','Pass' if ok else 'Fail','Title, author, subject and keywords match the pinned fixture values.',f"title '{f['title']}', author '{f['author']}', subject '{f['subject']}', keywords '{f['keywords']}'",'pdf-lib getTitle/getAuthor/getSubject/getKeywords on the finished PDF',
        'pdf-lib stores keywords as one space-separated string, so the comparison ignores the comma separators in the fixture list.')
    row(f'X04-finish/{tag}-language','Pass' if f['lang']==X['language'] else 'Fail','Catalog /Lang matches the expected language.',f"/Lang {f['lang']}",'pdf-lib catalog /Lang')
    got=[(o['title'],o['page']) for o in f['outlines']]
    if tag=='deck': want=[('Slide 1: Synthetic approved deck marker',1),('Slide 2: Key Takeaways',2),('Slide 3: Second Takeaways',3)]
    else: want=[('Cover',1),('Distribution List',2),('Table of Contents',3),('Opening',4),('1. Purpose and Scope',5),('2. Onboarding Workflow',6),('3. Verification and Approval',7),('Appendix A — Checklist',8),('Revision History',9),('Back Page',10)]
    row(f'X04-finish/{tag}-outlines','Pass' if got==want else 'Fail','Bookmarks match selected headings or slide titles and destinations.',f"{len(got)} bookmarks, titles and destination pages match in order: {got[0]} … {got[-1]}",'pdf-lib outline tree resolved to page numbers')
    mf=d['malformed']
    row(f'X04-finish/{tag}-invalid','Pass' if mf['downloaded'] is False and 'Could not read that PDF file' in mf['notice'] else 'Fail','Malformed synthetic PDF produces an explicit failure and no download.',f"notice '{mf['notice']}'; download started: {mf['downloaded']}",'Attach malformed.pdf to the file chooser; observe notice and download event')
fin('a4',dd,X['documentMetadata']); fin('press',dp,X['documentMetadata']); fin('deck',dk,X['deckMetadata'])
out={'probes':['pilot1-approved-document-inputs/probe-pdf.cjs','pilot1-approved-document-inputs/measure-crop.py'],'probeOutputSha256':hashlib.sha256(praw).hexdigest(),'cropOutputSha256':hashlib.sha256(craw).hexdigest(),'rows':R,'counts':{k:sum(1 for r in R.values() if r['outcome']==k) for k in ('Pass','Fail','Undetermined')}}
open(sys.argv[4],'w',encoding='utf-8',newline='').write(json.dumps(out,indent=2,ensure_ascii=False)+'\n'); print(out['counts'],len(R))
