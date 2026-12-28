# Design — SP Noctra Visual System

**Product:** SP Noctra — Premium Dark Mode for Every Website  
**Brand Character:** Minimal, technical, calm, confident, premium.  
**Avoid:** Playful/cartoon aesthetics, neon-gamer glows, excessive gradients, glassmorphism, pure-black-everywhere flatness, decorative web fonts.

---

## 1. Color System & 4 Premium Themes

Every theme is defined by a single declarative palette object inside `src/shared/themes.ts`. Both transformed websites and the SP Noctra Popup / Options UI consume these exact semantic layers so the product itself showcases the depth it delivers.

### Core Layer Hierarchy (How Depth Works)
1. **Base (`--spn-base`)** — Lowest elevation: page canvas and popup outer frame.
2. **Surface (`--spn-surface`)** — Cards, panels, sections, inputs, table headers.
3. **Elevated (`--spn-elevated`)** — Modals, dropdowns, popovers, sticky headers, tooltips, toasts.
4. **Border (`--spn-border`)** — Soft, low-contrast separators (never harsh white lines).

### Exact Theme Palettes

#### Theme A — Midnight *(Default Brand Theme)*
| Token | Hex | Role |
| :--- | :--- | :--- |
| `base` | `#0B0F14` | Deep blue-black page canvas |
| `surface` | `#111820` | Cards, panels, form fields |
| `elevated` | `#17212B` | Modals, menus, sticky bars |
| `border` | `#263241` | Soft hairline separators |
| `text` | `#E6EDF3` | Primary body & headings |
| `secondary` | `#B7C3CF` | Subheadings, labels, secondary body |
| `muted` | `#9AA9B8` | Hints, captions, timestamps, footnotes |
| `accent` | `#6EA8FE` | Links, active toggle, selected state, focus ring |

#### Theme B — Graphite
| Token | Hex | Role |
| :--- | :--- | :--- |
| `base` | `#101012` | Neutral charcoal canvas |
| `surface` | `#17181B` | Cards, panels, form fields |
| `elevated` | `#1F2126` | Modals, menus, sticky bars |
| `border` | `#2E3138` | Soft hairline separators |
| `text` | `#ECEEF1` | Primary body & headings |
| `secondary` | `#C4C8CF` | Subheadings, labels, secondary body |
| `muted` | `#A6ABB5` | Hints, captions, timestamps, footnotes |
| `accent` | `#8AB4FF` | Links, active toggle, selected state, focus ring |

#### Theme C — Warm Dark
| Token | Hex | Role |
| :--- | :--- | :--- |
| `base` | `#14100D` | Warm espresso-black canvas |
| `surface` | `#1D1813` | Cards, panels, form fields |
| `elevated` | `#282019` | Modals, menus, sticky bars |
| `border` | `#3A2E24` | Soft hairline separators |
| `text` | `#F2E8DC` | Primary body & headings |
| `secondary` | `#D8C8B2` | Subheadings, labels, secondary body |
| `muted` | `#B8A894` | Hints, captions, timestamps, footnotes |
| `accent` | `#E0A458` | Links, active toggle, selected state, focus ring |

#### Theme D — AMOLED Black
| Token | Hex | Role |
| :--- | :--- | :--- |
| `base` | `#000000` | True OLED black canvas |
| `surface` | `#0A0A0A` | Subtle card & panel separation |
| `elevated` | `#121212` | Modals, menus, sticky bars |
| `border` | `#262626` | Soft hairline separators |
| `text` | `#F5F5F5` | Primary body & headings |
| `secondary` | `#D4D4D4` | Subheadings, labels, secondary body |
| `muted` | `#A3A3A3` | Hints, captions, timestamps, footnotes |
| `accent` | `#7DD3FC` | Links, active toggle, selected state, focus ring |

