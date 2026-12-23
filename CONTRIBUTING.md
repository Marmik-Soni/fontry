# Contributing

Fontry is open source and contributions are welcome.

- **Ideas:** start a [Discussion](https://github.com/Marmik-Soni/fontry/discussions) first. The scope is kept tight on purpose, so new features are agreed before anyone builds them. [docs/product.md](docs/product.md) lists what's planned.
- **Bugs:** open an [issue](https://github.com/Marmik-Soni/fontry/issues) with steps to reproduce.
- **How it's built:** the [docs](docs/README.md) have one page per topic. Read the relevant one before you start.

## Setup

You need Node 26 (`.nvmrc`) and pnpm 12.

```bash
git clone https://github.com/Marmik-Soni/fontry.git
cd fontry
pnpm install
pnpm dev
```

`pnpm install` also installs the git hooks (lefthook), which format and lint staged files and check the commit message.

## Commands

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

Tests never call Google Fonts. Use the files in `tests/fixtures/fonts`.

## Commits

Scoped Conventional Commits, checked by the `commit-msg` hook and by CI on the PR title.

- **Header:** `type(scope): summary`, lowercase, no full stop, 100 characters at most.
- **Types:** `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `chore`, `ci`.
- **Scopes:** `landing`, `canvas`, `editor`, `model`, `store`, `fonts`, `panels`, `ui`, `pwa`, `seo`, `deps`, `ci`, `release`.
- **Body:** short bullet points.

```
feat(editor): add Shift+Enter line break

- add hard_break node to the ProseMirror schema
- render it identically in the static layer renderer
- cover with a unit test for run normalisation
```

Keep commits small and focused; each one should make sense on its own.

## Branches and pull requests

- Name branches after the commit type: `feat/canvas-drag`, `fix/zoom-blur`, `docs/readme`.
- `main` is protected, so every change goes through a pull request. The `ci-ok` and `pr-title` checks must pass.
- The PR title follows the same format as a commit header.
- Fill in the pull request template.
- Merge commits are preferred over squash, so every commit lands on `main`.

## Releases

release-please keeps a release pull request open with the changelog. Merging it tags a GitHub release.
