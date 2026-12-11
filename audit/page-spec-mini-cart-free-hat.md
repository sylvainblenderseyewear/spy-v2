# Mini-cart — free-hat reward bar: Figma values

Date: 2026-12-07 · Status: **built 8 Dec (§9); tap to add, the Figma's logic, built and tested 9 Dec (§9.9);
saved on the Rebuy copy 41337, which is OFF. Nothing live changed.**
Request (Sylvain, 7 Dec): "Can you create a new version of the cart based on that?"
Base: the live Rebuy cart 38089, specified in `audit/page-spec-mini-cart-figma.md`.

**Source:** Figma file "SPY + Mini Cart", page **Free Hat Milestone with $150 spent**, section
`198:27` "Free Hat Milestone ($100)"
`https://www.figma.com/design/2JmJZntpEWKt4VPOZQ1ui5/SPY---Mini-Cart?node-id=198-27`

**How the values were read:** Goran's signed-in browser, view + comment access. All 548 layers of
the page were listed. The 132 that are new or changed against the October design were selected one
by one and their Properties panel was read, so the numbers below are **Figma Inspect values**. The
bundle box, the recommendations and the checkout button were not read again.

**Checked again the same evening (7 Dec) with the Figma connector**, now signed in with Goran's work
account. The design has not changed: the page has the same frames and sizes, and the layers read
before match on size and visibility (the 4 that differ are children of hidden layers). The code for
the 5 new parts settles what Inspect could not show (§7).

Kept with this spec, in `audit/mini-cart-figma/`:

- `free-hat-layers.txt` — the raw Properties-panel values. Check a number there before trusting a
  table here.
- `free-hat-figma-code.md` — Figma's code for the step-1 bar, the Unlocked and Added bars, the free
  hat line and the total row (exact colours, spans and alignment).
- `free-hat-bar-step1.png`, `free-hat-bar-unlocked.png`, `free-hat-bar-added.png`,
  `free-hat-gift-line.png`, `free-hat-total-row.png` — each part at 1:1 (1 image px = 1 design px).
  Visual baseline for the build.

---

## 1. Frames

| Node | Frame | Size | What it shows |
|---|---|---|---|
| `207:427` | Mini Cart – Free Hat – 2 · Unlocked (a copy, left of the section) | 375 × 1110 | **step 1 as Sylvain wants it**: below the threshold, with the hat row |
| `198:28` | Mini Cart – Free Hat – 1 · Below threshold | 375 × 943 | one $60 item, bar says `$90 away`, no hat row |
| `198:144` | Mini Cart – Free Hat – 2 · Unlocked | 375 × 1110 | $200 cart, hat offered with `+ ADD` |
| `198:262` | Mini Cart – Free Hat – 3 · Free hat added to cart | 375 × 1144 | $200 cart plus the free hat line |
| `184:31` | Component set "Cart Milestone / Free Hat" | 1157 × 223 | an older draft of the bar (§6, row 9) |

Sylvain, 7 Dec: "The below threshold step should be like the "unlocked" one with the Get ... message.
That's for the step 1." So frame `207:427` replaces frame `198:28` for the first state.

Designer's note on the component: "Mini cart spend milestone: spend $100 on full-priced items, get a
free hat. Progress = below threshold, Unlocked = threshold met (gift not yet in cart), Added = gift
line item in cart."

## 2. The bar

**Placement:** first thing under the 48px header, full panel width (375), no gap above it. The gap
under it is 8 (frames 1 and 3) or 16 (frame 2 and the step-1 frame).

Shared by every state:

| Part | Value |
|---|---|
| Box | vertical, padding **16**, gap **10**, fill `#F2F4F7`, radius 4 |
| Header row | 343 wide, 17 high, `space-between`, centred vertically, no wrap |
| Title | DIN Next LT Pro **500** · 14/100% · `#000000` |
| Status | 14/100% · `#ED773B` (the weight differs per state) |
| Track | 6 high, radius 3 |
| Fill | 6 high, radius 3, `#ED773B`, from the left edge of the track |
| Border | **none**: some states set border widths, but with no colour, so nothing is drawn |

Per state:

| | Step 1, Sylvain (`207:572`) | Below threshold as drawn (`198:35`) | Unlocked (`198:151`) | Added (`198:269`) |
|---|---|---|---|---|
| Height | hug 135 | hug 107 | hug 135 | fixed 72 (content is 65) |
| Title | `Spend $150, get a FREE Hat` | `Spend $150, get a FREE Trucker Hat` | `You unlocked a FREE Trucker Hat!` | `FREE Hat added to your cart` |
| Status | `$90 away` · 700 | `$90 away` · 700 | `Unlocked` · 600 (Barlow) | `Added` · 500 |
| Track | 311 wide, `#E5E5E5` | 311 wide, `#E5E5E5` | 343 wide, `#ED773B` | 343 wide, `#ED773B` |
| Fill | 186.6 wide | 186.6 wide | 311 wide | 311 wide |
| Small print | hidden | **shown** | hidden | hidden |
| Hat row | shown, no button | none | shown, with `+ ADD` | none |

Height check: 16 + 17 + 10 + 6 + 10 + 60 + 16 = 135 (hat row), 16 + 17 + 10 + 6 + 10 + 32 + 16 = 107
(small print), 16 + 17 + 10 + 6 + 16 = 65 (Added, in a fixed 72: the content sits at the top, so
the 7 spare pixels are under the track).

**Small print** (only in the below-threshold state as drawn), after the track:
`Only full-priced items count towards the free gift. One per order, while stocks last.`
DIN 400 · 12/16 · `#6B6E75` · 265 × 32 (two lines).

**Hat row** ("Gift offer"): 343 wide, hug 60, horizontal, padding-top 4, gap 12, everything
centred vertically.

| Part | Value |
|---|---|
| Hat image | 56 × 56, radius 4, blend mode **Darken** (the white photo background takes the band colour). The photo is zoomed in to fill the box: 138.89% wide, 111.11% high, moved 19.44% left and 5.56% up |
| Text column | vertical, gap 4, fills the rest: 199 with the button, 275 without |
| Name | `Orange Camo Trucker Hat` · DIN **700** · 14/100% · `#000000` |
| Price, step 1 | **since 10 Dec** as Unlocked: `FREE` · DIN 700 · `#ED773B`, two spaces, then `$35` · DIN 400 · `#A2A2A2`, struck through (`Gift price` 207:583 is 62 wide now). Until 10 Dec: `$35` · DIN 400 · `#000000` |
| Price, Unlocked | `FREE` · DIN 700 · `#ED773B`, two spaces, then `$35` · DIN 400 · **`#A2A2A2`**, struck through · 14/100% |
| Button, Unlocked only | hug 64 × 36, fill `#FFFFFF`, border 1px `#DEE2E9` (inside), radius 2, padding 9 13 |
| Button label | `+ ADD` · DIN 700 · 13/100% · `#ED773B` |

## 3. The free hat as a cart line (frame 3, `198:288`)

Same row as a normal item: 343 × 97, image 121 × 97 with radius 4, text column 207 wide. Differences:

| Part | Normal line (`198:274`) | Free hat line |
|---|---|---|
| Top label | the model, `MARAUDER SE` · 500 · 12/100% · `#A2A2A2` | `FREE GIFT` · 500 · 12/100% · **`#ED773B`** |
| Name | `Seafoam` · 500 · 14/100% · `#000000` | `Orange Camo Trucker Hat`, same type |
| Price | `$200` · 400 · 14/100% · `#30333D` | `FREE` · **700** · `#ED773B`, two spaces, then `$35` · 400 · `#A2A2A2`, struck through · 14/100% |
| Quantity stepper | 64 × 30 | **since 10 Dec** the same 64 × 30 box (`292:27`), right of `FREE $35`; until 10 Dec hidden |
| Remove control | the minus at quantity 1 | **since 10 Dec** the minus, as on a normal line; until 10 Dec none drawn |
| Text column height | 70, centred vertically | **since 10 Dec** 70, centred vertically (price row 30 high); until 10 Dec 54 |
| Bottom border | 1px `#DEE2E9` | none drawn (width set, no colour; it is the last line) |

## 4. Total row (frame 3)

Right group, horizontal, gap 8, in this order: badge · total · struck total.

