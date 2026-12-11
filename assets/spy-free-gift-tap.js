/*
  Free gift on the cart's progress bar: the shopper taps + ADD (Figma "Free Hat Milestone":
  Progress = below the threshold, Unlocked = threshold met, gift not in the cart yet,
  Added = gift line in the cart).

  Rebuy's Tiered Progress Bar adds a one-variant gift by itself when its tier is reached,
  unless the shopper took that gift out before. It keeps those gifts in the cookie
  `_rdeclinedgifts` ("tierId:productId,...") and reads it when the tier is reached.
  So while a product tier's gift is NOT in the cart, this keeps it on that list: the bar then
  stays on Unlocked + ADD, and + ADD adds the gift (Rebuy takes it off the list itself).
  A gift that IS in the cart is never on the list: Rebuy would take a "declined" gift out.

  The check runs right before Rebuy decides (it wraps SmartCart.updateFreeProducts), on
  Rebuy's cart events, and once before Rebuy starts (tiers from the last page, or the theme
  setting rebuy_free_gift_tier on a first visit). It never adds or removes cart lines.
  It also marks + ADD busy from the tap until Rebuy's answer.
  If Rebuy changes these internals, nothing breaks: Rebuy just adds the gift by itself again.
  Does nothing while the cart has no product tier. Spec: audit/page-spec-mini-cart-free-hat.md §9.9
*/
(() => {
  const COOKIE = '_rdeclinedgifts';
  const SEEN = 'spy-gift-tiers'; // product tiers seen on the last page, for the check before Rebuy starts
  const DAYS = 30; // longer than a Shopify cart lives, so a stored cart never gets the gift by itself

  // A first-time visitor has no tiers seen yet. The theme setting rebuy_free_gift_tier comes on
  // the script tag as "tierId:productId,...", the same shape as Rebuy's cookie (read it now:
  // currentScript is only set while this file first runs)
  const fromSetting = String(document.currentScript?.dataset.freeGiftTiers || '')
    .split(',')
    .map((pair) => pair.trim().split(':'))
    .filter(([tier, product]) => tier && product)
    .map(([tier, product]) => ({ tier, product }));

  const readMarks = () => {
    const match = document.cookie.match(/(?:^|;\s*)_rdeclinedgifts=([^;]*)/);
    const value = match ? decodeURIComponent(match[1]) : '';
    return value ? value.split(',') : [];
  };

  // Written the way Rebuy writes it: plain text, URL-encoded, path /
  const writeMarks = (marks) => {
    const expires = new Date(Date.now() + DAYS * 864e5).toUTCString();
    document.cookie = `${COOKIE}=${encodeURIComponent(marks.join(','))};path=/;expires=${expires}`;
  };

  const tierIdsInCart = (items) =>
    new Set((items || []).map((item) => item.properties?._tier).filter(Boolean).map(String));

  /** tiers: [{tier, product}] · inCart: tier ids that have a gift line in the cart */
  const sync = (tiers, inCart) => {
    const marks = readMarks();
    let next = [...marks];
    for (const { tier, product } of tiers) {
      const key = `${tier}:${product}`;
      if (inCart.has(tier)) next = next.filter((mark) => mark !== key);
      else if (!next.includes(key)) next.push(key);
    }
    if (next.join(',') !== marks.join(',')) writeMarks(next);
  };

  /** The bar's product tiers, or null while Rebuy has no bar (an empty cart, or not started) */
  const productTiers = (bar) => {
    if (!Array.isArray(bar?.tiers)) return null;
    return bar.tiers
      .filter((t) => t.type === 'product' && t.products?.[0]?.id)
      .map((t) => ({ tier: String(t.id), product: String(t.products[0].id) }));
  };

  // Keep the list right for the cart as Rebuy has it now, and remember the tiers for the next page
  const update = (bar) => {
    const tiers = productTiers(bar);
    if (!tiers) return;
    try {
      localStorage.setItem(SEEN, JSON.stringify(tiers));
    } catch {}
    if (tiers.length) sync(tiers, tierIdsInCart(window.Rebuy?.Cart?.items?.()));
  };

  // Rebuy decides about gifts in SmartCart.updateFreeProducts(): after each cart change, and
  // right after it sets up the bar. Run the check first, then Rebuy's own code, unchanged.
  const wrap = () => {
    const smartCart = window.Rebuy?.SmartCart;
    const original = smartCart?.updateFreeProducts;
    if (typeof original !== 'function') return false;
    if (original.spyGiftTap) return true;
    const checkedFirst = function (...args) {
      try {
        update((this || smartCart).progressBar);
      } catch {}
      return original.apply(this, args);
    };
    checkedFirst.spyGiftTap = true;
    smartCart.updateFreeProducts = checkedFirst;
    return true;
  };
  // Rebuy's app embed starts late (often 20 s, sometimes over a minute)
  const waitForRebuy = (tries = 0) => {
    if (!wrap() && tries < 1800) setTimeout(() => waitForRebuy(tries + 1), 100);
  };
  waitForRebuy();

  for (const name of ['rebuy:smartcart.ready', 'rebuy:cart.ready', 'rebuy:cart.change']) {
    document.addEventListener(name, () => {
      wrap();
      update(window.Rebuy?.SmartCart?.progressBar);
    });
  }

  // + ADD answers the tap at once: dimmed and inert (src/rebuy.css) until Rebuy's cart
  // answer, about a second. On success the button leaves with the Unlocked row; if no
  // answer comes, it wakes up again so the shopper can retry.
  const BUSY_MS = 10000;
  document.addEventListener('click', (event) => {
    const button = event.target.closest?.('#rebuy-cart .spy-mc-hat__add');
    if (!button || button.disabled) return;
    button.setAttribute('aria-busy', 'true');
    setTimeout(() => button.removeAttribute('aria-busy'), BUSY_MS);
  });

  // Before Rebuy starts: check the cart once with the tiers seen on the last page (or the theme
  // setting on a first visit), so a cart already over the threshold isn't given the gift by itself
  let seen = [];
  try {
    seen = JSON.parse(localStorage.getItem(SEEN) || '[]');
  } catch {}
  if (!Array.isArray(seen) || !seen.length) seen = fromSetting;
  if (!seen.length) return;
  fetch(`${window.Shopify?.routes?.root || '/'}cart.js`, { credentials: 'same-origin' })
    .then((res) => (res.ok ? res.json() : null))
    .then((cart) => {
      // Rebuy got there first: its own checks already ran
      if (cart && !productTiers(window.Rebuy?.SmartCart?.progressBar)) sync(seen, tierIdsInCart(cart.items));
    })
    .catch(() => {});
})();
