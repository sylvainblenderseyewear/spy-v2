# SPY Optic — Metafield ↔ Block Map (Living Document)

> Updated after Phase 1–4 build. Reflects blocks and sections as actually implemented.

---

## PDP Blocks — `product.json` (default eyewear)

| Block / Section | File | Metafield(s) Read |
|---|---|---|
| Breadcrumbs | `blocks/spy-breadcrumbs.liquid` | `product.collections` (first non-all/non-frontpage) |
| Gallery stickers | Horizon `_product-media-gallery` block, "Show stickers" (`snippets/product-media-gallery-content.liquid` → `snippets/spy-tech-badges.liquid`) | **Product tags, not metafields**: the same `badge::` tags as the card Tech Badge, 50px at the top right of the photo (carousel only) |
| Lens Info | `blocks/spy-lens-info.liquid` | `spec.vlt_percent`, `spec.lens_category`, `spec.base_tint` (`spec.lens_tint` fallback), variant `spec.lens_technology` matched to `technology.name` / `.aliases` → tile `.icon` + "Read more" panel (`.drawer_logo`, `.short_blurb`, `.drawer_benefits`, `.drawer_note`, or another entry's panel via `.drawer_source`). `spec.technologies` is only a fallback when there is no lens type. A new lens type needs an alias, no code change. Logic: `audit/lens-tech-images.md`. |
| Variant picker | Horizon `variant-picker` block | `product.options_with_values`, `variant.swatch` (file) |
| Frame Fit Guide | `blocks/spy-frame-fit-guide.liquid` | **Collection**: `custom.fit_guide` → `fit_guide.frame_name`, `.image_front`, `.image_side`, `.temple_width`, `.temple_length`, `.lens_height`, `.frame_fit`, `.temple_pressure`, `.frame_size` (smallest collection wins). Fallback: `spec.fit` |
| Buy Buttons | Horizon `buy-buttons` block | — |
| Trust Badges | `blocks/spy-trust-badges.liquid` | Section settings (Layer 2): badge text 1–5, icon 1–5 |
| Technical Information | `blocks/spy-spec-table.liquid` | All `spec.*` fields + `goggle.*` + `helmet.*` (conditionally) |
| Star Rating | `blocks/spy-app-embed.liquid` (`embed: yotpo_bottomline`) | `yotpo.product_id` via the block's `legacy_id_metafield` setting. Yotpo keys reviews to its own IDs, never the Shopify product ID — see `audit/yotpo-product-map.csv`. |
| Yotpo Reviews | `blocks/spy-yotpo-reviews.liquid` | Yotpo app block child; script loaded by `snippets/spy-yotpo-loader.liquid`. The app block resolves the Shopify product itself, so it cannot use `yotpo.product_id` — swap it for a classic `yotpo-main-widget` embed to map it. |
| Feature Banner | `sections/spy-feature-banner.liquid` | `pdp.feature_banner_desktop`, `pdp.feature_banner_mobile` |
| Lifestyle Carousel | `sections/spy-lifestyle-carousel.liquid` | `pdp.feature_carousel` (list.file_reference) — no images means the section does not render |

---

## PDP Blocks — `product.snow-goggle.json` + `product.moto-goggle.json`

Same as default PDP, plus:

| Block | File | Metafield(s) Read |
|---|---|---|
| Goggle Fit Guide | `blocks/spy-goggle-fit-guide.liquid` | `goggle.base`, `goggle.fit_system`, `goggle.ventilation`, `goggle.fit_a_mm`, `goggle.fit_b_mm`, `goggle.fit_c_mm`, `goggle.fit_d_mm` |

`spy-spec-table` also renders goggle-specific rows: `goggle.base`, `goggle.fit_system`, `goggle.ventilation`, `goggle.removable_padding`, `goggle.otg`, `goggle.interchangeable_lens`, `goggle.extra_lens_included`, `goggle.extra_lens_name`, `goggle.extra_lens_vlt_percent`, `goggle.extra_lens_category`.

---

## PLP Blocks — `collection.json` + `collection.story.json`

| Block / Section | File | Metafield(s) Read |
|---|---|---|
| Collection Hero | `sections/spy-collection-hero.liquid` | `collection.hero_image` (desktop, from 769px) · `collection.hero_image_mobile` (below 769px) · `collection.hero_heading` (multi-line text, Enter = line break; else the section's Override text, else `collection.title`) · `collection.hero_heading_size` (integer px, optional fixed size like the old 22px two-line titles). Also read from the `custom` namespace; the section's images are the fallback. Data per collection: `audit/plp-hero-source.csv`. |
| Collection Header | Horizon `section` with text blocks | `collection.title`, `collection.description` (Liquid vars) |
| Product Grid | Horizon `main-collection` | — |
| Grouped Product Grid | `sections/spy-grouped-collection.liquid` | Product tag `collection::MODEL` for the group; the matching model collection's `all_products_count` for the colourway count and `products.first` for the card's representative |
| Grouped Product Card | `blocks/_spy-grouped-product-card.liquid` + `snippets/spy-grouped-product-card.liquid` | Group name + count passed in by the section; stickers from `badge::` product tags via `snippets/spy-tech-badges.liquid` (rest = the card's colourway, hover = each thumbnail's colourway); `pdp.badge_text` / `pdp.badge_new` via `snippets/spy-product-badge-text.liquid` |
| Color Count | `blocks/spy-color-count.liquid` | `product.options_with_values` (counts Frame Color / Color / Colour option values) |
| Colourway line (card, "one card per colourway") | `snippets/spy-colourway-name.liquid` (used by `blocks/spy-variant-name.liquid` and the grouped card) | Title minus the `collection::MODEL` tag, else the colour option; **cut at `spec.frame_color`** when the title also names the lens (October titles: `Speedway Dusk Happy ML Rose …` → `Speedway Dusk`) |
| Tech Badge | `blocks/spy-tech-badge.liquid` + `snippets/spy-tech-badges.liquid` | **Product tags, not metafields** (since 24 Oct 2026): one `badge::` tag per sticker — `bonus-lens`, `deadbolt`, `happy-boost`, `ansi-z87`, `ansi-z87-2-plus`, `cat-4`, `not-for-driving`, `mips` — printed in that order, art from the shop's Files. Tags mirror spyoptic.com per product; `scripts/card-stickers.mjs` works them out (see `audit/legacy-stickers/README.md`). Hover swap via `assets/spy-tech-badge.js`. |
| Quick View Button | `blocks/spy-quick-view-btn.liquid` | `closest.product.handle` |
| ~~Compare Button~~ (removed from card) | `blocks/spy-compare-btn.liquid` | `closest.product.handle`, `.title`, `.url`, `.price`, `.featured_image` |
| Collection SEO Copy | `sections/spy-collection-seo.liquid` | `collection.seo_content` (rich_text) |
| Collection Story | `sections/spy-collection-story.liquid` | `collection.story` → `collection_story.hero`, `.hero_mobile`, `.headline`, `.body`, `.featured_products` |
| ~~Compare Bar~~ (removed from `collection.json`) | `sections/spy-compare.liquid` | localStorage (JS-driven) |
| Quick View Modal | `sections/spy-quick-view.liquid` | — (modal shell; content fetched from `templates/product.quick-view.json` with `?view=quick-view`, light `layout/spy-quick-view.liquid`) |
| Quick View Content | `sections/spy-quick-view-content.liquid` (main section of `product.quick-view.json`; static blocks editable in the theme editor) | star rating = static `spy-app-embed` (`yotpo_bottomline`, `yotpo.product_id`, same as the PDP); `spec.vlt_percent`, `spec.lens_category`, `spec.base_tint`, `spec.mirror_tint`, `spec.polarized`, `spec.technologies`, `product.options_with_values`, `product.variants`; gallery stickers from `badge::` product tags (`snippets/spy-tech-badges.liquid`, 50px) |

---

## Search Page — Rebuy Smart Search (not theme blocks)

| Filter | Source | Metafield(s) Read |
|---|---|---|
| Collection | Rebuy product-metafield filter | `custom.collection` (ids; `sections/search-header.liquid` writes `#spy-search-collections` and `assets/spy-rebuy-search.js` prints the names) |
| Color | Rebuy product-metafield filter (since 20 Oct) | `sort_by.color` (group); was `spec.frame_color` (280 raw names) |

---

## Homepage Sections — `index.json`

| Section | File | Content Source |
|---|---|---|
| Hero | Horizon `hero` | Section settings (Layer 2): image, headline, CTA |
| Category Tiles | `sections/spy-category-tiles.liquid` | Section settings: up to 8 tiles each with image, label, sublabel, link |
| Region XL Banner | `sections/spy-feature-link-banner.liquid` | Section settings: desktop image, mobile image, eyebrow, heading, CTA |
| New Arrivals carousel | Horizon `product-list` | Section settings: collection reference |
| Watermen carousel | Horizon `product-list` | Section settings: collection reference |
| Loyalty CTA | Horizon `hero` | Section settings: background image, headline, CTA button |
| Happy Boost Banner | `sections/spy-feature-link-banner.liquid` | Section settings: desktop/mobile image, heading, CTA |
| Trust Row | Horizon `section` with text blocks | Section settings: text blocks |
| Journal (Blog) | Horizon `featured-blog-posts` | Blog auto-pulled from settings |

---

## Tech Guide Pages — `page.tech-guide.json`

| Section | File | Metafield(s) Read |
|---|---|---|
| Hero | Horizon `hero` | Section settings (image, optional overlay) |
| Tech Guide Content | `sections/spy-tech-guide.liquid` | `page.guide.technology` → `technology.name`, `.icon`, `.short_blurb`, `.long_description`, `.link` |

### Hand-built tech landing pages (stock blocks only, no metafields)

| Template | Page | Sections | Assets |
|---|---|---|---|
| `page.happy-boost.json` | `happy-boost` | one stock `section` (page-width) | `guide-happy-boost*.webp` (6 files) |
| `page.happy-lens.json` | `happy-lens` | two stock `section`s — white intro + `#57c2e6` tech band | `guide-happy-lens-*.png` (11 files) |

Both are built from `group` / `image` / `text` / `video` / `button` / `custom-liquid` theme blocks.
Content lives in block settings (Layer 2), not metafields.

---

## Annex Pages (Horizon Defaults)

These templates use Horizon built-in sections, branded via `settings_data.json`:

| Template | Sections Used |
|---|---|
| `page.editorial.json` | Horizon `hero` + `main-page` with `page-content` |
| `page.policy.json` | Horizon `main-page` with title text + `page-content` |
| `page.contact.json` | Horizon `main-page` + `section` with `contact-form` |
| `article.json` | Horizon `main-blog-post` (title, details, image, content) |
| `blog.json` | Horizon `main-blog` with `_blog-post-card` |
| `search.json` | Horizon `search-header` + `search-results` |
| `cart.json` | Horizon `main-cart` + `product-list` ("You may also like") |
| `404.json` | Horizon `main-404` + `product-list` ("Discover something new") |
| `list-collections.json` | Horizon `main-collection-list` with `_collection-card` |
| `page.snow-helmet-tech.json` | No metafields — all copy/art is section + block settings; the carousel reads the `snow-helmets` collection |

---

## Metaobjects (referenced by blocks)

| Metaobject | Fields | Used By |
|---|---|---|
| `technology` | `name`, `icon` (file), `short_blurb`, `long_description` (rich_text), `link` (url), `aliases` (list), `drawer_logo` (file), `drawer_benefits` (rich_text), `drawer_note` (rich_text), `drawer_source` (→ `technology`) | `spy-lens-info`, `spy-spec-table`, `spy-tech-guide` |
| `fit_guide` | `frame_name`, `image_front` (file), `image_side` (file), `temple_width` (int), `temple_length` (int), `lens_height` (int), `frame_fit`, `temple_pressure`, `frame_size` | `spy-frame-fit-guide` — linked from the **collection** metafield `custom.fit_guide` |
| `size_chart` | `name`, `image` (file), `category`, `table_html` (rich_text) | Defined but empty — no entries, no `pdp.size_chart` product definition |
| `collection_story` | `headline`, `hero` (file), `hero_mobile` (file), `body` (rich_text), `featured_products` (list.product_reference) | `spy-collection-story` |

---

*Last updated: Phase 1–4 build complete (July 2026).*
