# Noibu review, Dec 15 2026

Read on Dec 15, 1:25–1:45 PM PT. Window: the last 7 days (280 issues seen since Dec 8). Noibu days are UTC days.
Research only: nothing was changed in the theme, in Shopify or in Noibu.

## In short

- **One new real problem, and it is not code.** Since Dec 9 a Matrixify job sets every sold-out product to
  Draft (tag `auto-oos-draft`). A Draft product's link shows our 404 page. Shoppers from emails and ads land on it.
  Noibu #157 (404 on product pages) went from 0–1 visitors a day to 7–17 a day, and **42 today**.
- **Today's jump is the Klaviyo campaign "Murdered Out":** 24 shoppers clicked two Bowery products that are Draft.
- **It also broke a theme feature for a while.** On Dec 9–10 the PDP colour row still showed some drafted
  colours. Tapping one swapped in an empty product (#655 + #657, 4 shoppers). A small guard in
  `spy-colourway-switch.js` would stop that.
- **Our redirect list** (`audit/redirects-import.csv`) points 46 of its 88 product targets at Draft products.
- **Nothing else of ours is active.** The Dec 3–10 fixes hold. The rest is apps, Shopify and network noise.

## 1. Sold-out products go to Draft (#157, and #655 + #657)

**What happens**
- Matrixify sets a product to Draft when it sells out, and removes it from Online Store, Google, Facebook, Shop,
  TikTok and POS. When stock comes back it sets it Active again. First run: Dec 9, 10:31 AM PT.
- It flips both ways. Montana Black/Honey Tort went Active at 9:01 AM PT today and Draft again at 1:02 PM PT.
- Now 336 products have the tag and are Draft. The store has 518 Active products.
- A Draft product's URL shows our 404 page: "Sorry! We cannot find the page you are looking for!" with one
  Continue Shopping button. Checked on live with Montana Black/Honey Tort.

**Noibu #157, visitors per day** (an app asks for `/products/<handle>.json` on the dead page, which also 404s)

| Dec 1–8 | Dec 9 | Dec 10 | Dec 11 | Dec 12 | Dec 13 | Dec 14 | Dec 15 (to 1:40 PM PT) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0–1 | 13 | 10 | 7 | 17 | 13 | 15 | **42** |

**Where these shoppers come from** (sessions, Dec 9 10:30 AM PT – Dec 15)

| Source | Landed on the dead page | Reached it later in the visit |
| --- | --- | --- |
| Klaviyo email and SMS | 20 | 16 |
| Facebook / Instagram ads | 17 | 11 |
| No campaign tag (direct, organic, bookmarks) | 9 | 29 |
| Google free listings (`product_sync`) | 3 | 2 |
| AvantLink | 1 | 4 |
| ChatGPT | 1 | 4 |

Today (UTC day):
- Klaviyo "Murdered Out" → `spy-bowery-matte-black-happy-gray-polar-murdered-out-black-sunglasses` (13) and
  `spy-bowery-gloss-black-sunglasses` (11). Both are Draft.
- Facebook "POA | Catalogue+ - All Products - US - 2" → Montana Black/Honey Tort (5), Monolith Speed Matte Black
  Low Light Yellow (2), Genre Translucent Aqua (1). All Draft.

**Theme side effect: #655 + #657** (4 shoppers, Dec 9 12:23 PM PT – Dec 10 2:47 PM PT, iPhone)
- The PDP colour row still had a swatch for a colour that was already Draft: Mainline ANSI Gold Mirror,
  Boundless Translucent Red, Cyrus Black II. All three were drafted on Dec 9, 10:31 AM PT.
- `spy-colourway-switch.js` asked Shopify for that product's sections. Shopify answered 200, but rendered them
  with no product. Our code swapped them in anyway:
  - `product-recommendations.js` threw "Product ID and a section ID are required" (#657);
  - Shopify's `standard-events.js` could not read the view data, because it held "Liquid error" text (#655);
  - the page showed an empty product and the address bar moved to the dead URL.
- Noibu marks refreshes and rage taps on these visits.
- Why the row still listed a Draft colour 28 hours later is not proven. Today a fresh Montana page dropped the
  drafted Honey Tort within 32 minutes, so it looks like a delay after the first big bulk run (Shopify's page
  cache or collection index). No new case since Dec 10.

**Fix options**
- **A. Business (biggest win; Sylvain + whoever runs Matrixify):** keep sold-out products Active. The theme already
  shows a sold-out colour faded with "Notify me". Shopify Search & Discovery can move sold-out products to the end
  of collections or hide them. Email, ad and Google links then keep working, and SEO keeps the pages. Ask whether
  Blenders runs the same job and how they handle links.
- **B. If drafting stays:** add a 301 redirect from each drafted product URL to its model collection
  (for example `/collections/bowery`). Shopify uses a redirect only while the URL 404s, so it should switch itself
  off when the product is Active again (test with one product first). Also make sure Klaviyo and the Facebook
  catalog skip Draft products.
- **C. Today:** the "Murdered Out" email links to two Draft Bowery products. Re-activate them, or change the links,
  or add redirects.
- **D. Theme, small, our code: DONE on main Dec 16, not committed yet, not live.**
  - `spy-colourway-switch.js` now checks that Shopify's answer holds a product. If not, the shown product stays, the
    outline goes back to it, and the tapped swatch gets the theme's sold-out look and "(Sold out)" in its label.
  - The quick view had the same gap (a drafted colour showed an empty panel), so `spy-quick-view.js` does the same.
    A card that points at a drafted product now shows "Could not load this product." instead of an empty panel.
  - `spy-color-picker.liquid` passes the sold-out look and text to both scripts.
  - Tested with a real drafted product: the live code failed all 10 checks (it reproduced "Product ID and a section
    ID are required"); with the fix, 13 of 13 pass at 390, 768 and 1440 on sunglasses. The product page checks also
    pass on a helmet, a goggle and eyeglasses.
- **E. Theme, optional, needs PM:** make the 404 page useful for `/products/` links: "This style is sold out" plus
  the model's other colours, or a search for the model name.

## 2. The redirect list we prepared

- `audit/redirects-import.csv`: 871 rows, 101 point at a product, 88 different products.
- **46 of the 88 are Draft today** (Bowery, Montana, Cyrus, Rebar ANSI, Megalith, Marshall 2.0, several
  eyeglasses and more). Imported as they are, those redirects end on the 404 page while the product is Draft.
- Before the import: point them at the model collection, or wait for decision A.

## 3. Everything else (Dec 8–15)

**Biggest issues** (sum of daily visitors, Dec 8–15)

| # | What | Visitors | Owner | Action |
| --- | --- | --- | --- | --- |
| 13 | Status 0: Clarity upload cut off when an iPhone leaves the page | ~3,370 | Clarity | none |
| 5 | Rebuy "Load failed": its request cut off when the shopper leaves | ~960 | Rebuy | Rebuy ticket (ready since Dec 7) |
| 29 | Facebook / Instagram in-app browser autofill | ~600 | Meta | none |
| 1 | Brand Agents 401 on `/a/msba/api/config/read` | ~500 | Microsoft | Sylvain's decision (open since Dec 7) |
| 9, 36 | Shopify telemetry (`otlp-http-production`) | ~270, ~170 | Shopify | ignore in Noibu (needs your OK) |
| 64, 155, 23 | Shopify `/api/collect`, Meta gateway, Google ads tag cut off | 190–230 each | trackers | none |
| 20 | ExpertVoice `/cart.js` polling aborts | ~190 | ExpertVoice | vendor |
| 68 | iPhone "Load failed", no stack | ~170 (8–32 a day, steady) | mostly apps | none |
| 597 | Brand Agents server fetch | ~150 | Microsoft | same as #1 |
| 157 | 404 on product pages | ~117, rising | Matrixify drafts | section 1 |

**New since the Dec 14 check (36 issues):** one-offs, none from our code.
- Brand Agents chunk loads and cart writes: #674, #677, #687–#699, #702–#704.
- Stockist on the store locator: #683–#685. Yotpo loyalty 500 on `/pages/tracking`: #700. ExpertVoice: #686.
  Meta gateway: #682. Shopify logs: #679.
- Firefox failed once to load 4 theme files from the CDN: #705–#708 (network).
- #709 "Ma": Google app on iPhone, frames inline in the page. An injected script, same family as #590.
- #701, #681: an app's `/products/<handle>.json` fetch cut off when the shopper moved on.

**Ours**
- Fixed on main, not live: #675 / #676 (old-iPhone search box, `98747a1`).
- Fixed and live, still quiet: #211 (last seen Dec 8, before the fix), #129, #194 (none since Dec 11), #75 (none
  since Dec 7), the page-transition family (none since Dec 3–7). #387's last hit (Dec 9) came from an old theme
  tab (`t/23`), not the live code.
- Harmless: #646 / #647 (Dec 9, 2 visitors). Horizon's variant picker aborts its first fetch on fast size picks and
  Noibu logs the abort; the last pick wins.
- Our own fetches cut off when the shopper leaves (#357, #165, #80, #152, #174, #678): the pages recover. Nothing
  to fix.

**Other app notes**
- #216 Firefox "The operation was aborted." (19 visitors in 30 days): fires at the moment Rebuy starts (widget
  settings, `v1_theme`, geo). Rebuy's.
- #284 422 on `/cart/add.js` after "+ Add" (2–4 visitors a day on Dec 13–14) on moto goggle and helmet pages.
  Some add-ons there are Draft now (tear-off packs), so Rebuy may offer items that can't be added. Not proven:
  Noibu keeps no cart response bodies.
- #330 ResizeObserver loop: fires on Brand Agents' `ads-agent-host` element. Not ours.
- #640 "You don't have permissions. Reference number…" (Chrome on Mac, 7 visitors): no stack; likely an extension
  or Brand Agents.
- #672: one shopper's code "couldn't be used with your existing discounts" at checkout (a Shopify discount rule).
- Priority tab, 7 days: only #9 (Shopify telemetry).

## 4. Open choices

1. Section 1, A–C: for Sylvain. I can write the message.
2. D (colour-switch guard): committed and pushed Dec 16 (`59459c2`), on spy-v2/main. Goes live on your go.
3. E (a better 404 page): needs PM.
4. Redirect list: re-target the 46 Draft targets before the import.
5. Noibu housekeeping (offered Dec 14): close the fixed issues, ignore #9 / #36.
6. Push the #675 / #676 fix (`98747a1`) live when you want.
7. Fast size taps fix (section 6): committed and pushed Dec 18 (`9b8b2fd`), on spy-v2/main. Goes live on your go.
8. Fixes 2, 6 and 7 went LIVE Dec 21, 1:12 PM PT (section 7).

**Method:** Noibu connector (issue search, daily trends, session HTTP logs), Shopify Admin read queries (product
status and events), live page checks in the built-in browser (live theme 190738235699). No writes anywhere.

## 5. Re-check, Dec 16 (10:30 AM PT)

- **The empty colour swap came back (#657 + #655).** At 6:36 AM PT one iPhone shopper on Boundless Matte Crystal
  got the empty product three times in 50 seconds: Boundless Honey Tort twice, then Boundless Matte Translucent Rose.
  Both have been Draft since Dec 9, 10:31 AM PT. So a colour row can still offer a drafted colour a week later.
  A fresh load of the same page (with and without its `?variant=` address) shows only the 4 live colours, so the
  cause of the old row is still unproven (an old tab on the phone, or a cached copy). Fix D covers it either way.
- **404 product pages (#157):** 48 visitors on Dec 15 (UTC day), 6 so far today. Since yesterday afternoon:
  Klaviyo "Murdered Out" → Bowery Gloss Black (3), Facebook catalog ads → Montana Honey Tort and Monolith Speed
  yellow, Klaviyo "Hangout Now $30" → Hangout Matte White (1).
- **Priority tab, 7 days:** empty.
- **New since yesterday (15 issues), none from our code:** TikTok's in-app browser click tracker crashes when a
  shopper taps an SVG close icon (#711, #712, #719; visits carry `ttclid`); Clarity's beta script (#724); one iPhone
  failed to load 3 theme files and Brand Agents chunks on a bad connection (#714–#717); Klaviyo 403 on a sign-up
  (#720); Shopify 500 on `/cart/update.js` (#713, 1 visitor); hCaptcha and Shopify account fetches cut off (#721,
  #722); a fast size pick on a helmet (#723, harmless, known).

## 6. Dec 18 (12 PM PT)

- **Fast size taps (#646, #647, #723): fixed, committed and pushed at 1 PM PT (`9b8b2fd`), not live.** The
  spy-v2/main theme got the file (checksum equals the commit) and the test passes there on the served file, 29/29 at
  390 and 1440. Horizon's size picker cancelled its last
  page request on every new tap, and Noibu logs every cancelled request. `assets/variant-picker.js` now lets the older
  request finish and drops its answer, so the newest tap still wins. Tested on live and the spy-v2/main preview
  (Galactic 2.0 and Neutron helmets, a tee; 390, 768, 1440): today's file logs Noibu's exact message, the new one
  logs nothing. The picked size, the cart form and the address always match the last tap, also when an older answer
  lands last or a colour is tapped straight after. Live's copy of the file is the same as main's, so this one file
  can go live as it is. Test: `C:\Users\Administrator\spy-live-backups\2026-12-18-fast-size-taps\fast-sizes.cjs`.
- **New since Dec 17 (#739–#743), none needs a fix:** Microsoft Brand Agents chunk loads (#740, #742, #743), a
  Shopify 502 on `/cart/update.js` (#741), and #739 = our colour prefetch cut off on a Samsung phone (silent by
  design: the switch only loses its head start).
- **#729** (an iPhone on iOS 12.0 or older): that browser lacks several features the theme needs, so one guard
  would not make the page work. 1 visitor.

## 7. Dec 21 (1:30 PM PT): go-live package for the 3 waiting fixes

- **LIVE since 1:12 PM PT (21:12 UTC), on your "go live".** Live now has exactly the 5 pushed files (checksums), serves
  the new scripts, and passes the same tests on its own files: colour 13/13 at 390 and 1440, search box 7/7, size taps
  29/29 at 1440 and 390. Rollback = push `backup-live/` (README in the package).
- **Was ready, not pushed.** Live is still `190738235699`, and the 5 files these fixes touch are unchanged on live since
  Nov 18. (The theme was saved today at 10:33 AM PT, but not these files.) Each file below is live's own copy plus
  only its fix lines:
  - `assets/variant-picker.js` (size taps) and `assets/spy-quick-view.js` (colour in quick view): live had the
    version just before each fix, so these equal `9b8b2fd` and `59459c2`.
  - `assets/spy-rebuy-search.js` (search box), `snippets/spy-color-picker.liquid` and
    `assets/spy-colourway-switch.js` (colour on the PDP): live is a few commits behind main here, so only the fix
    was added. The colour switch needed a small port: live's older copy had no `rowLinks()`.
- **Tests on live, with the go-live files served in the test browser:**
  - Off-sale colour: 13/13 at 390 and at 1440. Live's own files fail 10/10 (empty product).
  - Search box with empty refs: 7/7. Live's own file stays shut on the held tap.
  - Fast size taps: 29/29 at 390, and 28/29 then 29/29 at 1440.
- **The one 1440 miss is Horizon's, not the fix.** After size taps S > M > S, the address bar showed M while the
  picked size and the cart were S. Horizon writes the address a moment after each tap, but compares it at tap time.
  Forcing that timing gives the same lag with live's own file today. Small and rare (it needs taps faster than the
  page can keep up). It's a separate fix if you want one.
- **Package:** `C:\Users\Administrator\spy-live-backups\2026-12-21-three-fixes\` (`backup-live/` for rollback,
  `push/`, the tests and a README with the push command). Pushing needs your "go live" and a fresh Shopify CLI login.
- **Early check, 1:45 PM PT:** none of the issues from these 5 files was seen after the push. #785 (Dec 21, 4:19
  AM PT, Stargazer helmet, Mac Chrome) is one more fast size-tap log from the old file, before the push.
- **Address-bar lag: fixed, committed and pushed Dec 22 as `5394366` (9:09 AM PT); live since Dec 24, see section 8.** In
  `assets/variant-picker.js`, only the newest pick on the product page writes the address, and it compares when it
  writes. The forced race (`url-race.cjs`) now ends on the last tap; live's own file still ends one tap behind. The
  size-tap test passes 29/29 on live (1440, 390) and on the spy-v2/main preview (1440, 768).
  - Re-check before the push: one phone run read the cart form too early. Shopify's page answers took 3–7 s that
    morning, and the test waited a fixed 6 s. `url-race.cjs` now waits for the answer (up to 20 s). Then: no lag at 390
    and 1440, live's own file lags (control), size taps 29/29 at 1440 and 390.
  - After the push: spy-v2/main has the commit's file (checksum `33144e24…`); its own served file passes both tests
    (no lag at 390, 29/29 at 1440). Live is unchanged (`e47fc872…` = `9b8b2fd`), so this one file can go live as it is.

## 8. Dec 24 (8:10 AM PT): do the live fixes hold?

- **Yes, so far.** Since the Dec 21 release (1:12 PM PT) there is no new hit on #655, #657, #675, #676, #646, #647,
  #723 or #785. They were rare before (one every few days), so three quiet days are a good sign, not proof. The
  tests on live passed on Dec 21.
- **Older fixes:** #17, #26, #114, #149, #129, #211, #386, #387, #378 and #644 are quiet since Dec 9 or earlier.
- **Refused cart calls, small:** #75 (400 on `/cart/change.js`) came back on Dec 17: 6 visitors in 8 days. #194 (422
  on `/cart/update.js`) was last seen Dec 20. Earlier ones came from Rebuy's cart +/−. These were not traced again.
- **New entries #786–#829 (44): none needs a fix.** Mostly apps, trackers and browser extensions.
  - Three are requests from our own files that lost the connection: #809 (colour preload), #821 (free gift) and #822
    (recommendations), 2 visitors. The code handles all three quietly.
  - "The buyer journey is completed" and "The buyer is using an accelerated wallet" (#793, #794, #799–#802, #805,
    #812) are Shopify checkout's own messages. All 8 visits with the wallet message finished their order.
- **Noibu records fewer visits since Dec 21, 6–7 PM PT.** The reason is not proven.
  - Noibu, UTC days Dec 21, 22, 23: 6,584, 3,567, 2,445. Shopify, PT days: 3,102, 3,051, 2,828. So shoppers did not
    leave.
  - Mostly very short visits are missing: under 2 seconds went 3,042, 869, 228. Visits with a product view: 1,362,
    1,310, 1,223.
  - It started 5 hours after our release, and no live theme file changed at that hour. Do not compare Noibu's daily
    counts from before and after that evening.
- **404 product pages (#157): 94 visitors in 7 days, 7–18 a day.** Still the one that hurts shoppers.
  - Visits this week by campaign: Facebook "POA | Catalogue+ - All Products - US - 2" 15, Facebook "POA | Lookalikes /
    Winning Creatives - US - 2" 6, Google `sag_organic` 11, no campaign tag 32.
  - 10 visits since the release started on another page of the site. Their way to the dead page: Facebook ad 2,
    ChatGPT 2, AvantLink 1, a plain product address 4 (origin unknown), and 1 from `/collections/happy-gaming` (not
    proven: our cards only list published products).
  - Products tagged `auto-oos-draft` and in Draft: 317 (336 on Dec 15). Active: 538.
  - Cyrus Matte Black "Murdered Out" was set to Draft by hand on Dec 21, 10:54 AM PT (0 in stock). A Facebook ad still
    links to it.
- **1:50 PM PT, since this check:** still quiet. 56 issues were seen since 8 AM PT and none names a theme file. The 8
  fixed ones were all last seen before the Dec 21 release.
  - Two new entries, neither ours: #830 (Shopify checkout's own message) and #831 (the tracking page's Wonderment
    request failed once, on Android).
  - #194 (422 on `/cart/update.js`) was seen twice today. **Not our code.** The only theme file that calls that address is
    `assets/spy-free-gift-guard.js`, and it reads `/cart.js` first and runs only on /cart, in Rebuy cart previews or after
    a theme cart change. None of the 8 refused calls in 5 visits (Dec 18–24) fits that, so an app sends them. For
    one later visit it is proven to be Rebuy (see Dec 29 below). Today: 7:19 AM PT an iPhone with an empty cart on the
    tracking page; 11:21 AM PT was no shopper but someone previewing Rebuy carts 41337, 37798 and 38089.
- **Address-bar fix (`5394366`): LIVE since 3:08 PM PT**, on your "go live". One file, `assets/variant-picker.js`.
  - Live's file was unchanged right before the push. Its checksum is now `33144e24…`, the same as the commit.
  - On live's own file: no lag at 1440 and 390 (minutes earlier the old file still lagged), size taps 29/29 at both.
  - Noibu at 3:13 PM PT: nothing new, but that is too early to judge. It never logged the lag itself, so look for new
    errors from this file.
  - Rollback: `C:\Users\Administrator\spy-live-backups\2026-12-24-address-bar\` (README has the command).
- **Dec 29, 7:50 AM PT: the live fixes still hold.** None of the 8 fixed issues came back since Dec 21, and no new error
  comes from `assets/variant-picker.js`. Live still has the same file (`33144e24…`).
  - 32 new entries (#832–#863), 25 of them seen only once. Nearly all come from Rebuy, Google, Brand Agents, Shopify or
    browser extensions.
  - Ours: #841, #843 and #850 are colour-switch requests that lost the connection. The code handles that quietly (like
    #809).
  - Not traced, seen once each: #837 (403 from an app's address) and #854 (Shopify's consent script). Neither names a
    theme file.
  - **#194: proven for one visit, Rebuy sends it.** On an iPhone on Dec 27 Shopify refused a cart update (422), and 1 ms
    later Rebuy's own script threw "updates parameter is invalid." (#833, new). The next update went through. This is one
    for Rebuy support, not for the theme.
