# Défis maths

A French math-puzzle app for children, shaped as a treasure hunt across 7 islands (CP to "5e et +"). It stays on easy puzzles until the player wins cleanly 3 times in a row, and steps back after 3 misses.

- `math-app/`: the app (plain HTML/CSS/JS, no build step), 103 puzzles across the 7 islands. Serve the folder (for example `python3 -m http.server` inside it) and open `index.html`.
  - `engine.js`: adaptive rules, no DOM.
  - `app.js`, `style.css`, `index.html`: the interface.
  - `problems.json`: the puzzles.
  - `tests/test-engine.js`: run with `node math-app/tests/test-engine.js` (not yet run).
- `docs/`: explainer pages and the implementation summary (`docs/implementation-summary.html`).

Some puzzles are adapted from the FFJM 2025 semi-final (marked with `source`); they are for home use and would need FFJM's permission for a public release.
