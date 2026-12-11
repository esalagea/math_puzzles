# Decisions log

This file records the decisions taken with the owner, and *why*. It is the contract
for future work on the app: read it before changing the star economy, the games room,
or anything that spends what a child earned. Each entry says what was decided, what it
rules out, and what is still free to change.

Last updated: 2026-12-11, with the first version of the games room.

---

## 1. What a star is

**A puzzle is worth 1, 2 or 3 stars, according to its own difficulty.** It is a property
of the puzzle, next to its text, not something computed from the island.

- 1 = easy, 2 = core, 3 = hard (the same scale as `tier` on islands 1 and 2).
- Islands 3 to 7 are not sorted yet, so every puzzle there is worth the default, **2**.
  Sorting them later is a content task, not a code change.

**A solve pays the full value, once.** First time a puzzle is solved it pays its 1/2/3
stars, whether or not a hint was used and however slow the answer was. A later replay of
the same puzzle pays nothing.

Why: the old rule paid `3 × island`, so the same clean answer paid 3 stars on island 1
and 21 on island 7. That made any fixed game price meaningless — the same price was a
fortune for a CP child and a rounding error for a CM2 child. With the value on the
puzzle, a star is a star on every island and a price list can be written once.

Consequences that are deliberate:

- **Answering easy puzzles to earn stars is allowed and needs no policing.** It works,
  and it is slow: 1 star per puzzle, with a replay paying nothing.
- **A helped or slow solve pays the same as a clean one.** Difficulty lives in the
  puzzle's value, not in how the answer was reached. This is simpler for a child to
  understand and simpler to keep honest.

Ruled out: an island multiplier, a hint penalty, a second-try penalty, bonuses, streaks
of bonus stars, and any other rule that makes a puzzle pay something other than its value.
**Raising game prices is the only correction mechanism**; earning values stay put so the
balance keeps its meaning.

---

## 2. What a game costs, and what you buy

**Each game declares its own price in stars, and its own definition of a round.**
Paying the price buys exactly one round. What a round means belongs to the game ("une
manche = 60 secondes", "un plateau", "un niveau"), and the game says so in one line under
its name in the games room.

- The price is written **where the game is written**, not in a separate price list, so
  changing a game's length and forgetting its price is impossible.
- Charged **when the round starts**. No refunds, no partial credit: a round started is a
  round paid. The confirmation screen says so before the first purchase.
- **Games never pay stars.** A flag, a sticker, a line in the notebook is fine; currency
  is not, or the loop funds itself.

Ruled out, for now: free play, a daily gift, a piggy bank, time-based pricing (so many
stars per minute), per-level unlocking, and parent-set caps. Every one of those adds a
concept a child must hold; they can be added later on top of this, but nothing in the
current design depends on them.

---

## 3. The balance

**The balance is kept; it is never reset.** Children keep every star already earned, even
though those stars were earned under the old rule and are now worth more than they were.
If the arcade feels too generous, **prices go up** — the balance and the earning values
do not move.

Two numbers are tracked separately:

- `stars` — what can be spent.
- `earned` — the total ever earned, so "X étoiles gagnées" in the notebook stays true
  after a purchase.

Spending happens **only in the games room**, at the start of a round. A game can report a
score; it can never credit or debit stars itself.

---

## 4. What happens when a child leaves a round

**A round is paid for, played, and finished. There is no resume.**

Leaving a round ends it: the stars were spent at the start, the score up to that point
stays in the record, and the room offers no "reprendre" — a new round means paying
again. The button says so plainly ("Quitter la manche"), and the room says so too
("une manche, c'est une manche : quittée en route, elle est terminée").

Why the simpler rule: a half-played round sitting in storage needs a resume button, a
"manche en cours" marker, an abandon button, and a decision about whose clock is running.
That is a lot of interface for something a child meets rarely, and it was the one part of
the room nobody could find. If pauses are ever wanted, they come back as a deliberate
feature with their own screen, not as a hidden stored round.

**Progress is still saved** — the record, the levels cleared, everything a game wants to
remember between visits. Only the round in progress is not.

## 5. Saved game state

**Each game saves its own state on the device, as one JSON blob under a key named after
the game.** The games room only reads and writes the blob; the shape inside is the game's
own business.

- Same storage mechanism as the app's progress (device storage, with the existing
  fallback when storage is blocked).