| Part | Value |
|---|---|
| Savings badge | 118 × 24, `#F2F4F7`, 12px icon at left 10, text at left 26 (as in October) |
| Savings text | `You're saving $35` · DIN 400 · 11/14 · `#000000` |
| Total | `$200` · DIN 500 · 16/16 · `#000000` |
| **Struck total (new)** | `$230` · DIN 400 · 16/16 · strikethrough · `#929292`, after the total (`198:420`) |

The badge and the struck total show only in frame 3. In the other three frames the badge is hidden
and there is no struck total.

## 5. What is switched off or unchanged

- **Free-shipping line:** `You unlocked Free Shipping!` is hidden in all four frames. The hat bar
  takes its place.
- **Bundle box:** still reads `Bundle with Accessories. GET 20% OFF`, as in October. It is hidden in
  frame 1 only (`198:54`); the step-1 frame and frames 2 and 3 show it.

What the live cart 38089 already has (from `audit/rebuy-smartcart-settings.md` and `src/rebuy/`):

- The free-shipping line is Rebuy's Tiered Progress Bar with one tier ($50, text only).
- A line with no stepper already gets a small remove button in `cart-items.html`.
- The badge is `getOriginalCartTotal() - subtotalNumber()` in `cart-subtotal.html`, hidden at zero.
  The struck total would be `getOriginalCartTotal()`.

## 6. Mismatches inside the design

| # | What | Where | What gets built unless Sylvain says otherwise |
|---|---|---|---|
| 1 | Threshold **$150** or **$100** | the frames and the page name say $150; the section name, the designer's note and the old component say $100 | a setting — **ask** |
| 2 | The fill is 60% (186.6 of 311), but `$90 away` of $150 is 40% | both below-threshold frames (left over from $60 of $100) | the real percentage |
| 3 | The track is 311 wide below the threshold and 343 after | bar | 343, the full content width |
| 4 | `FREE Trucker Hat` or `FREE Hat` | titles | each frame's own copy; step 1 = `Spend $150, get a FREE Hat` |
| 5 | Struck total `$230`, but $200 + $35 = $235 | frame 3 | the real sum |
| 6 | The small print shows only in the state that Sylvain's step 1 replaces | frames | **ask** |
| 7 | Status weight 700 / 600 / 500; Barlow on `Unlocked`, `FREE GIFT` and the hat line | bar, hat line | DIN everywhere, weights as drawn |
| 7b | Two greys for struck prices: `$35` is `#A2A2A2`, `$230` is `#929292` | hat row, hat line, total | as drawn |
| 8 | The free hat cannot be removed | frame 3 | **ask** (the live cart would show its small remove button) |
| 9 | Old component set `184:31`: white card 343 wide, 1px `#DEE2E9` border, Barlow, `$100` copy, small print in all three states, track `#E5E5E5` / `#EDEFF3` | right of the frames | ignore it; the cart frames use a newer component (children `219:*`) |

## 7. What Inspect could not show — settled by the connector, 7 Dec

| Open point | Answer |
|---|---|
| Does the bar have a border? | No. The border widths have no colour. |
| Colours inside `FREE $35` | `FREE` orange `#ED773B`, `$35` grey `#A2A2A2` and struck through, two spaces between |
| Vertical alignment | centred everywhere: bar header, hat row, cart lines, total row |
| The 7 spare pixels of the 72px Added bar | under the track (the content sits at the top) |
| The 12px badge icon | an SVG tag icon at left 10, top 6, as in October. The file was not downloaded. |

## 8. Questions for Sylvain

1. Is the threshold $150 or $100?
2. Is the gift always the Orange Camo Trucker Hat ($35)? Should the bar hide when it sells out?
3. The free-shipping line is gone in this design. OK to remove it?
4. The accessories box still says "GET 20% OFF". Will that discount exist, or should the text go?
5. Does the offer have a start and an end date?
6. Step 1 has no small print ("Only full-priced items count… One per order, while stocks last").
   It then shows in no state. Should step 1 keep it?
7. The free hat line has no remove button. Can the customer remove the hat? And if they drop below
   the threshold after adding it, should the hat leave the cart by itself?
   **10 Dec:** a tester wrote "I'm not able to remove it", so the hat line has a bin now (9.11).
   Under the threshold the hat leaves by itself (built since 8 Dec).
   **10 Dec, later:** the Figma answers it: the hat line has the normal − 1 + box. Its minus takes the
   hat out, and the bin is gone again (9.12).

---

## 9. Build — 8 Dec 2026

Built in the theme repo, **not pushed**. In Rebuy it is saved on the copy **41337 "SPY mini-cart (free
hat)"**, which stays off; the live cart 38089 and the widget 322805 are untouched (9.4). Tested in a
test browser only: first with Rebuy's loader patched, then on the copy's own preview link (9.7).

### 9.1 What the live store does today

Since 2 Dec the free hat comes from a Rebuy **Gift with Purchase widget, 322805** (the
`data-rebuy-id="322805"` div near the end of `layout/theme.liquid`, data source 333575):

- rule: cart subtotal **greater than $149.99** → Orange Camo Trucker Hat (product 15518435705139, one
  variant 68141858521395, $35), added by itself;
- Rebuy's Shopify Function makes it $0; `allow_remove: false`;
- the cart line carries `_attribution: Rebuy Gift with Purchase` and `_widget_id: 322805`.

This answers three of the §8 questions: the threshold is **$150**; **every item counts** (cart
subtotal, so "only full-priced items count" would be untrue); the gift is **always this hat**. The hat
keeps selling at zero stock (inventory policy "continue", −4 on 7 Dec), so "hide when sold out" can't
happen unless that policy changes.

### 9.2 Engine: the cart's own progress bar, not the widget

The design needs to know "threshold met, hat not in the cart" (Unlocked + ADD). The widget can't
tell the cart that. The Smart Cart's **Tiered Progress Bar** (TPB) can, so the build uses it:

- one **Product tier**: minimum $150, the hat, "filter out-of-stock variants" on;
- gifts shown **as line items**, discount by **Shopify Functions**;
- Rebuy adds the hat by itself at $150 and takes it out under $150 (as the widget does today);
- if the hat is taken out somewhere else (the mini cart has no remove for it), Rebuy remembers that
  for 3 days and the bar shows **Unlocked + ADD**. So in the mini cart, Unlocked mostly shows for a
  second while the hat is being added. If Sylvain wants the shopper to tap + ADD every time, that is
  a different setup: ask first. **Since 9 Dec built as in the Figma: the shopper taps + ADD (9.9).**

**At go-live, widget 322805 must go off at the same moment as the new cart goes on**, or a cart can
get two hats. A cart that already holds the widget's hat at that moment keeps it. If the hat stays at
$0 it shows as FREE GIFT; if it goes back to $35 it shows as a normal line with a remove button.
Ask Rebuy support whether the widget's discount stays on hats already in carts.

### 9.3 Files

| File | What changed |
|---|---|
| `src/rebuy/progress-bar.html` | **new.** TPB custom template: the hat bar in 3 states. With no product tier it falls back to the plain free-shipping line. The copy is in this file; the $150 comes from the tier minimum and the hat's name, picture and price from the product. |
| `src/rebuy/cart-items.html` | a gift line at $0 (TPB or widget): `FREE GIFT` label, `FREE` + struck price, no remove, no discount name (Rebuy prints "Free Gift" in green otherwise). A gift that costs money reads like any line. No stepper: Rebuy draws none on TPB gifts; on widget gifts the Noibu #75/#194 rule in `src/rebuy.css` hides it. |
| `src/rebuy/cart-subtotal.html` | "You're saving" now counts the free hat; struck full total after the total |
| `src/rebuy.css` → `assets/spy-rebuy.css` | bar, gift line and struck-total styles, all scoped to the Figma cart (`.spy-mc`), so the live cart is not touched by them |
| `src/tailwind.css` → `assets/tailwind.css` | new token `--color-spy-mc-track` (`#e5e5e5`, the grey track) |
| `scripts/rebuy-free-hat-check.mjs` | the live test (header comment = how to run it); `TAP=1` tests 9.9 |
| `assets/spy-free-gift-tap.js` | **new, 9 Dec.** Keeps Rebuy waiting for + ADD (9.9) |
| `layout/theme.liquid` | loads `spy-free-gift-tap.js` (one tag, next to the Rebuy widget templates) |

