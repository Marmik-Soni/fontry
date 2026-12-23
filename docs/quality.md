# Quality

Linting, tests, CI, performance budgets, accessibility and browser support. Commit and pull request rules are in [CONTRIBUTING.md](../CONTRIBUTING.md).

## Lint and format

- **Oxlint with type-aware rules** (`oxlint-tsgolint`), plus its React hooks and React Compiler rules.
- **Prettier** with `prettier-plugin-tailwindcss`.
- **knip** finds unused files, exports and dependencies.

## Tests

| Layer               | Tool                                           | Scope                                                                                                                                           |
| ------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit                | Vitest                                         | Run normalisation, undo grouping, snap maths, migrations, font metadata                                                                         |
| Component           | Vitest browser mode + Playwright               | Panels, editor and colour picker in real Chromium, Firefox and WebKit                                                                           |
| End-to-end          | Playwright                                     | Landing → canvas, typing, font change, drag and snap, undo, reload persistence, offline, 404. Runs in 3 engines plus iPhone and Pixel emulation |
| Visual              | Playwright screenshots (official Docker image) | Identical line breaks at 25%, 100% and 800% zoom                                                                                                |
| Accessibility       | @axe-core/playwright                           | Every screen and open panel                                                                                                                     |
| SEO and performance | Lighthouse CI (`@lhci/cli`)                    | Landing: SEO, accessibility and best practices = 100, performance ≥ 95                                                                          |

**Tests never hit Google Fonts.** They use open-licence fixture fonts stored in `tests/fixtures/fonts`.

## CI (GitHub Actions)

- **On every pull request,** jobs run in parallel with a cached pnpm store:
  1. Typecheck, lint, format check and knip.
  2. Unit and component tests in 3 browsers.
  3. Build, then size-limit budgets.
  4. Playwright end-to-end, sharded.
  5. axe and Lighthouse CI.
  6. On failure, the Playwright report is uploaded.
- **Docs-only changes** (`docs/`, `LICENSE`, and Markdown outside `src/` and `public/`) run only the format check.
- **On every push to `main`,** the same jobs run again. When they pass, the `go-live` job moves the `production` branch to that commit, and Cloudflare deploys it ([hosting.md](hosting.md)).
  - A newer push cancels the run before it. The new run is compared with what is live, so it covers every change that isn't live yet.
  - `production` only moves forward, never back to an older commit. Only CI pushes to it.
- **Weekly:** the Google Fonts list refresh ([fonts.md](fonts.md#google-fonts-list)).
- **Dependencies:** Renovate, with a weekly grouped PR, the 24-hour release-age rule, and no automerge.
- **`main` is protected** (repository ruleset "Protect main"):
  - No deletion and no force pushes.
  - Changes land only through a pull request, with all review threads resolved. Merge, squash and rebase are allowed, and merge commits are preferred.
  - Required approvals: **0**. GitHub never lets a PR's author approve their own PR, and the maintainer authors most PRs, so a required approval would block every merge. `CODEOWNERS` still auto-requests the maintainer's review on contributor PRs.
  - Required status checks: `ci-ok` (passes only when every CI job passes) and `pr-title`.
  - Repository admins can bypass in an emergency.

## Performance budgets

**Size budgets** (enforced by size-limit, CI fails if exceeded):

| Item                                           | Budget (gzipped) |
| ---------------------------------------------- | ---------------- |
| Landing JS (React + router + landing)          | ≤ 120 KB         |
| Canvas chunk                                   | ≤ 300 KB         |
| fontkit worker                                 | ≤ 160 KB         |
| All CSS                                        | ≤ 25 KB          |
| UI font (`inter-ui.woff2`, already compressed) | ≤ 80 KB          |
| Total offline precache                         | ≤ 1.2 MB         |

The landing JS budget was 90 KB until the scaffold measured React DOM 19.3 and React Router 8.5 alone at about 115 KB gzipped.

**Speed targets** (checked with Playwright traces):

- **Landing:** LCP ≤ 1.2s on mid-range 4G, CLS 0, INP ≤ 100ms.
- **Canvas:**
  - A keystroke is painted within one frame with 30 layers.
  - Drag, pan and zoom hold 60fps.
  - The font preview appears ≤ 150ms after an arrow key.

## Accessibility

Target: **WCAG 2.2 AA** for all UI.

- **Everything works without a mouse.** The layers panel is the keyboard and screen-reader view of the canvas: select a layer, move it with the arrows, press Enter to edit and Esc to leave.
- **Focus is always visible.** Targets are ≥ 24px, and 44px on touch devices.
- **A polite live region announces key actions,** such as "Font changed to Inter" or "Undid: move layer".
- **Reduced motion is respected.** The UI works at 200% browser zoom.
- **Text colours are not contrast-checked,** because the user's design is the user's choice.
- **Manual pass before each release:** VoiceOver (macOS and iOS) and NVDA (Windows).
- English only in v1.

## Browser support

- **Supported:** the last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS) and Samsung Internet, plus Firefox ESR.
- **Build target:** Baseline widely available (Chrome and Edge 111+, Firefox 114+, Safari 16.4+).
- **Startup feature check:** FontFace, IndexedDB, variable-font CSS and Pointer Events. If any is missing, a friendly "please update your browser" screen appears.
- **Graceful extras:**
  - View Transitions: no morph without it.
  - EyeDropper: hidden.
  - Web Locks: a warning only.
  - Font access: see [R3](product.md#r3-your-fonts).
- **Phones and tablets work.** The mobile layout gets designed with the UI.
