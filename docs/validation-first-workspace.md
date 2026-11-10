# First workspace validation

November 10, 2026. Covers the first implementation of issue #1.

## Automated checks

- TypeScript type checking passed.
- Five Node tests passed, covering natural-language sample search, false substring matches, persistence round trips, malformed/future-version storage, sanitizing persisted records, and honest unmatched-idea responses.
- Production Sites/Vinext build completed successfully. Vinext reported that automatic route classification is incomplete in this beta; the build itself succeeded.
- Final preview logs exposed a decorative waveform hydration warning caused by floating-point style serialization. Waveform heights now use rounded integers so server and browser attributes agree.
- Local HTTP response returned 200 and contained the application title and project content.

## Browser checks performed

- Discovery page rendered with project cards and the sample-catalog disclosure.
- Search narrowed results; an overly broad substring match found during this check was fixed and covered by a regression assertion.
- WLED and Home Assistant could be selected together; the selection tray reflected both.
- Immich could be bookmarked.
- A typed idea was saved and received an explicitly labeled sample response.
- The combination entry retained the selected projects and disclosed that compatibility had not been inspected.
- Reloading restored selected projects, the bookmark, and conversation messages.
- Project details showed the source URL, preparation requirements, and illustration disclosure.
- Escape dismissed the project dialog and returned focus to its opening control.
- The export control produced its success status. Download contents were not independently inspected in the browser.
- Discovery and workspace layouts were visually inspected at a 390 × 844 mobile viewport and the normal desktop viewport. The viewport override was reset afterward.

## Remaining limits

No live AI, live search, real project execution, billing, or connected provider flow was tested because those features are not implemented. This was not a complete accessibility audit or a comprehensive device/browser compatibility pass. JSON serialization and persistence were tested; manual browser export-file readback remains a follow-up check.
