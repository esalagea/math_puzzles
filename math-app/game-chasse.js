/* Game 1: La chasse aux nombres.
 *
 * A number appears in the middle; tap it before the time runs out. One round is
 * 60 seconds, the price is declared here and nowhere else.
 *
 * What a round is: one minute, as many finds as possible. Leaving ends the round —
 * there is no resume (docs/decisions.md, section 4) — but the record keeps what was
 * scored, so leaving does not wipe the best score.
 */
(function (root) {
  const Games = (typeof module !== 'undefined' && module.exports) ? require('./games.js') : root.Games;
  if (!Games) return;

  const ROUND_MS = 60000;
  const SPOTS = 9;              // a 3x3 field of bubbles
  const STATE_V = 1;

  function fresh() {
    return { v: STATE_V, best: 0 };        // progress only: the best score ever
  }

  // One round, ready to be paused and resumed: what is on screen, and how long is left.
  function freshRound() {
    return { left: ROUND_MS, score: 0, streak: 0, target: null, spot: 0, seen: 0 };
  }


  // The game's own tile picture: three bubbles, the middle one carrying the number to catch.
  const art = '<svg viewBox="0 0 200 120" aria-hidden="true" class="gm-art" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="200" height="120" rx="14" fill="#18a3b5"/>' +
    '<path d="M0 96q50 -14 100 0t100 0v24H0z" fill="#127f8d"/>' +
    '<g stroke="#7a4a1c" stroke-width="3">' +
    '<circle cx="46" cy="46" r="24" fill="#fff6dc"/><circle cx="100" cy="40" r="26" fill="#ffd23f"/>' +
    '<circle cx="154" cy="48" r="23" fill="#fff6dc"/></g>' +
    '<text x="100" y="48" text-anchor="middle" font-family="Chewy,cursive" font-size="20" fill="#3d2410">9</text>' +
    '<text x="46" y="52" text-anchor="middle" font-family="Chewy,cursive" font-size="16" fill="#a0612a">3</text>' +
    '<text x="154" y="54" text-anchor="middle" font-family="Chewy,cursive" font-size="16" fill="#a0612a">7</text>' +
    '</svg>';


  // A real snapshot of a round, drawn as an illustration: the clock, the score, and the
  // grid with the number to catch. Shown in the panel when the child asks to play.
  const snapshot = '<svg viewBox="0 0 320 200" aria-hidden="true" class="gm-shotsvg" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="320" height="200" rx="16" fill="#f6e9c9"/>' +
    // the round bar: clock and stars
    '<g transform="translate(16 14)"><circle cx="10" cy="10" r="9" fill="none" stroke="#a0612a" stroke-width="2.5"/>' +
    '<path d="M10 10V5M10 10l4 3" stroke="#a0612a" stroke-width="2.5" stroke-linecap="round"/></g>' +
    '<text x="42" y="28" font-family="Nunito,sans-serif" font-size="16" font-weight="800" fill="#a0612a">47 s</text>' +
    '<text x="304" y="28" text-anchor="end" font-family="Nunito,sans-serif" font-size="16" font-weight="800" fill="#a0612a">★ 6</text>' +
    // the 3x3 grid, the 9 gold in the middle
    '<g stroke="#7a4a1c" stroke-width="3">' +
    '<rect x="16" y="40" width="92" height="46" rx="12" fill="#fff6dc"/><rect x="114" y="40" width="92" height="46" rx="12" fill="#fff6dc"/><rect x="212" y="40" width="92" height="46" rx="12" fill="#fff6dc"/>' +
    '<rect x="16" y="92" width="92" height="46" rx="12" fill="#fff6dc"/><rect x="114" y="92" width="92" height="46" rx="12" fill="#ffd23f"/><rect x="212" y="92" width="92" height="46" rx="12" fill="#fff6dc"/>' +
    '<rect x="16" y="144" width="92" height="46" rx="12" fill="#fff6dc"/><rect x="114" y="144" width="92" height="46" rx="12" fill="#fff6dc"/><rect x="212" y="144" width="92" height="46" rx="12" fill="#fff6dc"/>' +
    '</g>' +
    '<g font-family="Chewy,cursive" font-size="26" text-anchor="middle" fill="#a0612a">' +
    '<text x="62" y="73">5</text><text x="160" y="73">8</text><text x="258" y="73">3</text>' +
    '<text x="62" y="125">2</text><text x="160" y="125" fill="#3d2410">9</text><text x="258" y="125">6</text>' +
    '<text x="62" y="177">7</text><text x="160" y="177">4</text><text x="258" y="177">1</text>' +
    '</g>' +
    '<text x="160" y="20" text-anchor="middle" font-family="Nunito,sans-serif" font-size="13" font-weight="800" fill="#3d2410">Trouve 9</text>' +
    '</svg>';

  function mount(host, api) {
    const blob = api.blob;
    // The room has already charged for this round. Walking away ends it (no resume),
    // so the round lives only in memory: nothing to restore, nothing to clean up.
    const round = freshRound();

    const el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls; if (text != null) n.textContent = text; return n;
    };

    const wrap = el('div', 'gm-chasse');
    const bar = el('div', 'gm-bar');
    const timeEl = el('span', 'gm-time');
    const scoreEl = el('span', 'gm-score');
    bar.append(timeEl, scoreEl);
    const field = el('div', 'gm-field');
    const cells = [];
    for (let i = 0; i < SPOTS; i++) { const c = el('button', 'gm-cell'); c.type = 'button'; c.disabled = true; cells.push(c); field.append(c); }
    const note = el('p', 'gm-note');
    wrap.append(bar, field, note);
    host.append(wrap);

    // A target number, and where it sits. The child reads the number at the top and
    // taps the bubble that carries it.
    const newTarget = () => {
      const base = 1 + Math.min(9, Math.floor(round.seen / 4));   // slowly wider numbers
      round.target = base + Math.floor(Math.random() * (10 + round.seen));
      round.spot = Math.floor(Math.random() * SPOTS);
      round.seen += 1;
    };
    if (round.target == null) newTarget();

    const paint = () => {
      const left = Math.max(0, Math.ceil(round.left / 1000));
      timeEl.textContent = left + ' s';
      scoreEl.textContent = '★ ' + round.score;
      timeEl.classList.toggle('low', left <= 10);
      cells.forEach((c, i) => {
        if (i === round.spot) { c.textContent = String(round.target); c.className = 'gm-cell on'; }
        else { c.textContent = String(round.target + ((i % 2) ? 3 : -2) + i); c.className = 'gm-cell'; }
        c.disabled = false;
      });
      note.textContent = 'Trouve ' + round.target + ' et touche-le.';
    };

    let ticker = 0, running = false;
    const stopClock = () => { running = false; if (ticker) { clearInterval(ticker); ticker = 0; } };
    const finishRound = () => {
      stopClock();
      blob.paused = null;
      api.save();
      api.finish('Manche terminée : ' + round.score + ' trouvé' + (round.score > 1 ? 's' : '') +
        '. Ton record : ' + blob.progress.best + '.');
    };

    const tick = () => {
      const now = Date.now();
      round.left -= now - tick.last; tick.last = now;
      if (round.left <= 0) { round.left = 0; paint(); finishRound(); return; }
      paint();
      if (Math.floor(round.left / 1000) !== Math.floor((round.left + (now - tick.last)) / 1000)) api.save();
    };
    const startClock = () => {
      if (running || round.left <= 0) return;
      running = true; tick.last = Date.now();
      ticker = setInterval(tick, 250);
    };

    cells.forEach((c, i) => c.addEventListener('click', () => {
      if (i !== round.spot) { round.streak = 0; c.classList.add('miss'); setTimeout(() => c.classList.remove('miss'), 300); return; }
      round.score += 1; round.streak += 1;
      if (round.score > blob.progress.best) { blob.progress.best = round.score; }
      c.classList.add('hit'); setTimeout(() => c.classList.remove('hit'), 200);
      newTarget(); paint(); api.save();
    }));

    // Leaving stops the round for good: the clock is simply stopped, nothing is kept.
    const stop = () => { stopClock(); api.save(); };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopClock(); else startClock();
    });
    host.addEventListener('gm-leave', stop);

    paint();
    startClock();
    return { stop };
  }

  Games.register({
    id: 'chasse-nombres',
    name: 'La chasse aux nombres',
    blurb: 'Trouve le nombre demandé dans la grille.',
    art,
    snapshot,
    roundText: 'une manche = 60 secondes',
    price: 3,
    fresh,
    mount
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = { ROUND_MS, SPOTS, freshRound };
})(typeof window !== 'undefined' ? window : globalThis);
