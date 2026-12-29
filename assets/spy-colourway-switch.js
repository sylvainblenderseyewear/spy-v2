// PDP colour swatches link to a colourway: another lens of this frame or a lens of a
// sibling frame (one product per frame, lenses as variants), as `?variant=` URLs. Load
// the pick in place instead of a whole new page, the way Blenders and the old site do:
// one Section Rendering request, Horizon's own morph per section, and the address bar
// moved with replaceState so Back still leaves the product.
import { morphSection } from '@theme/section-renderer';
import { finishGlide } from '@theme/spy-slider';

// Resolves after the next frame is on screen
const afterPaint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

const LINK = '[data-spy-colourway]';
const FRESH_MS = 60_000;
const MAX_CACHED = 24;
/** @type {Map<string, {at: number, sections: Promise<Record<string, string>>}>} */
const cache = new Map();
let latest = 0;

// Every product section on the page; the quick view shell is the same for any product.
// Its dialog moves to <body>, so spy-quick-view.js marks the section it leaves behind.
const sectionIds = () =>
  [...document.querySelectorAll('main .shopify-section')]
    .filter((section) => !section.matches('[data-spy-qv-shell]') && !section.querySelector('[data-spy-qv-root]'))
    .map((section) => section.id.replace(/^shopify-section-/, ''));

/**
 * Shopify answers at most 5 sections per request
 * @param {string} target - Path plus the `?variant=` query
 */
function fetchSections(target) {
  const ids = sectionIds();
  const batches = [];
  for (let i = 0; i < ids.length; i += 5) batches.push(ids.slice(i, i + 5));
  return Promise.all(
    batches.map((batch) => {
      const url = new URL(target, window.location.origin);
      url.searchParams.set('sections', batch.join(','));
      return fetch(url.pathname + url.search).then((response) => {
        if (!response.ok) throw new Error(`sections ${response.status}`);
        return response.json();
      });
    })
  ).then((parts) => Object.assign({}, ...parts));
}

/** @param {string} target */
function load(target) {
  const now = Date.now();
  const hit = cache.get(target);
  if (hit && now - hit.at < FRESH_MS) return hit.sections;
  // Drop stale answers, then the oldest once the list gets long
  for (const [key, entry] of cache) if (now - entry.at >= FRESH_MS) cache.delete(key);
  while (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value);
  const sections = fetchSections(target);
  sections.catch(() => cache.delete(target));
  cache.set(target, { at: Date.now(), sections });
  return sections;
}

/**
 * Shopify answers 200 for a colour that went off sale (a drafted product), but with an
 * empty product in it: no product data and no cart form
 * @param {Record<string, string>} sections
 */
function isOffSale(sections) {
  const main = Object.values(sections).find((html) => html?.includes('<product-component'));
  if (!main) return false;
  const served = new DOMParser().parseFromString(main, 'text/html');
  let product = null;
  try {
    product = JSON.parse(served.querySelector('product-component')?.getAttribute('view-event-payload') ?? '').product;
  } catch {
    // Error text instead of product data
  }
  return !product && !served.querySelector('form[action*="/cart/add"] [name="id"][value]:not([value=""])');
}

/** @param {HTMLAnchorElement} link */
const targetOf = (link) => {
  const url = new URL(link.href, window.location.href);
  return url.pathname + url.search;
};

/** @param {string} target */
const variantOf = (target) => new URL(target, window.location.href).searchParams.get('variant');

// The PDP's own colour row (the quick view keeps its own)
const rowLinks = () => /** @type {HTMLAnchorElement[]} */ ([...document.querySelectorAll(`main .spy-swatches ${LINK}`)]);

// The colourway the page really shows. The swatch outline moves on click, before the swap
// lands, so it can't tell which title is in the tab after two quick picks. A $0 row has
// no swatch of its own, so any swatch of this page's frame gives the title then.
const pageSwatch = () =>
  document.querySelector(`main .spy-swatches ${LINK}[aria-current="true"]`) ||
  rowLinks().find(
    (link) => new URL(link.getAttribute('href') || '', window.location.href).pathname === window.location.pathname
  );
