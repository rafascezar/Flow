# Flow releases and automatic version numbers

Flow is the current name of the application formerly called Liquid Light · Nodes Lab. The first renamed release displays **Flow 2.0**. Further distinct successful source builds display **Flow 2.01**, **Flow 2.02**, **Flow 2.03**, and so on. The revision is an integer formatted with at least two digits after the dot; this is a release label rather than a floating-point number. Version zero is displayed as 2.0.

## Single source of truth

`release.json` contains `major`, `revision` and a SHA-256 source fingerprint. `src/version.js` validates/formats the record. The app header, its accessible label and the browser title use that record. The version badge remains visible on small screens. The document/graph format is still version 1: application release labels do not change native graph compatibility.

`scripts/release-version.mjs` fingerprints source inputs without including release.json itself, dependency/build directories, Git metadata, local credentials, runtime hosting state or root backup directories. It works from a normal checkout and an extracted source ZIP. Changes to nested documentation, such as docs/handoff, are source changes rather than backup output.

## Build and publishing behaviour

`npm run build` goes through `withReleaseVersion` in the existing Worker/client build script. With no previous fingerprint it initializes the 2.0 baseline. When the source fingerprint differs it prepares the next revision; when unchanged it reuses the saved revision. The new record is visible while building so the header and generated HTML title agree. A failure in either build restores the previous release record and rethrows the error. A successful build persists it.

Build numbers identify successful source snapshots. They do not increment for every repeated build invocation or for redeploying an existing saved version. Development preview does not consume a version number. Ordinary graph edits and cloud document saves are user data, not application releases. If several different source snapshots are successfully built before publication, those are distinct build versions; publish the chosen matching source/build pair.

Keep the build's release.json change in the same source commit as the implementation. The Site workflow already runs build commands before committing/pushing and packaging. Use the current formatted version (for example Flow 2.01) as the Site metadata title after building, then save/deploy the matching archive/commit. Keep release.json in the GitHub source update too. Do not copy an old release record over a new one when restoring or merging.

The hosting project ID, existing URL and browser/cloud storage identifiers are intentionally stable. This is a rename of the same application, so existing studies continue to open. The GitHub repository and earlier handoff releases retain their historical names; current documentation identifies Flow and its versioning policy.

## Checks

`tests/version.test.mjs` covers initial 2.0 formatting, successive revisions, duplicate-build idempotency, generated-output/credential exclusions, source-change detection and rollback after a simulated failed build. The production build additionally injects the selected title into its HTML. After publishing, inspect the header/title and confirm startup remains paused.
