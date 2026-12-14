# Test fonts

Tests never call Google Fonts (docs/architecture.md section 10). These open-licence files stand in for it.

- `space-mono-fontry.woff2`: Space Mono Regular from google/fonts, subset to the letters of "Fontry" (`pyftsubset SpaceMono-Regular.ttf --flavor=woff2 --text=Fontry`). SIL Open Font License 1.1, see `OFL-SpaceMono.txt`.
