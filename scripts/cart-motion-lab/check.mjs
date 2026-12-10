// Pass/fail for the mini-cart review of 9 Dec (audit/mini-cart-review-2026-12-09.md) and the
// hat's way out (10 Dec: a bin, then the Figma's − 1 + box; C16 = the old widget's $35 hat), read from one lab run: node scripts/cart-motion-lab/check.mjs [path/to/log.json]
// Exit code 1 when a check fails. Default log: %TEMP%/spy-cart-motion-lab/desktop/log.json
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const file = process.argv[2] || join(tmpdir(), 'spy-cart-motion-lab', 'desktop', 'log.json');
const log = JSON.parse(readFileSync(file, 'utf8'));
const lab = log.lab || { snaps: [], marks: [], events: [], barH: [] };
const PHONE = log.device === 'phone';
const HAT = 'Orange Camo Trucker Hat';
const THRESHOLD = 150;

// ── Reading the snapshots ─────────────────────────────────────────────
const parseLine = (row) => {
  const [label = '', name = '', price = '', rest = ''] = row.split(' | ');
  const pos = rest.match(/@(-?\d+),(\d+)/);
  return {
    row,
    label: label.trim(),
    name: name.trim(),
    price: price.trim(),
    remove: rest.includes('[remove]'),
    op: Number((rest.match(/ op ([\d.]+)/) || [])[1] ?? 1),
    img: / img( |$)/.test(rest),
    y: pos ? Number(pos[1]) : null,
    h: pos ? Number(pos[2]) : 0,
  };
};
const total = (s) => {
  const m = String(s?.total || '').match(/Cart total \$([\d,.]+)/);
  return m ? Number(m[1].replace(/,/g, '')) : null;
};
const mark = (name) => lab.marks.find((m) => m.name === name);
// The old widget's $35 hat (last step, C16) is meant to look like a paid line: C1–C15 stop before it
const staleAt = mark('stale-hat')?.t ?? Infinity;
const snaps = lab.snaps.filter(({ t }) => t < staleAt).map(({ t, s }) => ({ t, s, lines: (s?.lines || []).map(parseLine) }));
const windowOf = (name) => {
  const m = mark(name);
  if (!m) return null;
  const next = lab.marks.find((x) => x.t > m.t);
  return { from: m.t, to: next ? next.t : m.t + 15000 };
};
const inWindow = (w) => (x) => w && x.t >= w.from && x.t <= w.to;
const at = (w, t) => `+${Math.round(t - w.from)}ms`;
const after = (name) => log.actions.find((a) => a.name === name);

// ── Checks ────────────────────────────────────────────────────────────
const results = [];
const check = (id, what, fn) => {
  let out;
  try {
    out = fn();
  } catch (e) {
    out = { ok: false, why: `check crashed: ${e.message}` };
  }
  results.push({ id, what, ...out });
};

check('C1', 'the hat never shows as a paid line with a way out', () => {
  // A way out (bin or a working minus) belongs on the FREE GIFT line (the shopper may take
  // the hat out), never on a hat still at full strength under $150: that was the old $35 line
  const paid = (x, l) => l.label !== 'FREE GIFT' || (l.remove && l.op >= 1 && total(x.s) !== null && total(x.s) < THRESHOLD);
  const bad = snaps.flatMap((x) => x.lines.filter((l) => l.name === HAT && paid(x, l)).map((l) => ({ t: x.t, l })));
  return bad.length ? { ok: false, why: `${bad.length} frames, first: "${bad[0].l.row}"` } : { ok: true };
});

check('C2', 'the hat line is always the last line', () => {
  const bad = snaps.filter((x) => {
    const hat = x.lines.find((l) => l.name === HAT);
    return hat && hat.y !== null && x.lines.some((l) => l !== hat && l.y !== null && l.y > hat.y);
  });
  return bad.length ? { ok: false, why: `${bad.length} frames with the hat above another line, first: ${bad[0].s.lines.join(' || ')}` } : { ok: true };
});

check('C3', 'the bar never says Added under $150', () => {
  const bad = snaps.filter((x) => x.s?.bar?.state === 'added' && total(x.s) !== null && total(x.s) < THRESHOLD);
  return bad.length ? { ok: false, why: `${bad.length} frames, first: Added with ${bad[0].s.total}` } : { ok: true };
});

check('C4', '+ ADD shows it is working right after the tap', () => {
  const w = windowOf('add-hat');
  if (!w) return { ok: false, why: 'no add-hat step' };
  const own = snaps.filter(inWindow(w));
  const busy = own.find((x) => x.s?.bar?.add === 'busy');
  const added = own.find((x) => x.s?.bar?.state === 'added');
  if (!busy) return { ok: false, why: `no busy state before the bar changed (Added at ${added ? at(w, added.t) : 'never'})` };
  if (busy.t - w.from > 400) return { ok: false, why: `busy only at ${at(w, busy.t)}` };
  if (added && added.t < busy.t) return { ok: false, why: 'busy came after Added' };
  return { ok: true, why: `busy at ${at(w, busy.t)}, Added at ${added ? at(w, added.t) : 'never'}` };
});