let shownTitle = pageSwatch()?.getAttribute('data-product-title') || '';

// Outline the pick straight away; the morph brings the same state from the server
/** @param {HTMLAnchorElement} link */
function showPick(link) {
  const picker = link.closest('.spy-swatches');
  picker?.querySelector('[aria-current="true"]')?.removeAttribute('aria-current');
  link.setAttribute('aria-current', 'true');
  picker?.setAttribute('aria-busy', 'true');
}

// The colour on screen when the picks started: a second quick tap must not lose it
let shownTarget = '';

/**
 * The picked colour went off sale: keep this product, move the outline back and show
 * the swatch as sold out
 * @param {HTMLAnchorElement} link
 */
function keepShown(link) {
  const row = /** @type {HTMLElement | null} */ (link.closest('.spy-swatches'));
  link.removeAttribute('aria-current');
  if (!row?.querySelector('[aria-current="true"]')) {
    rowLinks().find((other) => targetOf(other) === shownTarget)?.setAttribute('aria-current', 'true');
  }
  link.classList.add(...(row?.dataset.spyOosClass || 'opacity-50').split(/\s+/).filter(Boolean));
  link.setAttribute('aria-disabled', 'true');
  const soldOut = row?.dataset.spyOosLabel;
  const name = link.getAttribute('aria-label') || '';
  if (soldOut && !name.includes(`(${soldOut})`)) link.setAttribute('aria-label', `${name} (${soldOut})`);
  announce(link.getAttribute('aria-label') || '');
}

// Horizon's own size pick fetches its page too. If that answer came in after a swatch
// switch it would put the old colourway back, so a switch lets it land first.
/** @type {Promise<void> | null} */
let horizonPick = null;
document.addEventListener('shopify:product:select', (event) => {
  const from = event.target instanceof Element ? event.target : null;
  if (!from?.closest('main') || from.closest('product-card, [data-spy-qv-root]')) return;
  // @ts-ignore ProductSelectEvent carries Horizon's fetch as a promise
  const landed = Promise.resolve(event.promise).then(() => {}, () => {});
  horizonPick = landed;
  landed.then(() => {
    if (horizonPick === landed) horizonPick = null;
  });
});

// Horizon's morph can't uncheck a radio the shopper clicked, so after a switch the lens
// row could end up with no pick at all. Copy the server's picks onto the live radios.
function syncRadios(id, html) {
  const section = document.getElementById(`shopify-section-${id}`);
  const served = new DOMParser().parseFromString(html, 'text/html');
  served.querySelectorAll('input[type="radio"][name]').forEach((input) => {
    const radio = /** @type {HTMLInputElement} */ (input);
    const live = section?.querySelector(`input[type="radio"][name="${CSS.escape(radio.name)}"][value="${CSS.escape(radio.value)}"]`);
    if (!(live instanceof HTMLInputElement)) return;
    const on = radio.hasAttribute('checked');
    live.checked = on;
    live.toggleAttribute('checked', on);
    live.dataset.currentChecked = String(on);
    live.dataset.previousChecked = 'false';
  });
}

// The morph keeps the old photo slideshow, so it would stay on the photo picked before
// while the new thumbnails mark the first one
const GALLERY = 'main media-gallery slideshow-component';

/** @typedef {HTMLElement & { refs?: { slides?: HTMLElement[], scroller?: HTMLElement }, current?: number, initialSlideIndex?: number, select?: Function, updatedCallback?: () => void }} PhotoSlideshow */

// How the photos stood before the swap
function galleryBefore() {
  const slideshow = /** @type {PhotoSlideshow | null} */ (document.querySelector(GALLERY));
  return {
    slideshow,
    // With one photo Horizon builds no scroller, so new thumbnails would stay dead
    single: (slideshow?.refs?.slides?.length ?? 0) <= 1,
    // A far thumbnail jump parks the photo in a bare slide until it lands
    parked: !!slideshow?.querySelector('slideshow-slides > slideshow-slide:not([ref])'),
    onScreen: !!slideshow?.hasAttribute('in-viewport'),
  };
}

