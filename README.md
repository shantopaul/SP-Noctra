# SP Noctra — Premium Dark Mode for Every Website

**Every website, beautifully dark.**

SP Noctra is a lightweight, zero-runtime-dependency Manifest V3 browser extension (Chrome, Edge, Brave) that automatically converts light-only websites into a layered, high-contrast dark mode — with zero white flash, smart detection, and images untouched.

Everything runs **100% locally and offline** inside your browser. No tracking, no analytics, no network calls, no `filter: invert(1)` hacks.

---

## Features

- **Zero White Flash** — Ultra-small `document_start` script (`early.js`, **~4.0 KB**) paints the active theme base before first paint and uses a fast `chrome.storage.local` origin cache on repeat visits.
- **Smart Light / Dark / Mixed Detection** — Weighted multi-signal detection combining area-weighted region luminance, `html`/`body` backgrounds, text luminance, CSS/meta `color-scheme`, dark/light attributes, `meta[name="theme-color"]`, and `prefers-color-scheme: dark` responsiveness.
  - Light pages get layered dark mode.
  - Already-dark pages are left completely untouched in `Auto` mode.
  - Mixed pages (e.g., dark header + light body) convert only their light sections.
  - Low-confidence results fall back to conservative background/text styling.
- **Layered Premium Depth** — Four built-in semantic palettes (`Midnight`, `Graphite`, `Warm Dark`, `AMOLED Black`) mapping canvas, cards, modals, and borders onto distinct depth layers with preserved brand hues and WCAG AA contrast enforcement (`>= 4.5:1` normal text, `>= 3:1` large/UI).
- **Image, Video, Logo, Chart & QR Protection** — Photos, videos, canvases, charts, and multi-color brand logos keep their true colors. Monochrome dark inline SVG logos rescue to theme text color, explicit dark logo image variants sit on a subtle light plate, background-image containers receive a text scrim only when needed, and QR codes/barcodes stay scannable on a white plate.
- **Optional Media Dimming** — `0–30%` (default `10%`) brightness dim on individual images/videos with instant hover restore.
- **Eye Comfort Controls** — Live `Brightness`, `Contrast`, and `Warmth` sliders applied through color math and CSS variables — **never** a whole-page CSS `filter` (so `position: fixed` and stacking contexts stay intact).
- **Per-Site Memory & Backup** — Persistent per-origin overrides (`Auto` / `Always Dark` / `Never Dark`, plus theme & comfort overrides), searchable rules manager, JSON export/import, and confirmed reset.
- **One-Click Toggle & Keyboard Shortcut** — Popup switch, context menu (`Toggle SP Noctra on this site`), and `Alt+Shift+D` (customizable via `chrome://extensions/shortcuts`) toggle cleanly without page reload.
- **Modes & Midnight-Spanning Schedule** — `Auto`, `Always Dark`, `System`, `Schedule` (handles overnight windows like `19:00–07:00`), and `Off`, updating open tabs live.
- **Dynamic Content Support** — Frame-budgeted `MutationObserver` with anti-loop guards, SPA navigation hooks, open Shadow DOM (`adoptedStyleSheets` with `<style>` fallback), and same-origin iframes (skipping payment/CAPTCHA frames).
- **Print & Accessibility** — Light appearance restored in `@media print`, `forced-colors: active` respected, `prefers-reduced-motion` honored, full keyboard navigation, visible focus rings, and `chrome.i18n` English strings.

---

## How Zero-Flash & Detection Work

1. **`document_start` (`src/content/early.ts`)**: Synchronously injects a tiny critical `<style data-sp-noctra="early">` painting `html` and `body` with the Midnight dark base (`#0B0F14`) and `color-scheme: dark` before first paint. It immediately reads `chrome.storage.local` to swap to the exact active theme base or remove the provisional style immediately if the site is disabled, outside schedule, or cached as `dark` in `Auto` mode.
2. **Synchronous True-Color Detection (`src/content/engine.ts` + `src/content/detector.ts`)**: When DOM content is ready, `engine.ts` synchronously sets `earlyStyle.disabled = true` (zero repaint/flash because JS has not yielded a frame), runs `detectDocumentTheme(document)`, and restores/removes `earlyStyle` cleanly.
   - Thresholds (WCAG relative luminance): `DARK_LUM_THRESHOLD = 0.22`, `LIGHT_LUM_THRESHOLD = 0.50`, `MIXED_MINOR_RATIO = 0.14`, `LOW_CONFIDENCE_THRESHOLD = 0.58`.
