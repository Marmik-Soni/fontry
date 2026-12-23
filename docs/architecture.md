# Architecture

The stack, why it was chosen, and how the repo is laid out. Each part of the app has its own page, listed in the [docs index](README.md).

## The stack at a glance

| Area                      | Choice                                |
| ------------------------- | ------------------------------------- |
| UI                        | React 19 with React Compiler          |
| Routing and pre-rendering | React Router 8 (no server)            |
| Build                     | Vite 8, TypeScript 7, pnpm            |
| Text editing              | ProseMirror                           |
| State and storage         | Zustand, Immer, IndexedDB             |
| Font parsing              | fontkit (in a Web Worker)             |
| UI components and styling | React Aria Components, Tailwind CSS 4 |
| Offline                   | Service worker with Workbox           |
| Testing                   | Vitest, Playwright, axe               |
| Hosting                   | Cloudflare                            |

Exact versions of installed packages live in `package.json`. The [planned packages](#planned-packages) below aren't installed yet.

## UI framework: React 19 + React Compiler

- **Why React:**
  - The editor engine and the accessible component libraries support React first-class.
  - It has the largest contributor pool.
  - Its weak spot, high-frequency updates, is avoided by design: drag, pan and zoom write to the DOM directly ([canvas.md](canvas.md)).
- **React Compiler is on.** It memoizes automatically, so typing never re-renders the whole type panel and nobody hand-writes `useMemo` or `useCallback`.
  - It's set up through `@rolldown/plugin-babel` + `babel-plugin-react-compiler` (the optional peers of plugin-react 6).
- **No meta-framework.** Next.js, Remix-style servers and Astro were all considered and rejected, because there's no server.
  - Next.js would mean shipping server tooling and then switching it off.
  - Astro's type checker can't use TypeScript 7.
- **Rejected alternatives:**
  - Solid 2: weaker editor and accessibility ecosystem.
  - Svelte 5: TypeScript 7 can't type-check `.svelte` files.
  - Preact 11: compatibility edge cases.
  - Vanilla JS: we'd have to rebuild every accessible control.

## Build: Vite 8

- Vite 8 uses Rolldown and Oxc, one Rust bundler for dev and production.
- `build.target`: Vite's default, `baseline-widely-available`.
- `build.sourcemap: true`. Source maps are public because the project is open source.
- The landing chunk is tiny. The canvas chunk is lazy-loaded and prefetched on CTA hover or focus, and during idle time on the landing page.
- Alias `@/` → `src/`, set in `resolve.alias` and tsconfig `paths`. There's no `baseUrl`, because TS 7 rejects it.
- There are no environment variables and no secrets in the app.

## Language: TypeScript 7 (native Go compiler)

- TS 7.0 ships no programmatic API, so typescript-eslint can't run on it. Linting uses Oxlint instead ([quality.md](quality.md)).
- **tsconfig:**
  - Strictness: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`.
  - Syntax limits: `verbatimModuleSyntax`, `isolatedModules`, `erasableSyntaxOnly`.
  - Modules and output: `module: "preserve"`, `moduleResolution: "bundler"`, `target: "ES2023"`, `lib: ["ES2023", "DOM", "DOM.Iterable"]`, `jsx: "react-jsx"`, `noEmit`, `skipLibCheck`.
  - `types: ["vite/client"]`, because TS 7 defaults `types` to an empty list.
- Type-checking is a separate `pnpm typecheck` step, because Vite doesn't type-check.

## Package manager: pnpm 12

- Pinned with `packageManager` in `package.json`, and pnpm manages its own version. We don't rely on Corepack, which Node stopped bundling.
- **Settings:**
  - `minimumReleaseAge: 1440` (no package version younger than 24 hours, for supply-chain safety).
  - Dependency install scripts are blocked, with an explicit allowlist.
  - Exact versions everywhere.
  - `engine-strict`.

## Runtime for tooling: Node 26 LTS

Pinned in `.nvmrc`, `engines: { "node": ">=26" }`, and the same version in CI.

## Shape

One package, no monorepo.

## Repo structure

Items marked `*` are planned and don't exist yet.

```
fontry/
├─ src/
│  ├─ routes/        landing, canvas, 404
│  ├─ landing/       wordmark, ribbon gradient, theme toggle
│  ├─ assets/        self-hosted fonts
│  ├─ canvas/*       viewport, camera, frame, overlay, drag, snap
│  ├─ editor/*       ProseMirror schema + adapter
│  ├─ model/*        types, normalise, migrations, Valibot schemas
│  ├─ store/*        slices, history, persistence
│  ├─ fonts/*        Google list, loader, caches, fontkit worker
│  ├─ panels/*       type panel, layers, font picker, colour
│  ├─ ui/*           our components on React Aria
│  ├─ content/*      landing copy + llms.txt sources
│  └─ sw.ts*         service worker
├─ public/           _headers, robots.txt, icons, OG image
├─ scripts/          commit message check, OG image, fetch-google-fonts*, generate-llms*, indexnow*
├─ tests/            e2e, unit, visual*, fixtures/fonts
├─ docs/             this documentation
└─ .github/          workflows, issue + PR templates, CODEOWNERS
```

**Community files:** README, CONTRIBUTING, the MIT LICENSE and a PR template exist. Still planned: CODE_OF_CONDUCT.md (Contributor Covenant), SECURITY.md, and issue templates for bugs and feature ideas (which point to Discussions). There's no CLA.

## Planned packages

Chosen and version-checked on 11 Dec 2026. Each is installed when the feature that needs it is built.

| Package                                                               | Version                                           | For                                   |
| --------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------- |
| prosemirror-model / -state / -view / -transform / -keymap / -commands | 1.25.13 / 1.4.4 / 1.44.3 / 1.12.8 / 1.2.3 / 1.7.2 | [Editor](editor.md)                   |
| zustand                                                               | 5.1.0                                             | [State](state.md)                     |
| immer                                                                 | 11.2.14                                           | [State](state.md)                     |
| idb-keyval                                                            | 6.3.0                                             | [State](state.md)                     |
| valibot                                                               | 1.6.0                                             | [State](state.md)                     |
| fontkit                                                               | 3.0.0                                             | [Fonts](fonts.md)                     |
| @tanstack/react-virtual                                               | 3.14.34                                           | [Fonts](fonts.md)                     |
| react-aria-components                                                 | 1.23.0                                            | [UI](ui.md)                           |
| lucide-react                                                          | 1.90.0                                            | [UI](ui.md)                           |
| clsx                                                                  | 2.1.1                                             | [UI](ui.md)                           |
| workbox-precaching / -routing / -strategies / -expiration             | 7.4.x                                             | [Offline](offline.md)                 |
| vite-plugin-pwa                                                       | 2.0.0                                             | [Offline](offline.md)                 |
| @vite-pwa/assets-generator                                            | 2.0.0                                             | [Offline](offline.md)                 |
| modern-screenshot                                                     | 4.7.0                                             | [R2 export](product.md#r2-png-export) |

**GitHub apps:** Renovate, release-please.
