/*
  Tries the free-hat mini cart (audit/page-spec-mini-cart-free-hat.md) on the live
  storefront WITHOUT changing Rebuy: this browser gets Rebuy's real loader, but the
  cart settings inside it are patched here, in this browser only.

  - Progress bar: src/rebuy/progress-bar.html, with one product tier for the hat
    (line-item mode, discounted by Shopify Functions), like the planned cart copy.
  - Cart items and subtotal: the working tree's templates in src/rebuy/.
  - spy-rebuy.css and tailwind.css: the working tree's build (npm run build:css first).
  - The live gift widget (322805) gets an empty answer, so it can't add a second hat.
  - Analytics calls are blocked, so test runs don't count as shopper visits.
  - The cookie banner and the accessibility button are removed from the test page
    before each capture (nothing is clicked or accepted).
  - The test profile has its own cart; it is emptied at the start and the end.
  - Two carts only ($60, then $200), each shot at every width by resizing:
    progress → added (Rebuy adds the hat) → unlocked (hat taken out) → + ADD.
    Fewer cart calls, because Shopify answers 429 to quick ones.

  PREVIEW=41337 tries the saved Rebuy copy instead: Rebuy's own preview link,
  its real settings and the real Shopify discount (no loader patch, no FAKE_FREE).
  Only the CSS swap and the widget block stay.

  TAP=1 adds the working tree's assets/spy-free-gift-tap.js to this browser (as the theme
  will) and checks the Figma flow instead of the states above: over the threshold Rebuy
  waits on Unlocked + ADD, + ADD adds the hat at $0, a reload keeps it, and a new cart over
  the threshold is offered the hat again. Use it with PREVIEW=41337.

  Run:  node scripts/rebuy-free-hat-check.mjs
        PREVIEW=41337              the saved Rebuy copy, by its preview link
        WIDTHS=1440,768,390        viewports
        STATES=progress,unlocked,added
        TIERS=hat | both           both = keep the $50 free-shipping tier in front
        THRESHOLD=150              hat tier minimum, dollars
        LOW=handle  HIGH=handle    products for the cart under / over the threshold
        OUT=dir                    screenshots (default audit/mini-cart-figma/free-hat-check, or -preview)
        TAP=1                      the tap-to-add script (see above)
        HEADED=1                   watch it
*/
import { chromium } from 'playwright-core';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const STORE = process.env.SPY_STORE || 'https://www.spyoptic.com';
const WIDTHS = (process.env.WIDTHS || '1440,768,390').split(',').map(Number);
const STATES = (process.env.STATES || 'progress,unlocked,added').split(',');
const TIERS = process.env.TIERS || 'hat';
const THRESHOLD = Number(process.env.THRESHOLD || 150);
const HAT_ID = Number(process.env.HAT_ID || 15518435705139);
const HEIGHT = Number(process.env.HEIGHT || 900);
const PREVIEW = process.env.PREVIEW || '';
const TAP = process.env.TAP === '1';
const OUT = resolve(process.env.OUT || `audit/mini-cart-figma/free-hat-${TAP ? 'tap' : PREVIEW ? 'preview' : 'check'}`);
const PROFILE = process.env.PROFILE || join(tmpdir(), 'spy-free-hat-profile');
const FAKE_FREE = !PREVIEW && process.env.FAKE_FREE !== '0';
const HOME = PREVIEW ? `/?preview_smart_cart=${PREVIEW}&viewcart=true&cart_version=2` : '/';
const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
mkdirSync(OUT, { recursive: true });

// ── Patch Rebuy's embedded settings ────────────────────────────────────────
// rebuy.js starts with `window.__rebuyConfigFetch = ... Promise.resolve({...})`
function jsonEnd(text, start) {
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return i + 1;
  }
  throw new Error('config JSON has no end');
}

