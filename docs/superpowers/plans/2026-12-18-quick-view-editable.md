# Quick View Editable + Yotpo Stars Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the Quick View content into an editable `product.quick-view` template with a light layout, and show real Yotpo stars in it.

**Architecture:** `spy-quick-view.js` fetches `/products/<h>?view=quick-view` (light layout, saved template settings), remembers the section id, and uses `&section_id=` after that. The content section keeps its markup; the rating and badges become static blocks next to the existing ones. Yotpo is asked to redraw after each render.

**Tech Stack:** Shopify Horizon theme (Liquid, theme blocks, JSON templates), Tailwind v4 (`npm run build:css`), vanilla JS, playwright-core for checks.

Spec: `docs/superpowers/specs/2026-12-18-quick-view-editable-design.md`

## Global Constraints

- No commit and no push without Goran's explicit order; one "push" = one push. Nothing goes to the live theme.
- Tailwind utilities only; no `{% stylesheet %}`, no hand-written CSS; run `npm run build:css` after class changes.
- No new Yotpo blocks or embed cases; never preset `data-yotpo-element-id`; never add a raw `widget.js` to the theme.
- Comments: short, human, B2 English. Never `sed -i` in theme dirs; write files directly (temp files poison `theme dev`).
- Another session works in this tree (`assets/facets.js`, `assets/variant-picker.js`, `snippets/product-media-gallery-content.liquid`, `snippets/spy-filter-category.liquid`) and runs `theme dev` on port 9292 (dev theme 167626211568, store spydevsylv, no Yotpo app). Don't touch their files; don't start a second `theme dev` here.
- Every block entry in a template JSON has a `type` (a typeless block makes the GitHub sync skip the whole file).

## Files

| File | Responsibility |
|---|---|
| `layout/spy-quick-view.liquid` (new) | Light page frame for the template; editor preview box in design mode |
| `templates/product.quick-view.json` (new) | Where the editor saves the pop-up's settings |
| `sections/spy-quick-view-content.liquid` | Pop-up markup; rating + badges as static blocks; editor note |
| `sections/spy-quick-view.liquid` | Dialog shell; editor note pointing to the template |
| `assets/spy-quick-view.js` | Fetch path, section id cache, Yotpo redraw, star click |
| `blocks/spy-rating.liquid` | Deleted (fake stars) |
| Scratchpad `qv-check.cjs` | Before/after checks (not in the repo) |

Scratchpad = `C:\Users\Administrator\AppData\Local\Temp\claude\bd5268b0c0427138\31a979c6-9d65-42d7-82dc-87e608feb8c4\scratchpad`

---

### Task 1: Baseline check script and "before" capture

**Files:**
- Create: `<scratchpad>/qv-check.cjs`

**Interfaces:**
- Produces: `node qv-check.cjs <label> [--yotpo] [--faults]` → writes `<scratchpad>/qv/<label>/report.json` (geometry per product × width, fetch log, console errors, checks) and PNGs; `node qv-check.cjs --compare before after` prints geometry differences.

