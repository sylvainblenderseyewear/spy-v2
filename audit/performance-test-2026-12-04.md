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

## 7 Dec: T11–T13 made on `main` (not committed yet)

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
| T14 | **Phone home hero downloads twice** | Lab: `…Mobile-800x1200-H1.jpg` fetched as `width=800` and `width=1000` (80 KB each, same 800 px file), both High priority at the start. The preload in `<head>` comes before `<meta name="viewport">`, so Chrome picks its size for a 980 px page | `layout/theme.liquid:31`: render `spy-lcp-preload` after `meta-tags` (line 56). Wait until the other session's uncommitted edits in that file are committed | −80 KB at the most critical moment on phone home. Small LCP gain on slow networks | S |
| T15 | **Forced layouts while the page builds** | `spy-slider.js`: 200 ms of forced layout in the lab (953 ms main thread on mobile home). The loop copies are built and measured in `connectedCallback` (`assets/spy-slider.js:115`, `setLoop` line 175, `snapOf` line 195). `spy-quick-view.js:20` `void root.offsetWidth`: 47 ms at load for a closed dialog | Slider: build the loop copies and measure in one animation frame, or when the rail comes near the screen. Quick View: drop the reflow at load (same as T5 in the drawer) | Up to ~1 s less main-thread time on mobile home (simulated) | S–M |
| T16 | **Burger menu opens slowly** | 400 slow visits, processing ~175 ms. Opening adds a class on `<html>`, which slides the whole page and locks scrolling (full page re-layout), and `focusFirst()` (`blocks/spy-mega-menu.liquid:318`) reads the layout of every menu link inside the tap | Needs a trace before choosing a fix. Moving the focus to the next frame alone would not cut INP | To be measured | M |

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
- **B1** (style & layout): it is now the largest main-thread cost. A style-recalc trace (as on 4 Nov) should come before any CSS work.

## Next steps

1. **T11–T13 are made on `main` and checked, not committed** (7 Dec). Next: Goran's commit order, then a live push per file with his go and a backup. T14 waits until the other session's `layout/theme.liquid` work is committed. T15 can follow if he wants it.
2. **Re-test when the bot check lets this PC back in** (or from another network): run the prepared A/B checks for T11, T12 and T13 against live, then the full Lighthouse suite at a slower pace.
3. **One week after the fixes ship**, check Noibu: swatch and "More results" slow-tap counts, PDP desktop INP, search CLS.

## Raw data and scripts

In `C:\Users\ADMINI~1\AppData\Local\Temp\claude\bd5268b0c0427138\7409812a-10fa-45e9-826b-faf68a07b407\scratchpad\perf\` (scratchpads are wiped after about 9 days; copy them out to keep them):
- `runs/` (4 Lighthouse reports + `log.txt`), `smoke/` (1 extra mobile home run).
- `run-lh.mjs` (paced suite; stops on a challenge or after two bad runs), `analyze.mjs` (medians, cost per owner), `who.mjs`, `peek.mjs`.
- `swatch/inp-ab.cjs` + `live.js` / `patched.js` (T11 A/B), `swatch/more/more-ab.cjs` + `live.js` / `patched.js` (T12 A/B), `swatch/search-cls-ab.cjs` + `swatch/search-diag.cjs` (T13 A/B). Run on 7 Dec (results above).
- `..\fixes\verify-main.cjs` (`STEP=pdp|plp|search|empty`): the check of the `main` changes on the preview, with shots in `..\fixes\shots\`.