// The cart template holds each component as one root <div data-rebuy-component="...">
function replaceComponent(tpl, name, html) {
  const at = tpl.indexOf(`data-rebuy-component="${name}"`);
  if (at < 0) throw new Error(`no ${name} in the cart template`);
  const start = tpl.lastIndexOf('<div', at);
  const tag = /<\/?div\b/g;
  tag.lastIndex = start;
  let depth = 0;
  let m;
  while ((m = tag.exec(tpl))) {
    depth += m[0] === '<div' ? 1 : -1;
    if (depth === 0) {
      const end = tpl.indexOf('>', m.index) + 1;
      return tpl.slice(0, start) + html.trim() + tpl.slice(end);
    }
  }
  throw new Error(`${name} never closes`);
}

function patchLoader(js) {
  const marker = 'Promise.resolve(';
  const start = js.indexOf(marker) + marker.length;
  const end = jsonEnd(js, start);
  const cfg = JSON.parse(js.slice(start, end));
  const sc = cfg.data.smart_cart;
  const pb = sc.components.find((c) => c.type === 'tiered_progress_bar');
  const bar = pb.settings.bars[0];
  const shipping = bar.tiers[0];
  const hat = {
    ...shipping,
    id: 'spy-free-hat-test',
    type: 'product',
    minimum: THRESHOLD,
    products: [{ product_id: HAT_ID, variant_ids: [] }],
    filter_oos_variants: true,
  };
  bar.tiers = TIERS === 'both' ? [shipping, hat] : [hat];
  bar.use_line_item_mode = true;
  bar.discounted_by = 'functions';
  let tpl = sc.template;
  tpl = replaceComponent(tpl, 'progress-bar', read('src/rebuy/progress-bar.html'));
  tpl = replaceComponent(tpl, 'cart-items', read('src/rebuy/cart-items.html'));
  tpl = replaceComponent(tpl, 'cart-subtotal', read('src/rebuy/cart-subtotal.html'));
  sc.template = tpl;
  return js.slice(0, start) + JSON.stringify(cfg) + js.slice(end);
}

// ── Browser ────────────────────────────────────────────────────────────────
const context = await chromium.launchPersistentContext(PROFILE, {
  channel: 'chrome',
  headless: process.env.HEADED !== '1',
  viewport: { width: WIDTHS[0], height: HEIGHT },
});
const page = context.pages()[0] || (await context.newPage());
const errors = [];
page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 200)));
page.on('console', (m) => {
  if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED/.test(m.text())) errors.push('[console] ' + m.text().slice(0, 200));
});

let patched = 0;
// Preview mode keeps Rebuy's loader as it is: the copy's settings come from Rebuy
if (!PREVIEW) {
  await context.route('https://cdn.rebuyengine.com/onsite/js/rebuy.js*', async (route) => {
    const res = await route.fetch();
    const body = patchLoader(await res.text());
    patched++;
    return route.fulfill({ status: 200, contentType: 'application/javascript; charset=utf-8', body });
  });
}
// The working tree's CSS: the cart rules and the theme tokens they use
for (const file of ['spy-rebuy.css', 'tailwind.css']) {
  await context.route(`**/assets/${file}*`, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css; charset=utf-8', body: read(`assets/${file}`) })
  );
}
// The theme's tap-to-add script, as layout/theme.liquid will load it
if (TAP) await context.addInitScript({ content: read('assets/spy-free-gift-tap.js') });
// The live gift widget's data source: empty, so only the tier adds a hat
await context.route('https://rebuyengine.com/api/v1/custom/id/333575*', (route) =>
  route.fulfill({ status: 200, contentType: 'application/json', body: '{"data":[],"metadata":{}}' })
);
// Rebuy's discount only knows tiers saved in Rebuy, so here the hat would cost
// $35. FAKE_FREE (default on, off in preview) makes the cart answers show it at
// $0, as the real discount will. Test pages only; checkout is never reached.
if (FAKE_FREE) {
  await context.route(/\/cart(\.js|\/(change|update|add)\.js)(\?|$)/, async (route) => {
    const res = await route.fetch();
    let body = await res.text();
    try {
      const cart = JSON.parse(body);
      const lines = cart.items || (cart.key ? [cart] : []);
      let off = 0;
      for (const l of lines) {
        if (l.properties && l.properties._attribution === 'Rebuy Tiered Progress Bar' && l.final_line_price > 0) {
          off += l.final_line_price;
          // Rebuy prices a line from these lists (discounts, or the allocations with storefront discounts)
          const title = 'Free gift (test)';
          l.discounts = [{ amount: l.original_line_price, title }];
          l.line_level_discount_allocations = [{ amount: l.original_line_price, discount_application: { type: 'automatic', title } }];
          l.total_discount = l.original_line_price;
          l.line_level_total_discount = l.original_line_price;
          l.discounted_price = 0;
          l.final_price = 0;
          l.final_line_price = 0;
        }
      }
      if (off && typeof cart.total_price === 'number') {
        cart.total_price -= off;
        cart.total_discount = (cart.total_discount || 0) + off;
        if (typeof cart.items_subtotal_price === 'number') cart.items_subtotal_price -= off;
      }
      body = JSON.stringify(cart);
    } catch {}
    return route.fulfill({ response: res, body });
  });
}

