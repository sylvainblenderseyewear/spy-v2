# Helmet PDP review — 9 Dec 2026

Page: live Galactic 2.0 MIPS (`/products/spy-galactic-2-0-mips-*-snow-helmet`, 6 colours × S/M/L).
Method: Playwright on the live site at 1440 and 390, read-only. Analytics beacons were blocked and
`/cart/add` was aborted after reading the variant id it sent. Code read on main.
Already fixed (main, b7cfeef): gallery stays on the old photo / dead thumbnails after a colour
switch (`resetGallery` in `assets/spy-colourway-switch.js`).

**Status, 9 Dec (later):** #1, #2 and #3 are fixed on main (d29339b, 60f2361, 9434494), pushed 9 Dec 23:05 UTC.
Synced to spy-v2/main the same minute; checked there 12/12 (Ref per size, no Polarized row on helmets, the quick taps,
Discord sunglasses rows equal to live). **#7 is confirmed** on the preview at 390 px, and the sticky bar is in all 6
product templates: Clarity Brand Agent covers 40% of the ADD TO CART button, the Yotpo rewards bar 30%, accessiBe 19%.
Taps on it do nothing; with the widgets removed, the same tap adds to cart. z-index: Yotpo 10000, Klaviyo popup 90000,
Clarity panel 91050, accessiBe 2147483647 (the maximum). Screenshot: `pdp-helmet-review-2026-12-09-sticky-390.png`.
Live check 11 Dec: the live theme still has the old versions of all four fixed files. They go live with the next copy
of main, or with a direct push of those files.
#13 was fixed by another session in fc85d3e (`snippets/spy-consent-api-fix.liquid`). Tests:
- #1: live helmet with the working-tree script swapped in. 5/5 pass (live script: 2/5). Size L then colour 60 ms later,
  colour then size M 40 ms later, plain switch, slow switch, add-to-cart id. Gallery test re-run 10/10 at 1440 + 390.
- #2 + #3: LiquidJS render of both blocks on helmet, sunglasses, lens-twin and colour+size data. 9/9 pass (HEAD: 6/9).
  Theme Check: no issues in the changed files. Not yet seen on a real Shopify render (needs a preview push).

## Theme logic (ours, main)