check('C5', 'the new hat line has its picture when it appears', () => {
  const w = windowOf('add-hat');
  if (!w) return { ok: false, why: 'no add-hat step' };
  const first = snaps.filter(inWindow(w)).find((x) => x.lines.some((l) => l.name === HAT));
  if (!first) return { ok: false, why: 'the hat line never came' };
  const hat = first.lines.find((l) => l.name === HAT);
  return hat.img ? { ok: true, why: `line at ${at(w, first.t)} with its picture` } : { ok: false, why: `line at ${at(w, first.t)} without a picture` };
});

check('C6', 'the bar picture is there when the bar comes back under $150', () => {
  const w = windowOf('minus-to-2');
  if (!w) return { ok: false, why: 'no minus-to-2 step' };
  const bad = snaps.filter(inWindow(w)).filter((x) => ['progress', 'unlocked'].includes(x.s?.bar?.state) && x.s.bar.img !== 'loaded');
  return bad.length ? { ok: false, why: `${bad.length} frames without it, from ${at(w, bad[0].t)}` } : { ok: true };
});

check('C7', 'an early theme drawer hands over to Rebuy by itself (phone run)', () => {
  if (!PHONE) return { ok: true, skip: true, why: 'desktop run: no early add' };
  const line = log.notes.find((n) => n.includes('after takeover:'));
  if (!line) return { ok: false, why: 'no takeover note' };
  return /theme drawer open false · Rebuy cart open true/.test(line) ? { ok: true, why: line.trim() } : { ok: false, why: line.trim() };
});

check('C8', 'You Might Also Like cards are as tall as in the Figma', () => {
  if (PHONE) return { ok: true, skip: true, why: 'spec check runs on desktop' };
  const spec = String(log.specs?.['one-item'] || '');
  const row = spec.split('\n').find((r) => /YMAL card · height/.test(r));
  // rebuy-figma-spec.js prints only rows that are not 'ok': cards measured
  // (their colour rows are there) with no height row means the height matched
  if (!row) {
    return /YMAL card colour/.test(spec)
      ? { ok: true, why: 'height within 208-218 (ok rows are not printed)' }
      : { ok: false, why: 'no cards measured in the spec check' };
  }
  return /^\s*DIFF/.test(row) ? { ok: false, why: row.replace(/\s+/g, ' ').trim() } : { ok: true, why: row.replace(/\s+/g, ' ').trim() };
});

const slides = (name) => {
  const w = windowOf(name);
  if (!w) return { ok: false, why: `no ${name} step` };
  // The height is logged only when it changes: start from the last value before the step
  const all = (lab.barH || []).filter((x) => x.h > 0);
  const before = all.filter((x) => x.t < w.from).pop();
  const hs = [...(before ? [before] : []), ...all.filter(inWindow(w))];
  if (hs.length < 2) return { ok: false, why: 'the bar height never changed' };
  const a = hs[0].h;
  const b = hs[hs.length - 1].h;
  const mid = new Set(hs.map((x) => x.h).filter((h) => h > Math.min(a, b) && h < Math.max(a, b)));
  return mid.size >= 2 ? { ok: true, why: `${a} → ${b} through ${mid.size} steps` } : { ok: false, why: `${a} → ${b} in one jump` };
};
check('C9a', 'the bar slides (not jumps) after + ADD', () => slides('add-hat'));
check('C9b', 'the bar slides (not jumps) when the cart drops under $150', () => slides('minus-to-2'));
check('C9c', 'the bar slides (not jumps) when the hat is taken out', () => slides('remove-hat'));

check('C10', 'a hat on its way out fades at once, not left as a normal line', () => {
  const w = windowOf('minus-to-2');
  if (!w) return { ok: false, why: 'no minus-to-2 step' };
  // The fold's first frame may be full strength; the old $35 line stayed so for about a
  // second, so 100 ms is the line. Newer logs have the hat's opacity per frame. Older ones
  // only have snapshots, which come on DOM changes: a state lasts until the next one.
  const inW = snaps.filter(inWindow(w));
  const start = inW.find((x) => x.lines.some((l) => l.name === HAT) && total(x.s) !== null && total(x.s) < THRESHOLD);
  if (start && (lab.hatOp || []).length) {
    const faded = lab.hatOp.find((x) => x.t >= start.t && (x.op === null || x.op < 1));
    const ms = Math.round((faded ? faded.t : w.to) - start.t);
    return { ok: ms <= 100, why: `full strength for ${ms} ms from ${at(w, start.t)} (per frame)` };
  }
  let count = 0;
  let fullMs = 0;
  let first = null;
  inW.forEach((x, i) => {
    const hat = x.lines.find((l) => l.name === HAT);
    if (!hat || total(x.s) === null || total(x.s) >= THRESHOLD) return;
    count++;
    if (hat.op < 1) return;
    fullMs += (inW[i + 1] ? inW[i + 1].t : w.to) - x.t;
    first ??= x.t;
  });
  if (!count) return { ok: false, why: 'never saw the hat leave (Rebuy may have been quicker than a frame)' };
  const why = `${count} frames, full strength for ${Math.round(fullMs)} ms${first === null ? '' : ` from ${at(w, first)}`}`;
  return { ok: fullMs <= 100, why };
});

