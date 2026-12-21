import { sectionRenderer } from '@theme/section-renderer';
import { Component } from '@theme/component';
import { morph, MORPH_OPTIONS } from '@theme/morph';
import { debounce, startViewTransition } from '@theme/utilities';
import { scrollTo as scrollPageTo } from '@theme/scroll-container';
import { convertMoneyToMinorUnits, formatMoney } from '@theme/money-formatting';
import { CollectionUpdateEvent, PageViewEvent, SearchUpdateEvent, StandardEvents } from '@shopify/events';

/**
 * Search query parameter.
 * @type {string}
 */
const SEARCH_QUERY = 'q';

/**
 * Id of the desktop vertical filter sidebar, toggled by the FILTER button.
 * @type {string}
 */
const VERTICAL_PANEL_ID = 'vertical-filters-panel';

/**
 * The phone bar and drawer run up to 768px, like the source (its 768.98px break).
 * @type {MediaQueryList}
 */
const sidebarQuery = matchMedia('(min-width: 769px)');

/**
 * What an address shows: the collection plus its filters and sort. The page number
 * is left out: paging adds its own history steps, and those must not redraw the grid.
 * @param {string} href
 * @returns {string}
 */
function stateOf(href) {
  const url = new URL(href, window.location.href);
  url.searchParams.delete('page');
  url.searchParams.sort();
  return `${url.pathname}?${url.searchParams}`;
}

/** What the page shows now. */
let shownState = stateOf(window.location.href);

/**
 * The Category switch in progress, if any. Filter redraws wait for it, so a filter
 * picked meanwhile lands on the new collection.
 * @type {Promise<unknown>}
 */
let pageSwap = Promise.resolve();

/** @type {AbortController | undefined} */
let pageRequest;

/** Script files this page has run, for the Category switch check */
const ranScripts = new Set();

/**
 * Handles the main facets form functionality
 *
 * @typedef {Object} FacetsFormRefs
 * @property {HTMLFormElement} facetsForm - The main facets form element
 * @property {HTMLElement | undefined} facetStatus - The facet status element
 *
 * @extends {Component<FacetsFormRefs>}
 */
class FacetsFormComponent extends Component {
  requiredRefs = ['facetsForm'];

  connectedCallback() {
    super.connectedCallback();
    // In vertical filter mode the in-page filters take over at ≥769px, so a
    // drawer left open across a mobile→desktop resize would render duplicate
    // filter UI. `data-filter-style` is only set on the drawer variant (see
    // blocks/filters.liquid), so matching "vertical" here uniquely targets it.
    if (this.dataset.filterStyle === 'vertical') {
      sidebarQuery.addEventListener('change', this.#onBreakpointChange);
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    sidebarQuery.removeEventListener('change', this.#onBreakpointChange);
  }

  #onBreakpointChange = (/** @type {MediaQueryListEvent} */ event) => {
    if (!event.matches) return;
    const drawer = document.getElementById('filters-drawer');
    if (drawer && 'close' in drawer && typeof drawer.close === 'function') {
      drawer.close();
    }
  };

  /**
   * Creates URL parameters from form data
   * @param {FormData} [formData] - Optional form data to use instead of the main form
   * @returns {URLSearchParams} The processed URL parameters
   */
  createURLParameters(formData = new FormData(this.refs.facetsForm)) {
    let newParameters = new URLSearchParams(/** @type any */ (formData));

    if (newParameters.get('filter.v.price.gte') === '') newParameters.delete('filter.v.price.gte');
    if (newParameters.get('filter.v.price.lte') === '') newParameters.delete('filter.v.price.lte');

    newParameters.delete('page');

    const searchQuery = this.#getSearchQuery();
    if (searchQuery) newParameters.set(SEARCH_QUERY, searchQuery);

    // SPY: search stays product-only (filters need it) and keeps prefix matching
    const current = new URL(window.location.href).searchParams;
    for (const key of ['type', 'options[prefix]']) {
      const value = current.get(key);
      if (value && !newParameters.has(key)) newParameters.set(key, value);
    }

    return newParameters;
  }

  /**
   * Gets the search query parameter from the current URL
   * @returns {string} The search query
   */
  #getSearchQuery() {
    const url = new URL(window.location.href);
    return url.searchParams.get(SEARCH_QUERY) ?? '';
  }

  get sectionId() {
    const id = this.getAttribute('section-id');
    if (!id) throw new Error('Section ID is required');
    return id;
  }

  /**
   * Updates the URL hash with current filter parameters
   */
  #updateURLHash() {
    const url = new URL(window.location.href);
    const urlParameters = this.createURLParameters();

    url.search = '';
    for (const [param, value] of urlParameters.entries()) {
      url.searchParams.append(param, value);
    }

    history.pushState({ urlParameters: urlParameters.toString() }, '', url.toString());
    shownState = stateOf(url.toString());
  }

  /**
   * Draws the section again for the current address. Used after Back or Forward,
   * which change the address but not the grid.
   * @returns {Promise<void>}
   */
  renderFromURL() {
    const renderPromise = this.#updateSection();
    if (this.dataset.pageType === 'search') {
      this.#dispatchSearchUpdateEvent(renderPromise);
    } else {
      this.#dispatchCollectionUpdateEvent(renderPromise);
    }
    return renderPromise;
  }

  /**
   * Shows another collection in place, like a filter change: no reload, and the
   * panel, its open groups and focus stay. The address must already point there.
   * @param {string} url - The collection address
   * @returns {Promise<void>}
   */
  showCollection(url) {
    const status = pageStatus();
    const viewTransition = !this.closest('dialog');
    const swap = loadCollectionPage(url).then((page) => {
      const restorePanelState = this.#capturePanelState();
      const update = () => {
        swapPage(page);
        restorePanelState();
      };
      return viewTransition ? startViewTransition(update, ['product-grid']) : update();
    });
    pageSwap = swap.catch(() => {});
    return swap.then(() => {
      status.textContent = document.title;
      announcePageView();
    });
  }

