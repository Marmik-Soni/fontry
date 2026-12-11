# Fontry

*feel the fonts.*

Fontry is a free, open-source font tester that runs entirely in your browser. Put fonts into real layouts at real sizes, like an Instagram post, a story or a YouTube thumbnail, and see how they actually feel.

There's no account, no signup and no server. Your work stays on your device, and it works offline.

**[fontry.xyz](https://fontry.xyz)** (coming soon)

---

## Status

Fontry is being **planned and built in public**. The architecture is locked and the code comes next.

- [Architecture and tech stack](docs/architecture.md): every decision, with the reasoning.

## What v1 will do

- **One canvas** with size presets for Instagram, X, LinkedIn, YouTube, Facebook and common ratios, plus a custom size.
- **Multiple text layers.** Drag them around with snap guides, pan with the hand tool, and zoom in close. Text stays crystal clear at every zoom level.
- **A full type panel:** weight, variable axes, OpenType features, spacing, paragraph settings, decoration and case.
- **Every Google Font,** searchable, previewed in its own typeface, and applied live as you arrow through the list.
- **A layers panel,** with swapping fonts between two layers to test pairings.
- **A solid or gradient background.**
- **Offline support.** Install it as an app and it keeps working without internet.

## Roadmap

| Release | What ships |
|---|---|
| v1 | Canvas, layers, type panel, Google Fonts, offline |
| R2 | PNG export at the exact preset size |
| R3 | Your own fonts + font details |
| R4 | Font slots |
| R5 | Mixed styling inside one layer |
| R6 | Full keyboard shortcuts, polish, install |

## Privacy

Fontry has no backend, no analytics script and no tracking. Your canvas is saved in your browser, and fonts you open from your device never leave it.

## Built with

React, React Router, Vite, TypeScript, ProseMirror, Zustand, fontkit, React Aria, Tailwind CSS, hosted on Cloudflare. The full list with versions is in the [architecture doc](docs/architecture.md#17-package-list).

## Contributing

Contributions are welcome once the first code lands. Until then, ideas and feedback are best shared in [Discussions](https://github.com/Marmik-Soni/fontry/discussions). Fontry keeps a tight scope, so please start a Discussion before proposing a new feature.

## License

[MIT](LICENSE) © Marmik Soni
