# Défis maths

A French math-puzzle app for children, shaped as a treasure hunt across 7 islands (CP to "5e et +").

**How a child moves on.** Islands 1 and 2 (CP and CE1) are *tiered*: each island's puzzles are sorted easy / core / hard, and the child plays the tier they are on until the evidence says they are ready for the tier above (a right answer is worth 1 to 3 points depending on the tier, a wrong one costs 1 to 2; the bar is 3 points on the easy tier, 5 on the core one, at least two of them earned on the current tier). Wrong answers never wipe the score. At the top tier, the app offers the *ceinture* of the next island: 3 questions from that island, 2 correct wins it. The belt is optional, never demotes, and can be tried again later. A child who slips back is moved down a tier — announced at the start of the next session, never in the middle of the game.

Islands 3 to 7 still use the older rule: 3 clean answers in a row to move up, 3 misses in a row to step back. Clean means right on the first try, without the hint, and not too slow.

**Choosing an island.** On the map the child (or a parent) can tap any island and go there. They stay: nothing lifts them back up on its own. If it turns out too hard, the usual failures move them down — one tier, then one island — quietly. Three clean answers in a row take them back up one island, but never above the island they chose; to go higher they pick it on the map (or pass a belt from the island below). Stars and solved puzzles are never lost by moving around.

**Reading out loud.** Every question carries a small speaker button that reads the statement with the device's own French voice (Web Speech API): nothing is downloaded, no audio files sit in the repo. The hint gets its own speaker once it is shown. Symbols are turned into words first — "×" as "fois", "÷" as "divisé par", "=" as "égale", "12,45" as "douze virgule quarante-cinq", "°" as "degrés" — because devices disagree about reading symbols. If the device has no French voice, or no speech support at all, the buttons simply do not appear; nothing else changes. Voice quality is the device's, not ours: excellent on iOS, uneven on some Android tablets.

The thresholds (3/5 points, 3 questions and 2 correct for the belt, ±4 for a demotion) are deliberate first guesses, to be tuned once children have actually played. The first game's price (3 stars) and round length (60 s) are first guesses too.

**Stars and the games room.** A puzzle is worth **1, 2 or 3 stars by its own difficulty** (the same scale as its tier on islands 1–2; islands 3–7 pay a flat 2 until they are sorted). A first solve pays the full value — a hint or a slow answer costs nothing, and a replay of the same puzzle pays nothing. The balance carries over from earlier versions and is **never reset**: if the room feels too generous, game prices go up, never the earnings.

On the home screen, "La salle de jeux" lists the games as picture tiles; asking to play shows a real snapshot of the game next to its price. Puzzle cards are **picture first, words second**: a card that can be drawn is drawn, its statement shrinks to the question, and the figure never prints the answer (what must be counted is drawn singly; what must be calculated sits in a closed container with a number on it, or is drawn too densely to count). See `docs/decisions.md`, section 7.

**Each game declares its own price and its own definition of a round**; paying the price buys exactly one round, charged when it starts. **A round is not resumed**: leaving ends it, and the record keeps the score reached so far. Each game saves its own state on the device as one versioned JSON blob (the record and anything else it wants to remember between visits). A game can never pay or spend stars: only the room spends, and only at the start of a round.

**The decisions behind all this are written down in `docs/decisions.md`.** Read it before touching the economy or adding a game.

- `math-app/`: the app (plain HTML/CSS/JS, no build step), 363 puzzles across the 7 islands. Serve the folder (for example `python3 -m http.server` inside it) and open `index.html`.
  - `engine.js`: adaptive rules and the star rules, no DOM.
  - `games.js`: the games-room plug-in format, per-game saves. `game-chasse.js`: the first game (a clock and a grid of numbers). `game-trex.js`: the second game (the dino, a canvas runner with three hearts). `game-flipper.js`: the third game (a canvas table, two bats, three balls, bricks in five readable patterns). `game-cible.js`: the fourth game (a water pistol, targets carrying a sum, the answer typed on a pad). `game-meduse.js`: the fifth game (a boat along the shore, jellyfish coming down the water, held buttons to steer and fire — no arithmetic in it).
  - `games/`: not yet — each game is one file at the top of `math-app/` for now.
  - `app.js`, `style.css`, `index.html`: the interface.
  - `problems.json`: the puzzles.
  - `tests/test-engine.js`: run with `node math-app/tests/test-engine.js`.
- `docs/`: explainer pages and the implementation summary (`docs/implementation-summary.html`).

Some puzzles are adapted from the FFJM 2025 semi-final (marked with `source`); they are for home use and would need FFJM's permission for a public release.

The 120 `mental_math` puzzles ("calcul mental") follow the skill list of the *Ceintures de calcul mental 5e* booklet by Sébastien COGEZ (CC BY-NC-SA 3.0 FR): tables, ×10/100/1000, percentages, fractions, conversions, divisors, complements, orders of magnitude. Thirty of them (15 on island 1, 15 on island 2) are drawn cards for CP and CE1: dice, dominoes, bundles of ten, a clock, a balance, a garden to walk around. Their numbers and answers were generated and double-checked by a script; no page of the booklet is reproduced.
