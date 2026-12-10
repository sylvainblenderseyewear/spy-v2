// Cart motion lab: the free-hat mini cart on a preview theme + the Rebuy copy 41337, used like a shopper.
// Saves every painted frame (CDP screencast), the cart's state at each change, layout shifts, slow
// frames and cart/Rebuy calls, and runs the October Figma spec check. Only the test profile's own
// cart is used, and it is emptied at the end. Review of 9 Dec: audit/mini-cart-review-2026-12-09.md
//   node scripts/cart-motion-lab/lab.mjs        DEVICE=desktop|phone  THEME=<preview theme id>
//   PATCH=1  tries the working tree in this test browser only: Rebuy gets src/rebuy/progress-bar.html
//            and cart-items.html, the page gets assets/spy-rebuy.css, spy-free-gift-tap.js and
//            spy-cart-handoff.js. Nothing is saved in Rebuy or the theme.
//   node scripts/cart-motion-lab/check.mjs <log.json>   pass/fail per issue of the review
//   python scripts/cart-motion-lab/analyse.py desktop    timeline + filmstrips (film-*.jpg)
// Output goes to %TEMP%/spy-cart-motion-lab/<device> (frames are large: keep them out of the repo).
// About 4 page loads per run: the store's bot check starts after ~20 quick loads.
import { chromium } from 'file:///C:/spy-v2/node_modules/playwright-core/index.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DEVICE = process.env.DEVICE || 'desktop';
const PHONE = DEVICE === 'phone';
const OUT = process.env.OUT || join(tmpdir(), 'spy-cart-motion-lab', DEVICE);
const FR = join(OUT, 'frames');
mkdirSync(FR, { recursive: true });
const STORE = 'https://www.spyoptic.com';
const THEME = process.env.THEME || '191350997299';
const ENTRY = `/?preview_theme_id=${THEME}&preview_smart_cart=41337&viewcart=true&cart_version=2`;
const LOW = { handle: 'spy-crusher-elite-eco-black-ll-clear-snow-goggles', variant: 67972390551859 }; // $60
const PROFILE = join(tmpdir(), 'spy-free-hat-profile');
const SPEC = readFileSync('C:/spy-v2/scripts/rebuy-figma-spec.js', 'utf8');

const log = { device: DEVICE, actions: [], net: [], notes: [], specs: {}, cards: {} };
const note = (s) => {
  log.notes.push(s);
  console.log(s);
};

const context = await chromium.launchPersistentContext(PROFILE, {
  channel: 'chrome',
  headless: true,
  viewport: PHONE ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  deviceScaleFactor: PHONE ? 2 : 1,
  isMobile: PHONE,
  hasTouch: PHONE,
  ...(PHONE
    ? { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36' }
    : {}),
});
const TRACKERS =
  /rebuyengine\.com\/api\/v\d\/analytics|clarity\.ms|noibu|google-analytics|googletagmanager|analytics\.google|doubleclick|facebook\.(net|com)|tiktok|bat\.bing|pinterest|snapchat|klaviyo|hotjar|monorail|\/api\/collect|web-pixels/;
await context.route(TRACKERS, (r) => r.abort());
await context.addInitScript({ content: readFileSync(join(HERE, 'lab-init.js'), 'utf8') });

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
    if (depth === 0) return tpl.slice(0, start) + html.trim() + tpl.slice(tpl.indexOf('>', m.index) + 1);
  }
  throw new Error(`${name} never closes`);
}

if (process.env.PATCH === '1') {
  const repo = (file) => readFileSync(`C:/spy-v2/${file}`, 'utf8');
  // The copy's settings hold each template twice: in the whole cart template
  // (cart.template) and per component (components[n].custom_template.template)
  const OURS = { 'progress-bar': 'src/rebuy/progress-bar.html', 'cart-items': 'src/rebuy/cart-items.html' };
  await context.route(/cached\.rebuyengine\.com\/api\/v1\/smart-cart-v2\/41337/, async (route) => {
    const res = await route.fetch();
    try {
      const json = await res.json();
      const swapped = [];
      const walk = (o, path) => {
        if (!o || typeof o !== 'object') return;
        for (const [k, v] of Object.entries(o)) {
          if (typeof v !== 'string') walk(v, `${path}.${k}`);
          else
            for (const [name, file] of Object.entries(OURS)) {
              if (!o[k].includes(`data-rebuy-component="${name}"`)) continue;
              o[k] = replaceComponent(o[k], name, repo(file));
              swapped.push(`${name} in ${path}.${k}`);
            }
        }
      };
      walk(json, '');
      log.notes.push(`patch: ${swapped.join(' · ')}`);
      return route.fulfill({ response: res, json });
    } catch (e) {
      log.notes.push(`patch FAILED, cart left as saved: ${String(e).slice(0, 160)}`);
      return route.fulfill({ response: res });
    }
  });
  for (const file of ['spy-rebuy.css', 'spy-free-gift-tap.js', 'spy-cart-handoff.js']) {
    await context.route(`**/assets/${file}*`, (route) =>
      route.fulfill({
        status: 200,
        contentType: file.endsWith('.css') ? 'text/css; charset=utf-8' : 'application/javascript; charset=utf-8',
        body: repo(`assets/${file}`),
      })
    );
  }
}

