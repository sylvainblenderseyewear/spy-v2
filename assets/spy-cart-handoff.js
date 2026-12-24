/**
 * Picks which cart answers the bag: Rebuy Smart Cart or the theme drawer.
 *
 * Rebuy boots 6-15s after load, and some shoppers never get it (blockers, an
 * outage). So the theme drawer is the default and Rebuy only takes over once
 * Smart Cart is genuinely callable. Nobody loses a cart.
 *
 * Rebuy's own docs: Smart Cart "cannot automatically remove, hide or otherwise
 * override your theme's native cart drawer. Both can and will exist until you take
 * steps to suppress your native cart drawer." This file is that step.
 */

const HTML = document.documentElement;

// Both trigger shapes: the drawer button, and the plain /cart link when
// settings.cart_type is not 'drawer'.
const TRIGGERS = '[data-testid="cart-drawer-trigger"], a.action__cart';

// Rebuy's real names, logged live. rebuy:cart.ready fires before SmartCart
// exists, so it can't be the signal; rebuy:smartcart.ready is.
const READY_EVENTS = ['rebuy:smartcart.ready', 'rebuy.ready', 'rebuy:smartcart.show'];
const POLL_MS = 500;
// Backup only. Rebuy boots 6-15s after load even on a fast line.
const GIVE_UP_MS = 60000;

// Theme drawer until proven otherwise.
HTML.setAttribute('data-cart-engine', 'theme');

/** Smart Cart is only usable once show() actually exists. */
function smartCartReady() {
  const cart = window.Rebuy?.SmartCart;
  return Boolean(cart && typeof cart.show === 'function');
}

/**
 * Our Rebuy cart styles (assets/spy-rebuy.css) load after first paint, and
 * Rebuy's app embed can boot before them. Never hand over before they are on,
 * so the cart can't open unstyled. No tag on the page = nothing to wait for.
 */
function rebuyStylesReady() {
  const link = document.querySelector('link[data-spy-rebuy-css]');
  if (!link) return true;
  // Loaded but its onload didn't run (blocked inline handler): turn it on here
  if (link.sheet && link.media !== 'all') link.media = 'all';
  return Boolean(link.sheet) && link.media === 'all';
}

/** Hand over to Rebuy, once. Returns true when Rebuy owns the cart. */
function claim() {
  if (!smartCartReady() || !rebuyStylesReady()) return false;
  if (HTML.getAttribute('data-cart-engine') === 'rebuy') return true;

  HTML.setAttribute('data-cart-engine', 'rebuy');

  // Only one engine may auto-open after an add, or the cart opens twice.
  document.querySelector('cart-drawer-component')?.removeAttribute('auto-open');
  customElements.whenDefined('theme-drawer').then(redirectThemeDrawer);

  // A shopper who added before Rebuy started is looking at the theme drawer, which
  // has no free-gift bar. Show the same cart in Smart Cart; the rebuy:smartcart.show
  // listener below closes the drawer.
  if (document.querySelector('theme-drawer#cart-drawer[open]')) window.Rebuy.SmartCart.show();
  return true;
}

/**
 * Rebuy boots 6-15s after load, so until then the theme drawer is the cart. An
 * add still in flight at the handover opens it anyway, so from here on every
 * road into the drawer (that add, Shopify.actions.openCart) opens Smart Cart.
 */
function redirectThemeDrawer() {
  const drawer = document.querySelector('theme-drawer#cart-drawer');
  if (!drawer) return;

  const openDrawer = drawer.open.bind(drawer);
  drawer.open = (...args) => (smartCartReady() ? window.Rebuy.SmartCart.show() : openDrawer(...args));
}

// A drawer opened before the handover must not sit under Smart Cart. Closing it
// hands focus back to its trigger, so take focus back to where Rebuy puts it.
document.addEventListener('rebuy:smartcart.show', () => {
  const drawer = document.querySelector('theme-drawer#cart-drawer[open]');
  drawer?.close().then(() => {
    if (!document.querySelector('#rebuy-cart.is-visible')) return;
    document.querySelector('#rebuy-cart .rebuy-cart__flyout-close')?.focus();
  });
});

if (!claim()) {
  // Rebuy loads late. Watch instead of checking once.
  for (const name of READY_EVENTS) {
    document.addEventListener(name, claim);
  }

  const poll = setInterval(() => {
    if (claim()) clearInterval(poll);
  }, POLL_MS);

  // Rebuy may never come. Stop looking and stay on the theme drawer.
  setTimeout(() => clearInterval(poll), GIVE_UP_MS);
}

/**
 * Keep the bag badge hidden on an empty cart.
 *
 * Rebuy writes the live count into `.cart-bubble__text-count` (its Theme
 * Selector setting), but it does not know about the theme's own hidden classes,
 * so an emptied cart leaves a "0" badge sitting on the icon.
 */
function syncCartBubble() {
  const count = document.querySelector('.cart-bubble__text-count');
  if (!count) return;

  const empty = !count.textContent.trim() || count.textContent.trim() === '0';
  count.classList.toggle('hidden', empty);
  count.closest('.cart-bubble')?.classList.toggle('visually-hidden', empty);
}

syncCartBubble();

const bubble = document.querySelector('.cart-bubble__text-count');
if (bubble) {
  // Rebuy rewrites the number in place, so watch the text, not the element.
  new MutationObserver(syncCartBubble).observe(bubble, {
    characterData: true,
    childList: true,
    subtree: true,
  });
}

