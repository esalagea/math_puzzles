/* Game 3: Le flipper.
 *
 * A ball bounces off the walls the way light bounces off a mirror, and two flippers at the
 * bottom are the only thing that sends it back up. Break the bricks; three balls, then the
 * round is over.
 *
 * The rules are pure functions (startRound, advance, simulate), so the tests sweep the
 * table without a screen; mount() only draws it.
 *
 * No resume (docs/decisions.md, section 4): the ball lives in memory, leaving ends the
 * round, but the record keeps the best number of bricks broken.
 */
(function (root) {
  const Games = (typeof module !== 'undefined' && module.exports) ? require('./games.js') : root.Games;
  if (!Games) return;

  const BALLS = 3;
  const PRICE = 2;
  const STATE_V = 1;

  // The table is drawn in a fixed 320 x 420 space and scaled by CSS: the physics live in
  // these units, so the game feels the same on a phone and on a laptop.
  const W = 320, H = 420;
  const WALL = 10;

  const BALL_R = 7;
  const BALL_SPEED = 235;                 // constant: this game is aim, not a race
  const GRAVITY = 190;                    // bends the ball's path toward the flippers

  // The bats are hinged ON the side walls, so no ball can fall behind one: the rounded end
  // of each bat sits against its wall and the gap is zero. They are long, and they rest
  // sloping down toward the middle, so the only way past them is the drain between the two
  // tips — a narrow gap, deliberately, because a wide one made the table feel unfair.
  // Flipping lifts a tip and throws the ball back up; a bat left alone lets it slide down.
  const FLIP = { len: 136, thick: 10, rest: 0.255, up: -0.26, ms: 130 };
  const FLIP_Y = H - 132;                 // the hinge line, low enough to leave room to aim
  const PIVOT_L = { x: WALL + FLIP.thick / 2, y: FLIP_Y };
  const PIVOT_R = { x: W - WALL - FLIP.thick / 2, y: FLIP_Y };
  const FLOOR_Y = H - 16;                 // a last line: below the bats nothing saves the ball

  // The ball never travels flatter than this: no endless slide along a wall.
  const MIN_ANGLE = 0.28;

  // ---- the brick patterns, laid out as shapes a child can read ------------------------
  const ROWS = 4, COLS = 7;
  const BRICK_W = 36, BRICK_H = 15, BRICK_GAP = 4;
  const BRICK_TOP = 78;
  const BRICK_X0 = (W - (COLS * BRICK_W + (COLS - 1) * BRICK_GAP)) / 2;
  const BRICK_COLOURS = ['#f0b8a0', '#9fd6c0', '#f5d98a', '#d8c8ea'];

  // Each pattern is a mask, one string per row. They hold 16 to 21 bricks, so no table is
  // twice as long as another.
  const MASKS = {
    rows:    ['1111111', '1111111', '1111111'],
    pyramid: ['0001000', '0011100', '0111110', '1111111'],
    diamond: ['0011100', '0111110', '0111110', '0011100'],
    checker: ['1010101', '0101010', '1010101', '0101010', '1010101'],
    towers:  ['1100111', '1100111', '1100111', '1100111']
  };
  const PATTERNS = Object.keys(MASKS);
  const PATTERN_NAMES = {
    rows: 'trois rangées', pyramid: 'une pyramide', diamond: 'un losange',
    checker: 'un damier', towers: 'deux tours'
  };

  function fresh() {
    return { v: STATE_V, best: 0 };       // the best number of bricks ever broken
  }

  // ---- geometry ---------------------------------------------------------------------
  function layout(pattern, x0 = BRICK_X0, top = BRICK_TOP) {
    const mask = MASKS[pattern] || MASKS.rows;
    const out = [];
    mask.forEach((row, r) => row.split('').forEach((bit, c) => {
      if (bit !== '1') return;
      out.push({
        x: x0 + c * (BRICK_W + BRICK_GAP), y: top + r * (BRICK_H + BRICK_GAP),
        w: BRICK_W, h: BRICK_H, colour: BRICK_COLOURS[r % BRICK_COLOURS.length]
      });
    }));
    return out;
  }

  function hitBrick(b, ball) {
    const nx = Math.max(b.x, Math.min(ball.x, b.x + b.w));
    const ny = Math.max(b.y, Math.min(ball.y, b.y + b.h));
    return (ball.x - nx) * (ball.x - nx) + (ball.y - ny) * (ball.y - ny) <= BALL_R * BALL_R;
  }

  // A bounce that keeps the speed and never leaves the ball travelling too flat.
  function offWall(ball, axis) {
    let vx = axis === 'x' ? -ball.vx : ball.vx;
    let vy = axis === 'y' ? -ball.vy : ball.vy;
    const speed = Math.hypot(vx, vy) || BALL_SPEED;
    const floor = Math.sin(MIN_ANGLE) * speed;
    if (Math.abs(vy) < floor) {
      vy = (vy < 0 ? -1 : 1) * floor;
      vx = (vx < 0 ? -1 : 1) * Math.sqrt(Math.max(0, speed * speed - vy * vy));
    }
    return { vx, vy };
  }

  function clampFlat(v, speed = BALL_SPEED) {
    let vx = v.vx, vy = v.vy;
    const floor = Math.sin(MIN_ANGLE) * speed;
    if (Math.abs(vy) < floor) {
      vy = (vy === 0 ? 1 : Math.sign(vy)) * floor;
      vx = (vx === 0 ? 1 : Math.sign(vx)) * Math.sqrt(Math.max(0, speed * speed - vy * vy));
    }
    return { vx, vy };
  }

  // ---- the round, as pure state -----------------------------------------------------
  function flipperTip(state, side) {
    const p = side === 'l' ? PIVOT_L : PIVOT_R;
    const a = state.flip[side];
    const dir = side === 'l' ? Math.cos(a) : -Math.cos(a);
    return { x: p.x + dir * FLIP.len, y: p.y + Math.sin(a) * FLIP.len };
  }

  function startRound(pattern) {
    const p = pattern || PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
    const state = {
      pattern: p, bricks: layout(p), balls: BALLS, score: 0, over: false,
      flip: { l: FLIP.rest, r: FLIP.rest }, targets: { l: 0, r: 0 },
      ball: null, waiting: 0, lost: 0, quiet: 0, nudges: 0, stall: 0, lastX: null, lastY: null
    };
    serve(state);
    return state;
  }

  // A fresh ball leaves from above a bat, on its way up and inward: the child sees the
  // ball climb into the bricks and understands the flippers sent it there.
  // A ball can settle into a loop between a wall and a brick and bounce there for ever, or
// wedge itself against the end of a bat. Real tables are tilted for exactly this reason;
// here the table pushes the ball back into play: at once if it has stopped moving (0.9 s),
// and after QUIET_MAX seconds if it keeps moving but touches nothing.
  const QUIET_MAX = 5;

  function nudge(state) {
    const b = state.ball;
    if (!b) return;
    state.nudges += 1;
    state.stall = 0;
    state.lastX = null;
    state.lastY = null;
    state.quiet = 0;
    // a small, repeatable spread of launches: up and toward the middle
    const spread = [0.36, -0.22, 0.12, -0.4, 0.28][state.nudges % 5];
    const inward = b.x < W / 2 ? 1 : -1;
    b.vx = inward * Math.cos(-Math.PI / 2 + spread) * BALL_SPEED * -1;
    b.vy = -Math.abs(Math.sin(-Math.PI / 2 + spread)) * BALL_SPEED;
    const m = Math.hypot(b.vx, b.vy) || BALL_SPEED;
    b.vx *= BALL_SPEED / m;
    b.vy *= BALL_SPEED / m;
    state.quiet = 0;
  }

  function serve(state) {
    const fromLeft = Math.random() < 0.5;
    const a = -Math.PI / 2 + (fromLeft ? 0.34 : -0.34) + (Math.random() * 0.12 - 0.06);
    state.ball = {
      x: fromLeft ? W * 0.30 : W * 0.70, y: FLIP_Y - 58,
      vx: Math.cos(a) * BALL_SPEED, vy: Math.sin(a) * BALL_SPEED
    };
    state.waiting = 400;
    state.stall = 0;
    state.lastX = null;
    state.lastY = null;
    state.quiet = 0;
  }

  function stepFlippers(state, dt) {
    ['l', 'r'].forEach(side => {
      const target = state.targets[side] ? FLIP.up : FLIP.rest;
      // the rate is a magnitude: a resting bat must not creep up on its own
      const maxStep = Math.abs(FLIP.up - FLIP.rest) / (FLIP.ms / 1000) * dt;
      const d = target - state.flip[side];
      state.flip[side] += Math.max(-maxStep, Math.min(maxStep, d));
    });
  }

  // ---- one ball, one bat ------------------------------------------------------------
  function batHit(state, ball, side) {
    const p = side === 'l' ? PIVOT_L : PIVOT_R;
    const t = flipperTip(state, side);
    const dx = t.x - p.x, dy = t.y - p.y;
    const len2 = dx * dx + dy * dy || 1;
    let u = ((ball.x - p.x) * dx + (ball.y - p.y) * dy) / len2;
    u = Math.max(0, Math.min(1, u));
    const qx = p.x + u * dx, qy = p.y + u * dy;
    const ddx = ball.x - qx, ddy = ball.y - qy;
    const d = Math.hypot(ddx, ddy);
    const reach = BALL_R + FLIP.thick / 2;
    if (d > reach) return false;
    const nx = d ? ddx / d : 0, ny = d ? ddy / d : -1;
    const dot = ball.vx * nx + ball.vy * ny;
    if (dot > 0) return false;            // already leaving the bat: no jitter
    ball.x = qx + nx * (reach + 0.6);
    ball.y = qy + ny * (reach + 0.6);
    state.quiet = 0;
    state.stall = 0;
    state.lastX = null;
    if (state.targets[side]) {
      // a bat in motion throws the ball up the table, slightly inward, so a good save
      // ends up in the bricks and not in a side wall
      ball.vy = -0.85 * BALL_SPEED;
      ball.vx = (side === 'l' ? 0.32 : -0.32) * BALL_SPEED;
    } else {
      // A bat at rest is a slope, not a trampoline: the ball loses most of its bounce and
      // runs down the slope toward the drain. The slide starts from the ball's own speed
      // (never slower than the bat's slope), so landing on a bat spends the ball's energy
      // instead of resetting it — while a slow slide still gives a child a moment to flip.
      const speed = Math.hypot(ball.vx, ball.vy);
      const slide = Math.max(BALL_SPEED * 0.28, Math.min(BALL_SPEED * 0.5, speed * 0.5));
      const downhill = side === 'l' ? { x: Math.cos(FLIP.rest), y: Math.sin(FLIP.rest) }
                                    : { x: -Math.cos(FLIP.rest), y: Math.sin(FLIP.rest) };
      // a slide, not a rattle: never faster than a slow bounce, so the ball visibly runs
      // down the bat and a child has the moment they need to flip
      ball.vx = downhill.x * slide;
      ball.vy = downhill.y * slide;
    }
    return true;
  }

  // Advance the table by dt seconds. Returns { lost, broken } for this step.
  function advance(state, dt) {
    if (state.over) return { lost: false, broken: 0 };
    stepFlippers(state, dt);
    if (!state.ball) return { lost: false, broken: 0 };
    if (state.waiting > 0) { state.waiting -= dt * 1000; return { lost: false, broken: 0 }; }

    state.quiet += dt;
    // A ball pinned against a bat has no bounce to be given (the dot product says it is
    // already leaving), so a stall needs its own valve: barely moving for a moment is
    // enough for the table to give it a push.
    const b0 = state.ball;
    if (b0) {
      if (state.lastX == null) { state.lastX = b0.x; state.lastY = b0.y; }
      const moved = Math.abs(b0.x - state.lastX) + Math.abs(b0.y - state.lastY);
      state.stall = moved < 0.5 ? state.stall + dt : 0;
      state.lastX = b0.x; state.lastY = b0.y;
      if (state.stall > 0.9) nudge(state);
    }
    // and a ball that keeps moving but touches nothing for five seconds (a corner orbit)
    if (state.quiet > QUIET_MAX) nudge(state);

    const ball = state.ball;
    ball.vy += GRAVITY * dt;
    const steps = Math.max(1, Math.ceil(Math.hypot(ball.vx, ball.vy) * dt / (BALL_R * 0.8)));
    const h = dt / steps;
    let lost = false, broken = 0;
    for (let i = 0; i < steps; i++) {
      ball.x += ball.vx * h;
      ball.y += ball.vy * h;
      const r = collide(state, ball);
      broken += r.broken;
      if (r.lost) { lost = true; break; }
    }
    // A lost ball stops existing: the caller serves the next one. Without this, a ball
    // left below the floor would keep counting down the balls frame after frame.
    if (lost) state.ball = null;
    // constant speed: aim is the challenge, not the clock
    const s = Math.hypot(ball.vx, ball.vy) || BALL_SPEED;
    ball.vx *= BALL_SPEED / s;
    ball.vy *= BALL_SPEED / s;
    if (!lost) {
      const c = clampFlat(ball);
      ball.vx = c.vx; ball.vy = c.vy;
    }
    return { lost, broken };
  }

  function collide(state, ball) {
    // walls
    if (ball.x - BALL_R < WALL) { ball.x = WALL + BALL_R; Object.assign(ball, offWall(ball, 'x')); }
    if (ball.x + BALL_R > W - WALL) { ball.x = W - WALL - BALL_R; Object.assign(ball, offWall(ball, 'x')); }
    if (ball.y - BALL_R < WALL) { ball.y = WALL + BALL_R; Object.assign(ball, offWall(ball, 'y')); }

    // The drain is the only way past the bats, so the ball is lost the moment it is
    // through the gap between the tips — not seventy pixels lower, where it would look
    // like it vanished. The floor is a second line of defence, in case a ball is ever
    // below a bat instead of through the drain.
    const tipL = flipperTip(state, 'l'), tipR = flipperTip(state, 'r');
    const gap0 = Math.min(tipL.x, tipR.x), gap1 = Math.max(tipL.x, tipR.x);
    const drainY = Math.max(tipL.y, tipR.y);
    // The gap is measured from the middle of the two tips, not from a ball's width below
    // them: a ball that has slid into the gap should drop through, not rattle between the
    // two rounded ends for a moment first.
    const throughGap = ball.x > gap0 && ball.x < gap1 && ball.y + BALL_R * 0.5 > drainY;
    if (throughGap || ball.y - BALL_R > FLOOR_Y) {
      state.balls -= 1; state.lost += 1;
      return { lost: true, broken: 0 };
    }

    // bricks: the shallowest overlap decides which side was hit
    for (let i = 0; i < state.bricks.length; i++) {
      const b = state.bricks[i];
      if (!hitBrick(b, ball)) continue;
      state.bricks.splice(i, 1);
      state.score += 1;
      state.quiet = 0;
      const ox = Math.min(ball.x + BALL_R - b.x, b.x + b.w - (ball.x - BALL_R));
      const oy = Math.min(ball.y + BALL_R - b.y, b.y + b.h - (ball.y - BALL_R));
      Object.assign(ball, offWall(ball, ox < oy ? 'x' : 'y'));
      ball.x += ball.vx * 0.004;
      ball.y += ball.vy * 0.004;
      return { lost: false, broken: 1 };
    }

    // bats
    batHit(state, ball, 'l') || batHit(state, ball, 'r');
    return { lost: false, broken: 0 };
  }

  // Play a whole table with no screen, driven by a policy: the tests use this, and it is
  // the same code the game runs, not a copy of it.
  function simulate(pattern, policy, seconds = 60, dt = 1 / 60) {
    const state = startRound(pattern);
    let t = 0, swings = 0;
    while (t < seconds && state.balls > 0 && !state.over) {
      if (policy) {
        const want = policy(state) || {};
        ['l', 'r'].forEach(side => {
          const v = !!want[side];
          if (v !== !!state.targets[side]) swings++;
          state.targets[side] = v;
        });
      }
      const r = advance(state, dt);
      if (r.lost) {
        if (state.balls <= 0) { state.over = true; break; }
        serve(state);
      }
      if (state.bricks.length === 0) { state.over = true; state.cleared = true; break; }
      t += dt;
    }
    return { state, seconds: t, swings };
  }

  // ---- the game's own drawings -------------------------------------------------------
  const art = '<svg viewBox="0 0 200 120" aria-hidden="true" class="gm-art" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="200" height="120" rx="14" fill="#3d2410"/>' +
    '<rect x="34" y="16" width="132" height="88" rx="8" fill="#fdf0d2" stroke="#c9a96a" stroke-width="3"/>' +
    '<g stroke="#a0612a" stroke-width="1.6">' +
    '<rect x="46" y="28" width="28" height="11" rx="3" fill="#f0b8a0"/><rect x="80" y="28" width="28" height="11" rx="3" fill="#9fd6c0"/><rect x="114" y="28" width="28" height="11" rx="3" fill="#f5d98a"/>' +
    '<rect x="46" y="44" width="28" height="11" rx="3" fill="#d8c8ea"/><rect x="80" y="44" width="28" height="11" rx="3" fill="#f0b8a0"/><rect x="114" y="44" width="28" height="11" rx="3" fill="#9fd6c0"/>' +
    '</g>' +
    '<circle cx="128" cy="70" r="6" fill="#ffd23f" stroke="#a0612a" stroke-width="2"/>' +
    '<path d="M62 97l22 -13" stroke="#e2412f" stroke-width="9" stroke-linecap="round"/>' +
    '<path d="M138 97l-22 -13" stroke="#e2412f" stroke-width="9" stroke-linecap="round"/>' +
    '</svg>';

  const snapshot = '<svg viewBox="0 0 320 200" aria-hidden="true" class="gm-shotsvg" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="320" height="200" rx="16" fill="#3d2410"/>' +
    '<rect x="12" y="12" width="296" height="176" rx="10" fill="#fdf0d2" stroke="#c9a96a" stroke-width="3"/>' +
    '<g fill="#e2412f"><circle cx="30" cy="30" r="6"/><circle cx="48" cy="30" r="6"/><circle cx="66" cy="30" r="6"/></g>' +
    '<circle cx="86" cy="30" r="11" fill="none" stroke="#a0612a" stroke-width="2"/>' +
    '<text x="86" y="36" text-anchor="middle" font-family="Chewy,cursive" font-size="14" fill="#a0612a">3</text>' +
    '<g stroke="#a0612a" stroke-width="1.5">' +
    '<rect x="56" y="56" width="40" height="13" rx="3" fill="#f0b8a0"/><rect x="102" y="56" width="40" height="13" rx="3" fill="#9fd6c0"/><rect x="148" y="56" width="40" height="13" rx="3" fill="#f5d98a"/><rect x="194" y="56" width="40" height="13" rx="3" fill="#d8c8ea"/>' +
    '<rect x="56" y="75" width="40" height="13" rx="3" fill="#f5d98a"/><rect x="194" y="75" width="40" height="13" rx="3" fill="#9fd6c0"/>' +
    '</g>' +
    '<circle cx="150" cy="122" r="7" fill="#ffd23f" stroke="#a0612a" stroke-width="2"/>' +
    '<path d="M150 122L190 104" stroke="#e2412f" stroke-width="2.5" stroke-dasharray="5 4"/>' +
    '<path d="M190 104L168 78" stroke="#e2412f" stroke-width="2.5" stroke-dasharray="5 4"/>' +
    '<path d="M104 176l34 -17" stroke="#e2412f" stroke-width="10" stroke-linecap="round"/>' +
    '<path d="M216 176l-34 -17" stroke="#e2412f" stroke-width="10" stroke-linecap="round"/>' +
    '</svg>';

  function mount(host, api) {
    const blob = api.blob;
    const el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    };

    const wrap = el('div', 'gm-flip');
    const bar = el('div', 'gm-bar');
    const ballsEl = el('span', 'gm-lives');
    const scoreEl = el('span', 'gm-score');
    bar.append(ballsEl, scoreEl);
    const stage = el('div', 'gm-stage gm-flip-stage');
    const canvas = document.createElement('canvas');
    canvas.className = 'gm-canvas';
    canvas.width = W; canvas.height = H;
    stage.append(canvas);
    const hint = el('p', 'gm-trex-hint', 'Touche à gauche ou à droite pour lever les flippers.');
    const keyRow = el('div', 'row centre');
    const leftBtn = el('button', 'gm-jump', '◀ Gauche');
    const rightBtn = el('button', 'gm-jump', 'Droite ▶');
    leftBtn.type = 'button'; rightBtn.type = 'button';
    keyRow.append(leftBtn, rightBtn);
    wrap.append(bar, stage, hint, keyRow);
    host.append(wrap);

    let ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }
    if (!ctx) {
      hint.textContent = 'Ce jeu a besoin d’un navigateur plus récent.';
      leftBtn.disabled = true; rightBtn.disabled = true;
      return { stop() {} };
    }

    const state = startRound();

    // The bar uses the same hearts as the dino (decisions 6c), as balls.
    const BALL_SVG = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">' +
      '<circle cx="10" cy="10" r="8" fill="currentColor"/></svg>';
    const paintBalls = () => {
      ballsEl.textContent = '';
      for (let i = 0; i < BALLS; i++) {
        const b = el('span', 'gm-life gm-ball' + (i < state.balls ? '' : ' gone'));
        b.innerHTML = BALL_SVG;
        ballsEl.append(b);
      }
      const num = el('b', 'gm-lives-n', String(state.balls));
      num.setAttribute('aria-hidden', 'true');
      ballsEl.append(num);
      ballsEl.setAttribute('aria-label', state.balls + ' balle' + (state.balls > 1 ? 's' : '') + ' sur ' + BALLS);
      ballsEl.classList.toggle('danger', state.balls === 1);
    };
    const paintScore = () => {
      scoreEl.textContent = state.score + ' brique' + (state.score > 1 ? 's' : '');
    };

    const stop = () => {
      if (stopped) return;
      stopped = true;
      state.over = true;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      canvas.removeEventListener('pointerdown', onPointer);
      leftBtn.removeEventListener('pointerdown', lb.down);
      leftBtn.removeEventListener('pointerup', lb.up);
      leftBtn.removeEventListener('pointerleave', lb.up);
      rightBtn.removeEventListener('pointerdown', rb.down);
      rightBtn.removeEventListener('pointerup', rb.up);
      rightBtn.removeEventListener('pointerleave', rb.up);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVis);
      if (typeof host.removeEventListener === 'function') host.removeEventListener('gm-leave', stop);
      api.save();
    };

    // Wall of a table cleared: every brick gone is the end of the round, and it says so
    // before the "out of balls" line can.
    function finishRound(cleared) {
      if (state.over) return;
      const n = state.score;
      blob.paused = null;                  // a round is never carried over (section 4)
      if (n > blob.progress.best) blob.progress.best = n;
      const count = n + ' brique' + (n > 1 ? 's' : '') + ' cassée' + (n > 1 ? 's' : '');
      api.finish((cleared ? 'Table finie ! ' + count : 'Manche terminée : ' + count) +
        '. Ton record : ' + blob.progress.best + '.');
      stop();
    }

    // ---- drawing ---------------------------------------------------------------
    function rr(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#3d2410';                 // the wooden frame
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fdf0d2';                 // the playfield
      ctx.fillRect(WALL, WALL, W - 2 * WALL, H - WALL);
      ctx.strokeStyle = '#c9a96a';
      ctx.lineWidth = 3;
      ctx.strokeRect(WALL, WALL, W - 2 * WALL, H - WALL);
      // the hole is drawn just under the drain, so a child sees where a lost ball goes
      ctx.fillStyle = '#3d2410';
      rr(W / 2 - 16, Math.max(flipperTip(state, 'l').y, flipperTip(state, 'r').y) + 6, 32, 8, 4);
      ctx.fill();

      state.bricks.forEach(b => {
        ctx.fillStyle = b.colour;
        rr(b.x, b.y, b.w, b.h, 3);
        ctx.fill();
        ctx.strokeStyle = '#a0612a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      ['l', 'r'].forEach(side => {
        const p = side === 'l' ? PIVOT_L : PIVOT_R;
        const t = flipperTip(state, side);
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#e2412f';
        ctx.lineWidth = FLIP.thick;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(t.x, t.y); ctx.stroke();
        ctx.strokeStyle = '#ffe9a8';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(t.x, t.y); ctx.stroke();
      });

      const b = state.ball;
      if (b) {
        ctx.fillStyle = 'rgba(61,36,16,.22)';
        ctx.beginPath(); ctx.arc(b.x + 1.5, b.y + 2, BALL_R, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd23f';
        ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#a0612a';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    let raf = 0, last = 0, stopped = false;

    function frame(now) {
      raf = 0;
      if (state.over) return;
      const dt = Math.min(50, Math.max(0, now - last)) / 1000;
      last = now;
      const r = advance(state, dt);
      if (r.broken) paintScore();
      if (r.lost) {
        paintBalls();
        if (state.balls <= 0) { finishRound(false); return; }
        serve(state);
      }
      if (state.bricks.length === 0 && state.balls > 0) { draw(); finishRound(true); return; }
      draw();
      raf = requestAnimationFrame(frame);
    }

    // ---- controls ----------------------------------------------------------------
    const swing = (side, on) => {
      if (state.over) return;
      state.targets[side] = !!on;
      hint.classList.add('bye');
    };
    const onPointer = e => {
      if (e.preventDefault) e.preventDefault();
      const r = canvas.getBoundingClientRect();
      const x = e.clientX == null ? r.width / 2 : e.clientX - r.left;
      const side = x < r.width / 2 ? 'l' : 'r';
      swing(side, true);
      setTimeout(() => swing(side, false), FLIP.ms + 60);
    };
    const KEYS = { ArrowLeft: 'l', q: 'l', a: 'l', ArrowRight: 'r', d: 'r' };
    const onKeyDown = e => {
      if (e.key === ' ') { e.preventDefault(); swing('l', true); swing('r', true); return; }
      const side = KEYS[e.key];
      if (side) { e.preventDefault(); swing(side, true); }
    };
    const onKeyUp = e => {
      if (e.key === ' ') { swing('l', false); swing('r', false); return; }
      const side = KEYS[e.key];
      if (side) swing(side, false);
    };
    const hold = side => ({
      down: e => { if (e.preventDefault) e.preventDefault(); swing(side, true); },
      up: e => { if (e.preventDefault) e.preventDefault(); swing(side, false); }
    });
    const lb = hold('l'), rb = hold('r');
    canvas.addEventListener('pointerdown', onPointer);
    leftBtn.addEventListener('pointerdown', lb.down);
    leftBtn.addEventListener('pointerup', lb.up);
    leftBtn.addEventListener('pointerleave', lb.up);
    rightBtn.addEventListener('pointerdown', rb.down);
    rightBtn.addEventListener('pointerup', rb.up);
    rightBtn.addEventListener('pointerleave', rb.up);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    function onVis() {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      } else if (!state.over && !raf) {
        last = performance.now ? performance.now() : Date.now();
        raf = requestAnimationFrame(frame);
      }
    }
    document.addEventListener('visibilitychange', onVis);
    if (typeof host.addEventListener === 'function') host.addEventListener('gm-leave', stop);

    paintBalls();
    paintScore();
    last = performance.now ? performance.now() : Date.now();
    raf = requestAnimationFrame(frame);
    return { stop };
  }

  Games.register({
    id: 'flipper',
    name: 'Le flipper',
    blurb: 'Fais rebondir la balle sur les flippers.',
    art,
    snapshot,
    roundText: 'une manche = 3 balles',
    price: PRICE,
    fresh,
    mount
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      BALLS, PRICE, W, H, WALL, BALL_R, BALL_SPEED, GRAVITY, FLIP, PIVOT_L, PIVOT_R,
      MIN_ANGLE, PATTERNS, PATTERN_NAMES, MASKS, ROWS, COLS, FLIP_Y, FLOOR_Y,
      layout, hitBrick, offWall, clampFlat, flipperTip, startRound, serve, stepFlippers,
      advance, simulate, QUIET_MAX
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