3. **Layered Transformation**: Generates scoped theme CSS, overrides semantic `:root` custom properties (`css-vars.ts`), tags mixed-page regions (`region-classifier.ts`), applies media/logo/QR guards (`media-guard.ts`), syncs open Shadow DOM/iframes (`shadow-iframe.ts`), and transforms explicit light inline/computed styles inside `requestAnimationFrame` chunks (`~8ms` budget/frame).

---

## Permissions Justification

SP Noctra requests only the minimum Manifest V3 permissions needed:

| Permission | Reason |
| :--- | :--- |
| `storage` | Persist user settings, per-site rules (`storage.sync` with `storage.local` fallback), and the fast zero-flash origin cache. |
| `alarms` | Wake up the service worker at exact `Schedule` mode start/end boundaries (including overnight wrap-around). |
| `contextMenus` | Add the single `"Toggle SP Noctra on this site"` right-click menu item. |
| `activeTab` | Safely sync state and icon updates for the active tab on user interaction. |
| `<all_urls>` | Inject the `document_start` zero-flash script and apply dark mode automatically across user-visited websites. |

Not requested: `geolocation`, `history`, `cookies`, `bookmarks`, `webRequest`, or external API permissions.

---

## Dependencies & Performance

- **Runtime dependencies:** **0** (zero frameworks or external libraries bundled in the extension).
- **Dev-only tooling:** `typescript`, `vite`, `vitest`, `@playwright/test`, `eslint`, `typescript-eslint`, `prettier`, `@resvg/resvg-js` (SVG→PNG icon export), `@types/chrome`, `@types/node`.
- **Measured Production Bundle Sizes:**
  - `dist/content/early.js`: **4,015 bytes (3.9 KB)**
  - `dist/content/engine.js`: **61,260 bytes (59.8 KB)** *(self-contained)*
- **Idle cost on already-dark sites:** Main DOM `MutationObserver` is not started; only a lightweight attribute listener on `html`/`body` watches for manual site theme toggles.

---

## Honest Known Limitations

- **Restricted browser pages:** `chrome://`, `edge://`, Chrome Web Store, and built-in PDF viewer internals cannot be scripted by Manifest V3 extensions.
- **Closed Shadow DOM:** Closed shadow roots cannot be inspected or styled by extensions.
- **Payment & CAPTCHA iframes:** Frames from providers like Stripe, PayPal, Adyen, reCAPTCHA, hCaptcha, and Cloudflare Turnstile are intentionally left untouched to protect checkouts and security widgets.
- **Canvas editors & Web Maps:** Canvas-rendered surfaces (e.g., Google Docs/Sheets editing grids, Leaflet/Google/Mapbox map tiles) are guarded via minimal curated adapters so document content and map colors remain unaltered.
- **No geolocation sunrise/sunset:** Skipped deliberately to avoid requiring location permission or network requests.

---

## Development, Build & Test

```bash
npm install
npm run icons         # Regenerate PNG icons from assets/icons/source/*.svg
npm run typecheck     # TypeScript strict check
npm run lint          # ESLint flat config check
npm run format:check  # Prettier formatting check
npm test              # Vitest unit tests (11 files, 65 tests)
npm run build         # Production MV3 build -> dist/
npm run test:e2e      # Playwright Chromium E2E tests across 9 fixtures
npm run zip           # Package dist/ -> SP-Noctra-v1.0.0.zip
```

## Load Unpacked in Chrome / Edge / Brave

1. Run `npm run build`.
2. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the generated `dist/` folder.
5. Pin **SP Noctra** to your toolbar and try toggling any light site with the popup or `Alt+Shift+D`.