### 9.4 Rebuy setup on a copy of the cart

Never on the live cart 38089. **Steps 1–5 done 8 Dec** (Goran signed in, I clicked; preview passed, 9.7):

1. Smart Cart → duplicate "SPY mini-cart" (38089) → **41337 "SPY mini-cart (free hat)"**. Not enabled.
2. On the copy → Tiered Progress Bar "Free hat" → tier **Product**, minimum **150**, product
   **Orange Camo Trucker Hat**, "Filter out of stock variants" on.
3. Same panel: "Show gifts as line items" **on**, discount method **Shopify Functions**.
4. Custom templates, each equal to the repo file (checked by hash after the save):
   progress bar "SPY free-hat bar" = `src/rebuy/progress-bar.html`; cart items "SPY cart items -
   free hat" = `src/rebuy/cart-items.html`; subtotal "SPY subtotal - free hat saving" =
   `src/rebuy/cart-subtotal.html`.
5. Preview: `https://www.spyoptic.com/?preview_smart_cart=41337&viewcart=true&cart_version=2` with a
   $200 cart. The hat line must read FREE, and **checkout must charge $0 for it** (9.7).

Notes from the setup:

- A duplicate keeps the template IDs of 38089, but each cart stores its own copy: after the saves on
  41337, 38089's templates hash the same as before and its "updated" date is still 19 Oct.
- Saving the copy added a Rebuy entry to Shopify's discount "Rebuy Product Discount": metafield
  `rebuy.product-discount-tpb` = bar `41337-18fa2ba5…`, hat 15518435705139, tier `aec571e3…`,
  minimum 150, message **"Free Gift"** (the widget's says "Free Hat"; the tier's discount message
  can be changed). The widget's entry is unchanged.
- The tier kept the ID `aec571e3…` that 38089 uses for its free-shipping tier. 38089 never adds
  progress-bar gift lines, and the widget already gives the hat over $149.99, so nothing new is open.

### 9.5 Go-live order