// The count also changes on Rebuy's own cart events
for (const name of ['rebuy:cart.change', 'rebuy:smartcart.hide', 'rebuy:cart.ready']) {
  document.addEventListener(name, syncCartBubble);
}

/**
 * One engine answers the bag. Horizon's `on:click="#cart-drawer/toggle"` also
 * listens on document in the capture phase, and it registers first, so
 * stopPropagation() on document can't stop it — both carts opened. Window
 * capture runs before anything on document.
 *
 * The guard is deliberately strict: we only swallow the click when Rebuy can
 * really open. Blenders' build calls preventDefault() before checking, so when
 * Rebuy is blocked their bag does nothing at all.
 */
window.addEventListener(
  'click',
  (event) => {
    if (HTML.getAttribute('data-cart-engine') !== 'rebuy') return;
    if (!event.target.closest?.(TRIGGERS)) return;
    if (!smartCartReady()) return; // half-loaded Rebuy must not eat the click

    event.preventDefault();
    event.stopPropagation();
    window.Rebuy.SmartCart.show();
  },
  true
);

/**
 * The source never locks scroll. From 990px Horizon scrolls .page-wrapper, not
 * the window, and Rebuy's fixed backdrop sits outside it, so a wheel over the
 * backdrop went nowhere. Pass it on to the page.
 */
window.addEventListener(
  'wheel',
  (event) => {
    if (!event.target.closest?.('#rebuy-cart .rebuy-cart__background')) return;

    const page = document.querySelector('.page-wrapper');
    if (!page || page.scrollHeight <= page.clientHeight) return; // below 990px the window scrolls itself

    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? page.clientHeight : 1;
    page.scrollBy({ top: event.deltaY * unit, behavior: 'instant' });
  },
  { passive: true }
);

/**
 * The new cart (`.spy-mc`) prints prices like the rest of the site: $170, not
 * $170.00, but real cents stay ($32.50). Rebuy formats money once in the cart
 * and once in each widget inside it, so wrap all of them. The old cart keeps
 * Rebuy's cents; the search box is outside the cart and keeps them too.
 */
const noCents = (html) => String(html).replace(/(\d)[.,]00(?!\d)/g, '$1');

function dropCents(vm) {
  const format = vm?.formatMoney;
  if (typeof format !== 'function' || format.spyNoCents) return;

  const wrapped = (...args) => noCents(format.apply(vm, args));
  wrapped.spyNoCents = true;
  vm.formatMoney = wrapped;
  vm.$forceUpdate();
}

/**
 * Rebuy reloads the empty-cart tabs after each cart change. If the open tab
 * comes back empty (its product is in the cart, or a request failed), Rebuy
 * jumps to the next tab and never jumps back, so removing a MEN item left the
 * empty cart on GOGGLES. Go back to the shopper's tab once it has products:
 * the last one they picked, else the first.
 */
function keepChosenTab(widget) {
  const setTab = widget?.setTabbedWidgetActiveTab;
  if (typeof setTab !== 'function') return;

  if (!setTab.spyChosen) {
    // Rebuy's own jumps pass remember: false; any other call is the shopper
    const wrapped = (index, options = {}) => {
      if (options.remember !== false) widget.spyChosenTab = index;
      return setTab.call(widget, index, options);
    };
    wrapped.spyChosen = true;
    widget.setTabbedWidgetActiveTab = wrapped;
  }

  const chosen = widget.getTabbedWidgetRememberedTabIndex?.() ?? widget.spyChosenTab ?? 0;
  if (widget.data?.active_tab_index === chosen) return;
  if (!widget.getTabbedWidgetTabs?.()[chosen]?.products?.length) return;

  widget.setTabbedWidgetActiveTab(chosen, { remember: false });
}

function patchCart() {
  const cart = document.querySelector('#rebuy-cart');
  if (!cart?.querySelector('.spy-mc')) return;

  dropCents(cart.__vue__);
  // Look inside the cart: the theme's template script carries the same id
  for (const widget of window.Rebuy?.widgets || []) {
    if (!cart.querySelector(`[id="rebuy-widget-${widget.id}"]`)) continue;

    dropCents(widget.View?.vue);
    keepChosenTab(widget);
  }
}

/**
 * Removing the last line deletes the − button that had focus, so focus fell to
 * <body> while the cart stayed open. Keep it in the cart, on its × button.
 */
function keepFocusInCart(cart) {
  if (!cart.classList.contains('is-visible')) return;
  const active = document.activeElement;
  if (active && active !== document.body && active !== document.documentElement) return;
  cart.querySelector('.rebuy-cart__flyout-close')?.focus();
}

function watchCart() {
  const cart = document.querySelector('#rebuy-cart');
  if (!cart || cart.spyCentsWatch) return;
  cart.spyCentsWatch = true;
  patchCart();

  // Widgets mount later (cart fills, empties), so check again after each render
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      patchCart();
      keepFocusInCart(cart);
    });
  }).observe(cart, { childList: true, subtree: true });
}

if (document.querySelector('#rebuy-cart')?.__vue__) watchCart();
document.addEventListener('rebuy:smartcart.ready', watchCart);
document.addEventListener('rebuy:smartcart.show', watchCart);