### Semantic Status & Utility Tokens
*Adjusted per theme for dark backgrounds while preserving universal meaning:*
- **Success:** Soft emerald (e.g., `#4ADE80` text / subtle green-tinted chip surface at ~14% alpha).
- **Warning:** Warm amber (e.g., `#FBBF24` text / subtle amber-tinted chip surface at ~14% alpha).
- **Danger:** Soft coral-red (e.g., `#F87171` text / subtle red-tinted chip surface at ~14% alpha).
- **Accent Soft:** Theme `accent` at `~14–16%` opacity (selected pills, active icon chip, focus glow).
- **Shadow (Dark-Native):** Deep, soft, low-spread shadows using `rgba(0, 0, 0, 0.45–0.65)` paired with a subtle `1px solid var(--spn-border)` edge so elevated surfaces separate cleanly without muddy drop-shadows.
- **Selection:** Accent color at `~28–32%` opacity with primary text color.
- **Focus Ring:** `2px solid var(--spn-accent)` with `2px` offset — always visible on keyboard navigation.
- **Scrollbars:** Slim (`8px`), transparent/base track, muted rounded thumb using `border` / `muted` tokens, subtly brightening on hover.

### Contrast Standards (Verified in Unit Tests)
- Normal text (`text`, `secondary`, `muted`, `accent`) vs `base` and `surface`: **`>= 4.5:1`** (WCAG AA).
- Large text & UI borders/controls/icons: **`>= 3.0:1`** minimum.
- Note: Verify `muted` across all 4 themes in `tests/unit/themes.test.ts` and fine-tune lightness minimally if any theme dips below `4.5:1` on `elevated`.

---

## 2. Fonts & Typography

SP Noctra uses a **native system font stack** — zero webfont downloads, zero network requests, instant crisp rendering, and native OS integration.

### Font Stacks
```css
--spn-font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, Roboto, "Helvetica Neue", Arial, sans-serif;
--spn-font-mono: ui-monospace, SFMono-Regular, "Cascadia Code", Menlo, Consolas, "Liberation Mono", monospace;
```

### Typography Scale (Extension UI)

| Style | Size | Weight | Line Height | Tracking | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Page Title (Options)** | `22px` | `600` (Semibold) | `1.3` | `-0.02em` | Options page main heading (`SP Noctra`) |
| **Brand Title (Popup)** | `16px` | `600` (Semibold) | `1.25` | `-0.015em` | Popup header (`SP Noctra`) |
| **Section Heading** | `13px` | `600` (Semibold) | `1.35` | `0.01em` | Card/panel section headers |
| **Body Primary** | `13px` | `400` (Regular) | `1.45` | `0` | Descriptions, table rows, options copy |
| **Control Label** | `12.5px` | `500` (Medium) | `1.35` | `0` | Toggles, sliders, segmented tabs, buttons |
| **Host / Monospace** | `12px` | `500` (Medium) | `1.35` | `0` | Hostnames, shortcut keys (`Alt+Shift+D`), numeric values |
| **Caption / Meta** | `11.5px` | `400` (Regular) | `1.4` | `0` | Tagline, status explanation, helper text |
| **Chip / Badge** | `11px` | `600` (Semibold) | `1.2` | `0.02em` | Detection chips (`Light`, `Already Dark`, `Mixed`) |

*Numeric formatting:* Always apply `font-variant-numeric: tabular-nums;` to slider readouts (`100%`, `10%`), schedule times (`19:00`), and counters so numbers never jitter while dragging.

---

## 3. Spacing, Layout & Elevation Tokens

- **Spacing Scale:** `4px` base grid (`4`, `8`, `12`, `16`, `20`, `24`, `32`).
- **Popup Dimensions:** `360px` fixed width; compact vertical rhythm (`14–16px` outer padding, `12px` section gaps) so all primary controls fit comfortably without excessive scrolling.
- **Options Layout:** Centered max-width container (`820–920px`), `24–32px` padding, calm stacked card sections with clear dividers.
- **Border Radii:**
  - Cards / Panels: `10px`
  - Buttons / Inputs / Segmented container: `8px`
  - Theme swatches: `8px`
  - Pills / Status chips / Toggle switch: `999px` (full capsule)
- **Borders:** `1px solid var(--spn-border)` everywhere; active/selected elements use `1px solid var(--spn-accent)` (or soft `2px` ring).

---

## 4. Brand Icon System

