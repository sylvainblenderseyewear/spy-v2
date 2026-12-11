# Noibu deep review, 7 Dec 2026

Scope: every active Noibu issue on www.spyoptic.com from 30 Nov to 7 Dec 2026, plus the 335 quiet ones.

- 7 Dec stops at about 16:46 UTC.
- Code references point to main at `cbc8dbc`.

Labels:

- **PROVEN**: seen in Noibu data or in our code.
- **LIKELY**: strong signs, but not proven.
- **GUESS**: needs a lookup (section 10).

"Visitors" is Noibu's count per issue per day, added up. One visitor can count in several issues.

## In short

- **Our 3–4 Dec fixes hold.** Five error families fell to zero: page transitions, the slider, recommendations, gallery zoom and quick size picks. The only exception is a few tabs that were already open before the push.
- **288 issues are active**, with 14,566 visitors in total.
  - Together they fell from 4,967 visitors on 30 Nov to 872 on 6 Dec.
  - Almost all are requests started by apps, trackers or Shopify.
  - The browser cuts them off when the shopper leaves the page, or the network drops.
  - Shoppers see nothing.
  - Section 3 shows each owner.
- **What shoppers can actually feel:**
  1. **Rebuy:** the free trucker hat re-adds itself in about 5–8 carts a day, and the −/+ taps on it do nothing.
  2. **Our theme:** on a weak signal, the collection "More results" button can stay busy until the page is reloaded.
  3. **ExpertVoice:** members who hit its error see no deal price on any product: all 254 deal lookups Noibu saw failed with 400 (lookup 4).
  4. **Microsoft:** the Brand Agents chat starts one page late for visitors who land from an ad link.