  /**
   * Updates filters and renders the section
   */
  updateFilters = () => {
    this.#updateURLHash();
    const renderPromise = this.#updateSection();
    if (this.dataset.pageType === 'search') {
      this.#dispatchSearchUpdateEvent(renderPromise);
    } else {
      this.#dispatchCollectionUpdateEvent(renderPromise);
    }
  };

  /**
   * Updates the section
   * @returns {Promise<void>}
   */
  #updateSection() {
    const restorePanelState = this.#capturePanelState();
    const viewTransition = !this.closest('dialog');

    // Restore before the transition shows the new grid: after it, the sidebar
    // blinked shut for ~0.3s and the grid slid left and back
    const render = () => sectionRenderer.renderSection(this.sectionId).then(() => restorePanelState());

    // After a Category switch lands: the section id may be the new template's
    return pageSwap.then(() => (viewTransition ? startViewTransition(render, ['product-grid']) : render()));
  }

  /**
   * The section re-renders from scratch, which resets two bits of shopper state:
   * the sidebar comes back with `hidden`, and every facet comes back collapsed.
   * Snapshot both and reapply once the new markup lands.
   * @returns {() => void} Callback that restores the snapshot.
   */
  #capturePanelState() {
    const section = this.closest('.shopify-section');
    const sectionDomId = section?.id ?? null;
    const panelWasVisible = document.getElementById(VERTICAL_PANEL_ID)?.classList.contains('hidden') === false;

    /** @param {Element} el */
    const keyOf = (el) =>
      /** @type {HTMLElement} */ (el).dataset.filterParamName ||
      el.querySelector('.facets__label')?.textContent?.trim() ||
      '';

    const wasOpen = new Set(
      [...(section?.querySelectorAll('accordion-custom.facets__item') ?? [])]
        .filter((el) => el.querySelector('details')?.open)
        .map(keyOf)
        .filter(Boolean)
    );

    // The morph can move the focused control, which drops focus to <body>.
    // Keyboard users then lose their place, so put it back.
    const focused = document.activeElement;
    const keepFocus = focused instanceof HTMLElement && section?.contains(focused) ? focused : null;

    const restoreFocus = () => {
      if (keepFocus?.isConnected && document.activeElement !== keepFocus) {
        keepFocus.focus({ preventScroll: true });
      }
    };

    return () => {
      if (panelWasVisible) {
        const panel = document.getElementById(VERTICAL_PANEL_ID);
        panel?.classList.remove('hidden');
        document
          .querySelector('vertical-filters-toggle-component button')
          ?.setAttribute('aria-expanded', 'true');
      }

      // Same element after a Category switch, though its id may change
      const root = section?.isConnected ? section : sectionDomId ? document.getElementById(sectionDomId) : null;
      if (root && wasOpen.size) {
        for (const el of root.querySelectorAll('accordion-custom.facets__item')) {
          if (!wasOpen.has(keyOf(el))) continue;
          const details = el.querySelector('details');
          if (details instanceof HTMLDetailsElement) details.open = true;
        }
      }

      // Last, once the panel and groups are open again
      restoreFocus();
    };
  }

  /**
   * Dispatches search:update event if on the search page.
   * @param {Promise<void>} renderPromise - The promise from section rendering
   */
  #dispatchSearchUpdateEvent(renderPromise) {
    const query = this.#getSearchQuery();

    const deferredPromise = SearchUpdateEvent.createPromise();
    // SPY: often nobody listens to this promise, so a cut-off render must not end up unhandled (Noibu #68)
    deferredPromise.promise.catch(() => {});
    const productFilters = SearchUpdateEvent.parseProductFilters();

    this.dispatchEvent(
      new SearchUpdateEvent({
        search: {
          query,
          ...(productFilters && { productFilters }),
          sortKey: SearchUpdateEvent.getSortKey(),
        },
        promise: deferredPromise.promise,
      })
    );

    // Resolve promise after section renders with result count
    renderPromise
      .then(() => deferredPromise.resolve({ totalCount: this.#getResultsCount() }))
      .catch((error) => deferredPromise.reject(error));
  }

  /**
   * Gets the count of product results from the server-rendered data attribute.
   * @returns {number}
   */
  #getResultsCount() {
    return Number(this.dataset.resultsCount) || 0;
  }

  /**
   * Updates filters based on a provided URL
   * @param {string} url - The URL to update filters with
   */
  updateFiltersByURL(url) {
    history.pushState('', '', url);
    shownState = stateOf(url);
    const renderPromise = this.#updateSection();
    if (this.dataset.pageType === 'search') {
      this.#dispatchSearchUpdateEvent(renderPromise);
    } else {
      this.#dispatchCollectionUpdateEvent(renderPromise);
    }
  }

  /**
   * Dispatches collection:update event if on a collection page.
   * @param {Promise<void>} renderPromise - The promise from section rendering
   */
  #dispatchCollectionUpdateEvent(renderPromise) {
    // Build collection object with available identifiers
    // Only use numeric IDs — non-numeric values like "all" fail GID validation
    /** @type {any} */
    const rawId = this.dataset.collectionId;
    const collectionData = {
      id: rawId && /^\d+$/.test(rawId) ? rawId : null,
      handle: /** @type {string} */ (this.dataset.collectionHandle),
      productsCount: this.#getResultsCount(),
    };

    const deferredPromise = CollectionUpdateEvent.createPromise();
    // SPY: often nobody listens to this promise, so a cut-off render must not end up unhandled (Noibu #68)
    deferredPromise.promise.catch(() => {});
    const productFilters = CollectionUpdateEvent.parseProductFilters();

    this.dispatchEvent(
      new CollectionUpdateEvent({
        collection: collectionData,
        ...(productFilters && { productFilters }),
        sortKey: CollectionUpdateEvent.getSortKey(),
        promise: deferredPromise.promise,
      })
    );

    // Resolve promise after section renders with product count
    renderPromise
      .then(() => deferredPromise.resolve({ productsCount: this.#getResultsCount() }))
      .catch((error) => deferredPromise.reject(error));
  }
}

if (!customElements.get('facets-form-component')) {
  customElements.define('facets-form-component', FacetsFormComponent);
}

/**
 * Morph key that ignores the template number in section ids, so the panel and its
 * groups keep their state when the new collection uses the other template.
 * @param {Node} node
 * @returns {string | undefined}
 */
function keyAcrossTemplates(node) {
  return node instanceof Element && node.id ? node.id.replace(/template--\d+__/g, 'template--__') : undefined;
}

/**
 * Loads a collection page to swap in. A newer switch cancels this one.
 * @param {string} url
 * @returns {Promise<Document>}
 */
async function loadCollectionPage(url) {
  pageRequest?.abort();
  const request = (pageRequest = new AbortController());
  const response = await fetch(url, { signal: request.signal });
  if (!response.ok) throw new Error(`Collection page answered ${response.status}`);
  const html = await response.text();
  if (request.signal.aborted) throw new DOMException('A newer switch took over', 'AbortError');

  const page = new DOMParser().parseFromString(html, 'text/html');
  const main = page.getElementById('MainContent');
  if (!main?.dataset.template?.startsWith('collection') || !main.querySelector('facets-form-component')) {
    throw new Error('Not a collection page');
  }
  // Swapped-in scripts don't run, so this page must have run them already. A swap
  // can drop a tag whose script ran, so keep every one seen.
  for (const script of document.scripts) if (script.src) ranScripts.add(script.src);
  for (const script of main.querySelectorAll('script[src]')) {
    if (!(script instanceof HTMLScriptElement) || script.closest('.shopify-app-block')) continue;
    if (!ranScripts.has(script.src)) throw new Error(`Needs a script this page lacks: ${script.src}`);
  }
  return page;
}

/**
 * Puts another collection page's content, title and links in place of this one's.
 * @param {Document} page - From loadCollectionPage
 */
function swapPage(page) {
  const main = document.getElementById('MainContent');
  const newMain = page.getElementById('MainContent');
  if (!main || !newMain) return;

  // Quick View moved its dialog to <body> at load and keeps using that one
  for (const root of newMain.querySelectorAll('[data-spy-qv-root]')) {
    root.closest('.shopify-section')?.setAttribute('data-spy-qv-shell', '');
    root.remove();
  }

  // Pair sections by place and never move one: a moved filter section takes the
  // open phone panel out of the top layer, and the header then covers it
  const sectionsOf = (/** @type {Element} */ root) =>
    [...root.children].filter((child) => child.classList.contains('shopify-section'));
  const oldSections = sectionsOf(main);
  const newSections = sectionsOf(newMain);

  // The layout adds a hidden H1 when the content has none
  for (const heading of main.querySelectorAll(':scope > h1')) heading.remove();
  main.prepend(...newMain.querySelectorAll(':scope > h1'));

  newSections.forEach((newSection, index) => {
    const oldSection = oldSections[index];
    if (!oldSection) {
      main.append(newSection);
      return;
    }
    morph(oldSection, newSection, { ...MORPH_OPTIONS, getNodeKey: keyAcrossTemplates });
    // The morph keeps the wrapper itself, so bring its id and classes over
    for (const { name } of [...oldSection.attributes]) {
      if (!newSection.hasAttribute(name)) oldSection.removeAttribute(name);
    }
    for (const { name, value } of [...newSection.attributes]) oldSection.setAttribute(name, value);
  });
  for (const extra of oldSections.slice(newSections.length)) extra.remove();

  main.dataset.template = newMain.dataset.template;

  document.title = page.title;
  for (const [selector, attribute] of [
    ['link[rel="canonical"]', 'href'],
    ['meta[name="description"]', 'content'],
  ]) {
    const value = page.querySelector(selector)?.getAttribute(attribute);
    if (value != null) document.querySelector(selector)?.setAttribute(attribute, value);
  }
}

/**
 * A page load reads its title to screen readers; a Category switch says it here.
 * Made before the switch loads, so the region is in place when the text lands.
 * @returns {HTMLElement}
 */
function pageStatus() {
  let status = document.getElementById('spy-page-status');
  if (!status) {
    status = document.createElement('p');
    status.id = 'spy-page-status';
    status.className = 'visually-hidden';
    status.setAttribute('role', 'status');
    document.body.append(status);
  }
  return status;
}

/** Sends the view events a page load sends (page-view-event.js, collection-component) */
function announcePageView() {
  const main = document.getElementById('MainContent');
  document.dispatchEvent(
    new PageViewEvent({
      page: { template: main?.dataset.template ?? '', title: document.title, url: window.location.href },
    })
  );
  const collection = document.querySelector('collection-component');
  if (collection && 'dispatchViewEvent' in collection && typeof collection.dispatchViewEvent === 'function') {
    collection.dispatchViewEvent();
  }
}

/**
 * Where a Category link goes when it can switch in place: from one collection to
 * another. Filters and sort carry over, like stacked filters.
 * @param {HTMLAnchorElement} link
 * @returns {string | null}
 */
function categoryURL(link) {
  const here = new URL(window.location.href);
  const url = new URL(link.href);
  const isCollection = (/** @type {string} */ path) => /\/collections\/[^/]+\/?$/.test(path);
  if (url.origin !== here.origin || !isCollection(url.pathname) || !isCollection(here.pathname)) return null;

  const own = new Set(url.searchParams.keys());
  for (const [key, value] of here.searchParams) {
    if ((key.startsWith('filter.') || key === 'sort_by') && !own.has(key)) url.searchParams.append(key, value);
  }
  return url.toString();
}

/**
 * Like the source: load the page normally when an in-place redraw fails. Not when a
 * newer switch replaced it.
 * @param {unknown} error
 */
function reloadUnlessReplaced(error) {
  if (error instanceof DOMException && error.name === 'AbortError') return;
  window.location.reload();
}

// Category links switch the collection in place, like a filter: the panel stays open
document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0) return;
  // Ctrl/Cmd/Shift/Alt keep the browser's own new tab, window or download
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  // The theme editor tracks the page itself
  if (window.Shopify?.designMode) return;

  const link = event.target instanceof Element ? event.target.closest('a[data-spy-category-link]') : null;
  const form = link?.closest('facets-form-component');
  if (!(link instanceof HTMLAnchorElement) || !(form instanceof FacetsFormComponent)) return;

  const url = categoryURL(link);
  if (!url) return;
  event.preventDefault();

  const state = stateOf(url);
  if (state === shownState) return;
  history.pushState('', '', url);
  shownState = state;
  form.showCollection(url).catch(reloadUnlessReplaced);
});