- **Concept:** Original minimal **layered eclipse / night mark** — overlapping geometric dark circles/crescent symbolizing layered depth (not flat black), rendered in Midnight base (`#0B0F14`), layered surface (`#17212B`), and `#6EA8FE` accent arc/highlight.
- **Design Rules:** Must stay unmistakably sharp at `16×16px`. No generic cartoon moon/stars clipart, no decorative gradients, no busy details, no drop shadows baked inside `16px`.
- **Source Files:** Clean vector SVGs in `assets/icons/source/`.
- **Required PNG Sizes:** `16×16`, `32×32`, `48×48`, `128×128`.
- **Toolbar State Variants:**
  - **Active** (dark mode applied on current site): Full Midnight + `#6EA8FE` accent mark.
  - **Inactive / Already Dark** (untouched dark site or outside schedule): Muted slate desaturated mark (`#6B7785` ring/arc).
  - **Disabled** (site turned off / global mode `Off`): Dimmed mark with subtle slash or low-contrast muted badge indicator.

---

## 5. Popup & Options UI Blueprint

### Popup (`360px`)
Top-to-bottom rhythm:
1. **Header Bar:** Icon mark + `SP Noctra` (semibold) + subtle tagline (`Every website, beautifully dark.`).
2. **Site Status Card (`Surface`):**
   - Current hostname (monospace, truncated gracefully with `title`).
   - Detection chip (`Light`, `Already Dark`, `Mixed`, `Low Confidence`, or `Restricted`) using real engine state.
   - One-line honest status note (e.g., `"Detected: Light — premium dark applied"`).
   - Prominent **Site Toggle** switch (`On for this site` / `Off for this site`).
3. **Mode Segmented Control:** `Auto` | `Always` | `System` | `Schedule` | `Off`.
4. **Theme Swatch Grid (4 columns):** Each swatch previews `base` / `surface` / `accent` layers horizontally + concise label (`Midnight`, `Graphite`, `Warm`, `AMOLED`).
5. **Eye Comfort Card (`Surface`):**
   - `Brightness` slider (`70%–120%`, default `100%`)
   - `Contrast` slider (`75%–125%`, default `100%`)
   - `Warmth` slider (`0%–100%`, default `0%`)
   - `Dim media` slider (`0%–30%`, default `10%`)
   - Subtle `Reset` action button aligned to section header.
6. **Footer Row:** `All settings` link (opens Options) + shortcut badge `<kbd>Alt+Shift+D</kbd>`.

### Options Page (Full Tab)
Clear vertical card sections:
1. **Header:** Icon + `SP Noctra` + primary tagline + subtle version pill (`v1.0.0`).
2. **Global Mode & Schedule:** 5-mode selector + `Start time` / `End time` inputs (`HH:MM`, explaining midnight wrap-around clearly).
3. **Default Theme & Eye Comfort:** Same 4 visual swatches + Brightness / Contrast / Warmth / Dim Media sliders + Reset.
4. **Per-Site Rules Manager:** Search input, compact rules list showing `origin`, `detected state`, `mode override`, `theme override`, inline Edit & Delete buttons, plus `Clear all site rules` (confirmed) and storage sync status badge.
5. **Backup & Reset:** `Export JSON`, `Import JSON` (with clear inline success/error banner), and `Reset all settings` (danger-styled, confirmed).
6. **About & Privacy:** Plain-language local-only privacy summary, shortcut customization link (`chrome://extensions/shortcuts`), and honest known limitations list.

---

## 6. Motion & Interaction Rules

- **Micro-transitions:** `120ms–160ms ease` for toggle thumbs, hover states, focus rings, and swatch selection borders.
- **Zero-delay live feedback:** Sliders, theme switches, and toggles update both UI and page immediately with zero artificial loading spinners.
- **Reduced Motion:** Wrap all transitions in `@media (prefers-reduced-motion: no-preference)` or override transition durations to `0ms` under `prefers-reduced-motion: reduce`.
- **Voice Consistency:** Crisp, factual, quiet UI text. Never shout in ALL CAPS or use hype adjectives.
