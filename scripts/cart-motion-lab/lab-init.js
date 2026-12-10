// Runs before the page's scripts. Records what the shopper sees change in the cart, and when.
(() => {
  if (window.__lab) return;
  const lab = (window.__lab = { origin: performance.timeOrigin, events: [], gaps: [], snaps: [], marks: [], barH: [], hatOp: [] });
  const ms = (v) => Math.round(v);

  const describe = (node) => {
    if (!node || node.nodeType !== 1) return node ? node.nodeName : null;
    const cls = [...node.classList].filter((c) => !/^(is-|has-)/.test(c)).slice(0, 2).join('.');
    const comp = node.closest && node.closest('[data-rebuy-component]');
    const where = comp ? `@${comp.getAttribute('data-rebuy-component')}` : node.closest && node.closest('#rebuy-cart') ? '@cart' : '';
    return `${node.tagName.toLowerCase()}${node.id ? '#' + node.id : ''}${cls ? '.' + cls : ''}${where}`;
  };

  const watch = (type, map, opts = {}) => {
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          const row = map(e);
          if (row) lab.events.push({ type, t: ms(e.startTime), ...row });
        }
      }).observe({ type, buffered: true, ...opts });
    } catch {}
  };
  watch('layout-shift', (e) => ({
    value: +e.value.toFixed(4),
    recent: e.hadRecentInput,
    sources: (e.sources || []).slice(0, 5).map((s) => ({
      node: describe(s.node),
      from: s.previousRect && [s.previousRect.x, s.previousRect.y, s.previousRect.width, s.previousRect.height].map(ms),
      to: s.currentRect && [s.currentRect.x, s.currentRect.y, s.currentRect.width, s.currentRect.height].map(ms),
    })),
  }));
  watch('long-animation-frame', (e) => ({
    dur: ms(e.duration),
    block: ms(e.blockingDuration),
    scripts: (e.scripts || [])
      .slice()
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 3)
      .map((s) => `${(s.sourceURL || '').split('/').pop().split('?')[0]} ${s.sourceFunctionName || s.invoker || ''} ${ms(s.duration)}ms`),
  }));
  watch(
    'event',
    (e) =>
      /^(click|pointerdown|pointerup|touchstart|touchend|keydown)$/.test(e.name)
        ? { name: e.name, dur: ms(e.duration), delay: ms(e.processingStart - e.startTime), proc: ms(e.processingEnd - e.processingStart), target: describe(e.target) }
        : null,
    { durationThreshold: 16 }
  );

  // Frames that came late: a gap over 40 ms is at least two missed frames at 60 fps.
  // While the cart is open, also the hat bar's height per frame: a slide shows steps, a jump doesn't.
  // And the hat line's opacity per frame (check C10): snapshots come on DOM changes only.
  let last = 0;
  let lastH = null;
  let lastOp;
  const tick = (ts) => {
    if (last && ts - last > 40) lab.gaps.push({ t: ms(last), gap: ms(ts - last) });
    last = ts;
    const cart = document.getElementById('rebuy-cart');
    if (cart && cart.classList.contains('is-visible')) {
      const bar = cart.querySelector('.spy-mc-hat');
      const h = bar ? ms(bar.getBoundingClientRect().height) : -1;
      if (h !== lastH) {
        lastH = h;
        lab.barH.push({ t: ms(ts), h });
      }
      const hat = cart.querySelector('ul[data-smartcart-items] > li:has(.spy-mc-item__gift-label)');
      const op = hat ? Math.round(parseFloat(getComputedStyle(hat).opacity) * 100) / 100 : null;
      if (op !== lastOp) {
        lastOp = op;
        lab.hatOp.push({ t: ms(ts), op });
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // Rebuy's own events
  const dispatch = EventTarget.prototype.dispatchEvent;
  EventTarget.prototype.dispatchEvent = function (event) {
    try {
      if (event && typeof event.type === 'string' && /^rebuy/.test(event.type)) lab.events.push({ type: 'rebuy-event', t: ms(performance.now()), name: event.type });
    } catch {}
    return dispatch.call(this, event);
  };

  // The cart as the shopper sees it: one row per change
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim().slice(0, 90) : null);
  const snap = () => {
    const cart = document.getElementById('rebuy-cart');
    if (!cart) return null;
    const fly = cart.querySelector('.rebuy-cart__flyout');
    if (!fly) return { open: cart.classList.contains('is-visible') };
    const F = fly.getBoundingClientRect();
    const at = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return r.width || r.height ? [ms(r.y - F.y), ms(r.height)] : 'hidden';
    };
    const bar = cart.querySelector('.spy-mc-hat');
    const fill = cart.querySelector('.spy-mc-hat__fill');
    const add = cart.querySelector('.spy-mc-hat__add');
    const img = cart.querySelector('.spy-mc-hat__image img');
    const lines = [...cart.querySelectorAll('ul[data-smartcart-items] > li')].map((li) => {
      const label = txt(li.querySelector('.spy-mc-item__gift-label, .spy-mc-item__model'));
      const name = txt(li.querySelector('[role="heading"]'));
      const price = txt(li.querySelector('.rebuy-cart__flyout-item-price'));
      const qty = txt(li.querySelector('.rebuy-cart__flyout-item-quantity-widget-label')) || li.querySelector('.rebuy-cart__flyout-item-quantity-widget-input')?.value || '';
      // rebuy-icon renders as <span class="rebuy-icon-wrapper" data-icon="…">; a working icon spins
      const spin = li.querySelector('[data-icon="refresh-cw"], .rebuy-fast-spin, .rebuy-spin') ? ' (spinner)' : '';
      // A way out: the bin, or the free hat's own − 1 + box with its minus on (10 Dec)
      const gs = li.querySelector('.spy-mc-item__gift-stepper');
      const bin = li.querySelector('.rebuy-cart__flyout-item-remove');
      const remove = bin || (gs && !gs.querySelector('button:first-of-type').disabled) ? ` [remove]${bin ? ' [bin]' : ''}` : '';
      const gift = gs ? ` [gift-stepper ${gs.querySelector('button:first-of-type').disabled ? '-off' : '-on'} ${gs.querySelector('button:last-of-type').disabled ? '+off' : '+on'}]` : '';
      const op = getComputedStyle(li).opacity;
      const pic = li.querySelector('.rebuy-cart__flyout-item-media img');
      const shown = pic && pic.complete && pic.naturalWidth ? ' img' : ' noimg';
      return `${label || ''} | ${name} | ${price} | qty ${qty.replace(/\D+/g, '')}${spin}${remove}${gift}${op !== '1' ? ' op ' + op : ''}${shown} @${at(li)}`;
    });
    const recs = cart.querySelector('#rebuy-widget-315461');
    const bundle = cart.querySelector('#rebuy-widget-315460');
    const cards = recs ? recs.querySelectorAll('.rebuy-product-block') : [];
    const sum = cart.querySelector('.spy-mc-total');
    return {
      open: cart.classList.contains('is-visible'),
      panelX: ms(F.x),
      title: txt(cart.querySelector('#rebuy-cart-title')),
      bar: bar
        ? {
            state: (bar.className.match(/spy-mc-hat--(\w+)/) || [])[1],
            at: at(bar),
            title: txt(bar.querySelector('.spy-mc-hat__title')),
            status: txt(bar.querySelector('.spy-mc-hat__status')),
            fill: fill ? fill.style.width : null,
            price: txt(bar.querySelector('.spy-mc-hat__price')),
            add: add ? (add.getAttribute('aria-busy') === 'true' ? 'busy' : add.disabled ? 'disabled' : 'on') : 'none',
            img: img ? (img.complete && img.naturalWidth ? 'loaded' : 'loading') : 'none',
          }
        : txt(cart.querySelector('[data-rebuy-component="progress-bar"]')),
      lines,
      bundle: bundle ? `${at(bundle)} rows ${bundle.querySelectorAll('.rebuy-product-block').length}` : 'none',
      recs: recs
        ? `${JSON.stringify(at(recs))} cards ${cards.length} imgs ${[...recs.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth).length}/${recs.querySelectorAll('img').length}`
        : 'none',
      total: sum ? `${txt(sum)} @${JSON.stringify(at(sum))}` : 'none',
      checkout: txt(cart.querySelector('.rebuy-cart__checkout-button')),
      empty: cart.querySelector('.rebuy-cart__flyout-empty-cart') ? 'empty state' : '',
      scroll: cart.querySelector('[data-rebuy-cart-scroll-area]')?.scrollTop ?? null,
    };
  };
  let lastJson = '';
  let queued = false;
  const record = () => {
    queued = false;
    let s;
    try {
      s = snap();
    } catch (e) {
      s = { error: String(e).slice(0, 120) };
    }
    const json = JSON.stringify(s);
    if (json !== lastJson) {
      lastJson = json;
      lab.snaps.push({ t: ms(performance.now()), s });
    }
  };
  const queue = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(record);
    }
  };
  const start = () => {
    new MutationObserver(queue).observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
    // Image loads and CSS changes don't mutate the DOM
    setInterval(queue, 250);
  };
  if (document.documentElement) start();
  else document.addEventListener('DOMContentLoaded', start);

  lab.mark = (name) => lab.marks.push({ name, t: ms(performance.now()) });
  lab.snapNow = snap;

  // Overlays the shopper can close or never sees: the cookie popup, the accessibility
  // button, Shopify's theme-preview bar and Rebuy's preview bar. Removed or hidden, nothing clicked.
  const css = document.createElement('style');
  css.textContent =
    '#PBarNextFrameWrapper, #preview-bar-iframe, #rebuy-admin { display: none !important; visibility: hidden !important; transition: none !important; }';
  const tidy = () => {
    document.querySelectorAll('pandectes-cmp, access-widget-ui').forEach((el) => {
      lab.removed = (lab.removed || 0) + 1;
      el.remove();
    });
    if (document.head && !css.isConnected) document.head.appendChild(css);
  };
  setInterval(tidy, 300);
  document.addEventListener('DOMContentLoaded', tidy);
})();
