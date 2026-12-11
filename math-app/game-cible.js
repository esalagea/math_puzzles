/* Game 4: L'île aux cibles.
 *
 * A water pistol stands at the bottom of the screen, aimed where the child touches. Round
 * targets float up the screen and each one carries a small sum ("7 + 5", "3 × 4"). A target
 * is knocked down by shooting it, and the answer you type is the sum it carried: shoot the
 * target that says 12, and type 12. So the arithmetic is the point, the pistol is how you
 * point at it.
 *
 * Why shoot and not "tap the answer": the request was a pistol game, and a child who cannot
 * read yet needs to aim at something rather than find a word. Why a water pistol and not a
 * revolver: this is a maths app for six-year-olds, and the theme of the whole app is a
 * treasure island. The water pistol is drawn with a fat round barrel, a bright jet of water
 * and a "pschitt" splash; nothing is ever hurt, and a missed target is simply washed.
 *
 * The rules are pure functions (fresh, spawn, aimAt, shoot, hitAt, advance, answer, valueOf
 * and the rest), so the tests play whole rounds without a screen; mount() only draws.
 *
 * No resume (docs/decisions.md, section 4): the round lives in memory, leaving ends it, but
 * the record keeps the best number of targets knocked down.
 */
(function (root) {
  const Games = (typeof module !== 'undefined' && module.exports) ? require('./games.js') : root.Games;
  if (!Games) return;

  const PRICE = 2;
  const STATE_V = 1;

  // The board is drawn in a fixed 320 x 420 space and scaled by CSS, exactly like the
  // flipper: the physics live in these units, so the game is the same on any screen.
  const W = 320, H = 420;

  const PISTOL = { x: W / 2, y: H - 18, len: 46 };   // pivot and barrel length
  const BARREL_R = 9;
  const TARGET_R = 26;
  const JET_MS = 180;                                 // how long a jet of water is drawn
  const HIT_SLACK = 4;                                // forgiving: a near miss still counts

  const ROUND = { lives: 3, shots: 14, targets: 3, escapes: 6 };
  const HOLD_MS = 9000;                 // how long a target waits for its answer before leaving

  // The sums a target can carry. Each one is a CP/CE1 level question, written the way the
  // cards write it (digits, section 7 of decisions.md), and each answer is a whole number
  // a child can type on the pad.
  const SUMS = [
    { q: '3 + 4', a: 7 }, { q: '5 + 2', a: 7 }, { q: '6 + 3', a: 9 }, { q: '8 + 1', a: 9 },
    { q: '4 + 5', a: 9 }, { q: '7 + 5', a: 12 }, { q: '6 + 7', a: 13 }, { q: '9 + 8', a: 17 },
    { q: '2 × 4', a: 8 }, { q: '3 × 4', a: 12 }, { q: '2 × 7', a: 14 }, { q: '5 × 4', a: 20 },
    { q: '10 + 10', a: 20 }, { q: '12 + 8', a: 20 }, { q: '15 − 4', a: 11 }, { q: '20 − 6', a: 14 },
    { q: '18 − 9', a: 9 }, { q: '13 − 5', a: 8 }
  ];

  function fresh() {
    return { v: STATE_V, best: 0 };      // progress only: the best number of targets ever
  }

  // A target: where it is, how fast it rises, and the sum printed on it. Targets drift a
  // little sideways as they climb, so a still picture never feels like a still picture.
  function target(x, y, sum, speed, drift) {
    return {
      x, y, r: TARGET_R, sum, vx: drift || 0, vy: -(speed || 52),
      born: 0, dead: false
    };
  }

  // A target rises and leaves by the top. It appears just ABOVE the pistol, within its
  // reach, and never at mid-height: a target that started halfway up the sky was already
  // past when the child noticed it, and one that started beside the pistol could not be
  // aimed at (the pistol points forward, not sideways). The tests check reachability.
  const ENTER_Y = PISTOL.y - 78;    // a hand's width above the pistol: seen, and in reach
  const LEAVE_Y = 40;               // gone once it is through the top of the sky
  // A held target is drawn where it is, but never too close to the top: its sum has to be
  // readable. It stops climbing, so it simply stays where it was shot.
  function spawnTarget(sums, t) {
    const pick = (sums || SUMS)[Math.floor(Math.random() * (sums || SUMS).length)];
    const x = 44 + Math.random() * (W - 88);
    return target(x, ENTER_Y, pick, 26 + Math.random() * 12, (Math.random() * 22) - 11, t);
  }

  // The pistol points at the touch: the angle is clamped so it can never aim below the
  // table it stands on, nor straight down.
  function aimAt(pistol, x, y) {
    const dx = x - pistol.x, dy = y - pistol.y;
    let a = Math.atan2(dy, dx);                       // 0 = right, negative = up
    a = Math.max(-Math.PI + 0.34, Math.min(-0.34, a));
    return a;
  }

  function muzzle(pistol, angle) {
    return { x: pistol.x + Math.cos(angle) * pistol.len, y: pistol.y + Math.sin(angle) * pistol.len };
  }

  // A ray from the muzzle along the aim, tested against every target it can reach. The
  // nearest one is the one hit: a shot never passes through a target to reach another.
  function hitAt(shootAt, angle, targets) {
    const m = muzzle(shootAt, angle);
    const ux = Math.cos(angle), uy = Math.sin(angle);
    let best = null, bestT = Infinity;
    for (const t of targets) {
      if (t.dead) continue;
      const ox = t.x - m.x, oy = t.y - m.y;
      const proj = ox * ux + oy * uy;
      if (proj <= 0) continue;                        // behind the pistol
      const off = Math.abs(ox * uy - oy * ux);        // perpendicular distance to the ray
      if (off > t.r + HIT_SLACK) continue;
      // the point on the target, not the centre, so a grazing shot counts
      const back = Math.sqrt(Math.max(0, (t.r + HIT_SLACK) * (t.r + HIT_SLACK) - off * off));
      const at = proj - back;
      if (at < bestT) { bestT = at; best = t; }
    }
    return best;
  }

  // One shot: costs a jet, and reports what it hit (or nothing, which is a miss).
  function shoot(state, x, y, rnd) {
    if (state.over || state.pending) return { fired: false };
    if (state.shots <= 0) return { fired: false };
    state.shots -= 1;
    state.aim = aimAt(PISTOL, x, y);
    state.jet = JET_MS;
    const hit = hitAt(PISTOL, state.aim, state.targets);
    if (!hit) { state.misses += 1; return { fired: true, hit: null }; }
    // The target stays up, showing what it said, until the child answers: you must read
    // it before you can write its answer.
    state.pending = hit;
    state.aimStore = { x: hit.x, y: hit.y };
    hit.held = true;
    hit.holdLeft = HOLD_MS;
    return { fired: true, hit };
  }

  // The answer to the target in hand. Wrong twice and the target drifts away: no life is
  // lost, because the arithmetic is the work, not the punishment.
  function answer(state, n) {
    const t = state.pending;
    if (!t) return { correct: false, none: true };
    if (Number(n) === t.sum.a) {
      t.dead = true;
      state.pending = null;
      state.score += 1;
      state.streak += 1;
      if (state.score > state.best) state.best = state.score;
      return { correct: true, target: t, score: state.score };
    }
    state.tries += 1;
    if (state.tries >= 2) {
      t.dead = true;
      state.pending = null;
      state.streak = 0;
      return { correct: false, lost: true, target: t };
    }
    return { correct: false, retry: true, target: t };
  }

  function startRound(sums) {
    const state = {
      targets: [], score: 0, best: 0, lives: ROUND.lives, shots: ROUND.shots,
      misses: 0, streak: 0, tries: 0, over: false, pending: null, aimStore: null,
      aim: -Math.PI / 2, jet: 0, escaped: 0, spawned: 0, nextIn: 700, t: 0,
      sums: sums || SUMS
    };
    state.targets.push(spawnTarget(state.sums));
    return state;
  }

  // One step of the world. `dt` in seconds. A target that climbs off the top is gone; the
  // child loses no life for it, but it costs a shot they did not take, so the round has an
  // end: six targets may escape before the round closes on its own.
  function advance(state, dt) {
    if (state.over) return state;
    state.t += dt * 1000;
    if (state.jet > 0) state.jet = Math.max(0, state.jet - dt * 1000);
    for (const t of state.targets) {
      if (t.dead) continue;
      // The target in hand stops climbing and waits for its answer. It does not wait for
      // ever: a child who shot one just before it left the top must still be able to
      // answer it, so the climb is frozen while it is held, and the hold has its own clock.
      if (t === state.pending) {
        t.holdLeft -= dt * 1000;
        if (t.holdLeft <= 0) {
          t.dead = true;
          state.pending = null;
          state.tries = 0;
          state.streak = 0;
          state.escaped += 1;
        }
        if (t.dead) continue;
        continue;
      }
      t.y += t.vy * dt;
      t.x += t.vx * dt;
      if (t.x < t.r + 6) { t.x = t.r + 6; t.vx = Math.abs(t.vx); }
      if (t.x > W - t.r - 6) { t.x = W - t.r - 6; t.vx = -Math.abs(t.vx); }
      if (t.y + t.r < LEAVE_Y) {                       // off the top
        if (t === state.pending) { state.pending = null; state.tries = 0; }
        t.dead = true;
        state.escaped += 1;
        state.streak = 0;
      }
    }
    state.nextIn -= dt * 1000;
    const alive = state.targets.filter(t => !t.dead).length;
    if (state.nextIn <= 0 && alive < ROUND.targets) {
      state.targets.push(spawnTarget(state.sums, state.t));
      state.spawned += 1;
      state.nextIn = 900 + Math.random() * 700;
    }
    // a dead target leaves after a short splash, so the picture stays readable
    state.targets = state.targets.filter(t => !t.dead || t === state.pending);
    if (state.escaped >= ROUND.escapes || (state.shots <= 0 && !state.pending)) state.over = true;
    return state;
  }

  function valueOf(state) { return state.score; }

  // ---- the game's own pictures -------------------------------------------------------
  const art = '<svg viewBox="0 0 200 120" aria-hidden="true" class="gm-art" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="200" height="120" rx="14" fill="#dff0f7"/>' +
    '<circle cx="64" cy="46" r="24" fill="#fff6dc" stroke="#c9a96a" stroke-width="3"/>' +
    '<circle cx="64" cy="46" r="17" fill="#e2412f"/><circle cx="64" cy="46" r="9" fill="#fff6dc"/>' +
    '<circle cx="146" cy="36" r="17" fill="#fff6dc" stroke="#c9a96a" stroke-width="3"/>' +
    '<circle cx="146" cy="36" r="11" fill="#2fb36a"/><circle cx="146" cy="36" r="5.5" fill="#fff6dc"/>' +
    '<g transform="translate(96 96) rotate(-64)">' +
    '<rect x="0" y="-7" width="34" height="14" rx="7" fill="#3a86ff"/>' +
    '<rect x="-16" y="-10" width="18" height="20" rx="7" fill="#2f6fd0"/>' +
    '<rect x="4" y="6" width="11" height="16" rx="5" fill="#2f6fd0"/>' +
    '</g>' +
    '<path d="M120 62c10-8 22-4 24 4" stroke="#8fd3e8" stroke-width="5" fill="none" stroke-linecap="round"/>' +
    '<circle cx="150" cy="70" r="3" fill="#8fd3e8"/><circle cx="162" cy="62" r="2.4" fill="#8fd3e8"/>' +
    '</svg>';

  const snapshot = '<svg viewBox="0 0 320 200" aria-hidden="true" class="gm-shotsvg" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="320" height="200" rx="16" fill="#dff0f7"/>' +
    // sea at the bottom, so the pistol stands on the island
    '<path d="M0 168h320v32H0z" fill="#9fd6e6"/>' +
    '<g fill="#f6e3b4"><ellipse cx="160" cy="176" rx="120" ry="16"/></g>' +
    // two targets, one carrying a sum
    '<g><circle cx="96" cy="64" r="30" fill="#fff6dc" stroke="#c9a96a" stroke-width="3"/>' +
    '<circle cx="96" cy="64" r="21" fill="#e2412f"/><circle cx="96" cy="64" r="12" fill="#fff6dc"/>' +
    '<text x="96" y="70" text-anchor="middle" font-family="Chewy,cursive" font-size="15" fill="#3d2410">7+5</text></g>' +
    '<g><circle cx="236" cy="42" r="24" fill="#fff6dc" stroke="#c9a96a" stroke-width="3"/>' +
    '<circle cx="236" cy="42" r="16" fill="#2fb36a"/><circle cx="236" cy="42" r="9" fill="#fff6dc"/>' +
    '<text x="236" y="47" text-anchor="middle" font-family="Chewy,cursive" font-size="12" fill="#3d2410">20</text></g>' +
    // the pistol, aimed up and left, with its jet
    '<g transform="translate(168 150) rotate(-58)">' +
    '<rect x="0" y="-10" width="50" height="20" rx="10" fill="#3a86ff"/>' +
    '<rect x="-20" y="-14" width="24" height="26" rx="9" fill="#2f6fd0"/>' +
    '<rect x="8" y="8" width="14" height="22" rx="6" fill="#2f6fd0"/>' +
    '</g>' +
    '<path d="M128 108c-14-10-22-26-18-42" stroke="#8fd3e8" stroke-width="6" fill="none" stroke-linecap="round"/>' +
    '<circle cx="108" cy="58" r="4" fill="#8fd3e8"/><circle cx="116" cy="46" r="3" fill="#8fd3e8"/>' +
    // the answer pad, small, at the foot of the picture
    '<g font-family="Nunito,sans-serif" font-weight="800" font-size="14" fill="#3d2410">' +
    '<rect x="196" y="150" width="104" height="34" rx="10" fill="#fff6dc" stroke="#7a4a1c" stroke-width="2.5"/>' +
    '<text x="248" y="172" text-anchor="middle">tape 12</text></g>' +
    '<text x="18" y="28" font-family="Nunito,sans-serif" font-size="15" font-weight="800" fill="#7a4a1c">&#9733; 3</text>' +
    '</svg>';

  // ---- the screen ---------------------------------------------------------------------
  function mount(host, api) {
    const blob = api.blob;
    const el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls; if (text != null) n.textContent = text; return n;
    };

    const wrap = el('div', 'gm-cible');
    const bar = el('div', 'gm-bar');
    const livesEl = el('span', 'gm-lives');
    const scoreEl = el('span', 'gm-score');
    bar.append(livesEl, scoreEl);
    const stage = el('div', 'gm-stage');
    const canvas = document.createElement('canvas');
    canvas.className = 'gm-canvas';
    canvas.width = W; canvas.height = H;
    stage.append(canvas);
    // The question of the target in hand, the pad, and one line of advice. A child who
    // cannot read still sees the sum on the target; the line is for the parent.
    const ask = el('div', 'gm-ask');
    const askSum = el('b', 'gm-ask-sum', '');
    const hint = el('p', 'gm-trex-hint', 'Touche la cible, puis tape sa réponse.');
    const pad = el('div', 'pad gm-pad');
    const shotsEl = el('span', 'gm-shots');
    ask.append(askSum, shotsEl);
    wrap.append(bar, stage, hint, ask, pad);
    host.append(wrap);

    let ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }
    if (!ctx) {
      hint.textContent = 'Ce jeu a besoin d’un navigateur plus récent.';
      return { stop() {} };
    }

    let state = startRound();
    let typed = '';
    let raf = 0, last = 0, stopped = false, shake = 0, flash = null;

    // ---- the pad: one place to type, like the puzzle screen --------------------------
    const keys = {};
    const paintPad = () => {
      const rows = ['123456789'];
      pad.textContent = '';
      const mk = (label, cls, fn) => {
        const b = el('button', cls || '', label); b.type = 'button';
        b.addEventListener('click', fn); pad.append(b); return b;
      };
      for (const d of '123456789') mk(d, '', () => type(d));
      keys.del = mk('⌫', 'del', () => { typed = typed.slice(0, -1); paintAsk(); });
      keys.del.setAttribute('aria-label', 'Effacer');
      mk('0', '', () => type('0'));
      keys.ok = mk('OK', 'ok', submit);
    };
    const type = d => {
      if (state.over || !state.pending) return;
      if (typed.length >= 3) return;
      typed += d; paintAsk();
    };
    const submit = () => {
      if (!state.pending || typed === '') return;
      const res = answer(state, typed);
      typed = '';
      if (res.correct) {
        flash = { kind: 'ok', t: 900 };
        paintScore(); paintLives(); paintAsk();
        api.save();
      } else if (res.lost) {
        flash = { kind: 'gone', t: 900 };
        paintAsk();
      } else {
        flash = { kind: 'retry', t: 1400 };
        paintAsk();
      }
    };

    const paintAsk = () => {
      const t = state.pending;
      if (t) {
        ask.classList.add('on');
        askSum.textContent = t.sum.q + ' = ' + (typed || '?');
        ask.setAttribute('aria-label', 'La cible dit ' + t.sum.q + '. Ta réponse : ' + (typed || 'rien'));
        keys.ok.disabled = typed === '';
      } else {
        ask.classList.remove('on');
        askSum.textContent = '';
        keys.ok.disabled = true;
      }
      shotsEl.textContent = state.shots + ' jet' + (state.shots > 1 ? 's' : '');
    };
    const heartSVG = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">' +
      '<path d="M10 17C4 13 2 10 2 7.5 2 5 4 3 6.5 3c1.5 0 2.7.7 3.5 1.9C10.8 3.7 12 3 13.5 3 16 3 18 5 18 7.5 18 10 16 13 10 17z" fill="currentColor"/></svg>';
    const paintLives = () => {
      livesEl.textContent = '';
      for (let i = 0; i < ROUND.lives; i++) {
        const h = el('span', 'gm-life' + (i < state.lives ? '' : ' gone'));
        h.innerHTML = heartSVG;
        livesEl.append(h);
      }
      livesEl.setAttribute('aria-label', state.lives + ' vie' + (state.lives > 1 ? 's' : '') + ' sur ' + ROUND.lives);
    };
    const paintScore = () => {
      scoreEl.textContent = state.score + ' touchée' + (state.score > 1 ? 's' : '');
      if (state.score > blob.progress.best) blob.progress.best = state.score;
    };

    // ---- drawing ---------------------------------------------------------------------
    function roundRect(x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    function drawTarget(t) {
      const wob = Math.sin((state.t + t.born) / 260) * 2;
      const x = t.x + wob, y = t.y;
      ctx.fillStyle = '#fff6dc';
      ctx.beginPath(); ctx.arc(x, y, t.r, 0, 7); ctx.fill();
      ctx.strokeStyle = '#c9a96a'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = t.held ? '#ffd23f' : '#e2412f';
      ctx.beginPath(); ctx.arc(x, y, t.r - 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff6dc';
      ctx.beginPath(); ctx.arc(x, y, t.r - 13, 0, 7); ctx.fill();
      // the sum, big enough to read on a phone: it IS the question
      ctx.fillStyle = '#3d2410';
      ctx.font = '800 ' + (t.r > 30 ? 15 : 14) + 'px Nunito, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t.sum.q, x, y - 2);
      // a little post holding the target up, like a fairground target
      ctx.strokeStyle = '#a0612a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y + t.r); ctx.lineTo(x, y + t.r + 7); ctx.stroke();
    }

    function drawPistol() {
      const a = state.aim;
      const m = muzzle(PISTOL, a);
      // the water jet: a bright line with a splash where it lands
      if (state.jet > 0) {
        const k = state.jet / JET_MS;
        const far = 120 * k + 40;
        const ex = m.x + Math.cos(a) * far, ey = m.y + Math.sin(a) * far;
        ctx.strokeStyle = 'rgba(143,211,232,' + (0.35 + 0.65 * k) + ')';
        ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.fillStyle = 'rgba(143,211,232,' + (0.5 + 0.5 * k) + ')';
        ctx.beginPath(); ctx.arc(ex, ey, 5 + 3 * k, 0, 7); ctx.fill();
      }
      ctx.save();
      ctx.translate(PISTOL.x, PISTOL.y);
      ctx.rotate(a);
      // handle, then body, then nozzle: a toy water pistol, fat and round
      ctx.fillStyle = '#2f6fd0';
      roundRect(-14, 4, 15, 22, 6); ctx.fill();
      ctx.fillStyle = '#3a86ff';
      roundRect(-16, -11, 34, 20, 9); ctx.fill();
      ctx.fillStyle = '#7cc0ff';
      roundRect(12, -6, 14, 10, 5); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(-8, -4, 4, 0, 7); ctx.fill();
      ctx.restore();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      // sky, sea, island
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#dff0f7'); sky.addColorStop(1, '#bfe6f2');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#9fd6e6';
      ctx.fillRect(0, H - 26, W, 26);
      ctx.fillStyle = '#f6e3b4';
      ctx.beginPath(); ctx.ellipse(W / 2, H - 10, W * 0.62, 22, 0, 0, 7); ctx.fill();
      // a soft sun and two clouds, so the top of the board is never empty
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(W - 40, 34, 18, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      roundRect(24 + (state.t / 90) % 260 - 40, 54, 52, 14, 7); ctx.fill();
      roundRect(150 - (state.t / 120) % 220, 30, 44, 12, 6); ctx.fill();
      state.targets.forEach(t => { if (!t.dead) drawTarget(t); });
      drawPistol();
      if (shake > 0) {
        ctx.fillStyle = 'rgba(226,65,47,' + (shake / 400) + ')';
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ---- one frame -------------------------------------------------------------------
    function frame(now) {
      raf = 0;
      if (state.over) { finishRound(); return; }
      const dt = Math.min(50, now - last) / 1000;
      last = now;
      advance(state, dt);
      if (shake > 0) shake = Math.max(0, shake - dt * 1000);
      if (flash) { flash.t -= dt * 1000; if (flash.t <= 0) flash = null; }
      draw();
      paintAsk();
      // the record must survive a child who walks away mid-round
      saveTick += dt * 1000;
      if (saveTick > 4000) { saveTick = 0; api.save(); }
      if (state.over) { finishRound(); return; }
      raf = requestAnimationFrame(frame);
    }
    let saveTick = 0;

    function finishRound() {
      state.over = true;
      blob.paused = null;
      api.save();
      api.finish('Manche terminée : ' + state.score + ' cible' + (state.score > 1 ? 's' : '') +
        ' touchée' + (state.score > 1 ? 's' : '') + '. Ton record : ' + blob.progress.best + '.');
      stop();
    }

    // ---- aiming and typing ------------------------------------------------------------
    const at = e => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * W / (r.width || W), y: (e.clientY - r.top) * H / (r.height || H) };
    };
    const onMove = e => {
      const p = at(e);
      state.aim = aimAt(PISTOL, p.x, p.y);
      draw();
    };
    const onShoot = e => {
      e.preventDefault();
      if (state.over) return;
      const p = at(e);
      // a shot on an empty sky, or the same target again: still a shot, that is the rule
      state.aim = aimAt(PISTOL, p.x, p.y);
      const res = shoot(state, p.x, p.y);
      if (res.fired && !res.hit) shake = 260;
      if (res.fired && res.hit) { typed = ''; }
      paintAsk();
      draw();
    };
    const onKey = e => {
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); type(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); typed = typed.slice(0, -1); paintAsk(); }
      else if (e.key === 'Enter') { e.preventDefault(); submit(); }
    };
    canvas.addEventListener('pointerdown', onShoot);
    canvas.addEventListener('pointermove', onMove);
    document.addEventListener('keydown', onKey);
    paintPad(); paintLives(); paintScore(); paintAsk();

    // stop() is the leave hook: no more frames, nothing kept for a resume.
    const stop = () => {
      if (stopped) return;
      stopped = true;
      state.over = true;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      canvas.removeEventListener('pointerdown', onShoot);
      canvas.removeEventListener('pointermove', onMove);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
      api.save();
    };
    function onHide() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    const onShow = () => {
      if (stopped || raf || document.hidden) return;
      last = performance.now ? performance.now() : Date.now();
      raf = requestAnimationFrame(frame);
    };
    function onVis() { if (document.hidden) onHide(); else onShow(); }
    document.addEventListener('visibilitychange', onVis);
    if (typeof host.addEventListener === 'function') host.addEventListener('gm-leave', stop);

    last = performance.now ? performance.now() : Date.now();
    raf = requestAnimationFrame(frame);
    return { stop };
  }

  Games.register({
    id: 'cible',
    name: 'L’île aux cibles',
    blurb: 'Vise la cible et tape la réponse.',
    art,
    snapshot,
    roundText: 'une manche = 14 jets, 3 vies',
    price: PRICE,
    fresh,
    mount
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      PRICE, W, H, PISTOL, TARGET_R, ROUND, SUMS,
      fresh, startRound, spawnTarget, aimAt, muzzle, hitAt, shoot, answer, advance, valueOf
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
