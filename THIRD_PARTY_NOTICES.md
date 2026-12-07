# Third-Party Notices

OpenSorts bundles or loads the following third-party material. Full license texts ship alongside each item.

| Component | Location | License | Notes |
| --- | --- | --- | --- |
| AudioSynth | `apps/web/vendor/audiosynth/` | MIT (c) 2013 Keith William Horwood | Used by the in-browser AudioSynth remix pilot. |
| inkjs | `apps/web/vendor/inkjs/` | MIT (c) 2017 inkle Ltd. and inkjs contributors | Runtime for the Ink story fixture. |
| shadcn/ui Tailwind CSS | `apps/web/vendor/shadcn-tailwind-4.13.0.css` | MIT (c) 2023 shadcn | See `shadcn-tailwind-4.13.0.LICENSE.md`. |
| Sites Vite plugin | `apps/web/scripts/vite/sites-vite-plugin.ts` | MIT (c) 2026 OpenAI | See `sites-vite-plugin.LICENSE`. |
| Newsreader (fonts) | `apps/web/app/share/fonts/` | SIL Open Font License 1.1, (c) The Newsreader Project Authors | Used to render share images. The `.ttf` files are not committed in the review snapshot; obtain them from the Newsreader project and place `Newsreader72pt-Medium.ttf` and `Newsreader72pt-MediumItalic.ttf` here before building. License text: `OFL.txt`. |

## Loaded at runtime from third parties

- Google Fonts (JetBrains Mono, Newsreader, Plus Jakarta Sans) are loaded from `fonts.googleapis.com` by `app/layout.tsx`. Self-hosting them would remove this third-party request.

## npm dependencies

Production and development dependencies are installed from the npm registry under their own licenses (primarily MIT, Apache-2.0, ISC). Run `npm ls --all` or a license scanner such as `license-checker` for a full inventory before a tagged release.

## Project media

Project cards link to or display images hosted by the original projects, credited to the source. Those remain the property of their owners.