/**
 * Open the new colour on its first photo, like a fresh page
 * @param {ReturnType<typeof galleryBefore>} before
 * @param {Record<string, string>} sections
 */
function resetGallery(before, sections) {
  const slideshow = /** @type {PhotoSlideshow | null} */ (document.querySelector(GALLERY));
  // A slideshow the morph built new starts on photo 1 by itself
  if (!slideshow || slideshow !== before.slideshow) return;

  // The morph drops this mark, and the photos can't be swiped without it (slideshow.js)
  if (before.onScreen) slideshow.setAttribute('in-viewport', '');
  // This colour can have more or fewer photos than the last one
  slideshow.updatedCallback?.();

  const start = slideshow.initialSlideIndex ?? 0;
  const count = slideshow.refs?.slides?.length ?? 0;
  if (!before.parked && !(before.single && count > 1)) {
    // Land a photo that is still sliding, then jump to the first one. With no animation
    // select runs straight through, so `current` tells us if it worked
    const { scroller } = slideshow.refs ?? {};
    if (scroller) finishGlide(scroller);
    slideshow.select?.(start, undefined, { animate: false });
    if (slideshow.current === start) return;
  }

  // Otherwise swap in the served gallery, as Horizon's own size pick does (media-gallery.js)
  const gallery = slideshow.closest('media-gallery');
  const id = gallery?.closest('.shopify-section')?.id.replace(/^shopify-section-/, '') ?? '';
  const fresh = sections[id] && new DOMParser().parseFromString(sections[id], 'text/html').querySelector('media-gallery');
  if (gallery && fresh) gallery.replaceWith(fresh);
}

let liveRegion;
function announce(text) {
  if (!liveRegion) {
    liveRegion = document.createElement('div');
    liveRegion.className = 'sr-only';
    liveRegion.setAttribute('aria-live', 'polite');
    document.body.appendChild(liveRegion);
  }
  liveRegion.textContent = text;
}

// A swatch swaps the whole product in place, so nothing reconnects and Horizon's
// view-event element never re-fires. Ask it to publish the new product itself.
function announceProductView() {
  const component = /** @type {HTMLElement & { dispatchViewEvent?: () => void } | null} */ (
    document.querySelector('main product-component[view-event-payload]')
  );
  component?.dispatchViewEvent?.();
}

