# CHANGELOG — Fraser Valley Trades

## 2026-02-16 — Comprehensive Bug Fix & Design Polish

### 🐛 Bugs Fixed

#### index.html
- **Mobile nav completely broken** — `toggleMobile()` only toggled `display:flex/none` on `.nav-links` with no positioning/styling. Replaced with a proper slide-in mobile drawer (`#mobileNav`) with overlay, close-on-ESC, and close-on-overlay-click.
- **All area links pointed to `#`** — 16 area links in the "Areas We Serve" section now link to actual SEO pages (e.g., `pages/roofers-langley-bc.html`).
- **All footer trade/area links pointed to `#`** — Footer "Trades", "Areas", and "Company" sections now link to real SEO pages and relevant sections.
- **"Learn More" button had no action** — Changed to "View Pricing →" linking to `pricing.html`.
- **Category cards had no `href`** — `<a>` tags used `onclick` only, breaking accessibility and right-click. Added `href` attributes pointing to SEO pages, plus `role="button"` and `tabindex="0"`.
- **Search did nothing useful** — `handleSearch()` now redirects to the correct SEO page when both trade and area are selected (e.g., `pages/roofers-langley-bc.html`). Falls back to scrolling to trades section if incomplete.
- **Toast showed "success" even when both webhooks failed** — Now shows a different message ("We saved your request...") when submission fails, with amber warning icon instead of green checkmark.
- **Urgency values were human-readable text** ("Emergency", "This Week") but backend expects coded values — Added `URGENCY_MAP` to translate: Emergency→`emergency`, This Week→`high`, This Month→`medium`, Flexible→`low`.
- **Submit button had no loading state** — Button now shows "Sending..." and disables during submission.
- **`openContractorModal()` opened the same quote form** — This is intentional (single lead form), but added context: subtitle says "Tell us about your project" vs "Request a quote from [Name]".
- **No link to pricing page from main site** — Added "For Contractors" link to both desktop and mobile nav.

#### pricing.html
- **`handleCheckout()` used `event.currentTarget`** — `event` was the global implicit event object, which is unreliable. Now passes `event` explicitly via `onclick="handleCheckout('pro', event)"`.
- **Footer said "since 2023"** while index.html said "since 2024" — Standardized to "since 2024".
- **Stripe key placeholder lacked documentation** — Added detailed comment block explaining how to configure.

#### vapi-widget.js
- **`@import` in injected `<style>` tag** — `@import` blocks rendering. Replaced with a dynamically injected `<link>` element for the Google Font, which loads non-blocking.

#### generate-seo-pages.js
- **Grammar error: "Every roofers listed"** — Trade slugs are plural (roofers, plumbers). Added `.replace(/s$/, '')` to singularize: "Every roofer listed", "Every plumber listed", etc.
- **SEO pages had no link to pricing** — Added "For Contractors" link in the navbar of generated pages.
- **SEO pages had no favicon** — Added inline SVG favicon.
- **Regenerated all 160 SEO pages** with these fixes applied.

#### n8n-workflow.json
- Contains `YOUR_GOOGLE_SHEET_ID_HERE` placeholder — this is expected and documented.

### 🎨 Design Polish

#### Accessibility (a11y)
- **Added skip-to-content link** — Hidden link at top of page, visible on keyboard focus, jumps to `#trades`.
- **Added global `focus-visible` styles** — 2px amber outline on all focusable elements for keyboard navigation.
- **Screen reader improvements** — `aria-label="Toggle menu"` on mobile toggle button.
- **Added focus states to pricing.html** — Matching amber outline for all interactive elements.

#### Visual Enhancements (index.html)
- **Category card hover** — Icon now scales to 1.1× *and* rotates -3° on hover for a playful micro-interaction. Added `:active` state for tactile feedback.
- **Step card hover** — Numbers now glow brighter with increased background opacity and subtle scale on parent hover.
- **Area links** — Added animated `→` arrow that fades in from the right on hover. Added subtle amber shadow on hover.
- **Quote buttons** — Added box-shadow on hover for depth. Added `:active` press-down state. Premium cards get amber-tinted shadow.
- **Submit button** — Added hover shadow, `:active` press state, and `:disabled` styling for loading state.
- **Hero stat numbers** — Added `font-variant-numeric: tabular-nums` so numbers don't shift layout.
- **Anti-aliasing** — Added `-moz-osx-font-smoothing: grayscale` for Firefox parity.

#### Mobile Experience
- **Proper mobile drawer** — Slide-in panel from right with backdrop blur overlay, replaces broken inline toggle.
- **Mobile nav includes all links** — Browse Trades, How It Works, Service Areas, For Contractors, List Your Business CTA.
- **Close on ESC** — Escape key closes both modal and mobile nav.
- **Body scroll lock** — Prevents background scrolling when mobile nav or modal is open.

### 📝 Configuration & Documentation

#### Placeholder Comments (left intentionally)
- `YOUR_VAPI_PUBLIC_KEY_HERE` in index.html — Clear multi-line comment block explaining where to get the key.
- `https://your-n8n-instance.com/webhook/fvt-leads` in index.html — Comment explaining this is the n8n webhook URL.
- `pk_test_YOUR_PUBLISHABLE_KEY_HERE` in pricing.html — Comment block with Stripe dashboard link.
- `price_REPLACE_WITH_*_PRICE_ID` in stripe-handler.js — Already well-documented.
- `YOUR_GOOGLE_SHEET_ID_HERE` in n8n-workflow.json — Expected placeholder.

#### backend/.env.example
- Rewrote with detailed documentation: Gmail App Password instructions, section headers, security notes about .gitignore.

### 📁 New Files
- **`.gitignore`** — Ignores `node_modules/`, `.env` files, `leads.json`, scraped data, OS files, IDE configs.
- **`CHANGELOG.md`** — This file.

### 🔄 Regenerated Files
- All 160 SEO pages in `pages/` — regenerated with grammar fix, favicon, and pricing link.
- `pages/index.html` — Regenerated directory listing.
- `sitemap.xml` — Regenerated with 162 URLs.

---

### Files Modified
| File | Changes |
|------|---------|
| `index.html` | 15+ fixes: mobile nav, links, search, toast, urgency, a11y, hover states, favicon |
| `pricing.html` | 5 fixes: event handling, date consistency, Stripe docs, favicon, focus states |
| `vapi-widget.js` | 1 fix: replaced @import with link element for font loading |
| `generate-seo-pages.js` | 3 fixes: grammar, pricing link, favicon |
| `backend/.env.example` | Rewritten with better documentation |
| `pages/*.html` (×160) | Regenerated with all template fixes |
| `pages/index.html` | Regenerated |
| `sitemap.xml` | Regenerated |

### Files Added
| File | Purpose |
|------|---------|
| `.gitignore` | Standard ignores for node_modules, .env, data files |
| `CHANGELOG.md` | This changelog |
