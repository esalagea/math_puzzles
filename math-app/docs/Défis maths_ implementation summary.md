# Défis maths: what is built so far

A French math-puzzle app for children, shaped as a treasure hunt across 7 islands (CP to “5e et +”). It adapts to the player: it stays on easy puzzles until the player wins cleanly three times in a row, and steps back after three misses. It is a working web prototype with 243 puzzles, meant to become an Android app later.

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
| 1 | Mousse | CP | 67 | 0 | 60 s | 120 s | 3 |
| 2 | Explorateur | CE1 | 29 | 1 | 75 s | 150 s | 6 |
| 3 | Capitaine | CE2 | 29 | 2 | 90 s | 180 s | 9 |
| 4 | Corsaire | CM1 | 30 | 2 | 120 s | 240 s | 12 |
| 5 | Légende | CM2 | 31 | 1 | 150 s | 300 s | 15 |
| 6 | Amiral | 6e | 30 | 1 | 180 s | 360 s | 18 |
| 7 | Roi des mers | 5e et + | 27 | 6 | 240 s | 480 s | 21 |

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

A tag (“Énigme · theme”, plus the source for FFJM puzzles), title, statement and optional SVG figure. Number answers use a text field, or an on-screen keypad (1–9, delete, 0, OK) toggled by a keypad button; the choice is remembered. Multiple-choice answers are buttons. There is a hint button, “Regarder la boussole”, and an “Accueil” link.

### Feedback

A row of 3 stars with “× L (île L) = +N étoiles”, a message (“Trésor trouvé !”, “Bien joué, tu as trouvé !” or “Pas cette fois.”), the explanation, any island-change banner, then “Énigme suivante”.

### Win celebration

Picked by Emma: about 5 seconds of confetti rain (up to 160 pieces in 7 colours), with a little pirate who rises from the bottom, waves and says “Bravo !”. It never blocks clicks, and it is skipped when the device asks for reduced motion.

### Carnet de bord

Stars earned, one bar per island (solved / total), and “Recommencer à zéro” with an in-page confirmation.

### Full-screen map (“île dans la brume”)

Picked by Emma from 4 map proposals. Islands zigzag from 1 at the bottom to 7 at the top. Visited islands have a green flag, the current one has a gold rim, the ship and a “Tu es ici” bubble, and the next island is half hidden by mist. All later islands are clouds with a “?”. The map opens scrolled to the current island and closes with “Fermer” or Escape.

## 5. Code and data

**Cache-busting rule:** the app has no build step, so `index.html` must reference `style.css`, `engine.js` and `app.js` with a version suffix (`?v=N`) and bump all three whenever any of them changes. The preview server answers revalidation with 304 and sends no cache headers of its own, so a browser can otherwise keep an old `app.js` while showing the new HTML — which makes new features look broken. The shell also carries `Cache-Control: no-store` meta tags.


| File | Role |
| --- | --- |
| `index.html` | Shell: header (stars, island label, map button), meter, `<main id="app">`; loads `engine.js` then `app.js`. |
| `engine.js` | Pure logic with no DOM; runs in the browser (`window.Engine`) or Node. Constants `MAX_LEVEL = 7`, `NEED = 3`, `DROP_AFTER = 3`, `TYPICAL_MS`. Functions `fresh, load, save, reset, step, settle, pick, check, starsFor, autoHint, record, stats`. |
| `app.js` | All screens, the keypad, the SVG map and meter, confetti and pirate, storage with an in-memory fallback. Fetches `problems.json` at start. |
| `style.css` | The treasure theme, a single light palette. |
| `problems.json` | 243 puzzles, one JSON record per line. |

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
- **160 puzzles were added in three batches**: 40 CP visual puzzles, then 20 more on each of islands 1 to 6 (ids `cp-`, `ce1-`, `ce2-`, `cm1-`, `cm2-`, `s6-`). Island 1 now has 67. Island 7 was deliberately left alone. Each one is a drawing first and a sentence second: number tiles and sequences, a number line, tens-and-units rods, dice, a pan balance, a ten-frame, crossed-out counters, euro notes and coins, a clock face, a polygon with marked vertices, a tiled garden, an album of stamps. Statements and hints are one line each (60 characters at most); every puzzle keeps a short worked explanation.
- Every figure is hand-written SVG in the `figure` field, sized to fit a phone card (declared width ≤ 400 px, so it scales down instead of being cropped).

## 7. Full puzzle list

Generated from `problems.json`. “(figure)” marks puzzles that come with a drawing.

