# Page clipper

A browser extension (Chrome, Edge; Manifest V3, no build step) that saves the page you have open as one JSON file in
`Downloads/nct-clips`, when you ask. Load this folder unpacked in `chrome://extensions` or `edge://extensions` with
Developer mode on. How to use it, what it never does and how to add a site: [docs/CLIPS.md](../../docs/CLIPS.md).

`sites.js` the sites · `core.js` the rules · `digest.js` reading a page · `background.js` the service worker ·
`collect.js` collect mode in a page · `popup.*` the popup · `offscreen.*` holds a file while it is saved · `test/`
invented pages. The `.d.ts` files are for the repository's TypeScript.
