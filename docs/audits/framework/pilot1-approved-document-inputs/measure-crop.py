# Draft crop-mark measurement for a press PDF page. Not an accepted harness.
# Usage: python3 -I measure-crop.py <press.pdf> <outdir>   (needs pdftoppm and Pillow)
# Rasterises page 1 at 254 dpi (10 px per mm) and reports each corner's mark extents in mm from the sheet edge.
import subprocess, sys, json
from PIL import Image
pdf, out = sys.argv[1:3]
subprocess.run(['pdftoppm', '-r', '254', '-f', '1', '-l', '1', '-png', pdf, out + '/crop'], check=True)
im = Image.open(out + '/crop-01.png').convert('L'); W, H = im.size; px = im.load(); P = 10.0
dark = lambda x, y: px[x, y] < 100
def runs(vals):
    r = []; s = None
    for i, v in enumerate(vals + [False]):
        if v and s is None: s = i
        if not v and s is not None: r.append((s / P, i / P)); s = None
    return r
res = {'sheetMm': {'w': W / P, 'h': H / P}}
# Horizontal marks lie in the 0-7 mm band beside the trim line; vertical marks in the 0-7 mm band above/below it.
for corner, (xr, yr) in {'tl': (range(0, 70), range(60, 140)), 'tr': (range(W - 70, W), range(60, 140)), 'bl': (range(0, 70), range(H - 140, H - 60)), 'br': (range(W - 70, W), range(H - 140, H - 60))}.items():
    ys = [y for y in yr if sum(dark(x, y) for x in xr) >= 45]
    res[corner + '-h'] = {'lineYmm': [ys[0] / P, (ys[-1] + 1) / P] if ys else None}
for corner, (xr, yr) in {'tl': (range(60, 140), range(0, 70)), 'tr': (range(W - 140, W - 60), range(0, 70)), 'bl': (range(60, 140), range(H - 70, H)), 'br': (range(W - 140, W - 60), range(H - 70, H))}.items():
    xs = [x for x in xr if sum(dark(x, y) for y in yr) >= 45]
    res[corner + '-v'] = {'lineXmm': [xs[0] / P, (xs[-1] + 1) / P] if xs else None}
print(json.dumps(res, indent=1))
