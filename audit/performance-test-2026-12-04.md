# SPY v2 — performance check, 4 Dec 2026 (live store)

**Store:** `www.spyoptic.com`, live theme "PROD - Video Update - 11/18." (`190738235699`, assets under `/cdn/shop/t/25/`). Real shoppers since the 17 Nov launch. Nothing was changed in the theme or the admin for this check; every fix below is a proposal.

## Short answer

- **Real shoppers get a fast site.** Product, collection, home and cart pages are "good" on loading speed (LCP) and on stability (CLS) for phones and desktops (Noibu, 27 Nov – 4 Dec, ~211k page visits).
- **Two weak spots in real use:**
  1. **Colour-swatch taps on product pages are slow.** Desktop product pages have INP p75 312 ms ("needs improvement"). A swatch tap was the worst tap on 3,365 page visits in a week.
  2. **`/search` jumps.** CLS p75 is 0.70 on phones and 0.63 on desktop ("poor"). Rebuy's results arrive late and push the footer down.
- **Lab first visit (no cookie choice yet) is much busier than on 4 Nov.** Mobile home TBT is 6.0 s, against 0.46 s on 4 Nov. Rebuy, Yotpo, Klaviyo and Impact now load before the shopper answers the cookie banner (on 4 Nov Pandectes held Rebuy and Yotpo back, and Klaviyo/Impact were not in the runs). LCP got better (hero image: 3.3 s vs 4.6 s).

## Update 7 Dec: state unchanged, fixes tested on live

Nothing changed since 4 Dec (no theme commits, live theme still `190738235699`). Noibu, 4 Dec 21:00 – 7 Dec 15:00 UTC:

| Page | Phone LCP / INP / CLS | Desktop LCP / INP / CLS |
|---|---|---|
| Product | 0.80 s / 168 ms / 0.02 | 0.83 s / **328 ms** / 0 |
| Collection | 1.09 s / 160 ms / 0 | 0.84 s / 120 ms / 0 |
| Home | 1.31 s / 160 ms / 0 | 1.55 s / 136 ms / 0 |
| Search | 2.81 s / 112 ms / **0.68** | 2.13 s / 128 ms / **0.56** |

Slowest taps are the same list: colour swatch (321 slow visits, processing 217 ms), card images, cookie banner, "More results" (processing 231 ms), burger. Two app widgets are new on the list: the Brand Agents button (`#ads-agent-host`, 28) and Klaviyo's popup close button (25).

**Before/after tests on live** (the fixed file served in place of the live one; Noibu blocked; same page, same steps):

| Fix | Test | Live today | With the fix |
|---|---|---|---|
| T11 swatch | Cyrus PDP, desktop 1440, CPU 4× slower, pick prefetched by hover, 2 taps | INP **808 / 1,488 ms** (processing 729 / 1,400) | INP **64 / 152 ms**. The product still swaps and the URL updates |
| T12 "More results" | `/collections/sunglasses`, phone 412, CPU 4×, 2 rounds × 2 taps | Our part (click code + next frame): **0.74–1.27 s** | Our part: **35–40 ms**. In 2 of the 4 taps an app task was already running when the tap came (0.7–2.5 s delay); the fix can't remove that (see A6) |
| T13 search | `/search?q=discord`, phone 412, CSS in place from the first paint | CLS **0.70**: the footer sat at 246 px and was pushed off screen when Rebuy's results came in | CLS **0**: the footer starts just below the screen (929 px) and moves out of sight |

Traps: the 4 Dec test PDP (`spy-discord-gloss-black-sunglasses`) is now a 404. Klaviyo's sign-up popup covers the page on a first visit and blocks taps (it also shows before any cookie choice). CSS injected at DOMContentLoaded causes its own shift; inject it before the first paint.

## 7 Dec: T11–T13 made on `main` (pushed 11 Dec)

Goran said "go" on 7 Dec. Changes in the working tree:

- **T11** `assets/spy-colourway-switch.js`: `switchTo()` waits one frame (`afterPaint`) before the swap, and Yotpo's `refreshWidgets()` runs one frame after it.
- **T12** `assets/paginated-list.js`: `loadMore()` waits one frame after the button dims, then adds the cards.
- **T13** `sections/search-header.liquid`: `min-h-screen` on `#rebuy-search-result-container`. The rebuilt `assets/tailwind.css` differs from HEAD's by one rule only, `.min-h-screen{min-height:100vh!important}` (checked rule by rule). Only `tailwind.css` was built: `npm run build:css` also rewrites `assets/spy-rebuy.css`, which another session has open.

