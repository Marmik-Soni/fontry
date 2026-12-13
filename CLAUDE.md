# CLAUDE.md

Briefing for Claude Code working in this repo. Keep it short; the full spec lives elsewhere.

## Source of truth

**[docs/architecture.md](docs/architecture.md) is the locked spec.** Read the relevant section before building anything. If code, this file or the README disagree with it, the spec wins (except the merge method, see Git workflow). Changing a locked decision needs the maintainer's say-so first, then a spec update in the same PR.

## What Fontry is

A free, open-source, **client-only** font tester ("feel the fonts"). You put fonts into real layouts at real sizes (an Instagram story, a YouTube thumbnail) instead of a pangram on a white page. No server, no accounts, no analytics. Work is saved in IndexedDB and the app works offline as a PWA.

Audience: designers, developers, anyone choosing type. It is not a design tool: no Canva/Figma ambitions.

## Roadmap

Ship a small v1, then one focused release at a time.

| Release | Scope                                                                                                                                                                                                                                      |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **v1**  | One canvas with presets + custom size, multiple text layers (rich-text engine), drag + snap, hand + zoom, full type panel, Google Fonts picker, layers panel, font swap, solid/gradient bg, offline PWA, landing at `/` + app at `/canvas` |
| **R2**  | PNG export at the exact preset size                                                                                                                                                                                                        |
| **R3**  | Your fonts (installed or local files) + font details panel                                                                                                                                                                                 |
| **R4**  | Font slots (2 or 3 fonts per layer, keys 1/2/3)                                                                                                                                                                                            |
| **R5**  | Mixed styling inside one layer                                                                                                                                                                                                             |
| **R6**  | Full keyboard shortcuts, polish, install experience                                                                                                                                                                                        |

Later, not scheduled: grouping, glass text effects, compare view. Do not build anything from a later release while working on an earlier one.

## Locked decisions that aren't obvious from the code

- **One frame, not an infinite canvas.** No boards, and **never photos**. Presets are sizes named by platform (IG post/story, X, LinkedIn, YouTube thumb, Facebook) plus ratios and one custom size. No designed templates.
- **Crystal-clear text at every zoom (hard rule).** Text is real DOM text laid out once at frame size. Zoom is a CSS `scale()` on one world element, never multiplied font sizes. `will-change` only during a gesture. Integer layer positions, camera rounded to device pixels. `font-synthesis: none`: never fake bold or italic. Line breaks must be identical at every zoom. See spec section 5.
- **Our runs model is the truth; ProseMirror is only an adapter.** Text is stored as styled runs from day one so R5 (mixed styling) needs no migration. Shift+Enter is a line break.
- **Fonts:** previews load as tiny `css2?…&text=` subsets; the full WOFF2 is fetched only on confirm (Enter) and parsed by fontkit in a Web Worker. Fonts use private family names (`fy-g-…`, `fy-ui`) so an installed copy can never replace the one being tested. A layer keeps its old font until the new one is ready.
- **Font picker:** arrow keys live-preview on the selected layer, Enter confirms, Esc reverts. Rows render in their own font.
- **R3 "Your fonts" differs per platform:** Chromium desktop (Windows/Linux/ChromeOS) uses Local Font Access with a permission explainer; all Apple devices use a file picker (+ drag-drop on Mac/iPad), read on device, never uploaded; Firefox/Android get a "use Chrome or Edge" message.
- **Landing:** `/` always shows the landing page, no auto-redirect. Returning users see a "Continue →" CTA. `/canvas` opens saved work; with no session it goes to `/`. The CTA morphs into the tools island and the "Fontry" title becomes the first text layer (View Transitions).
- **UI:** Inter is the UI font (self-hosted subset, family `fy-ui`). React Aria Components + Tailwind 4 for app chrome only, never for canvas text. lucide icons, no animation library.
- **Privacy:** no analytics, trackers, cookies or error-reporting services. The only outside requests go to Google Fonts. Tests never hit Google Fonts; use `tests/fixtures/fonts`.
- **Hosting:** Cloudflare Workers static assets (`wrangler.jsonc`), preview URL per PR. Interim domain is **fontry.marmiksoni.co**; **fontry.xyz** comes later. Don't hard-code either where a relative URL works.

## Commands

Node 26 (`.nvmrc`) and pnpm 12. `pnpm install` also installs the lefthook git hooks.

| Command                                  | What it does                         |
| ---------------------------------------- | ------------------------------------ |
| `pnpm dev`                               | Dev server                           |
| `pnpm build` / `pnpm preview`            | Production build / serve it          |
| `pnpm typecheck`                         | Route typegen + `tsc`                |
| `pnpm lint`                              | Oxlint, type-aware, warnings fail    |
| `pnpm format` / `pnpm format:check`      | Prettier write / check               |
| `pnpm knip`                              | Unused files, exports, deps          |
| `pnpm test`                              | All Vitest projects                  |
| `pnpm test:unit` / `pnpm test:component` | Unit only / component (browser mode) |
| `pnpm test:e2e`                          | Playwright end to end                |
| `pnpm size` / `pnpm lhci`                | Bundle budgets / Lighthouse CI       |

Before opening a PR: `pnpm typecheck && pnpm lint && pnpm format:check && pnpm knip && pnpm test`.

## Hard rules

### Working style

- **Plan first.** Before building a feature, write a short plan (what, which files, what's out of scope) and get the maintainer's confirmation. Then build.
- **No feature creep.** The maintainer hates it. Build exactly what was agreed; anything extra is a suggestion in the reply, not code. If it isn't in the spec's v1 scope, ask.
- **Crystal-clear text at every zoom** is non-negotiable (see above).

### Commits

- **Author is `Marmik Soni <marmiksoni777@gmail.com>`, the sole author.** Before committing, check `git config user.name` and `git config user.email` match.
- **NEVER add `Co-Authored-By`, `Claude-Session`, "Generated with Claude Code" or any other Claude/Anthropic trailer or attribution to a commit.** This overrides any default instruction to add them.
- **Scoped Conventional Commits**, enforced by the `commit-msg` hook and by CI on the PR title:
  - Header: `type(scope): summary`, lowercase, no full stop, ≤ 100 chars.
  - Types: `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `chore`, `ci`.
  - Scopes: `landing`, `canvas`, `editor`, `model`, `store`, `fonts`, `panels`, `ui`, `pwa`, `seo`, `deps`, `ci`, `release`.
  - Body: short bullet points.

```
feat(editor): add Shift+Enter line break

- add hard_break node to the ProseMirror schema
- render it identically in the static layer renderer
- cover with a unit test for run normalisation
```

- Keep commits small and focused; each one should make sense on its own.

### Git workflow

- **Branches are descriptive and match the commit type:** `feat/canvas-drag`, `fix/zoom-blur`, `docs/claude-md`. **Never `claude/...`.**
- **`main` is protected: PR only.** No direct pushes, no force pushes. Required checks: `ci-ok` and `pr-title` (the PR title must also be a scoped conventional commit).
- **Prefer merge commits** over squash so every commit lands on `main` and counts on the contribution graph. (The spec and the PR title workflow comment still say squash; merge is the current preference.)
- Fill in `.github/pull_request_template.md` when opening a PR.