- Each blob carries a small version number. If a game changes its shape, it must ignore
  or discard an old blob rather than crash on it.
- Two kinds of state live inside the blob, and both are named explicitly:
  - **progress** — best score, levels cleared, streak: permanent, belongs to the game;
  - the round in progress is **not** saved (section 4): its state lives in memory for the
    duration of the round and disappears with it. The envelope keeps a `paused` slot for a
    future deliberate pause feature, but nothing writes to it and no screen reads it.
- Each game has its own "recommencer" that clears its own blob and nothing else.

Ruled out: a shared cross-game save file, game state stored inside the app's main progress
object, and any game writing to another game's key.

---

## 6. Where the numbers live

Three kinds of number, three places, and no duplicates anywhere:

1. **What a puzzle pays** — with the puzzle, in `math-app/problems.json`, as
   `"stars": 1|2|3` (missing means 2). One function in `engine.js` turns that into
   currency; nothing else computes a second copy.
2. **What a game costs** — in the game's own file, in its declaration, beside its
   definition of a round and its picture.
3. **Interface rules that only look like numbers** (the round length of the first game,
   its target score) — in the game's declaration too.

The two dials a parent may want to turn are therefore two short, readable places: the
`stars` field on a puzzle, and the `price` line in a game. If adjusting needs a hunt
through files, it will not get done.

---

## 6b. How the games room looks

**The room is a grid of tiles, and a tile is the game's own picture, its name and its
price. Asking to play shows a second, larger picture: a real snapshot of the game.** The picture — one small inline SVG, declared by the game — is the main thing;
the text is reduced to a name, a price, and one short line (the record, the round, or how
many stars are missing). No paragraph per game.

Why: a child who cannot read yet picks a game by looking at it, exactly as with the
puzzle figures. A card of French prose is a card for the parent, not for the child.

- The picture is declared by the game (`art`) and the snapshot too (`snapshot`), like its
  price, so adding a game still means editing one file. A game without either fails a test.
- The snapshot is a real view of the game (the clock, the score, the board as it looks),
  drawn from the game's own palette — not the tile icon enlarged, and not a screenshot of
  the app. It appears in the panel that asks for the price, so the child sees what the
  stars buy before paying.
- The picture must not carry a script, a link, or text that the tile itself already
  shows. It is decoration, not a second copy of the interface.
- The room is reachable from two places: an icon in the header (next to the map icon) and a
  button on the home screen. A child inside a puzzle should not have to go home first.
- A paused round is marked on the tile ("manche en cours"), and an unaffordable game is
  dimmed but still visible, with the shortfall spelled out.

## 6c. The second game, and what makes a game a game

**A game must be playable with one finger, without reading, and must end by itself.** The
second game is *Le petit dino*: a dinosaur runs, cacti come at him, tap to jump. One round
is one run with three hearts; the run ends when the hearts are gone.

- **Two ways to fail, no timer.** The first game is a clock the child races; this one is a
  reaction the child learns. Both end a round without anyone having to watch the clock.
- **Three hearts, not one mistake.** A child who mistimes once still has a round. Losing
  costs a heart, and the cactus that was hit is cleared so the same mistake is not charged
  twice. The hearts are **counted out**: three drawn hearts, the spent ones greyed, and the
  number in a badge beside them — a child who cannot count the hearts yet still reads
  "2". Losing a heart shakes the board for a quarter second, so it is felt, not missed.
- **The jump is forgiving.** The hitbox is shrunk on both sides, so a child who *just*
  clears a cactus clears it. A game that punishes the last pixel teaches nothing.