Check on the spy-v2/main preview (`?preview_theme_id=188282798387`, working-tree files served in place, Noibu blocked). Every swap and every "More results" tap was checked to stay on the same page (no full reload):

| Fix | Width | Result |
|---|---|---|
| T11 swatch | 1440, CPU 4× | 2 taps. Product swapped in place; URL, outline and cart variant all match the pick. INP 304 / 64 ms. Our own processing is 29 / 10 ms; the 304 ms tap waited 237 ms for an app task that was already running |
| T11 swatch | 768 / 390 | Swap OK, INP 24 / 24 ms |
| T12 "More results" | 390 phone, CPU 4× | 2 taps: 22 → 30 → 47 cards, the button moves to page 3, then 4. INP 128 / 136 ms; our processing 29 / 10 ms, the rest is input delay from apps |
| T12 "More results" | 768 / 1440 | Cards added, button moves on. INP 56 / 24 ms |
| T13 search | — | **Not re-checked on `main` yet.** The store answered 429 "Too many requests" to `/search` twice, 20 min apart, after this PC's ~16 store page loads that day. The built CSS has the rule, and the live A/B earlier that day (same CSS from the first paint) took CLS from 0.70 to 0. Re-check at 1440/768/390 plus a no-results search before the live push |

**Look change from T13:** the results box is now at least one screen tall. On a search with no or few results the footer starts just below the screen, with white space above it; before, it sat right under the short list. Blenders reserves no space here (`reference/blenderseyewear/sections/rebuy-search-results.liquid`), so there is no Blenders pattern to copy.

Console on these pages: no errors from theme files. Only platform and app noise: Noibu (blocked by the test), the shop.app frame policy, Klaviyo's CORS errors and the Brand Agents socket.

## 21 Dec: T14 and T15 made on `main` (pushed 24 Dec)

Goran said "continue" after the T7/T8 retry (see `audit/performance-test-2026-11-04.md`). `layout/theme.liquid` was clean by then, so T14 was no longer blocked.

- **T14** `layout/theme.liquid`: the hero preload (`spy-lcp-preload`) moved from the top of `<head>` to just after `meta-tags`, so it now comes after the viewport meta and still before the stylesheets.
  - Check: the served main-preview homepage HTML was replayed offline, as served and with the preload moved. Every request was answered locally.
  - Lighthouse's phone (412 px, 1.75×): the hero downloaded twice before (`width=1000` and `width=800`) and once after (`width=800`).
  - iPhone (390 px, 3×) and desktop: one download before and after, so no change there.
- **T15, Quick View** `assets/spy-quick-view.js`: no forced layout at load for the closed dialog (same as T5 in the drawer).
  - Check: the new file served in place on a collection page at 1440. Quick View opens, loads the product, takes focus and closes with Escape. No page errors.
- **T15, slider** `assets/spy-slider.js`: rails that start in the same task now set up together, a moment later (one microtask), in one layout pass. First every rail's settings are read, then every rail's DOM changes (loop copies, dots), then all the reads (snap points, arrow ends), then the writes.
  - Before: each rail forced its own layout of the page the previous rail had just changed.
  - Measured on the main-preview phone homepage, CPU 4× slower: the 3 rails took **759 ms in one block** at start-up (131, 231, 397 ms).
  - `update()` is the same logic, split into `measure()` and `apply()`. The cards are read again when the set-up runs, so a rail whose cards change before then still starts right. As before, an error in one rail can't stop the others: each step is guarded per rail.
  - Trap found on the way: the settings read `window.innerWidth`, and in Chrome that read lays the page out too. A first version read it between the rails' DOM changes, so it still laid the page out once per rail (one live run was even slower). The settings are now read for all rails first.
  - Nothing else moves a rail right after inserting it (checked the callers: Quick View, colour switch, `scrolling.js`), so starting a microtask later changes nothing for them.
  - Offline (fake page, HEAD file vs new file at 1440 and 390): identical states for loop, no-loop, dots and per-breakpoint loop rails. Also identical: a rail added later with an extra card, and next/next/previous/dot clicks. A rail taken out and put back before set-up still sets up.
  - Benchmark: the main-preview phone homepage HTML with its real CSS, apps and other scripts off, CPU 4×, 8 runs each. The slider file was held back until the page was laid out, so Chrome's own counters show only the start-up. Start-up **453 → 130 ms** (median), page layouts **9–10 → 3**, style work 454 → 172 ms. Same rail state in every run.
  - Live, on the main preview with the new file served in place (phone homepage, CPU 4×, 2 runs each). Start-up plus the layout it leaves behind: **824 / 626 ms → 179 / 129 ms**. Rail state is identical (loop copies, scroll position, arrows, dots).
  - Also identical with the final file: desktop home rails and arrow clicks at 1440, the product page's late "Others also like" rail at 412, and the Quick View photo slider (8 photos with loop copies, starts on the first, Next moves on). No page errors.

