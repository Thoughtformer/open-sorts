# OpenSorts vault interoperability

## Available first step

Export a selected Creative Project as a readable Markdown brief plus a portable project draft JSON. The ZIP includes both, with a README. Creative Projects accepts a downloaded draft JSON or pasted JSON using the same private draft validator. Import creates a separate copy, subject to existing workspace limits. This format covers the draft title, notes, checklist, research preferences, and source IDs known to the receiving workspace. The Markdown brief carries source URLs, reasons, role notes and evidence. Draft JSON does not yet promise lossless transfer of that richer source metadata, related-board links, local media, or unknown source IDs. Do not call it a full project backup.

## Vault findings

- Obsidian stores note properties in YAML but does not support nested properties well in its visual property editor. If adding metadata to Markdown later, use flat schema, project ID, and revision fields. Keep rich metadata in JSON and working text in the Markdown body. See https://obsidian.md/help/properties.
- Directory picking requires a supported browser and secure context plus a user action. The LAN HTTP preview exercises file download/upload only. See https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker.
- Browser writable streams commit changes on close. An optimistic hash check is useful but is not an atomic lock against other editors. See https://developer.mozilla.org/en-US/docs/Web/API/FileSystemFileHandle/createWritable.
- Obsidian Sync already deals with external edits and conflicts. OpenSorts should not layer a second unattended sync engine on top. See https://obsidian.md/help/sync/settings.

## Research and implementation sequence

1. Pilot portable files first. Export from OpenSorts, open the note in a real vault, and import its JSON into another browser. Compare time and fidelity with what people already do. Validate no unrelated project data is present.
2. If needed, extend the draft format to safely carry portable public source references and per-project rationale. Keep imported links untrusted and sanitize them. Give users a preview when an import cannot preserve a field.
3. Prototype an explicit export to a user-selected dedicated subfolder. Use a stable project ID in the filename or metadata. Treat a missing previously exported file as a possible user deletion, so ask before recreating it. Stop on mismatched IDs or changed contents, save a separate conflict copy, and recheck immediately before replacing. Test duplicate titles, outside edits, interrupted writes, permission revocation, and lossless fallbacks across browsers. Leave cloud sync unchanged.
4. Proceed to repeated folder exchange only if the manual workflow shows clear recurring value. Require an explicit file selection or consent. Avoid storing paths, handles, or vault credentials in hosted data.