- **Start slow, climb steadily, stop at a ceiling.** The run opens at 120 px/s — roughly
  two cacti every three seconds — and rises along a gentle curve for four minutes to 460
  px/s, then holds. There is no step, no level change, no surprise: between two cacti the
  pace only ever gets a little faster. A child who is improving at the same rate as the
  game never hits a wall, and the game never becomes impossible either.
- **Every cactus must be clearable, and that is checked, not hoped.** A cactus is only
  dangerous while it passes the dino, and one jump spends ~0.65 s above the tallest
  cactus. Widths are capped so that the worst case (a paired cactus, at the slowest
  speed) passes in less time than that. The tests sweep the speeds and assert it; a
  simulated careful player clears 250 s and ~240 cacti, so the ceiling is human.
- **Cacti are big, and sometimes paired.** A tall one stands above the dino, a short one
  is chest-high; a fifth of the time two narrow ones stand side by side, which is one
  jump. Size is what makes them read at a glance; the spacing is what keeps them fair.
- **It is drawn on a canvas**, in a fixed 480x200 space scaled by CSS: physics in those
  units, so it feels the same on a phone and on a laptop. The tile icon and the snapshot
  stay inline SVG like every other game's.
- **One control, repeated three ways**: tap the field, press Space (or Z / W / Up), or use
  the Sauter button. The button exists for a child who does not guess that tapping works.
- **Switching app freezes the run, leaving ends it.** A notification must not cost a life;
  walking away must still end the round (section 4).

The price is 2 stars: cheaper than the first game because a round is shorter and ends
sooner.

## 6d. The third game: the flipper, and what a ball game must not do

**A flipper is not a pinball machine.** A real pinball table is a box the child cannot see
into: a ball leaves the flipper at an angle, bounces off three bumpers and comes back
somewhere else. That is a game for someone who already knows pinball. This one is built
so that a six-year-old can see the whole table, understand one rule, and get better.

The table, in one sentence: **the ball bounces off the walls the way light bounces off a
mirror, and the two bats at the bottom are the only thing that sends it back up.**

- **The bounce is a mirror, and it is honest.** When the ball meets a wall at an angle, it
  leaves at the same angle on the other side, at the same speed. Nothing is random: the
  same shot always gives the same bounce, so a child can *learn* the table. That is what
  makes a ball game teach anything.
- **The bats are hinged on the side walls, and they are long.** The rounded end of each bat
  sits against its wall: there is no outlane and no gap, so a ball can never fall *behind* a
  bat. The only way past them is the drain between the two tips — and that drain is
  deliberately narrow (about 27 px on a 320 px table, against a 14 px ball). Players said
  the first table was too hard; a wide drain in the middle of the table was the reason, so
  the bats grew from 80 to 136 units and their hinges moved to the walls.
- **A bat at rest is a slope, not a trampoline.** The bats rest sloping down toward the
  middle. A ball that lands on a bat nobody lifted loses most of its bounce and runs down
  the slope into the drain; only a flipped bat throws the ball back up the table. The slide
  starts from the ball's own speed, so landing on a bat spends the ball's energy instead of
  resetting it. This is the rule that keeps the game a game, and it was measured, not
  assumed: with bouncy bats a table nobody touches broke 9 to 12 bricks (about what a
  careful player does); with sliding bats it breaks 4 against 16.
- **One control per half.** Tap the left half of the table, or press the left arrow, and
  the left bat swings; the right half and the right arrow for the right bat. The space bar
  lifts both, so a child who presses "the big key" is never wrong. Two big buttons under
  the table do the same on a phone.
- **Three balls.** A ball that falls past the bats is lost; the round ends after the third.
  Three drawn balls, the spent ones greyed, and the number in a badge — the same counting
  device as the dino's hearts, so the room needs to teach it only once.
- **Points are literal.** A brick is worth one point, and the line in the bar says how many
  bricks have been broken. No combo, no multiplier, no bonus.
