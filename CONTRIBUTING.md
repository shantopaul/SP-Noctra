# Contributing to SP Noctra

Thank you for helping make **SP Noctra** better — *every website, beautifully dark.*

This guide explains how to report issues, set up the repository, follow project standards, and submit pull requests.

---

## Code of Expectations

- Be respectful, concise, and constructive in issues and pull requests.
- Keep claims honest — never invent benchmarks, browser compatibility claims, or fake test results.
- Follow the engineering rules documented in [Rules.md](Rules.md) and [Architecture.md](Architecture.md).

---

## Reporting a Visual Bug on a Website

Most dark-mode bugs come from real-world CSS edge cases. When opening an issue, include:

1. **Website URL** (or a minimal reproducible HTML snippet).
2. **Browser & version** (Chrome, Edge, or Brave).
3. **SP Noctra settings** (`Mode`, `Theme`, and any custom eye-comfort slider values).
4. **What went wrong** (e.g., white card with light text, faint logo, white flash on load, broken sticky header).
5. **Screenshot** *(avoid including personal emails, tokens, or private account codes)*.

*Prefer fixing the generic engine (`src/content/`) first.* Site adapters (`src/adapters/sites/`) are reserved strictly for notorious edge cases like canvas editors, map tiles, or special image formats.

---

## Local Development Setup

### Prerequisites
- **Node.js** `>= 20.0.0`
- **npm** `>= 10`

### Setup
```bash
git clone https://github.com/shantopaul/SP-Noctra.git
cd SP-Noctra
npm install
npm run build
```

Load the generated `dist/` folder as an unpacked extension at `chrome://extensions` (or `brave://extensions` / `edge://extensions`) with **Developer mode** enabled.

### Useful Commands
```bash
npm run dev           # Rebuild dist/ on file changes
npm run icons         # Regenerate PNG icons from assets/icons/source/*.svg
npm run typecheck     # Strict TypeScript check (tsc --noEmit)
npm run lint          # ESLint check
npm run format        # Format code with Prettier
npm run format:check  # Verify formatting
npm test              # Vitest unit tests
npm run test:e2e      # Playwright Chromium E2E fixture tests
npm run build         # Production MV3 build -> dist/
npm run zip           # Create SP-Noctra-v1.0.0.zip from dist/
```

---

## Non-Negotiable Engineering Rules

Pull requests must respect these core boundaries:

1. **No `filter: invert(1)` hacks** on pages or large containers.
2. **No whole-page CSS `filter` on `html` or `body`** (breaks `position: fixed` and stacking contexts).
3. **Zero runtime dependencies** in `src/` — keep `early.js` tiny and the extension fast and auditable.
4. **100% local & offline** — no network requests, analytics, telemetry, ads, or remote code.
5. **Strict TypeScript** — no `@ts-ignore` or `any`; validate external messages, storage data, and JSON imports with runtime guards.
6. **Reversible DOM writes** — anything SP Noctra modifies must cleanly restore without a page reload on toggle-off.
7. **Exact brand spelling** — always write `SP Noctra` (space + capital `N`).
8. **Respect accessibility & print** — keep WCAG AA contrast (`>= 4.5:1` normal, `>= 3:1` large/UI), `@media not print`, `forced-colors: active`, and `prefers-reduced-motion`.

---

## Branch & Commit Conventions

- Create a focused branch from `main` (e.g., `fix/dynamic-card-contrast`, `feat/theme-nord`, `docs/update-qa`).
- Make small, single-purpose **Conventional Commits**:
  - `feat(scope): ...` — new capability
  - `fix(scope): ...` — bug fix
  - `style(scope): ...` — visual/CSS polish
  - `test(scope): ...` — unit or E2E tests
  - `docs: ...` — documentation updates
  - `chore: ...` — tooling or maintenance
- Keep formatting clean and avoid unrelated edits outside your task scope.

---

## Pull Request Checklist

Before opening a PR, run the full verification suite and confirm everything passes:

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npm run test:e2e
```

- [ ] Changes stay focused on one clear issue or feature.
- [ ] New behavior or bug fixes include unit tests (`tests/unit/`) and/or E2E coverage (`tests/e2e/`).
- [ ] No debug logs, unused permissions, secrets, or generated junk committed.
- [ ] Documentation (`README.md`, `Memory.md`, `PRIVACY.md`) updated if behavior, permissions, or metrics changed.

---

## License

By contributing to SP Noctra, you agree that your contributions will be licensed under the [MIT License](LICENSE).
