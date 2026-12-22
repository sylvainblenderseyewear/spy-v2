# Code review, 21 Dec 2026

## Status on 22 Dec 2026

| | Findings |
|---|---|
| **Fixed**, on main (70f6c52, 22 Dec) and on its preview, **not live** | 1, 2, 3, 4, 5, 8 |
| **Open** | 6, 7, 9 to 15, and the small text fix |

The 5 changed files belong together. For live, take all of them in one go:

- `assets/product-form.js`: Add to cart waits for a colour or size that is still loading, then sends that one.
- `assets/spy-colourway-switch.js`: tells the cart form that a colour is loading, and refreshes the photo gallery after the swap.
- `assets/slideshow.js`: watches the new colour's photos.
- `snippets/slideshow.liquid` and `snippets/product-media-gallery-content.liquid`: the sticker box now comes after the photos. This replaces the 14 Dec change that always printed the box.

**Tests, new code and the reviewed code side by side**

| Where | New code | Reviewed code |
|---|---|---|
| Local, cart: 29 cases, controls included | 29 pass | 13 pass |
| Local, gallery: 30 cases, desktop and phone | 30 pass | the bugs below |
| Real store, helmet with sizes: 5 quick colour, size and Add cases | 5 pass | 1 passes |
| Real store, phone: swipe after a colour tap | works | stuck |
| Real store, Rebuy cart after colour + Add | opens, right colour | not run |

These real-store tests ran before the push, on the preview of main, with the 3 script files swapped in the test browser only. The live theme showed the same two bugs on 22 Dec: the swipe is stuck, and the old colour goes in the cart.

After the push, the pushed files were checked on the same preview with Cyrus, from 3 to 9 photos, with 0, 1 and 2 stickers: 14 of 14 checks pass on desktop and 12 of 12 on a phone. That includes the stickers, which could only be tested after the push.

**Going live** (compared with the live theme on 22 Dec; needs its own go)

- Copy as they are: `product-form.js`, `slideshow.js`, `slideshow.liquid`. Live has main's old versions of these.
- `spy-colourway-switch.js` is older on live. Copying it also brings three earlier fixes from main: the stale photo after a colour tap (b7cfeef), a size picked just before a colour tap (d29339b) and a faster answer to the tap (b1a4364).
- `product-media-gallery-content.liquid` has other changes on main that are not live yet. Change only the sticker part in live's own copy.

**Also fixed on the way**

- If only one of two colours has a fit guide, the switch moved the cart form in the page, and every size picked later added the wrong size. No current product can hit this.
- The "sold out" message got lost when the colour changed while the cart was answering.
- The dots stayed on the old photo when a photo was exactly 70% in view. Browsers report that as 69.999999%.

**Seen, not tested, not fixed**

- Quick View loads colours with its own script (`assets/spy-quick-view.js`). It probably adds the old colour too.
- The express checkout buttons on the apparel and lens pages would also buy the old colour while a new one loads.

---

**Reviewed:** the 4 uncommitted files in the working tree, on top of commit e6ac79c.

- `assets/variant-picker.js` (address after fast size taps)
- `snippets/product-media-gallery-content.liquid` (sticker box always prints)
- `snippets/spy-filter-category.liquid` and `blocks/filters.liquid` ("#" labels left out of the Category filter)

**Not reviewed:** the header file deletions and the CSS and account-icon changes. They appeared in the working tree after the review started.

**Result:** 2 new problems, both from the sticker-box change. 13 older ones that were there before. Nothing holds back the other 3 files.

**How it was tested:** local test pages that run the theme's real scripts. 9 and 11 were checked in an offline render. Nothing was tested on the real store, so how often shoppers hit these is unknown.

- 1 to 5 were run a second time after the review, each with a control case that passed.
- 3 and 5 also fail with the exact `spy-colourway-switch.js` that went live on 21 Dec.
- The live `variant-picker.js` is identical to commit e6ac79c, so 4 is most likely live too.

Line numbers are from the working tree on 21 Dec.

## New: fix before the gallery change ships

### 1. FIXED: Previous shows the old colour's photo, then the gallery freezes
`snippets/product-media-gallery-content.liquid:500`

- **What happens (750px and up):** colour A has stickers and 6 photos, colour B has no stickers and 4 photos. Tap B, then click Previous on photo 1. A's photo 6 shows, no thumbnail is marked, and the arrows and thumbnails stop until a reload or a size pick.
- **Why:** the box now always prints, so the photo strip stays in place in this switch. Moving the strip was what refreshed the slideshow's photo list (`assets/component.js:158` misses removed photos). When neither colour has stickers, the old code has the same bug.
- **Fix:** in `assets/spy-colourway-switch.js`, call `slideshow.updatedCallback?.()` right after line 186, before `count` is read. This passed in tests.

### 2. FIXED: Product pages already open at go-live
`snippets/product-media-gallery-content.liquid:495`

- **What happens:** a shopper opened a product page before go-live, on a colour without stickers. After go-live they tap another colour, then Next. The marker moves but the photo doesn't, until a reload or a size pick.
- **When:** only if the files are pushed into the live theme. Publishing a new theme copy should force a full page load.
- **Fix:** print the box after `<slideshow-slides>` in `snippets/slideshow.liquid` (after line 128), not before it. Tested on rendered HTML, not yet as Liquid.

## Older: fix next

### 3. FIXED: Add to cart while a new colour loads adds the old colour
`assets/spy-colourway-switch.js:248`