- **The bricks are laid in patterns a child can read**: three rows, a pyramid, a diamond, a
  checker, two towers. Comparable sizes (16 to 21 bricks), different shapes, so the third
  game is also a little geometry without saying so. One table is picked per round, and its
  name is shown above the board.
- **The table gets no faster.** Unlike the dino, this is not a race: the ball keeps one
  speed (gravity bends its path, then the speed is restored), and the challenge is aim. A
  careful player's round lasts about 20 to 25 seconds; nothing is timed, and a child can
  take as long as they like over a shot.
- **A ball can never get stuck.** Four rules, all found by sweeping the physics rather than
  by watching: a minimum bounce angle stops a ball sliding along a wall for ever; a lost
  ball stops existing at once, so it can never sit under the floor counting lives down; a
  ball that has barely moved for 0.9 s is pushed back into play (a ball can come to rest
  against the end of a bat); and a ball that keeps moving but has touched no brick and no
  bat for five seconds is nudged too, because a corner orbit can bounce between two walls
  for ever (`QUIET_MAX`). The two valves are deliberate, visible help and they are rare.
  The tests check every frame of forty rounds for escapes, flat travel, speed drift and
  frozen balls, and assert that a ball left on a resting bat is lost in under two seconds
  while giving the player at least half a second to react.
- **The table is drawn on a canvas** in a fixed 320x420 space, scaled by CSS; the tile
  picture and the snapshot stay inline SVG, like every other game. The physics lives in
  pure functions (startRound, advance, simulate) above the drawing code, which is how the
  tests play the table without a screen.
- **A table is portrait, so a phone suits it.** It is capped at 340 px wide and its height
  is capped by the viewport, so it fills a phone and stays a table on a laptop: no
  rotation, no sideways bats, no controls moving under a thumb.
- **A ball is lost the moment it is through the drain**, under the tips, and the hole is
  drawn there. It does not slide on for another seventy pixels: a ball that visibly vanished
  somewhere else reads as a bug, not as a rule.
- **The palette is the app's own**: cream playfield, wooden frame, coral bats, gold ball.
  The room is a children's book, not an arcade cabinet.
- **Switching app freezes the ball; leaving ends the round** (section 4).

The price is 2 stars, like the dino: a round lasts as long as three balls do.

## 6e. The fourth game: the targets, and why it is a squirt gun

**The game is a pistol that shoots at things, and the thing it shoots at is a sum.** Targets
float up the middle of an island, each carrying a small calculation ("7 + 5", "3 × 4"). A
shot that lands on one knocks it down, and the answer typed on the pad is the number that
target carried. So the arithmetic is the point, and the pistol is how the child points at it.

- **It is a water pistol, and that is a deliberate choice.** The request was a pistol game;
  this is an app for six-year-olds, inside a treasure-island theme, with a palette of sea,
  parchment, wood and gold. A revolver would be the only gun in the whole app. The water
  pistol is drawn with a fat round barrel, a bright jet and a splash: it soaks things, it
  never hurts them, and a missed target is simply washed. Nothing in the game falls over, so
  nothing needs a "game over" caused by a hit.
- **A target is always shootable.** It appears a hand's width above the pistol, not halfway
  up the sky: a target that appears already past the barrel is one the child can only watch.
  The tests fire at every spawn and require a hit on the first frame.
- **A shot costs a jet; a wrong answer costs nothing.** Twelve jets (fourteen now) close a
  round: it ends when the pistol is empty, or after six targets have floated away. There are
  no lives taken by a bad sum: the arithmetic is the work, not a punishment. Two wrong
  answers and the target drifts off, and the child can try the next one.
- **A target waits to be answered.** The one in hand stops climbing, so a slow reader is not
  punished for being slow, but the hold is not forever (nine seconds): a child who shot one
  just before it left the top can still answer it, and one who put the tablet down does not
  come back to a frozen board.