## 22 Dec: T16 made on `main` (pushed 24 Dec)

Goran said "continue" again. T16 (slow burger-menu tap, ~175 ms of our own processing for real shoppers) needed a trace first, so it was traced, then fixed.

**Cause: every open re-styled the whole page.**
- A Chrome trace of one open (offline copy of the phone home, CPU 4×) showed one forced style recalc over **1,047 of 1,597 elements**. On the live main preview it was **2,001 of ~2,930**. Layout was only 1–5 ms.
- Why: Chrome's `:has()` invalidation. `<body>` is a `:has()` anchor (Horizon rules such as `body:has(.header[transparent]) …` in `base.css` and other Horizon CSS). When an attribute that appears inside *any* `:has()` argument changes, Chrome re-checks every `:has()` anchor above the element with one combined rule list. That list ends in "any element" parts (`… > :first-child`, `… > *`), so the whole body is re-styled.
- The open handler sets `aria-expanded` on the burger, and `[aria-expanded]` sat inside Horizon `:has()` rules. T7 deletes most of them (the old header files). One dead rule was left: `.predictive-search:has(.predictive-search-dropdown[aria-expanded='true'])` in `snippets/predictive-search-styles.liquid`. No SPY page has that dropdown, but the rule alone is enough.
- The first open paid a second whole-page re-style: it wrote `--spy-nav-top` on `<html>`, and every element inherits it. The value (50 px) is the same as the CSS fallback at every burger width (checked 360–1180 px).
- Not the cause: the page slide and the scroll lock (layout 1–5 ms), and `inert` (not inside any `:has()`). Moving the focus to a later frame would only move the cost, as the 4 Dec report said.

**Fix (2 small edits, no visual change):**
- `snippets/predictive-search-styles.liquid`: the dead `[aria-expanded]` `:has()` rule is removed, with a short comment why.
- `blocks/spy-mega-menu.liquid` `setNavTop()`: writes `--spy-nav-top` only when the header height differs from where the overlay already sits.
- **Needs T7:** without T7's deletions, Horizon's header rules still put `aria-expanded` inside `:has()`. Commit T7 first.

**Checks.**
- Offline (phone home, real CSS with T7, apps off, CPU 4×, median of 6 loads): first open INP **176 → 72 ms** (own processing 120 → 36 ms), later opens **120 → 64 ms**. With only the rule cut, the first open stayed at 176 ms because of the `<html>` variable, so both edits are needed.
- Live, main preview, phone 4× CPU, swaps done in the browser (T7 CSS, the rule cut, the new menu script from the repo file):

| | Today | T7 only | T7 + T16 |
|---|---|---|---|
| Home, first open: own processing / INP | 175 / 280 ms | 159–173 / 264–288 ms | **54–97 / 176–184 ms** |
| Home, later open | 110 / 144 ms | 166–220 / 200–288 ms | **39–116 / 104–176 ms** |
| Collection, first / later open (INP) | — | 360 / 192 ms | **120 / 80 ms** |
| Elements re-styled per open | 2,001 | 2,001 | **387–439** (the menu itself) |