// Back/Forward change the address but not the page, so draw it again
window.addEventListener('popstate', () => {
  const state = stateOf(window.location.href);
  if (state === shownState) return;
  // Rebuy draws its own search results and handles their history
  if (document.documentElement.dataset.searchEngine === 'rebuy') return;

  const form = document.querySelector('facets-form-component');
  if (!(form instanceof FacetsFormComponent)) return;

  const sameCollection = state.split('?')[0] === shownState.split('?')[0];
  shownState = state;
  const scrollTop = history.state?.scrollTop;
  const render = sameCollection ? form.renderFromURL() : form.showCollection(window.location.href);
  render.then(() => {
    // The page height changed after scroll-container put the old spot back
    if (Number.isFinite(scrollTop)) scrollPageTo({ top: scrollTop, behavior: 'instant' });
  }, reloadUnlessReplaced);
});

/**
 * @typedef {Object} FacetInputsRefs
 * @property {HTMLInputElement[]} facetInputs - The facet input elements
 */

/**
 * Handles individual facet input functionality
 * @extends {Component<FacetInputsRefs>}
 */
class FacetInputsComponent extends Component {
  get sectionId() {
    const id = this.closest('.shopify-section')?.id;
    if (!id) throw new Error('FacetInputs component must be a child of a section');
    return id;
  }