| # | Issue | Evidence | Cause | Fix idea | Severity |
|---|---|---|---|---|---|
| 1 | **FIXED (main)** A quick size tap and then a colour tap loses the size | Picked L on Chrome Blue, tapped Matte Gray 60 ms later: Matte Gray opened on **S**, form id = Matte Gray S | `switchTo()` reads the swatch href at tap time. Swatch hrefs only get the new size when Horizon's size answer lands (`spy-variant-sync.js`). The switch waits for that answer, but keeps the old href | After `horizonPick` lands, re-read the href from the fresh swatch of the same colour, then load | Medium (wrong size can reach the bag) |
| 2 | **FIXED (main)** "Ref" doesn't follow the size | Chrome Blue S/M/L = YH012019/20/21 (JSON-LD). The page shows YH012019 for every size, in the summary and in Technical Information | `spy-frame-summary` + `spy-spec-table`: variant `spec.sku_ref` → product `spec.reference` → `variant.sku`. Helmets have `spec.reference` (= the S code), so the size's own SKU is never used | Size-only products: use `variant.sku` first. Or data: fill `spec.sku_ref` per variant | Low–Medium |
| 3 | **FIXED (main)** "Polarized: No" on helmets, only on some colours | Chrome Blue + Matte Orange show it, Matte Black doesn't | Row renders whenever `spec.polarized` has any value. The Phase 0 helmet spec says lens rows don't render on helmets | Show it only when the product has lens data (or when it's true) | Low |
| 4 | "Others Also Like" on a helmet is mostly sunglasses | Matte Orange: Rebar ANSI, Overhaul XL, Cyrus, Stargazer MIPS. Matte Black: Lil Galactic MIPS, Neutron MIPS… | One product per colour, so Shopify's "related" list differs per colour. The section puts Shopify's picks first and the category after, and `snow-helmets` holds only 3 products | Put same-category picks first (goggles as helmet fallback). Or set related products in Search & Discovery | Low–Medium |
| 5 | No size guide on helmets | No Size Chart link on any colour | Helmet template uses the eyewear Fit Guide block, which by design shows nothing for helmets. Phase 0 spec lists a helmet fit table; the old site had an inline helmet guide | Helmet size guide (needs content: head-circumference how-to) | Low–Medium (parity) |
| 6 | Page head keeps the first colour after a switch | After Chrome Blue → Matte Black: canonical, og:url, og:title still Chrome Blue | The swap morphs `<main>` only | Update canonical/og tags in `switchTo()` | Low (Google reads the server tags per URL) |
| 7 | Sticky ADD TO CART (main only, not live yet) will sit under app widgets on phones | Main's bar is `z-40`, ~66 px tall. Yotpo "SPY OPTIC REWARDS" bar is `z-index 10000`, 40 px, full width at the bottom (seen live). accessiBe icon already covers its right end (known) | Z-index and position clash | Before main goes live: lift the bar above the Yotpo bar, or above it in z-order; re-test on preview | Medium (predicted, not yet seen) |

## Data (admin, not theme)

| # | Issue | Evidence |
|---|---|---|
| 8 | Matte Orange has no MIPS sticker | `badge::mips` tag missing on Matte Orange only. The other 5 colours have it, and Matte Orange's own spec table says MIPS |
| 9 | Snow Helmets collection has 3 products | `/collections/snow-helmets/products.json` = one product each of Lil Galactic MIPS, Neutron MIPS and Galactic 2.0 MIPS. Stargazer MIPS is live (it shows in recommendations), but it isn't in that collection, so it's missing from the Snow Helmets page the breadcrumb links to |
| 10 | Weight 250 g looks low for a MIPS snow helmet | Phase 0 spec: Neutron MIPS 577 g. Worth a check |
| 11 | No Certifications row | `helmet.certifications` empty |
| 12 | All photos share one alt text | Every image is "Galactic 2.0 MIPS <colour>" |

## Apps (not theme code)

| # | Issue | Evidence | Fix |
|---|---|---|---|
| 13 | Microsoft Clarity's consent call fails on every page | Clarity's app embed asks for `consent-tracking-api` **1.0**. The theme (head), Pandectes, Impact, Rebuy and the Brand Agent ask for **0.1**. The first caller wins, so Clarity gets "already been loaded at version 0.1", logs `console.error` on every page (Noibu noise) and never sends `consentv2` | Clarity support or app setting. **Don't remove the theme's 0.1 call in `<head>`**: then Clarity would load first and Pandectes/Rebuy/Impact would fail |
| 14 | Phone screen bottom is crowded | Yotpo rewards bar (40 px), Clarity Brand Agent pill + teaser bubble, accessiBe button. The Brand Agent pill sits above the Klaviyo sign-up popup and partly covers its "By signing up, you agree to receive email marketing" line | App placement settings |
| 15 | Reviews split per colour | Yotpo id = each colour's Shopify id (new model, no legacy key): 15441396236595 → 15488819134771 → 15469452558643. A Chrome Blue review won't show on Matte Black | Yotpo product groups (Yotpo admin) |

## For a PM decision

- 16. Trust badge 5 says **"Lifetime warranty on all sunglasses"** on helmet pages (and on goggles, lenses and apparel). It matches the old site's global block, but it reads wrong on a helmet. This is a words-only change per template.

## Process

- The live helmet template ≠ main. Live has the 9 Dec carousel gallery, and main still has the grid. Main has quantity + the sticky bar, which have never been on live. Re-run the drift check before the next copy.

## Checked and fine

- A size pick updates the swatch links, so a colour switch keeps the size (when not racing, see #1).
- After a switch: title, URL, Ref/Color, sizes, form variant, the Yotpo id and recommendations all follow, and add to cart sends the right id.
- A size pick after a switch works (URL, form, add to cart).
- The zoom view shows the new colour after a switch.
- JSON-LD: a ProductGroup with per-size SKU, GTIN, price and stock; the breadcrumb list is right.
- No theme JavaScript errors in any run.
