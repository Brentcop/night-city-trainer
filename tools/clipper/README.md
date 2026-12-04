# Page clipper

A browser extension (Chrome, Edge, Firefox 128+; Manifest V3, no build step) that saves the page you have open as one
JSON file in `Downloads/nct-clips`, when you ask. Chrome / Edge: load this folder unpacked in `chrome://extensions` or
`edge://extensions` with Developer mode on. Firefox: `about:debugging#/runtime/this-firefox` → **Load Temporary
Add-on…** → `manifest.json`, or a signed unlisted build to keep it installed. How to use it, what it never does, the
Firefox steps and how to add a site: [docs/CLIPS.md](../../docs/CLIPS.md).

`sites.js` the sites · `core.js` the rules · `digest.js` reading a page · `background.js` the background script (a
service worker in Chrome and Edge, an event page in Firefox) · `collect.js` collect mode in a page · `popup.*` the popup ·
`offscreen.*` holds a file while it is saved (Chrome and Edge only; Firefox's event page holds it itself) · `test/`
invented pages. The `.d.ts` files are for the repository's TypeScript. Nothing may be written into this folder but its
source (the guard test allows no folder but `test`): a signed Firefox build goes to `data/raw/clipper-firefox`.
