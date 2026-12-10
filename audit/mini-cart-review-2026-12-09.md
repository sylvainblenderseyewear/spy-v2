# Mini cart review: design and smoothness, 9 Dec 2026

Goran: "check current mini cart state and find issues. what is different design and what is not smoth"

**Status, 9 Dec (late):** fixes for 1.1, 1.2, 1.7 and the card height (§2) are made and tested
(Goran: "start"). What changed and the test results: `audit/page-spec-mini-cart-free-hat.md` §9.10.
Still open: 1.3–1.6 and the decision in §3.

**10 Dec:** Sylvain could not remove the hat on the preview ("I'm not able to remove it"). The hat
line now has the cart's small bin; it folds the line while the bar goes back to + ADD (spec §9.11).

**Dec 10, ~10:50 AM PT:** the two cart templates are now saved in Rebuy copy 41337, so the preview
link shows every fix (1.1, 1.2, 1.7, the cards, the bin). Before that, the copy still held the Dec 8
templates. The lab with nothing patched in passes on desktop and phone (spec §9.10, "Saved").

**Dec 10, 11:37 AM PT:** the Figma changed after 7 Dec, and the build follows it now (spec §9.12).
The hat line has the normal − 1 + box instead of our bin: the minus takes the hat out, and the + is
off (one free hat per order). Under $150 the bar's hat reads `FREE $35`. Both templates are saved in
copy 41337. The lab passes on desktop and phone with the new files patched in, and on desktop as
saved (the phone run as saved was stopped by the store's bot check; queued again).

**What was checked:** the free-hat mini cart as Goran's preview link shows it: unpublished theme
191350997299 "Preview - free hat mini cart (9 Dec)" plus the Rebuy cart copy **41337** (the real $0
discount). It was used like a shopper, on desktop 1440 and on a phone (390 × 844, touch):

1. Add to Cart on a product page.
2. Quantity +1, then +1 again, so the cart crosses $150.
3. Tap + ADD.
4. Quantity −1, so the cart drops back under $150.
5. Remove the last item, then close and reopen the cart.

Every painted frame was saved, with a timeline of what changed, layout shifts, slow frames and every
cart and Rebuy call. Nothing live was changed. Only the test browser's own cart was used, and it was
emptied at the end.

Evidence is in `audit/mini-cart-figma/review-2026-12-09/`: filmstrips (time after the tap above each
frame), screenshots and the two timelines. The lab that made them is in `scripts/cart-motion-lab/`
(see the end).

**Good news first:**
- Totals are right: $180 with the hat at $0, "You're saving $35", $215 struck.
- The cart slides in and out smoothly (about 0.4 s).
- The + and − buttons show a spinner while they wait.
- A quick double tap on + ADD adds one hat only (checked on the phone).
- The free-hat parts match the Figma boxes (§2).

---

## 1. Not smooth

Ranked by how much a shopper notices. "New" = comes with the free-hat build. "Live too" = today's
live cart 38089 does the same.

### 1.1 Dropping under $150: the hat turns into a paid $35 item for about a second (new)

After − takes the cart from $180 to $120, for **1.0 s (desktop) to 1.2 s (phone)** the cart shows:

- the hat as a normal line: `Orange Camo Trucker Hat · $35` with a bin button;
- that line **jumps to the top of the list** and pushes the goggles down 105 px;
- the bar still says `FREE Hat added to your cart · Added`, and the title count still includes the hat.

Then Rebuy takes the hat out. The bar grows back to 135 px with `$30 away`, and the list jumps a second
time. The hat picture in the bar is blank for another 0.35 s (desktop) to 0.6 s (phone).

Pictures: `1-drop-below-150-desktop.jpg`, `1-drop-below-150-phone.jpg`.

**Cause.**
1. Shopify's discount stops when the cart drops under $150, so the cart answer prices the hat at $35.
2. Rebuy removes the hat at once (`/cart/update.js`), but that call and the cart read after it take
   about 1 s. The $35 line shows in between.
3. Our templates read that $35 line as a normal item. In `cart-items.html`, `free` needs a $0 price.
4. The "gift line last" CSS only matches $0 gift lines, so the $35 one takes Rebuy's newest-first
   place at the top.
5. In `progress-bar.html`, `hb.line` counts the gift line as "added" even when the tier is not reached.

**Fix idea (small, template + CSS, then re-save on the copy 41337):**
- Count the gift line as added only while the tier is reached.
- Keep every progress-bar gift line last, whatever its price.
- While Rebuy is taking it out, show it greyed out in place, without the bin, instead of as a $35 item.

### 1.2 + ADD: 1.1 s with no answer, then everything jumps at once (new)

- After the tap, nothing changes for **1.1 s**: no spinner, and the button stays the same.
- Then, in one frame, the bar shrinks from 135 to 72 px and the list moves up 71 px. The hat line
  appears at the bottom with **no picture for about half a second**.
- On the phone this one jump scores 0.085 (layout shift). Google's limit for a "good" page is 0.1,
  and it counts this jump because it comes more than 0.5 s after the tap. Dropping under $150 makes
  another one of the same size.

Pictures: `2-add-hat-desktop.jpg`.

**Cause.**
- The button has no busy state.
- The bar and the line are re-drawn only when the cart answer comes back.
- The bar loads the hat picture at 168 px, but the cart line asks for 480 px. That is a new download
  at the moment the line appears.

**Fix idea (small):**
- Busy look on tap: a spinner, and the button disabled.
- Load the hat's 480 px picture while + ADD is on screen, so the line has its picture straight away.
- A short (about 0.25 s) height change for the bar and a fade-in for the new line, so it moves
  instead of jumping. The same height animation covers 1.1's second jump.

### 1.3 The cart opens with old suggestions, then swaps them (live too)

After Add to Cart on a goggles page (desktop, `3-cart-opens-after-add.jpg`):

| Time after the click | What the shopper sees |
|---|---|
| 1.5 s | the cart slides in. The goggles line has **no picture**. "You Might Also Like" shows **sunglasses** (Discord, Cyrus, Flynn, Fiona) |
| 2.3 s | the goggles picture appears |
| 3.3 s | all 4 suggestions **change to goggles** (Woot, Ace, Bolster, Crusher Elite AF) as **empty white boxes** |
| 3.5–4.5 s | the pictures fill in one by one |

The lock icon on Checkout Securely also appears a little after the button (under 1 s).

**Cause.** Rebuy first shows the suggestions it loaded with the page, which were made for an empty
cart. It asks again only after the add and redraws when the answer comes.

**Fix idea (medium, theme CSS + Rebuy's events):**
- Keep the grid hidden or faded while Rebuy reloads it, and fade it in when it is ready.
- Grey placeholders behind the card pictures, so a loading card doesn't look broken.

### 1.4 Suggestions reload after every change, with stutter on phones (live too)

- **Every cart answer** makes Rebuy fetch all 6 product lists again:
  - You Might Also Like (16 products);
  - the bundle box (3);
  - **the 4 empty-cart tabs (11 each)**, which are hidden while the cart has items.
- + ADD: 12 calls (2 rounds). Dropping under $150: 14 calls (You Might Also Like and the bundle
  box 3 times each, the 4 tabs twice).
- After each round a card often changes product, and its picture blinks (`imgs 3/4` in the
  timelines, 2–3 s after the tap).
- On the phone run, Rebuy's code then holds the screen for **85–156 ms** per change
  (`global-*.js`, `Response.json.then`). That was on this PC's fast processor; a mid-range phone is
  several times slower.

**Cause.** Rebuy's Smart Cart reloads every widget in the cart on each cart change.

**Fix idea:**
- Check in Rebuy whether the empty-cart tab widget (315471) can stop loading while the cart has
  items. That would mean fewer calls and less work.
- 1.3's fade also hides the blinks.

### 1.5 Extra cart round trip on + ADD and on dropping under $150 (new, small)

- After the hat goes in or out, Rebuy posts one more `/cart/update.js`. It copies its "declined"
  list into the cart attribute `_r_declined_gifts`.
- That causes another cart answer, another redraw and another round of suggestions, 1–2 s after the
  tap.
- The tap-to-add script changes that list on every add or remove, so it adds one round each time.
- Not visible on its own, but it makes 1.4 happen once more.

### 1.6 The quantity buttons take 1.4–2.2 s (live too)

The line, the bar and the total change **1.9–2.2 s after a + tap** and **1.4–1.8 s after a − tap**.

- After a + tap, Rebuy **waits about 0.7 s before it sends the change**. A − is sent at once.
  Rebuy probably does this to collect quick taps into one change.
- Then Shopify's `/cart/change.js` takes 0.6–1 s here.
- Then Rebuy reads the whole cart again (`/cart.json`, 0.3–0.75 s).

The spinner covers the wait, and the bar's fill slides (0.3 s). The 0.7 s is inside Rebuy's own
"increase" action. Only worth a look if + feels slow to Sylvain.

### 1.7 Shoppers who add in the first seconds get the theme's own cart (live too)

Rebuy takes over the bag **5–11 s after a page appears** (9 s on the product page here). The live
theme is the same: 6–15 s after the page load, measured 12 Oct. An Add to Cart before that opens the
**theme's drawer**:

- "Your Cart (1)" and "You unlocked Free Shipping!";
- prices with cents ($60.00);
- sunglass pouches as suggestions;
- **GO TO CART** instead of Checkout;
- **no hat bar**.

The drawer **stays open after Rebuy takes over**. The shopper sees the new cart only after closing it
and tapping the bag. Picture: `4-quick-add-theme-drawer-phone.png`.

The early drawer is known since the 12 Oct launch of Rebuy's cart. New with the hat: this drawer has no
hat bar and no + ADD.

**Fix idea (small, `assets/spy-cart-handoff.js`):** when Rebuy takes over while the theme drawer is
open, close the drawer and open Rebuy's cart in its place. Restyling the theme drawer to the Figma look
would be a bigger job.

### 1.8 Console

The cart adds no new errors. The rest is noise from the test browser (blocked trackers), the known
consent-tracking clash (Clarity, found 9 Dec) and preload warnings. There is one accessibility warning
on the first page when the link opens the cart: "Blocked aria-hidden … its descendant retained focus".
So something hides the page from screen readers while the focus is still in it. Not traced yet.

## 2. Different from the design

**Free-hat parts:** compared pixel by pixel again on the preview theme (`6-figma-vs-build.png`: Figma |
build | difference). The bar in all three states, the free hat line and the total row have the
**same boxes as the Figma**, as on 8 Dec (spec §9.8). What differs is the agreed list (§9.6):

- the palette orange instead of `#ED773B`;
- the AA grey `#767676` for struck prices;
- DIN has no 500 or 600 file, so Figma's 500 text shows as Regular and 600 as Bold;
- the hat photo is not stretched;
- the grey track is full width;
- the fill shows the real share;
- no small print.

**October parts:** the October spec script (1 item, desktop) gives ok 125 · DIFF 3:

- `free shipping line missing` and `first item 199 instead of 94`: by design, because the hat bar
  replaces the free-shipping line.
- **You Might Also Like cards 233 px instead of 208–218.** Colour names carry the lens now, so they
  wrap to 2–3 lines ("Gloss Orange Happy Gray Green With Black Spectra Mirror"). The Figma shows one
  short line. A 1- or 2-line limit with "…" would bring the height back. **Done 9 Dec: one line
  with "…" (spec §9.10).**

With the hat added, the same script finds 10 DIFFs. Nine come from the free-hat layout itself: the
October script expects no gift line, no hat bar and no struck total. The tenth is the same card height.

**Bundle box:** "Bundle with Accessories" is in the Figma frames but never shows. The accessories are
sold out or not published, so this is data, not theme (open since 10 Nov).

**Theme drawer in the first seconds:** a different design altogether (1.7).

**Phone, not in the Figma:** the header (48 px) and the bar stay fixed while the list scrolls.

- With the 135 px bar (Progress and Unlocked), the list keeps about 510 px of an 844 px screen.
- On a small phone (667 px tall) that is about 330 px.
- The old free-shipping line was about half as tall.
- The Figma frames are drawn unscrolled, so ask Sylvain whether the bar should scroll away with the
  items.

## 3. Logic: tap-to-add only works inside the mini cart (new, a decision)

The theme has no hat logic anywhere else: the cart page and the theme drawer have none. With tap +
ADD, the hat comes in only if the shopper opens Rebuy's mini cart and taps.

**Today's live widget adds the hat on any page**, once the cart reaches $150. Shoppers who would get no
hat with tap-only:

- those who add in the first seconds (1.7);
- those who use the theme drawer's GO TO CART;
- those who land on `/cart`.

Express checkout from a product page gives no hat either way.

**Suggestion (small, needs a test):** keep tap + ADD in the mini cart, as in the Figma, and let Rebuy
add the hat by itself on the `/cart` page. There, `spy-free-gift-tap.js` would clear its "declined"
mark, so Rebuy's own gift check adds the hat. Then nobody over $150 leaves the cart page without a hat.
First check that Rebuy runs its gift check on `/cart` and that the page shows the new line.

## 4. Testing the preview link

Rebuy saves its preview only once its script has run on the first page: 5 s on desktop, 11 s on the
phone here.

- **Wait about 10 s on the first page before clicking anywhere.** The first run here moved on too
  early, and every later page showed **today's live cart** (old free-shipping line, no hat bar).
- To tell which cart you have: the new one shows "Spend $150, get a FREE Hat" at the top.

## 5. How it was measured, and how to run it again

`scripts/cart-motion-lab/`:

- `lab.mjs` drives the cart. `DEVICE=desktop` or `DEVICE=phone`, `THEME=<preview theme id>`.
- `lab-init.js` records frames, the cart state, layout shifts, slow frames and Rebuy's events.
- `analyse.py <device>` writes the timeline and the filmstrips.
- `compose.py` makes the Figma | build | difference pictures.
- `check.mjs [log.json]` gives pass/fail for each item of this review (exit code 1 on a fail).
- `PATCH=1` swaps the working tree's two cart templates and three assets into the test browser only,
  to test a fix before it is saved anywhere. `OUT=<folder>` keeps runs apart.

Output goes to `%TEMP%/spy-cart-motion-lab/` (the frames are large). Each run uses about 4 page loads.
The store's bot check starts after about 20 quick loads, so leave a few minutes between runs.

Traps found on the way:

- The cookie popup sits over Add to Cart in headless runs. The lab removes it; nothing is clicked.
- The Rebuy preview needs the wait in §4.

Times are from this PC on its office line. Shoppers on phones and mobile networks will see the same
order of events, but slower.
