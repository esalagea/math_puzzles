# Défis maths: what is built so far

A French math-puzzle app for children, shaped as a treasure hunt across 7 islands (CP to “5e et +”). It adapts to the player: it stays on easy puzzles until the player wins cleanly three times in a row, and steps back after three misses. It is a working web prototype with 363 puzzles, meant to become an Android app later.

Status as of 11 December 2026. Written as a handover brief, so another assistant can discuss next steps. Built for home use by a parent and an 11-year-old co-designer (Emma), who sets most product requirements.

[Product](#product) [Moving up islands](#progression) [Stars](#stars) [Screens](#screens) [Code and data](#tech) [Puzzles](#content) [Full puzzle list](#list) [Untested and known gaps](#gaps) [Open ideas](#next)

## 1. The product in one screen

### Who and why

Inspired by the FFJM championship (Fédération Française des Jeux Mathématiques): logic, numbers, geometry and counting puzzles, not drill. Anyone of any age should be able to play, so the app lingers on easy puzzles until the player is clearly ready.

### Form

Plain HTML, CSS and JavaScript with no framework, published as a private claude.ai artifact. Everything is in French. Progress is saved per device in `localStorage`. The planned path to Android is Capacitor: the same files go in `www/`.

### Theme: “L'île au trésor”

Chosen by Emma from 4 mock-ups. Sea teal ground, parchment cards, wood-brown ink, cannon-red buttons, gold. Titles in Chewy, text in Nunito. Puzzles are “énigmes”, the hint is “la boussole”, mistakes are “coups de canon”.

### Islands = school years

1 Mousse (CP), 2 Explorateur (CE1), 3 Capitaine (CE2), 4 Corsaire (CM1), 5 Légende (CM2), 6 Amiral (6e), 7 Roi des mers (5e et +). Island 7 is a catch-all for everything from 5e to lycée. The stated direction is to focus new work on the younger islands.

### Choosing a puzzle yourself: “Ma carte”

The map (header icon, and a “Ma carte” button on Home) has **large ‹ / › arrows to change island** (with “île 3 / 7”), a tappable archipelago strip, a sideways swipe on touch, and then **one numbered dot per puzzle of the current island, grouped by theme**. Dots are green when found, gold when seen but not solved, dashed when not seen yet. Hovering or focusing a dot shows its title and theme; clicking it closes the map and plays that puzzle directly, so the engine's choice is skipped (but results still count normally). On a touch screen the first tap reveals the name, a second opens it. Escape closes, ← and → walk the dots. `Engine.mark(state, id)` returns `new` / `missed` / `solved` for a dot.

## 2. How a player moves between islands

The rules live in `engine.js`, a pure module with no page code. The player is always on one island and only gets puzzles from that island.

Every answer goes one of three ways. Only clean wins fill the path to the next island.

### The exact rules

- **Two tries per puzzle.** A wrong first try shows “Presque ! Réessaie.”. A wrong second try ends the puzzle and shows the answer and the explanation.
- **Clean win** means right on the first try, without opening the hint, and faster than 2× the island's typical time (table below). It adds 1 to `streak`.
- **Helped or slow win** (second try, hint opened, or too slow): the puzzle counts as solved and earns stars, but `streak` does not change. It is not reset either. The feedback says: “Le chemin avance quand tu trouves du premier coup, sans la boussole.”
- **Miss:** `streak` goes back to 0 and `missStreak` goes up by 1. Any win sets `missStreak` back to 0.
- **Up:** when `streak` reaches `NEED = 3`, the player moves to the next island that has puzzles, and both counters reset. A gold “Cap sur l'île N !” banner appears. On the last island, `streak` stays at 3 and the chest on the path turns gold.
- **Auto hint:** with `missStreak ≥ 2`, the next puzzle opens with the hint already shown. It counts as a hint used, so that puzzle cannot be a clean win and earns at most 2 stars.
- **Down:** when `missStreak` reaches `DROP_AFTER = 3`, the player moves down to the previous island that has puzzles, and both counters reset (“Retour à l'île N pour s'entraîner.”). Island 1 is the floor.
- **Empty islands are skipped** both ways. On load, if the saved island has no puzzles, `settle()` moves the player to the nearest island below (or above) that has some. Today every island has puzzles.
- **Old saves:** a save from when there were 10 islands is clamped to island 7 without losing stars or history.

### Which puzzle comes next

From the current island only: first puzzles never seen, then puzzles seen but never solved, then solved ones, the oldest seen first. The same puzzle never comes twice in a row (unless the island has only one). There is no randomness, and solved puzzles do come back once an island is exhausted.

### Per-island numbers

| Island | Name | Year | Puzzles | From FFJM | Typical time | Clean if under | Max stars |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Mousse | CP | 87 | 0 | 60 s | 120 s | 3 |
| 2 | Explorateur | CE1 | 45 | 1 | 75 s | 150 s | 6 |
| 3 | Capitaine | CE2 | 41 | 2 | 90 s | 180 s | 9 |
| 4 | Corsaire | CM1 | 43 | 2 | 120 s | 240 s | 12 |
| 5 | Légende | CM2 | 41 | 1 | 150 s | 300 s | 15 |
| 6 | Amiral | 6e | 45 | 1 | 180 s | 360 s | 18 |
| 7 | Roi des mers | 5e et + | 61 | 6 | 240 s | 480 s | 21 |

## 3. Stars

Each puzzle earns 0 to 3 stars, multiplied by the puzzle's island number, so harder puzzles are worth more. Emma asked for both rules.

- 3 stars: first try, no hint. Lose 1 for using the hint and 1 for needing the second try (so at least 1 if solved). 0 if not solved.
- Total earned = stars × island number. A perfect answer on island 7 gives 21.
- Stars add up for good, even when the same puzzle is solved again. The best result per puzzle is also stored (`bestStars`) but not used yet.
- The plan is to spend stars on mini-games at the end of islands. Nothing for this is built yet.

## 4. Screens and features

### Header, always visible

Title, a star counter “★ N”, the island label “Île 3 · Capitaine · CE2”, and a map icon button that opens the full-screen map.

### Path meter, always visible

A small treasure map: a dashed path with 3 step circles (green check per clean win) and a chest. It is labelled “Encore N étapes jusqu'au trésor de l'île L”. Below it, 3 “coups de canon” dots turn red with each miss in a row, labelled “3 = retour à l'île d'avant”.

### Home

“Ton île”, the big island number, its name and school year, the star total, a one-line goal, and two buttons: “À l'aventure !” and “Mon carnet de bord”.

### Puzzle

A tag (“Énigme · theme”, plus the source for FFJM puzzles), title, statement and optional SVG figure. Number answers open **with the on-screen keypad already showing** (1–9, delete, 0, OK) — no button to find first, and the number being typed is the biggest thing on the card. The keypad button closes it for a device keyboard, and that choice is remembered. On the CP and CE1 islands the statement is arithmetic in digits ("7 + 5 − 3 = ?"), never spelled out. Multiple-choice answers are buttons. The tools are two icons, not text: **a compass** opens the hint (“Boussole : …”) and **a house** goes home (back arrows do the same on the notebook and in the games room). An icon-only button keeps its word in `aria-label` and `title`, and is 58–60 px square.

### Feedback

A row of 3 stars with “× L (île L) = +N étoiles”, a message (“Trésor trouvé !”, “Bien joué, tu as trouvé !” or “Pas cette fois.”), the explanation, any island-change banner, then “Énigme suivante” as a full-width bar that is scrolled into view (the panel is taller than a tablet, and the button used to sit below the fold). The next card starts at its own top.

### Win celebration

Picked by Emma: about 5 seconds of confetti rain (up to 160 pieces in 7 colours). Confetti only — the little pirate that used to rise and wave was removed on request; the result panel already says “Trésor trouvé !”. It never blocks clicks, and it is skipped when the device asks for reduced motion.

### Carnet de bord

Stars earned, one bar per island (solved / total), and “Recommencer à zéro” with an in-page confirmation.

### Full-screen map (“île dans la brume”)

Picked by Emma from 4 map proposals. Islands zigzag from 1 at the bottom to 7 at the top. Visited islands have a green flag, the current one has a gold rim, the ship and a “Tu es ici” bubble, and the next island is half hidden by mist. All later islands are clouds with a “?”. The map opens scrolled to the current island and closes with “Fermer” or Escape.

### The fourth game: l’île aux cibles

`game-cible.js`, price 2 stars, one round = 14 jets and 3 lives. A water pistol pivots at the foot of the island and points at the touch; targets float up carrying a small sum (“7 + 5”, “3 × 4”), and a shot that lands on one holds it still until the child types its answer on the pad. The arithmetic is the point; the pistol is how the child points at it.

- Rules as pure functions (`startRound`, `spawnTarget`, `aimAt`, `muzzle`, `hitAt`, `shoot`, `answer`, `advance`), so the tests play whole rounds in Node.
- A shot is a **ray** from the muzzle: the nearest target it crosses is the one hit, so a shot never passes through one target to reach another.
- A target enters a hand's width above the pistol, never at mid-height and never beside it: both of those were bugs where the child could only watch it go. Sixty random spawns are asserted shootable on frame one.
- The target in hand **stops climbing** for up to nine seconds, so a slow reader can still answer; two wrong answers and it drifts off, taking no life. A round ends when the jets are gone or six targets have floated away.
- Simulated balance: a competent child scores 12 targets a round, a child tapping at random 6.
- It reuses the puzzle pad, shows what is typed beside the sum (“15 − 4 = 1?”), and gives the same plain French line when the browser has no canvas.

### The fifth game: la méduse

`game-meduse.js`, price 2 stars, one round = 20 jellyfish and 3 lives. A little boat slides along the shore; jellyfish come down the water toward it; the child slides the boat under one and holds the fire button. It is the first game in the room with **no arithmetic at all** — no sum, no pad, nothing to type. It also needed a cache bump (`?v=24`): the page loads `game-meduse.js` after `game-cible.js`.

- Rules as pure functions (`startRound`, `move`, `aimAt`, `clampBoat`, `shoot`, `spawnJelly`, `hitJelly`, `advance`), so the tests play whole rounds in Node: one child who aims soaks 20 of 20 without losing a heart, one who never fires soaks 0 and loses in seconds.
- **The jellyfish come down, not up.** Rising from under the boat, they surfaced within a second of the hull and a bot aiming perfectly lost the round in five seconds; coming down, each one crosses the board in four to seven seconds, and that crossing is the aiming time.
- Aim matters: a jellyfish is 22 px wide against a 46 px boat, so a jet beside one misses. The jet is a segment, so a 620 px/s shot cannot step over one between two frames. Fire is a rhythm (0.42 s while held), so a held thumb is a metronome, not a hose.
- One heart per arrival, and the arrival is drawn: a red splash where it landed, and the red flash is also a moment of grace, so two landing together cost one heart. Twenty arrivals a round, three on the water at first, five at the end.
- The same toy pistol as l'île aux cibles, jellyfish with faces, three held buttons (◀, fire, ▶) whose words stay in `aria-label`; arrow keys or A/D, a tap on the water to place the boat, Space or Up to fire.

## 5. Code and data

**Cache-busting rule:** the app has no build step, so `index.html` must reference `style.css`, `engine.js` and `app.js` with a version suffix (`?v=N`) and bump all three whenever any of them changes. The preview server answers revalidation with 304 and sends no cache headers of its own, so a browser can otherwise keep an old `app.js` while showing the new HTML — which makes new features look broken. The shell also carries `Cache-Control: no-store` meta tags.


| File | Role |
| --- | --- |
| `index.html` | Shell: header (stars, island label, map button), meter, `<main id="app">`; loads `engine.js` then `app.js`. |
| `engine.js` | Pure logic with no DOM; runs in the browser (`window.Engine`) or Node. Constants `MAX_LEVEL = 7`, `NEED = 3`, `DROP_AFTER = 3`, `TYPICAL_MS`. Functions `fresh, load, save, reset, step, settle, pick, check, starsFor, autoHint, record, stats`. |
| `app.js` | All screens, the keypad (on by default), the SVG map and meter, confetti, storage with an in-memory fallback. Fetches `problems.json` at start. |
| `style.css` | The treasure theme, a single light palette. |
| `problems.json` | 363 puzzles, one JSON record per line. |

### Puzzle record

```
{ "id": "n1-billes", "level": 1, "theme": "nombres" | "logique" | "géométrie" | "dénombrement",
  "titre": "...", "enonce": "...", "figure": "<svg…>" | null,
  "type": "entier" | "choix", "choix": ["…"]  (choix only), "reponse": 9 | "Max",
  "indice": "...", "explication": "...", "source": "FFJM · demi-finale 2025"  (optional) }
```

`check()` parses `entier` answers as whole numbers (spaces ignored) and compares `choix` answers exactly. There are no decimal, fraction, multi-value or grid answers yet.

### Saved state

```
localStorage["ffjm-proto-v1"] = { v: 1, level, streak, missStreak, turn, stars, keypad,
  history: { [id]: { tries, correct, hintUsed, solved, lastSeen, ms, bestStars } } }
```

## 6. The puzzles

Original puzzles From the FFJM 2025 semi-final

**1 · CP** *7*

**2 · CE1** *9*

**3 · CE2** *9*

**4 · CM1** *10*

**5 · CM2** *11*

**6 · 6e** *10*

**7 · 5e et +** *27*

- **Originals** were written for this app, in the FFJM spirit, and every answer was checked by a small Python script (brute force for the logic and counting ones).
- **13 puzzles come from the FFJM 2025 semi-final**, from PDFs the user supplied, with answers checked against the official solutions and by brute force. Some were reworded to fit a single answer: a count instead of a list, “the smallest of two solutions”, or the first of two numbers. “Pairs et impairs” became a multiple-choice question, and two figures were redrawn.
- **Left out from that paper:** Équi-cercles, Sudoku-gommettes and Carré de carrés (they need grid input), Carré et trapèzes (decimal answer 9,62), and Les boîtes à nombres (not yet verified).
- **Copyright:** the FFJM texts are fine for home use, but would need FFJM's permission, or removal, before any public release.
- Puzzles were reassigned to school years by judgement.
- **160 puzzles were added in three batches**: 40 CP visual puzzles, then 20 more on each of islands 1 to 6 (ids `cp-`, `ce1-`, `ce2-`, `cm1-`, `cm2-`, `s6-`). Island 1 now has 69 (67 + 2 mental-math cards). Island 7 was deliberately left alone. Each one is a drawing first and a sentence second: number tiles and sequences, a number line, tens-and-units rods, dice, a pan balance, a ten-frame, crossed-out counters, euro notes and coins, a clock face, a polygon with marked vertices, a tiled garden, an album of stamps. Statements and hints are one line each (60 characters at most); every puzzle keeps a short worked explanation.
- **120 mental-calculation cards** (“calcul mental”, theme `mental_math`) built on the skill list of the *Ceintures de calcul mental 5e* booklet by Sébastien COGEZ (CC BY-NC-SA 3.0 FR): tables, ×10/100/1000 and ÷10/100/1000, 10-50 %, conversions (L, m, g, m²), +9/19/29 and +11/21/31, doubling/halving, integer division with quotient and remainder, divisors, ×5/25/50, ×9/19/29, ×11/12/21/22, clever multiplications, complements to the next ten, framing a fraction, equal fractions, comparing decimals and orders of magnitude. The belts are spread over the islands: the 5e material dominates island 7 (34 cards), the easy belts sit lower. The cards are not page scans: each one is one line of calculation plus a small hand-drawn figure (place-value tiles, number tiles, a bar of fractions, packs of dots, a fraction panel), so the booklet's licence credit is a credit for the skills, not copied artwork.
- **30 more calcul-mental cards for CP and CE1** (15 on island 1, 15 on island 2), made for those two levels: dice and dominoes to add, bundles of ten, a clock face, a pan balance, a shopping note, a garden to walk around, a grid of tiles, a staircase of numbers, a "halve the marbles" picture. Every one is a drawing first: the statement is 45 characters at most, often four or five words, and the answer is a whole number on the keypad (the two clock cards use three choices). To keep the young islands from being flooded, a few easy cards from the higher belts moved up a level, so island 1 now holds 20 mental-maths cards and island 2 holds 16.
- Every figure is hand-written SVG in the `figure` field, sized to fit a phone card (declared width ≤ 400 px, so it scales down instead of being cropped).

## 7. Full puzzle list

Generated from `problems.json`. “(figure)” marks puzzles that come with a drawing.

| Island | Id and title | Theme | Statement | Answer | Type | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 1 · CP | `n1-billes` Les billes | nombres | 7 + 5 − 3 = ? (figure) | 9 | number | original |
| 1 · CP | `n1-taille` Qui est le plus petit ? | logique | Qui est le plus petit ? (figure) | Max | choice: Tom / Zoé / Max | original |
| 1 · CP | `n1-carres` Les carrés cachés | géométrie | Combien de carrés en tout ? (figure) | 5 | number | original |
| 1 · CP | `n1-suite5` La suite | nombres | Quel nombre dans la case ? (figure) | 25 | number | original |
| 1 · CP | `n1-pair` Le nombre pair | nombres | Quel nombre est pair ? (figure) | 18 | choice: 7 / 13 / 18 / 21 | original |
| 1 · CP | `n1-formes` Ronds et carrés | géométrie | Combien de formes en tout ? (figure) | 7 | number | original |
| 1 · CP | `n1-mystere` Le nombre caché | logique | Quel nombre dans la case ? (figure) | 6 | number | original |
| 1 · CP | `cp-suite2` De deux en deux | nombres | Quel nombre dans la case ? (figure) | 19 | number | original |
| 1 · CP | `cp-ligne` La ligne | nombres | Quel nombre se cache sur la ligne ? (figure) | 33 | number | original |
| 1 · CP | `cp-entre` Entre les deux | nombres | Quel nombre se cache entre les 2 cases ? (figure) | 29 | number | original |
| 1 · CP | `cp-dizunit` Les crayons | nombres | Combien de crayons en tout ? (figure) | 47 | number | original |
| 1 · CP | `cp-2chiffres` Le plus grand | nombres | Écris le plus grand nombre possible. (figure) | 83 | number | original |
| 1 · CP | `cp-double` Le double | nombres | Le double de 9 = ? (figure) | 18 | number | original |
| 1 · CP | `cp-moitie` La moitié | nombres | 16 ÷ 2 = ? (2 tas égaux) (figure) | 8 | number | original |
| 1 · CP | `cp-plus10` Plus dix | nombres | 46 + 10 = ? (figure) | 56 | number | original |
| 1 · CP | `cp-deuxdes` Les deux dés | nombres | Combien de points en tout ? (figure) | 9 | number | original |
| 1 · CP | `cp-grand` Le plus grand nombre | logique | Quel est le plus grand ? (figure) | 81 | choice: 79 / 81 / 78 | original |
| 1 · CP | `cp-balance` La balance | logique | La balance est en équilibre : ? (figure) | 2 | number | original |
| 1 · CP | `cp-tenframe` Les cases vides | dénombrement | Combien de cases vides ? (figure) | 3 | number | original |
| 1 · CP | `cp-moins` Les billes perdues | nombres | 15 − 4 = ? (4 billes barrées) (figure) | 11 | number | original |
| 1 · CP | `cp-billets` La tirelire | nombres | Combien d’euros en tout ? (figure) | 32 | number | original |
| 1 · CP | `cp-partage` Le partage | dénombrement | 12 ÷ 3 = ? (pièces par sac) (figure) | 4 | number | original |
| 1 · CP | `cp-etoiles` Les étoiles | dénombrement | Combien d’étoiles ? (figure) | 12 | number | original |
| 1 · CP | `cp-cotes` Les côtés | géométrie | Combien de côtés a cette figure ? (figure) | 6 | number | original |
| 1 · CP | `cp-perimetre` Le tour du jardin | géométrie | Le tour du jardin : combien de petits côtés ? (figure) | 16 | number | original |
| 1 · CP | `cp-heure` Quelle heure ? | nombres | Quelle heure est-il ? (figure) | 4 h | choice: 3 h / 4 h / 5 h | original |
| 1 · CP | `cp-paquets` L’album | dénombrement | 30 ÷ 10 = ? (pages) (figure) | 3 | number | original |
| 1 · CP | `cp-desc` À l’envers | nombres | Quel nombre dans la case ? (figure) | 16 | number | original |
| 1 · CP | `cp-trois` De trois en trois | nombres | Quel nombre dans la case ? (figure) | 15 | number | original |
| 1 · CP | `cp-somme` Les deux groupes | nombres | 6 + 7 = ? (figure) | 13 | number | original |
| 1 · CP | `cp-moins10` Moins dix | nombres | 45 − 10 = ? (figure) | 35 | number | original |
| 1 · CP | `cp-tours` Les deux tours | nombres | Quelle tour a le plus de cubes ? (figure) | La tour B | choice: La tour A / La tour B | original |
| 1 · CP | `cp-double7` Le double de sept | nombres | Le double de 7 = ? (figure) | 14 | number | original |
| 1 · CP | `cp-sixdizaines` Les paquets | nombres | 60 ÷ 10 = ? (paquets de 10) (figure) | 6 | number | original |
| 1 · CP | `cp-unite34` Dizaines et unités | nombres | Quel est le chiffre des unités de 34 ? (figure) | 4 | number | original |
| 1 · CP | `cp-chaussettes` Les paires | dénombrement | 4 paires = ? chaussettes (figure) | 8 | number | original |
| 1 · CP | `cp-compte14` Les deux grilles | dénombrement | 10 + 4 = ? (figure) | 14 | number | original |
| 1 · CP | `cp-rang` La troisième carte | logique | Quelle carte est la 3e ? (figure) | 7 | number | original |
| 1 · CP | `cp-jour` Le jour d’après | logique | Quel jour vient juste après mardi ? (figure) | mercredi | choice: lundi / mercredi / jeudi | original |
| 1 · CP | `cp-horloge8` Huit heures | nombres | Quelle heure est-il ? (figure) | 8 h | choice: 7 h / 8 h / 9 h | original |
| 1 · CP | `cp-euros` Trois pièces | nombres | Combien d’euros en tout ? (figure) | 5 | number | original |
| 1 · CP | `cp-regle` Le crayon | géométrie | Combien mesure le crayon ? (en cm) (figure) | 5 | number | original |
| 1 · CP | `cp-sudoku` Chacun son tour | logique | 1 case vide dans la grille : quel nombre ? (figure) | 4 | number | original |
| 1 · CP | `cp-motif` La suite de formes | logique | Quelle forme continue le dessin ? (figure) | rond | choice: triangle / carré / rond | original |
| 1 · CP | `cp-triangles` Triangles en vrac | géométrie | Combien de triangles ? (figure) | 5 | number | original |
| 1 · CP | `cp-quatre-cotes` Quatre côtés | géométrie | Quelle figure a 4 côtés ? (figure) | B | choice: A / B / C | original |
| 1 · CP | `cp-impair` L’intrus | nombres | Quel nombre est impair ? (figure) | 15 | choice: 12 / 14 / 15 / 16 | original |
| 1 · CP | `cp-compte7` Six et sept | dénombrement | 3 rangées de 4 = ? (figure) | 12 | number | original |
| 1 · CP | `cp-pair12` Un seul est pair | nombres | Quel nombre est pair ? (figure) | 12 | choice: 7 / 9 / 12 / 15 | original |
| 1 · CP | `cp-plus5` Cinq de plus | nombres | 23 + 5 = ? (figure) | 28 | number | original |
| 1 · CP | `cp-ordre` Du plus petit au plus grand | logique | Quel nombre vient en premier ? (figure) | 8 | choice: 8 / 14 / 17 | original |
| 1 · CP | `cp-dizaines2` Combien de dizaines | nombres | 60 ÷ 10 = ? (paquets de 10) (figure) | 6 | number | original |
| 1 · CP | `cp-argent2` Le porte-monnaie | nombres | Combien d’euros en tout ? (figure) | 14 | number | original |
| 1 · CP | `cp-heure6` Six heures | logique | Quelle heure est-il ? (figure) | 6 h | choice: 5 h / 6 h / 7 h | original |
| 1 · CP | `cp-formes4` Les rectangles | géométrie | Combien de rectangles ? (figure) | 2 | number | original |
| 1 · CP | `cp-temps2` Un jour entier | logique | 1 journée = ? heures (figure) | 24 | number | original |
| 1 · CP | `cp-suite10` De dix en dix | nombres | Quel nombre dans la case ? (figure) | 50 | number | original |
| 1 · CP | `cp-moitie8` La moitié de huit | nombres | La moitié de 8 = ? (figure) | 4 | number | original |
| 1 · CP | `cp-compte9` Les fenêtres | dénombrement | Combien de fenêtres ? (figure) | 9 | number | original |
| 1 · CP | `cp-cote3` La figure à trois côtés | géométrie | Combien de côtés a cette figure ? (figure) | 3 | number | original |
| 1 · CP | `cp-plus20` Deux dizaines de plus | nombres | 35 + 20 = ? (figure) | 55 | number | original |
| 1 · CP | `cp-heure9` Neuf heures | nombres | Quelle heure est-il ? (figure) | 9 h | choice: 8 h / 9 h / 10 h | original |
| 1 · CP | `cp-plus-moins` Plus trois, moins un | nombres | 12 + 3 − 1 = ? (figure) | 14 | number | original |
| 1 · CP | `cp-trois-cotes` Les angles | géométrie | Combien de coins a ce triangle ? (figure) | 3 | number | original |
| 1 · CP | `cp-compte11` Presque douze | dénombrement | Combien de points ? (figure) | 10 | number | original |
| 1 · CP | `cp-pair-impair2` Le pair et l’impair | nombres | Combien de nombres pairs ? (figure) | 2 | number | original |
| 1 · CP | `cp-plus1` Juste après | nombres | Quel nombre vient juste après 39 ? (figure) | 40 | number | original |
| 1 · CP | `mm-blanc-tables` La table de sept | mental_math | 7 × 8 = ? (figure) | 56 | number | Ceintures CM |
| 1 · CP | `mm-blanc-tables2` Le facteur caché | mental_math | 6 × ? = 42 (figure) | 7 | number | Ceintures CM |
| 1 · CP | `mm-blanc-10pct2` Le dixième de 80 | mental_math | 10 % de 80 = ? (figure) | 8 | number | Ceintures CM |
| 1 · CP | `mm-jaune-div10` Partager en dix | mental_math | 230 ÷ 10 = ? (figure) | 23 | number | Ceintures CM |
| 1 · CP | `mm-jaune-50` La moitié de soixante-six | mental_math | 50 % de 66 = ? (figure) | 33 | number | Ceintures CM |
| 1 · CP | `mm-cp-dice` Les deux dés de Léo | mental_math | Combien de points en tout ? (figure) | 7 | number | Ceintures CM |
| 1 · CP | `mm-cp-add` Cinq et trois | mental_math | Combien de points en tout ? (figure) | 8 | number | Ceintures CM |
| 1 · CP | `mm-cp-tens` Les paquets de dix | mental_math | 3 × 10 + 4 = ? (figure) | 34 | number | Ceintures CM |
| 1 · CP | `mm-cp-double` Le double des dés | mental_math | Combien de points ? (figure) | 8 | number | Ceintures CM |
| 1 · CP | `mm-cp-plus10` Dix de plus | mental_math | Quel nombre dans la case ? (figure) | 34 | number | Ceintures CM |
| 1 · CP | `mm-cp-domino` Le domino | mental_math | Combien de points sur ce domino ? (figure) | 8 | number | Ceintures CM |
| 1 · CP | `mm-cp-decade` Le nombre rond | mental_math | Combien de bâtons en tout ? (figure) | 70 | number | Ceintures CM |
| 1 · CP | `mm-cp-moins` Trois de moins | mental_math | Quel nombre dans la case ? (figure) | 5 | number | Ceintures CM |
| 1 · CP | `mm-cp-billets` Les billets | mental_math | Combien d’euros en tout ? (figure) | 30 | number | Ceintures CM |
| 1 · CP | `mm-cp-moities` La moitié des billes | mental_math | 12 ÷ 2 = ? (2 parts égales) (figure) | 6 | number | Ceintures CM |
| 1 · CP | `mm-cp-ordre` Le plus petit nombre | mental_math | Quel est le plus petit nombre ? (figure) | 23 | number | Ceintures CM |
| 1 · CP | `mm-cp-dizaines` Combien de dizaines ? | mental_math | Combien de paquets de 10 dans 45 ? (figure) | 4 | number | Ceintures CM |
| 1 · CP | `mm-cp-suite10` L’escalier de dix | mental_math | Quel nombre dans la case ? (figure) | 50 | number | Ceintures CM |
| 1 · CP | `mm-cp-cotes` Les côtés de l’hexagone | mental_math | Combien de côtés a cet hexagone ? (figure) | 6 | number | Ceintures CM |
| 1 · CP | `mm-cp-compte` Compte les points | mental_math | Combien de points ? (figure) | 12 | number | Ceintures CM |
| 2 · CE1 | `n1-pattes` Dans la cour | nombres | Combien de pattes en tout ? (figure) | 14 | number | original |
| 2 · CE1 | `n2-triangles` Les triangles | géométrie | Combien de triangles vois-tu sur ce dessin ? (figure) | 3 | number | original |
| 2 · CE1 | `n2-chaussettes` Les chaussettes | logique | Combien pour 2 chaussettes pareilles ? (figure) | 3 | number | original |
| 2 · CE1 | `n1-bonbons` Les sachets | nombres | 1 sachet ouvert, 3 fermés : combien ? (figure) | 12 | number | original |
| 2 · CE1 | `n1-escargot` L'escargot | nombres | Combien de jours pour monter 10 cm ? (figure) | 5 | number | original |
| 2 · CE1 | `n2-pieces` Les pièces | dénombrement | Combien de façons de faire 5 € ? (figure) | 3 | number | original |
| 2 · CE1 | `n2-cubes` L'escalier de cubes | géométrie | Combien de cubes pour cet escalier ? (figure) | 6 | number | original |
| 2 · CE1 | `n3-animaux` Qui a le chien ? | logique | Qui a le chien ? (figure) | Chloé | choice: Anna / Ben / Chloé | original |
| 2 · CE1 | `f25-evolution` Évolution | géométrie | Combien de cubes pour l'étape 4 ? (figure) | 21 | number | FFJM 2025 |
| 2 · CE1 | `ce1-suites3` De quatre en quatre | nombres | Quel nombre vient ensuite ? (figure) | 20 | number | original |
| 2 · CE1 | `ce1-moitie2` La moitié de 46 | nombres | La moitié de 46 = ? (figure) | 23 | number | original |
| 2 · CE1 | `ce1-double2` Le double de 35 | nombres | Le double de 35 = ? (figure) | 70 | number | original |
| 2 · CE1 | `ce1-soustraction2` Le grand écart | nombres | 52 − 27 = ? (figure) | 25 | number | original |
| 2 · CE1 | `ce1-perimetre2` Le tour du carré | géométrie | Quel est le périmètre ? (en cm) (figure) | 24 | number | original |
| 2 · CE1 | `ce1-aire` Les carreaux | géométrie | Combien de carreaux ? (figure) | 18 | number | original |
| 2 · CE1 | `ce1-temps3` Les minutes | logique | 1 heure = ? minutes (figure) | 60 | number | original |
| 2 · CE1 | `ce1-fraction2` La moitié du gâteau | nombres | Quelle part est coloriée ? (figure) | la moitié | choice: un quart / un tiers / la moitié | original |
| 2 · CE1 | `ce1-lettres2` Dans le mot | dénombrement | Combien de lettres dans ce mot ? (figure) | 5 | number | original |
| 2 · CE1 | `ce1-heure2` Trois heures et demie | logique | Quelle heure est-il ? (figure) | 3 h 30 | choice: 3 h / 3 h 30 / 4 h 30 | original |
| 2 · CE1 | `ce1-ordre2` Le milieu | logique | Quel nombre est entre les 2 cases ? (figure) | 50 | number | original |
| 2 · CE1 | `ce1-dizaines3` Nombre de dizaines | nombres | 73 = ? dizaines + 3 unités (figure) | 7 | number | original |
| 2 · CE1 | `ce1-argent2` Payer 27 € | nombres | Combien d’euros en tout ? (figure) | 27 | number | original |
| 2 · CE1 | `ce1-paires2` Les chaussures | dénombrement | 9 paires = ? chaussures (figure) | 18 | number | original |
| 2 · CE1 | `ce1-cube2` Les faces du cube | géométrie | Combien de faces a un cube ? (figure) | 6 | number | original |
| 2 · CE1 | `ce1-aretes` Les arêtes | géométrie | Combien d’arêtes a ce cube ? (figure) | 12 | number | original |
| 2 · CE1 | `ce1-somme2` Trois nombres | nombres | Combien de points en tout ? (figure) | 28 | number | original |
| 2 · CE1 | `ce1-suite2` La suite qui double | nombres | Quel nombre ensuite ? (figure) | 16 | number | original |
| 2 · CE1 | `ce1-tiers` Un tiers | nombres | Quelle part est coloriée ? (figure) | un tiers | choice: la moitié / un tiers / un quart | original |
| 2 · CE1 | `ce1-cent` Les centimes | nombres | 1 € = ? centimes (figure) | 100 | number | original |
| 2 · CE1 | `mm-blanc-x100` Le glissement | mental_math | 18,43 × 100 = ? (figure) | 1843 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-moins10` Dix de moins | mental_math | Quel nombre dans la case ? (figure) | 53 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-double` Le double de 24 | mental_math | Le double de 24 = ? (figure) | 48 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-moitie` La moitié de 36 | mental_math | La moitié de 36 = ? (figure) | 18 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-table5` La table de cinq | mental_math | Combien de points ? (figure) | 30 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-heure10` Dix heures | mental_math | Quelle heure est-il ? (figure) | 10 h | choice: 10 h / 9 h / 11 h | Ceintures CM |
| 2 · CE1 | `mm-ce1-heure30` Cinq heures et demie | mental_math | Quelle heure est-il ? (figure) | 5 h 30 | choice: 5 h 30 / 5 h / 6 h 30 | Ceintures CM |
| 2 · CE1 | `mm-ce1-avant` Juste avant | mental_math | Quel nombre vient juste avant 60 ? (figure) | 59 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-plus9` Neuf de plus | mental_math | Quel nombre dans la case ? (figure) | 54 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-vecu` Pour aller à trente | mental_math | Combien faut-il ajouter ? (figure) | 3 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-balance` La balance en équilibre | mental_math | Quel nombre sous le point d’interrogation ? (figure) | 8 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-ce2part` La moitié d’un euro | mental_math | Combien de centimes ? (figure) | 50 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-perimetre` Le tour du potager | mental_math | Quel est le tour de ce jardin ? (en m) (figure) | 20 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-suite5` De cinq en cinq | mental_math | Quel nombre dans la case ? (figure) | 35 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-x10` Dix fois plus | mental_math | Combien de billes en tout ? (figure) | 70 | number | Ceintures CM |
| 2 · CE1 | `mm-ce1-compte` Combien de carreaux ? | mental_math | Combien de carreaux ? (figure) | 18 | number | Ceintures CM |
| 3 · CE2 | `n2-mains` Bonjour ! | dénombrement | 4 amis se retrouvent. Chacun serre la main de chacun des autres, une seule fois. Combien de poignées de main en tout ? | 6 | number | original |
| 3 · CE2 | `n2-triang` Les écarts grandissent | nombres | Quel nombre vient ensuite ?  1, 3, 6, 10, 15, … | 21 | number | original |
| 3 · CE2 | `n2-age` L'âge de Jules | nombres | Papa a 36 ans. C'est 4 fois l'âge de Jules. Quel âge a Jules ? | 9 | number | original |
| 3 · CE2 | `n2-file` La file d'attente | logique | Dans une file, Max est le 4e en partant de l'avant et le 6e en partant de l'arrière. Combien d'enfants y a-t-il dans la file ? | 9 | number | original |
| 3 · CE2 | `n2-double` Moitié et double | nombres | La moitié d'un nombre, c'est 14. Quel est le double de ce nombre ? | 56 | number | original |
| 3 · CE2 | `n2-livre` Le livre de Zoé | nombres | Zoé lit 6 pages par jour. Son livre a 40 pages. Combien de jours lui faut-il pour le finir ? | 7 | number | original |
| 3 · CE2 | `n3-123` Un, deux, trois | dénombrement | Avec les chiffres 1, 2 et 3, chacun utilisé une seule fois, combien de nombres à trois chiffres peut-on écrire ? | 6 | number | original |
| 3 · CE2 | `f25-decor` Le décor | nombres | Pour faire un décor, la maîtresse utilise 5 gommettes grises, 2 noires et 3 blanches. Dans la boîte, il y a 10 gommettes noires, 15 blanches et 20 grises. Combien de décors peut-on faire au maximum ? | 4 | number | FFJM 2025 |
| 3 · CE2 | `f25-pairs` Pairs et impairs | logique | Dans un cadre, on lit : « 15 mars 2025. Dans ce cadre, on compte … chiffres pairs et … chiffres impairs. » Quels nombres faut-il écrire à la place des … pour que la phrase soit vraie ? (Les chiffres pairs sont 0, 2, 4, 6 et 8.) | 3 et 5 | choice: 3 et 5 / 5 et 3 / 4 et 4 / 3 et 3 | FFJM 2025 |
| 3 · CE2 | `ce2-mult2` Les tables | nombres | 7 × 8 = ? (figure) | 56 | number | original |
| 3 · CE2 | `ce2-div2` Le partage équitable | nombres | 48 bonbons en 6 sachets : combien par sachet ? (figure) | 8 | number | original |
| 3 · CE2 | `ce2-perimetre3` Le rectangle | géométrie | Quel est le périmètre ? (en cm) (figure) | 26 | number | original |
| 3 · CE2 | `ce2-aire2` L’aire du rectangle | géométrie | Quelle est l’aire ? (en cm²) (figure) | 21 | number | original |
| 3 · CE2 | `ce2-moyenne2` La moyenne | nombres | Quelle est la moyenne ? (figure) | 12 | number | original |
| 3 · CE2 | `ce2-duree2` La durée | logique | De 9 h 40 à 10 h 15 : combien de minutes ? (figure) | 35 | number | original |
| 3 · CE2 | `ce2-fraction3` Trois quarts | nombres | Quelle part est coloriée ? (figure) | trois quarts | choice: un quart / la moitié / trois quarts | original |
| 3 · CE2 | `ce2-comparer` Comparer les fractions | nombres | Quelle fraction est la plus grande ? (figure) | 1/2 | choice: 1/3 / 1/2 / 1/4 | original |
| 3 · CE2 | `ce2-symetrie` L’axe de symétrie | géométrie | Combien d’axes de symétrie a ce carré ? (figure) | 4 | number | original |
| 3 · CE2 | `ce2-angle2` L’angle droit | géométrie | Combien mesure cet angle ? (figure) | 90 | number | original |
| 3 · CE2 | `ce2-chiffres3` Le chiffre des centaines | dénombrement | Quel est le chiffre des centaines de 4 725 ? (figure) | 7 | number | original |
| 3 · CE2 | `ce2-table2` Les poignées de main | dénombrement | 5 amis : combien de poignées de main ? (figure) | 10 | number | original |
| 3 · CE2 | `ce2-nombres-dec` Le dixième | nombres | Combien de dixièmes dans 1 ? (figure) | 10 | number | original |
| 3 · CE2 | `ce2-suite3` Les bonds qui grandissent | nombres | Quel nombre ensuite ? (figure) | 16 | number | original |
| 3 · CE2 | `ce2-carre-parfait` Les carrés | nombres | Quel nombre est un carré ? (figure) | 16 | choice: 15 / 16 / 18 / 20 | original |
| 3 · CE2 | `ce2-heure3` L’horloge de l’après-midi | logique | Quelle heure est-il ? (figure) | 2 h 15 | choice: 2 h 15 / 2 h 30 / 3 h 15 | original |
| 3 · CE2 | `ce2-arrondi` Arrondir | nombres | Arrondis 47 à la dizaine. (figure) | 50 | choice: 40 / 45 / 50 | original |
| 3 · CE2 | `ce2-moitie3` La moitié de 86 | nombres | Quelle est la moitié de 86 ? (figure) | 43 | number | original |
| 3 · CE2 | `ce2-quart` Le quart | nombres | Quelle part est coloriée ? (figure) | un quart | choice: un quart / un tiers / la moitié | original |
| 3 · CE2 | `ce2-multiple10` Les multiples de 10 | nombres | Quel nombre est multiple de 10 ? (figure) | 40 | choice: 25 / 40 / 55 / 73 | original |
| 3 · CE2 | `mm-blanc-dec` Les deux décimaux | mental_math | 44,7 + 3,3 = ? (figure) | 48 | number | Ceintures CM |
| 3 · CE2 | `mm-blanc-dec2` L’addition posée | mental_math | 12,45 + 6,8 = ? (figure) | 19,25 | choice: 19,25 / 18,25 / 19,13 | Ceintures CM |
| 3 · CE2 | `mm-blanc-x1000` Trois rangs | mental_math | 0,7 × 1000 = ? (figure) | 700 | number | Ceintures CM |
| 3 · CE2 | `mm-blanc-10pct` Les dix pour cent | mental_math | 10 % de 250 = ? (figure) | 25 | number | Ceintures CM |
| 3 · CE2 | `mm-orange-11` Plus onze | mental_math | 45 + 11 = ? (figure) | 56 | number | Ceintures CM |
| 3 · CE2 | `mm-orange-21` Plus vingt et un | mental_math | 38 + 21 = ? (figure) | 59 | number | Ceintures CM |
| 3 · CE2 | `mm-orange-demi` La moitié du total | mental_math | La moitié de 66 = ? (figure) | 33 | number | Ceintures CM |
| 3 · CE2 | `mm-orange-tiers` Le tiers de dix-huit | mental_math | Le tiers de 18 = ? (figure) | 6 | number | Ceintures CM |
| 3 · CE2 | `mm-orange-quadruple` Le quadruple | mental_math | Le quadruple de 54 = ? (figure) | 216 | number | Ceintures CM |
| 3 · CE2 | `mm-orange-hl` Des hectolitres | mental_math | 1,5 hL = ? L (figure) | 150 | number | Ceintures CM |
| 3 · CE2 | `mm-orange-m` Des centimètres | mental_math | 250 cm = ? m (figure) | 2,5 | choice: 2,5 / 25 / 0,25 | Ceintures CM |
| 3 · CE2 | `mm-orange-g` Des kilogrammes | mental_math | 3,2 kg = ? g (figure) | 3200 | number | Ceintures CM |
| 4 · CM1 | `n3-somme5` Somme cinq | dénombrement | Combien de nombres de deux chiffres ont des chiffres dont la somme vaut 5 ? (Par exemple 23, car 2 + 3 = 5.) | 5 | number | original |
| 4 · CM1 | `n3-rectangle` Le jardin | géométrie | Un jardin rectangulaire a une aire de 24 m² et une largeur de 4 m. Quel est son périmètre, en mètres ? | 20 | number | original |
| 4 · CM1 | `n3-menteurs` Vrai ou faux ? | logique | Ana dit : « Bob ment. » Bob dit : « Cléo ment. » Cléo dit : « Ana et Bob mentent tous les deux. » Chacun dit toujours la vérité ou ment toujours. Qui dit la vérité ? | Bob | choice: Ana / Bob / Cléo / Personne | original |
| 4 · CM1 | `n3-pages` Le petit livre | dénombrement | Pour numéroter les pages d'un livre de la page 1 à la page 25, combien de chiffres faut-il écrire en tout ? | 41 | number | original |
| 4 · CM1 | `n3-balance` La balance à plateaux | nombres | 3 pommes pèsent autant que 2 poires. Une poire pèse 150 g. Combien pèse une pomme, en grammes ? | 100 | number | original |
| 4 · CM1 | `n3-grille` Le grand quadrillage | géométrie | Combien de carrés vois-tu dans ce quadrillage ? Compte toutes les tailles ! (figure) | 14 | number | original |
| 4 · CM1 | `n3-ages` Le triple | nombres | Lou a 8 ans et sa mère 32 ans. Dans combien d'années la mère aura-t-elle exactement 3 fois l'âge de Lou ? | 4 | number | original |
| 4 · CM1 | `n4-chiffre1` Le chiffre 1 | dénombrement | On écrit tous les nombres de 1 à 20. Combien de fois écrit-on le chiffre 1 ? | 12 | number | original |
| 4 · CM1 | `f25-lasido` LA SI DO | dénombrement | Clara joue les notes LA, SI, DO par groupes de 4 (par exemple LA-SI-DO-SI). Dans chaque groupe : il y a les 3 notes, deux notes qui se suivent sont différentes, et la première note n'est pas la même que la dernière. Combien de groupes différents peut-elle former ? | 12 | number | FFJM 2025 |
| 4 · CM1 | `f25-pions` Les 9 pions | dénombrement | Neuf pions numérotés sont posés sur cette grille. Mathilde veut retirer 3 ou 4 pions gris, mais garder le 5 (le jaune). Le total des numéros des pions qui restent (avec le 5) doit être 25. Combien y a-t-il de façons différentes de faire ? (figure) | 10 | number | FFJM 2025 |
| 4 · CM1 | `cm1-decimale` Les dixièmes | nombres | Combien vaut 3/10 ? (figure) | 0,3 | choice: 0,03 / 0,3 / 3,0 | original |
| 4 · CM1 | `cm1-pourcent` Le pourcentage | nombres | 50 % de 80 = ? (figure) | 40 | number | original |
| 4 · CM1 | `cm1-aire3` Aire du triangle | géométrie | Aire du triangle ? (en cm²) (figure) | 30 | number | original |
| 4 · CM1 | `cm1-mult3` Les possibilités | dénombrement | 2 entrées et 3 plats : combien de menus ? (figure) | 6 | number | original |
| 4 · CM1 | `cm1-pgcd` Le plus grand diviseur | nombres | PGCD de 12 et 18 ? (figure) | 6 | number | original |
| 4 · CM1 | `cm1-fraction-add` Additionner les fractions | nombres | 1/4 + 1/4 = ? (figure) | 1/2 | choice: 1/4 / 1/2 / 3/4 | original |
| 4 · CM1 | `cm1-perimetre-circle` Le cercle | géométrie | Combien de rayons dans un cercle ? (figure) | 360 | number | original |
| 4 · CM1 | `cm1-puissance` Le carré de sept | nombres | 7² = ? (figure) | 49 | number | original |
| 4 · CM1 | `cm1-duree3` Le trajet | logique | Départ 8 h 45, arrivée 11 h 15 : combien de minutes ? (figure) | 150 | number | original |
| 4 · CM1 | `cm1-moyenne3` La moyenne des notes | nombres | Moyenne de 12, 15 et 18 ? (figure) | 15 | number | original |
| 4 · CM1 | `cm1-chiffres4` Combien de nombres | dénombrement | Combien de nombres de 10 à 99 ? (figure) | 90 | number | original |
| 4 · CM1 | `cm1-geometrie2` Les sommets | géométrie | Combien de sommets a cet octogone ? (figure) | 8 | number | original |
| 4 · CM1 | `cm1-angles2` Les angles du triangle | géométrie | Somme des angles ? (en degrés) (figure) | 180 | number | original |
| 4 · CM1 | `cm1-decimales2` Comparer les décimaux | nombres | Quel nombre est le plus grand ? (figure) | 1,2 | choice: 0,7 / 1,2 / 0,9 | original |
| 4 · CM1 | `cm1-temps4` Le quart d’heure | logique | Combien de secondes dans 15 minutes ? (figure) | 900 | number | original |
| 4 · CM1 | `cm1-suite4` Les multiples de 3 | nombres | Quel nombre est un multiple de 3 ? (figure) | 21 | choice: 14 / 17 / 21 / 22 | original |
| 4 · CM1 | `cm1-ligne` Le nombre décimal | nombres | Quel nombre est marqué ? (figure) | 7 | number | original |
| 4 · CM1 | `cm1-tableau` Le tableau | dénombrement | Combien d’élèves en tout ? (figure) | 50 | number | original |
| 4 · CM1 | `cm1-multiple` Les multiples de 5 | nombres | Quel nombre est un multiple de 5 ? (figure) | 45 | choice: 32 / 45 / 48 / 52 | original |
| 4 · CM1 | `cm1-aire4` Aire du carré | géométrie | Aire d’un carré de 8 cm de côté ? (cm²) (figure) | 64 | number | original |
| 4 · CM1 | `mm-jaune-div100` Le saut inverse | mental_math | 4500 ÷ 100 = ? (figure) | 45 | number | Ceintures CM |
| 4 · CM1 | `mm-jaune-div1000` La part du millier | mental_math | 7,5 ÷ 1000 = ? (figure) | 0,0075 | choice: 0,0075 / 0,075 / 7500 | Ceintures CM |
| 4 · CM1 | `mm-jaune-50b` La moitié d’un décimal | mental_math | 50 % de 7,4 = ? (figure) | 3,7 | choice: 3,7 / 3,2 / 7,2 | Ceintures CM |
| 4 · CM1 | `mm-jaune-produit` Le gros facteur | mental_math | 8 × ? = 640 (figure) | 80 | number | Ceintures CM |
| 4 · CM1 | `mm-jaune-fracsup` Plus grand qu’un entier | mental_math | Écris 7/4 sous la forme : entier + fraction. (figure) | 1+3/4 | choice: 1+3/4 / 1+1/4 / 2+3/4 | Ceintures CM |
| 4 · CM1 | `mm-orange-31` Plus trente et un | mental_math | 64 + 31 = ? (figure) | 95 | number | Ceintures CM |
| 4 · CM1 | `mm-orange-dec` Le décimal décomposé | mental_math | 83,505 = ? millièmes (figure) | 83505 | number | Ceintures CM |
| 4 · CM1 | `mm-orange-mm` Des millimètres | mental_math | 72,55 mm = ? m (figure) | 0,07255 | choice: 0,07255 / 0,7255 / 7255 | Ceintures CM |
| 4 · CM1 | `mm-verte-9` Plus neuf | mental_math | 26 + 9 = ? (figure) | 35 | number | Ceintures CM |
| 4 · CM1 | `mm-verte-19` Plus dix-neuf | mental_math | 35 + 19 = ? (figure) | 54 | number | Ceintures CM |
| 4 · CM1 | `mm-verte-29` Plus vingt-neuf | mental_math | 47 + 29 = ? (figure) | 76 | number | Ceintures CM |
| 4 · CM1 | `mm-verte-20pct` Les vingt pour cent | mental_math | 20 % de 350 = ? (figure) | 70 | number | Ceintures CM |
| 4 · CM1 | `mm-bleue-multiple` Diviseur ou multiple ? | mental_math | 5 est-il un diviseur ou un multiple de 45 ? | diviseur | choice: diviseur / multiple | Ceintures CM |
| 5 · CM2 | `n4-chemins` Les chemins | dénombrement | Pour aller de A à B en suivant les traits, la fourmi avance seulement vers la droite ou vers le haut. Combien de chemins différents peut-elle prendre ? (figure) | 10 | number | original |
| 5 · CM2 | `n4-mystere` Le nombre mystère | nombres | Je suis un nombre entre 10 et 50. Divisé par 2, par 3 ou par 4, il reste toujours 1. Et je suis un multiple de 7. Qui suis-je ? | 49 | number | original |
| 5 · CM2 | `n4-hexagone` Les diagonales | géométrie | Une diagonale relie deux sommets qui ne sont pas voisins. Combien de diagonales a un hexagone (6 côtés) ? (figure) | 9 | number | original |
| 5 · CM2 | `n4-escalier` L'escalier | dénombrement | Pour monter un escalier de 6 marches, Nina fait des pas d'une marche ou de deux marches. De combien de façons différentes peut-elle monter ? | 13 | number | original |
| 5 · CM2 | `n4-somme20` Le plus petit | logique | Quel est le plus petit nombre entier dont la somme des chiffres vaut 20 ? | 299 | number | original |
| 5 · CM2 | `n3-ferme` Poules et lapins | nombres | Dans un enclos il y a des poules et des lapins. On compte 10 têtes et 28 pattes. Combien y a-t-il de lapins ? | 4 | number | original |
| 5 · CM2 | `n4-tournoi` Le grand tournoi | dénombrement | Avant un tournoi, 10 joueurs se serrent tous la main, une seule fois chacun avec chacun. Combien de poignées de main ? | 45 | number | original |
| 5 · CM2 | `n4-cube` Le cube peint | géométrie | Un grand cube est fait de 27 petits cubes (3 × 3 × 3). On peint tout l'extérieur du grand cube. Combien de petits cubes n'ont aucune face peinte ? | 1 | number | original |
| 5 · CM2 | `n4-suite` Trois qui se suivent | nombres | La somme de trois nombres entiers qui se suivent est 48. Quel est le plus grand des trois ? | 17 | number | original |
| 5 · CM2 | `n4-triangles` Encore des triangles | géométrie | Combien de triangles vois-tu sur ce dessin ? (figure) | 6 | number | original |
| 5 · CM2 | `f25-soustraction` Soustraction glissante | logique | Dans l'opération DAME − EDAM = 2025, chaque lettre remplace un chiffre (toujours le même), deux lettres différentes remplacent deux chiffres différents, et aucune lettre ne vaut 0. Que vaut DAME ? | 8916 | number | FFJM 2025 |
| 5 · CM2 | `cm2-proportion` La recette | nombres | Pour 4, il faut 12 œufs. Pour 6 ? (figure) | 18 | number | original |
| 5 · CM2 | `cm2-vitesse` La vitesse | nombres | 120 km en 2 h : quelle vitesse ? (km/h) (figure) | 60 | number | original |
| 5 · CM2 | `cm2-pourcent2` La réduction | nombres | Un jeu à 40 € avec 25 % de réduction. Prix ? (figure) | 30 | number | original |
| 5 · CM2 | `cm2-fraction-de` Les trois quarts de 60 | nombres | 3/4 de 60 = ? (figure) | 45 | number | original |
| 5 · CM2 | `cm2-pgcd2` Simplifier | nombres | Simplifie 18/24. (figure) | 3/4 | choice: 2/3 / 3/4 / 6/8 | original |
| 5 · CM2 | `cm2-aire-composee` La figure composée | géométrie | Aire totale ? (en cm²) (figure) | 54 | number | original |
| 5 · CM2 | `cm2-volume` Le volume | géométrie | Volume du pavé ? (en cm³) (figure) | 60 | number | original |
| 5 · CM2 | `cm2-suite5` Un, quatre, neuf, seize | nombres | Quel nombre ensuite ? (figure) | 25 | number | original |
| 5 · CM2 | `cm2-moyenne4` La moyenne pondérée | nombres | Moyenne de 8, 12, 16 et 20 ? (figure) | 14 | number | original |
| 5 · CM2 | `cm2-heure4` L’angle des aiguilles | logique | Angle entre les aiguilles à 3 h ? (figure) | 90 | number | original |
| 5 · CM2 | `cm2-divisibilite` Divisible par 9 | nombres | Quel nombre est divisible par 9 ? (figure) | 135 | choice: 123 / 135 / 145 / 149 | original |
| 5 · CM2 | `cm2-fraction-compare` Comparer | nombres | Quelle fraction est la plus grande ? (figure) | 5/6 | choice: 2/3 / 5/6 / 3/4 | original |
| 5 · CM2 | `cm2-decimal-mult` Multiplier un décimal | nombres | 2,5 × 4 = ? (figure) | 10 | number | original |
| 5 · CM2 | `cm2-temps5` Les secondes | logique | Combien de secondes dans 3 h ? (figure) | 10800 | number | original |
| 5 · CM2 | `cm2-percent3` 10 % de 250 | nombres | 10 % de 250 = ? (figure) | 25 | number | original |
| 5 · CM2 | `cm2-geometrie3` Diagonales du quadrilatère | géométrie | Combien de diagonales dans un quadrilatère ? (figure) | 2 | number | original |
| 5 · CM2 | `cm2-probleme` La paire sûre | logique | 7 chaussettes rouges, 5 bleues. Combien pour être sûr d’avoir une paire ? (figure) | 3 | number | original |
| 5 · CM2 | `cm2-fraction-simplifie` La fraction égale | nombres | Quelle fraction est égale à 1/2 ? (figure) | 2/4 | choice: 2/3 / 2/4 / 3/5 | original |
| 5 · CM2 | `cm2-angles2` L’angle plat | géométrie | Combien mesure un angle plat ? (figure) | 180° | choice: 90° / 180° / 360° | original |
| 5 · CM2 | `cm2-echelle` L’échelle | géométrie | 1 cm sur le plan = 100 km. 3 cm = ? (figure) | 300 | number | original |
| 5 · CM2 | `mm-verte-30pct` Les trente pour cent | mental_math | 30 % de 600 = ? (figure) | 180 | number | Ceintures CM |
| 5 · CM2 | `mm-verte-cm2` Des centimètres carrés | mental_math | 400 cm² = ? m² (figure) | 0,04 | choice: 0,04 / 4 / 0,4 | Ceintures CM |
| 5 · CM2 | `mm-verte-dam2` Des décamètres carrés | mental_math | 3 dam² = ? m² (figure) | 300 | number | Ceintures CM |
| 5 · CM2 | `mm-verte-9place` Où est le neuf ? | mental_math | Dans 4,905 : quel est le chiffre des dixièmes ? (figure) | 9 | number | Ceintures CM |
| 5 · CM2 | `mm-bleue-div` Le partage de dix-sept | mental_math | 17 ÷ 5 : Q = ? et R = ? (figure) | Q=3 R=2 | choice: Q=3 R=2 / Q=2 R=3 / Q=3 R=1 | Ceintures CM |
| 5 · CM2 | `mm-bleue-div2` Un reste plus grand | mental_math | 38 ÷ 4 : Q = ? et R = ? (figure) | Q=9 R=2 | choice: Q=9 R=2 / Q=8 R=6 / Q=9 R=4 | Ceintures CM |
| 5 · CM2 | `mm-bleue-11` Multiplier par onze | mental_math | 12 × 11 = ? (figure) | 132 | number | Ceintures CM |
| 5 · CM2 | `mm-bleue-12` Multiplier par douze | mental_math | 34 × 12 = ? (figure) | 408 | number | Ceintures CM |
| 5 · CM2 | `mm-bleue-21` Multiplier par vingt et un | mental_math | 23 × 21 = ? (figure) | 483 | number | Ceintures CM |
| 5 · CM2 | `mm-bleue-assoc` L’association qui aide | mental_math | 18 + 44 + 12 = ? (figure) | 74 | number | Ceintures CM |
| 6 · 6e | `n5-pages` Le gros livre | dénombrement | Combien de chiffres faut-il écrire pour numéroter les pages d'un livre de 1 à 150 ? | 342 | number | original |
| 6 · 6e | `n5-diviseurs` Les diviseurs | nombres | Combien le nombre 36 a-t-il de diviseurs (en comptant 1 et 36) ? | 9 | number | original |
| 6 · 6e | `n5-ile` L'île des chevaliers | logique | Sur une île, les chevaliers disent toujours la vérité et les fripons mentent toujours. A dit : « Nous sommes deux fripons, B et moi. » Que sont A et B ? | A fripon, B chevalier | choice: A chevalier, B fripon / A fripon, B chevalier / Tous deux chevaliers / Tous deux fripons | original |
| 6 · 6e | `n5-table` La table ronde | dénombrement | 8 pirates sont assis autour d'une table ronde. Chacun serre la main de tous les autres, sauf de ses deux voisins. Combien de poignées de main en tout ? | 20 | number | original |
| 6 · 6e | `n5-rectangles` Les rectangles cachés | géométrie | Combien de rectangles vois-tu sur ce dessin ? Les carrés comptent aussi, et toutes les tailles ! (figure) | 18 | number | original |
| 6 · 6e | `n5-puits` La grenouille et le puits | logique | Une grenouille est au fond d'un puits de 10 m. Chaque jour, elle monte de 3 m. Chaque nuit, elle glisse de 2 m. Au bout de combien de jours sort-elle du puits ? | 8 | number | original |
| 6 · 6e | `n6-code` Le mot de passe | dénombrement | Combien de « mots » différents (même sans signification) peut-on écrire en utilisant les 4 lettres de CODE, chacune une seule fois ? | 24 | number | original |
| 6 · 6e | `n6-moyenne` La cinquième note | nombres | La moyenne de 4 notes est 12. Avec une 5e note, la moyenne passe à 13. Quelle est la 5e note ? | 17 | number | original |
| 6 · 6e | `n6-course` La course | logique | Eve finit la course en premier. Ali finit avant Béa mais après Cam. Dan arrive juste après Béa. Ils sont 5. Qui est 3e ? | Ali | choice: Ali / Béa / Cam / Dan | original |
| 6 · 6e | `f25-fraction` La fraction de Mathilde | nombres | Mathilde écrit une fraction égale à 2/3. Son numérateur (en haut) est plus grand que 25, et son dénominateur (en bas) est plus petit que 50. Combien de fractions différentes a-t-elle pu écrire ? | 4 | number | FFJM 2025 |
| 6 · 6e | `s6-negatifs` Les températures | nombres | De −3 °C à +5 °C : combien de degrés ? (figure) | 8 | number | original |
| 6 · 6e | `s6-puissance2` La puissance | nombres | 2⁵ = ? (figure) | 32 | number | original |
| 6 · 6e | `s6-racine` La racine | nombres | √81 = ? (figure) | 9 | number | original |
| 6 · 6e | `s6-proportion2` La règle de trois | nombres | 5 stylos coûtent 7,50 €. Combien 8 stylos ? (figure) | 12 € | choice: 10 € / 12 € / 13,50 € | original |
| 6 · 6e | `s6-fraction2` Fraction d’un nombre | nombres | 2/5 de 35 = ? (figure) | 14 | number | original |
| 6 · 6e | `s6-percent4` Augmentation | nombres | 80 € plus 15 %. Nouveau prix ? (figure) | 92 | number | original |
| 6 · 6e | `s6-angle2` Les angles d’un quadrilatère | géométrie | Somme des angles ? (en degrés) (figure) | 360 | number | original |
| 6 · 6e | `s6-triangle-isocele` Le triangle isocèle | géométrie | Un triangle a 40° et 70°. Le 3e angle ? (figure) | 70 | number | original |
| 6 · 6e | `s6-volume2` Le cube | géométrie | Volume d’un cube de 3 cm d’arête ? (cm³) (figure) | 27 | number | original |
| 6 · 6e | `s6-fraction-add2` Même dénominateur | nombres | 3/7 + 2/7 = ? (figure) | 5/7 | choice: 5/14 / 5/7 / 6/7 | original |
| 6 · 6e | `s6-rapport` Le ratio | nombres | Partage 60 € en 2 : 3. La plus petite part ? (figure) | 24 | number | original |
| 6 · 6e | `s6-suite6` Les multiples de 4 | nombres | Quel nombre est multiple de 4 ? (figure) | 24 | choice: 18 / 22 / 24 / 26 | original |
| 6 · 6e | `s6-heure5` Les deux aiguilles | logique | Combien de fois se superposent-elles en 12 h ? (figure) | 11 | number | original |
| 6 · 6e | `s6-moyenne5` Retrouver une note | nombres | 4 notes de moyenne 12. La 5e note fait monter la moyenne à 13 ? (figure) | 17 | number | original |
| 6 · 6e | `s6-duree4` Les minutes et secondes | logique | Combien de minutes dans 1 h 45 ? (figure) | 105 | number | original |
| 6 · 6e | `s6-aires` Le disque | géométrie | Aire d’un disque de rayon 5 cm ? (π ≈ 3) (figure) | 75 | number | original |
| 6 · 6e | `s6-priorites` Les priorités | nombres | 3 + 4 × 5 = ? (figure) | 23 | number | original |
| 6 · 6e | `s6-negatif-produit` Signes | nombres | (−3) × (−4) = ? (figure) | 12 | number | original |
| 6 · 6e | `s6-statistiques` L’étendue | dénombrement | Étendue de la série ? (figure) | 6 | number | original |
| 6 · 6e | `s6-addition-fractions-denoms` Dénominateurs différents | nombres | 1/2 + 1/4 = ? (figure) | 3/4 | choice: 2/6 / 3/4 / 2/4 | original |
| 6 · 6e | `mm-bleue-22` Multiplier par vingt-deux | mental_math | 14 × 22 = ? (figure) | 308 | number | Ceintures CM |
| 6 · 6e | `mm-marron-div` Les diviseurs de vingt-quatre | mental_math | Combien de diviseurs a 24 ? (figure) | 8 | number | Ceintures CM |
| 6 · 6e | `mm-marron-div2` Les diviseurs de trente-six | mental_math | Combien de diviseurs a 36 ? (figure) | 9 | number | Ceintures CM |
| 6 · 6e | `mm-marron-9` Multiplier par neuf | mental_math | 13 × 9 = ? (figure) | 117 | number | Ceintures CM |
| 6 · 6e | `mm-marron-19` Multiplier par dix-neuf | mental_math | 12 × 19 = ? (figure) | 228 | number | Ceintures CM |
| 6 · 6e | `mm-marron-29` Multiplier par vingt-neuf | mental_math | 15 × 29 = ? (figure) | 435 | number | Ceintures CM |
| 6 · 6e | `mm-marron-25` Le paquet de vingt-cinq | mental_math | 8 × 25 = ? (figure) | 200 | number | Ceintures CM |
| 6 · 6e | `mm-marron-125` Le paquet de cent vingt-cinq | mental_math | 8 × 125 = ? (figure) | 1000 | number | Ceintures CM |
| 6 · 6e | `mm-marron-og` L’ordre de grandeur | mental_math | 471 + 325 ≈ ? (à la centaine) (figure) | 800 | number | Ceintures CM |
| 6 · 6e | `mm-noire-astuce` Le produit astucieux | mental_math | 2 × 0,5 × 82,95 = ? (figure) | 82,95 | choice: 82,95 / 829,5 / 8,295 | Ceintures CM |
| 6 · 6e | `mm-noire-complement` Le complément à sept | mental_math | 6,2 + ? = 7 (figure) | 0,8 | choice: 0,8 / 0,2 / 1,8 | Ceintures CM |
| 6 · 6e | `mm-noire-x5` Multiplier par cinq | mental_math | 21 × 5 = ? (figure) | 105 | number | Ceintures CM |
| 6 · 6e | `mm-marron-22b` Vingt-deux fois vingt et un | mental_math | 21 × 22 = ? (figure) | 462 | number | Ceintures CM |
| 6 · 6e | `mm-marron-19b` Le produit qui approche | mental_math | 24 × 19 = ? (figure) | 456 | number | Ceintures CM |
| 6 · 6e | `mm-marron-div3` Les diviseurs de trente | mental_math | Combien de diviseurs a 30 ? (figure) | 8 | number | Ceintures CM |
| 7 · 5e et + | `n5-chemins` Le grand labyrinthe | dénombrement | Sur un quadrillage de 4 cases de large et 3 cases de haut, une fourmi va du coin en bas à gauche au coin en haut à droite en suivant les traits, seulement vers la droite ou vers le haut. Combien de chemins différents ? | 35 | number | original |
| 7 · 5e et + | `n5-escalier` L'escalier magique | dénombrement | Pour monter un escalier de 7 marches, Nina fait des pas de 1, 2 ou 3 marches. De combien de façons différentes peut-elle monter ? | 44 | number | original |
| 7 · 5e et + | `n5-horloge` Les aiguilles | logique | En une journée entière (24 heures), combien de fois les deux aiguilles d'une horloge sont-elles exactement l'une sur l'autre ? | 22 | number | original |
| 7 · 5e et + | `n5-reste` Toujours un de trop | nombres | Je suis le plus petit nombre plus grand que 1 qui, divisé par 2, 3, 4, 5 ou 6, donne toujours un reste de 1. Qui suis-je ? | 61 | number | original |
| 7 · 5e et + | `n6-carres` Les carrés parfaits | nombres | Combien de nombres entre 1 et 200 sont des carrés parfaits (1, 4, 9, 16…) ? | 14 | number | original |
| 7 · 5e et + | `n6-hexagone` Triangles dans l'hexagone | géométrie | On choisit 3 des 6 sommets d'un hexagone pour dessiner un triangle. Combien de triangles différents peut-on dessiner ? | 20 | number | original |
| 7 · 5e et + | `n6-robinets` Les deux robinets | nombres | Un robinet remplit une baignoire en 6 minutes. Un autre la remplit en 3 minutes. En combien de minutes la remplissent-ils s'ils coulent ensemble ? | 2 | number | original |
| 7 · 5e et + | `n6-somme10` Somme dix | dénombrement | Combien de nombres entre 1 et 100 ont des chiffres dont la somme vaut 10 ? | 9 | number | original |
| 7 · 5e et + | `n6-angle` L'angle de l'horloge | géométrie | Quel angle, en degrés, forment les deux aiguilles d'une horloge à 3 h 30 ? | 75 | number | original |
| 7 · 5e et + | `n6-gauss` La somme du petit Gauss | nombres | Combien vaut 1 + 2 + 3 + … + 99 + 100 ? | 5050 | number | original |
| 7 · 5e et + | `f25-angles` Un moyen de moyenner | géométrie | Autour d'un cercle, on trace 9 droites qui touchent le cercle, et on obtient un polygone à 9 sommets (pas régulier). Quelle est la moyenne, en degrés, de ses 9 angles ? | 140 | number | FFJM 2025 |
| 7 · 5e et + | `n6-zeros` Les zéros du produit | nombres | Par combien de zéros se termine le résultat de 1 × 2 × 3 × … × 30 ? | 7 | number | original |
| 7 · 5e et + | `n7-chemins` Le labyrinthe géant | dénombrement | Sur un quadrillage de 5 cases sur 5, on va d'un coin au coin opposé en suivant les traits, seulement vers la droite ou vers le haut. Combien de chemins différents ? | 252 | number | original |
| 7 · 5e et + | `n7-diagonales` Le décagone | géométrie | Combien de diagonales a un polygone à 10 côtés ? | 35 | number | original |
| 7 · 5e et + | `n7-sept` Le chiffre 7 | dénombrement | Combien de fois écrit-on le chiffre 7 en écrivant tous les nombres de 1 à 100 ? | 20 | number | original |
| 7 · 5e et + | `n7-dominos` Les dominos | dénombrement | De combien de façons peut-on recouvrir une bande de 2 × 8 cases avec 8 dominos de 2 × 1 ? | 34 | number | original |
| 7 · 5e et + | `n7-cube4` Le grand cube peint | géométrie | Un cube de 4 × 4 × 4 est fait de 64 petits cubes. On peint l'extérieur. Combien de petits cubes ont exactement 2 faces peintes ? | 24 | number | original |
| 7 · 5e et + | `n7-inverse` Le nombre retourné | nombres | Un nombre à deux chiffres vaut 4 fois la somme de ses chiffres. Si on inverse ses chiffres, le nombre augmente de 27. Quel est ce nombre ? | 36 | number | original |
| 7 · 5e et + | `f25-puzzle` Le puzzle circulaire | nombres | Un puzzle rond a une pièce au centre et des anneaux de pièces autour. Le premier anneau a au moins 5 pièces, et chaque anneau a le même nombre de pièces en plus que le précédent (au moins 3 de plus). La pièce centrale et les deux premiers anneaux font 25 pièces. Combien d'anneaux a un tel puzzle de 625 pièces ? | 12 | number | FFJM 2025 |
| 7 · 5e et + | `n7-zeros` Cent zéros ? | nombres | Par combien de zéros se termine le résultat de 1 × 2 × 3 × … × 100 ? | 24 | number | original |
| 7 · 5e et + | `n7-ou` Par 2 ou par 3 | nombres | Combien de nombres de 1 à 100 sont divisibles par 2 ou par 3 (ou les deux) ? | 67 | number | original |
| 7 · 5e et + | `n7-unite` Le dernier chiffre | nombres | On multiplie 2 par lui-même 2026 fois (2 × 2 × … × 2). Quel est le chiffre des unités du résultat ? | 4 | number | original |
| 7 · 5e et + | `n7-chevaliers` Les trois insulaires | logique | Chevaliers : disent toujours vrai. Fripons : mentent toujours. A dit : « B est un fripon. » B dit : « A et C sont du même type. » Que peut-on dire de C ? | C est un fripon | choice: C est un chevalier / C est un fripon / On ne peut pas savoir | original |
| 7 · 5e et + | `f25-carres` Drôle de somme de carrés | nombres | On remarque que 10² + 1² = 101. Trouve deux nombres A et B à deux chiffres tels que A² + B² = 100 × A + B. Il y a deux solutions : donne la plus petite valeur de 100 × A + B. | 1233 | number | FFJM 2025 |
| 7 · 5e et + | `f25-surpassez` Surpassez-vous ! | nombres | On cherche deux entiers positifs. Le premier dépasse de 31 le quintuple (5 fois) du second, et le produit des deux nombres dépasse leur somme de 2249. Quel est le premier nombre ? | 126 | number | FFJM 2025 |
| 7 · 5e et + | `f25-triangle` Les propriétés de mon triangle | géométrie | Les côtés BA, AC et BC d'un triangle augmentent toujours du même nombre r (BA, puis AC = BA + r, puis BC = AC + r). De plus, BA × BC² = AC³ + 11 × r³. L'aire du triangle est 600 cm². Combien mesure BC, en cm ? | 50 | number | FFJM 2025 |
| 7 · 5e et + | `f25-brahmagupta` Triangles de Brahmagupta | géométrie | Le triangle de côtés 3, 4 et 5 est spécial : ses côtés sont des entiers qui se suivent, et son aire est un nombre entier. Brahmagupta a trouvé d'autres triangles comme ça. Quel est le périmètre du plus petit d'entre eux après celui de 3, 4, 5 ? | 42 | number | FFJM 2025 |
| 7 · 5e et + | `mm-noire-astuce2` Les trois amis | mental_math | 8 × 9 × 125 = ? (figure) | 9000 | number | Ceintures CM |
| 7 · 5e et + | `mm-noire-encadre` Entre deux entiers | mental_math | Encadre 27/4 entre deux entiers qui se suivent. (figure) | entre 6 et 7 | choice: entre 5 et 6 / entre 6 et 7 / entre 7 et 8 | Ceintures CM |
| 7 · 5e et + | `mm-noire-compare` Le plus grand des deux | mental_math | Quel est le plus grand : 3,8 ou 3,83 ? (figure) | 3,83 | choice: 3,8 / 3,83 | Ceintures CM |
| 7 · 5e et + | `mm-noire-complement10` Jusqu’à dix | mental_math | 0,65 + ? = 10 (figure) | 9,35 | choice: 9,35 / 9,65 / 0,35 | Ceintures CM |
| 7 · 5e et + | `mm-noire-complement60` Jusqu’à soixante | mental_math | 52,76 + ? = 60 (figure) | 7,24 | choice: 7,24 / 8,24 / 7,76 | Ceintures CM |
| 7 · 5e et + | `mm-noire-og` L’ordre de grandeur d’un produit | mental_math | 78,8 × 126,8 ≈ ? (à la dizaine) (figure) | 10400 | number | Ceintures CM |
| 7 · 5e et + | `mm-noire-frac` Des fractions égales | mental_math | 3/4 = ?/12 (figure) | 9 | number | Ceintures CM |
| 7 · 5e et + | `mm-noire-x50` Multiplier par cinquante | mental_math | 36 × 50 = ? (figure) | 1800 | number | Ceintures CM |
| 7 · 5e et + | `mm-noire-x25` Multiplier par vingt-cinq | mental_math | 24 × 25 = ? (figure) | 600 | number | Ceintures CM |
| 7 · 5e et + | `mm-dan-mix` Le mélange | mental_math | 39,29 + 5 × 9 = ? (figure) | 84,29 | choice: 84,29 / 84,74 / 44,29 | Ceintures CM |
| 7 · 5e et + | `mm-dan-mix2` Trois calculs en un | mental_math | 25 % de 80 + 6 × 7 = ? (figure) | 62 | number | Ceintures CM |
| 7 · 5e et + | `mm-noire-vraifaux` Plus grand que un ? | mental_math | Vrai ou faux : 5/3 est plus grand que 1 ? (figure) | vrai | choice: vrai / faux | Ceintures CM |
| 7 · 5e et + | `mm-noire-ordre` Du plus grand au plus petit | mental_math | Range du plus grand au plus petit : 3/4 ; 0,9 ; 2/3. (figure) | 0,9 ; 3/4 ; 2/3 | choice: 0,9 ; 3/4 ; 2/3 / 3/4 ; 0,9 ; 2/3 / 2/3 ; 3/4 ; 0,9 | Ceintures CM |
| 7 · 5e et + | `mm-dan-mix3` Le grand mélange | mental_math | 50 % de 90 + 12 × 21 = ? (figure) | 297 | number | Ceintures CM |
| 7 · 5e et + | `mm-noire-og2` Un produit, un ordre de grandeur | mental_math | 9,9 × 0,9 ≈ ? (à l’unité) (figure) | 10 | number | Ceintures CM |
| 7 · 5e et + | `mm-noire-og3` Somme arrondie | mental_math | 512 + 873 ≈ ? (à la centaine) (figure) | 1400 | number | Ceintures CM |
| 7 · 5e et + | `mm-noire-astuce3` Trois facteurs malins | mental_math | 2,5 × 5,5 × 0,4 = ? (figure) | 5,5 | choice: 5,5 / 55 / 0,55 | Ceintures CM |
| 7 · 5e et + | `mm-noire-astuce4` Le facteur qui annule le travail | mental_math | 4 × 0,25 × 12,7 = ? (figure) | 12,7 | choice: 12,7 / 127 / 1,27 | Ceintures CM |
| 7 · 5e et + | `mm-noire-astuce5` Cinquante fois zéro virgule deux | mental_math | 50 × 4,83 × 0,2 = ? (figure) | 48,3 | choice: 48,3 / 483 / 4,83 | Ceintures CM |
| 7 · 5e et + | `mm-noire-x25b` Un quart de cent fois plus | mental_math | 0,8 × 25 = ? (figure) | 20 | choice: 20 / 2 / 200 | Ceintures CM |
| 7 · 5e et + | `mm-noire-x50b` Cinquante fois quarante-sept | mental_math | 47 × 50 = ? (figure) | 2350 | number | Ceintures CM |
| 7 · 5e et + | `mm-noire-x5b` Le cinquième du double | mental_math | 68 × 5 = ? (figure) | 340 | number | Ceintures CM |
| 7 · 5e et + | `mm-noire-frac2` Toujours égales | mental_math | 2/3 = ?/15 (figure) | 10 | number | Ceintures CM |
| 7 · 5e et + | `mm-noire-frac3` Le bas manque | mental_math | 5/6 = 20/? (figure) | 24 | number | Ceintures CM |
| 7 · 5e et + | `mm-noire-encadre2` Une autre fraction à encadrer | mental_math | Encadre 45/7 entre deux entiers qui se suivent. (figure) | entre 6 et 7 | choice: entre 5 et 6 / entre 6 et 7 / entre 7 et 8 | Ceintures CM |
| 7 · 5e et + | `mm-noire-vraifaux2` Encore un vrai ou faux | mental_math | Vrai ou faux : 7/8 est plus petit que 1 ? (figure) | faux | choice: vrai / faux | Ceintures CM |
| 7 · 5e et + | `mm-noire-ordre2` Les trois en ordre croissant | mental_math | Range du plus petit au plus grand : 5/2 ; 2,4 ; 11/5. (figure) | 11/5 ; 2,4 ; 5/2 | choice: 11/5 ; 2,4 ; 5/2 / 5/2 ; 2,4 ; 11/5 / 2,4 ; 11/5 ; 5/2 | Ceintures CM |
| 7 · 5e et + | `mm-noire-complement2` Le complément à huit | mental_math | 7,2 + ? = 8 (figure) | 0,8 | choice: 0,8 / 0,2 / 1,8 | Ceintures CM |
| 7 · 5e et + | `mm-noire-complement3` Jusqu’à un | mental_math | 0,35 + ? = 1 (figure) | 0,65 | choice: 0,65 / 0,75 / 0,55 | Ceintures CM |
| 7 · 5e et + | `mm-noire-divreste` Un reste dans trois cent quatorze | mental_math | 314 ÷ 5 : Q = ? et R = ? (figure) | Q=62 R=4 | choice: Q=62 R=4 / Q=63 R=-1 / Q=62 R=14 | Ceintures CM |
| 7 · 5e et + | `mm-noire-pgcd` Le plus grand commun | mental_math | Quel est le plus grand diviseur commun de 18 et 24 ? (figure) | 6 | number | Ceintures CM |
| 7 · 5e et + | `mm-dan-mix4` Mélange de ceintures | mental_math | 8 × 6 + 44,7 = ? (figure) | 92,7 | choice: 92,7 / 92 / 82,7 | Ceintures CM |
| 7 · 5e et + | `mm-dan-mix5` Quinze pour cent | mental_math | 15 % de 200 = ? (figure) | 30 | number | Ceintures CM |
| 7 · 5e et + | `mm-dan-mix6` Un huitième | mental_math | 12,5 % de 400 = ? (figure) | 50 | number | Ceintures CM |

## 8. Untested and known gaps

- **Nobody has seen the pages render from this side.** The builder cannot view the browser, so all layout checks were done by reading the code. The users reported once that they could not see the map (when it sat on the home screen); it was then moved behind the header icon, and that version has not been confirmed either.
- **The JavaScript tests have never run**, because Node is not installed on the machine. A test script exists in the session's scratch folder: data checks, answer checks, and player simulations (strong, weak, slow, mixed) plus star tests. Puzzle data and answers were checked in Python instead.
- The English explainer page made earlier is out of date: it predates stars, the map, the keypad, confetti and the island changes.
- Progress is per device only, with no accounts, no sync and no multiple players on one device.
- The puzzle order is fixed (no shuffling), and timing counts from when the puzzle appears, including any reading time.
- Stars can be farmed by replaying solved puzzles once an island is exhausted.

## 9. Open ideas for next steps

- **Mini-games bought with stars** at the end of each island. Emma asked for these and deferred them: “we will make the games a bit later”.
- **More CP–CM2 puzzles**, CP first. A target of 10 or more per island would avoid early repeats.
- **Richer answer types** to admit more FFJM puzzles: decimals, two numbers, “how many solutions + one solution”, and grid filling.
- **Star rules:** fewer or no stars for re-solving, use `bestStars`, and a bigger celebration for a perfect answer or reaching a new island.
- **Adaptivity tuning:** per-island typical times based on real play, a softer first island, or a quick placement test so older players need not start at CP.
- **Multiple player profiles** on one device, and a parent view.
- **Android:** wrap with Capacitor (`npx cap init`, files in `www/`, `npx cap add android`) and check the keypad, fonts offline (bundle Chewy and Nunito) and storage.
- Small ideas offered and not yet taken up: an updated explainer, and a choice of confetti patterns for the celebration.

Design artifacts made along the way: 4 interface mock-ups (treasure island chosen), 9 win animations (confetti rain chosen and made longer; the pirate added to it was later removed on request) and 4 map proposals (mist chosen).