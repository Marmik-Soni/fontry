<a href="https://fontry.marmiksoni.co">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/banner-dark.webp">
    <img src=".github/banner-light.webp" alt="Fontry. Feel the fonts." width="100%">
  </picture>
</a>

# Fontry

Fontry is a free, open-source font tester that runs in your browser. You put fonts into **real layouts at real sizes** (a poster, a website hero, a magazine cover) and see how they look and feel together.

It replaces the classic way of trying fonts, one line of sample text on a white page. The quick brown fox is staying, though.

> **Status:** building in public. Here's the live link: [fontry.marmiksoni.co](https://fontry.marmiksoni.co). The canvas is next.

## Why Fontry

One line of sample text can't show you:

- how a bold headline sits next to a light subhead
- how a variable font behaves at different weights and sizes
- whether a pairing still holds up when the layout gets small

Design tools can, but they're heavy, they need an account, and trying type is only a small part of what they do.

Fontry does one job: it lets you feel a font in context, fast. Pick a size, type, and move through fonts with the arrow keys.

## What the first version will do

- **Real sizes.** Canvas presets for social posts, covers and thumbnails, common ratios, or your own size.
- **Every Google Font.** Move through the list with the arrow keys and your text changes live. Enter confirms, Esc reverts.
- **Full type control.** All the variable axes and OpenType features the font really has.
- **Font swap.** Select two layers and swap their fonts, to test a pairing both ways.
- **Sharp text.** Crisp from 10% to 1600% zoom, and line breaks never move.
- **Real styles only.** No synthetic bold or italic.

PNG export comes after that, then your own fonts. The rest is in the [roadmap](docs/product.md#roadmap).

## Privacy

No account, no server, no trackers, no cookies. Your work stays on your device, and the app will work offline. The only outside requests go to Google Fonts, for the fonts you pick.

## Run it locally

You need Node 26 and pnpm 12.

```bash
git clone https://github.com/Marmik-Soni/fontry.git
cd fontry
pnpm install
pnpm dev
```

## Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md). The [docs](docs/README.md) explain how everything works and why, one page per topic.

## License

[MIT](LICENSE) © Marmik Soni