1. Theme: push the CSS, the token, `spy-free-gift-tap.js` with its tag and `spy-cart-handoff.js`
   (Goran's go). Harmless for the current cart: the new rules only match the new classes, the gift
   script is idle while the cart has no product tier. The hand-over works for the current cart too: an
   early add moves from the theme drawer to Rebuy's cart.
2. Rebuy: steps 1–5 on the copy, then the preview test. (Done 8 Dec; re-save both templates on the
   copy whenever `src/rebuy/progress-bar.html` or `src/rebuy/cart-items.html` changes.)
   Check from outside: `node scripts/cart-motion-lab/saved-templates.mjs` reads the copy's public
   settings and must print `same` for progress-bar, cart-items and cart-subtotal. Rebuy re-formats
   each component inside `cart.template`, so that copy shows `same (reformatted)`.
3. At one moment: enable the copy (this turns 38089 off) **and** switch off widget 322805.
   Until then, preview 41337 on main (since 9.15 the widget stays off in a browser that previews a
   cart copy) or on theme 191350997299. On live the widget still adds its own hat, even next to the
   progress bar's hat (9.13), until a copy of main goes live.
4. Rollback: enable 38089 again and switch the widget back on.

### 9.6 What differs from the Figma, on purpose

| What | Figma | Built | Why |
|---|---|---|---|
| Struck prices | `#A2A2A2`, `#929292` | `#767676` | AA contrast (A11Y work); one grey |
| Orange | `#ED773B` | the theme palette orange (`#F27E37`, color3) | one brand control |
| Weights 500 / 600 | DIN 500, 600 (Barlow on some) | DIN only has Regular, Bold, Light: 500 shows Regular, 600 shows Bold | font files |
| Hat photo in the bar | stretched 139% × 111% | zoomed 111%, no stretch | a stretched photo looks wrong |
| Track below the threshold | 311 wide | 343, full width in every state | §6 row 3 |
| Fill and totals | 60%, struck $230 | the real share (40% at $60), struck $235 | §6 rows 2 and 5 |
| Gift line position | last | last, by CSS order; keyboard order follows the cart | Rebuy lists the newest line first |
| Small print | shown in one old frame | none | §8 Q6, and "only full-priced items" is untrue today |
| + on the hat line | a normal black + | shown, but off (grey, like a + at its limit) | one free hat per order: a working + would put a second hat in the cart (9.12) |

The first test runs faked the $0 by rewriting the cart answers (FAKE_FREE), because Rebuy's discount
only knows tiers saved in Rebuy. Since 8 Dec the real $0 is checked on the copy's preview (9.7).

### 9.7 Tests

**Offline, Rebuy's own Vue 2.7.16** (no store calls): all 11 states render as designed, no Vue
warnings: bar progress ($60: `$90 away`, fill 40%), unlocked (+ ADD on; off while the offer loads),
added; fallback line with no product tier; gift line at $0 (TPB and widget), gift line at $35 (normal
line); total with `You're saving $35` and struck `$235`; total at $60 (no badge).

**Live storefront, test browser** (`audit/mini-cart-figma/free-hat-check/`):

- 390 (run 2): bar 390 × 135 under the 48 header; head 17; track 6, `#E5E5E5`; fill 40%; hat row 60;
  image 56; 16 to the first item. Unlocked: FREE orange, struck $35, + ADD 64 × 36; + ADD → Added
  works. Added: bar 72, gap 8; FREE GIFT 12px orange; no stepper, no remove.
- 1440 (run 3): panel 375; bar 375 × 135; first item at 199; progress and unlocked as above.
- Runs 3 and 4 then hit Shopify's **429** on `/cart/add.js` and `/cart/clear.js`. The script now uses
  two carts only and shoots every width by resizing; it waits and stops on 429.
- Runs 5–6 (loader patched): progress, added and unlocked at 1440/768/390; + ADD works. FAKE_FREE
  could not make Rebuy price the hat at $0 (Rebuy reads the real discount), so the gift line and the
  saving were left to the preview.

**Rebuy preview of the copy 41337, real discount** (`PREVIEW=41337`,
`audit/mini-cart-figma/free-hat-preview/`), 8 Dec:

- Shopify's own cart: total $200 of $235; the hat line **0 of 3500**, discount "Free Gift"; line
  properties `_attribution`, `_source`, `_tier`. So checkout charges $0 for the hat.
- Progress ($60: `$90 away`, fill 40%), added, unlocked and + ADD pass at 1440, 768 and 390. Added:
  bar 72; the hat line last (CSS order), FREE GIFT 12px orange, FREE 700 orange, $35 struck
  `#767676`, no stepper, no remove; total `You're saving $35` · `$200` · struck `$235` `#767676`.
- The first preview run found two misses on the gift line, both fixed and saved to the copy:
  Rebuy's green discount name under the hat name (now hidden on free gifts), and the struck $35 in
  `#30333D` (a `.rebuy-money { color: inherit }` rule outweighed the grey; the gift line has its own
  rule now).
- Console: only Shopify's consent-tracking "already loaded" error and the monorail call the test
  blocks. Nothing from the cart.
- Run again 8 Dec late for the pixel check (9.8), preview bar hidden: same results (hat 0 of 3500,
  all states at 1440/768/390). In the Added shots the recommendations are blank: Rebuy reloads
  them for a few seconds after the hat is added.
- Traps: Rebuy's app embed starts late (about 20 s on a quiet page, once over 45 s), so the script
  waits 90 s. Rebuy's "Preview Mode" bar covers the bottom of the panel (shoppers never see it):
  since the 8 Dec late run the script hides it before each shot. The script deletes the preview
  cookies at the end.

### 9.8 Pixel check against the Figma, 8 Dec (late)

Goran: "check again the figma design more detaily … pixel perfect". No new Figma read: the saved
layer tree of the page (every layer's box) was compared with the build's boxes, then each part was
diffed pixel by pixel against the 1:1 Figma pictures in `audit/mini-cart-figma/` (build shots at
1440, where the panel is 375 wide like the frames).

**Boxes: all equal** in the 375 panel.

| Part | Figma | Build |
|---|---|---|
| Bar, step 1 and Unlocked | y 48, 375 × 135 | same |
| Bar, Added | y 48, 375 × 72 | same |
| Bar header / track | y 64, 343 × 17 / y 91, 6 high | same |
| Hat row: image / + ADD | 56 × 56 at y 111 / 64 × 36 at x 295, y 121 | same |
| First cart line | y 199 under the 135 bar, y 128 under the 72 bar | same |
| Free hat line | y 233, 343 × 97; text column x 152, y 254.5, 207 × 54 | same |
| Total row | 343 × 24 | same |

**Pixels:** in the three bars the text rows sit on the same pixel rows as Figma (title 17–30,
track 43–48, hat row 72–108 inside the bar). What still differs is on purpose (9.6): the DIN weight
(500 shows Regular), the palette orange, the `#767676` grey, the track width and fill in step 1,
DIN instead of Barlow for `Unlocked`, and the hat photo (below).

- **Hat photo in the bar.** Figma uses the same square photo as the store (1200 × 1200, the hat
  fills about 61 % of it) but sizes it 139 % wide and 111 % high, so the hat is stretched 25 %
  sideways: 48 × 37 px. The build keeps the photo's shape at 111 %: 38 × 38 px, same height and
  centre. Stretching it like Figma is one CSS line if Sylvain wants it.
- **Free hat line.** Picture identical (hat 60 × 58 at the same spot). The text sits 2–3 px higher
  than in Figma because Figma drew this line in Barlow; DIN sits higher in the same box. Figma's
  own Barlow `Unlocked` sits 2 px lower than its DIN title in the same row, so it is the font, not
  the layout.
- **Total row** (shot with Rebuy's preview bar hidden): badge at x 138.7 (Figma 138), icon 12 × 12
  at 148.7 / 6, `$200` at 265.6, struck `$235` at 308.3 (Figma 264 and 308); the amounts sit on the
  same pixel rows as Figma. `Total :` and the badge text sit 1 px higher inside the same 14 px
  boxes: Chrome and Figma round DIN's 14 px line differently (the October lines do the same).

**Verdict: no layout change needed.** Every box matches; what differs is the list in 9.6, the
Barlow lines, and 1 px of text rounding.

Pictures: `audit/mini-cart-figma/free-hat-pixel/diff-*.png`, each one Figma | build | difference
(red = pixels that differ), 2× or 3×.

**How Rebuy adds the hat (read in Rebuy's Smart Cart code, 8 Dec).** For a reached product tier
Rebuy takes the tier's first product and lists its in-stock variants. One variant: Rebuy picks it
and adds the line by itself, unless the shopper took it out in the last 3 days (then the bar shows
Unlocked + ADD). Two or more: nothing is added until the shopper picks. The hat has one variant, so
the Figma's tap-to-add flow (Unlocked + ADD every time) can't come from a Rebuy setting; it would
need a theme script that marks the hat as declined until the tap. Auto-add is what the live widget
does today. **Built and tested in 9.9.**

### 9.9 Tap to add: the Figma's logic, built (8–9 Dec)

Goran: "check again figma design more detaily and understand the logic and find the solution for
implement".

**What the Figma says.** The connector found no prototype links in the section and no comments in
the file, so the logic is in the frames and in the designer's note on the bar component: Progress =
below the threshold, Unlocked = threshold met (gift not yet in cart), Added = gift line in the cart.
Unlocked has a + ADD button, so the hat comes in only when the shopper taps it.

| Cart | Bar (frame) | Hat |
|---|---|---|
| under $150 | Progress (`207:427`): `Spend $150, get a FREE Hat`, `$X away`, hat row at $35, no button | not in the cart |
| $150 or more | Unlocked (`198:144`): full track, `FREE` + struck `$35`, **+ ADD** | not in the cart until + ADD |
| after + ADD | Added (`198:262`): `FREE Hat added to your cart` | a FREE GIFT line at $0, no stepper, no remove |
| back under $150 | Progress | Rebuy takes it out; over $150 again → Unlocked + ADD again |

The last row isn't drawn. It is what Rebuy does with a tier that is no longer reached, and the hat is
then offered again, not added.

**Why the 8 Dec build skipped Unlocked.** Rebuy's Smart Cart (SmartCartV2, read 8 Dec): when a
product tier is reached it takes the tier's first product; with one variant it picks it and adds the
line itself, unless `tierId:productId` is in its "declined" cookie `_rdeclinedgifts`. It reads that
cookie when the tier is first reached on a page. Rebuy writes the entry when the shopper takes the
gift out (3 days) and clears it when + ADD adds the gift. A gift that is on the list while it is in
the cart gets taken out.

**Solution: `assets/spy-free-gift-tap.js`**, loaded in `layout/theme.liquid` next to the Rebuy
widget templates:

- While a product tier's gift is not in the cart, the script keeps `tierId:productId` on Rebuy's
  declined list; while it is in the cart, it keeps it off. Rebuy then stays on Unlocked + ADD, and
  + ADD (Rebuy's own `addSingleVariantFreeProduct`, already in `src/rebuy/progress-bar.html`) adds the
  hat and clears the entry itself.
- It runs right before every Rebuy gift decision: it wraps `SmartCart.updateFreeProducts`, which
  Rebuy calls after each cart change and right after it sets up the bar. It also runs on Rebuy's
  cart events, and once before Rebuy starts (one `/cart.js` read with the tiers seen on the last
  page, for a shopper who comes back with a cart over $150).
- The tier and the product come from Rebuy's own settings, so nothing is hard-coded. The cookie is
  written the way Rebuy writes it (URL-encoded, path `/`), for 30 days.
- It never adds or removes cart lines. If Rebuy changes these internals, the script has no effect
  and Rebuy adds the hat by itself again, as the live widget does today.
- It does nothing while the cart has no product tier, so on today's live cart 38089 it is idle.
- Side effect: Rebuy copies its declined list into the cart attribute `_r_declined_gifts` (one extra
  cart update when the list changes). The name starts with `_`, so the storefront doesn't show it.

**Tests**, 8–9 Dec: `PREVIEW=41337 TAP=1 node scripts/rebuy-free-hat-check.mjs` (the copy's real
discount; the script is added to the test browser only). Pictures and log in
`audit/mini-cart-figma/free-hat-tap/` and `free-hat-tap-run.log`. All passed:

1. Empty cart: Rebuy's gift check runs the script's check first.
2. The first item ($200 Cyrus) added on the open page through Rebuy's own add: Unlocked + ADD for
   12 s, no hat added.
3. + ADD: the hat line at $0 (Shopify: 0 of 3500), bar Added, entry off the list.
4. Reload with the hat in the cart: it stays.
5. Cart emptied, $200 again, page opened fresh: Unlocked + ADD again, no hat.

A first version that only listened to Rebuy's events passed steps 2–5 by timing alone: Rebuy
decides right after it sets up the bar, with no event in between. The wrapper removes that risk.

**Still to decide (Sylvain / Goran):** tap + ADD as in the Figma is ready; auto-add (what the live
widget does today) is one line away (remove the script tag). The hat still has no remove control
(§8 Q7).

**Preview link (9 Dec), for Goran and Sylvain:**
`https://www.spyoptic.com/?preview_theme_id=191350997299&preview_smart_cart=41337&viewcart=true&cart_version=2`

- Theme 191350997299 "Preview - free hat mini cart (9 Dec)", unpublished: this PC's working tree of
  `main` as it was on 9 Dec, plus the free-hat CSS (rebuilt) and `spy-free-gift-tap.js`. The live gift
  widget's tag (322805) is left out, as at go-live, so it can't add a second hat.
- `preview_smart_cart=41337` shows the Rebuy cart copy; Rebuy's own preview bar can end it.
- Both parts are needed. Without `preview_theme_id` (Rebuy's admin Preview button gives only the
  cart part), the copy runs on the live theme: the bar has no styles, and the live widget 322805 adds
  a second hat. Sylvain saw exactly that on 10 Dec ("I missed the theme"). It is what go-live steps
  1 and 3 (9.5) prevent.
- My own check of this link was stopped by the store's bot check (429 after the day's test runs), so
  it was first seen by Goran. The same code passed all five tap steps above on the copy's preview.
- Delete the theme when it is no longer needed (it is not the GitHub `spy-v2/main` theme).

### 9.10 Smoothness fixes from the 9 Dec review (9–10 Dec)

Goran picked fixes 1, 2 and 6 and the card title limit from `audit/mini-cart-review-2026-12-09.md`
("start"). Items 3–5 (suggestions reload, the extra cart call, Rebuy's +0.7 s) and the tap-only
decision (§3 of the review) are still open.

| Review item | Before | Now |
|---|---|---|
| 1.1 cart drops under $150 | the hat shows ~1 s as a **$35 line with a bin, at the top**; the bar says Added at $120 | the bar says `$30 away` at once and slides open; in the same 0.3 s the hat line (still FREE GIFT) fades and folds away, as if it goes back into the bar |
| 1.2 + ADD | 1.1 s with no answer, then the bar **jumps** 135 → 72 and the hat line comes in without its picture | + ADD dims at once (~50 ms after the tap); the bar folds 135 → 72 while the hat line grows in **with** its picture, both in 0.3 s |
| 1.7 add before Rebuy starts | the theme's drawer (no hat bar) stays open | Rebuy's cart opens by itself the moment Rebuy is ready; the drawer closes |
| 2 You Might Also Like | colours wrap to 2–3 lines, cards 233 px | one line ending in "…", cards inside 208–218 |

**How:**

- `src/rebuy/progress-bar.html`
  - `added` needs the tier reached **and** the hat line. Under $150 the line is only on its way out.
  - The hat row is never removed. It sits in `.spy-mc-hat__more` > `.spy-mc-hat__fold` and folds
    away in the Added state, so the bar slides and the bar photo never has to load again.
  - + ADD is removed in the Added state; Rebuy's focus keeper then moves focus to the close button.
  - While + ADD shows, a hidden `<img>` loads the hat at 480 × 480, the cart line's own address.
- `src/rebuy/cart-items.html`: `free` is also true for a gift line that has a price because its tier
  is no longer reached. That line gets `spy-mc-item__info--leaving`.
- `src/rebuy.css`
  - Bar fold: grid rows `1fr → 0fr`, opacity, and −10 px for the bar's gap, 0.3 s ease. The bar's
    bottom margin moves with it. The 72 px minimum is on every state, so the bar never dips on the
    way back.
  - Hat line in: from `@starting-style` (0 high, clear) to 97 px, 0.3 s ease, the same as the fold,
    so the two cancel out. It has to be a transition: the line's 97 px is `!important`, which a
    keyframe animation can't move. Browsers without `@starting-style` show the line at once.
  - Hat line out: the `--leaving` line goes to 0 high and clear in 0.3 s. Rebuy gives the line a new
    element when its price changes, so a second `@starting-style` starts it from full size.
  - The line is clipped while it grows or folds (6 px spare for focus rings).
  - + ADD with `aria-busy="true"`: 50 % and no taps.
  - Grid cards: title and link take the card width (`display: block`). The colour is one line with
    "…". Before, the link sized itself to its text, so one long line pushed it past the card.
  - `prefers-reduced-motion`: no slide, fade or fold.
- `assets/spy-free-gift-tap.js`: sets `aria-busy` on + ADD at the tap. It clears after 10 s if Rebuy
  never answers. On success the button is gone anyway.
- `assets/spy-cart-handoff.js`: when Rebuy takes over and the theme drawer is open, `claim()` calls
  `SmartCart.show()`. The existing `rebuy:smartcart.show` listener closes the drawer and moves focus.

**Folded, not yet removed:** for about a second the hat is still in the Shopify cart while its line is
folded. Rebuy removes a gift that is no longer earned after every cart change and on every page load
(`updateFreeProducts`, read 10 Dec), so it can't stay hidden for long. If that call ever failed and
the shopper went straight to checkout, checkout would list the hat at $35. Rebuy's own total already
leaves gift lines out, so the mini cart was never the place that showed it.

**Tests:** `scripts/cart-motion-lab/check.mjs` reads one lab run: 12 checks for the review items
(C1–C12) and 3 for "still works" (R1–R3: step end states, one hat in the Shopify cart, no script
errors). `PATCH=1` swaps the working tree's two templates (in all four places they sit in the copy's
settings) and three assets into the test browser only.

- C10: the leaving hat may be full strength for 100 ms at most (the fold's first frame; snapshots
  are not frame exact). The old $35 line stayed so for about a second.
- C11: each card's colour inside the card and the model name centred (±2 px).
- C12: Google's layout shift score (worst window: shifts over 0.5 s after a tap, gaps under 1 s)
  for + ADD and for the drop, each no worse than before the fixes (0.085 on the phone).

| Run | Result |
|---|---|
| preview as saved (before), desktop | C1–C6, C8–C11 fail; R1–R3 pass |
| first fixes, phone | all passed, but C12 (added later) gives 0.105 / 0.195: the slides made layout shift worse on phones |
| + 72 px on every state, hat line grows in | + ADD 0.076; the drop 0.224, because Rebuy's new line element grew in again from 0 |
| + leaving line folds away, grow-in for new hats only, phone | all pass: + ADD 0.077, drop 0.072 |
| all fixes, desktop | all pass: + ADD 0.012, drop 0.011 (before 0.013 / 0.020); Figma spec check: added state 9 differences instead of 10 (the card height is fixed; the 9 are the agreed free-hat layout) |

Why the slides needed care: Google counts a shift that comes more than 0.5 s after the tap, and
Rebuy's answer takes about 1.1 s. A 0.3 s slide is many small shifts that add up to about one jump.
So the slide alone doesn't lower the score. What lowers it is moving things together: when the bar
shrinks while the line grows, the list under them hardly moves.

Side note, phone: on the early-add path, the theme drawer's own slide counts as layout shift (0.19
in, 0.17 out). That is Horizon's drawer animation. Google scores the worst window, so the hand-over
doesn't make the page worse.

**On the preview (10 Dec, ~00:45):**

- Theme 191350997299 has the three assets (`shopify theme push --only …`; pulled back, checksums
  equal the repo).
- **Not yet saved:** the two templates in Rebuy copy 41337. Chrome with the extension was not
  connected. Until they are saved, the preview runs the new CSS and scripts with the old bar and line
  logic: busy state, cards, hand-over and grow-in work, but the $35 flash is still there, and + ADD
  bounces (the old bar jumps, then the new line grows).
- To finish: save `src/rebuy/progress-bar.html` and `src/rebuy/cart-items.html` into copy 41337 (one
  Monaco model at a time, then top Save → Yes). Re-read the cart JSON and hash-check both. Then run
  the lab without `PATCH` on desktop and phone; `check.mjs` must pass.

**Saved, Dec 10 ~10:50 AM PT** (Goran: "check current new version mini cart and fix the yesterday's
issus"). Until then the copy still held the Dec 8 templates (last saved Dec 8, 6:16 PM PT), so the
preview showed none of the template fixes.

- Both templates are saved in copy 41337: `saved-templates.mjs` prints `same` for all three, in both
  places each one sits. The copy is still off; the live cart 38089 is untouched (last saved Oct 19).
- The preview theme's three cart assets equal the repo. Its `tailwind.css` and `theme.liquid` differ
  only by PDP gallery rules, the consent fix and the left-out widget 322805.
- The lab, as saved (no `PATCH`): all checks pass on desktop and phone. Layout shift for + ADD 0.012 /
  0.072, the bin 0.000 / 0.002, the drop 0.011 / 0.073 (desktop / phone). Screenshots of every state:
  `audit/mini-cart-figma/review-2026-12-09/saved-desktop-states.png` and `saved-phone-states.png`.
- Saving trick: put the files into the editor page with a file input, then replace the whole Monaco
  model with `editor.executeEdits` (one template at a time) → View Changes → top Save → Yes. Rebuy's
  own preview pane in the editor says "Preview unavailable"; it said so before the save too.

### 9.11 The hat's bin (10 Dec)

A tester sent a screenshot of the hat line on the preview with "I'm not able to remove it". The Figma
draws no remove control (§3, §6 row 8, §8 Q7), so the build had none.

**What changed** (the two Rebuy templates, and one CSS rule pair for the list's gap):

- `cart-items.html`: the $0 progress-bar gift keeps the cart's small bin, right of `FREE $35`, where
  the stepper sits on other lines. A hat on its way out has none, and neither has a gift-widget gift
  (the widget adds its gift back).
- Rebuy does the rest: `removeItem` on a progress-bar gift calls `removeFreeProduct`, which takes the
  line out and puts the hat on the declined list (`_rdeclinedgifts`), so Rebuy doesn't add it back.
  The bar goes back to Unlocked + ADD, and + ADD adds the hat again.
- Motion: the tap marks the line (`item.spyLeaving`). The line folds with the same `--leaving` fold
  as under the threshold, and the bar opens in the same 0.3 s (`progress-bar.html`: `added` skips
  a marked line). + ADD shows disabled until Rebuy has taken the hat out; Rebuy ignores a tap then.
- Why a mark and not Rebuy's status: with the bin alone, Rebuy's spinner showed on the bin at once,
  but it turned back into a bin at about +0.9 s while the line was still there. At +1.2 s the line
  vanished at full size and only then the bar opened: the list jumped up 97 px, then slid down 63 px.
  Rebuy sets the line back to "ready" when `/cart/update.js` answers, about 0.3 s before
  `/cart.json` takes the line out, so a fold tied to "removing" would open again for that moment.
- The list's 8 px gap (`ul[data-smartcart-items]`, flex gap) now folds with the line (`margin-top`
  0 → −8 px) and grows in with a new hat line (−8 px → 0). Before, the folded line still held the
  gap, and Rebuy taking it out moved the list 8 px at +1.2 s. On the phone that small move, together
  with the total row losing "You're saving $35" in the same frame, scored 0.089: Google multiplies
  the union of the moved areas (the big You Might Also Like box) by the largest distance (169 px of
  the total's amount). The fold and the bar's slide start at the tap, inside Google's 0.5 s grace
  window, so they don't count.

**Tests:** after + ADD the lab taps the bin (`remove-hat`), then + ADD again (`re-add-hat`), with an
8 s pause before each (each cart change makes Rebuy fetch 6 lists, and the store answers a burst
with 429). Then the drop under $150 runs as before.

- C13: the FREE GIFT hat line has a bin.
- C14: the tap is answered within 400 ms; the line is folded before Rebuy takes it out (never gone
  at full size); the Shopify cart has no hat; the bar is on Unlocked with + ADD on.
- C15: + ADD brings the hat back: one hat in the Shopify cart, bar Added.
- C9c: the bar slides open. C12 also scores `remove-hat`.
- C1 changed: a bin on the FREE GIFT line is fine; a bin on a hat at full strength under $150 (the
  old $35 line) still fails.
- Recorder fixes: the hat line's opacity is now sampled every frame (`hatOp`), and C10 uses it (it
  read 118 ms on a run where the frames show 2–3 frames; snapshots only come on DOM changes). Rebuy's
  spinner is found by `data-icon` / its spin class: `rebuy-icon` renders as a span, so the old
  selector never matched.

| Run | Result |
|---|---|
| bin only, desktop | C13 passes; the hat leaves the Shopify cart and the bar goes back to Unlocked. C14 fails: the line gone at full size (it also says "first answer +1158 ms", but the frames show Rebuy's spinner at +115 ms: the recorder looked for the wrong element, fixed). C15 blocked: `/cart/add.js` 200, then `/cart.json` 429 (rate limit) |
| bin + fold, desktop | all pass except C10 (118 ms: the snapshot gap, see the recorder fixes): the tap answered at +237 ms, layout shift for the bin 0.015 |
| bin + fold, phone | all pass except C12: the bin step 0.089 (the list gap, see above) |
| + gap fold, phone | all pass: the bin 0.002, + ADD 0.072, drop 0.074; C10 per frame 10 ms; tap answered at +112 ms |
| + gap fold, desktop | all pass: the bin 0.000, + ADD 0.011, drop 0.012; C10 per frame 5 ms; tap answered at +53 ms (Rebuy's spinner); Figma spec check: only the bin is new |

Figma spec check: one new difference, on purpose: "no remove (x) button: design none, live 1
visible". The hat line's text did not move.

**On the preview (10 Dec, ~01:30):** `assets/spy-rebuy.css` with the gap fold is pushed to theme
191350997299 (pulled back: all three assets equal the repo). The bin itself is in the two templates,
which still have to be saved into copy 41337 (Chrome was not connected). Until then the preview has no
bin. **Saved Dec 10 ~10:50 AM PT: the bin is on the preview now, and C13–C15 pass as saved (9.10).**

### 9.12 Figma update: the hat's − 1 + box, and FREE $35 at step 1 (10 Dec)

The Figma changed after 7 Dec in two places (`get_metadata` of page `181:2` compared with the 7 Dec
dump, then `get_design_context` of `198:288` and `207:572`; 1:1 pictures saved as
`audit/mini-cart-figma/free-hat-gift-line-2026-12-10.png` and `free-hat-bar-step1-2026-12-10.png`):

- **Hat line `198:288`:** a visible stepper `292:27` (64 × 30, border 1.2px `#DEE2E9`, radius 2,
  16px icons, `1` in DIN 500 14 `#232B38`) right of `FREE $35`. The price row is 30 high, the text
  column 70 (was 54). The old hidden stepper `198:296` is still there and still hidden. This is the
  designer's answer to "I'm not able to remove it".
- **Step-1 bar `207:572`:** the hat price reads `FREE  $35` (orange FREE, struck grey $35), as
  Unlocked. Nothing else in the bar changed.

**Built** (the two Rebuy templates and `src/rebuy.css`):

- `progress-bar.html`: the hat price is `FREE  $35` in every state (the plain `$35` is gone).
- `cart-items.html`: the progress-bar gift gets our own − 1 + box (`.spy-mc-item__gift-stepper`,
  the same classes, so the same look as other lines). Rebuy draws no stepper on a progress-bar gift,
  so it is ours. The minus does what the bin did: `removeItem` plus the `spyLeaving` mark, so the line
  folds and the bar goes back to + ADD (9.11). The + is off: one free hat per order. A hat on its way
  out (priced, under $150) gets both off. The bin is gone from free gift lines.
- `rebuy.css`: the gift line no longer drops the foot's 30 px height, so the column is 70 like the
  Figma's. Comments only otherwise.

**Lab:** the remove step taps the minus (`HAT_MINUS`). C13 is now "the hat line has the − 1 + box:
minus on, plus off, no bin". C1, C14 and C15 read "minus" for "bin". `compose.py` compares the hat
line and the step-1 bar with the 10 Dec pictures.

| Run (PATCH=1) | Result |
|---|---|
| desktop | all pass: + ADD busy at +59 ms, Added at +1390 ms; the minus answered at +62 ms; layout shift + ADD 0.011, minus 0.000, drop 0.011; C10 16 ms |
| phone | all pass: + ADD busy at +58 ms, Added at +1564 ms; the minus answered at +74 ms; layout shift + ADD 0.073, minus 0.002, drop 0.074; C7 hand-over OK; C10 15 ms |
| desktop, as saved (no PATCH) | all pass: + ADD busy at +99 ms, Added at +1192 ms; the minus answered at +67 ms; shift 0.012 / 0.000 / 0.011. The last 4 steps stayed at $120: Shopify answered 429 on `/cart.json` and `/cart/change.js` (rate limit after the day's runs), as in 9.11 |
| phone, as saved | the store's bot check (429 "Just a moment...") stopped it at the first page load; queued again after 18 quiet minutes |

The hat line and the Added bar are pixel-identical in the patched and the saved desktop runs, so the
preview's older `spy-rebuy.css` draws them the same.

**Saved Dec 10, 11:37 AM PT** into copy 41337 (one template per save, the 9.10 way):
`saved-templates.mjs` prints `same` for progress-bar, cart-items and cart-subtotal in both places;
the copy is still off; live cart 38089 untouched (on, last changed 19 Oct). `assets/spy-rebuy.css`
was not pushed to the preview theme again: the only change is the dropped `min-height: 0`, and the
− 1 + box is 30 high anyway, so the preview draws the same. Comparison sheets:
`audit/mini-cart-figma/free-hat-pixel/diff-gift-2026-12-10.png`, `diff-step1-2026-12-10.png`.

**Pixel check:** step-1 bar 4.4% of pixels differ, the hat line 5.5%: the known §9.6 items (track,
fill share, hat photo, DIN for Barlow) plus the grey +. The − 1 + box sits where the Figma puts it
(top 54 vs 53.5, 30 high) and the column is 70–71 high (DIN's 12px label line is 15, Barlow's 14).
The text inside each line box sits 2–3 px higher than the Figma's Barlow: the same font swap as the
other cart lines since October.

### 9.13 The old widget's hat (10 Dec, afternoon)

**Seen** (Goran's screenshot, about 12:20 PM PT): a cart at $161 with a FREE GIFT hat line that had no
− 1 + box, while the bar said "You unlocked a FREE Trucker Hat!", Unlocked, with + ADD.

**Cause:** that page still ran the live gift widget 322805. Its div is in `layout/theme.liquid` on the
GitHub theme spy-v2/main (188282798387) and on live. Only the preview theme 191350997299 leaves it out.
Since e47f73e, main also has the new cart CSS and the tap script, so 41337 looks right there.
- The widget adds its own hat: $0 by its Function, `_attribution` "Rebuy Gift with Purchase",
  `_widget_id` 322805, no `_tier`.
- The bar only counted a hat with the tier's `_tier`, so it offered + ADD, which would put a second
  free hat in the cart.
- The line has no box because Rebuy draws its normal −/+ on a widget gift, and the October live fix
  11e8b27 (Noibu #75, #194) hides them: the widget puts the gift straight back.

**Fixed** (`progress-bar.html` only): `added` also counts a $0 line of the tier's hat product, wherever
it came from. With the widget's hat in the cart, the bar reads "FREE Hat added to your cart" / Added and
shows no + ADD. The tap script is unchanged: it keeps the tier declined while no `_tier` line is in the
cart, so the progress bar never adds a second hat either.

**Not changed:** the widget's hat line keeps no box. A box with both buttons off was tried in
`cart-items.html`, but the 11e8b27 rule hid it too. Showing it would need a theme CSS change that also
reaches the live cart's October template, for two dead buttons, so it was reverted. The case ends when
the widget goes off (9.5 step 3).

**Also seen** (Goran's Chrome on main, 12:38 PM PT): the widget adds its hat on page load even when the
progress bar's hat is already in the cart, so that cart had two free hats. Nothing in the cart
templates can stop the widget. So: preview only on 191350997299, and step 3 of 9.5 stays "at one
moment".

| Run | Result |
|---|---|
| main 188282798387 (widget on), desktop, PATCH=1 | at $180 the widget's hat came in and the bar said Added, no + ADD; the Shopify cart held one hat ("Rebuy Gift with Purchase", 0 of 3500); at $120 the widget took it out and the bar went back to "$30 away" |
| preview 191350997299, desktop, as saved | all pass: + ADD busy at +55 ms, Added at +1347 ms; the minus answered at +85 ms; shift + ADD 0.012, minus 0.000, drop 0.011. The last 3 steps stayed at $120 (rate limit, as in 9.12) |
| preview 191350997299, phone, as saved | first try: the store's bot check (429) stopped it at the first page load. After 20 quiet minutes (both templates saved by then): all pass, C16 included: + ADD busy at +71 ms; the minus answered at +69 ms; shift 0.073 / 0.002 / 0.073; C7 hand-over OK; the $35 widget hat showed − 1 +, its minus took it out (Shopify cart: goggles only) |

**Saved Dec 10, 12:37 PM PT** (20:37:21 UTC) into copy 41337, one template: `saved-templates.mjs`
prints `same` for all three; the copy is still off; live cart 38089 untouched (on, last changed 19 Oct).

**The widget's hat left behind** (Goran's phone screenshot, about 12:50 PM PT): on the preview theme the
cart held only the widget's hat, now $35 (`_widget_id` 322805, under $150), with no − 1 + box and no bin,
so it could not be taken out. No widget runs on that theme to remove it, and after the switch real
carts can keep such a hat too. Rebuy draws its normal −/+ on a widget gift (no bin then), and the
11e8b27 rule hides them.
- **Fixed** (`cart-items.html`): a gift-widget line that costs money gets no property classes, so
  the 11e8b27 rule leaves its − 1 + alone. It reads as a normal $35 line: minus takes it out, + buys
  another. A $0 widget hat keeps the class, so its dead buttons stay hidden. Only that rule uses the
  property classes (checked in all theme CSS and JS).
- **Lab:** a new last step puts a $35 widget hat in by hand (the widget's own properties), checks
  the box is shown with the minus on, taps it and reads the cart (C16; `STALE=0` skips it). C1–C15
  stop before that step, as the hat is meant to look paid there.
- **Seen in Goran's Chrome** (preview theme, his own cart, nothing pressed): the $35 hat line shows
  `− 1 +`, minus on, no property class.
- **Saved Dec 10, 12:57 PM PT** (20:57:03 UTC), cart-items only: `saved-templates.mjs` all `same`;
  the copy is still off; 38089 untouched.

### 9.14 Shopper test in Goran's Chrome (10 Dec, about 1:30–2:00 PM PT)

Preview theme 191350997299 with copy 41337, desktop 1920 wide, real clicks. The cart was empty before
and is empty after.

**Open issues**
1. **The full cart page (`/cart`) does not guard the hat.** The theme's cart page has no free-hat
   logic, and Rebuy's bar logic does not act there.
   - Cart dropped under $150 on that page (goggles 3 → 2, $120): the hat stayed at $35, total $155.
     A shopper can check out with it.
   - The hat's quantity box offers 1–10. Picking 2 split the line: one hat $0 (Free Gift), one at
     $35, total $215. Rebuy took the extra hat out only after the next page opened.
2. **Before Rebuy is ready, the bag opens the theme drawer.** Rebuy's script starts at the page's load
   event and was ready about 12 s (PDP) to 20 s (home) after the page opened. Until then the theme
   drawer is the cart: "You unlocked Free Shipping!" at the top, no hat bar, and the hat line has a
   working + and an editable quantity. When Rebuy is ready it closes that drawer and opens its own
   cart with the same lines (checked).
3. **Small, keyboard and screen reader:**
   - The hat line is first in the list markup but shows last (CSS `order: 1`), so Tab and screen
     readers reach it before the products.
   - The first Tab in the open cart jumps to the accessiBe widget at the top of the page (accessiBe
     takes the first Tab on every page). After that, Tab stays in the cart and loops from Checkout
     back to Close.
   - The items list is a Tab stop itself (`tabindex="0"` on the `ul`): Rebuy's stock markup, also on
     the live cart.

**Fix idea for 1 and 2 (theme only):** on `/cart` and in the theme drawer, show the free hat's quantity
as a fixed 1 (remove still works), and take the hat out when the cart drops under the tier's amount,
as Rebuy does in the mini cart. Not done; waits for Goran.

**Passed:** exactly $150 → Unlocked + ADD; + ADD → FREE GIFT line with − 1 + (minus on, + off),
"You're saving $35", total $150 ~~$185~~; hat minus → Unlocked + ADD again, and re-adding works;
dropping under $150 in the mini cart takes the hat out; a suggestion card's + ADD shows "ADDING…";
$60 → $120 → $180 reads "$90 away" → "$30 away" → Unlocked; an add before Rebuy was ready ended in
the Rebuy cart; the bag icon puts focus on Close; Esc, X and an outside click close the cart and
focus goes back to the bag; nothing covers the Checkout button; a full PDP load had no console
errors and no failed requests (600 checked).

**Not a bug:** once the sunglasses' minus seemed to take out the hat. The browser tool's element
finder had picked the hat's button. A real click on the sunglasses' minus sent the sunglasses' line
key (network log), and then Rebuy took the hat out under $150, as it should.

**Not covered here:** phone size (the Chrome window would not resize). The phone lab run in 9.13
covers it.

**Main through the admin's Preview button (Goran, about 2:15 PM PT):** "the free hat is added
automatically, with no + or − and a different style". Seen again in his Chrome on spy-v2/main:
- The admin's Preview opens only the theme. Rebuy's preview mode for 41337 was still on in that
  browser, even in a new tab, so main showed the new cart and the old widget together.
- At $150 the widget 322805 put its own hat in (`_widget_id` 322805, $0). The line reads FREE GIFT /
  FREE $35, but Rebuy's normal −/+ on it is hidden by the 11e8b27 rule, so it has no box. Our − 1 +
  box is only on the progress bar's hat.
- Expected until step 3 of 9.5. His cart was put back as it was (Boundless ×4, $120).

### 9.15 Main ready for the test (10 Dec, afternoon)

Goran: "make the main theme perfectly for my test." Three theme changes, so spy-v2/main acts like the
preview theme in a browser that previews 41337, and the issues of 9.14 are closed:
1. **Old widget off while previewing a cart copy** (`layout/theme.liquid`). Rebuy keeps its cart
   preview in the cookie `_rpreview_smart_cart` (seen: `41337`, plus `_rpreview_smart_cart_version=2`),
   in every tab. An inline script right after the widget's div removes the div when that cookie is
   there, long before Rebuy starts (Rebuy loads at the page's load event). Shoppers never have the
   cookie, so they keep the widget until step 3 of 9.5. Rebuy's admin Preview button (cart only, on the
   live theme) also works once a copy of main is live.
2. **The free gift's quantity is fixed** (`snippets/cart-products.liquid`, `snippets/quantity-selector.liquid`)
   for a line with `_tier`, or with an `_attribution` of "Tiered Progress Bar" or "Gift with Purchase".
   - /cart: the box offers only the line's quantity, with no caret.
   - Theme drawer: the input gets `min` = `max` = the quantity and `readonly`, so the theme's cart
     selector turns − and + off itself (it resets a server `disabled` on every update anyway).
   - Not `disabled`: Checkout posts `#cart-form`, and a disabled box is left out of the post, so every
     later `updates[]` value would land on the wrong line.
   - Remove still works.
3. **A paid gift leaves** (`assets/spy-free-gift-guard.js`, module). On /cart, and in the theme drawer
   before Rebuy owns the cart, a progress-bar gift line that costs money (its discount stopped) is taken
   out with `/cart/update.js`. This runs after each theme cart change and when /cart opens. The theme's
   own `CartLinesUpdateEvent` then refreshes the cart lists and the bag count. Where Rebuy owns the cart,
   Rebuy does this itself.
4. **A leftover widget hat leaves** (same script). On a page where the old widget doesn't run (its div
   was removed by the preview check in 1), a "Rebuy Gift with Purchase" line leaves the cart when the
   page opens, before Rebuy starts. Seen right after the first push: Goran's cart still held the hat
   the widget had added minutes before (`_widget_id` 322805, $0), with no − 1 + box and nothing left
   to take it out. Shoppers keep the widget, so this never runs for them.

**Pushed** d7c97b6 (1–3) and 08a78f6 (4) to main, Dec 10 PT. **Tested on spy-v2/main in Goran's Chrome**
(preview cookie on):
- The widget's div is gone, and his leftover widget hat left at 7.7–9.6 s (this preview page parses
  slowly; DOMContentLoaded 6.2 s).
- At $180 the bar showed "You unlocked a FREE Trucker Hat!" with + ADD; nothing came in by itself.
  + ADD gave the FREE GIFT line with − 1 + (minus on, + off); its minus took it out again.
- /cart: the hat's box offered only "1", with no caret. Boundless 6 → 4 ($120): at +2 s the hat
  showed $35 (total $155); by +7 s it was gone, with total $120.00 and a bag count of 4, and no page reload.
- Theme drawer at 13.9 s (before Rebuy): hat input value 1, min 1, max 1, read-only, not disabled;
  − and + off; Boundless − and + on.
- No console errors on a full load.
- Headless shopper, no cookie: the widget's div stays.
- Cart left at Boundless Black ×6, no hat.

### 9.16 Go-live (Dec 10, ~3:30 PM PT)

Goran: "go live", then "I have loged in cli continue your work and you can control the browser".

**Theme**, pushed to live "PROD - Video Update - 11/18." (190738235699) at 23:33 UTC with
`--nodelete --allow-live`. The 8 files were built from live's own files, plus only the free-hat changes.
- New files: `spy-free-gift-tap.js` and `spy-free-gift-guard.js`.
- `layout/theme.liquid`: the 2 script tags, and the widget div with its preview check.
- `snippets/cart-products.liquid` and `quantity-selector.liquid`: the fixed gift quantity. Live still
  has the 18 Nov markup, with no quantity labels; the hunks were applied to that.
- `spy-cart-handoff.js`: the hand-over line.
- `spy-rebuy.css`: main's file. Live was exactly main@e47f73e~1, so 42 rules were added and none removed.
- `tailwind.css`: live's file with one token, `--color-spy-mc-track:#e5e5e5`, after `--color-spy-mc-band`.
- Checks: a pull-back gave 8/8 equal. Shopper check with the old cart still on: no Liquid errors, the
  widget still added its hat, and /cart showed that hat with a one-option box.
- Backup and rollback: `C:\spy-backups\live-2026-12-10-free-hat\` (README inside).

**Rebuy:**
- 23:37:13 UTC: Smart Cart list → "SPY mini-cart (free hat)" ⋮ → Enable → "Yes, enable Cart".
  The API then showed 41337 enabled and 38089 off.
- 23:38:49 UTC: Widgets → Gift with Purchase 322805 → Edit → Live Mode off → Save → Save Changes.
  The list shows "Offline"; `isDraft` stays false.

**Rebuy's storefront config lags.** Shoppers get Rebuy's setup from `cdn.rebuyengine.com/onsite/js/rebuy.js?shop=…`
(`x-rebuy-config: stitched`, `x-rebuy-loader-cache: HIT age=…`, rebuilt about every 5 minutes). It embeds
the active cart's whole settings (`"smart_cart":{"id":38089,…}`) and a `cache_key`. Every cached settings
URL hangs on that key and is immutable.
- 20 minutes after the switch it still held 38089 and key `1796936223`. That key is 20:57:03 UTC, the
  cart-items save into 41337, and its first CDN copy dates from about 21:32. So that save took about 35 minutes to reach shoppers.
- An editor save at 23:54 (title + trailing space, then reverted at 23:59) changed nothing within 3 minutes.
- Neither the Enable nor the widget save rebuilt it right away.
- **Live for shoppers at 00:00 UTC (4:00 PM PT).** The loader then held `smart_cart 41337` with key
  `1796947152`, which is 23:59:12 UTC: the editor save that took the title's space out again. So it is an
  editor save that publishes (here within 2 minutes); the list's Enable alone didn't in 20 minutes.
  Next time: Enable, then make one editor save, and check the loader.

**First live shopper check (00:01 UTC, new visitor, no preview).** Cart 41337, free-hat bar, hat line − 1 +
(minus on, + off), "You're saving $35", $150 ~~$185~~, no console errors. But this visitor's cart was at
$150 before Rebuy started, and Rebuy added the hat by itself ("FREE Hat added to your cart") instead
of showing Unlocked + ADD.
- Likely cause: the tap script knows the tier only from an earlier page (localStorage `spy-gift-tiers`).
  A first-time visitor has none, so Rebuy's first decision comes before the declined mark exists.
- Returning visitors, and adds made after Rebuy starts, get + ADD.
- The hat is still free and its minus works, so it acts like the old widget did. Being checked (A in the
  queued live checks).

**Confirmed and fixed (Goran: "go").**
- Check A, a new visitor with the declined mark set before Rebuy loaded: "You unlocked a FREE Trucker Hat!" +
  ADD at $150, no hat.
- Fix: a theme setting, Cart → Rebuy Smart Cart → "Free gift tier" (`rebuy_free_gift_tier`, default
  `aec571e3-ef32-4292-9c09-b503a5263583:15518435705139`), goes on the tap script tag as
  `data-free-gift-tiers`. The tap script uses it when no tiers were seen on an earlier page.
- Main d8cdaca. Live at 00:26 UTC (4:26 PM PT): live's own theme.liquid, settings_schema.json and the new
  tap script; pull-back 3/3 equal; backup in `live-before-push2/`.
- Verified on live in Goran's Chrome, made to look like a first visit (no tiers seen, no mark), with
  $150 in the cart before Rebuy:
  - the mark was set at page start;
  - Rebuy showed Unlocked + ADD, and + ADD gave FREE GIFT − 1 + with $150 ~~$185~~;
  - removing the sunglasses took the hat out too; no console errors.

**Carts from before the switch.** A hat with the old widget's properties still gets $0 from that widget's
discount ("Free Hat"), although the widget is Offline.
- Shoppers keep that free hat. The bar counts it as the added hat (9.13), so no second hat is offered.
  Its line has no − 1 + box (11e8b27 rule); /cart's REMOVE works.
- In a browser with Rebuy's preview cookie, the guard takes it out at page start (9.15 point 4).
- If one engine for everyone is wanted, removing the widget div from live's theme.liquid would make the
  guard clean these up for all shoppers (they then see Unlocked + ADD).