- [ ] **Step 1: Write the script** (full code in the scratchpad file; it opens `/collections/sunglasses` on `http://127.0.0.1:9292` at 1440/768/390, opens Quick View for `spy-cyrus-soft-matte-black-sunglasses`, `spy-discord-black-sunglasses`, `spy-helm-black-sunglasses`, `spy-cyrus-matte-black-flag-sunglasses` through a synthetic `[data-spy-qv]` button, waits for `[data-spy-qv-product][data-product-handle=<h>]`, dumps dialog-relative boxes of every visible text/img/input/button/svg element outside `.spy-rating, .spy-rating-embed`, takes a viewport PNG, logs every `/products/…` fetch with `view=quick-view` or `section_id=` (status, bytes, ms), and records `checks`: `fakeStars` (`.spy-rating` in the body), `yotpoDiv` (`.yotpo.bottomLine` in the body), `badges` (body text has "Lifetime warranty"), `stock` (`.spy-stock-status`).
  - `--yotpo`: routes `view=quick-view` answers to swap the bottomLine `data-product-id` for `10396572188979` (S2, 59 reviews), adds `https://staticw2.yotpo.com/HnS18COQvay5OIXkQ410pUSuF1W1Ity0HyXJiFlv/widget.js` to the page, opens Discord, waits for drawn stars, clicks them and records the URL it lands on.
  - `--faults`: (a) a missing handle shows "Could not load this product."; (b) the first `section_id=` request answered 404 falls back to the full view and still renders; (c) a swatch whose target answers 404 gets `aria-disabled="true"` while the shown product stays.
- [ ] **Step 2: Run the baseline**

Run: `node <scratchpad>/qv-check.cjs before`
Expected: 12 renders; `checks.fakeStars: true`, `checks.yotpoDiv: false` for every product (this is the failing state); fetches use `section_id=spy-quick-view-content`.

- [ ] **Step 3: Confirm the template doesn't exist yet**

Run: `curl -s "http://127.0.0.1:9292/products/spy-discord-black-sunglasses?view=quick-view" | grep -c "data-spy-qv-product"`
Expected: `0` (Shopify falls back to the normal PDP).

### Task 2: Light layout, template and content section

**Files:**
- Create: `layout/spy-quick-view.liquid`
- Create: `templates/product.quick-view.json`
- Modify: `sections/spy-quick-view-content.liquid` (top comment, rating line 147, badges lines 266-270, schema)
- Modify: `sections/spy-quick-view.liquid` (top comment, schema paragraph)
- Delete: `blocks/spy-rating.liquid`

**Interfaces:**
- Produces: `GET /products/<h>?view=quick-view` → light page whose `.shopify-section` (id `shopify-section-template--<n>__main`) holds `[data-spy-qv-product]`; static block ids `qv-rating`, `qv-frame-summary`, `qv-fit-guide`, `qv-stock`, `qv-buy-buttons`, `qv-trust-badges`.

- [ ] **Step 1: Write `layout/spy-quick-view.liquid`**

```liquid
{%- comment -%}
  Light frame for the quick-view product template. spy-quick-view.js fetches
  /products/<handle>?view=quick-view and keeps only the section, so there is no
  header, footer or menu here and the fetch stays small. In the theme editor the
  page also loads the theme styles and scripts and shows a pop-up-sized box.
{%- endcomment -%}
<!doctype html>
<html
  {% if request.design_mode %}
    class="shopify-design-mode"
  {% endif %}
  lang="{{ request.locale.iso_code }}"
>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    {%- comment -%} Only the pop-up reads this page; search engines keep the real product page {%- endcomment -%}
    <meta name="robots" content="noindex">
    <link rel="canonical" href="{{ shop.url }}{{ product.url }}">
    <title>{{ page_title }}</title>

    {%- if request.design_mode -%}
      {%- render 'stylesheets' -%}
      {%- render 'scripts' -%}
      {%- render 'theme-styles-variables' -%}
      {%- render 'color-palette' -%}
      {%- render 'spy-fonts' -%}
      {%- render 'theme-editor' -%}
      <script src="{{ 'spy-slider.js' | asset_url }}" type="module"></script>
    {%- endif -%}

    {{ content_for_header }}
  </head>

  <body>
    {%- if request.design_mode -%}
      {%- comment -%} Same widths as the dialog in sections/spy-quick-view.liquid {%- endcomment -%}
      <div class="min-h-screen bg-[color:var(--color-spy-border)] px-2 py-4 min-[544px]:py-7">
        <p class="mx-auto mb-4 max-w-[1140px] text-[13px] leading-[1.4] text-[color:var(--color-spy-text)]">
          Quick View pop-up preview: changes here show in the pop-up on every page. Never assign a product to this template, or its page will show only this.
        </p>
        <div class="mx-auto bg-white p-4 min-[544px]:max-w-[500px] min-[992px]:max-w-[800px] min-[1200px]:max-w-[1140px]">
          {{ content_for_layout }}
        </div>
      </div>
    {%- else -%}
      {{ content_for_layout }}
    {%- endif -%}
  </body>
</html>
```

- [ ] **Step 2: Write `templates/product.quick-view.json`**

```json
{
  "layout": "spy-quick-view",
  "sections": {
    "main": {
      "type": "spy-quick-view-content",
      "blocks": {
        "qv-rating": {
          "type": "spy-app-embed",
          "name": "Star rating",
          "static": true,
          "settings": {
            "embed": "yotpo_bottomline",
            "legacy_id_metafield": "yotpo.product_id"
          },
          "blocks": {}
        },
        "qv-frame-summary": {
          "type": "spy-frame-summary",
          "name": "Frame and lens",
          "static": true,
          "settings": {},
          "blocks": {}
        },
        "qv-fit-guide": {
          "type": "spy-frame-fit-guide",
          "name": "Size Chart",
          "static": true,
          "settings": {},
          "blocks": {}
        },
        "qv-stock": {
          "type": "spy-stock-status",
          "name": "Stock",
          "static": true,
          "settings": {},
          "blocks": {}
        },
        "qv-buy-buttons": {
          "type": "buy-buttons",
          "name": "Add to cart",
          "static": true,
          "settings": {},
          "blocks": {}
        },
        "qv-trust-badges": {
          "type": "spy-trust-badges",
          "name": "Trust badges",
          "static": true,
          "settings": {
            "badge_3_link_url": "/pages/offers-and-conditions"
          },
          "blocks": {}
        }
      },
      "settings": {}
    }
  },
  "order": ["main"]
}
```

- [ ] **Step 3: Edit `sections/spy-quick-view-content.liquid`**

Top comment, first paragraph becomes:

```liquid
  Quick View body: the main section of templates/product.quick-view.json.
  spy-quick-view.js fetches it with ?view=quick-view and drops it into the dialog
  shell. Its static blocks (stars, frame line, Size Chart, stock, buy buttons,
  badges) are edited or hidden in the theme editor, under Products > quick-view.
```

Line 147 becomes:

```liquid
        {%- comment -%} Yotpo stars, set up like the PDP price row. spy-quick-view.js asks Yotpo to draw them {%- endcomment -%}
        {% content_for 'block', type: 'spy-app-embed', id: 'qv-rating', closest.product: p %}
```

Lines 266-270 become:

```liquid
      {%- comment -%}
        Reinsurance rows: the PDP's block, with its own settings in the quick-view
        template. Keep the two in step when the promise changes.
      {%- endcomment -%}
      {% content_for 'block', type: 'spy-trust-badges', id: 'qv-trust-badges' %}
```

Schema becomes:

```json
{
  "name": "Quick View Content",
  "settings": [
    {
      "type": "paragraph",
      "content": "Fills the Quick View pop-up on every page. Edit or hide each part in the blocks below. Never assign a product to this template: its page would show only this content."
    }
  ]
}
```

- [ ] **Step 4: Edit `sections/spy-quick-view.liquid`**

Comment line 2-3 becomes "Quick View shell — the empty dialog every PLP card opens. spy-quick-view.js fills the body from the quick-view product template." Add as the first schema setting:

```json
    {
      "type": "paragraph",
      "content": "The pop-up's content (stars, Size Chart, stock, Add to cart, badges) is edited in the product template quick-view."
    },
```

- [ ] **Step 5: Delete `blocks/spy-rating.liquid`**

Run: `Remove-Item C:\spy-v2\blocks\spy-rating.liquid` (no git staging; commits wait for Goran).

- [ ] **Step 6: Build CSS and wait for the upload**

Run: `npm run build:css`, then watch the theme dev log (`.shopify/dev/theme-dev-spydevsylv…jsonl`) for "Synced" lines of the 5 files and no "error".

- [ ] **Step 7: Check the light page**

Run: `curl -s "http://127.0.0.1:9292/products/spy-discord-black-sunglasses?view=quick-view"` and check: has `data-spy-qv-product`, `class="yotpo bottomLine"`, `Lifetime warranty`, `/pages/offers-and-conditions`, `noindex`, `id="shopify-section-template--`; has no `spy-rating flex`, no `header-group`. Then the same URL plus `&section_id=<that id>` answers 200 with the section only.

- [ ] **Step 8: Simulate editor saves**

Set `"disabled": true` on `qv-stock` and `"badge_1_text": "QV TEST badge"` in the template, wait for the sync, check the light page has no `spy-stock-status` and has `QV TEST badge`, then revert both and wait for the sync again. `git diff --no-index` against a saved copy shows no leftovers.

### Task 3: Script — fetch path, Yotpo redraw, star click

**Files:**
- Modify: `assets/spy-quick-view.js` (header comment, `SECTION` const, `load()` fetch block, new `request()`, render Yotpo call, new star click listener)

**Interfaces:**
- Consumes: Task 2's `?view=quick-view` page and section id format.
- Produces: no new globals.

- [ ] **Step 1: Replace the constant and add the section id**

```js
  // The quick-view product template holds the content, so the theme editor controls it
  const VIEW = 'quick-view';
```

and next to `let shownSwatch = null;`:

```js
  // Section id of the template's content, learned from the first answer
  let sectionId = null;
```

- [ ] **Step 2: Add `request()` above `load()`**

```js
  /* ── fetch ───────────────────────────────────────────────────────────── */

  // The first answer is the whole light page (layout/spy-quick-view.liquid). It names the
  // section, so later loads ask for that section only. '' means the product is off sale.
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
      // No page for an off-sale product: skip the 404 page's body
      response.body?.cancel().catch(() => {});
      return '';
    }
    if (!response.ok) throw new Error(response.statusText);
    return response.text();
  };
```

- [ ] **Step 3: Replace the fetch chain in `load()`**

```js
    request(handle, query)
      .then((html) => {
        const product = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-spy-qv-product]');
        const section = product?.closest('.shopify-section');
        // Off sale: a 404, or a 200 with an empty product. No product at all: same message.
        if (!section || !product.dataset.productId) {
          if (id !== loadId) return;
          if (picked?.swatch) keepShown(picked.swatch);
          else body.innerHTML = message('Could not load this product.');
          return;
        }
        sectionId ||= section.id.replace(/^shopify-section-/, '');
        cache.set(key, section.innerHTML);
        render(section.innerHTML);
      })
```

(the existing `.catch(...)` stays as is)

- [ ] **Step 4: Redraw Yotpo after each render** — in `render()`, after `bindOptions(handle);`:

```js
      // Yotpo scans the page once, so have it draw the new star rating
      window.yotpo?.refreshWidgets?.();
```

- [ ] **Step 5: Star click opens the product's reviews** — after the `cart:lines-update` listener:

```js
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
```

- [ ] **Step 6: Header comment**

```js
// Quick View dialog: any [data-spy-qv="handle"] opens the shell in spy-quick-view.liquid
// and fills it from the quick-view product template, so the theme editor controls it.
// The gallery arrows, the colour picker, the size/lens buttons and the Yotpo stars are
// wired after each fetch.
```

- [ ] **Step 7: Run the checks**

Run: `node <scratchpad>/qv-check.cjs after`, `node <scratchpad>/qv-check.cjs --compare before after`, `node <scratchpad>/qv-check.cjs yotpo --yotpo`, `node <scratchpad>/qv-check.cjs faults --faults`.
Expected: `fakeStars: false`, `yotpoDiv: true`, `badges: true`, `stock: true` everywhere; geometry identical outside the rating (any diff gets explained or fixed); first fetch `view=quick-view`, later ones `section_id=template--…`; no new console errors; Yotpo draws stars and the click lands on `/products/…#spy-reviews`; the three fault cases pass.

### Task 4: Static checks and report

- [ ] **Step 1: Theme Check** in a clean worktree with the changed files copied in (see memory "Theme Check baseline"); no new offences in the 4 Liquid files.
- [ ] **Step 2: Re-read the full diff** (`git diff` + the 2 new files + the deletion); only my files changed.
- [ ] **Step 3: Report to Goran** (plain, short): what changed, results, the two-push plan, and what he checks in the editor after the push (Products → quick-view).
- [ ] **Step 4: Commit / push only on his order.** Push 1 = `layout/spy-quick-view.liquid`. Push 2 = the rest. After each, pull the files from 188282798387 and compare with git (JSON parsed).
