/* Adaptive engine: pure logic, no DOM. Works in the browser (window.Engine) and in Node (require). */
(function (root) {
  const KEY = 'ffjm-proto-v1';
  const MAX_LEVEL = 7;
  const NEED = 3;            // kept for the old save format and for tests
  const DROP_AFTER = 3;
  const TYPICAL_MS = { 1: 60000, 2: 75000, 3: 90000, 4: 120000, 5: 150000, 6: 180000, 7: 240000 };

  // ---- progression on tiers (islands 1 and 2 only; other islands keep the old rules)
  const TIERED = [1, 2];     // islands where each puzzle has a difficulty tier
  const UP = 6;              // evidence score that promotes to the next tier
  const DOWN = -4;           // evidence score that sends the child back a tier (silently)
  const PROMOTE_MIN_Q = 3;   // at least 3 different questions must have earned it
  const PROMOTE_MIN_TOP = 2; // and 2 of them at the current (top) tier
  const PROBE_PASS = 2;      // 2 correct out of 3 opens the next island
  const PROBE_LEN = 3;
  const PROBE_RETRY = 8;     // questions answered before a failed belt may be offered again

  function fresh() {
    return {
      v: 1, level: 1, streak: 0, missStreak: 0, turn: 0, stars: 0, earned: 0, history: {},
      tier: 1,                 // 1..3 inside a tiered island
      ev: 0,                   // evidence score (-4..+6), never reset by one miss
      evQ: 0, evTier: 0,       // how many questions / top-tier questions built the score
      probe: null,             // { island, ids: [...], asked: [...], answers: [true/false] }
      probeAsked: {},          // island -> turn of the last offer (so we don't nag)
      slide: null,             // island the child walked down from on the map, if any
      quiet: null,             // a demotion to announce at the next session, not now
      keypad: true             // the number pad is ON by default (a child has no keyboard)
    };
  }

  // Fill in whatever an older save is missing; never move the player backwards.
  function upgrade(s) {
    if (s.level > MAX_LEVEL) s.level = MAX_LEVEL;          // saves from when there were more islands
    if (typeof s.stars !== 'number') s.stars = 0;          // saves from before stars existed
    // Older saves earned their balance under the `3 × island` rule. The balance is kept as
    // it is (decisions.md, section 3); the earned total simply starts from it.
    if (typeof s.earned !== 'number') s.earned = s.stars;
    if (!s.history) s.history = {};
    if (typeof s.tier !== 'number' || s.tier < 1 || s.tier > 3) s.tier = 1;
    if (typeof s.ev !== 'number') s.ev = 0;
    if (typeof s.evQ !== 'number') s.evQ = 0;
    if (typeof s.evTier !== 'number') s.evTier = 0;
    if (s.probe === undefined) s.probe = null;
    if (!s.probeAsked) s.probeAsked = {};
    if (s.quiet === undefined) s.quiet = null;
    if (s.slide === undefined) s.slide = null;
    // the number pad is now the default. It used to be off, and a child on a tablet had to
    // find a tiny key before being able to answer at all.
    if (typeof s.keypad !== 'boolean') s.keypad = true;
    return s;
  }

  function load(storage) {
    try {
      const s = JSON.parse(storage.getItem(KEY));
      if (s && s.v === 1 && s.level >= 1) return upgrade(s);
    } catch (e) { /* storage missing or blocked */ }
    return fresh();
  }

  function save(state, storage) {
    try { storage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function reset(storage) {
    try { storage.removeItem(KEY); } catch (e) { /* ignore */ }
    return fresh();
  }

  // ---- tiers ------------------------------------------------------------
  const tiered = level => TIERED.indexOf(level) >= 0;

  function tierOf(p) {
    // only islands 1 and 2 carry a tier today; elsewhere the island is the difficulty
    return p && typeof p.tier === 'number' ? p.tier : (tiered(p && p.level) ? 2 : 1);
  }

  // ---- choosing the next question --------------------------------------
  // In a tiered island: the current tier, unseen first, then the ones that were
  // missed, the least recently seen first, never the one just played.
  // Solved questions only come back when the tier is exhausted (revision).
  function pick(state, problems, lastId) {
    if (state.probe) {                       // the probe decides the next question
      const next = state.probe.ids.filter(id => state.probe.asked.indexOf(id) < 0)[0];
      const q = problems.filter(p => p.id === next)[0];
      if (q) return q;
    }
    let pool = problems.filter(p => p.level === state.level);
    if (pool.length > 1) pool = pool.filter(p => p.id !== lastId);
    if (!pool.length) return null;
    if (tiered(state.level)) {
      const seen = p => state.history[p.id];
      const solved = p => (state.history[p.id] || {}).solved;
      let tier = pool.filter(p => tierOf(p) === state.tier);
      if (!tier.length) tier = pool.filter(p => tierOf(p) === 2);
      if (!tier.length) tier = pool;
      const fresh = tier.filter(p => !seen(p));
      const missed = tier.filter(p => seen(p) && !solved(p));
      const done = tier.filter(p => solved(p));
      const rank = fresh.length ? fresh : (missed.length ? missed : done);
      const last = p => (state.history[p.id] || {}).lastSeen || 0;
      return rank.slice().sort((a, b) => last(a) - last(b))[0] || null;
    }
    const rank = p => {
      const h = state.history[p.id];
      if (!h) return 0;
      return h.solved ? 2 : 1;
    };
    pool.sort((a, b) => {
      const r = rank(a) - rank(b);
      if (r) return r;
      const la = (state.history[a.id] || {}).lastSeen || 0;
      const lb = (state.history[b.id] || {}).lastSeen || 0;
      return la - lb;
    });
    return pool[0] || null;
  }

  // ---- answers ----------------------------------------------------------
  function check(problem, answer) {
    if (problem.type === 'entier') {
      const n = parseInt(String(answer).replace(/\s/g, ''), 10);
      return n === problem.reponse;
    }
    return answer === problem.reponse;
  }

  // Stars for one puzzle: 3 = first try without hint, 2 = one helper (hint or 2nd try), 1 = both, 0 = not solved.
  // Multiplied by the puzzle's level, so harder puzzles are worth more (level 3, perfect = 9 stars).
  const STAR_DEFAULT = 2;    // islands 3-7 are not sorted yet, so their puzzles pay this

  // What a puzzle is worth: the puzzle's own value (docs/decisions.md, section 1).
  // The value sits on the puzzle as `stars`; when it is missing, the default is used.
  function valueOf(problem) {
    const v = problem && problem.stars;
    return (v === 1 || v === 2 || v === 3) ? v : STAR_DEFAULT;
  }

  // Stars for one solve. Full value, whichever way it was solved; nothing for a miss.
  // A puzzle pays once: `history[id].earnedThis` records that it has paid.
  function starsFor(outcome, problem) {
    if (!outcome || !outcome.correct) return 0;
    return valueOf(problem);
  }

  function autoHint(state) {
    return state.missStreak >= 2;
  }

  // How a puzzle on the map reads: 'new' never seen, 'missed' seen but never solved, 'solved' found.
  function mark(state, id) {
    const h = state.history[id];
    if (!h) return 'new';
    return h.solved ? 'solved' : 'missed';
  }

  // Nearest island in direction dir (+1 or -1) that has puzzles; empty islands are skipped. null if none.
  function step(level, dir, problems) {
    for (let l = level + dir; l >= 1 && l <= MAX_LEVEL; l += dir) {
      if (!problems || problems.some(p => p.level === l)) return l;
    }
    return null;
  }

  // Spend stars for one round: the only code in the app that takes stars away. The games
  // room calls it; a game never does. Returns false when the balance is too low.
  function spend(state, price) {
    const p = Math.round(Number(price));
    if (!(p > 0) || (state.stars || 0) < p) return false;
    state.stars -= p;
    return true;
  }

  // The child picked this island on the map: they stay there, and failures bring them
  // gently back to where they were (the bottom tier of it), never higher by themselves.
  function walkTo(state, level, problems) {
    if (!problems || !problems.some(p => p.level === level)) return false;
    state.level = level;
    state.tier = 1;
    state.streak = 0; state.missStreak = 0;
    state.ev = 0; state.evQ = 0; state.evTier = 0;
    state.quiet = null;
    // Going down by hand resets the habit; going up by hand is the new aim, and
    // three clean answers take the child back to it from below.
    state.slide = level > 1 ? level : null;
    return true;
  }

  // Walking an island by hand costs nothing but the running counters: stars and history
  // stay. If the current island has no puzzles, move to the nearest one below (or above) that has some.
  function settle(state, problems) {
    if (problems.some(p => p.level === state.level)) return;
    const l = step(state.level, -1, problems) || step(state.level, 1, problems);
    if (l) { state.level = l; state.streak = 0; state.missStreak = 0; state.tier = 1; state.ev = 0; }
  }

  function isClean(problem, outcome) {
    return !!outcome.correct && outcome.tries === 1 && !outcome.hintUsed &&
      (outcome.slow ? false : (outcome.ms == null || outcome.ms < 2 * (TYPICAL_MS[problem.level] || 120000)));
  }

  // What one answered question is worth, as evidence about the child's level.
  // A tier-3 clean win is worth three tier-1 ones, so easy questions cannot
  // carry anyone upward. Nothing ever resets the score to zero.
  // What an answer is worth as evidence, by the tier of the question asked.
  // A wrong answer on the easiest tier costs less than one on the top tier: a
  // beginner who tries should not be pushed away from the game.
  const WORTH = { 1: { clean: 1, miss: -1 }, 2: { clean: 2, miss: -2 }, 3: { clean: 3, miss: -2 } };

  function worth(problem, outcome) {
    const w = WORTH[tierOf(problem)] || WORTH[2];
    if (!outcome.correct) return w.miss;
    return isClean(problem, outcome) ? w.clean : 1;   // helped, slow or 2nd try
  }

  // The score needed to leave a tier, so a child on the easiest tier is not asked
  // for six clean answers where a child on tier 2 would need three.
  const UP_FROM = { 1: 3, 2: 5 };   // tier 3 never promotes: the belt does

  // ---- the probe: 2 correct out of 3 questions from the island above ----
  function probeIds(problems, level) {
    const above = step(level, 1, problems);
    if (!above) return null;
    // One easy question then two core ones, so a single unlucky topic cannot sink
    // the attempt. Islands 3+ carry no tiers: there the pool is used as it is.
    const pool = problems.filter(p => p.level === above && tierOf(p) <= 2);
    const draw = (list, n) => {
      const bag = list.slice(), out = [];
      while (out.length < n && bag.length) out.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0]);
      return out;
    };
    const easy = draw(pool.filter(p => tierOf(p) === 1), 1);
    const core = pool.filter(p => easy.indexOf(p) < 0 && tierOf(p) === 2);
    let taken = draw(core, PROBE_LEN - easy.length);
    if (taken.length < PROBE_LEN - easy.length)                 // not enough tier-2 questions
      taken = taken.concat(draw(pool.filter(p => easy.indexOf(p) < 0 && taken.indexOf(p) < 0),
        PROBE_LEN - easy.length - taken.length));
    const ids = easy.concat(taken).map(p => p.id);
    return ids.length === PROBE_LEN ? { island: above, ids: ids, asked: [], answers: [] } : null;
  }

  // Should the screen offer the next island now? Only at the top tier, never twice
  // in the same visit, and never while a probe is running.
  function probeOffer(state, problems) {
    if (state.probe) return null;
    if (!tiered(state.level) || state.tier < 3) return null;
    const above = step(state.level, 1, problems);
    if (!above) return null;
    const asked = state.probeAsked[above];
    if (asked && state.turn - asked < PROBE_RETRY) return null;   // just tried it
    return probeIds(problems, state.level);
  }

  // Begin the probe of the island above (the screen calls this when the child accepts).
  function startProbe(state, problems) {
    const p = probeOffer(state, problems);
    if (!p) return null;
    state.probe = p;
    return p;
  }

  // outcome: { correct, tries (1|2), hintUsed, ms, slow? , probe? }
  // Returns 'up' | 'down' | 'probe-pass' | 'probe-fail' | 'quiet-down' | null
  function record(state, problem, outcome, problems) {
    state.turn += 1;
    const h = state.history[problem.id] || { tries: 0, correct: 0, hintUsed: 0, solved: false };
    h.tries += 1;
    h.lastSeen = state.turn;
    h.ms = outcome.ms;
    if (outcome.hintUsed) h.hintUsed += 1;
    if (outcome.correct) { h.correct += 1; h.solved = true; }
    const earned = (h.earnedThis || !outcome.correct) ? 0 : starsFor(outcome, problem);
    if (earned) h.earnedThis = true;              // this puzzle has paid, once and for all
    state.stars = (state.stars || 0) + earned;
    state.earned = (state.earned || 0) + earned;  // the total ever earned, for the notebook
    h.bestStars = Math.max(h.bestStars || 0, earned);
    state.history[problem.id] = h;

    if (outcome.correct) state.missStreak = 0; else state.missStreak += 1;
    const clean = isClean(problem, outcome);
    if (clean) state.streak += 1; else if (!outcome.correct) state.streak = 0;
    if (state.streak > NEED) state.streak = NEED;

    // ---- the probe has its own scoring: 2 out of 3, and it never demotes
    if (outcome.probe && state.probe) {
      state.probe.asked.push(problem.id);
      state.probe.answers.push(!!outcome.correct);
      if (state.probe.answers.length >= PROBE_LEN) {
        const ok = state.probe.answers.filter(Boolean).length >= PROBE_PASS;
        const target = state.probe.island;
        state.probeAsked[target] = state.turn;
        state.probe = null;
        if (!ok) return 'probe-fail';                  // stay here, nothing lost
        state.level = target;
        state.slide = null;                            // a passed belt settles the map choice
        state.probeAsked = {};
        state.streak = 0; state.missStreak = 0; state.ev = 0; state.evQ = 0; state.evTier = 0;
        // passed effortfully -> start at the bottom of the new island; clean -> tier 2
        state.tier = clean ? 2 : 1;
        state.quiet = null;
        return 'probe-pass';
      }
      return null;
    }

    if (!tiered(state.level)) return legacy(state, problem, outcome, problems, clean);

    // ---- evidence inside the current island
    const need = UP_FROM[state.tier] || UP;
    const w = worth(problem, outcome);
    state.ev += w;
    if (w > 0) {
      state.evQ += 1;
      if (tierOf(problem) >= state.tier) state.evTier += 1;
    }
    if (state.ev > Math.max(UP, need)) state.ev = Math.max(UP, need);
    if (state.ev < DOWN) state.ev = DOWN;

    if (state.ev >= need && state.evQ >= PROMOTE_MIN_Q && state.evTier >= PROMOTE_MIN_TOP && state.tier < 3) {
      state.tier += 1;
      state.ev = 0; state.evQ = 0; state.evTier = 0;
      return 'tier-up';
    }
    // down a tier: decided now, shown at the next session (never mid-game)
    if (state.ev <= DOWN && state.tier > 1) {
      state.tier -= 1;
      state.ev = 0; state.evQ = 0; state.evTier = 0;
      state.quiet = { kind: 'tier' };
      return 'quiet-down';
    }
    // nowhere lower to go inside the island: offer the island below, quietly
    if (state.ev <= DOWN && state.tier === 1 && state.level > 1) {
      const below = step(state.level, -1, problems);
      if (below) {
        state.level = below; state.tier = 2; state.ev = 0; state.evQ = 0; state.evTier = 0;
        state.quiet = { kind: 'island', to: below };
        return 'quiet-island';
      }
    }
    return null;
  }

  // A note shown once, at the next session, then forgotten.
  function takeQuiet(state) {
    const q = state.quiet || null;
    state.quiet = null;
    return q;
  }

  // The old island move, still used from island 3 upward.
  // The island the child walked down from on the map, if that is where they still are.
  function homeOf(state) {
    const l = state.slide;
    return typeof l === 'number' && l >= 1 && state.level <= l ? l : null;
  }

  function legacy(state, problem, outcome, problems, clean) {
    if (state.streak >= NEED) {
      const up = step(state.level, 1, problems);
      const home = homeOf(state);
      // From a lower island, three clean answers take you back up one island but not
      // past the one you chose on the map: that is the level you said you wanted.
      if (up && !(home && up > home)) {
        state.level = up; state.streak = 0; state.missStreak = 0; state.tier = 1; state.ev = 0;
        if (home && up === home) state.slide = null;
        return 'up';
      }
      state.streak = NEED;
    }
    if (state.missStreak >= DROP_AFTER) {
      const down = step(state.level, -1, problems);
      if (down) { state.level = down; state.streak = 0; state.missStreak = 0; state.tier = 1; state.ev = 0; return 'down'; }
    }
    return null;
  }

  function stats(state, problems) {
    const out = {};
    for (let l = 1; l <= MAX_LEVEL; l++) out[l] = { total: 0, solved: 0 };
    for (const p of problems) {
      out[p.level].total += 1;
      if ((state.history[p.id] || {}).solved) out[p.level].solved += 1;
    }
    return out;
  }

  const Engine = { KEY, MAX_LEVEL, NEED, UP, DOWN, UP_FROM, PROBE_LEN, PROBE_PASS, PROBE_RETRY, tiered, tierOf, isClean,
    fresh, load, save, reset, step, settle, pick, check, starsFor, valueOf, STAR_DEFAULT, spend,
    autoHint, mark, record, stats,
    worth, WORTH, UP_FROM, homeOf, walkTo, probeOffer, probeIds, startProbe, takeQuiet };
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else root.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