const page = context.pages()[0] || (await context.newPage());
const errors = [];
page.on('pageerror', (e) => errors.push({ w: Date.now(), msg: String(e).slice(0, 240), stack: String(e.stack || '').slice(0, 400) }));
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') errors.push({ w: Date.now(), type: m.type(), msg: m.text().slice(0, 240), url: m.location()?.url });
});
page.on('requestfinished', (req) => {
  const url = req.url();
  if (!/\/cart(\/|\.js)|rebuyengine\.com\/api|\/recommendations\//.test(url)) return;
  const t = req.timing();
  req.response().then((res) =>
    log.net.push({
      start: Math.round(t.startTime),
      end: Math.round(t.startTime + t.responseEnd),
      method: req.method(),
      status: res?.status(),
      url: url.replace(STORE, '').replace(/^https:\/\/rebuyengine\.com/, 'rebuy:').slice(0, 140),
    })
  );
});
page.on('requestfailed', (req) => {
  const url = req.url();
  if (/\/cart(\/|\.js)|rebuyengine\.com\/api/.test(url) && !TRACKERS.test(url)) log.net.push({ start: Date.now(), failed: req.failure()?.errorText, url: url.slice(0, 140) });
});

// Painted frames, only while an action plays
const cdp = await context.newCDPSession(page);
let frames = 0;
cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
  const w = Math.round(metadata.timestamp * 1000);
  writeFileSync(join(FR, `${w}.jpg`), Buffer.from(data, 'base64'));
  frames++;
  cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
});
const cast = (on) =>
  on
    ? cdp.send('Page.startScreencast', { format: 'jpeg', quality: 70, everyNthFrame: 1, ...(PHONE ? { maxWidth: 780, maxHeight: 1688 } : { maxWidth: 1440, maxHeight: 900 }) })
    : cdp.send('Page.stopScreencast');

