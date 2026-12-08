# Project agent memory

This file is the project's committed home for project-intrinsic agent knowledge: build, test, release, architecture, and sharp-edge notes that should travel with the code.

- Static GitHub Pages site, no build step: `index.html` (three.js 3D plan, loaded from a CDN) and `wiring.html` (interactive ladder and power diagrams). Preview with any static server, e.g. `python3 -m http.server`, and check both desktop and phone widths in a real browser.
- The two pages share one simulated state through `sessionStorage`: `pumpSwitch` (Auto / Off / Manual) in each page, and the sun / battery / main line settings plus the inverter's source rule in `solar.js`. Change shared rules there, not per page, and keep both pages' `pageshow` handlers reloading the state.
- `model.glb` is exported from the owner's FreeCAD file outside this repo; never edit that source. Parts added here (the solar canopy, inverter, battery) are built in scene code in `index.html` (`buildSolar`) and added to the model so tags, tour steps and `find()` work on them.
- Standing content rules: no measurements anywhere (no watts, volts, sizes), plain-language text for family members, bright morning look by default.

## Maintaining this file

Keep this file for knowledge useful to almost every future agent session in this project.
Do not repeat what the codebase already shows; point to the authoritative file or command instead.
Prefer rewriting or pruning existing entries over appending new ones.
When updating this file, preserve this bar for all agents and keep entries concise.