- The rest of each INP is input delay from apps (30–80 ms) and the paint.
- Same behaviour in every run: opens, `aria-expanded` true/false, focus on the first link, Escape closes and focus goes back to the burger, overlay at 50 px. The open menu panel is pixel-identical on the collection page. On home the only differences are app widgets drawn over the menu (Brand Agents' "Shop Best Sellers" button, the rewards bar), which differ between two runs of the same code too.

**Found on the way (fixed in B1 below):** `style` also sits inside a `:has()` argument: the phone padding rule for `p:has(span[style*=Courier])` in `blocks/page-content.liquid` (privacy policy, Word's second-level "o" bullets). Because of it, **any inline `style` write inside body re-styles the whole page**, on every page: slider glides, the menu accordions, app widgets. In the T16 trace, writing the variable on the menu instead of `<html>` brought the whole-page re-style straight back.

## 22 Dec: B1 made on `main` (pushed 24 Dec)

After T16, the last open theme item was B1 ("style & layout is the largest main-thread cost; trace before any CSS work"). The T16 trace had shown how a whole-page re-style happens, so B1 followed it to the root.

**Cause: 7 dead Horizon rules make `<body>` a `:has()` anchor for the whole page.**
- The rules are all for Horizon's own header: `body:has(.header[transparent]) …` (3 in `base.css`), `body:has(header-component[transparent]) …` (`base.css`), and `body:has(#header-group … #header-component…) …` in the `{% stylesheet %}` of `sections/hero.liquid`, `snippets/section.liquid` and `snippets/product-information-content.liquid`. SPY has no such header: 0 matching elements on every page checked.
- A rule that never matches still costs. Chrome marks `<body>` as a `:has()` anchor. When any attribute named inside any `:has()` argument changes anywhere on the page (`hidden`, `aria-hidden`, `aria-selected`, `open`, `data-spy-sticky`, the variant picker's `data-current-checked` …, and on phones `style`, through the Courier rule), Chrome re-styles the whole page. That is ~1,050 elements on the phone home, 45–150 ms each time at 4× CPU.
- Apps, sliders, Shopify's account script and Pandectes change such attributes all the time. This is the 4 Nov B1 finding: "64 recalcs during load, most re-checking the whole page".
- From 990 px the same happens through `html:has(.page-wrapper) body`, Horizon's rule for the desktop scroll container. It is not dead, so it is rewritten instead.
- The Horizon header files that T7 deletes have no `body:has()` rules, so **B1 does not need T7**.

**Fix (5 files, no visual change):**
- `assets/base.css`: the 4 dead rules are removed. `html:has(.page-wrapper) body` becomes `html body:has(> .page-wrapper)`: same elements (`.page-wrapper` is a child of `<body>` in `layout/theme.liquid`) and same specificity.
- `sections/hero.liquid`, `snippets/section.liquid`, `snippets/product-information-content.liquid`: one dead rule each, removed.
- `blocks/page-content.liquid`: the privacy policy's Courier padding rule is removed. It was written on 21 Aug for a Word paste; today's copy has no inline styles at all (0 `style=`, 0 Courier spans), so it matched nothing. A new Word paste with those "o" bullets would need a class instead of `:has()`.
- `assets/tailwind.css` rebuilt: exactly 1 rule fewer. `base.css`: 4 rules fewer, 1 selector changed.

**Checks.**
- Offline (real home HTML and CSS, apps off), computed style of every element: **0 differences on all 1,429 elements** at 390, 989, 990 and 1440, run twice, the same as the noise check of the old CSS against itself.
- Offline, one attribute change on a deep element: phone **64–146 ms → 1.4–1.6 ms**, desktop **53–61 ms → 2.0–2.4 ms** (CPU 4×).
- Live, main preview with all apps, CSS swapped in the browser, CPU 4× from the start, measured up to 10 s after load:

| | T7 + T16 | + B1 |
|---|---|---|
| Collection, phone (5 loads each): style recalc time | 8.6–9.7 s (median 9.0) | **3.5–3.7 s (median 3.5)** |
| Collection, phone: Total Blocking Time | 9.2–10.7 s (median 9.5) | **4.6–6.2 s (median 5.2)** |
| Collection, phone: all main-thread tasks | median 24.8 s | median 19.5 s |
| Collection, phone, traced: whole-page re-styles | 71 (8.4 s) | 19 (2.2 s) |
| PDP desktop (Cyrus, 1 load each): style recalc / TBT | 10.9 s / 10.1 s | **3.3 s / 5.1 s** |
| One attribute change after load | 81–139 ms | **0–7 ms** |
| PDP colour taps, INP | 72 / 32 ms | 56 / 48 ms |
| Burger tap, own processing (interleaved loads, 8 taps each) | median 45 ms | median 39 ms |

- The lab numbers are large because they include every app's start-up at 4× CPU. The drop is what counts.
- The 19 whole-page re-styles left are first paint, fonts and apps writing on `<html>`/`<body>`.
- Same everywhere: `html`/`body` height and overflow (phone: page height/visible; desktop: 900 px/hidden), the `.page-wrapper` scroll, menu open/close, colour switch.
- Real shoppers should feel it where the main thread is busy: the collection-card taps and cookie-banner taps above wait 140–165 ms for other work. Check Noibu one week after it ships.

## 24 Dec: T17 made on `main` (pushed 24 Dec)

A new speed run of `main` (home, collection and product on a phone, CPU 4×, one load each) showed one theme problem: a layout shift of 1.0 on all three pages (good is under 0.1).

**Cause: Rebuy's closed cart flashes over the page.**
- PERF-04 made our Rebuy styles (`spy-rebuy.css`) load after the first paint. It counted on Rebuy starting only after the window load event.
- Rebuy's app embed can now start earlier and draw its closed cart before those styles are on. Most likely since about 30 Nov, when Pandectes stopped holding Rebuy back (A6).
- Rebuy parks the closed cart just outside the screen. When our styles arrive, they pull it onto the screen and slide it out again, so an empty "Shopping Cart (0)" covers the phone for 0.2–0.4 s. On desktop it is the 375 px panel on the right.
- The live store does the same (24 Dec, phone home: shift 1.0).
- It depends on timing: 8 of 12 loads on this PC had the cart first. Most real visits do not see it: the p75 shift in the table below is 0–0.09.

**Fix (1 rule in `src/tailwind.css`, which is always on before the first paint):** the closed cart and its carousels stay out of sight until Rebuy opens the cart. Three comments that still said "Rebuy only starts on window load" are corrected (`snippets/stylesheets.liquid`, `src/rebuy.css`, `assets/spy-cart-handoff.js`).

**Checks** (spy-v2/main preview with all apps, `tailwind.css` swapped in the browser, 13 loads, no 403/429):

| Layout shift from the cart | Before | After |
|---|---|---|
| Phone 390, our styles held back on purpose | 1.0 | **0** |
| Tablet 768, same | 0.49 | **0** |
| Desktop 1440, same | 0.26 | **0** |
| Phone, CPU 4×, normal timing: home / collection / product (whole page) | 1.0 / 1.0 / 1.04 | **0.001 / 0 / 0** |

- In the normal-timing runs after the fix, the product page had the slow case by itself (cart drawn 7 s before our styles). Home and collection did not.
- The bag, the slide on closing, Add to cart and focus on the close button work the same with and without the rule. The open cart is pixel-identical at 390 and 1440.
- Seen on the way, not from this change: with a slowed phone, Klaviyo's popup can take the keyboard focus from the open cart about 1 s after it opens.

**Also checked, nothing to do:**
- The page asks for `rebuy.js` twice (app embed + Shopify's old script loader). Rebuy's own guard stops the second start.
- HTML size: 99 KB zipped on home, 118 KB on the collection, 115 KB on the product page. The backup cart drawer is 2.5 KB of that.

## How it was checked

| | |
|---|---|
| Field (real shoppers) | Noibu RUM, 27 Nov 00:00 – 4 Dec 21:00 UTC, p75 per page type and device. INP targets from Noibu's interaction attribution |
| Lab | Lighthouse 13.7, the same profiles as 4 Nov (mobile: Moto G Power, slow 4G, 4× CPU, simulated; desktop preset). First visit, no cookie choice, `noibu.com` blocked so the tests add no sessions |
| Lab pages planned | Home, `/collections/sunglasses`, PDP Discord, PDP Marauder Elite, `/cart`, `/search?q=discord`, 3 rounds each, both profiles |

**Limits (read before comparing numbers):**
- **Shopify's bot check stopped the lab test.** After 5 full page loads, from 21:42 UTC every request from this PC got a 403 "Verifying your connection" page (Cloudflare challenge), the home page too. I stopped there and did not try to get past it. So the lab numbers are **one run per page** (home + collection, both profiles, plus one extra mobile home run). There are no lab numbers for PDP, cart and search this time.
- The A/B checks of the fixes below were prepared but **not run** for the same reason.
- This PC tests from a Serbian IP. Pandectes and Shopify's privacy rules can differ by region, so the lab "first visit" may not match a US shopper's first visit.
- One Lighthouse run can differ by ±10 points from the next. Read the lab table as a direction, not exact points.

## Real shoppers (Noibu, p75)

Google's "good": LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.

| Page | Device | Page visits | LCP | INP | CLS | TTFB |
|---|---|---|---|---|---|---|
| Product | Phone | 85,466 | 0.68 s | 192 ms | 0 | 217 ms |
| Product | Desktop | 15,366 | 0.79 s | **312 ms** | 0 | 156 ms |
| Collection | Phone | 53,863 | 0.97 s | 176 ms | 0 | 318 ms |
| Collection | Desktop | 24,134 | 0.94 s | 112 ms | 0 | 189 ms |
| Home | Phone | 19,648 | 1.40 s | 128 ms | 0.09 | 416 ms |
| Home | Desktop | 7,924 | 1.70 s | 96 ms | 0.01 | 515 ms |
| Search | Phone | 3,474 | **2.83 s** | 112 ms | **0.70** | 119 ms |
| Search | Desktop | 820 | 2.16 s | 120 ms | **0.63** | 144 ms |
| Cart | Phone | 440 | 1.31 s | 96 ms | 0 | 592 ms |
| Cart | Desktop | 149 | 1.11 s | 96 ms | 0 | 511 ms |

Most product and collection visits come from inside the site with files already cached, which is why their LCP is under 1 s. Home on phones has CLS 0.09, just inside "good".

### Slowest taps (page visits whose worst tap took over 200 ms)

| Where | What was tapped | Slow visits | INP p75 | Where the time goes (median) | Whose code |
|---|---|---|---|---|---|
| Product | **Colour swatch** | **3,365** | 464 ms | **processing 224 ms**, input delay 2 ms | Theme: `assets/spy-colourway-switch.js` |
| Collection | Product card image | 1,009 + 379 | 528–548 ms | input delay 163–165 ms | Main thread busy with other work (mostly apps) |
| Any | Cookie banner (Pandectes) | 584 + 262 | 440–456 ms | input delay 141–150 ms | Main thread busy while the page and apps load |
| Collection | **"More results" button** | **544** | 360 ms | **processing 220 ms**, input delay 2 ms | Theme: `assets/paginated-list.js` |
| Any | Burger menu button | 226 + 174 | 408–424 ms | processing 173–180 ms | Theme: `blocks/spy-mega-menu.liquid` |
| Any | Rebuy search box (`#searchInput`) | 236 | 576 ms | input delay 127 ms + processing 159 ms | Rebuy |
| Product | Gallery image | 181 | 488 ms | input delay 124 ms | Main thread busy |

"Processing" means our own click code is slow. "Input delay" means something else was running when the shopper tapped.

## Lab: first visit, one run each

| Page | Mobile score | LCP | TBT | Desktop score | LCP | TBT |
|---|---|---|---|---|---|---|
| Home, 4 Dec | **51** (2nd run: 51) | **3.3 s** (2.9 s) | **6.0 s** (8.6 s) | **51** | 1.8 s | 678 ms |
| Home, 4 Nov (median) | 45 | 4.6 s | 463 ms | 75 | 2.1 s | 24 ms |
| Collection, 4 Dec | **49** | **3.4 s** | **5.1 s** | **43** | 2.3 s | **2.2 s** |
| Collection, 4 Nov (median) | 50 | 4.0 s | 1,554 ms | 68 | 2.8 s | 60 ms |

- CLS is ≈ 0 on both pages in the lab (the search jump is not in this set).
- **LCP is better** than on 4 Nov: the home hero is now an image (PERF-01) and the first collection cards load early (T1).
- **The main thread is much busier.** Style & layout is the biggest part (mobile home 8.6 s simulated; desktop 3.0–4.2 s, real time on this PC), then script.

### Where the main-thread time goes (mobile, simulated 4× slower CPU)

Transfer size / requests / JavaScript ms / all main-thread ms.

| Owner | Home | Collection | 4 Nov home (JS ms) |
|---|---|---|---|
| Page itself (style, layout, paint with no script on the stack) | — / — / 590 / **6,929** | — / — / 775 / **5,555** | — |
| **Rebuy** | **601 KB / 38 / 2,019 / 3,922** | 46 KB / 8 / 76 / 78 (still starting when the run ended) | 0 (held by Pandectes) |
| Shopify pixels (web pixel manager) | 155 KB / 8 / 971 / 1,934 | 154 KB / 8 / 826 / 1,271 | 200 |
| Theme JavaScript | 111 KB / 54 / 140 / **1,155** (`spy-slider.js`: 953) | 124 KB / 60 / 67 / 493 | 4 |
| accessiBe | 258 KB / 2 / 488 / 1,030 | 258 KB / 2 / 591 / 975 | 211 |
| Pandectes | 53 KB / 5 / 547 / 890 | 53 KB / 5 / 483 / 1,125 | 275 |
| Yotpo | 197 KB / 7 / 616 / 745 | 41 KB / 4 / 313 / 428 | 0 (held by Pandectes) |
| Shopify platform | 582 KB / 41 / 635 / 647 | 193 KB / 38 / 705 / 778 | 294 |
| Klaviyo | 182 KB / 24 / 340 / 407 | 182 KB / 24 / 215 / 298 | not in the runs |
| ExpertVoice | 22 KB / 4 / 217 / 225 | 23 KB / 4 / 76 / 79 | 86 |
| Impact | 29 KB / 3 / 198 / 214 | 29 KB / 3 / 117 / 123 | not in the runs |
| Brand Agents (Clarity) | 318 KB / 28 / 139 / 145 | 318 KB / 28 / 145 / 149 | 88 |

Longest single tasks on mobile home: Rebuy `global.js` 901 ms and 487 ms, `spy-slider.js` 467 ms, Rebuy Smart Search 451 ms, Shopify perf-kit 449 ms, accessiBe 396 ms, Rebuy Smart Cart 318 ms, `pandectes-rules.js` 293 ms.

## Fixes

### T. Theme code (I can do these; each one needs Goran's go before it is pushed)

| # | Finding | Evidence | Fix | Expected gain | Effort |
|---|---|---|---|---|---|
| T11 | **Colour-swatch tap holds the screen** | 3,365 slow visits, processing 224 ms. The pick is usually fetched on hover, so on the tap the whole product swap (parse + morph of every section + Yotpo refresh) runs inside the tap, before the screen can update | `assets/spy-colourway-switch.js:125` `switchTo()`: move the new outline on screen first (wait one frame), then swap. Run Yotpo's `refreshWidgets()` (line 165) one frame after the swap. No visual change | Desktop PDP INP from 312 ms toward "good". The swap takes as long as before, but the tap answers at once | S |
| T12 | **"More results" tap holds the screen** | 544 slow visits, processing 220 ms. The next page is prefetched, so parsing it and adding its cards runs inside the tap | `assets/paginated-list.js:403` `loadMore()`: let the busy state paint first (wait one frame), then add the cards. The button already dims while busy | INP of that tap from ~360 ms to near "good" | S |
| T13 | **`/search` jumps** | CLS p75 0.70 phone / 0.63 desktop. The results box holds only a small spinner, so the footer sits on screen until Rebuy mounts its results and pushes it down | `sections/search-header.liquid:141` `#rebuy-search-result-container`: add `min-h-screen` (Tailwind) so the footer starts below the screen | Search CLS from 0.7 to near 0 | S |
| T14 (done 21 Dec, pushed 24 Dec) | **Phone home hero downloads twice** | Lab: `…Mobile-800x1200-H1.jpg` fetched as `width=800` and `width=1000` (80 KB each, same 800 px file), both High priority at the start. The preload in `<head>` comes before `<meta name="viewport">`, so Chrome picks its size for a 980 px page | `layout/theme.liquid:31`: render `spy-lcp-preload` after `meta-tags` (line 56). Wait until the other session's uncommitted edits in that file are committed | −80 KB at the most critical moment on phone home. Small LCP gain on slow networks | S |
| T15 (done 21 Dec, pushed 24 Dec) | **Forced layouts while the page builds** | `spy-slider.js`: 200 ms of forced layout in the lab (953 ms main thread on mobile home). The loop copies are built and measured in `connectedCallback` (`assets/spy-slider.js:115`, `setLoop` line 175, `snapOf` line 195). `spy-quick-view.js:20` `void root.offsetWidth`: 47 ms at load for a closed dialog | Slider: build the loop copies and measure in one animation frame, or when the rail comes near the screen. Quick View: drop the reflow at load (same as T5 in the drawer) | Up to ~1 s less main-thread time on mobile home (simulated) | S–M |
| T16 (done 22 Dec, pushed 24 Dec) | **Burger menu opens slowly** | 400 slow visits, processing ~175 ms. Opening adds a class on `<html>`, which slides the whole page and locks scrolling (full page re-layout), and `focusFirst()` (`blocks/spy-mega-menu.liquid:318`) reads the layout of every menu link inside the tap | Needs a trace before choosing a fix. Moving the focus to the next frame alone would not cut INP | To be measured | M |
| T17 (done and pushed 24 Dec) | **Closed cart flashes while the page loads** | Layout shift 1.0 on phones when Rebuy draws its cart before `spy-rebuy.css` is on; same on live | 1 rule in `src/tailwind.css` keeps the closed cart out of sight until Rebuy opens it | Cart shift 1.0 → 0 in the slow case | S |

### A. Apps and admin settings (Goran / Sylvain decide; no theme code)

| # | Finding | Evidence | What to do |
|---|---|---|---|
| A6 | **Apps load before the cookie choice** | First visit with the banner unanswered: Rebuy 601 KB / 2.0 s JS, Yotpo 197 KB, Klaviyo 182 KB, Impact 29 KB on mobile home. On 4 Nov Pandectes held Rebuy and Yotpo back (Strict, custom rules for `rebuyengine.com` and `yotpo.com`). The 29 Sep decision was opt-in everywhere, like Blenders. Rebuy already loaded before consent on 30 Nov | Check Pandectes: policy (Strict?), geolocation, and the auto-blocker rules for Rebuy, Yotpo, Klaviyo and Impact. This is a privacy question first and the biggest speed item second. If it is region-based on purpose, note which regions |
| A1 (open since 4 Nov) | **Brand Agents embed** | 318 KB / 28 requests on every page | Theme editor → App embeds → Brand Agents off, if nobody uses the AI agent |
| A2 (open since 4 Nov) | **accessiBe** | 258 KB, 0.5–0.6 s JS on every phone page; it now does real work (licensed domain) | PM decision: keep, load on first interaction, or remove |
| A7 | **Rebuy's own code is slow** | Smart Search box INP p75 576 ms (real shoppers); `global.js` long tasks of 0.5–0.9 s (lab, simulated phone) | Ask Rebuy support whether Smart Search and Smart Cart can load on first use instead of on every page |

The busy main thread from apps is also why collection-card taps and cookie-banner taps have 140–165 ms of input delay. A6, A1 and A2 help those taps too.

### Still open from 4 Nov

- **T7** (render-blocking CSS split) and **T8** (Vimeo after load).
  - 21 Dec: T7 is done and checked on live pages (pushed to `main` 24 Dec). See "Theme fix 2, retry (21 Dec)" in `audit/performance-test-2026-11-04.md`.
  - T8 is done the same way (pushed 24 Dec): the video waits for the page to load only where a thumbnail is set. The Crosspoint hero still needs its Desktop/Mobile thumbnails.
- **B1** (style & layout): it is now the largest main-thread cost. A style-recalc trace (as on 4 Nov) should come before any CSS work.
  - 22 Dec: traced and done (pushed to `main` 24 Dec). See "22 Dec: B1 made on `main`" above: style recalc during load −60 % on phones, −70 % on the desktop PDP.

## Next steps

1. **T11–T13 were pushed to `main` on 11 Dec; T7, T8, T14, T15, T16, T17 and B1 on 24 Dec.** None is live yet. T16 needs T7; B1 and T17 do not. They go live with the next main → live copy, on Goran's go.
2. **Re-test when the bot check lets this PC back in** (or from another network): run the prepared A/B checks for T11, T12 and T13 against live, then the full Lighthouse suite at a slower pace.
3. **One week after the fixes ship**, the Noibu session checks: swatch and "More results" slow-tap counts, PDP desktop INP, search CLS.

## Raw data and scripts

In `C:\Users\ADMINI~1\AppData\Local\Temp\claude\bd5268b0c0427138\7409812a-10fa-45e9-826b-faf68a07b407\scratchpad\perf\` (scratchpads are wiped after about 9 days; copy them out to keep them):
- `runs/` (4 Lighthouse reports + `log.txt`), `smoke/` (1 extra mobile home run).
- `run-lh.mjs` (paced suite; stops on a challenge or after two bad runs), `analyze.mjs` (medians, cost per owner), `who.mjs`, `peek.mjs`.
- `swatch/inp-ab.cjs` + `live.js` / `patched.js` (T11 A/B), `swatch/more/more-ab.cjs` + `live.js` / `patched.js` (T12 A/B), `swatch/search-cls-ab.cjs` + `swatch/search-diag.cjs` (T13 A/B). Run on 7 Dec (results above).
- `..\fixes\verify-main.cjs` (`STEP=pdp|plp|search|empty`): the check of the `main` changes on the preview, with shots in `..\fixes\shots\`.