const goto = async (path) => {
  const res = await page.goto(STORE + path, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(1500);
  const title = await page.title();
  const body = await page.evaluate(() => document.body?.innerText.length || 0);
  if (res.status() === 429 || /just a moment|verifying/i.test(title) || (await page.getByText(/Verifying your connection|connection needs to be verified/).count()) || body < 50) {
    throw new Error(`bot check on ${path}: status ${res.status()}, title "${title}", body ${body} chars. Stop.`);
  }
  return res.status();
};

const rebuyReady = () =>
  page.waitForFunction(
    () => typeof window.Rebuy?.SmartCart?.show === 'function' && document.documentElement.dataset.cartEngine === 'rebuy',
    null,
    { timeout: 120000 }
  );

const act = async (name, fn, settle) => {
  await cast(true);
  await page.waitForTimeout(400); // a frame or two before the action
  const w0 = Date.now();
  await page.evaluate((n) => window.__lab.mark(n), name);
  let error = null;
  try {
    await fn();
  } catch (e) {
    error = String(e).split('\n')[0].slice(0, 200);
    note(`  ${name}: ${error}`);
  }
  await page.waitForTimeout(settle);
  await cast(false);
  const s = await page.evaluate(() => window.__lab.snapNow());
  log.actions.push({ name, w0, w1: Date.now(), error, after: s });
  note(`${name}: done (${error ? 'error' : 'ok'}) · bar ${s?.bar?.state || '-'} ${s?.bar?.status || ''} · lines ${s?.lines?.length ?? '-'} · total ${s?.total || '-'}`);
};

const shot = async (name) => {
  const el = page.locator('#rebuy-cart .rebuy-cart__flyout');
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.waitForTimeout(300);
  await el.screenshot({ path: join(OUT, `state-${name}.png`) }).catch((e) => note(`shot ${name}: ${String(e).slice(0, 120)}`));
  // You Might Also Like cards: where the colour line sits in its card (px from each
  // edge, minus = past the edge) and how far the model name is off centre (check C11)
  log.cards[name] = await page
    .evaluate(() =>
      [...document.querySelectorAll('#rebuy-cart .large-style-grid .rebuy-product-block')].slice(0, 6).map((card) => {
        const c = card.getBoundingClientRect();
        const colour = card.querySelector('.spy-mc-card__colour');
        const model = card.querySelector('.spy-mc-card__model');
        const k = colour && colour.getBoundingClientRect();
        const m = model && model.getBoundingClientRect();
        return {
          w: Math.round(c.width),
          colour: colour ? colour.textContent.trim() : '',
          left: k ? Math.round(k.left - c.left) : null,
          right: k ? Math.round(c.right - k.right) : null,
          cut: colour ? colour.scrollWidth > colour.clientWidth + 1 : false,
          off: m ? Math.round(m.left + m.width / 2 - (c.left + c.width / 2)) : null,
        };
      })
    )
    .catch(() => []);
  // The whole panel, scrolled: everything under the fold too
  if (PHONE || process.env.FULL === '1') {
    const h = await page.evaluate(() => {
      const a = document.querySelector('#rebuy-cart [data-rebuy-cart-scroll-area]');
      return a ? a.scrollHeight - a.clientHeight : 0;
    });
    if (h > 0) {
      await page.evaluate(() => {
        const a = document.querySelector('#rebuy-cart [data-rebuy-cart-scroll-area]');
        a.scrollTop = a.scrollHeight;
      });
      await page.waitForTimeout(600);
      await el.screenshot({ path: join(OUT, `state-${name}-bottom.png`) }).catch(() => {});
      await page.evaluate(() => {
        document.querySelector('#rebuy-cart [data-rebuy-cart-scroll-area]').scrollTop = 0;
      });
      await page.waitForTimeout(300);
    }
  }
};

const spec = async (name) => {
  const r = await page.evaluate(`(async () => { ${SPEC} })()`).catch((e) => `SPEC ERROR: ${e.message}`);
  log.specs[name] = r;
};

const press = (sel) => (PHONE ? page.tap(sel, { timeout: 15000 }) : page.click(sel, { timeout: 15000 }));
const LINE = '#rebuy-cart ul[data-smartcart-items] > li:not(:has(.spy-mc-item__gift-label))';
const PLUS = `${LINE} .rebuy-cart__flyout-item-quantity-widget button[aria-label^="Increase quantity of"]`;
const MINUS = `${LINE} .rebuy-cart__flyout-item-quantity-widget button:first-of-type`;
const ADD = '#rebuy-cart .spy-mc-hat__add';
// The free hat's way out: the minus of its own − 1 + box (Figma, 10 Dec; a bin before)
const HAT_MINUS = '#rebuy-cart ul[data-smartcart-items] > li:has(.spy-mc-item__gift-label) .spy-mc-item__gift-stepper button:first-of-type';

try {
  // 1. Preview on, cart empty
  note(`entry ${await goto(ENTRY)}`);
  const who = await page.evaluate(() => `${window.Shopify?.theme?.id} ${window.Shopify?.theme?.name}`);
  note(`theme: ${who}`);
  if (!who.startsWith(THEME)) throw new Error('not the preview theme');
  const cleared = await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' }).then((r) => r.status));
  note(`cart cleared ${cleared}`);
  // Rebuy saves its preview (cookie) only once it runs on this page: wait for it before moving on
  const tEntry = Date.now();
  await rebuyReady();
  note(`entry: Rebuy took over ${Math.round((Date.now() - tEntry) / 1000)}s after the DOM · smart cart ${await page.evaluate(() => window.Rebuy?.SmartCart?.settings?.id)}`);
  await page.waitForTimeout(3000);

  // 2. A product page, as a shopper would land
  note(`pdp ${await goto(`/products/${LOW.handle}?variant=${LOW.variant}`)}`);
  const tReady = Date.now();
  const atcButton = page.locator('button[name="add"]:visible').first();
  const clickAtc = async () => {
    // Into the middle of the screen, clear of the sticky header
    const hit = await atcButton.evaluate((b) => {
      b.scrollIntoView({ block: 'center' });
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return `${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} top=${top ? top.tagName + '.' + top.className : null} disabled=${b.disabled}`;
    });
    note(`  ATC button: ${hit}`);
    await page.waitForTimeout(600);
    try {
      if (PHONE) await atcButton.tap({ timeout: 6000 });
      else await atcButton.click({ timeout: 6000 });
    } catch (e) {
      note(`  ATC real click failed (${String(e).split('\n')[0].slice(0, 120)}), clicking in the page instead`);
      await atcButton.evaluate((b) => b.click());
    }
  };

  if (PHONE) {
    // 3a. A quick shopper: Add to Cart before Rebuy has taken over the bag
    await atcButton.waitFor({ state: 'visible', timeout: 30000 });
    const engine = await page.evaluate(() => `${document.documentElement.dataset.cartEngine} · Rebuy ${typeof window.Rebuy?.SmartCart?.show}`);
    note(`early ATC at ${Math.round((Date.now() - tReady) / 1000)}s: cart engine ${engine}`);
    await act(
      'atc-early',
      async () => {
        await clickAtc();
        await page.waitForTimeout(5000);
        note(`  open now: theme drawer ${await page.evaluate(() => Boolean(document.querySelector('theme-drawer#cart-drawer[open], #cart-drawer dialog[open]')))} · Rebuy cart ${await page.evaluate(() => Boolean(document.querySelector('#rebuy-cart.is-visible')))}`);
      },
      2000
    );
    await page.screenshot({ path: join(OUT, 'state-0-early-add.png') });
    // 3b. What happens to that drawer when Rebuy takes over
    await act(
      'rebuy-takes-over',
      async () => {
        await rebuyReady();
        note(`  Rebuy took over ${Math.round((Date.now() - tReady) / 1000)}s after the PDP's DOM`);
      },
      4000
    );
    note(`  after takeover: theme drawer open ${await page.evaluate(() => Boolean(document.querySelector('theme-drawer#cart-drawer[open], #cart-drawer dialog[open]')))} · Rebuy cart open ${await page.evaluate(() => Boolean(document.querySelector('#rebuy-cart.is-visible')))}`);
    await page.screenshot({ path: join(OUT, 'state-0b-after-takeover.png') });
  } else {
    await rebuyReady();
    note(`Rebuy took over ${Math.round((Date.now() - tReady) / 1000)}s after the PDP's DOM`);
  }
  const cartId = await page.evaluate(() => window.Rebuy?.SmartCart?.settings?.id);
  note(`smart cart ${cartId} · tap script hooked ${await page.evaluate(() => Boolean(window.Rebuy?.SmartCart?.updateFreeProducts?.spyGiftTap))}`);
  if (String(cartId) !== '41337') throw new Error(`the PDP runs smart cart ${cartId}, not the preview copy 41337`);
  await page.waitForTimeout(3000);

  if (PHONE) {
    // 3c. The bag icon now opens Rebuy's cart, which already holds the item. Close both
    // carts first: since 9 Dec Rebuy's cart takes over from the open drawer by itself.
    await page.evaluate(() => {
      document.querySelector('theme-drawer#cart-drawer')?.close?.();
      window.Rebuy?.SmartCart?.hide?.();
    });
    await page.waitForTimeout(1000);
    await act(
      'open-bag',
      async () => {
        await page.tap('[data-testid="cart-drawer-trigger"], a.action__cart', { timeout: 10000 });
        await page.waitForSelector('#rebuy-cart.is-visible', { state: 'attached', timeout: 20000 });
      },
      7000
    );
  } else {
    // 3. Add to cart from the PDP: the cart opens with the item
    await act(
      'atc',
      async () => {
        await clickAtc();
        await page.waitForSelector('#rebuy-cart.is-visible', { state: 'attached', timeout: 20000 });
      },
      9000
    );
  }
  await shot('1-progress');
  if (!PHONE) await spec('one-item');

  // 4. Quantity 2: $120, still under $150
  await act('plus-to-2', () => press(PLUS), 7000);
  await shot('2-progress-120');

  // 5. Quantity 3: $180, over $150. Rebuy must wait on Unlocked + ADD.
  await act('plus-to-3', () => press(PLUS), 10000);
  await shot('3-unlocked');

  // 6. + ADD: the hat comes in. Phone: a quick double tap, like a shopper who sees nothing happen.
  await act(
    'add-hat',
    async () => {
      if (PHONE) {
        await page.tap(ADD, { timeout: 15000 });
        await page.waitForTimeout(180);
        await page.tap(ADD, { timeout: 2000 }).catch(() => note('  second tap: button gone or disabled'));
      } else await page.click(ADD, { timeout: 15000 });
    },
    12000
  );
  await shot('4-added');
  if (!PHONE) await spec('added');
  const cartNow = () =>
    page.evaluate(() =>
      fetch('/cart.js')
        .then((r) => r.text())
        .then((t) => JSON.parse(t))
        .then((c) => ({ total: c.total_price, lines: c.items.map((i) => `${i.title} x${i.quantity} ${i.final_line_price}/${i.original_line_price} ${i.properties?._attribution || ''}`) }))
    );
  note(`shopify cart after + ADD: ${JSON.stringify(await cartNow())}`);

  // 6b. The shopper changes their mind: the minus on the hat line takes it out, and the bar
  // goes back to Unlocked + ADD. 6c. + ADD brings it back for the drop below.
  const minus = await page.locator(HAT_MINUS).count();
  note(`hat line minus: ${minus ? 'yes' : 'none'}`);
  if (minus) {
    // Pauses: each cart change makes Rebuy fetch 6 lists, and the store answers 429 to a burst
    await page.waitForTimeout(8000);
    await act('remove-hat', () => press(HAT_MINUS), 9000);
    await shot('4b-removed');
    note(`shopify cart after remove: ${JSON.stringify(await cartNow())}`);
    await page.waitForTimeout(8000);
    await act('re-add-hat', () => press(ADD), 12000);
    note(`shopify cart after re-add: ${JSON.stringify(await cartNow())}`);
  }

  // 7. Back to quantity 2: $120, under $150. Rebuy takes the hat out.
  await act('minus-to-2', () => press(MINUS), 12000);
  await shot('5-dropped');

  if (!PHONE) {
    // 8. Quantity 1, then minus at 1 removes the line: the empty cart
    await act('minus-to-1', () => press(MINUS), 7000);
    await act('remove-last', () => press(MINUS), 9000);
    await shot('6-empty');
    // 9. Close and open again: the panel's own motion
    await act('close', () => page.click('#rebuy-cart .rebuy-cart__flyout-close', { timeout: 10000 }), 1500);
    await act('reopen', () => page.evaluate(() => window.Rebuy.SmartCart.show()), 2500);
  }

  // 10. A hat left by the old gift widget 322805 (Goran, 10 Dec): the widget doesn't run on the
  // preview theme, so its hat stays at $35. It must have a way out. Put in by hand with the
  // widget's own properties; STALE=0 skips it.
  if (process.env.STALE !== '0') {
    await page.waitForTimeout(6000); // a pause: the store answers 429 to a burst of cart calls
    await act(
      'stale-hat',
      () =>
        page.evaluate(() =>
          fetch('/cart/add.js', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items: [{ id: 68141858521395, quantity: 1, properties: { _attribution: 'Rebuy Gift with Purchase', _source: 'Rebuy', _widget_id: '322805' } }] }),
          }).then(() => window.Rebuy.SmartCart.show())
        ),
      9000
    );
    const staleLine = page.locator('#rebuy-cart ul[data-smartcart-items] > li', { hasText: 'Orange Camo Trucker Hat' }).filter({ hasNot: page.locator('.spy-mc-item__gift-label') });
    const staleMinus = staleLine.locator('.rebuy-cart__flyout-item-quantity-widget button').first();
    log.stale = {
      lines: await staleLine.count(),
      price: (await staleLine.first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 90),
      shown: await staleMinus.isVisible().catch(() => false),
      enabled: await staleMinus.isEnabled().catch(() => false),
    };
    await shot('7-stale-hat');
    if (log.stale.shown && log.stale.enabled) await act('stale-minus', () => (PHONE ? staleMinus.tap({ timeout: 10000 }) : staleMinus.click({ timeout: 10000 })), 9000);
    log.stale.left = await staleLine.count();
    log.stale.cart = await cartNow().catch((e) => ({ error: String(e).slice(0, 80) }));
    note(`stale hat: ${JSON.stringify(log.stale)}`);
  }
} catch (e) {
  note(`STOPPED: ${String(e).split('\n')[0]}`);
} finally {
  log.lab = await page.evaluate(() => window.__lab && { origin: window.__lab.origin, events: window.__lab.events, gaps: window.__lab.gaps, snaps: window.__lab.snaps, marks: window.__lab.marks, barH: window.__lab.barH, hatOp: window.__lab.hatOp }).catch(() => null);
  log.patched = process.env.PATCH === '1';
  log.errors = errors;
  log.frames = frames;
  writeFileSync(join(OUT, 'log.json'), JSON.stringify(log, null, 1));
  await page.evaluate(() => fetch('/cart/clear.js', { method: 'POST' })).catch(() => {});
  await context.clearCookies({ name: /^_rpreview_smart_cart/ }).catch(() => {});
  await context.clearCookies({ name: /preview_theme/ }).catch(() => {});
  await context.close();
  console.log(`frames ${frames} · log ${join(OUT, 'log.json')}`);
}
