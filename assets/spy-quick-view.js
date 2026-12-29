// Quick View dialog: any [data-spy-qv="handle"] opens the shell in spy-quick-view.liquid
// and fills it from the quick-view product template, so the theme editor controls it.
// The gallery arrows, the colour picker, the size/lens buttons and the Yotpo stars are
// wired after each fetch.
(() => {
  // templates/product.quick-view.json, shown with the light layout/spy-quick-view.liquid
  const VIEW = 'quick-view';

  const root = document.querySelector('[data-spy-qv-root]');
  if (!root) return;

  const layer = root.querySelector('[data-spy-qv-layer]');
  const body = root.querySelector('[data-spy-qv-body]');
  const pdpLink = root.querySelector('[data-spy-qv-pdp-link]');

  // The PLP sits inside stacking contexts (sticky header, card hover layers), so a
  // fixed dialog left in place can end up painted under them. Move it to <body>.
  if (root.parentElement !== document.body) {
    // Mark the section it leaves, so the PDP colour switch doesn't re-render an empty shell
    root.closest('.shopify-section')?.setAttribute('data-spy-qv-shell', '');
    // No forced layout here: the dialog stays closed, so no transition needs a start frame (T15)
    document.body.appendChild(root);
  }

  let lastTrigger = null;
  let loadId = 0;
  let shownSwatch = null;
  // Id of the template's section, learned from the first answer
  let sectionId = null;
  const cache = new Map();

  const message = (text) =>
    `<p class="py-12 text-center text-[14px] text-[color:var(--color-spy-text-2)]">${text}</p>`;

  /* ── add to cart during a pick ───────────────────────────────────────── */

  // Add to cart waits for a pick that is still loading, or the colour or size before it
  // would go in the cart (product-form.js, same as on the PDP). `land` sends the held adds,
  // so call it while their form is still in the dialog.
  let land = () => {};
  const startPick = (from, variantId) => {
    const pick = { variantId };
    const landed = new Promise((resolve) => {
      land = resolve;
    });
    from.dispatchEvent(new CustomEvent('spy:product:switching', { bubbles: true, detail: { pick, landed } }));
    return { pick, landed };
  };

  /* ── colourways ──────────────────────────────────────────────────────── */

  // Staging keeps one product per frame with lenses as variants, so a swatch points at
  // a variant of this or another PDP. Swap the dialog content instead of leaving the page.
  const bindColorPicker = () => {
    body.querySelectorAll('.spy-swatches a[href]').forEach((link) => {
      link.addEventListener('click', (event) => {
        const url = new URL(link.href, window.location.href);
        const handle = url.pathname.match(/\/products\/([^/?#]+)/)?.[1];
        if (!handle) return;
        event.preventDefault();
        if (link.getAttribute('aria-current') === 'true' || link.getAttribute('aria-disabled') === 'true') return;
        // Outline the pick straight away and keep the panel up while it loads, like the PDP
        const row = link.closest('.spy-swatches');
        const current = row?.querySelector('[aria-current="true"]');
        // The colour in the panel when the picks started: a second quick tap must not lose it
        if (!row?.hasAttribute('aria-busy')) shownSwatch = current;
        current?.removeAttribute('aria-current');
        link.setAttribute('aria-current', 'true');
        row?.setAttribute('aria-busy', 'true');
        const variantId = url.searchParams.get('variant') || undefined;
        load(handle, variantId, { swatch: link, ...startPick(link, variantId) });
      });
    });
  };

  // The picked colour went off sale: keep the panel, move the outline back and show the
  // swatch as sold out, the same as on the PDP (spy-colourway-switch.js)
  const keepShown = (link) => {
    const row = link.closest('.spy-swatches');
    link.removeAttribute('aria-current');
    shownSwatch?.setAttribute('aria-current', 'true');
    row?.removeAttribute('aria-busy');
    link.classList.add(...(row?.dataset.spyOosClass || 'opacity-50').split(/\s+/).filter(Boolean));
    link.setAttribute('aria-disabled', 'true');
    const soldOut = row?.dataset.spyOosLabel;
    const name = link.getAttribute('aria-label') || '';
    if (soldOut && !name.includes(`(${soldOut})`)) link.setAttribute('aria-label', `${name} (${soldOut})`);
  };

  /* ── size / lens ─────────────────────────────────────────────────────── */

  // A pick reloads the dialog for the matching variant, so price, stock, the
  // colour details and the buy button all follow it. A combination that doesn't
  // exist falls back to a variant that has the value just picked.
  const bindOptions = (handle) => {
    const box = body.querySelector('[data-spy-qv-options]');
    if (!box) return;

    let variants = [];
    try {
      variants = JSON.parse(box.querySelector('[data-spy-qv-variants]')?.textContent || '[]');
    } catch {
      return;
    }

    box.addEventListener('change', (event) => {
      const input = event.target.closest('input[data-spy-qv-option]');
      if (!input) return;

      const picked = [...box.querySelectorAll('input[data-spy-qv-option]:checked')].map((el) => [
        Number(el.dataset.spyQvOption) - 1,
        el.value,
      ]);
      const position = Number(input.dataset.spyQvOption) - 1;
      const hasValue = (variant) => variant.options[position] === input.value;

      const variant =
        variants.find((v) => picked.every(([index, value]) => v.options[index] === value)) ||
        variants.find((v) => hasValue(v) && v.available) ||
        variants.find(hasValue);

      if (!variant) return;
      load(handle, variant.id, {
        option: input.dataset.spyQvOption,
        value: input.value,
        ...startPick(input, variant.id),
      });
    });
  };

  /* ── panels that ship their own script ───────────────────────────────── */

  // innerHTML never runs a <script>, and the fit guide carries its own (it reads
  // document.currentScript.previousElementSibling, so the copy has to land in the
  // same spot). Swapping each inert tag for a live one keeps that lookup valid.
  const runScripts = () => {
    body.querySelectorAll('script:not([type="application/json"])').forEach((inert) => {
      const live = document.createElement('script');
      for (const attr of inert.attributes) live.setAttribute(attr.name, attr.value);
      live.textContent = inert.textContent;
      inert.replaceWith(live);
    });
  };

  const panelOpen = () =>
    Boolean(document.querySelector('[data-spy-fit-guide-modal][data-open], [data-spy-drawer][data-open]'));

  // Those panels clear the body lock when they close. Put it back if we are still up.
  const keepScrollLocked = () =>
    requestAnimationFrame(() => {
      if ('open' in root.dataset) document.body.style.overflow = 'hidden';
    });

  /* ── fetch ───────────────────────────────────────────────────────────── */

  // The first answer is the whole light page. It names the section, so later loads ask
  // for that section only. '' means the product is off sale.
  const request = async (handle, query) => {
    const url = `/products/${handle}?${query ? `${query}&` : ''}view=${VIEW}`;
    if (sectionId) {
      const response = await fetch(`${url}&section_id=${sectionId}`);
      if (response.ok) return response.text();
      // Stale id (or a hiccup): ask for the whole page again
      sectionId = null;
    }
    const response = await fetch(url);
    if (response.status === 404) {
      // An off-sale product has no page: skip the 404 page's body
      response.body?.cancel().catch(() => {});
      return '';
    }
    if (!response.ok) throw new Error(response.statusText);
    return response.text();
  };

  /* ── open / close ────────────────────────────────────────────────────── */

  // `picked` is set when a size/lens button or a swatch asked for this load: the dialog
  // keeps its content and scroll position, and focus goes back to the pick once the new
  // markup is in.
  const load = (handle, variantId, picked) => {
    const query = variantId ? `variant=${variantId}` : '';
    const key = `${handle}?${query}`;
    const id = ++loadId;

    const pdpUrl = `/products/${handle}${query ? `?${query}` : ''}`;
    // A pick keeps the shown product's link until the new one is in
    if (!picked) pdpLink?.setAttribute('href', pdpUrl);

    const render = async (html) => {
      // A slower, older request must not overwrite a newer pick
      if (id !== loadId) return;
      land();
      await picked?.landed;
      pdpLink?.setAttribute('href', pdpUrl);
      body.innerHTML = html;
      runScripts();
      bindColorPicker();
      bindOptions(handle);
      // Yotpo scans the page once, so have it draw the new star rating
      window.yotpo?.refreshWidgets?.();
      if (picked) {
        if (picked.option) {
          const selector = `input[data-spy-qv-option="${picked.option}"][value="${CSS.escape(picked.value)}"]`;
          body.querySelector(selector)?.focus();
        }
        // A swatch is a new link after the swap, and the size row hides when the new
        // colourway comes in one size: land on the picked swatch then
        if (!body.contains(document.activeElement)) body.querySelector('.spy-swatches [aria-current="true"]')?.focus();
      } else if (layer) {
        // A colourway swap can swap in a taller panel — start it from the top again
        layer.scrollTop = 0;
      }
    };

    if (cache.has(key)) {
      render(cache.get(key));
      return;
    }

    // A size/lens pick keeps the current content up until the new one arrives
    if (!picked) body.innerHTML = message('Loading&hellip;');

    request(handle, query)
      .then((html) => {
        const product = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-spy-qv-product]');
        const section = product?.closest('.shopify-section');
        // Off sale: a 404, or a 200 with an empty product. No product at all: same message.
        if (!section || !product.dataset.productId) {
          if (id !== loadId) return;
          if (picked?.swatch) {
            // Nothing to add then
            picked.pick.variantId = null;
            land();
            keepShown(picked.swatch);
          } else body.innerHTML = message('Could not load this product.');
          return;
        }
        sectionId ||= section.id.replace(/^shopify-section-/, '');
        cache.set(key, section.innerHTML);
        return render(section.innerHTML);
      })
      .catch(async () => {
        if (id !== loadId) return;
        land();
        await picked?.landed;
        body.innerHTML = message(
          `Could not load this product. <a class="text-[color:var(--color-spy-orange-ui)] underline" href="/products/${handle}">View full details</a>`
        );
      });
  };

  // Quick View sits on <body>, so an inert page keeps Tab inside it (a drawer may still be open on top)
  const syncPageInert = () => {
    const on = !!document.querySelector('[data-spy-drawer][data-open], [data-spy-qv-root][data-open], #spy-compare-modal[data-open], [data-spy-fit-guide-modal][data-open]');
    document.querySelectorAll('.page-wrapper, .skip-to-content-link, access-widget-ui, pandectes-cmp').forEach((el) => { el.inert = on; });
  };

  const open = (handle, trigger, variantId) => {
    lastTrigger = trigger || null;
    root.dataset.open = '';
    syncPageInert();
    layer?.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    load(handle, variantId);
    // Into the dialog: the × button. The backdrop shares the close hook but is a div,
    // and a div can't take focus, so focus used to stay on the page.
    root.querySelector('button[data-spy-qv-close]')?.focus();
  };

  // Back to the Quick View button. It is hidden again once its card loses hover,
  // so go through the card link: keyboard focus on it shows the button again.
  const focusTrigger = (trigger) => {
    trigger.focus();
    if (document.activeElement === trigger) return;
    trigger.closest('product-card')?.querySelector('a.product-card__link')?.focus();
    trigger.focus();
  };

  // Set when a cart opened before Quick View closed: focus goes back once that cart shuts
  let backToCard = null;

  const close = ({ afterAdd = false } = {}) => {
    if (!('open' in root.dataset)) return;
    land();
    delete root.dataset.open;
    syncPageInert();
    layer?.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';

    const trigger = lastTrigger;
    lastTrigger = null;
    if (!trigger) return;
    // A cart that is already open holds focus: leave it there for now
    if (afterAdd && document.querySelector('#rebuy-cart.is-visible, theme-drawer#cart-drawer[open]')) {
      backToCard = trigger;
      return;
    }
    focusTrigger(trigger);
  };

  // Like the source (it hides #quickViewModal on product:afterAddToCart), a good add
  // closes Quick View, so it isn't left open under the cart. Window capture runs before
  // the cart drawer's own listener, so we close first and the cart opens on top.
  window.addEventListener(
    'shopify:cart:lines-update',
    (event) => {
      if (event.action !== 'add' || !('open' in root.dataset) || !root.contains(event.target)) return;
      event.promise?.then(
        (result) => {
          if (!result?.detail?.didError) close({ afterAdd: true });
        },
        () => {}
      );
    },
    true
  );

  // Yotpo's own star click scrolls to a review list on this page: there is none on a PLP,
  // and on a PDP it is the page behind the dialog. Open the product's reviews instead.
  window.addEventListener(
    'click',
    (event) => {
      const stars = event.target.closest?.('.yotpo.bottomLine');
      const url = pdpLink?.getAttribute('href');
      if (!stars || !body.contains(stars) || !url || url === '#') return;
      event.preventDefault();
      event.stopPropagation();
      window.location.assign(`${url}#spy-reviews`);
    },
    true
  );

  // Focus on <body>, on a hidden node, in the closing cart or in the shut dialog is lost
  const focusLost = () => {
    const el = document.activeElement;
    if (!el || el === document.body) return true;
    return !el.getClientRects().length || root.contains(el) || !!el.closest('#rebuy-cart, theme-drawer#cart-drawer');
  };

  // That cart tries to hand focus back to the add button, which is hidden now. Check
  // after its slide-out, then send focus to the card.
  const onCartClosed = (event) => {
    if (event.type === 'theme-drawer:close' && event.target.id !== 'cart-drawer') return;
    const trigger = backToCard;
    backToCard = null;
    if (!trigger) return;
    setTimeout(() => {
      if (focusLost()) focusTrigger(trigger);
    }, 500);
  };
  document.addEventListener('rebuy:smartcart.hide', onCartClosed);
  document.addEventListener('theme-drawer:close', onCartClosed);

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-spy-qv]');
    if (trigger) {
      event.preventDefault();
      // A colourway card opens on its own lens
      open(trigger.dataset.spyQv, trigger, trigger.dataset.spyQvVariant || undefined);
      return;
    }
    if (event.target.closest('[data-spy-qv-close]')) close();
    keepScrollLocked();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    // Escape belongs to the topmost panel — the Size Chart closes before we do
    if (!panelOpen()) close();
    keepScrollLocked();
  });
})();
