# Third-Party Notices

OpenSorts bundles or loads the following third-party material. Full license texts ship alongside each vendored component.

| Component | Location | License | Notes |
| --- | --- | --- | --- |
| AudioSynth | `apps/web/vendor/audiosynth/` | MIT (c) 2013 Keith William Horwood | Used by the in-browser AudioSynth remix pilot. |
| inkjs | `apps/web/vendor/inkjs/` | MIT (c) 2017 inkle Ltd. and inkjs contributors | Runtime (`ink.js`) for the Ink story fixture. The sample story fixture (`city-signal.ink` / `city-signal.json`) is original OpenSorts demo content by Thoughtformer Studio Commons. |
| shadcn/ui primitives & Tailwind CSS | `apps/web/components/ui/`, `apps/web/vendor/shadcn-tailwind-4.13.0.css` | MIT (c) 2023 shadcn | Copied-in UI primitives and base stylesheet. See `apps/web/vendor/shadcn-tailwind-4.13.0.LICENSE.md`. |
| Sites Vite plugin | `apps/web/scripts/vite/sites-vite-plugin.ts` | MIT (c) 2026 OpenAI | See `apps/web/scripts/vite/sites-vite-plugin.LICENSE`. |
| Newsreader (fonts) | `apps/web/app/share/fonts/` | SIL Open Font License 1.1, (c) The Newsreader Project Authors | `Newsreader72pt-Medium.ttf` and `Newsreader72pt-MediumItalic.ttf` are committed directly for share-image rendering. License text: `apps/web/app/share/fonts/OFL.txt`. |

## Loaded at runtime from third parties

- Google Fonts (JetBrains Mono, Newsreader, Plus Jakarta Sans) are loaded from `fonts.googleapis.com` by `apps/web/app/layout.tsx`. Self-hosting them is tracked as a post-launch improvement.

## npm dependencies

Production and development dependencies are installed from the npm registry under their own licenses (primarily MIT, Apache-2.0, ISC). Generate a full production license inventory before any tagged release with:

```bash
cd apps/web && npx license-checker --production --summary
```

## Project media

Project cards link to or display images hosted by the original open-source projects, credited to their source. Those images remain the property of their respective owners.