check('C11', 'You Might Also Like: the colour stays inside its card, the model name centred', () => {
  const all = Object.entries(log.cards || {}).flatMap(([state, cards]) => (cards || []).map((c) => ({ state, ...c })));
  if (!all.length) return { ok: false, why: 'no cards measured (old recorder, or no You Might Also Like)' };
  const bad = all.filter((c) => (c.right !== null && c.right < 0) || (c.left !== null && c.left < 0) || (c.off !== null && Math.abs(c.off) > 2));
  if (bad.length) {
    const b = bad[0];
    return { ok: false, why: `${bad.length} of ${all.length} cards, first "${b.colour}" in ${b.state}: ${b.left}px left, ${b.right}px right, name ${b.off}px off centre` };
  }
  const cut = all.filter((c) => c.cut).length;
  return { ok: true, why: `${all.length} cards, ${cut} colours end in "…"` };
});

// Google's layout shift score: shifts more than 0.5 s after a tap, grouped in windows
// (gaps under 1 s, 5 s at most); a page scores its worst window
const worstWindow = (shifts) => {
  let worst = 0;
  let sum = 0;
  let start = -1;
  let last = -1;
  for (const s of shifts) {
    if (start < 0 || s.t - last > 1000 || s.t - start > 5000) {
      sum = 0;
      start = s.t;
    }
    sum += s.value;
    last = s.t;
    worst = Math.max(worst, sum);
  }
  return worst;
};
const SHIFT_BEFORE = 0.085; // + ADD and the drop each scored this on the phone before the fixes
check('C12', `the hat steps shift the page no more than before (${SHIFT_BEFORE})`, () => {
  const out = [];
  for (const step of ['add-hat', 'remove-hat', 'minus-to-2']) {
    const w = windowOf(step);
    if (!w) return { ok: false, why: `no ${step} step` };
    const shifts = (lab.events || []).filter((e) => e.type === 'layout-shift' && !e.recent).filter(inWindow(w));
    out.push({ step, v: worstWindow(shifts) });
  }
  const why = out.map((x) => `${x.step} ${x.v.toFixed(3)}`).join(' · ');
  return { ok: out.every((x) => x.v <= SHIFT_BEFORE), why };
});

const hatsIn = (note) => (note.match(new RegExp(`${HAT} x(\\d+)`, 'g')) || []).map((m) => Number(m.split(' x')[1]));

check('C13', 'the FREE GIFT hat line has the drawn − 1 + box: minus on, plus off', () => {
  const hat = (after('add-hat')?.after?.lines || []).map(parseLine).find((l) => l.name === HAT);
  if (!hat) return { ok: false, why: 'no hat line after + ADD' };
  const ok = hat.row.includes('[gift-stepper -on +off]') && !hat.row.includes('[bin]') && / qty 1\b/.test(hat.row);
  return ok ? { ok: true } : { ok: false, why: `hat line: "${hat.row}"` };
});

check('C14', 'the minus takes the hat out: the line folds at once, the bar goes back to + ADD', () => {
  const w = windowOf('remove-hat');
  if (!w) return { ok: false, why: 'no remove-hat step (no minus to tap)' };
  const own = snaps.filter(inWindow(w));
  const hatOf = (x) => x.lines.find((l) => l.name === HAT);
  // The tap is answered within 400 ms: the line fades or its minus spins
  const answer = own.find((x) => !hatOf(x) || hatOf(x).op < 1 || hatOf(x).row.includes('(spinner)'));
  // No bounce: the line is folded before Rebuy takes it out, it never vanishes at full size.
  // Frames come on changes only, so the hat's last frame may be from before the tap.
  const last = [...snaps.filter((x) => x.t < w.from).slice(-1), ...own].reverse().find((x) => hatOf(x));
  const cart = log.notes.find((n) => n.startsWith('shopify cart after remove')) || '';
  const bar = after('remove-hat')?.after?.bar;
  const problems = [];
  if (!answer || answer.t - w.from > 400) problems.push(`first answer ${answer ? at(w, answer.t) : 'never'}`);
  if (last && hatOf(last).h > 2 && hatOf(last).op > 0.05) problems.push(`line vanished at full size (${hatOf(last).h}px, opacity ${hatOf(last).op}, ${last.t < w.from ? 'as before the tap' : `at ${at(w, last.t)}`})`);
  if (!cart || hatsIn(cart).length) problems.push(`Shopify cart: ${cart || 'not read'}`);
  if (bar?.state !== 'unlocked' || bar.add !== 'on') problems.push(`bar ${JSON.stringify(bar || null).slice(0, 140)}`);
  if ((after('remove-hat')?.after?.lines || []).some((l) => l.includes(HAT))) problems.push('hat line still drawn');
  return problems.length ? { ok: false, why: problems.join(' · ') } : { ok: true, why: `answered at ${at(w, answer.t)}` };
});