| Island | Id and title | Theme | Statement | Answer | Type | Source |
| --- | --- | --- | --- | --- | --- | --- |
| 1 · CP | `n1-billes` Les billes | nombres | Léa a 7 billes. À la récré, elle en gagne 5, puis elle en perd 3. Combien de billes a-t-elle maintenant ? | 9 | number | original |
| 1 · CP | `n1-taille` Qui est le plus petit ? | logique | Tom est plus grand que Zoé. Zoé est plus grande que Max. Qui est le plus petit des trois ? | Max | choice: Tom / Zoé / Max | original |
| 1 · CP | `n1-carres` Les carrés cachés | géométrie | Combien de carrés vois-tu sur ce dessin ? Attention, il y en a de plusieurs tailles ! (figure) | 5 | number | original |
| 1 · CP | `n1-suite5` La suite | nombres | Quel nombre vient ensuite ? 5, 10, 15, 20, … | 25 | number | original |
| 1 · CP | `n1-pair` Le nombre pair | nombres | Lequel de ces nombres est pair ? | 18 | choice: 7 / 13 / 18 / 21 | original |
| 1 · CP | `n1-formes` Ronds et carrés | géométrie | Sur ce dessin, il y a des ronds et des carrés. Combien de formes en tout ? (figure) | 7 | number | original |
| 1 · CP | `n1-mystere` Le nombre caché | logique | Je pense à un nombre. Si j'ajoute 4, j'obtiens 10. À quel nombre est-ce que je pense ? | 6 | number | original |
| 2 · CE1 | `n1-pattes` Dans la cour | nombres | Dans la cour de la ferme, il y a 3 poules et 2 chats. Combien de pattes en tout ? | 14 | number | original |
| 2 · CE1 | `n2-triangles` Les triangles | géométrie | Combien de triangles vois-tu sur ce dessin ? (figure) | 3 | number | original |
| 2 · CE1 | `n2-chaussettes` Les chaussettes | logique | Dans un tiroir tout noir, il y a des chaussettes rouges et des chaussettes bleues, bien mélangées. Combien faut-il en prendre, au minimum, pour être sûr d'avoir deux chaussettes de la même couleur ? | 3 | number | original |
| 2 · CE1 | `n1-bonbons` Les sachets | nombres | Tom a 3 sachets. Dans chaque sachet, il y a 4 bonbons. Combien de bonbons a-t-il en tout ? | 12 | number | original |
| 2 · CE1 | `n1-escargot` L'escargot | nombres | Un escargot monte de 2 cm chaque jour sur un mur. Au bout de combien de jours aura-t-il monté 10 cm ? | 5 | number | original |
| 2 · CE1 | `n2-pieces` Les pièces | dénombrement | Avec des pièces de 2 € et de 1 €, de combien de façons différentes peut-on faire 5 € ? | 3 | number | original |
| 2 · CE1 | `n2-cubes` L'escalier de cubes | géométrie | Combien de cubes faut-il pour construire cet escalier ? (figure) | 6 | number | original |
| 2 · CE1 | `n3-animaux` Qui a le chien ? | logique | Anna, Ben et Chloé ont chacun un animal : un chat, un chien ou un poisson. Anna n'a pas le chien. Ben a le poisson. Qui a le chien ? | Chloé | choice: Anna / Ben / Chloé | original |
| 2 · CE1 | `f25-evolution` Évolution | géométrie | Lucas fait une construction avec de petits cubes. À chaque étape, il ajoute un cube au bout de chacune des 5 branches, comme sur le dessin. Combien de petits cubes aura-t-il utilisés pour construire l'étape 4 ? (figure) | 21 | number | FFJM 2025 |
| 3 · CE2 | `n2-mains` Bonjour ! | dénombrement | 4 amis se retrouvent. Chacun serre la main de chacun des autres, une seule fois. Combien de poignées de main en tout ? | 6 | number | original |
| 3 · CE2 | `n2-triang` Les écarts grandissent | nombres | Quel nombre vient ensuite ? 1, 3, 6, 10, 15, … | 21 | number | original |
| 3 · CE2 | `n2-age` L'âge de Jules | nombres | Papa a 36 ans. C'est 4 fois l'âge de Jules. Quel âge a Jules ? | 9 | number | original |
| 3 · CE2 | `n2-file` La file d'attente | logique | Dans une file, Max est le 4e en partant de l'avant et le 6e en partant de l'arrière. Combien d'enfants y a-t-il dans la file ? | 9 | number | original |
| 3 · CE2 | `n2-double` Moitié et double | nombres | La moitié d'un nombre, c'est 14. Quel est le double de ce nombre ? | 56 | number | original |
| 3 · CE2 | `n2-livre` Le livre de Zoé | nombres | Zoé lit 6 pages par jour. Son livre a 40 pages. Combien de jours lui faut-il pour le finir ? | 7 | number | original |
| 3 · CE2 | `n3-123` Un, deux, trois | dénombrement | Avec les chiffres 1, 2 et 3, chacun utilisé une seule fois, combien de nombres à trois chiffres peut-on écrire ? | 6 | number | original |
| 3 · CE2 | `f25-decor` Le décor | nombres | Pour faire un décor, la maîtresse utilise 5 gommettes grises, 2 noires et 3 blanches. Dans la boîte, il y a 10 gommettes noires, 15 blanches et 20 grises. Combien de décors peut-on faire au maximum ? | 4 | number | FFJM 2025 |
| 3 · CE2 | `f25-pairs` Pairs et impairs | logique | Dans un cadre, on lit : « 15 mars 2025. Dans ce cadre, on compte … chiffres pairs et … chiffres impairs. » Quels nombres faut-il écrire à la place des … pour que la phrase soit vraie ? (Les chiffres pairs sont 0, 2, 4, 6 et 8.) | 3 et 5 | choice: 3 et 5 / 5 et 3 / 4 et 4 / 3 et 3 | FFJM 2025 |
| 4 · CM1 | `n3-somme5` Somme cinq | dénombrement | Combien de nombres de deux chiffres ont des chiffres dont la somme vaut 5 ? (Par exemple 23, car 2 + 3 = 5.) | 5 | number | original |
| 4 · CM1 | `n3-rectangle` Le jardin | géométrie | Un jardin rectangulaire a une aire de 24 m² et une largeur de 4 m. Quel est son périmètre, en mètres ? | 20 | number | original |
| 4 · CM1 | `n3-menteurs` Vrai ou faux ? | logique | Ana dit : « Bob ment. » Bob dit : « Cléo ment. » Cléo dit : « Ana et Bob mentent tous les deux. » Chacun dit toujours la vérité ou ment toujours. Qui dit la vérité ? | Bob | choice: Ana / Bob / Cléo / Personne | original |
| 4 · CM1 | `n3-pages` Le petit livre | dénombrement | Pour numéroter les pages d'un livre de la page 1 à la page 25, combien de chiffres faut-il écrire en tout ? | 41 | number | original |
| 4 · CM1 | `n3-balance` La balance | nombres | 3 pommes pèsent autant que 2 poires. Une poire pèse 150 g. Combien pèse une pomme, en grammes ? | 100 | number | original |
| 4 · CM1 | `n3-grille` Le grand quadrillage | géométrie | Combien de carrés vois-tu dans ce quadrillage ? Compte toutes les tailles ! (figure) | 14 | number | original |
| 4 · CM1 | `n3-ages` Le triple | nombres | Lou a 8 ans et sa mère 32 ans. Dans combien d'années la mère aura-t-elle exactement 3 fois l'âge de Lou ? | 4 | number | original |
| 4 · CM1 | `n4-chiffre1` Le chiffre 1 | dénombrement | On écrit tous les nombres de 1 à 20. Combien de fois écrit-on le chiffre 1 ? | 12 | number | original |
| 4 · CM1 | `f25-lasido` LA SI DO | dénombrement | Clara joue les notes LA, SI, DO par groupes de 4 (par exemple LA-SI-DO-SI). Dans chaque groupe : il y a les 3 notes, deux notes qui se suivent sont différentes, et la première note n'est pas la même que la dernière. Combien de groupes différents peut-elle former ? | 12 | number | FFJM 2025 |
| 4 · CM1 | `f25-pions` Les 9 pions | dénombrement | Neuf pions numérotés sont posés sur cette grille. Mathilde veut retirer 3 ou 4 pions gris, mais garder le 5 (le jaune). Le total des numéros des pions qui restent (avec le 5) doit être 25. Combien y a-t-il de façons différentes de faire ? (figure) | 10 | number | FFJM 2025 |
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
- Small ideas offered and not yet taken up: varied phrases or a name for the pirate, and an updated explainer.

Design artifacts made along the way: 4 interface mock-ups (treasure island chosen), 9 win animations (confetti rain chosen, made longer, pirate added) and 4 map proposals (mist chosen).