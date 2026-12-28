# Chrome Web Store Listing Draft — SP Noctra

> Copy accuracy verified against implemented `v1.0.0` behavior. No invented user counts, ratings, or superlative claims.

## Listing Metadata
- **Title:** `SP Noctra — Premium Dark Mode for Every Website`
- **Short Description (120 chars):**  
  `Automatically turns light-only websites into a premium dark mode. Zero white flash, smart detection, images untouched.`
- **Category:** Productivity / Accessibility
- **Language:** English

## Full Description

Some websites still only have a light mode. No dark option, no toggle, nothing — just a bright white page at midnight. SP Noctra fixes that automatically.

Open any light-only website and SP Noctra converts it into a layered dark mode from the very first frame. No cheap color inversion. Backgrounds, cards, and modals get separate soft dark shades so the page keeps its depth, borders stay gentle, text stays readable, and brand colors keep their hue.

Already on a website with a dark mode? SP Noctra detects it and leaves it completely untouched.

### Key Features
- **Zero white flash** — critical dark base CSS runs at `document_start`, backed by a fast local per-origin cache.
- **Smart detection** — light pages get layered dark mode, already-dark pages stay untouched, and mixed pages (dark header, light body) convert only their light sections.
- **Images & logos protected** — photos, videos, charts, and multi-color brand logos keep their true colors. Monochrome dark SVG logos rescue cleanly, and QR codes stay scannable on a white plate.
- **4 premium themes** — Midnight, Graphite, Warm Dark, and AMOLED Black.
- **Eye comfort controls** — live Brightness, Contrast, and Warmth sliders applied through theme colors (not whole-page CSS filters), plus optional media dimming with instant hover restore.
- **Per-site memory** — turn SP Noctra off on any site and it remembers indefinitely. Includes a searchable rules manager and JSON export/import.
- **Instant toggle & shortcut** — one-click popup switch, right-click menu item, or `Alt+Shift+D` restores the original page without reload.
- **Auto, Always Dark, System, Schedule & Off modes** — supports overnight schedules crossing midnight.
- **Private by design** — runs 100% locally in your browser with zero tracking, zero analytics, and zero external network requests.

## Honest Limitations (Include or Link in Support Notes)
- Browser-internal pages (`chrome://`, Chrome Web Store, built-in PDF viewer) cannot be styled by Manifest V3 extensions.
- Closed Shadow DOM roots cannot be modified externally.
- Payment checkout and CAPTCHA iframes are intentionally left untouched.

---

## Screenshot Capture Plan (Plan Only — Capture from Real Build)

Capture at `1280×800` PNG (no mockups or fabricated UI):

1. **Before / After Split — Documentation / News Page (Midnight):** Side-by-side showing glaring white original vs. layered Midnight dark mode with crisp typography and untouched photos.
2. **Popup Showcase:** Real `360px` popup floating over a darkened light site, highlighting the `Light` detection chip, toggle switch, mode control, 4 theme swatches, and comfort sliders.
3. **4 Themes Comparison:** Clean 2×2 grid of the exact same page rendered in **Midnight**, **Graphite**, **Warm Dark**, and **AMOLED Black**.
4. **Mixed Page & Media Protection:** Dark header preserved + light body darkened, clearly showing an intact photograph, colorful logo, and readable SVG chart/QR plate.
5. **Options Page — Rules & Schedule:** Full-tab Options page showing Schedule pickers (overnight window), searchable per-site rules list, and JSON backup controls.
