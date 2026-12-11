# Défis maths

A French math-puzzle app for children, shaped as a treasure hunt across 7 islands (CP to "5e et +"). It stays on easy puzzles until the player wins cleanly 3 times in a row, and steps back after 3 misses.

- `math-app/`: the app (plain HTML/CSS/JS, no build step), 363 puzzles across the 7 islands. Serve the folder (for example `python3 -m http.server` inside it) and open `index.html`.
  - `engine.js`: adaptive rules, no DOM.
  - `app.js`, `style.css`, `index.html`: the interface.
  - `problems.json`: the puzzles.
  - `tests/test-engine.js`: run with `node math-app/tests/test-engine.js`.
- `docs/`: explainer pages and the implementation summary (`docs/implementation-summary.html`).

Some puzzles are adapted from the FFJM 2025 semi-final (marked with `source`); they are for home use and would need FFJM's permission for a public release.

The 120 `mental_math` puzzles ("calcul mental") follow the skill list of the *Ceintures de calcul mental 5e* booklet by Sébastien COGEZ (CC BY-NC-SA 3.0 FR): tables, ×10/100/1000, percentages, fractions, conversions, divisors, complements, orders of magnitude. Thirty of them (15 on island 1, 15 on island 2) are drawn cards for CP and CE1: dice, dominoes, bundles of ten, a clock, a balance, a garden to walk around. Their numbers and answers were generated and double-checked by a script; no page of the booklet is reproduced.