/** @param {HTMLAnchorElement} link */
async function switchTo(link) {
  const url = new URL(link.href, window.location.href);
  let target = targetOf(link);
  const ticket = ++latest;
  const index = rowLinks().indexOf(link);
  const toTitle = link.getAttribute('data-product-title') || '';
  const label = (link.getAttribute('aria-label') || toTitle).trim();
  const row = link.closest('.spy-swatches');
  const hadFocus = !!row?.contains(document.activeElement);
  if (!row?.hasAttribute('aria-busy')) {
    const current = /** @type {HTMLAnchorElement | null} */ (row?.querySelector(`${LINK}[aria-current="true"]`));
    shownTarget = current ? targetOf(current) : '';
  }

  showPick(link);

  // Add to cart waits for this colour, else it would add the old one (product-form.js).
  // The pick has no variant when there is nothing to add
  const pick = { variantId: variantOf(target) };
  let land = () => {};
  const landed = /** @type {Promise<void>} */ (new Promise((resolve) => (land = resolve)));
  link.dispatchEvent(new CustomEvent('spy:product:switching', { bubbles: true, detail: { pick, landed } }));

  try {
    // Paint the new outline first. A prefetched answer would otherwise run the whole swap
    // inside the tap and hold the next frame (slow INP)
    await afterPaint();
    if (ticket !== latest) return;
    let sections = await load(target);
    if (ticket !== latest) return;
    if (isOffSale(sections)) {
      pick.variantId = null;
      const now = rowLinks()[index];
      keepShown(now && new URL(now.href).pathname === url.pathname ? now : link);
      return;
    }
    // Any size tapped while we wait has to land too, but the colour never waits longer than
    // 4 seconds in total. After the swap the picker drops an answer that is still on its way
    const giveUp = Date.now() + 4000;
    for (;;) {
      const left = giveUp - Date.now();
      if (horizonPick && left > 0) {
        await Promise.race([horizonPick, new Promise((resolve) => setTimeout(resolve, left))]);
        // Its listeners update price, gallery and form on the same promise; let them finish
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (ticket !== latest) return;
        continue;
      }
      // A size pick that lands after the tap redraws the row, with links for the new size.
      // Take the pick's new link, or the colour would open on the size picked before
      const fresh = rowLinks()[index];
      if (!fresh || new URL(fresh.href).pathname !== url.pathname || targetOf(fresh) === target) break;
      target = targetOf(fresh);
      pick.variantId = variantOf(target);
      showPick(fresh);
      sections = await load(target);
      if (ticket !== latest) return;
    }
    const ids = Object.keys(sections);
    // A sibling on another template has other section ids: load it the normal way
    if (!ids.length || ids.some((id) => !sections[id])) throw new Error('section missing');

    // The held adds go out before the morph, as it can put a new cart form in the page
    land();
    await landed;

    const before = galleryBefore();
    for (const id of ids) {
      await morphSection(id, sections[id]);
      syncRadios(id, sections[id]);
    }
    resetGallery(before, sections);

    history.replaceState(history.state, '', target + url.hash);
    if (shownTitle && toTitle) document.title = document.title.replace(shownTitle, toTitle);
    shownTitle = toTitle;

    document.dispatchEvent(new CustomEvent('spy:product:switched', { detail: { url: target, title: toTitle } }));
    announceProductView();
    // Reviews can wait a frame; the new product paints first
    afterPaint().then(() => {
      // @ts-ignore Yotpo's classic widget re-reads the product ids it was given
      if (ticket === latest) window.yotpo?.refreshWidgets?.();
    });

    if (label) announce(label);
    if (hadFocus) /** @type {HTMLElement | null} */ (document.querySelector(`main .spy-swatches ${LINK}[aria-current="true"]`))?.focus();
  } catch (error) {
    if (ticket === latest) window.location.assign(target + url.hash);
  } finally {
    land();
    if (ticket === latest) document.querySelectorAll('main .spy-swatches[aria-busy]').forEach((el) => el.removeAttribute('aria-busy'));
  }
}

const isPlainClick = (/** @type {MouseEvent} */ event) =>
  !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

const linkFrom = (/** @type {Event} */ event) => {
  const target = /** @type {Element | null} */ (event.target instanceof Element ? event.target : null);
  const link = /** @type {HTMLAnchorElement | null} */ (target?.closest(LINK));
  if (!link || link.closest('[data-spy-qv-root]') || !link.closest('main')) return null;
  // @ts-ignore The theme editor reloads sections itself
  if (window.Shopify?.designMode) return null;
  return link;
};

document.addEventListener('click', (event) => {
  const link = linkFrom(event);
  if (!link || !isPlainClick(event)) return;
  event.preventDefault();
  if (link.getAttribute('aria-current') === 'true' || link.getAttribute('aria-disabled') === 'true') return;
  switchTo(link);
});

// Start loading on hover, focus or touch, so most picks are already in hand
const warm = (/** @type {Event} */ event) => {
  const link = linkFrom(event);
  if (!link || link.getAttribute('aria-current') === 'true' || link.getAttribute('aria-disabled') === 'true') return;
  load(targetOf(link)).catch(() => {});
};
// A row can hold 15+ colourways: wait for the pointer or the keyboard focus to rest, so
// a sweep across it (or tabbing past it) doesn't fetch every one
let hoverTimer = 0;
document.addEventListener('pointerover', (event) => {
  clearTimeout(hoverTimer);
  if (linkFrom(event)) hoverTimer = window.setTimeout(() => warm(event), 80);
});
document.addEventListener('pointerout', () => clearTimeout(hoverTimer));
let focusTimer = 0;
document.addEventListener('focusin', (event) => {
  clearTimeout(focusTimer);
  if (linkFrom(event)) focusTimer = window.setTimeout(() => warm(event), 250);
});
document.addEventListener('focusout', () => clearTimeout(focusTimer));
document.addEventListener('touchstart', warm, { passive: true });