  /**
   * Updates filters and the selected facet summary
   */
  updateFilters() {
    const facetsForm = this.closest('facets-form-component');

    if (!(facetsForm instanceof FacetsFormComponent)) return;

    facetsForm.updateFilters();
    this.#updateSelectedFacetSummary();
  }

  /**
   * Handles keydown events for the facets form
   * @param {KeyboardEvent} event - The keydown event
   */
  handleKeyDown(event) {
    if (!(event.target instanceof HTMLElement)) return;
    const closestInput = event.target.querySelector('input');

    if (!(closestInput instanceof HTMLInputElement)) return;

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      closestInput.checked = !closestInput.checked;
      this.updateFilters();
    }
  }

  /**
   * Fires immediately on pointerdown so a quick tap triggers the prefetch.
   * @param {PointerEvent} event
   */
  prefetchPageImmediate(event) {
    if (!(event.target instanceof HTMLElement)) return;
    this.#prefetchOption(event.target);
  }

  /**
   * Reads `checked` at call time, so callers must invoke it before the toggle
   * for the predicted post-toggle URL to be correct.
   * @param {HTMLElement} optionElement
   */
  #prefetchOption(optionElement) {
    const form = this.closest('form');
    if (!form) return;

    const inputElement = optionElement.querySelector('input');
    if (!(inputElement instanceof HTMLInputElement) || inputElement.disabled) return;

    const facetsForm = this.closest('facets-form-component');
    if (!(facetsForm instanceof FacetsFormComponent)) return;

    const formData = new FormData(form);
    if (!inputElement.checked) formData.append(inputElement.name, inputElement.value);

    const urlParameters = facetsForm.createURLParameters(formData);
    const url = new URL(window.location.pathname, window.location.origin);

    for (const [key, value] of urlParameters) url.searchParams.append(key, value);

    if (inputElement.checked) url.searchParams.delete(inputElement.name, inputElement.value);

    // SPY: a prefetch cut off by a page leave is fine, so don't leave it unhandled (Noibu #68)
    sectionRenderer.getSectionHTML(this.sectionId, true, url).catch(() => {});
  }

  /**
   * @param {PointerEvent} event
   */
  prefetchPage = debounce((event) => {
    if (!(event.target instanceof HTMLElement)) return;
    this.#prefetchOption(event.target);
  }, 200);

  cancelPrefetchPage = () => this.prefetchPage.cancel();

  /**
   * Updates the selected facet summary
   */
  #updateSelectedFacetSummary() {
    if (!this.refs.facetInputs) return;

    const checkedInputElements = this.refs.facetInputs.filter((input) => input.checked);
    const details = this.closest('details');
    const statusComponent = details?.querySelector('facet-status-component');

    if (!(statusComponent instanceof FacetStatusComponent)) return;

    statusComponent.updateListSummary(checkedInputElements);
  }
}

if (!customElements.get('facet-inputs-component')) {
  customElements.define('facet-inputs-component', FacetInputsComponent);
}

/**
 * @typedef {Object} PriceFacetRefs
 * @property {HTMLInputElement} minInput - The minimum price input
 * @property {HTMLInputElement} maxInput - The maximum price input
 * @property {HTMLInputElement} [minRange] - Low thumb of the vertical panel slider
 * @property {HTMLInputElement} [maxRange] - High thumb of the vertical panel slider
 * @property {HTMLElement} [rangeTrack] - Slider track, holds the --lo / --hi fill shares
 * @property {HTMLElement} [rangeLabel] - The "25.00 - 340.00" line under the slider
 */

/**
 * Handles price facet functionality
 * @extends {Component<PriceFacetRefs>}
 */
class PriceFacetComponent extends Component {
  /** @type {string} */
  currency;
  /** @type {string} */
  moneyFormat;

