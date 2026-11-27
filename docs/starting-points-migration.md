# Liquid Light Starting Points migration

First batch: eight `v2-*` Fluid setups from the original Flow 1.2 / Liquid Light source snapshot `eaea3493d7e819fbb0a75d8ab45ae3e579c0d3e5`, project `appgprj_6acfc7f3de288191a6313e0dc57443e9`.

`src/liquid-starting-points.json` retains the original setup values, descriptions, swatches and palette definitions. `public/assets/playstation.svg` is the original starting-shape.svg. `src/playstation-paths.json` samples its three paths at at most 0.18 source-unit segment spacing, centred using the original viewBox. The native SVG node scales the 700-unit path data to the original preserved-source size 0.57 of the 1080px short side. All studies intentionally use the PS source, matching the original Keep my graphic, size & position option. Selecting a Starting Point starts playback at zero; ordinary app startup and graph imports stay paused. Undo restores the previous graph.

The first batch uses native SVG, Colour, Fluid, Output, Box Field, Math and Venetian Ribs nodes. No preset-specific runtime renderer or opaque settings blob is used. Fluid now exposes source detail, rim, fill, grain, reach, falloff, pulse, fluidity and drift angle. Colour contour projection passes actual ordered stops, original angular mapping, gradient scale and softness into the existing GPU source-colour path, without shader changes. Canvas projection remains the default for existing colour nodes.

## Verification and boundaries

- Model tests check every first-batch graph evaluates, retains its vector paths and parameters through JSON import, and passes original palette/background/motion settings into the renderer.
- Browser QA: Starting Points picker opens; Cyan orbit loads the four-node graph, remains paused, then advances and pauses; original PS silhouette visibly renders. Test browser has no WebGL2 and uses CPU fallback.
- Exact GPU visual parity is **not established**. The original live solver uses variable frame steps and a warm-up; Flow uses deterministic 60Hz steps from zero. Source SDF sampling and CPU fallback also differ. CPU contour projection currently uses the canvas gradient approximation.
- Contour Light, trim, pulse/copy, refraction and the older Fluid Starting Points are **not migrated in this batch**. Preserve their original definitions in the reference checkout and port missing controls separately.
- Recommended next comparison: Cyan orbit using the same PS transform, GPU backend, dimensions, simulation detail, seed and elapsed simulated time. Capture original and migrated frames before adjusting defaults. Do not label an approximate result as identical.

## Playback budget

Material preview presentation targets up to 60 FPS. Fluid still advances at deterministic 60Hz, at the selected simulation detail. Unbound driver functions are sampled once per bake, rather than once for each of 576 atlas cells; any field, material mask, effect mask/time input or numeric binding retains contextual sampling. This is an operation-count reduction, not a measured device FPS guarantee.
