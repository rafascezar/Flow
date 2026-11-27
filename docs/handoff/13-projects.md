# Independent projects and snapshots

Flow now distinguishes an autosaved project from a named snapshot. The project-name menu offers New project, Open project (Library), Rename, Duplicate and Export. New projects can be blank or use the Starting Points picker. Selecting a Starting Point creates an independent project, including from the main header; it no longer replaces the active project's graph. Blank projects have no nodes, show Shapes/Pen/Text actions and start paused at time zero. Existing projects reopen paused at their saved playhead and canvas/graph view.

## Identity and migration

Project IDs are UUIDs. The pre-project workspace and untagged snapshots use the stable owner-scoped `legacy` ID. Names can repeat and are editable; they are not storage keys. Imports and duplicates get a new UUID. Duplicates copy graph content, not snapshots. The current browser graph remains at `liquid-light-nodes-workspace-v1`, with optional `projectId`, `frameTime` and `savedAt` metadata; older graph readers ignore those metadata fields. Original local snapshot keys are retained during migration.

`flow-project-library-v1` IndexedDB version 2 has `projects`, `snapshots` and `settings` stores. Project records contain the validated document, saved playhead, creation/save timestamps and canvas/graph views, plus local sync metadata. Project activation writes the selected record and active pointer in one transaction. Before switching, a complete copy of the outgoing project is checkpointed locally. Storage failure keeps the current project open and reports an error. Browser snapshots are migrated/copied into IndexedDB, avoiding the former shared localStorage count/quota for all snapshot bodies. Old source data is not deleted.

The newest active pointer/working-copy timestamp guides local recovery. The saved document and views are restored before cloud initialization. Project autosave debounces graph/view changes; playhead is sampled at checkpoints, pause, project switching and visibility changes rather than rewriting storage every frame. Undo history is separate for each project during the current tab session. Undo stacks are not persisted across reloads. Project selection is rooted at the document graph; group editing scope is not persisted.

## Cloud protocol

Global `/api/state` retains panel layouts, reusable assets, the active project's document for backward recovery and the active `projectId`. Independent project records are stored at `users/<owner-hash>/projects/<id>.json`.

- GET `/api/projects`: metadata list with an optional opaque cursor; the client follows pages.
- GET `/api/projects/<uuid-or-legacy>`: project document plus HTTP revision.
- PUT the same route: a validated project, requiring `If-Match` or initial `If-None-Match: *`.
- Session POST/list/read metadata includes `projectId`; untagged legacy snapshots belong to `legacy`. Session listing now supports pagination too.

All routes retain the verified owner namespace, same-origin writes, JSON validation, 12 MB request limit and conditional R2 writes. Per-project writes are serialized and use each project's revision. Unknown existing content is not blindly overwritten. A conflict leaves local work intact; duplication can keep a new independent version. Opening a cloud project invalidates queued writes from an earlier loaded generation. Acknowledging an older autosave updates only sync metadata, not a newer local document.

A cloud active project uses its independent project record when available; the old state document is a migration fallback. A different local document is preserved as a separate local-recovery project before accepting a cloud replacement. In-flight restore checks avoid replacing a project edited/switched while loading. Browser-local work remains available if authentication/network sync fails. Offline snapshots remain local; they are uploaded when explicitly saved while connected, not through a background snapshot-upload queue.

## Verification and limits

Automated tests exercise blank graphs, distinct identities with duplicate names, validation of IDs/views, isolated histories, metadata merging, independent R2 ETags, account isolation, write preconditions/origin rejection, and legacy state/snapshot migration. Browser QA exercised migration from an existing graph, blank creation, editing, Library switching, reload recovery, snapshot scoping, duplication, rename, and per-project history/playhead restoration. Local development has no authenticated cloud session; cloud protocol is covered by Worker route tests.

Browser storage is local to its origin and can be cleared by the browser. Export remains a portable recovery path. Image/material export requires a renderable graph; editable JSON export also supports blank projects. No project deletion, collaboration or cloud merge UI is introduced in this release.

## Home and editor navigation

Flow opens with the Home pop-up over the editor. Your Projects opens existing independent documents; New blank project and Starting Points create independent identities directly, without a naming wizard. Starting Points uses a button disclosure with `aria-expanded` and begins collapsed each time Home mounts. Folder and grid icons distinguish the two sections. Legacy example studies live inside the expanded section.

The Flow brand returns to Home only after a local checkpoint. It pauses playback and captures a bounded WebP thumbnail of the displayed canvas. Home keeps the paused editor visible underneath an inert backdrop; it does not run a live editor per project card. Project thumbnails use the same bounded data URL validation as snapshots and travel with project records. Existing projects acquire a thumbnail when leaving their editor. Project snapshots remain in the project menu; workspace controls and help are under More options. Undo/redo are local to the canvas or graph toolbar. Graph viewport restoration waits for measured nodes after remounting.

Missing project thumbnails are now backfilled automatically on Home, using each project’s own graph. The thumbnail queue uses one disposable render session, small simulation grids and at most two seconds of sample time, yielding between simulation batches. Closing Home cancels unfinished previews. Generated images are cached separately in IndexedDB settings by project ID and saved revision timestamp; generating a preview never activates a project or writes its cloud document. Cloud-only previews use a passive read that leaves editing ETags and pending saves untouched. Existing captured thumbnails are reused.

Home is a dismissible dialog rather than a separate page. Its close button, Escape and backdrop click return to the same editor. Focus stays within the dialog while open; project creation and opening close it automatically. Starting Points still begins collapsed.