  connectedCallback() {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKeyDown);
    this.currency = this.dataset.currency ?? 'USD';
    this.moneyFormat = this.#extractMoneyPlaceholder(this.dataset.moneyFormat ?? '{{amount}}');
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this.#onKeyDown);
    this.#commitRange.cancel();
  }

  /**
   * Extracts the placeholder from a money format string, removing currency symbols.
   * @param {string} format - The money format (e.g., "${{amount}}", "{{amount}} USD")
   * @returns {string} Just the placeholder (e.g., "{{amount}}")
   */
  #extractMoneyPlaceholder(format) {
    const match = format.match(/{{\s*\w+\s*}}/);
    return match ? match[0] : '{{amount}}';
  }

  /**
   * Handles keydown events to restrict input to valid characters
   * @param {KeyboardEvent} event - The keydown event
   */
  #onKeyDown = (event) => {
    if (event.metaKey) return;
    // Sliders need Home, End and Page keys too
    if (event.target instanceof HTMLInputElement && event.target.type === 'range') return;

    const pattern = /[0-9]|\.|,|'| |Tab|Backspace|Enter|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Delete|Escape/;
    if (!event.key.match(pattern)) event.preventDefault();
  };

  /**
   * Updates price filter and results
   */
  updatePriceFilterAndResults() {
    const { minInput, maxInput } = this.refs;

    this.#adjustToValidValues(minInput);
    this.#adjustToValidValues(maxInput);

    const facetsForm = this.closest('facets-form-component');
    if (!(facetsForm instanceof FacetsFormComponent)) return;

    facetsForm.updateFilters();
    this.#setMinAndMaxValues();
    this.#updateSummary();
  }

  /**
   * Slider moved: keep the thumbs from crossing, then redraw the fill, the
   * "25.00 - 340.00" line and what screen readers hear. Nothing is sent yet.
   * @param {Event} [event]
   */
  previewPriceRange(event) {
    const { minRange, maxRange, rangeTrack, rangeLabel } = this.refs;
    if (!(minRange instanceof HTMLInputElement) || !(maxRange instanceof HTMLInputElement)) return;

    let low = minRange.valueAsNumber;
    let high = maxRange.valueAsNumber;
    if (low > high) {
      // The thumb being dragged stops at the other one
      if (event?.target === minRange) low = high;
      else high = low;
      minRange.value = String(low);
      maxRange.value = String(high);
    }

    const top = Number(maxRange.max) || 1;
    rangeTrack?.style.setProperty('--lo', String(low / top));
    rangeTrack?.style.setProperty('--hi', String(high / top));

    // Both thumbs at the far right: lift the low one so it can still be grabbed
    minRange.style.zIndex = low >= top ? '2' : '';

    // Slider steps are whole units; money helpers want minor units
    const lowMinor = convertMoneyToMinorUnits(String(low), this.currency) ?? 0;
    const highMinor = convertMoneyToMinorUnits(String(high), this.currency) ?? 0;
    const fullFormat = this.dataset.moneyFormat ?? '{{amount}}';
    minRange.setAttribute('aria-valuetext', formatMoney(lowMinor, fullFormat, this.currency));
    maxRange.setAttribute('aria-valuetext', formatMoney(highMinor, fullFormat, this.currency));

    if (rangeLabel) {
      const lowText = formatMoney(lowMinor, this.moneyFormat, this.currency);
      const highText = formatMoney(highMinor, this.moneyFormat, this.currency);
      rangeLabel.textContent = `${lowText} - ${highText}`;
    }
  }

  /**
   * Slider let go (or a key press): write the bounds into the hidden gte/lte
   * fields and reload the grid. A thumb at its end means "no bound".
   * @param {Event} [event]
   */
  commitPriceRange(event) {
    const { minRange, maxRange, minInput, maxInput } = this.refs;
    if (!(minRange instanceof HTMLInputElement) || !(maxRange instanceof HTMLInputElement)) return;

    this.previewPriceRange(event);

    const low = minRange.valueAsNumber;
    const high = maxRange.valueAsNumber;
    minInput.value = low > Number(minRange.min) ? String(low) : '';
    maxInput.value = high < Number(maxRange.max) ? String(high) : '';

    this.#commitRange();
  }

  // Arrow keys fire one change per press, so wait for the last one
  #commitRange = debounce(() => {
    const facetsForm = this.closest('facets-form-component');
    if (!(facetsForm instanceof FacetsFormComponent)) return;
    facetsForm.updateFilters();
  }, 400);

  /**
   * Parses a formatted money value into minor units
   * displayValue can come from user input or API response
   * @param {string} displayValue - The display value (e.g., "10.50" for USD, "9,50" for EUR, "1000" for JPY)
   * @param {string} currency - The currency code
   * @returns {number} The value in minor units
   */
  #parseDisplayValue(displayValue, currency) {
    return convertMoneyToMinorUnits(displayValue, currency) ?? 0;
  }

  /**
   * Adjusts input values to be within valid range
   * @param {HTMLInputElement} input - The input element to adjust
   */
  #adjustToValidValues(input) {
    if (input.value.trim() === '') return;

    const { currency, moneyFormat } = this;
    // Parse the user's input value using currency-aware parsing
    const value = this.#parseDisplayValue(input.value, currency);

    // data-min and data-max now contain raw minor unit values (not formatted)
    const min = this.#parseDisplayValue(input.getAttribute('data-min') ?? '0', currency);
    const max = this.#parseDisplayValue(input.getAttribute('data-max') ?? '0', currency);

    if (value < min) {
      input.value = formatMoney(min, moneyFormat, currency);
    } else if (value > max) {
      input.value = formatMoney(max, moneyFormat, currency);
    }
  }

  /**
   * Sets min and max values for the inputs
   */
  #setMinAndMaxValues() {
    const { minInput, maxInput } = this.refs;

    if (maxInput.value) minInput.setAttribute('data-max', maxInput.value);
    if (minInput.value) maxInput.setAttribute('data-min', minInput.value);
    if (minInput.value === '') maxInput.setAttribute('data-min', '0');
    if (maxInput.value === '') minInput.setAttribute('data-max', maxInput.getAttribute('data-max') ?? '');
  }

  /**
   * Updates the price summary
   */
  #updateSummary() {
    const { minInput, maxInput } = this.refs;
    const details = this.closest('details');
    const statusComponent = details?.querySelector('facet-status-component');

    if (!(statusComponent instanceof FacetStatusComponent)) return;

    statusComponent?.updatePriceSummary(minInput, maxInput);
  }
}

