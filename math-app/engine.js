/* Adaptive engine: pure logic, no DOM. Works in the browser (window.Engine) and in Node (require). */
(function (root) {
  const KEY = 'ffjm-proto-v1';
  const MAX_LEVEL = 7;
  const NEED = 3;            // clean correct answers in a row to level up
  const DROP_AFTER = 3;      // misses in a row to drop a level
  const TYPICAL_MS = { 1: 60000, 2: 75000, 3: 90000, 4: 120000, 5: 150000, 6: 180000, 7: 240000 };

  function fresh() {
    return { v: 1, level: 1, streak: 0, missStreak: 0, turn: 0, stars: 0, history: {} };
  }

  function load(storage) {
    try {
      const s = JSON.parse(storage.getItem(KEY));
      if (s && s.v === 1 && s.level >= 1) {
        if (s.level > MAX_LEVEL) s.level = MAX_LEVEL; // saves from when there were more islands
        if (typeof s.stars !== 'number') s.stars = 0; // saves from before stars existed
        return s;
      }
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

  // Lower rank = served first: unseen, then failed, then solved; older first within a rank.
  function pick(state, problems, lastId) {
    let pool = problems.filter(p => p.level === state.level);
    if (pool.length > 1) pool = pool.filter(p => p.id !== lastId);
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

  function check(problem, answer) {
    if (problem.type === 'entier') {
      const n = parseInt(String(answer).replace(/\s/g, ''), 10);
      return n === problem.reponse;
    }
    return answer === problem.reponse;
  }

  // Stars for one puzzle: 3 = first try without hint, 2 = one helper (hint or 2nd try), 1 = both, 0 = not solved.
  // Multiplied by the puzzle's level, so harder puzzles are worth more (level 3, perfect = 9 stars).
  function starsFor(outcome, level) {
    if (!outcome.correct) return 0;
    const base = 3 - (outcome.hintUsed ? 1 : 0) - (outcome.tries > 1 ? 1 : 0);
    return base * (level || 1);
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

  // If the current island has no puzzles, move to the nearest one below (or above) that has some.
  function settle(state, problems) {
    if (problems.some(p => p.level === state.level)) return;
    const l = step(state.level, -1, problems) || step(state.level, 1, problems);
    if (l) { state.level = l; state.streak = 0; state.missStreak = 0; }
  }

  // outcome: { correct, tries (1|2), hintUsed, ms }. Returns 'up', 'down' or null.
  // problems (optional): the puzzle list, so that empty islands are skipped.
  function record(state, problem, outcome, problems) {
    state.turn += 1;
    const h = state.history[problem.id] || { tries: 0, correct: 0, hintUsed: 0, solved: false };
    h.tries += 1;
    h.lastSeen = state.turn;
    h.ms = outcome.ms;
    if (outcome.hintUsed) h.hintUsed += 1;
    if (outcome.correct) { h.correct += 1; h.solved = true; }
    const earned = starsFor(outcome, problem.level);
    state.stars = (state.stars || 0) + earned;
    h.bestStars = Math.max(h.bestStars || 0, earned);
    state.history[problem.id] = h;

    if (outcome.correct) {
      state.missStreak = 0;
      const clean = outcome.tries === 1 && !outcome.hintUsed &&
        outcome.ms < 2 * TYPICAL_MS[problem.level];
      if (clean) state.streak += 1; // a slow or helped answer counts, but doesn't move you up
    } else {
      state.streak = 0;
      state.missStreak += 1;
    }

    if (state.streak >= NEED) {
      const up = step(state.level, 1, problems);
      if (up) { state.level = up; state.streak = 0; state.missStreak = 0; return 'up'; }
      state.streak = NEED; // already on the last island: the path stays full
    }
    if (state.missStreak >= DROP_AFTER) {
      const down = step(state.level, -1, problems);
      if (down) { state.level = down; state.streak = 0; state.missStreak = 0; return 'down'; }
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

  const Engine = { KEY, MAX_LEVEL, NEED, fresh, load, save, reset, step, settle, pick, check, starsFor, autoHint, mark, record, stats };
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else root.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
