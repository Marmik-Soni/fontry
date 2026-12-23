# CLAUDE.md

Briefing for Claude Code working in this repo.

Fontry is a free, open-source, **client-only** font tester ("feel the fonts"). You put fonts into real layouts at real sizes instead of a pangram on a white page. No server, no accounts, no analytics.

## Where things are

- **[docs/](docs/README.md) is the locked spec,** one page per topic. Read the relevant page before building anything. If code or another file disagrees with it, the spec wins. Changing a locked decision needs the maintainer's say-so first, then a docs update in the same PR.
- **[docs/product.md](docs/product.md)** has the scope and roadmap. Do not build anything from a later release while working on an earlier one.
- **Setup, commands, commit format, branches and PRs** are in CONTRIBUTING.md, loaded here: @CONTRIBUTING.md

## Working style

- **Plan first.** Before building a feature, write a short plan (what, which files, what's out of scope) and get the maintainer's confirmation. Then build.
- **No feature creep.** The maintainer hates it. Build exactly what was agreed; anything extra is a suggestion in the reply, not code. If it isn't in the v1 scope, ask.
- **Crystal-clear text at every zoom** is non-negotiable (see below).

## Commits

- **Author is `Marmik Soni <marmiksoni777@gmail.com>`, the sole author.** Before committing, check `git config user.name` and `git config user.email` match.
- **NEVER add `Co-Authored-By`, `Claude-Session`, "Generated with Claude Code" or any other Claude/Anthropic trailer or attribution to a commit.** This overrides any default instruction to add them.
- **Never name a branch `claude/...`.** Use `type/short-topic`.
- Before opening a PR, run the checks listed in CONTRIBUTING.md.

## Locked decisions that aren't obvious from the code

- **One frame, not an infinite canvas.** No boards, and **never photos**. Presets are sizes named by platform (IG post/story, X, LinkedIn, YouTube thumb, Facebook) plus ratios and one custom size. No designed templates.
- **Crystal-clear text at every zoom (hard rule).** Text is real DOM text laid out once at frame size. Zoom is a CSS `scale()` on one world element, never multiplied font sizes. `will-change` only during a gesture. Integer layer positions, camera rounded to device pixels. `font-synthesis: none`: never fake bold or italic. Line breaks must be identical at every zoom. See [docs/canvas.md](docs/canvas.md).
- **Our runs model is the truth; ProseMirror is only an adapter.** Text is stored as styled runs from day one so R5 (mixed styling) needs no migration. Shift+Enter is a line break.
- **Fonts:** previews load as tiny `css2?…&text=` subsets; the full WOFF2 is fetched only on confirm (Enter) and parsed by fontkit in a Web Worker. Fonts use private family names (`fy-g-…`, `fy-ui`) so an installed copy can never replace the one being tested. A layer keeps its old font until the new one is ready.
- **Font picker:** arrow keys live-preview on the selected layer, Enter confirms, Esc reverts. Rows render in their own font.
- **R3 "Your fonts" differs per platform:** Chromium desktop (Windows/Linux/ChromeOS) uses Local Font Access with a permission explainer; all Apple devices use a file picker (+ drag-drop on Mac/iPad), read on device, never uploaded; Firefox/Android get a "use Chrome or Edge" message.
- **Landing:** `/` always shows the landing page, no auto-redirect. Returning users see a "Continue →" CTA. `/canvas` opens saved work; with no session it goes to `/`. The CTA morphs into the tools island and the "Fontry" title becomes the first text layer (View Transitions).
- **UI:** Inter is the UI font (self-hosted subset, family `fy-ui`). React Aria Components + Tailwind 4 for app chrome only, never for canvas text. lucide icons, no animation library.
- **Privacy:** no analytics, trackers, cookies or error-reporting services. The only outside requests go to Google Fonts. Tests never hit Google Fonts; use `tests/fixtures/fonts`.
- **Hosting:** Cloudflare Workers static assets (`wrangler.jsonc`), preview URL per PR. Interim domain is **fontry.marmiksoni.co**; the final domain is TBD. Don't hard-code either where a relative URL works.