check('C15', '+ ADD brings the hat back after the minus', () => {
  if (!windowOf('re-add-hat')) return { ok: false, why: 'no re-add-hat step' };
  const n = log.notes.find((x) => x.startsWith('shopify cart after re-add')) || '';
  const hats = hatsIn(n);
  const bar = after('re-add-hat')?.after?.bar?.state;
  return hats.length === 1 && hats[0] === 1 && bar === 'added' ? { ok: true } : { ok: false, why: `${n || 'no cart read'} · bar ${bar}` };
});

check('C16', 'a $35 hat left by the old gift widget has the − 1 + box, and its minus takes it out', () => {
  const s = log.stale;
  if (!s) return { ok: true, skip: true, why: 'no stale-hat step (STALE=0 or an older lab)' };
  if (!s.lines) return { ok: false, why: 'the hat line never showed' };
  if (!s.shown || !s.enabled) return { ok: false, why: `− 1 + ${s.shown ? 'shown' : 'hidden'}, minus ${s.enabled ? 'on' : 'off'} · ${s.price}` };
  const hats = Array.isArray(s.cart?.lines) ? s.cart.lines.filter((l) => l.startsWith(HAT)).length : null;
  return s.left === 0 && hats === 0 ? { ok: true, why: s.price } : { ok: false, why: `after the minus: ${s.left} line(s) drawn · Shopify cart ${JSON.stringify(s.cart).slice(0, 140)}` };
});

// ── The usual steps still work ────────────────────────────────────────
check('R1', 'every step ends where it should', () => {
  const want = [
    [PHONE ? 'open-bag' : 'atc', (s) => s?.open && s.bar?.state === 'progress' && s.lines?.length === 1],
    ['plus-to-2', (s) => s?.bar?.state === 'progress' && /\$30 away/.test(s.bar.status)],
    ['plus-to-3', (s) => s?.bar?.state === 'unlocked'],
    ['add-hat', (s) => s?.bar?.state === 'added' && s.lines?.length === 2 && s.lines.some((l) => l.includes('FREE GIFT'))],
    ['minus-to-2', (s) => s?.bar?.state === 'progress' && s.lines?.length === 1],
  ];
  const bad = want.filter(([name, ok]) => {
    const a = after(name);
    return !a || a.error || !ok(a.after);
  });
  return bad.length ? { ok: false, why: bad.map(([name]) => `${name}: ${JSON.stringify(after(name)?.after?.bar || after(name)?.error || 'missing').slice(0, 160)}`).join(' · ') } : { ok: true };
});

check('R2', 'one hat in the Shopify cart after + ADD', () => {
  const n = log.notes.find((x) => x.startsWith('shopify cart after + ADD'));
  if (!n) return { ok: false, why: 'no cart read' };
  const hats = hatsIn(n);
  return hats.length === 1 && hats[0] === 1 ? { ok: true } : { ok: false, why: n };
});

check('R3', 'no script errors from the cart or our files', () => {
  const noise = /consent-tracking-api|Failed to load resource|preload|Content Security Policy|monorail|aria-hidden/i;
  const bad = (log.errors || []).filter((e) => (e.type ? e.type === 'error' : true) && !noise.test(e.msg) && /vue|render|ReferenceError|TypeError|SyntaxError|spy-|rebuy/i.test(`${e.msg} ${e.url || ''} ${e.stack || ''}`));
  return bad.length ? { ok: false, why: bad.slice(0, 3).map((e) => e.msg).join(' | ') } : { ok: true };
});

// ── Report ────────────────────────────────────────────────────────────
console.log(`${log.device} run · ${log.patched ? 'working tree patched in' : 'as saved'} · ${file}`);
for (const r of results) console.log(`${r.skip ? 'skip' : r.ok ? 'PASS' : 'FAIL'}  ${r.id.padEnd(4)} ${r.what}${r.why ? `  (${r.why})` : ''}`);
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n${failed.length} failing` : '\nall passing');
process.exitCode = failed.length ? 1 : 0;