- **Theme fixes:** 7 small ones, ranked in section 4. None is urgent. The first two help shoppers; the rest remove error noise. All 7 were committed and pushed to main on 9 Dec (`1996b3b..4eecc1a`, one commit each) and tested again on the main preview. They went live on Dec 9, 4:52 PM PT (00:52 UTC on 10 Dec), together with the Clarity fix.
- **Check on Dec 10, 10:20 AM PT (18:20 UTC), 17.5 h after that push:**
  - The live files are still the pushed ones, and the "More results" test passes on live.
  - #211, #129, #357, #378, #386 and #75 have had no new occurrences. Most were rare anyway, so judge them after a week.
  - #68 ("Load failed", mostly iPhone Safari, mostly apps) still runs at about 20 a day. The fix only removed the theme's share.
  - #194 (Rebuy's 422) goes on. That is for the Rebuy ticket.
  - Noibu recorded the Clarity error (#644) only once, so the proof for that fix is the live test, not Noibu.
  - Nothing broke: none of the 7 new issues since the push (#652–#661) comes from a file we changed. They are apps, browser extensions or one-off network errors, each seen once. No error from the changed files has shown up since the push. (The first search for this, on Dec 10, was built wrong. It was redone on Dec 11 with the same result.)
- **7-day check of the 3 Dec fixes (Dec 10):** 17 of the 18 issues have had no occurrences since that push. #17 ("Skipping view transition") fell from about 2,000 a day (500–870 visitors) to 7 in the whole week (3 visitors).
- **Vendor tickets:** Rebuy, ExpertVoice, Microsoft (2) and accessiBe (optional). The texts are ready in section 5.
- **Decisions for Sylvain** are in section 6. The main one: keep Microsoft Brand Agents or switch it off.
- **Found on the way (section 7):**
  - impact.com calls a Heroku server on every page before consent. For signed-in shoppers the call includes their customer ID.
  - Many old SFCC links still end on the 404 page, some of them with the full category path.
- **Lookups, 7–8 Dec (answers in section 10):**
  - The free hat is oversold by 4, and the product keeps selling at 0 (decision 2).
  - Rebuy's cart 422s come in bursts after taps, often on the hat's "−". Brand Agents' cart writes are not the cause.
  - The `/events?cee=no` calls are the Meta Pixel's server gateway. They wait for the cookie choice.
  - 8 issues filed as ours belong to ExpertVoice. The unnamed app pixel is Noibu's own.

## 1. What I checked

- **Noibu data:**
  - Visitors per day for all 288 active issues.
  - All 335 quiet open issues.
  - About 40 sessions, read request by request, from 26 Nov to 7 Dec.
- **Theme code:** the code at HEAD for every issue that names a theme file.
- **Live scripts:** the live home, collection and product pages, plus the app and tracker scripts they load.
  - That is 3 page loads, with no consent given and Noibu blocked.
  - Plus a few static script files, and 4 redirect checks.
- **Limits:**
  - Noibu keeps no request or response bodies for most calls, so what a call sent is often inferred.
  - The Noibu connector is missing on this Claude account since the session moved to the desktop app. The lookups that need it are listed in section 10.

## 2. Our fixes on live: holding

Pushes to live:

- 3 Dec 20:55 UTC: page transitions, slider, recommendations and the types.add fix.
- 4 Dec 17:19 UTC: gallery zoom (#387).
- 4 Dec 19:58 UTC: quick size picks (#129).

Visitors per day:

| Family | Issues | 30 Nov–3 Dec | 4–7 Dec |
| --- | --- | --- | --- |
| Page transitions | #17 | 637, 549, 221, 178 | 1, 0, 0, 2 (old tabs) |
| Page transitions | #26, #114, #149, #200, #154, #311, #307 | up to 48 a day | 0 |
| Slider | #7, #50, #189 | up to 61 a day | 0 |
| Recommendations abort | #78 | 10–20 a day | 0 |
| Gallery zoom preload | #387 | 0–1 | 1 on 4 Dec (before the push), then 0 |
| Quick size picks | #129 | 0–1 | 0 (rare before, so weak proof) |

## 3. Active issues by owner

Together the active issues fell from 4,967 visitors on 30 Nov to 872 on 6 Dec.

- Most of that drop is Cyber Monday (30 Nov) traffic fading. The biggest fall came on 2 Dec, before our fixes went live.
- On top of that, our fixes removed the theme errors (section 2).

Visitors per day, all active issues:

| 30 Nov | 1 Dec | 2 Dec | 3 Dec | 4 Dec | 5 Dec | 6 Dec | 7 Dec (part) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 4,967 | 3,423 | 1,470 | 1,208 | 1,089 | 980 | 872 | 557 |

Active issues by owner:

| Owner | Issues | Visitors, 8 days | 5–7 Dec | What shoppers feel | Action |
| --- | --- | --- | --- | --- | --- |
| Microsoft Clarity: recording upload cut off (#13) | 5 | 4,348 | 867 | Nothing | Ignore; decision 3 |
| Our theme: fixed 3–4 Dec (#17 and others) | 15 | 1,970 | 2 | Gone | Mark fixed |
| Rebuy: cut-offs, self-cancelled searches, analytics | 33 | 1,695 | 356 | Nothing | Ignore; ticket for #19, #233, #131 |
| Shopify: telemetry, Web Vitals beacon, analytics batch, Shop sign-in | 34 | 1,336 | 223 | Shop one-tap prompt missing for some | Ignore; lookup for #33 |
| In-app browsers and extensions (#29 Facebook/Instagram autofill) | 25 | 1,116 | 181 | Nothing | Ignore |
| Ad trackers: Google Ads, Merchant Center, Meta | 40 | 952 | 185 | Nothing; visitors with blockers are not counted | Ignore |
| Microsoft Brand Agents (#1: 401 on ad landing pages) | 25 | 793 | 218 | Chat starts one page late | 2 tickets; decision 1 |
| Wonderment: order tracking (#108) | 1 | 586 | 1 | Quiet since 5 Dec | Ignore |
| Meta Pixel's server gateway: `/events?cee=no` on AWS + Google Cloud (#155, #156) | 10 | 441 | 143 | Nothing | Ignore |
| ExpertVoice (#20 cart polling, #81 deal lookup) | 6 | 347 | 47 | Members who hit #81 see no deal price | Ticket |
| Cart reads cut off (#3, #30, #80): ExpertVoice, apps and our `/cart.json` reads | 7 | 323 | 24 | Nothing | Ignore |
| Our theme: open (#68 "Load failed" 177, a mix of apps and ours; module loads; prefetches) | 48 | 246 | 76 | "More results" can stay busy | Fixes 1 and 3–5 |
| Cross-origin "Script error." (#16) | 1 | 204 | 41 | Unknown; occurrences fell from 74–163 a day (27 Nov–1 Dec) to 13–36, flat since 4 Dec | Ignore |
| Small apps: Klaviyo, Yotpo, impact.com, Pandectes, GovX | 13 | 97 | 21 | Klaviyo loses some iPhone events (#67) | Ignore |
| accessiBe | 13 | 54 | 3 | Nothing | Ignore; optional ticket |
| Rebuy: free-hat cart loop (#194, #75, #471) | 3 | 43 | 17 | Dead taps, and the hat comes back | Rebuy ticket + fix 2 |
| Network one-offs, no owner | 9 | 15 | 4 | Nothing | Ignore |
| **Total** | **288** | **14,566** | **2,409** | | |

Notes:

- **#13** has the right owner. In 3 sessions, every one of its 14+ errors lined up with a cancelled Clarity request within 0–63 ms. The theme sends no XHR requests at all. PROVEN.
- **#68** happens only in Safari and other WebKit browsers. It fires 0.03–0.8 s before the page visit ends, so the request is cut off by the shopper leaving (PROVEN). Safari keeps no URL or stack, so the split between owners is a GUESS.
- **#33** is Shopify's own analytics batch, rejected as too large. Our banner events are 100–300 bytes, far too small to cause it (PROVEN). Lookup 13: the 413s come 44–66 s into long page visits, never at load, so one view event per product card is LIKELY not the cause.
- **The `/events?cee=no` collector** posts to `fh-….on.aws` and then fails over to `….cloud.run`.
  - It waits for the cookie choice. In 4 sessions it ran only after the consent save (PROVEN, lookup 18).
  - The Meta Pixel starts it (`fbevents.js`, run by an app pixel, LIKELY the Facebook & Instagram app). PROVEN by the stack frames (lookups 17 and 18). The host is LIKELY Meta's Conversions API Gateway.
- **Moved after the lookups (8 Dec):** #375, #555, #599 and #618 are Clarity uploads, not Brand Agents. #157 and 7 issues filed under our theme belong to ExpertVoice. The counts in this table are from 7 Dec and were not redone; section 8 has the new lists.

## 4. Theme fixes (ranked)

Every item below is PROVEN by reading the code, unless it says otherwise.

### 1. "More results" stays busy after a failed fetch

- **File:** `assets/paginated-list.js`, `#fetchPage` (HEAD line 173) and `connectedCallback` (line 71).
- **What happens:**
  - A tap on "More results" waits for the next page.
  - If that fetch fails, for example on a weak signal, `resolvePromise()` never runs.
  - The button keeps `aria-busy` and does nothing until the page is reloaded.
  - The same failure is logged as an unhandled "Load failed". That is our share of #68 on collection and search pages, and #357.
- **Change:**
  - Wrap `await this.#fetchSpecificPage(...)` in `try { … } catch {} finally { resolvePromise(); }`.
  - Add `.catch(() => {})` to `this.#backfillPreviousPages()`.
  - After that, the next tap simply tries again.
- **Note:** this file already holds the uncommitted T12 speed fix, which is waiting for a commit order. Commit only our hunk, or commit both together once T12 is approved.
- **Status: DONE on main 7 Dec, not committed.**
- **Test:** on the main preview, the working-tree file was served in place. Page 2 failed first, then worked.

  | Version | Button after the failure | Tap after recovery | Unhandled errors |
  | --- | --- | --- | --- |
  | HEAD | Stuck busy | Did nothing (22 cards) | 2 |
  | Fixed, 1440 | Free | Page 2 loaded (22 → 30 cards, next link → page 3) | 0 |
  | Fixed, 390 tap | Free | Same as 1440 | 0 |

### 2. Hide −/+ on Rebuy gift lines

- **File:** `src/rebuy.css`, next to the "Gift lines have no stepper" rule (line 720). Then run `npm run build:css`.
- **Why:**
  - On the live cart, the free hat line shows a quantity stepper.
  - Shoppers tap it during Rebuy's re-add loop and get 400 errors (#75).
  - Hiding the stepper stops the dead taps. It does not stop the loop, which needs Rebuy.
- **Status: DONE on main 7 Dec, not committed.**
  - The rule is in `src/rebuy.css`.
  - `assets/spy-rebuy.css` was rebuilt: +1 rule against HEAD, nothing else.
  - Its earlier "modified" state was only line endings.
- **Class, PROVEN on the main preview:**
  - Rebuy added the hat as a $0 line with the properties `_source: Rebuy`, `_widget_id: 322805` and `_attribution: Rebuy Gift with Purchase`.
  - Rebuy turns each property into a class. That gives `property-value-rebuy-gift-with-purchase`.
  - Rebuy's own code hides −/+ only for its "Tiered Progress Bar" gifts, so gift-widget gifts keep it.
- **Test:** the new CSS was served in place.
  - At 1440, 768 and 390, the hat line's −/+ is hidden. The sunglasses line keeps it.
  - 0 console errors.

### 3. Product page: a failed variant fetch is thrown again

- **File:** `assets/product-form.js:897`.
- **What happens:**
  - The variant-change handler throws every error again, unless it is an abort.
  - `variant-picker.js:413–419` already logs the error.
  - So throwing it again only adds an unhandled "Load failed": the product-page share of #68.
- **Change, as done:**
  - The handler now catches the event promise itself: `await event.promise.catch(() => ({ detail: null }))`. A failed or cut-off pick just stops. The picker already logs it, so there is no second log.
  - The abort-only `catch` from `cbc8dbc` is gone. Nothing is left for it to catch.
  - Both `this.#refreshCart().then(...)` calls got `.catch(() => {})`. They read `/cart.json` and had no catch.
- **Status: DONE on main 7 Dec, not committed.**

### 4. Filter prefetch and filter render

- **File:** `assets/facets.js:363`, plus `#dispatchSearchUpdateEvent` and `#dispatchCollectionUpdateEvent`.
- **What happens:**
  - `sectionRenderer.getSectionHTML(...)` in the prefetch has no catch, and `getSectionHTML` does not catch errors itself.
  - Found while testing: a failed filter render also rejects the event promise. Often nobody listens to it, so it ends up unhandled.
- **Change, as done:** `.catch(() => {})` on the prefetch, and `deferredPromise.promise.catch(() => {})` in both dispatch methods.
- **Notes:**
  - The prefetch runs only on checkbox-list filters. The store has none today (no Search & Discovery: only Category links and Price), so that line could not be reached in the test.
  - With view transitions (most desktop Chrome), `startViewTransition` already swallows a failed render. The error shows on the plain path: reduced motion, low-power phones (2 cores or 2 GB or less), Meta in-app browsers, and browsers without view transitions.
- **Status: DONE on main 7 Dec, not committed.**

### 5. Search modal

- **File:** `assets/predictive-search.js:277–312`. This is stock Horizon code.
- **What happens:**
  - A newer keystroke rejects the old search promise with "Fetch aborted by user" (#211, 5 visitors).
  - A real network error is thrown again at line 312.
- **Change, as done:** add `deferredPromise.promise.catch(() => {})` and remove the second throw. Listeners still get the error through the promise, as in stock.
- **Status: DONE on main 7 Dec, not committed.**

### 6. Gallery zoom before it is ready

- **File:** `assets/media-gallery.js:73`, `zoom()`.
- **What happens:**
  - A tap before `zoom-dialog` is defined throws "zoomDialogComponent?.open is not a function".
  - This is #386: 1 visitor, 27 Nov, Android Chrome. It is the same family as #387.
- **Change, as done:** if `zoom-dialog` is not defined yet, wait for `customElements.whenDefined('zoom-dialog')`, then open. The early tap is no longer lost. A normal tap opens at once, as before.
- **Status: DONE on main 7 Dec, not committed.**

### 7. Theme cart drawer error text

- **File:** `assets/component-cart-items.js:328`, `#handleCartError`. This is stock Horizon code.
- **What happens:**
  - When `quantitySelectors` is missing, `[line - 1]` throws, so the error text never shows.
  - This is #378: 1 visitor, 26 Nov.
  - The theme drawer is only Rebuy's fallback.
- **Change, as done:** `this.refs.quantitySelectors?.[line - 1]`, no throw when the quantity input or the error box is missing, and the error event still goes out.
- **Known gap (stock Horizon, not changed):** on a failed remove, the row is already gone, so the message has no row to show in. The item stays in the cart and comes back on reload. Why live got a 422 is unknown: the payloads were pruned.
- **Status: DONE on main 7 Dec, not committed.**

### Tests for fixes 3–7

On the main preview, the working-tree files were served in place of the HEAD copies. Unhandled errors and `console.error` calls were counted per step. Noibu turns both into issues.

Product page: `/products/spy-neutron-mips-matte-black-snow-helmet`. Zoom is on. Rebuy was blocked, so the theme drawer ran.

| Case | HEAD | Fixed |
| --- | --- | --- |
| Size fetch fails (fix 3) | 1 unhandled "Failed to fetch", plus the picker's own log | Only the picker's own log. The next pick works. |
| Cart event, cart read fails (fix 3) | 1 unhandled "Failed to fetch" | 0 |
| Zoom tap before the script is ready (fix 6) | `console.error` "this.refs.zoomDialogComponent?.open is not a function" (#386). The tap is lost. | 0. Zoom opens once the script is ready. |
| Normal zoom tap (fix 6) | Opens | Opens |
| Drawer remove gets a 422, read-only quantity like live (fix 7) | `console.error` "Cannot read properties of undefined (reading '0')". The error event carries that TypeError. | 0. The error event carries the server message. |

Collection page: `/collections/sunglasses`. Reduced motion was on, so the plain path ran. Rebuy was blocked, so the theme search box opened.

| Case | HEAD | Fixed |
| --- | --- | --- |
| Price filter render fails (fix 4) | 1 unhandled "Failed to fetch" | 0. The next filter works (`filter.v.price.lte=100`). |
| Slow search replaced by a newer keystroke (fix 5) | 1 unhandled "Fetch aborted by user" (#211) | 0 |
| Search fetch fails (fix 5) | 2 unhandled "Failed to fetch" | 0 |
| Normal search after that (fix 5) | 6 results | 6 results |

### What to expect

- Fixes 1, 3, 4 and 5 remove our share of "Load failed" (#68).
- Fix 5 also removes #211, fix 6 removes #386 and fix 7 removes #378.
- Most of #68 is LIKELY third-party, so it will drop only partly. Lookup 12: its page mix matches all traffic, and 7 of 10 samples fired as the page closed.
- For 5 days after the push, compare #68 with #13, which is a proxy for iPhone traffic.

### Not code yet: these need a decision first (section 6)

- Shop sign-in on hover (#4).
- The gift widget in `layout/theme.liquid:367`.
- The Brand Agents app embed.

## 5. Vendor tickets (ready to send)

Noibu session IDs are left out on purpose, because vendors cannot open them.

**Rebuy (one ticket):**

> Store www.spyoptic.com.
>
> 1. Gift widget 322805 + Smart Cart: since the free trucker hat went live on 2 Dec, some carts loop add.js → update.js about every 2 s, and Smart Cart refetches its widgets (325521, 325522, 325527–325530, 333575) after each call. One update.js in a burst returns 422, 10–210 s after the page loads and after a tap, never on the page-load cart write; in 3 of 8 cases the loop goes on after it. −/+ taps then get 400 from change.js (stale line keys). About 5–8 carts a day, more on 6–7 Dec. The 422s started on 19 Nov, before the hat, but the hat adds bursts and taps on its "−". Why is the gift re-added? Should the widget div in our theme layout stay, or should Smart Cart manage the gift alone? Why do gift lines show a quantity stepper?
> 2. POST /api/v2/analytics/event/bulk sometimes returns 400, and the next batch gets 200. About 1–2 a day, often right after a tap on a product tile, still on 8 Dec. Why is the batch rejected?
> 3. "Failed to enrich product <id>" on iPhone since 18 Nov, for several products, including the gift hat (15518435705139) and Montana Soft Matte Black (15480419156275). Both are active, and no failed request is visible. Which call does enrich make, and why does it fail?
> 4. Analytics calls are cut off when shoppers leave the page, and replaced Smart Search calls are logged as errors. Can you use fetch keepalive or sendBeacon, and stop logging cancelled calls?

**ExpertVoice:**

> Store www.spyoptic.com, app script expertvoice-70.
>
> 1. The deal lookup on your price endpoint (productId + dealId) returned 400 on all 254 calls we can see: 91 productIds, mostly dealId 1617045881139 (for example productId 10396571566387). We saw no 200. Do members get their deal price at all? Why 400?
> 2. expertvoice-toggle-price-block.js line 1226: the 3-second timer aborts GET /cart.js with no reason, so every slow cart answer becomes an error (mostly Android). Each failure retries 4 times, and a failed read never settles, so the hidden-banner recheck repeats it up to 5 times: about 24 aborted reads per product page on a slow line. Please settle after a failed read the same way as after "no deal", and use a longer timeout.

The `/products/<last URL part>.json` lookups on home and collection pages (#157 and 7 more) stopped with version 70 around 4 Dec, so they are not in the ticket.

**Microsoft 1 (Brand Agents 401):**

> Store www.spyoptic.com, Brand Agents app embed. GET /a/msba/api/config/read returns 401 for about 680 visitors in 8 days, mostly iPhone Safari, nearly always on the landing page when the URL has tracking parameters (gclid, fbclid, AvantLink, Shop app links). The same browser gets 200 a few seconds later on a page without parameters (example: 401 at 2026-12-07 13:09:31 UTC, 200 at 13:09:36 UTC; we can share the client ID). Why does your backend reject these app-proxy calls? We also saw 429s on 18 Nov and 30 Nov–1 Dec.

**Microsoft 2 (cart writes):**

> Since your release around 2026-12-04 22:30 UTC (chunk-cart-service-*.js; we see the builds BQK8YrXW and KBBm0App), the widget writes the cart attribute _agentClientInfo with POST /cart/update.js on every page load, up to 3–4 times, even when the shopper never opens the chat. On slow mobile lines it aborts after about 12 s and retries (one call took 83 s). What is the attribute for? Can you write it once, after the shopper engages, without abort-and-retry?

**Microsoft 3 (Clarity consent, found 9 Dec):**

> Store www.spyoptic.com, Microsoft Clarity app embed (clarity_js). Between 7 and 9 Dec 2026 the block started calling `Shopify.loadFeatures([{ name: "consent-tracking-api", version: "1.0" }])`. Shopify keeps the first version a page asks for, and the theme, Pandectes, impact.com, Rebuy and your own Brand Agent all ask for 0.1 earlier on the page. So your call gets "consent-tracking-api@1.0 has already been loaded at version 0.1". It then logs `console.error("Error loading Shopify features:")` on every page and never sends `consentv2`, so Clarity can't read a cookie choice saved on an earlier page. Only a choice made on the page reaches Clarity, through your `visitorConsentCollected` listener. The 0.1 API has both functions your callback uses (`marketingAllowed`, `analyticsProcessingAllowed`). Please ask for 0.1, or on this error ask again for the version in use.

Until Microsoft fixes this, the theme works around it: `snippets/spy-consent-api-fix.liquid`, committed as `fc85d3e`, pushed to main on 9 Dec, and live since Dec 9, 4:51 PM PT (00:51 UTC on 10 Dec). On a version-only clash it asks again for the version in use. Tested on the live page in a test browser, then on the spy-v2/main preview: no error, Clarity gets the cookie choice at page load, and all 8 consent requests (theme ×2, impact.com, Pandectes, Brand Agent, Rebuy, Clarity, and the fix's own retry) get "ok".

**accessiBe (optional):**

> app.js on www.spyoptic.com throws "Blocked a frame … cross-origin frame" on iOS Safari and "Invalid value used as weak map key" on Chrome/Windows (about 25 visitors in 8 days). Please guard these.

## 6. Decisions for Sylvain

### 1. Microsoft Brand Agents

The proposal: keep it for now, send both tickets, and review it in 2 weeks (around 21 Dec).

- **Cart notes:**
  - Since about 4 Dec 22:30 UTC, it adds a hidden note to every visitor's cart. The note holds IDs only, no personal data.
  - It does this with 1–4 extra cart saves per page, even when nobody opens the chat.
  - Each save makes Rebuy refresh its cart widgets.
- **Errors:**
  - About 700 visitors in 8 days hit a widget error, mostly the 401 on the first page on iPhone.
  - Nothing breaks, and these visitors still buy.
- **It does NOT explain the rise of Rebuy's cart 422s on 6–7 Dec (#194).** In the sampled carts, its saves all returned 200. Lookup 1 confirms it: in 13 sessions the page-load saves all returned 200, and the 422s came later, after taps.
- **7 Dec (lookup 9):** about 85 visitors hit a Brand Agents error, and about 355 a Clarity upload error.
- **Switch it off if any of these happen:**
  - Microsoft does not fix the 401.
  - Clarity's Brand Agents report shows few chats or few assisted orders.
  - The cart saves turn out to hurt add-to-cart.
- **How to switch it off:** Online Store → Themes → Customize → App embeds → turn off "Brand Agents". Clarity recordings are a separate switch and stay on.

### 2. Rebuy free hat

- **Check:** the rules of gift widget 322805, and the hat's stock.
- **Widget settings, read from the page on 7 Dec:**
  - `allow_remove: false`. A hat that gets removed, for example with "−" down to 0, is added straight back. That is the loop.
  - `allow_gifts_without_purchase: false`.
  - Theme fix 2 hides the "−".
- **The rise on 6–7 Dec:** from 1.5% to 5.9% of carts with the hat. Low stock was a guess; see the stock below.
- **Stock, read from the Admin API on 7 Dec at 22:50 UTC (PROVEN):**
  - "Orange Camo Trucker Hat" (SKU YMCLO096001) has the policy "continue selling when out of stock".
  - At SFN - Flexport: 151 on hand, 155 committed to orders, so −4 available. No stock is incoming.
  - So the hat is already oversold by 4, and the promo keeps adding it. Fulfilment will be short unless stock arrives.
  - With that policy, Shopify never blocks the hat in a cart. So stock does not explain the 422s (LIKELY).
  - A draft product, "SPY Foam Trucker GWP26", has the same SKU, with "deny" and 0 stock.
  - Decision for Sylvain: add stock, end the promo, or let Rebuy stop at 0. Changing the product is not a theme job.
- **Taps (lookup 2):** on 6–7 Dec, 62% of the page visits with a 422 include a tap on the hat's "−", and 92% a tap on the cart's close button. Fix 2 hides the "−". The 422s started on 19 Nov, before the hat.
- **No sign of lost orders:** 33% of carts that loop still check out, against 15% of other carts with the hat.

### 3. Clarity and Noibu both record sessions

- #13 is Noibu's biggest issue: 4,337 visitors. It is Clarity's recording upload, cut off on iPhone, and it is only noise.
- Running two session recorders adds page weight.
- Keep both, or drop one?

### 4. Rebuy #131: dropped

- 15518435705139 is the active free hat, and the error names other products too (lookup 6).
- Nothing to decide. It stays in the Rebuy ticket.

### 5. Sold-out moto add-ons (#284)

- Should Rebuy's "hide out-of-stock" setting be on for the moto add-ons widget?
- 4 visitors tapped a sold-out add-on. All 4 still bought.

### 6. Optional: Shop sign-in on hover

- Load Shop sign-in (behind the account icon) only on the first hover or focus.
- Gains: fewer #4 errors and about 90 fewer requests per desktop page.
- Cost: the Shop one-tap prompt shows later.

### 7. #33: Shopify analytics batch too large (413)

- Lookup 13: Noibu keeps no size or event names for these calls. The 413s come 44–66 s into long page visits, never at load. So product-card view events are LIKELY not the cause.
- Next step (Goran, about 5 minutes): in Chrome DevTools, open a collection page, wait 60 s or more, filter Network by `monorail`, and read the failing request's size and event names.
- The owner is Shopify. Nothing to decide until then.

## 7. Found on the way: privacy and setup

1. **impact.com runs before consent.**
   - Its app embed (impact.com UTT) has an inline script. On every page it calls `saasler-impact.herokuapp.com/api/v1/advocate_widget_jwt?customer_id=…&shop_url=…`.
   - For signed-in shoppers, that URL carries their Shopify customer ID.
   - UTT, `spyoptic.pxf.io` and `www.ojrq.net` also fire before any cookie choice. PROVEN: seen in 3 no-consent page loads, and in the code.
   - The 4 Dec speed check already listed impact.com among the apps that load before consent. The customer-ID detail is new.
   - Next step: the PM decides against the California bar. Then add a Pandectes blocker rule, or ask impact.com.
2. **Clarity's app pixel and Brand Agents still load before consent.** This has been known since 22 Oct and 5 Nov, and nothing has changed.
3. **App pixel 2907373875** (apiClientId 145825267713) is **NoibuPixel**, Noibu's own app pixel. PROVEN: the Admin API names app 145825267713 "NoibuPixel" by Noibu (7 Dec).
   - It waits for Analytics consent, which is fine.
   - It asks for customer email and name, and for advanced DOM events. That is Noibu's session data, so it is covered by whatever agreement Sylvain has with Noibu.
4. **App pixel 2948825395** is LIKELY Shopify Collabs (it calls `api.dttrk.com`). It waits for consent.
5. **AvantLink's cart script writes `/cart/update.js` when the URL has `?avad=`.** That makes three apps that write to the cart: Rebuy, Brand Agents and AvantLink (AvantLink only on its own links).
6. **Many old SFCC URLs return 404.**
   - Example without a category folder: `/us/lil-galactic-mips-60382.html`, seen once in Noibu on 1 Dec.
   - Some URLs with the full path redirect. `/us/sunglasses/` and `/us/sunglasses/cyrus-switch-257654.html` both return 301 (checked 7 Dec).
   - Others don't: `/us/sunglasses/womens-sunglasses/surf-cat-295547.html` and `/us/cart` both return 404 (checked 8 Dec). Noibu also shows old `/gb/…` product links from Google, and `/us/%C2%A0`, landing on the 404 page.
   - `/us/snow-helmets/galactic-mips-74013.html` redirects to the helmets collection, not to the product.
   - `audit/redirect-urls.csv` still says "Pending" on every row, so the file is out of date.
7. **One agent claim was dropped.** It said Blenders' GTM container GTM-P72P2B2 is set up for SPY.
   - That container is not on spyoptic.com: 0 hits in 3 live page loads.
   - SPY's Google tags come from the Google & YouTube app (AW-969960495, GTM-KZG9T878) and the SPY GA4 pixel.

## 8. Safe to ignore in Noibu

These issues need no action in Noibu. Mark them as noise or ignore them. The visitor counts are in section 3.

| Owner | Issues |
| --- | --- |
| Microsoft Clarity | #13, #304, #375, #555, #599, #618, #617 |
| Microsoft Brand Agents | #28, #151, #225, #597, #598, #600, #603, #604, #609, #613, #72, #203, #249, #177, #228–#230, #601, #610, #611, #602, #306, the 18 Nov 429s (#92–#106, #132–#134, #141) |
| Rebuy | #5, #34, #57, #245, #46, #15, #24, #53, #79, #31, #25, #35, #27, #40, #48, #261, #43, #44, #176, #222, #396, #145, #286, #301, #571, #577, #187, #557, #592, #284, #121 |
| ExpertVoice | #20, #143, #110, #81, #185, #258, #157, #389, #415, #558, #568, #587, #589, #595 (after the ticket is sent) |
| Cart reads | #3, #30, #80, #135, #150, #152, #174, #593 |
| Shopify | #9, #36, #109, #65, #181, #223, #61, #64, #56, #158, #605, #115, #608, #91, #182, #71, #270, #73, #69, #22, #11, #559, #130, #584, #585, #118, #612, #125 |
| Ad trackers | #23, #37, #49, #6, #41, #112, #83, #84, #116, #85, #86, #77, #137, #87, #313, #89, #88, #136, #139, #260, #32, #42, #291, #188, #170, #164, #297, #340, #345, #212, #400; Meta's `/events` gateway: #155, #156, #159, #161, #162, #163, #192, #195, #282, #338 |
| In-app browsers, extensions, old browsers | #29, #283, #76, #607, #574, #578, #324, #616, #208, #552, #310, #588, #590, #314, #333, #300, #395, #330, #615, #614, #244, #60, #573, #209, #287, #502, #507, #518 |
| Small apps | #66, #596, #67, #490, #2, #346, #90, #70, #495, #575, #576, #572, #108 (Wonderment), #160 (Klaviyo), #178 (Ahrefs) |
| accessiBe | #51, #62, #335, #117, #298, #262, #45, #147, #583, #123, #126, #186, #213 |
| No owner, recurring | #16 (about 140 sessions a week, mostly iPhone) |
| No owner, one-offs | #216, #179, #567, #566, #483 |
| Our theme files (network, or already handled) | #153, #165, #122, #561, #562–#565, #570, #594, #204, #205, #448, #449, #416, #418, #420, #423, #424, #426, #428, #438, #444, #446, #619–#623, #580–#582; #581 (watch) |

**Mark as fixed (not noise):**

- #17, #26, #114, #149, #200, #154, #311, #307, #7, #50, #189, #78, #387, #129, #296.
- Quiet ones from the same families: #540, #169, #191, #407, #339, #124, #331, #332, #344.

**Keep open:**

- **Until the vendor replies:** #1, #606, #19, #233, #131, #194, #75, #471.
- **Until our fixes ship:** #68, #357, #211, #386, #378.
- **Until the DevTools check (decision 7):** #33.
- **Until decision 6 (Shop sign-in):** #4. It is desktop only: Chrome, Edge and Safari, never Firefox.

## 9. Quiet issues (open, not seen since 30 Nov): 335

| Group | Count |
| --- | --- |
| Network cut-offs / aborted requests | 137 |
| Microsoft Brand Agents / Clarity (16 of them = file-load 429s on 18 Nov) | 42 |
| One-offs: in-app browsers, extensions, bot-check page | 41 |
| Old browsers that can't load our modules (`@theme/...`) | 27 |
| Shopify (monorail, launch-day 409s) | 17 |
| Rebuy | 14 |
| Trackers | 14 |
| Our theme files | 11 |
| Yotpo | 10 |
| Others: accessiBe 6, old store locator 6, Pandectes 5, ExpertVoice 3, Klaviyo 1, our own launch test 1 | 22 |

- **Our theme-file issues:**
  - Most belong to the families fixed on 3–4 Dec:
    - slider #540;
    - utilities #169;
    - recommendations #191, #407 and #339;
    - variant-picker aborts #124, #331, #332 and #344.
  - Two are new: #386 and #378 (fixes 6 and 7 in section 4).
- **Launch-day leftovers (17–18 Nov):**
  - 409 errors on /cart.js, /cart.json, /api/collect and the Brand Agents app proxy.
  - #128: a Playwright error from our own launch tests.
  - Old Stockist and Google Maps errors on /pages/store-locator (#52, #54, #39).
- **Black Friday leftovers:**
  - 429 errors on /cart.js and /cart.json (#397, #403, 27 Nov).
  - A 502 error on /cart.js (#294, 26 Nov).
  - Shopify limited cart reads at the peak, and apps that poll /cart.js add to the load.

## 10. Open lookups

### In Noibu

The Noibu connector works again (7 Dec evening). Answers are at the end of this section. Read only error codes and timings. Never copy request bodies, emails or phone numbers.

1. **#194:** look at the other 6 sessions from 6–7 Dec.
   - Is the 422 the page-load write, or a later Rebuy burst?
   - Do #597, #600 or #606 appear in them?
2. **#194 rise:** compare clicked selectors for 3–5 Dec with 6–7 Dec.
3. **#602, #306:** find the owner. A `chunk-cart-service` frame would mean Brand Agents.
4. **#81:** list the distinct productIds that get the 400.
5. **#160:** read the Klaviyo response code only.
6. **#131:** find the request that failed just before the error.
7. **#233:** find which Rebuy call got the 400.
8. **#15 and #46:** read one sample each to confirm the self-cancel and page-leave patterns.
9. **Microsoft, 7 Dec:** count distinct visitors over the 27 Brand Agents and Clarity issues.
10. **#51 and #62:** confirm the top frame is accessiBe's `app.js`.
11. **/search fallback:** in #5 sessions on /search, is the next page the same search with `type=product`? That would be our fallback reload.
12. **#68:**
    - Find the page type for about 30 errors and compare it with #13.
    - In 10 sessions, list the other errors within ±50 ms.
13. **#33:** in 2 sessions, find the size of the rejected batch, its event names and counts, and the page.
14. **#4:** split it by browser.
15. **#157:** list the requests in the 2 s before the 404.
16. **#287 and #518:** find the browser versions.
17. **#195 and #192 (Firefox):** read the frames below Rebuy's fetch wrapper. They should name the `/events` caller.
18. **#155:** in 2–3 sessions, does `/events?cee=no` only appear after the consent save?
19. **#29, #16, #590:** get the top browsers, systems and pages.
20. **#617, #125, #121, #178:** read the frames or the HTTP log at the error time.

### Outside Noibu

21. **Name the `/events?cee=no` collector.** Use normal Chrome with a US connection and accept cookies. In DevTools → Network, filter by `cee=` and read the Initiator. Or open Meta Events Manager → pixel 1533321731910531 → Settings → Gateway. This needs a consent click, so do it with Goran's OK.
22. **Name app pixel 2907373875** (apiClientId 145825267713). Go to Shopify admin → Settings → Customer events.
23. **Free hat stock:** look at the hat's inventory history in admin. Read only.
24. **ExpertVoice #20:** read the app script near line 1226 to see what triggers the abort.

### Answers, 7 Dec evening

Lookups 1–20 were read through the Noibu connector on 7–8 Dec. The samples are small: 1–13 sessions per issue. Lookups 22 and 23 came from the Shopify Admin API (read only), and 24 from the app's public script.

**1. #194: the page-load write, or a later burst? A later burst. PROVEN (7 sessions, 6–7 Dec).**

- The page-load cart write (POST /cart/update.js, 0.3–2.8 s after load) returned 200 on every page.
- The 422 came 10–210 s after the page loaded, after taps. In 3 of 8 cases it sits inside the add.js → update.js loop, which goes on after it.
- #597, #600 and #606 are in none of the 13 sessions read.
- Noibu keeps no 422 message text, because the cart URLs are not on its body allowlist. So the hat's stock can't be tied to the 422.

**2. #194 rise: did the trigger change? The taps did. LIKELY.**

- On 6–7 Dec, 62% of the page visits with a 422 include a tap on the hat's "−". 92% include a tap on the cart's close button (41–60% before).
- Taps on the cart icon fell from 72% to 46%.
- #194 is not new: 61 errors on 25 Nov–1 Dec, 0–3 a day on 2–5 Dec, then 5 and 9 on 6–7 Dec.
- Fix 2 stops the dead "−" taps, but not the 422.

**3. #602 and #306: Microsoft Brand Agents. PROVEN for 7 Dec.**

- Both fail inside `chunk-cart-service-BQK8YrXW.js` while it calls /cart/update.js ("Failed to fetch").
- #606 names another build, `chunk-cart-service-KBBm0App.js`.
- #306's older sessions (24 and 30 Nov) came before that release and were other noise.

**4. #81: which products get the 400? Every one Noibu saw. PROVEN for the sample.**

- 254 deal lookups for 91 productIds, every one 400. No 200 anywhere. Product pages only.
- Most use dealId 1617045881139; 5 calls use another deal. Why it fails is not in Noibu.
- Members who never hit the error don't show up in Noibu, so how many members are affected is unknown.

**5. #160: Klaviyo. PROVEN.**

- HTTP 400 on `a.klaviyo.com/client/otp-verify` during mobile sign-ups: LIKELY a rejected one-time code. 12 visitors in 8 days. Ignore.

**6. #131: no failed request is recorded. PROVEN.**

- "Failed to enrich product <id>" comes from Rebuy's own script, on iPhone, since 18 Nov.
- It names several products: the free hat (15518435705139, active since 30 Nov) and Montana Soft Matte Black (15480419156275, active). Decision 4 is dropped.

**7. #233: Rebuy's analytics batch. PROVEN.**

- POST `rebuyengine.com/api/v2/analytics/event/bulk` gets 400, and the next batch gets 200.
- #233 is Rebuy's console line for the request in #19. About 1–2 a day, still seen on 8 Dec.

**8. #15 and #46: #15 PROVEN, #46 LIKELY.**

- #15: Rebuy cancels its own older search when a newer one starts (3 of 3).
- #46: Safari cancels a Rebuy file download as the shopper leaves, or on a slow line (4 of 5 at page leave).

**9. Microsoft on 7 Dec: about 422 visitors. PROVEN.**

- Clarity about 355, Brand Agents about 85, and about 17 sessions in both.
- #375, #555, #599 and #618 are Clarity uploads (`400 *.clarity.ms/collect`), not Brand Agents. Section 8 is fixed.

**10. #51 and #62: accessiBe. PROVEN.**

- #51's top frame is `acsbapp.com/apps/app/dist/js/app.js`. #62's top frame is the browser's `WeakMap.set`, called from the same file.

**11. Does #5 on /search lead to our fallback reload? No. NOT FOUND in 9 sessions.**

- After a /search page with #5, the next page is a product 80% of the time. The idea is dropped.

**12. #68: spread like all traffic. PROVEN for the page mix, LIKELY for the cause.**

- Page mix: product 43%, collection 30%, home 14%. That matches #13's mix (p ≈ 0.5).
- In 7 of 10 sessions it fired 18–415 ms before the page closed, with nothing else nearby. Safari keeps no URL, so the request can't be named.

**13. #33: size and event names NOT FOUND.**

- Noibu keeps no body for these calls. The 413s hit Shopify's first-party route 44–66 s into long page visits; calls at load passed. Decision 7 has the next step.

**14. #4: desktop only. PROVEN.**

- 62 of 63 sessions are desktop: Chrome 65%, Edge 24%, Safari 11%, never Firefox. The owner is Shopify (Shop sign-in).

**15. #157: ExpertVoice. LIKELY for #157, PROVEN for 7 others.**

- It is ExpertVoice's `/products/<last URL part>.json` lookup (`getEVShopifyProductId`).
- Versions 68–69 ran it on every page, so home and collection pages got 404s, up to 50 times. Version 70 runs it only on product pages; a dead product link still gets one 404.
- #389, #415, #558, #568, #587, #589 and #595 have the same stack, so they move from our theme to ExpertVoice.

**16. #287, #518, #502 and #507: old browsers. PROVEN.**

- #287: Safari 16.1–16.3 has no import maps (they start in 16.4), so our `local-pickup.js` can't load its imports.
- #518, #502 and #507: Firefox 115 on macOS 10.12–10.13, the same error, none since 30 Nov. No theme fix.

**17. #195 and #192: the Meta Pixel. PROVEN for #195.**

- There is no Rebuy code in these stacks. Below Shopify's fetch wrappers, #195 shows `connect.facebook.net/en_US/fbevents.js`, run by app pixel 2916614451 (LIKELY the Facebook & Instagram app).
- #192 is LIKELY the Cloud Run retry of the same call.

**18. #155: only after the cookie choice. PROVEN in 4 sessions.**

- The first `/events` call fails 0.5–1.0 s after the Pandectes save; later calls succeed.
- Meta Pixel code starts it (`signals/config/1533321731910531`).

**19. #29, #16 and #590.**

- #29: iOS only, and 91% of its sessions came from paid Facebook ads. So it is the Facebook/Instagram in-app browser (the share is PROVEN).
- #16: a masked "Script error." with no owner. About 140 sessions a week, mostly iPhone. Occurrences fell from 74–163 a day to 13–36, flat since 4 Dec.
- #590: a stack overflow in an inline script, on Chrome iOS and the Google app. LIKELY the browser's translate feature.

**20. #617, #125, #121 and #178: owners found. LIKELY.**

- #617: a Clarity upload cut off as the page closed.
- #125: Shopify's web-pixel code reporting failed requests (Shopify telemetry, Pandectes, Google Ads, Clarity).
- #121: a burst of cut-off requests at page unload, reported by Rebuy and Shopify scripts.
- #178: Firefox; Ahrefs' beacon cut off at page leave.

**21. The `/events?cee=no` collector: answered by lookups 17 and 18.** The Meta Pixel starts it. The browser check below is now optional; it would only confirm the gateway host:

1. Open www.spyoptic.com in normal Chrome on a US connection, and open DevTools → Network.
2. Type `cee=` in the filter box, then accept cookies in the banner.
3. Click the `/events?cee=no` request and open the Initiator tab. The script named there is the owner.

**22. App pixel 2907373875 = NoibuPixel (Noibu). PROVEN.** The Admin API names app 145825267713 "NoibuPixel" by Noibu. Section 7 is updated.

**23. Free hat stock: oversold by 4. PROVEN.** On 7 Dec at 22:50 UTC: 151 on hand, 155 committed, −4 available, and the policy is "continue selling when out of stock". Details are in decision 2 (section 6).

**24. What makes ExpertVoice cancel its cart reads (#20). PROVEN (app code + Noibu).**

- Line 1226 of `expertvoice-toggle-price-block.js` (version expertvoice-70) is a 3-second timer: `setTimeout(() => controller.abort(), 3000)`.
  - It is in `expertVoiceSyncCartFromShopify`.
  - `abort()` with no reason gives "signal is aborted without reason".
  - So every `/cart.js` answer slower than 3 s is cancelled by the app itself.
- In Noibu, #20 had 318 visitors in 7 days. About 87% of its events are on Android, and 22% of those visitors still bought.
- One slow read becomes up to 4 cancelled reads: it retries after 0.5, 1 and 2 s.
  - After 4 failures it calls `console.error("EV: Could not fetch cart after retries")`, which Noibu also records.
- A failed read does not count as "settled", and a hidden banner never does. The hidden-banner recheck then runs up to 5 more checks, each with up to 4 reads.
  - That is up to about 24 cancelled reads per product page view on a slow line.
  - After a normal "no deal" answer, version 70 stops after one read.
- Ticket change (section 5): name the timer, and ask them to settle after a failed read just as after "no deal". A longer timeout would help too.
