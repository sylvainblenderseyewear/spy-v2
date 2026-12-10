// Are the repo's Rebuy templates saved in the cart copy? Read-only: fetches the copy's public
// settings (the JSON every shopper's browser gets) and compares each place a component sits
// with src/rebuy/. Exit code 1 when one differs.
// Run: node scripts/cart-motion-lab/saved-templates.mjs [cartId]   (default 41337)
// The public storefront key comes from REBUY_KEY or from the newest lab log.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';

const CART = process.argv[2] || '41337';
const FILES = {
  'progress-bar': 'src/rebuy/progress-bar.html',
  'cart-items': 'src/rebuy/cart-items.html',
  'cart-subtotal': 'src/rebuy/cart-subtotal.html',
};

const findKey = () => {
  if (process.env.REBUY_KEY) return process.env.REBUY_KEY;
  const root = join(tmpdir(), 'spy-cart-motion-lab');
  const logs = existsSync(root)
    ? readdirSync(root)
        .map((d) => join(root, d, 'log.json'))
        .filter((f) => existsSync(f))
        .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
    : [];
  for (const f of logs) {
    const url = (JSON.parse(readFileSync(f, 'utf8')).net || []).map((n) => n.url).find((u) => /smart-cart-v2\//.test(u));
    if (url) return new URL(url.replace(/^rebuy:/, 'https://cached.rebuyengine.com')).searchParams.get('key');
  }
  throw new Error('no Rebuy key: set REBUY_KEY or run the lab once');
};

// The component's root <div data-rebuy-component="..."> up to its own closing tag
const componentOf = (tpl, name) => {
  const at = tpl.indexOf(`data-rebuy-component="${name}"`);
  if (at < 0) return null;
  const start = tpl.lastIndexOf('<div', at);
  const tag = /<\/?div\b/g;
  tag.lastIndex = start;
  let depth = 0;
  let m;
  while ((m = tag.exec(tpl))) {
    depth += m[0] === '<div' ? 1 : -1;
    if (depth === 0) return tpl.slice(start, tpl.indexOf('>', m.index) + 1);
  }
  return null;
};
const norm = (s) => s.replace(/\r\n/g, '\n').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').trim();
// Rebuy re-serializes each component when it builds cart.template (attributes on one line,
// <path/> as <path></path>, hidden as hidden=""). Compare that copy by content: undo those.
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const loose = (s) =>
  s
    .replace(/<([a-zA-Z][\w:-]*)((?:\s+[^\s"'=<>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*\/>/g, (_, tag, attrs) =>
      VOID.has(tag.toLowerCase()) ? `<${tag}${attrs}>` : `<${tag}${attrs}></${tag}>`
    )
    .replace(/(\s[^\s"'=<>/]+)=""/g, '$1')
    .replace(/\u00a0/g, '&nbsp;')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, '');
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 10);

const res = await fetch(`https://cached.rebuyengine.com/api/v1/smart-cart-v2/${CART}?key=${findKey()}&cache_key=${Date.now()}`);
if (!res.ok) throw new Error(`settings answered ${res.status}`);
const json = await res.json();
console.log(`cart ${CART} "${json.cart?.name}" · enabled ${json.cart?.enabled}`);

let differs = 0;
for (const [name, file] of Object.entries(FILES)) {
  const want = norm(componentOf(readFileSync(file, 'utf8'), name) || '');
  const places = [];
  const walk = (o, path) => {
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string') {
        const got = v.includes(`data-rebuy-component="${name}"`) ? componentOf(v, name) : null;
        if (got === null) continue;
        const same = norm(got) === want ? 'same' : loose(got) === loose(want) ? 'same (reformatted)' : '';
        places.push({ path: `${path}.${k}`, same, h: hash(norm(got)) });
      } else walk(v, `${path}.${k}`);
    }
  };
  walk(json, '');
  const bad = places.filter((p) => !p.same);
  differs += bad.length || !places.length ? 1 : 0;
  console.log(`${bad.length || !places.length ? 'DIFF' : 'same'}  ${name.padEnd(13)} repo ${hash(want)} · ${places.map((p) => `${p.path} ${p.same || p.h}`).join(' · ') || 'not found'}`);
}
process.exitCode = differs ? 1 : 0;