if (!customElements.get('price-facet-component')) {
  customElements.define('price-facet-component', PriceFacetComponent);
}

/**
 * Handles clearing of facet filters
 * @extends {Component}
 */
class FacetClearComponent extends Component {
  requiredRefs = ['clearButton'];

  connectedCallback() {
    super.connectedCallback();
    this.addEventListener('keyup', this.#handleKeyUp);
    document.addEventListener(StandardEvents.searchUpdate, this.#handleFilterUpdate);
    document.addEventListener(StandardEvents.collectionUpdate, this.#handleFilterUpdate);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener(StandardEvents.searchUpdate, this.#handleFilterUpdate);
    document.removeEventListener(StandardEvents.collectionUpdate, this.#handleFilterUpdate);
  }

  /**
   * Clears the filter
   * @param {Event} event - The click event
   */
  clearFilter(event) {
    if (!(event.target instanceof HTMLElement)) return;

    if (event instanceof KeyboardEvent) {
      if (event.key !== 'Enter' && event.key !== ' ') {
        return;
      }
      event.preventDefault();
    }

    const container = event.target.closest('facet-inputs-component, price-facet-component');
    container?.querySelectorAll('[type="checkbox"]:checked, input').forEach((input) => {
      if (input instanceof HTMLInputElement) {
        input.checked = false;
        input.value = '';
      }
    });

    const details = event.target.closest('details');
    const statusComponent = details?.querySelector('facet-status-component');

    if (!(statusComponent instanceof FacetStatusComponent)) return;

    statusComponent.clearSummary();

    const facetsForm = this.closest('facets-form-component');
    if (!(facetsForm instanceof FacetsFormComponent)) return;

    facetsForm.updateFilters();
  }

  /**
   * Handles keyup events
   * @param {KeyboardEvent} event - The keyup event
   */
  #handleKeyUp = (event) => {
    if (event.metaKey) return;
    if (event.key === 'Enter') this.clearFilter(event);
  };

  /**
   * Toggle clear button visibility when filters are applied. Happens before the
   * Section Rendering Request resolves.
   *
   * @param {SearchUpdateEvent | CollectionUpdateEvent} event
   */
  #handleFilterUpdate = (/** @type {SearchUpdateEvent | CollectionUpdateEvent} */ event) => {
    // Ignore events from other sections (e.g. predictive search in header)
    const eventSection = /** @type {Element | null} */ (event.target)?.closest('.shopify-section');
    const mySection = this.closest('.shopify-section');
    if (eventSection && mySection && eventSection !== mySection) return;

    const { clearButton } = this.refs;
    if (clearButton instanceof Element) {
      const filters =
        event instanceof SearchUpdateEvent ? event.search?.productFilters ?? [] : event.productFilters ?? [];
      clearButton.classList.toggle('facets__clear--active', filters.length > 0);
    }
  };
}

if (!customElements.get('facet-clear-component')) {
  customElements.define('facet-clear-component', FacetClearComponent);
}

/**
 * @typedef {Object} FacetRemoveComponentRefs
 * @property {HTMLInputElement | undefined} clearButton - The button to clear filters
 */

/**
 * Handles removal of individual facet filters
 * @extends {Component<FacetRemoveComponentRefs>}
 */
class FacetRemoveComponent extends Component {
  connectedCallback() {
    super.connectedCallback();
    document.addEventListener(StandardEvents.searchUpdate, this.#handleFilterUpdate);
    document.addEventListener(StandardEvents.collectionUpdate, this.#handleFilterUpdate);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener(StandardEvents.searchUpdate, this.#handleFilterUpdate);
    document.removeEventListener(StandardEvents.collectionUpdate, this.#handleFilterUpdate);
  }

  /**
   * Removes the filter
   * @param {Object} data - The data object
   * @param {string} data.form - The form to remove the filter from
   * @param {Event} event - The click event
   */
  removeFilter({ form }, event) {
    if (event instanceof KeyboardEvent) {
      if (event.key !== 'Enter' && event.key !== ' ') {
        return;
      }
      event.preventDefault();
    }

    const url = this.dataset.url;
    if (!url) return;

    const facetsForm = form ? document.getElementById(form) : this.closest('facets-form-component');

    if (!(facetsForm instanceof FacetsFormComponent)) return;

    facetsForm.updateFiltersByURL(url);
  }

  /**
   * Toggle clear button visibility when filters are applied. Happens before the
   * Section Rendering Request resolves.
   *
   * @param {SearchUpdateEvent | CollectionUpdateEvent} event
   */
  #handleFilterUpdate = (/** @type {SearchUpdateEvent | CollectionUpdateEvent} */ event) => {
    // Ignore events from other sections (e.g. predictive search in header)
    const eventSection = /** @type {Element | null} */ (event.target)?.closest('.shopify-section');
    const mySection = this.closest('.shopify-section');
    if (eventSection && mySection && eventSection !== mySection) return;

    const { clearButton } = this.refs;
    if (clearButton instanceof Element) {
      const activeClass = this.getAttribute('active-class') || 'active';
      const filters =
        event instanceof SearchUpdateEvent ? event.search?.productFilters ?? [] : event.productFilters ?? [];
      clearButton.classList.toggle(activeClass, filters.length > 0);
    }
  };
}

if (!customElements.get('facet-remove-component')) {
  customElements.define('facet-remove-component', FacetRemoveComponent);
}

/**
 * Shows/hides the vertical filters panel referenced by `data-target`.
 * Panel starts with the `hidden` class; base.css reflows `.main-collection-grid`
 * to full width or squeezed based on that same class (see collection-wrapper rules).
 * @extends {Component}
 */
class VerticalFiltersToggleComponent extends Component {
  toggle() {
    const target = document.getElementById(this.dataset.target ?? '');
    if (!(target instanceof HTMLElement)) return;

    const willShow = target.classList.contains('hidden');
    target.classList.toggle('hidden', !willShow);

    const button = this.querySelector('button');
    if (button instanceof HTMLElement) button.setAttribute('aria-expanded', String(willShow));
  }
}

if (!customElements.get('vertical-filters-toggle-component')) {
  customElements.define('vertical-filters-toggle-component', VerticalFiltersToggleComponent);
}

/**
 * Handles sorting filter functionality
 *
 * @typedef {Object} SortingFilterRefs
 * @property {HTMLDetailsElement} details - The details element
 * @property {HTMLElement} summary - The summary element
 * @property {HTMLElement} listbox - The listbox element
 *
 * @extends {Component}
 */
class SortingFilterComponent extends Component {
  requiredRefs = ['details', 'summary', 'listbox'];

  /**
   * Handles keyboard navigation in the sorting dropdown
   * @param {KeyboardEvent} event - The keyboard event
   */
  handleKeyDown = (event) => {
    const { listbox } = this.refs;
    if (!(listbox instanceof Element)) return;

    const options = Array.from(listbox.querySelectorAll('[role="option"]'));
    const currentFocused = options.find((option) => option instanceof HTMLElement && option.tabIndex === 0);
    let newFocusIndex = currentFocused ? options.indexOf(currentFocused) : 0;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        newFocusIndex = Math.min(newFocusIndex + 1, options.length - 1);
        this.#moveFocus(options, newFocusIndex);
        break;

      case 'ArrowUp':
        event.preventDefault();
        newFocusIndex = Math.max(newFocusIndex - 1, 0);
        this.#moveFocus(options, newFocusIndex);
        break;

      case 'Enter':
      case ' ':
        if (event.target instanceof Element) {
          const targetOption = event.target.closest('[role="option"]');
          if (targetOption) {
            event.preventDefault();
            this.#selectOption(targetOption);
          }
        }
        break;

      case 'Escape':
        event.preventDefault();
        this.#closeDropdown();
        break;
    }
  };

  /**
   * Handles details toggle event
   */
  handleToggle = () => {
    const { details, summary, listbox } = this.refs;
    if (!(details instanceof HTMLDetailsElement) || !(summary instanceof HTMLElement)) return;

    const isOpen = details.open;
    summary.setAttribute('aria-expanded', isOpen.toString());

    if (isOpen && listbox instanceof Element) {
      // Move focus to selected option when dropdown opens
      const selectedOption = listbox.querySelector('[aria-selected="true"]');
      if (selectedOption instanceof HTMLElement) {
        selectedOption.focus();
      }
    }
  };

  /**
   * Moves focus between options
   * @param {Element[]} options - The option elements
   * @param {number} newIndex - The index of the option to focus
   */
  #moveFocus(options, newIndex) {
    // Remove tabindex from all options
    options.forEach((option) => {
      if (option instanceof HTMLElement) {
        option.tabIndex = -1;
      }
    });

    // Set tabindex and focus on new option
    const targetOption = options[newIndex];
    if (targetOption instanceof HTMLElement) {
      targetOption.tabIndex = 0;
      targetOption.focus();
    }
  }

  /**
   * Selects an option and triggers form submission
   * @param {Element} option - The option element to select
   */
  #selectOption(option) {
    const input = option.querySelector('input[type="radio"]');
    if (input instanceof HTMLInputElement && option instanceof HTMLElement) {
      // Update aria-selected states
      this.querySelectorAll('[role="option"]').forEach((opt) => {
        opt.setAttribute('aria-selected', 'false');
      });
      option.setAttribute('aria-selected', 'true');

      // Trigger click on the input to ensure normal form behavior
      input.click();

      // Close dropdown and return focus (handles tabIndex reset)
      this.#closeDropdown();
    }
  }

  /**
   * Closes the dropdown and returns focus to summary
   */
  #closeDropdown() {
    const { details, summary } = this.refs;
    if (details instanceof HTMLDetailsElement) {
      // Reset focus to match the actual selected option
      const options = this.querySelectorAll('[role="option"]');
      const selectedOption = this.querySelector('[aria-selected="true"]');

      options.forEach((opt) => {
        if (opt instanceof HTMLElement) {
          opt.tabIndex = -1;
        }
      });

      if (selectedOption instanceof HTMLElement) {
        selectedOption.tabIndex = 0;
      }

      details.open = false;
      if (summary instanceof HTMLElement) {
        summary.focus();
      }
    }
  }