// No shopper analytics from test runs
const TRACKERS =
  /rebuyengine\.com\/api\/v\d\/analytics|clarity\.ms|noibu|google-analytics|googletagmanager|analytics\.google|doubleclick|facebook\.(net|com)|tiktok|bat\.bing|pinterest|snapchat|klaviyo|hotjar|monorail|\/api\/collect|web-pixels/;
await context.route(TRACKERS, (route) => route.abort());

// Overlays that cover the cart in screenshots: the cookie banner and the
// accessibility button. Removed from this test page only; nothing is clicked.
// In preview runs Rebuy's "Preview Mode" bar (#rebuy-admin, made when the cart opens)
// covers the cart's footer: hidden too. Its transition would keep it on screen ~1 s.
const dropOverlays = () =>
  page.evaluate(async (preview) => {
    document.querySelectorAll('pandectes-cmp, access-widget-ui').forEach((el) => el.remove());
    if (!preview) return;
    for (let i = 0; i < 25 && !document.getElementById('rebuy-admin'); i++) await new Promise((ok) => setTimeout(ok, 200));
    const bar = document.getElementById('rebuy-admin');
    if (!bar) return;
    bar.style.setProperty('transition', 'none', 'important');
    bar.style.setProperty('visibility', 'hidden', 'important');
  }, Boolean(PREVIEW));

