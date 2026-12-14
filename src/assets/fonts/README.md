# Self-hosted fonts

Each file is made once and committed. All three fonts are under the SIL Open Font License 1.1; the licences sit next to the files.

| File                             | Family name         | Used for                                    |
| -------------------------------- | ------------------- | ------------------------------------------- |
| `inter-ui.woff2`                 | `fy-ui`             | App chrome (docs/architecture.md section 8) |
| `instrument-serif-regular.woff2` | `fy-brand`          | The "Fontry" wordmark                       |
| `instrument-serif-italic.woff2`  | `fy-brand` (italic) | The "Feel the fonts." tagline               |

Sources: `ofl/inter/Inter[opsz,wght].ttf` (4.001) and `ofl/instrumentserif/InstrumentSerif-{Regular,Italic}.ttf` (1.000) from [google/fonts](https://github.com/google/fonts).

## Inter

```sh
pyftsubset "Inter[opsz,wght].ttf" --flavor=woff2 --output-file=inter-ui.woff2 \
  --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+00D7,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+2303,U+2318,U+2325,U+232B,U+21B5,U+21E5,U+21E7,U+238B,U+2713" \
  --layout-features="kern,calt,ccmp,locl,mark,mkmk,case,tnum,pnum,zero,cv05,cv08,ss02,frac,numr,dnom"
```

## Instrument Serif (Basic Latin)

```sh
for style in Regular Italic; do
  pyftsubset "InstrumentSerif-$style.ttf" --flavor=woff2 \
    --output-file="instrument-serif-$(echo "$style" | tr A-Z a-z).woff2" \
    --unicodes="U+0020-007E,U+00A0,U+2018-2019,U+201C-201D,U+2013-2014,U+2022,U+2026,U+00B7" \
    --layout-features="kern,liga,calt,ccmp,locl,mark,mkmk"
done
```