- **It uses the same pad as a puzzle card.** Under the picture, five columns, 1–9, delete,
  0, OK, and the same rule as section 6f: the soft keyboard never covers the board.
  The number being typed shows next to its sum ("15 − 4 = 1?"), so the child can see the
  calculation and their answer at once.
- **The sums are CP and CE1 sums, written in digits** (section 7): one operation, a whole
  answer up to 100, and every answer checked in the tests against the operation it came from.
- **The record is the best number of targets knocked down**, kept between visits like the
  other games' records (section 5). A round is never resumed (section 4).

Ruled out: a moving pistol dragged with a finger (a child drags it too far and loses track of
where it is — it pivots in place and points where the finger touches); targets that fall from
the sky (a target coming down toward the child reads as something to dodge, not to shoot);
and any scoring where a wrong sum costs a life.

## 6g. The fifth game: la méduse, or a game with no maths in it at all

**The request was a shooting game with nothing to calculate, and it is exactly that.** A
little boat slides along the shore; jellyfish come down the water toward it; the child slides
the boat under one and holds the trigger. One finger left, one finger right, one thumb on the
fire button. There is no sum on the board, nothing to type, and nothing to read: three hearts
and a count of jellyfish soaked.

- **A game may be only a game.** Every other game in the room has arithmetic inside it, which
  is the point of the room. This one is the exception a child is allowed to ask for: a few
  minutes of reflexes, bought with stars earned by working. It costs the same 2 stars as the
  other short games, so it is not a cheaper way to spend a break than the games that teach.
- **The jellyfish come down, not up.** The first version had them rise from under the boat,
  and the measurements killed it: the boat sits on the shore, so a jellyfish surfaced within
  a second of the hull and the child had no time to react at all (a bot that aims perfectly
  lost the round in five seconds). Coming down, each one appears at the top of the board with
  the whole height of the screen to cross — four to seven seconds — and that crossing IS the
  aiming time. "Move, aim, shoot, clear the sky" is also the loop a six-year-old already
  knows from every game they have played.
- **Aim is required, and aim is possible.** The jellyfish is 22 px wide against a 46 px boat,
  so being roughly in the area is not enough; a jet fired beside one misses, and the tests
  assert both the hit and the miss. The jet itself is a short segment, tested as a segment, so
  a fast shot can never step over a jellyfish between two frames.
- **Fire is a rhythm, not a hose.** Holding the trigger fires every 0.42 s; tapping gets every
  shot it asks for. A held thumb therefore becomes a metronome the child can aim with, and
  the game never turns into a spray that wins by itself.
- **One heart per arrival, and the arrival is visible.** A jellyfish that reaches the
  waterline splashes red where it landed, and the board goes red for a moment; the flash is
  also a moment of grace, so two arriving together cost one heart, never two. This is the
  same rule as a target escaping on the island of targets, so the two games punish the same
  mistake in the same way.
- **One round is twenty jellyfish.** The round ends when they have all been dealt with, or
  when the third heart is gone; the waits between arrivals shorten and the water admits one
  more as the round goes on (three at first, five at the end). Measured: a child who aims
  beats all twenty without losing a heart in about 21 s, a sloppy one soaks around twelve,
  and a child who never fires loses in eleven seconds. A round must end, and it does.
- **It is the same toy pistol as on the island of targets**: fat blue barrel, bright jet,
  splash. Nothing in this app hurts anything, and a soaked jellyfish is not a dead one — it
  splashes and is gone. Each jellyfish is drawn with a face, so it is a character and not a
  target.