- **What happens:** tap colour B, then Add to cart before B has loaded. The outline is already on B, but colour A goes in the cart.
- **Why:** the cart form only holds adds back during a size pick (`assets/product-form.js:305`).
- **Fix:** hold the add during a colour switch too, and use the tapped swatch's variant id. Holding alone still adds the old colour, because the queue reads the address.

### 4. FIXED: On a busy page, a quick Add to cart adds the previous size
`assets/variant-picker.js:120`

- **What happens:** on S, tap M, then Add to cart while the page is busy. M is highlighted, S is added. It doesn't happen on an idle page.
- **Also:** tapping a size that doesn't exist in this lens, then Add to cart before the answer, adds the old size even on an idle page.
- **Why:** the size reaches the address one frame after the tap, and the cart form reads the address (`assets/product-form.js:322`).
- **Fix:** in `product-form.js`, use the tapped option's `data-variant-id`, found through the pick event's `optionValueId`. This fixed both cases in tests.

### 5. FIXED: On a phone, swiping the photos stops after a colour tap
`assets/spy-colourway-switch.js:196`

- **What happens:** tap another colour, then swipe the photos. Nothing moves; only the dots work. It heals when the gallery leaves the screen and comes back.
- **Why:** the swap removes `in-viewport` (`assets/morph.js:476`), which lets the strip scroll (`snippets/slideshow-styles.liquid:88`).
- **Fix:** in `resetGallery`, right after line 186, put the attribute back if it was there before the swap. Passed in tests.

### 8. FIXED: Extra photos of the new colour are not tracked
`assets/spy-colourway-switch.js:190`

- **What happens:** on a phone, go from a colour with 4 photos to one with 6. The dot stops at 4, and photos 5 and 6 stay hidden from screen readers.
- **Fix:** rebuild the gallery whenever the photo count changes. Count the slides in the page, not `refs.slides`. The photo area is then blank until the new photo loads.
- **Do this together with 5.** The dead swipe partly hides this one today.
- **Done another way:** the slideshow reads its photos again after a switch, so the photo area never goes blank.

### 9. Dead "#" buttons under the product grid
`snippets/spy-category-links.liquid:87`

- **What happens:** "Collections" on Sunglasses, and "Tech Feature Guide" on Men's, Women's, Safety, Fishing and Sunglass Accessories, are buttons that open nothing.
- **Fix:** skip "#" and blank links in the loop, and count only linked items on line 83.

## Older and rare

### 6. A failed size request leaves the page and the cart apart
`assets/variant-picker.js:430`

- **What happens:** on S, tap M while the connection drops. M stays highlighted, S goes in the cart, and tapping M again sends no request. If the answer is a 429, Add to cart is disabled for a size in stock.
- **Fix:** on any failure, `!response.ok` included, go back to the last size that loaded and show a message.

### 7. A size tapped while a colour loads can undo the colour
`assets/spy-colourway-switch.js:255`

- **What happens:** with slow answers, tap M, then colour B, then L. The page ends on colour A in L, but the title says B.
- **Fix:** before the swap, keep waiting while a size pick is pending (4 seconds in total), read the swatch link again, and drop any pick still running.

### 10. After a failed size request, the next size tap can bring the old colour back
`assets/variant-picker.js:273`

- **What happens:** M's request fails, then tap colour B, then L. The old product's page is asked for, no size is selected and Add to cart is disabled. How Shopify answers that request was not tested.
- **Fix:** use the stored link only while `data-product-url` is unchanged.

### 11. "Collections" would come back on a market subfolder
`snippets/spy-filter-category.liquid:128`

- **What happens:** on a market such as /en-ca, Shopify reportedly returns "#" as "/en-ca#", so the check misses it. The header menu has the same gap (`blocks/spy-mega-menu.liquid:34, 88, 212, 231`). Nobody sees it while the store has only the US market.
- **Fix:** compare `link.url | remove_first: routes.root_url` with "#", and keep the blank check on `link.url`.

### 12. Two quick picks on a product with two option rows
`assets/variant-picker.js:101`

- **What happens:** the page shows one variant and the address holds another, so a reload opens the wrong one. No current product with two usable rows was found.
- **Fix:** write `variantData.id` to the address when the answer lands (after line 392). Remove `variant` if that pair doesn't exist.

### 13. The new colour can show under the old colour's address
`assets/variant-picker.js:121`

- **What happens:** tap a colour, tap a size, then change browser tab before the next frame. The cart is not affected.
- **Fix:** clear `addressWrite` on the `spy:product:switched` event.
- **Note:** the new code adds one small extra case: a size with no variant, on an address without `?variant=`.

### 14. Switching to a colour whose picked size has only a video
`snippets/product-media-gallery-content.liquid:225`

- **What happens:** size picks can stop updating the gallery. No current product like this was found.
- **Fix:** always print the script tag, as the sticker box now does.

### 15. A moved size picker handles each tap twice
`assets/variant-picker.js:55`

- **What happens:** if a colour switch moves the picker, every size tap sends 2 requests. The size and address stay right.
- **Fix:** keep one handler in its own class field. Don't turn `variantChanged` into an arrow field: `assets/product-card.js:572` overrides it.

## Small text fix

The help text at `blocks/filters.liquid:1422` still says "top-level links". Line 1435 now says the opposite.

## Settled

"Collections" and "Tech Feature Guide" are both hidden from the Category filter on purpose (ccf0c6d, 22 Dec).
