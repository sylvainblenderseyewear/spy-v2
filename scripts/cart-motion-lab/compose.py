# Figma part | build crop | difference, at 2x, from the desktop state shots (panel 375 wide, 1x).
# Usage: python compose.py   (reads out/desktop/state-*.png and log.json for the line positions)
import json, os, tempfile, re
from PIL import Image, ImageChops, ImageOps

here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(tempfile.gettempdir(), 'spy-cart-motion-lab', 'desktop')
fig = 'C:/spy-v2/audit/mini-cart-figma'
log = json.load(open(os.path.join(out, 'log.json'), encoding='utf-8'))
after = {a['name']: a.get('after') or {} for a in log['actions']}

def tri(name, figma_png, shot_png, box):
    f = Image.open(os.path.join(fig, figma_png)).convert('RGB')
    s = Image.open(os.path.join(out, shot_png)).convert('RGB').crop(box)
    if s.size != f.size:
        s = s.resize(f.size)
    d = ImageChops.difference(f, s).convert('L').point(lambda v: 255 if v > 40 else 0)
    red = Image.new('RGB', f.size, (255, 255, 255))
    red.paste((220, 0, 0), mask=d)
    w, h = f.size
    sheet = Image.new('RGB', (w * 3 + 20, h), (200, 200, 200))
    for i, im in enumerate((f, s, red)):
        sheet.paste(im, (i * (w + 10), 0))
    sheet = sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST)
    sheet.save(os.path.join(out, f'figma-vs-build-{name}.png'))
    share = sum(1 for v in d.getdata() if v) / (w * h)
    print(f'{name}: {share:.1%} of pixels differ (Figma {f.size}, crop {box})')

# Step-1 bar and hat line: the Figma of 10 Dec (FREE $35 under $150; the hat's - 1 + box)
tri('bar-progress', 'free-hat-bar-step1-2026-12-10.png', 'state-1-progress.png', (0, 48, 375, 183))
tri('bar-unlocked', 'free-hat-bar-unlocked.png', 'state-3-unlocked.png', (0, 48, 375, 183))
tri('bar-added', 'free-hat-bar-added.png', 'state-4-added.png', (0, 48, 375, 120))
gift = [l for l in after.get('add-hat', {}).get('lines', []) if l.startswith('FREE GIFT')]
if gift:
    y = int(re.search(r'@\[?(\d+)', gift[0]).group(1))
    tri('gift-line', 'free-hat-gift-line-2026-12-10.png', 'state-4-added.png', (16, y, 360, y + 97))
tot = after.get('add-hat', {}).get('total', '')
m = re.search(r'@\[(\d+),(\d+)\]', tot)
if m:
    y = int(m.group(1))
    tri('total-row', 'free-hat-total-row.png', 'state-4-added.png', (16, y, 359, y + 24))