- **Three buttons under the board: ◀, fire, ▶**, each held down rather than tapped, with the
  words kept in `aria-label` (section 6f's rule about icons). The arrow keys and A/D work too,
  a tap on the water puts the boat under the finger, and Space (or Up) fires.
- **The record is the best number of jellyfish soaked**, kept between visits (section 5); a
  round is never resumed (section 4).

Ruled out: jellyfish rising from under the boat (no reaction time, see above); a score with
levels or a finish line in the middle of the round (the round ends by itself, that is the
whole shape of a game here); jellyfish that home in on the boat (a dodge must always be a side
step, never a guess); and a heart lost per frame while a jellyfish sits on the hull (one
arrival, one heart).

## 6f. How a child answers, and how the card ends

Four decisions about the screen a puzzle is played on, all taken after watching a child
play on a tablet: the on-screen number pad is **on from the start**, the way to the next
puzzle is **brought into view**, the tools are **icons rather than sentences**, and the
celebration is **confetti only**.

- **The number pad is on by default.** It used to be off, and to answer at all the child
  had to find a small key, press it, and only then type. On a tablet that key was the
  hardest thing on the screen to hit, and it was the one button that had to be hit first.
  So `keypad` starts `true` and is saved with the progress: a child who prefers the
  device's own keyboard can still close the pad, and the choice is remembered. An older
  save that has no `keypad` field is upgraded to `true` — it was written when the pad was
  off, but nobody asked for it to be off, and the pad is the rule now. With the pad open,
  the field shows the number being typed as the biggest thing on the card (46 px), is
  read-only, and asks for no phone keyboard; the "Creuser ici !" button hides while it is
  open, so there is one place to type.
- **The way on is brought into view, and each new card starts at its top.** The answer
  panel (pad, correction, explanation) is taller than a tablet held upright, so the
  "Énigme suivante" button was below the fold and a child had to scroll before *every*
  question. The button is now a full-width bar, and after an answer it is scrolled into
  sight by the smallest amount that shows it, clearing the sticky header. The next card
  then scrolls back to its top, so a child never lands halfway down a statement they have
  not read.
- **A tool is a picture, not a sentence.** The hint button said "Regarder la boussole (indice)",
  "Accueil" said *Accueil*, and the way back said *Retour*. A six-year-old does not read any of
  that before tapping it, so each of those is now its icon alone: a compass, a house, an arrow.
  The words are still there for whoever needs them — `aria-label` for a screen reader, `title`
  for the tooltip — but they take no room on the screen. An icon-only button is therefore never
  an unlabelled button: it always carries its word and is at least 58 px square, which a child's
  finger can hit without aiming. What stays in words is what is *not* a way out or a tool: the
  answer, the price of a game, "Énigme suivante", and the one hint line itself.
- **No character in the celebration.** The little wave was removed, not hidden: the result
  panel already says "Trésor trouvé !", and a figure standing over the page was one more
  thing to read. Confetti only, which never blocks a tap.

Ruled out: making the pad state a device setting rather than part of the save (it is the
child's choice, and it has to survive a reload); skipping the scroll and shrinking the
panel instead (the pad and the explanation both have to stay legible).

---

## 7. What a puzzle card looks like

**A picture first, words second.** A child of six reads slowly and counts fast; every
card should say as little as possible and show the rest. When a card can be drawn, it is
drawn: the statement shrinks to the question, and the situation lives in the figure.

**The rule that decides what a figure may show: a figure must never hand over its answer.**

- What the child is meant to **count** is drawn singly, large, and few: four sweets in an
  open bag, seven beads, three hens.
- A quantity that must be **worked out** is never drawn one by one. Either it sits in a
  **closed container carrying a number** (a bag marked 10, a box marked 60, a packet
  marked "9 paires"), or it is drawn **too densely to count** (a full ten-frame, a
  ten-rod whose ten sticks are hatched, a block of sixty beads in one tight grid). Either
  way the number is read or calculated, not counted.
- **The worked example** (the card the parent was shown): *"Tom a 3 sachets. Dans chaque
  sachet, il y a 4 bonbons. Combien de bonbons a-t-il en tout ?"* becomes **one open bag
  with its 4 sweets drawn**, then a plus sign and **three closed bags**, then "=" and "?".
  The child sees what a bag holds, sees that there are three bags, and multiplies. It
  cannot arrive at 12 by counting.
- **Operations are drawn as operations**: × 2 with one set showing, ÷ 10 with one packet
  showing and the total in a closed box. The picture carries the reasoning, not just the
  numbers.
- **A figure is never a second copy of the statement.** Names, question marks and numbers
  that the text already says are left out, unless the puzzle needs them laid out (a row of
  cards to rank, a ladder to read).
- **Any figure prints no number that answers the question on its own.** It may show the
  numbers to choose from (four cards to pick the even one), never the computed result.
- **All text in the figure is in French, and the figure has a spoken label** (`aria-label`)
  saying what it shows, for a screen reader.

A card whose statement is still a paragraph and whose answer is not a drawing waits for a
later pass: reworking a card means redesigning its picture, checking that counting cannot
give the answer, and shortening its words. About twenty cards per session is the honest
rate.

**On islands 1 and 2, the statement is arithmetic written in digits.** A six-year-old
reads "7 + 5 − 3 = ?" faster than "sept billes, plus cinq, moins trois", and the symbols are
what they meet on paper at school. So on the CP and CE1 cards no number is spelled out in
the statement or in the figure's spoken label, and every statement stays under about
forty-five characters. The words that remain are the question ("Combien en tout ?"), a
unit ("1 journée = ? heures"), or a situation the figure cannot carry on its own.

- **The voice still gets a sentence.** A screen reader reading "7 + 5 − 3" aloud is
  serviceable but dry, and symbols like ÷ are read badly or not at all. Each rewritten
  card therefore carries a `spoken` field: the same question in words, used only by the
  "Écouter l'énigme" button. The card itself never shows it.
- **A unit of time, money or length keeps its word** ("1 heure = ? minutes"), because the
  word *is* the thing being asked about.
- Grammar decides the rest: "les 2 cases" is written with a digit, "les deux cases" is
  read aloud as grammar. The hints keep their prose ("un nombre pair se partage en deux"),
  but a number that is an operand in a hint is a digit too ("2 fois le même nombre").

Ruled out: a global search-and-replace over every card, and the same treatment above CE1 —
CE2 and up read word problems fluently, and those cards are prose on purpose.

## 8. What is deliberately left open

- Sorting islands 3 to 7 into 1/2/3 (they currently all pay 2).
- Whether to add more games, and whether a long game should cost more than a short one
  (it can: a game sets its own price).
- Whether a round should ever be pausable. Not now (section 4).
- Whether the arcade needs a time cap or a parent switch. Not built.
- Whether the notebook should show stars spent as well as earned. Not built.
- The first game's price (3 stars) and round length (60 seconds): first guesses, to be
  adjusted once children have played. Same for the dino's 2 stars and three hearts.
- Which remaining prose cards get a picture next: the CP and CE1 cards that still read as
  a paragraph (the red-and-blue socks riddle is drawn; the rest of island 2's word
  problems are next).
- Whether the dino ever gets more than cacti (birds to duck, gaps to jump). Not built: one
  obstacle is enough for a first real game.
- Whether the flipper ever gets what a pinball has (bumpers, a bonus lane, a multiplier).
  Not built on purpose (section 6d): the table is as simple as the dino's one cactus.
- Whether a hard table should pay more than an easy one. Today every table is one round at
  the same 2 stars.
- Whether a perfect run should ever end on its own (a finish line, a distance). Today the
  run only ends when the hearts are gone, which is what "until failure" means.

---

## 9. Rules that must survive any future change

1. **One place decides what a puzzle pays.** No screen or game computes its own star value.
2. **One place decides what a game costs.** The game declares it; the games room reads it.
3. **Only the games room spends stars**, and only at the start of a round.
4. **No game ever credits stars.**
5. **The balance is never reset, and earning values never move to fix a pricing problem.**
6. **Game state is saved per game, in JSON, versioned, and never inside the main progress
   object.**
7. **A round is never resumed.** Paying buys one round, played now; leaving ends it.
