# Reads out/<device>/log.json + frames/, prints a per-action timeline and writes filmstrips
# of every visible change (film-<action>.jpg). Usage: python analyse.py desktop|phone
import json, os, tempfile, sys
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageStat

dev = sys.argv[1] if len(sys.argv) > 1 else 'desktop'
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(tempfile.gettempdir(), 'spy-cart-motion-lab', dev)
log = json.load(open(os.path.join(out, 'log.json'), encoding='utf-8'))
lab = log.get('lab') or {}
origin = lab.get('origin', 0)
W = lambda t: origin + t  # page time -> wall ms
frames = sorted(int(f[:-4]) for f in os.listdir(os.path.join(out, 'frames')) if f.endswith('.jpg'))
phone = dev == 'phone'
try:
    font = ImageFont.truetype('arial.ttf', 15)
except Exception:
    font = ImageFont.load_default()

def crop(img, full):
    if phone:
        return img.resize((390, int(img.height * 390 / img.width)))
    if full:
        return img.resize((480, 300))
    x = img.width - 375
    return img.crop((x, 0, img.width, img.height))

def diff(a, b):
    # pixels that changed clearly (text, images), counted at full size
    d = ImageChops.difference(a.convert('L'), b.convert('L')).point(lambda v: 255 if v > 40 else 0)
    return d.histogram()[255]

marks = {m['name']: W(m['t']) for m in lab.get('marks', [])}
report = []
P = lambda s='': report.append(s)

for i, a in enumerate(log['actions']):
    name = a['name']
    t0 = marks.get(name, a['w0'])
    t1 = a['w1']
    P(f'=== {name}  (window {round((t1 - t0) / 1000, 1)}s){"  ERROR " + a["error"] if a.get("error") else ""}')
    for n in sorted([n for n in log['net'] if t0 - 200 <= n['start'] <= t1], key=lambda n: n['start']):
        if n.get('failed'):
            P(f'  net  +{n["start"] - t0:>5}ms  FAILED {n["failed"]} {n["url"]}')
        else:
            P(f'  net  +{n["start"] - t0:>5}ms → +{n["end"] - t0:>5}ms  {n["method"]} {n["status"]} {n["url"]}')
    for e in lab.get('events', []):
        w = W(e['t'])
        if not (t0 - 50 <= w <= t1):
            continue
        if e['type'] == 'layout-shift':
            src = '; '.join(f'{s["node"]} {s["from"]}→{s["to"]}' for s in e['sources'])
            P(f'  SHIFT +{w - t0:>5}ms  {e["value"]}{" (after input)" if e["recent"] else ""}  {src}')
        elif e['type'] == 'long-animation-frame' and e['dur'] >= 80:
            P(f'  slow frame +{w - t0:>5}ms  {e["dur"]}ms (blocking {e["block"]})  {" | ".join(e["scripts"])}')
        elif e['type'] == 'event':
            P(f'  input +{w - t0:>5}ms  {e["name"]} on {e["target"]}: {e["dur"]}ms to the next paint (delay {e["delay"]}, handlers {e["proc"]})')
        elif e['type'] == 'rebuy-event':
            P(f'  rebuy +{w - t0:>5}ms  {e["name"]}')
    gaps = [g for g in lab.get('gaps', []) if t0 <= W(g['t']) <= t1]
    if gaps:
        P(f'  frame gaps >40ms: {len(gaps)}, worst {max(g["gap"] for g in gaps)}ms at ' + ', '.join(f'+{W(g["t"]) - t0}({g["gap"]})' for g in sorted(gaps, key=lambda g: -g['gap'])[:6]))
    prev = None
    for s in lab.get('snaps', []):
        w = W(s['t'])
        if w < t0 - 400 or w > t1:
            if w < t0:
                prev = s['s']
            continue
        cur = s['s']
        if prev is None or not isinstance(cur, dict) or not isinstance(prev, dict):
            P(f'  state +{w - t0:>5}ms  {json.dumps(cur)[:400]}')
        else:
            changes = []
            for k in cur:
                if cur.get(k) != prev.get(k):
                    if k == 'bar' and isinstance(cur[k], dict) and isinstance(prev.get(k), dict):
                        changes.append('bar ' + ', '.join(f'{bk}={cur[k][bk]}' for bk in cur[k] if cur[k][bk] != prev[k].get(bk)))
                    elif k == 'lines':
                        changes.append('lines ' + ' || '.join(cur[k]))
                    else:
                        changes.append(f'{k}={cur[k]}')
            if changes:
                P(f'  state +{w - t0:>5}ms  ' + ' ;; '.join(changes)[:700])
        prev = cur
    # Filmstrip: every frame that looks different from the last one kept
    win = [f for f in frames if t0 - 400 <= f <= t1]
    full = name in ('atc', 'close', 'reopen') and not phone
    kept, last_img = [], None
    for f in win:
        img = crop(Image.open(os.path.join(out, 'frames', f'{f}.jpg')).convert('RGB'), full)
        if last_img is None or diff(img, last_img) > (2500 if full else 120):
            kept.append((f, img))
            last_img = img
    if len(kept) > 28:  # too many small changes (a slide): keep an even spread
        step = len(kept) / 28
        kept = [kept[int(k * step)] for k in range(28)]
    P(f'  frames in window {len(win)}, distinct {len(kept)}')
    if kept:
        tw, th = (293, 633) if phone else ((360, 225) if full else (281, 675))
        cols = min(len(kept), 6)
        rows = (len(kept) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * (tw + 6) + 6, rows * (th + 26) + 6), 'white')
        d = ImageDraw.Draw(sheet)
        for k, (f, img) in enumerate(kept):
            x = 6 + (k % cols) * (tw + 6)
            y = 6 + (k // cols) * (th + 26)
            d.text((x, y), f'{"+" if f >= t0 else ""}{f - t0}ms', fill='black', font=font)
            sheet.paste(img.resize((tw, int(img.height * tw / img.width)) if not full else (tw, th)).crop((0, 0, tw, th)), (x, y + 20))
        sheet.save(os.path.join(out, f'film-{i + 1:02d}-{name}.jpg'), quality=85)
    P()

errs = log.get('errors', [])
P(f'console/page errors: {len(errs)}')
for e in errs[:40]:
    P(f'  {e.get("type", "pageerror")}: {e["msg"][:200]}  {e.get("url") or ""}')
P()
for k, v in (log.get('specs') or {}).items():
    P(f'--- Figma spec check ({k})')
    P(v if isinstance(v, str) else json.dumps(v))
P()
P('notes:')
for n in log.get('notes', []):
    P('  ' + n)
open(os.path.join(out, 'report.txt'), 'w', encoding='utf-8').write('\n'.join(report))
sys.stdout.reconfigure(encoding='utf-8')
print('\n'.join(report))
