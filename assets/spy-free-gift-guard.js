/*
  The free hat outside Rebuy's cart: the /cart page, and the theme drawer until Rebuy starts.
  Rebuy's progress bar takes its gift out when the cart drops under the tier, but only inside
  its own cart. Here nothing did, so the hat stayed as a $35 line and could go to checkout.
  So a progress-bar gift that costs money (its discount stopped) leaves the cart, and the cart
  lists and the bag count refresh through the theme's usual cart event.
  Where Rebuy owns the cart (data-cart-engine="rebuy") it does this itself. /cart is the
  exception: Rebuy's cart doesn't run there.
  Also, on a page where the old gift widget doesn't run (a Rebuy cart preview, layout/theme.liquid),
  a hat that widget added earlier is a leftover with no − 1 + box: it leaves too, before Rebuy starts.
  Spec: audit/page-spec-mini-cart-free-hat.md §9.15
*/
import { CartLinesUpdateEvent, StandardEvents } from '@shopify/events';
import { fetchConfig } from '@theme/utilities';

const SOURCE = 'spy-free-gift-guard';
const onCartPage = /\/cart\/?$/.test(window.location.pathname);

/** A progress-bar gift line whose discount has stopped */
const isPaidGift = (item) => {
  const props = item.properties || {};
  const fromBar = Boolean(props._tier) || /tiered progress bar/i.test(String(props._attribution || ''));
  return fromBar && Number(item.final_line_price) > 0;
};

/** A hat from the old gift widget ("Rebuy Gift with Purchase") */
const isWidgetGift = (item) => /gift with purchase/i.test(String(item.properties?._attribution || ''));

// The inline script after the widget's div removes it in a cart preview
const widgetOff = !document.querySelector('[data-spy-old-gift-widget]');

// On the other pages Rebuy's cart does this as soon as it owns the cart
const rebuyHandlesIt = () => !onCartPage && document.documentElement.getAttribute('data-cart-engine') === 'rebuy';

let busy = false;

async function removeStrayGifts() {
  const checkPaid = !rebuyHandlesIt();
  if (busy || (!checkPaid && !widgetOff)) return;
  busy = true;
  try {
    const res = await fetch(`${Theme.routes.cart_url}.js`, { credentials: 'same-origin' });
    if (!res.ok) return;
    const cart = await res.json();
    const gifts = (cart.items || []).filter(
      (item) => (checkPaid && isPaidGift(item)) || (widgetOff && isWidgetGift(item))
    );
    if (!gifts.length) return;

    // Ask for the cart sections too, so the lists change in place like after any other edit
    const sections = [...document.querySelectorAll('cart-items-component[data-section-id]')].map(
      (el) => el.dataset.sectionId
    );
    const body = JSON.stringify({
      updates: Object.fromEntries(gifts.map((item) => [item.key, 0])),
      ...(sections.length && { sections: sections.join(',') }),
    });
    const update = await fetch(`${Theme.routes.cart_update_url}.js`, fetchConfig('json', { body }));
    if (!update.ok) return;
    const data = await update.json();
    if (data.errors) return;

    // The theme's own cart event: cart lists, totals and the bag count all follow it
    const done = CartLinesUpdateEvent.createPromise();
    document.dispatchEvent(
      new CartLinesUpdateEvent({
        action: 'remove',
        context: 'cart',
        lines: gifts.map((item) => ({ id: item.key, quantity: 0 })),
        promise: done.promise,
      })
    );
    done.resolve({
      cart: CartLinesUpdateEvent.createCartFromAjaxResponse(data),
      detail: {
        sections: data.sections,
        items: data.items,
        itemCount: data.item_count,
        source: SOURCE,
        didError: false,
      },
    });
  } catch {
    // Network trouble: the gift stays, as before, and Rebuy's cart checks it again later
  } finally {
    busy = false;
  }
}

// After every cart change the theme makes (cart page, drawer, product form)
document.addEventListener(StandardEvents.cartLinesUpdate, (event) => {
  event.promise
    ?.then((result) => {
      if (result?.detail?.source !== SOURCE) removeStrayGifts();
    })
    .catch(() => {});
});

// A cart that comes to /cart with such a line (changed on another page, or a stored cart),
// or a widget hat left from before, while the widget is off
if (onCartPage || widgetOff) removeStrayGifts();
