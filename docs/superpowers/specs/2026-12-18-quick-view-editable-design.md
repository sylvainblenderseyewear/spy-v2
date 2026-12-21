# Quick View: editable in the theme editor, real Yotpo stars

Date: 2026-12-18 (US). Approved by Goran ("1" = edit + hide each part, then "go").

## Problem

1. **The pop-up content can't be edited.** `spy-quick-view.js` fetches
   `/products/<handle>?section_id=spy-quick-view-content`. That section is not placed in any
   template, so Shopify always renders it with schema defaults: the badges, the rating and the
   static blocks inside it have nowhere to save settings. The shell section
   (`sections/spy-quick-view.liquid`, in 18 templates) only holds 2 labels.
2. **The stars are fake.** `blocks/spy-rating.liquid` draws 5 grey outline stars and a
   "Write a review" link to `#spy-reviews`. Every product shows the same thing. On a PLP the
   link goes nowhere; on a PDP it scrolls the page behind the dialog.

Out of scope: the Yotpo data gap. Only 15 of 112 sunglasses have reviews in the connected
Yotpo account (S2). The rest sit in the old account (S1). That needs a Yotpo migration, not theme
code.

## Goal

- One place in the theme editor edits the pop-up for every page: a product template named
  `quick-view`.
- Each part below the price can be edited or hidden. The order stays fixed, like spyoptic.com.
- Real Yotpo stars in the pop-up, the same block and settings as the PDP price row.
- Speed close to today (section fetch: 49 KB, about 0.45 s).
- The pop-up looks the same as today, apart from the stars.

Non-goals: reordering parts, new Yotpo blocks or embed cases, moving "View Full Details" into the
template, sharing badge text with the PDP.

## Design

### Files

| File | Change |
|---|---|
| `layout/spy-quick-view.liquid` | **New.** Light frame: `content_for_header` + `content_for_layout`, noindex, canonical to the product. No header, footer, menus or app markup of ours. In design mode only: the theme CSS/JS snippets, `spy-slider.js`, a short note, and a box with the dialog's widths (500 / 800 / 1140) around the content. |
| `templates/product.quick-view.json` | **New.** `"layout": "spy-quick-view"`, one section `main` of type `spy-quick-view-content`, with its static blocks listed (each with a `type`). |
| `sections/spy-quick-view-content.liquid` | Rating becomes a static `spy-app-embed` block (`qv-rating`). Badges become a static `spy-trust-badges` block (`qv-trust-badges`). The badge settings leave the section schema; a paragraph note takes their place. No presets, so the section can't be added or removed in the editor. |
| `sections/spy-quick-view.liquid` | Adds a paragraph note: the content is edited in the `quick-view` product template. Comment updated. |
| `assets/spy-quick-view.js` | New fetch path, Yotpo refresh, star click (below). |
| `blocks/spy-rating.liquid` | **Deleted.** Its only caller was the QV content section. |

### Editable parts (static blocks in `main`)

| Block id | Type | Template settings |
|---|---|---|
| `qv-rating` | `spy-app-embed` | `embed: yotpo_bottomline`, `legacy_id_metafield: yotpo.product_id` (same as the PDP price row) |
| `qv-frame-summary` | `spy-frame-summary` | defaults |
| `qv-fit-guide` | `spy-frame-fit-guide` | defaults |
| `qv-stock` | `spy-stock-status` | defaults |
| `qv-buy-buttons` | `buy-buttons` | defaults |
| `qv-trust-badges` | `spy-trust-badges` | `badge_3_link_url: /pages/offers-and-conditions` (the only value that differs from the block defaults; the rest already match today's QV text) |

Static blocks can be edited and hidden, not moved or deleted (shopify.dev, "Static blocks").
Photos, name, price, colour swatches and the size/lens rows stay fixed markup.

### Data flow

1. A card's Quick View button opens the shell, as today.
2. First load on a page: `GET /products/<handle>?[variant=<id>&]view=quick-view`. Shopify
   renders the `quick-view` template in the light layout, with the saved settings.
3. The script parses the response, finds `[data-spy-qv-product]`, takes its
   `.shopify-section`, and remembers that element's id (`template--<n>__main`).
4. Later loads on the same page: the same URL plus `&section_id=<remembered id>`. That returns
   only the section, like today's fetch. If it fails, the id is dropped and the full light page
   is asked for instead.
5. After each render: `runScripts()`, colour picker, size/lens radios (all unchanged), then
   `window.yotpo?.refreshWidgets?.()`, so Yotpo draws the new stars.
6. Clicks inside the pop-up's `.yotpo.bottomLine` are caught in the capture phase and go to
   `<product url>#spy-reviews`. Without this, Yotpo's own handler would scroll a review list on
   the page behind the pop-up (PDP) or do nothing (PLP).

### Errors

- Product off sale: a full-page request should answer 404 (its body is not read), and a section
  request 200 with an empty `data-product-id` (seen with today's fetch). Check both on the dev
  theme. Both count as "off sale": a swatch pick keeps the shown colour (`keepShown`,
  unchanged), an open shows "Could not load this product."
- No `[data-spy-qv-product]` in the answer (for example, a theme copy without the template):
  same message.
- Network error: the message with the "View full details" link, as today.

### Editor notes

- `spy-quick-view-content` schema paragraph: this template fills the Quick View pop-up on every
  page; each part can be edited or hidden; never assign a product to this template.
- `spy-quick-view` schema paragraph: points to the `quick-view` product template.
- The light layout prints the same warning above the preview box (design mode only).

## Testing

- Build and check on a `shopify theme dev` development theme (not live, not spy-v2/main).
- Before/after screenshots of the same pop-ups (Cyrus, a Discord colourway, a one-size and a
  multi-size product) at 1440 / 768 / 390: identical apart from the stars.
- Discord (reviews in S2) shows real stars and the count; a product without reviews shows
  Yotpo's empty state, like its PDP. A star click opens the PDP at `#spy-reviews`.
- Editor: open Products → quick-view, change a badge text, hide Stock, save. The pop-up on a
  collection page follows.
- Unchanged behaviour: colour swap in place, size pick, an off-sale colour, Size Chart drawer,
  Add to cart (pop-up closes, cart opens), Escape, ×, veil, focus return, page inert.
- Network: first open is the light page, later opens are section-only; note sizes and timings
  against today's 49 KB / 0.45 s.
- Console clean. Theme Check clean in a clean worktree. `npm run build:css` run.

## Rollout

- No commit and no push without Goran's order (one "push" = one push).
- Push 1: `layout/spy-quick-view.liquid` only (harmless alone).
- Push 2: everything else. The template lands after its layout, and no new setting gets a value
  in the same push.
- After each push, pull the changed files from spy-v2/main (188282798387) and compare with git
  (JSON compared parsed). Nothing goes to the live theme.

## Risks

- A product assigned to the `quick-view` template would show only the pop-up content as its
  page. The editor notes warn about it.
- Yotpo's `refreshWidgets()` redraws every widget on the page, including a PDP's own widgets
  behind the pop-up. The PDP colour switch already does the same.
- Pop-up badges stay a separate copy from the PDP badges, as today.
