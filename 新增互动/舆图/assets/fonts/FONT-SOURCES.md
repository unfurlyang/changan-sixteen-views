# Self-hosted Noto fonts

Both font families come from the official Google Fonts service and are distributed under the SIL Open Font License 1.1. Genuine regular (400) and semibold (600) weights are included. The original licenses are included beside the font files.

- [Noto Sans SC source](https://github.com/google/fonts/tree/main/ofl/notosanssc)
- [Noto Serif SC source](https://github.com/google/fonts/tree/main/ofl/notoserifsc)

WOFF2 files include GB2312 common Chinese, Latin characters, Chinese punctuation, and additional characters found in the application source. This is an original subset operation, not a visual modification of the typefaces. The site loads these files locally and makes no runtime request to Google Fonts. Original font download URLs and resulting sizes are recorded in `font-manifest.json`.

Import `fonts.css` and use `Noto Sans SC` for body text and `Noto Serif SC` for headings. Both use `font-display: swap`.