// A bot check page means stop. Never try to pass it.
const load = async () => {
  const res = await page.goto(`${STORE}${HOME}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  if (res.status() === 429 || (await page.getByText('Verifying your connection').count())) {
    throw new Error(`store answered ${res.status()} / bot check: stop and try later`);
  }
};
await load();

// Products for the two carts: in stock, not the hat, priced under / at least the threshold
const picks = await page.evaluate(
  async ({ threshold, hatId, low, high }) => {
    const byHandle = async (h) => {
      const p = await fetch(`/products/${h}.js`).then((r) => (r.ok ? r.json() : null));
      const v = p && p.variants.find((x) => x.available);
      return v ? { handle: h, id: v.id, price: v.price / 100 } : null;
    };
    if (low && high) return { low: await byHandle(low), high: await byHandle(high) };
    const data = await fetch('/collections/all/products.json?limit=250').then((r) => r.json());
    const rows = [];
    for (const p of data.products) {
      if (p.id === hatId) continue;
      const v = p.variants.find((x) => x.available);
      if (v) rows.push({ handle: p.handle, id: v.id, price: Number(v.price) });
    }
    const near = (target, ok) => rows.filter(ok).sort((a, b) => Math.abs(a.price - target) - Math.abs(b.price - target))[0];
    return {
      low: near(60, (r) => r.price < threshold),
      high: near(200, (r) => r.price >= threshold),
    };
  },
  { threshold: THRESHOLD, hatId: HAT_ID, low: process.env.LOW, high: process.env.HIGH }
);
console.log('carts:', JSON.stringify(picks));

// Shopify answers 429 when cart calls come too fast: wait once, then give up
const setCart = async (line) => {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const r = await page.evaluate(async (l) => {
      const c = await fetch('/cart/clear.js', { method: 'POST' });
      if (c.status === 429 || !l) return { status: c.status, retry: c.headers.get('Retry-After') };
      const a = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ id: l.id, quantity: 1 }] }),
      });
      return { status: a.status, retry: a.headers.get('Retry-After') };
    }, line);
    if (r.status !== 429) return line ? `${line.handle} $${line.price} → ${r.status}` : `emptied ${r.status}`;
    if (attempt === 2) break;
    const wait = Math.max(120, Number(r.retry) || 0);
    console.log(`  cart 429, waiting ${wait}s`);
    await page.waitForTimeout(wait * 1000);
  }
  throw new Error('Shopify still rate-limits the cart: stop and try later');
};

const openCart = async () => {
  // Rebuy's app embed starts late on a busy page: 20 s is normal, 45 s happens
  await page.waitForFunction(() => typeof window.Rebuy?.SmartCart?.show === 'function', null, { timeout: 90000 });
  await page.evaluate(() => window.Rebuy.SmartCart.show());
  await page.waitForSelector('#rebuy-cart.is-visible', { state: 'attached', timeout: 15000 });
  await page.waitForTimeout(3000); // widgets and gifts settle after the cart opens
};

const waitFor = (fn, ms = 20000) =>
  page.waitForFunction(fn, null, { timeout: ms }).then(() => true, () => false);

// What the spec compares: sizes, fonts and colours of every new part
const measure = () =>
  page.evaluate(() => {
    const q = (s) => document.querySelector('#rebuy-cart ' + s);
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return [r.x, r.y, r.width, r.height].map((n) => Math.round(n * 10) / 10).join(' ');
    };
    const font = (el) => {
      if (!el) return null;
      const c = getComputedStyle(el);
      return `${c.fontSize}/${c.lineHeight} ${c.fontWeight} ${c.color}${c.textDecorationLine !== 'none' ? ' ' + c.textDecorationLine : ''}`;
    };
    const bar = q('.spy-mc-hat');
    const gift = [...document.querySelectorAll('#rebuy-cart .rebuy-cart__flyout-item')].find((li) =>
      li.querySelector('.spy-mc-item__gift-label')
    );
    const g = (s) => gift && gift.querySelector(s);
    return {
      cartId: window.Rebuy?.SmartCart?.settings?.id,
      tiers: (window.Rebuy?.SmartCart?.progressBar?.tiers || []).map((t) => `${t.type}:${t.minimum}`).join(','),
      panel: box(q('.rebuy-cart__flyout')),
      bar: bar && {
        state: bar.className,
        box: box(bar),
        bg: getComputedStyle(bar).backgroundColor,
        pad: getComputedStyle(bar).padding,
        mb: getComputedStyle(bar).marginBottom,
        head: box(q('.spy-mc-hat__head')),
        title: `${q('.spy-mc-hat__title')?.textContent.trim()} | ${font(q('.spy-mc-hat__title'))}`,
        status: `${q('.spy-mc-hat__status')?.textContent.trim()} | ${font(q('.spy-mc-hat__status'))}`,
        track: `${box(q('.spy-mc-hat__track'))} ${getComputedStyle(q('.spy-mc-hat__track')).backgroundColor}`,
        fill: `${box(q('.spy-mc-hat__fill'))} ${getComputedStyle(q('.spy-mc-hat__fill')).backgroundColor}`,
        aria: q('.spy-mc-hat__track')?.getAttribute('aria-valuenow'),
        offer: box(q('.spy-mc-hat__offer')),
        image: box(q('.spy-mc-hat__image')),
        name: `${q('.spy-mc-hat__name')?.textContent.trim()} | ${font(q('.spy-mc-hat__name'))}`,
        price: `${q('.spy-mc-hat__price')?.textContent.replace(/\s+/g, ' ').trim()} | ${font(q('.spy-mc-hat__price'))}`,
        free: font(q('.spy-mc-hat__free')),
        was: font(q('.spy-mc-hat__was')),
        add: q('.spy-mc-hat__add') && `${box(q('.spy-mc-hat__add'))} | ${font(q('.spy-mc-hat__add'))} | border ${getComputedStyle(q('.spy-mc-hat__add')).border} | disabled ${q('.spy-mc-hat__add').disabled}`,
      },
      firstItemTop: box(q('.rebuy-cart__flyout-item')),
      giftLine: gift && {
        box: box(gift),
        label: `${g('.spy-mc-item__gift-label').textContent.trim()} | ${font(g('.spy-mc-item__gift-label'))}`,
        name: `${g('.rebuy-cart__flyout-item-product-title')?.textContent.trim()} | ${font(g('.rebuy-cart__flyout-item-product-title'))}`,
        price: `${g('.rebuy-cart__flyout-item-price')?.textContent.replace(/\s+/g, ' ').trim()}`,
        free: font(g('.spy-mc-item__free')),
        was: font(g('.spy-mc-item__was')),
        info: box(g('.rebuy-cart__flyout-item-info')),
        stepper: Boolean(g('.rebuy-cart__flyout-item-quantity-widget')),
        remove: Boolean(g('.rebuy-cart__flyout-item-remove')),
        discountName: g('.rebuy-cart__flyout-item-discount-message')?.textContent.trim() || null,
      },
      total: {
        row: box(q('.spy-mc-total')),
        text: q('.spy-mc-total')?.textContent.replace(/\s+/g, ' ').trim(),
        label: `${box(q('.spy-mc-total .rebuy-cart__flyout-subtotal-label'))} | ${font(q('.spy-mc-total .rebuy-cart__flyout-subtotal-label span'))}`,
        saving: q('.spy-mc-saving') && `${box(q('.spy-mc-saving'))} | ${font(q('.spy-mc-saving span'))} | bg ${getComputedStyle(q('.spy-mc-saving')).backgroundColor} | icon ${box(q('.spy-mc-saving__icon'))}`,
        amount: `${box(q('.spy-mc-total .rebuy-cart__flyout-subtotal-amount span:not(.sr-only)'))} | ${font(q('.spy-mc-total .rebuy-cart__flyout-subtotal-amount span:not(.sr-only)'))}`,
        was: q('.spy-mc-total__was') && `${box(q('.spy-mc-total__was s'))} | ${font(q('.spy-mc-total__was s'))}`,
      },
    };
  });

const too = [];
page.on('response', (r) => r.status() === 429 && too.push(new URL(r.url()).pathname));

// One cart per state, then every width by resizing: few cart calls, no 429
const results = {};
const shoot = async (state) => {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: HEIGHT });
    await page.waitForTimeout(800);
    await dropOverlays();
    // Pictures finish loading before the capture (a half-drawn JPEG looks like a bug)
    await page
      .waitForFunction(
        () => [...document.querySelectorAll('#rebuy-cart img')]
          .filter((i) => i.getBoundingClientRect().width > 0)
          .every((i) => i.complete && i.naturalWidth > 0),
        null,
        { timeout: 15000 }
      )
      .catch(() => console.log('  some pictures still loading'));
    const m = await measure();
    results[`${width}-${state}`] = m;
    console.log(`\n${width} ${state}\n${JSON.stringify(m, null, 1)}`);
    await page.locator('#rebuy-cart .rebuy-cart__flyout').screenshot({ path: join(OUT, `panel-${state}-${width}.png`) });
  }
};

// Rebuy remembers a hat taken out (3-day cookie _rdeclinedgifts): start clean
await context.clearCookies({ name: '_rdeclinedgifts' });

if (!TAP && STATES.includes('progress')) {
  console.log(`\nprogress: cart ${await setCart(picks.low)}`);
  await load();
  await openCart();
  await shoot('progress');
  await page.waitForTimeout(10000);
}

if (!TAP && (STATES.includes('added') || STATES.includes('unlocked'))) {
  console.log(`\nadded: cart ${await setCart(picks.high)}`);
  await load();
  await openCart();
  const got = await waitFor(() =>
    (window.Rebuy?.Cart?.items?.() || []).some((i) => i.properties?._attribution === 'Rebuy Tiered Progress Bar')
  );
  console.log('  hat line added by the tier:', got);
  console.log('  shown as FREE GIFT:', await waitFor(() => document.querySelector('#rebuy-cart .spy-mc-item__gift-label'), 8000));
  // What Shopify itself charges for the hat (the real discount in preview mode)
  const priced = await page.evaluate(async () => {
    const cart = await fetch('/cart.js').then((r) => r.json());
    const hat = cart.items.find((i) => i.properties?._attribution === 'Rebuy Tiered Progress Bar');
    return {
      cart: `total ${cart.total_price} / original ${cart.original_total_price}, ${cart.items.length} lines`,
      hat: hat && {
        price: `${hat.final_line_price} of ${hat.original_line_price}`,
        discounts: (hat.line_level_discount_allocations || []).map((d) => `${d.amount} ${d.discount_application?.title}`),
        props: Object.keys(hat.properties || {}).join(','),
      },
    };
  });
  console.log('  Shopify cart:', JSON.stringify(priced));
  if (got && STATES.includes('added')) await shoot('added');

  if (got && STATES.includes('unlocked')) {
    // The shopper takes the hat out: Rebuy remembers it and offers + ADD
    await page.evaluate(() => {
      const S = window.Rebuy.SmartCart;
      const offer = (S.progressBar.earnedProducts || [])[0];
      if (offer) S.removeFreeProduct(offer);
    });
    const shown = await waitFor(() => document.querySelector('#rebuy-cart .spy-mc-hat--unlocked .spy-mc-hat__add'));
    console.log('  unlocked shown:', shown);
    if (shown) {
      await page.waitForTimeout(1500);
      await shoot('unlocked');
      // + ADD puts it back (and clears the declined cookie)
      await page.locator('#rebuy-cart .spy-mc-hat__add').click({ timeout: 5000 }).catch((e) => console.log('  + ADD click failed:', e.message.split('\n')[0]));
      console.log('  + ADD → added:', await waitFor(() => document.querySelector('#rebuy-cart .spy-mc-hat--added')));
    }
  }
}
// ── TAP=1: Rebuy waits for + ADD (assets/spy-free-gift-tap.js) ─────────────
let tapFailed = 0;
if (TAP) {
  const state = () =>
    page.evaluate(() => ({
      hatInCart: (window.Rebuy?.Cart?.items?.() || []).some((i) => i.properties?._tier),
      mark: decodeURIComponent(document.cookie.match(/(?:^|;\s*)_rdeclinedgifts=([^;]*)/)?.[1] || ''),
      bar: document.querySelector('#rebuy-cart .spy-mc-hat')?.className.replace(/\s+/g, ' ').trim() || null,
      add: Boolean(document.querySelector('#rebuy-cart .spy-mc-hat__add')),
      seen: localStorage.getItem('spy-gift-tiers'),
    }));
  const hatPrice = () =>
    page.evaluate(async () => {
      const cart = await fetch('/cart.js').then((r) => r.json());
      const hat = cart.items.find((i) => i.properties?._tier);
      return hat ? `${hat.final_line_price} of ${hat.original_line_price}` : null;
    });
  const check = (label, ok, detail) => {
    console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}\n        ${JSON.stringify(detail)}`);
    if (!ok) tapFailed++;
  };

  // 1. An empty cart, nothing learnt: Rebuy starts (no bar yet) and the script hooks in
  await page.evaluate(() => localStorage.removeItem('spy-gift-tiers'));
  console.log(`\ntap 1: cart ${await setCart(null)}`);
  await load();
  await openCart();
  await page.waitForTimeout(2000);
  let s = await state();
  const hooked = await page.evaluate(() => Boolean(window.Rebuy?.SmartCart?.updateFreeProducts?.spyGiftTap));
  check('Rebuy found: its gift check runs ours first', hooked, { hooked, ...s });

  // 2. The first item, over the threshold, added on the open page through Rebuy's own add:
  //    Rebuy must wait on Unlocked + ADD, not add the hat (the first add is often $150+)
  const firstAdd = await page.evaluate(
    (id) =>
      new Promise((done) =>
        window.Rebuy.Cart.addItem(
          { id, quantity: 1 },
          { success: () => done('added'), error: (e) => done(`error ${JSON.stringify(e).slice(0, 120)}`) }
        )
      ),
    picks.high.id
  );
  console.log(`\ntap 2: in-page add of ${picks.high.handle} $${picks.high.price} → ${firstAdd}`);
  await waitFor(() => document.querySelector('#rebuy-cart .spy-mc-hat--unlocked'));
  await page.waitForTimeout(12000); // long enough for an auto-add to show up
  s = await state();
  check('first item over the threshold, added in the page: Unlocked + ADD, no hat added', !s.hatInCart && s.add && /unlocked/.test(s.bar || '') && s.mark.includes(':'), s);
  if (!s.hatInCart) await shoot('unlocked');

  // 3. + ADD: the hat comes in at $0 and leaves the declined list
  await page.locator('#rebuy-cart .spy-mc-hat__add').click({ timeout: 5000 }).catch((e) => console.log('  + ADD click failed:', e.message.split('\n')[0]));
  await waitFor(() => document.querySelector('#rebuy-cart .spy-mc-hat--added'));
  await page.waitForTimeout(4000);
  s = await state();
  const price = await hatPrice();
  check('+ ADD: hat in the cart at $0, bar Added, not on the list', s.hatInCart && /added/.test(s.bar || '') && !s.mark.includes(':') && /^0 of/.test(price || ''), { ...s, price });
  if (s.hatInCart) await shoot('added');

  // 4. Reload with the hat in the cart: it stays (a mark would make Rebuy take it out)
  await load();
  await openCart();
  await page.waitForTimeout(8000);
  s = await state();
  check('reload: the hat stays, not on the list', s.hatInCart && /added/.test(s.bar || '') && !s.mark.includes(':'), s);

  // 5. The hat leaves with the cart, then a new cart over the threshold: offered again
  console.log(`\ntap 5: cart ${await setCart(picks.high)}`);
  await load();
  await openCart();
  await page.waitForTimeout(12000);
  s = await state();
  check('threshold again: Unlocked + ADD, no hat added', !s.hatInCart && s.add && /unlocked/.test(s.bar || ''), s);
  console.log(`\ntap: ${tapFailed ? `${tapFailed} FAILED` : 'all passed'}`);
}
if (too.length) console.log(`\n429 answers: ${[...new Set(too)].join(', ')}`);

