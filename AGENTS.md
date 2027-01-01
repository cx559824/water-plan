# Project agent memory

This file is the project's committed home for project-intrinsic agent knowledge: build, test, release, architecture, and sharp-edge notes that should travel with the code.

- Static GitHub Pages site, no build step: `index.html` (three.js 3D plan, loaded from a CDN), `solar.html` (whole-house hybrid solar: simulator, sizing, local rules) and `wiring.html` (pump ladder and power diagrams). The last two share `page.css`. Preview with any static server, e.g. `python3 -m http.server`, and check both desktop and phone widths in a real browser.
- All pages share one simulated state through `sessionStorage`: `pumpSwitch` (Auto / Off / Manual) in each page, and the sun / battery / main line / bypass settings plus the switching rules, named cases and sizing maths in `solar.js`. Change shared rules there, not per page, run `node solar.test.js` after, and keep every page's `pageshow` handler reloading the state. The order sun, battery (only once refilled), main line is the owner's rule.
- `model.glb` is exported from the owner's FreeCAD file outside this repo; never edit that source. Parts added here (solar frame, inverter, battery, bypass switch, both panels, meter) are built in scene code in `index.html` (`buildSolar`) and added to the model so tags, tour steps and `find()` work on them.
- Standing content rules: no measurements on the 3D plan; sizes live only on `solar.html`, always labelled as estimates; plain-language text for family members, bright morning look by default.

## Maintaining this file

Keep this file for knowledge useful to almost every future agent session in this project.
Do not repeat what the codebase already shows; point to the authoritative file or command instead.
Prefer rewriting or pruning existing entries over appending new ones.
When updating this file, preserve this bar for all agents and keep entries concise.