  /**
   * Updates filter and sorting
   * @param {Event} event - The change event
   */
  updateFilterAndSorting(event) {
    const facetsForm =
      this.closest('facets-form-component') || this.closest('.shopify-section')?.querySelector('facets-form-component');

    if (!(facetsForm instanceof FacetsFormComponent)) return;
    const isMobile = !sidebarQuery.matches;

    const shouldDisable = this.dataset.shouldUseSelectOnMobile === 'true';

    // Because we have a select element on mobile and a bunch of radio buttons on desktop,
    // we need to disable the input during "form-submission" to prevent duplicate entries.
    if (shouldDisable) {
      if (isMobile) {
        const inputs = this.querySelectorAll('input[name="sort_by"]');
        inputs.forEach((input) => {
          if (!(input instanceof HTMLInputElement)) return;
          input.disabled = true;
        });
      } else {
        const selectElement = this.querySelector('select[name="sort_by"]');
        if (!(selectElement instanceof HTMLSelectElement)) return;
        selectElement.disabled = true;
      }
    }

    facetsForm.updateFilters();
    this.updateFacetStatus(event);

    // Re-enable the input after the form-submission
    if (shouldDisable) {
      if (isMobile) {
        const inputs = this.querySelectorAll('input[name="sort_by"]');
        inputs.forEach((input) => {
          if (!(input instanceof HTMLInputElement)) return;
          input.disabled = false;
        });
      } else {
        const selectElement = this.querySelector('select[name="sort_by"]');
        if (!(selectElement instanceof HTMLSelectElement)) return;
        selectElement.disabled = false;
      }
    }

    // Close the details element when a value is selected
    const { details } = this.refs;
    if (!(details instanceof HTMLDetailsElement)) return;
    details.open = false;
  }

