# Manual QA Checklist — SP Noctra v1.0.0

## Feature Verification (Features 1–10 + Dynamic Content)

### Feature 1 — Zero White Flash
- [ ] Hard-refresh a light website (`Ctrl+Shift+R`) — dark canvas appears immediately on first frame with zero white flash.
- [ ] Open a light website in a new background tab and switch to it — already rendered in dark.
- [ ] Navigate Back/Forward (`bfcache` restore) — dark state persists cleanly without flicker.
- [ ] Open a previously visited dark website — no white flash and no double-darkening.

### Feature 2 — Smart Light / Dark / Mixed Detection
- [ ] Pure light site → popup chip shows `Light`, layered dark applied.
- [ ] Native dark site → popup chip shows `Already Dark`, page completely untouched.
- [ ] Mixed site (dark header + light body) → popup chip shows `Mixed`, dark header untouched, light body darkened.
- [ ] Toggle a website's own built-in Light/Dark switch → SP Noctra re-evaluates cleanly without flicker loops.

### Feature 3 — Image, Video, Logo, Chart & QR Protection
- [ ] Photographs, videos, and canvas visuals show true uninverted colors.
- [ ] `Dim media` slider (`0–30%`) reduces brightness smoothly and restores instantly on hover.
- [ ] Multi-color brand logos remain completely untouched; monochrome dark inline SVG logos stay legible.
- [ ] QR codes/barcodes stay scannable on a white plate.

### Feature 4 — Readable Text & UI Guarantee
- [ ] Body text, headings, muted captions, links (`default`/`hover`/`visited`), and buttons have clear contrast.
- [ ] Forms (`input`, `textarea`, `select`, native dropdowns, checkboxes, placeholders, autofill, validation states) remain legible and usable.
- [ ] Tables (headers, zebra striping, hover rows, borders) and code blocks read cleanly.
- [ ] Modals, popovers, dropdowns, tooltips, toasts, and cookie banners appear on elevated dark surfaces.
- [ ] Scrollbars, selection highlight, and keyboard focus rings match the active theme.
- [ ] Print Preview (`Ctrl+P`) restores light ink-saving colors.

### Feature 5 — Layered Premium Dark
- [ ] Canvas (`base`), cards (`surface`), and modals (`elevated`) maintain visible depth separation (not flat pure black).
- [ ] Brand accent colors retain their hue without neon glare.
- [ ] Sticky and `position: fixed` headers/navs remain properly positioned (zero `html`/`body` CSS filters).

### Feature 6 — 4 Premium Themes
- [ ] `Midnight`, `Graphite`, `Warm Dark`, and `AMOLED Black` switch live across all open tabs without reload.
- [ ] Both Popup and Options UI mirror the selected theme immediately.

### Feature 7 — Eye Comfort Controls
- [ ] `Brightness`, `Contrast`, and `Warmth` sliders update live as dragged with numeric readouts and `Reset`.

### Feature 8 — Per-Site Memory & Backup
- [ ] Turning SP Noctra off on a site persists across reloads and browser restarts.
- [ ] Options searchable rules list filters, edits mode/theme, deletes individual rules, and clears all with confirmation.
- [ ] Export JSON and Import JSON round-trip accurately; malformed JSON shows a clear error banner.
- [ ] Reset all settings restores defaults after confirmation.

### Feature 9 — Toggle, Shortcut, Icon & Context Menu
- [ ] Popup toggle and `Alt+Shift+D` immediately apply/restore the exact original page without reload.
- [ ] Toolbar icon reflects `active`, `inactive`, and `disabled` states accurately.
- [ ] Right-click `"Toggle SP Noctra on this site"` works on `http`/`https` pages.

### Feature 10 — Modes & Schedule
- [ ] `Auto`, `Always Dark`, `System`, `Schedule` (including overnight `19:00–07:00`), and `Off` behave accurately and update open tabs live.
- [ ] Per-site rules always override global mode.

### Dynamic Content
- [ ] Infinite-scroll feeds, lazy sections, SPA route changes, dynamic modals/toasts theme smoothly without jank.
- [ ] Open Shadow DOM components and same-origin iframes theme cleanly.

---

## Real-World Site Archetype Matrix

Test and verify detection, zero-flash, images/logos, forms, popups, toggle-restore, and scroll smoothness on:

1. [ ] News article site
2. [ ] Technical documentation site (e.g., MDN / Wikipedia)
3. [ ] E-commerce product page
4. [ ] Admin / analytics dashboard
5. [ ] Email / webmail UI
6. [ ] Code hosting UI (verify native dark left untouched)
7. [ ] Video streaming site
8. [ ] Web maps (verify tile/route colors preserved)
9. [ ] Banking-style form / checkout page (verify payment iframes untouched)
10. [ ] Legacy light university or government portal