console.log(PREVIEW ? `\nRebuy preview of cart ${PREVIEW}, real discount` : `\nloader patched ${patched}x`);
console.log(errors.length ? `console errors:\n${[...new Set(errors)].join('\n')}` : 'console errors: none');
writeFileSync(join(OUT, 'measure.json'), JSON.stringify(results, null, 1));
await setCart(null).catch((e) => console.log('cart not emptied:', e.message));
// The tap test leaves a declined mark and a learnt tier in this profile: drop both
if (TAP) {
  await context.clearCookies({ name: '_rdeclinedgifts' });
  await page.evaluate(() => localStorage.removeItem('spy-gift-tiers')).catch(() => {});
}
// The preview sticks to this profile: drop it, so a later run sees the live cart
if (PREVIEW) {
  const kept = (await context.cookies()).filter((c) => /preview/i.test(c.name)).map((c) => c.name);
  await context.clearCookies({ name: /preview/i });
  const stored = await page.evaluate(() => {
    const hit = [];
    for (const s of [localStorage, sessionStorage]) {
      for (const k of Object.keys(s)) if (/preview/i.test(k)) { hit.push(k); s.removeItem(k); }
    }
    return hit;
  });
  console.log('preview cleared:', kept.concat(stored).join(', ') || 'nothing stored');
}
console.log('screenshots in', OUT);
// Routes still busy (a late cart call) must not crash the close
await context.unrouteAll({ behavior: 'ignoreErrors' });
await context.close();