  /**
   * Updates the facet status
   * @param {Event} event - The change event
   */
  updateFacetStatus(event) {
    if (!(event.target instanceof HTMLSelectElement)) return;

    const details = this.querySelector('details');
    if (!details) return;

    const facetStatus = details.querySelector('facet-status-component');
    if (!(facetStatus instanceof FacetStatusComponent)) return;

    facetStatus.textContent =
      event.target.value !== details.dataset.defaultSortBy ? event.target.dataset.optionName ?? '' : '';
  }
}

if (!customElements.get('sorting-filter-component')) {
  customElements.define('sorting-filter-component', SortingFilterComponent);
}

/**
 * @typedef {Object} FacetStatusRefs
 * @property {HTMLElement} facetStatus - The facet status element
 */

/**
 * Handles facet status display
 * @extends {Component<FacetStatusRefs>}
 */
class FacetStatusComponent extends Component {
  /**
   * Updates the list summary
   * @param {HTMLInputElement[]} checkedInputElements - The checked input elements
   */
  updateListSummary(checkedInputElements) {
    const checkedInputElementsCount = checkedInputElements.length;

    this.getAttribute('facet-type') === 'swatches'
      ? this.#updateSwatchSummary(checkedInputElements, checkedInputElementsCount)
      : this.#updateBubbleSummary(checkedInputElements, checkedInputElementsCount);
  }

  /**
   * Updates the swatch summary
   * @param {HTMLInputElement[]} checkedInputElements - The checked input elements
   * @param {number} checkedInputElementsCount - The number of checked inputs
   */
  #updateSwatchSummary(checkedInputElements, checkedInputElementsCount) {
    const { facetStatus } = this.refs;
    facetStatus.classList.remove('bubble', 'facets__bubble');

    if (checkedInputElementsCount === 0) {
      facetStatus.innerHTML = '';
      return;
    }

    if (checkedInputElementsCount > 3) {
      facetStatus.innerHTML = checkedInputElementsCount.toString();
      facetStatus.classList.add('bubble', 'facets__bubble');
      return;
    }

    facetStatus.innerHTML = Array.from(checkedInputElements)
      .map((inputElement) => {
        const swatch = inputElement.parentElement?.querySelector('span.swatch');
        const span = document.createElement('span');
        span.className = 'visually-hidden';
        span.textContent = inputElement.getAttribute('aria-label') ?? '';
        return (swatch?.outerHTML ?? '') + span.outerHTML;
      })
      .join('');
  }

  /**
   * Updates the bubble summary
   * @param {HTMLInputElement[]} checkedInputElements - The checked input elements
   * @param {number} checkedInputElementsCount - The number of checked inputs
   */
  #updateBubbleSummary(checkedInputElements, checkedInputElementsCount) {
    const { facetStatus } = this.refs;
    const filterStyle = this.dataset.filterStyle;

    facetStatus.classList.remove('bubble', 'facets__bubble');

    if (checkedInputElementsCount === 0) {
      facetStatus.innerHTML = '';
      return;
    }

    if (filterStyle === 'horizontal' && checkedInputElementsCount === 1) {
      facetStatus.textContent = checkedInputElements[0]?.dataset.label ?? '';
      return;
    }

    facetStatus.innerHTML = checkedInputElementsCount.toString();
    facetStatus.classList.add('bubble', 'facets__bubble');
  }

  /**
   * Updates the price summary
   * @param {HTMLInputElement} minInput - The minimum price input
   * @param {HTMLInputElement} maxInput - The maximum price input
   */
  updatePriceSummary(minInput, maxInput) {
    const minInputValue = minInput.value;
    const maxInputValue = maxInput.value;
    const { facetStatus } = this.refs;

    if (!minInputValue && !maxInputValue) {
      facetStatus.innerHTML = '';
      return;
    }

    const currency = facetStatus.dataset.currency || '';
    const minInputNum = this.#parseCents(minInputValue, '0', currency);
    const maxInputNum = this.#parseCents(maxInputValue, facetStatus.dataset.rangeMax, currency);
    facetStatus.innerHTML = `${this.#formatMoney(minInputNum)}–${this.#formatMoney(maxInputNum)}`;
  }

  /**
   * Parses a decimal number as minor units (cents for most currencies, but adjusted for zero-decimal currencies)
   * @param {string} value - The stringified decimal number to parse
   * @param {string} fallback - The fallback value in case `value` is invalid (formatted string like "11,400")
   * @param {string} currency - The currency code (e.g., 'USD', 'JPY', 'KRW')
   * @returns {number} The money value in minor units
   */
  #parseCents(value, fallback = '0', currency = '') {
    // Try to parse the value
    const result = convertMoneyToMinorUnits(value, currency);
    if (result !== null) return result;

    // Fall back to parsing the fallback string (which may have formatting like "11,400")
    const fallbackResult = convertMoneyToMinorUnits(fallback, currency);
    if (fallbackResult !== null) return fallbackResult;

    // Last resort: clean and parse as integer
    const cleanFallback = fallback.replace(/[^\d]/g, '');
    return parseInt(cleanFallback, 10) || 0;
  }

  /**
   * Formats money, replicated the implementation of the `money` liquid filters
   * @param {number} moneyValue - The money value
   * @returns {string} The formatted money value
   */
  #formatMoney(moneyValue) {
    if (!(this.refs.moneyFormat instanceof HTMLTemplateElement)) return '';

    const format = this.refs.moneyFormat.content.textContent || '{{amount}}';
    const currency = this.refs.facetStatus.dataset.currency || '';

    return formatMoney(moneyValue, format, currency);
  }

  /**
   * Clears the summary
   */
  clearSummary() {
    this.refs.facetStatus.innerHTML = '';
  }
}

if (!customElements.get('facet-status-component')) {
  customElements.define('facet-status-component', FacetStatusComponent);
}
