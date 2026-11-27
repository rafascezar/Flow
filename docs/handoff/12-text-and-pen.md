# Text and Pen sources

Text is editable vector geometry, not a bitmap or a browser text layer. `src/text.js` lays out normalized Latin text using bundled glyph outlines and kerning. It converts TrueType quadratic curves to editable cubic Bézier handles and samples them through the existing path evaluator. Each glyph keeps its contours in one nonzero-winding object, preserving counters through fill rendering, displacement, masks and source picking. Outline turns each contour into a stroke. Existing graph, Copy and export budgets still apply.

## Text controls and editing

T arms Text; clicking the canvas creates and positions a node and enters direct editing. Double-clicking an existing text bounding area reopens the canvas editor. Escape or the Done button finishes; Enter inserts a newline. Wording can also be edited in the inspector. Text stays live until explicitly converted to Pen. Size, tracking (thousandths of an em), line height, alignment, geometry, native fill/stroke Colour inputs and native transforms belong to the node. Font families are searchable in the inspector.

The initial collection is Flow Sans, Flow Serif and Flow Mono, each with regular, bold, italic and bold italic. These are renamed Latin-subset derivatives of Liberation 2. Subset webfonts are used only for the editing UI; generated output uses versioned outline data, independent of installed fonts and webfont loading. Glyph data is loaded on demand when a document first uses Text, then cached for the session. The document is refreshed without recording a user edit when loading finishes. Source scripts, licence, attribution and data are tracked. Regeneration uses Python fontTools and installed Liberation 2 sources; no regeneration is required to run/build the application.

Supported repertoire: Latin letters through U+017F, common punctuation, currency symbols and normalized accents. Text is bounded to 256 UTF-16 units. Unsupported characters use ? with an explicit inspector notice. This version does not implement complex-script shaping, emoji, font uploads, variable axes, per-character animation controls or paragraph wrapping; use explicit line breaks. Convert to Pen supports the existing 128-contour path budget and preserves direct cubic glyph outlines, native paint and transforms when no numeric drivers are bound. With drivers, conversion freezes evaluated current geometry through the general converter. Undo restores live text and its connections.

## Pen editing

P activates Pen. Click to place corners; drag to create symmetric handles. Click the first anchor to close. Enter ends drawing and reveals the anchor editor. Escape returns to Select. Edit mode supports moving anchors, independent Alt-drag tangents, double-click corner/smooth toggles, curve-preserving segment insertion (de Casteljau), point deletion, reverse and open/close actions. Insertion uses a wide invisible hit area. Background clicks clear anchor selection without selecting other graph sources. Native transforms driven by inputs must be disconnected before point editing.

The internal kind remains `path`; saved Editable Path default labels migrate to Pen while custom labels and IDs remain. A stable `pathOrigin` keeps transformed paths from jumping as points move, and survives validated graph serialization. Drawing, editing and source transforms are separate states. Pen and Text remain ordinary typed shape sources.

## Verification

Model tests cover all twelve font variants, accents, counters and mask distance, layout changes, validation and persistence, native transforms, colour connections, cache invalidation, and Pen conversion geometry. Existing tests cover the material/Fluid engines, deterministic exports and graph editing. Browser QA checked multiline canvas entry, font/style changes, reopening direct editing and conversion to Pen with counters intact. GPU performance parity is not claimed; the QA browser uses the CPU fallback.
