/* Game 2: Le petit dino.
 *
 * A little dinosaur runs; cacti come at him. Tap the field, press Space, or use the
 * Sauter button to jump. One round is one run with three hearts: every cactus touched
 * costs a heart, and the run ends when the hearts are gone. The price is declared here
 * and nowhere else.
 *
 * No resume (docs/decisions.md, section 4): the run lives in memory, leaving ends it,
 * but the record keeps the best number of cacti cleared.
 */
(function (root) {
  const Games = (typeof module !== 'undefined' && module.exports) ? require('./games.js') : root.Games;
  if (!Games) return;

  const LIVES = 3;
  const PRICE = 2;
  const STATE_V = 1;

  // The board is drawn in a fixed 480 x 200 space and scaled by CSS: the physics are in
  // these units, so the game feels the same on a phone and on a laptop.
  const W = 480, H = 200;
  const GROUND = 168;                                  // the ground line
  const DINO = { x: 56, w: 42, h: 46 };
  const PHYSICS = { vy: -540, g: 1400, boost: 600, boostMs: 160 };   // ~104 px jump, ~0.77 s
  const START_SPEED = 120;                             // px/s: a quiet walking pace
  const TOP_SPEED = 460;                               // px/s: only a very long run gets here
  const FULL_SPEED_MS = 240000;                        // four minutes of play to get there

  // Forgiving: a child who just about clears a cactus should clear it.
  const HITBOX = { dino: 9, ob: 5 };

  function fresh() {
    return { v: STATE_V, best: 0 };                    // progress only: the best run ever
  }

  // Speed climbs with the length of the run, slowly at first; this is the only difficulty
  // dial. It never jumps: between two cacti the child always gets a slightly faster pace.
  function speedAt(ms) {
    const k = Math.min(1, ms / FULL_SPEED_MS);
    return START_SPEED + (TOP_SPEED - START_SPEED) * k * k;   // slow start, steady climb
  }

  // Cacti are spaced in SECONDS, not pixels, so a faster run never asks for a jump the
  // dino cannot make: one jump lasts ~0.6 s, and the gap never drops below 0.8 s.
  // Gaps also close as the run goes on, but never below 0.8 s: one jump lasts ~0.6 s.
  function gapAt(ms) { return speedAt(ms) * (1.7 - 0.9 * Math.min(1, ms / FULL_SPEED_MS)); }

  // Axis-aligned overlap, with each shape shrunk a little.
  function hits(dino, ob) {
    return dino.x + HITBOX.dino < ob.x + ob.w - HITBOX.ob &&
           dino.x + dino.w - HITBOX.dino > ob.x + HITBOX.ob &&
           dino.y + HITBOX.dino < ob.y + ob.h - HITBOX.ob &&
           dino.y + dino.h - HITBOX.dino > ob.y + HITBOX.ob;
  }

  // The game's own tile picture: the dino, mid-jump, over a cactus.
  const art = '<svg viewBox="0 0 200 120" aria-hidden="true" class="gm-art" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="200" height="120" rx="14" fill="#fdf0d2"/>' +
    '<circle cx="158" cy="30" r="12" fill="#ffd23f"/>' +
    '<path d="M20 94h160" stroke="#c9a96a" stroke-width="4" stroke-linecap="round"/>' +
    '<g fill="#5b8c3f">' +
    '<rect x="122" y="40" width="22" height="54" rx="8"/>' +
    '<rect x="104" y="58" width="22" height="9" rx="4.5"/><rect x="104" y="44" width="9" height="22" rx="4.5"/>' +
    '<rect x="140" y="68" width="22" height="9" rx="4.5"/><rect x="153" y="52" width="9" height="24" rx="4.5"/>' +
    '</g>' +
    '<g fill="#7a4a1c">' +
    '<rect x="46" y="48" width="34" height="26" rx="11"/>' +
    '<rect x="64" y="30" width="24" height="24" rx="9"/>' +
    '<rect x="84" y="40" width="10" height="10" rx="3"/>' +
    '<path d="M48 60L28 74l20 6z"/>' +
    '<rect x="52" y="70" width="8" height="20" rx="3"/><rect x="68" y="70" width="8" height="20" rx="3"/>' +
    '</g>' +
    '<circle cx="78" cy="38" r="3" fill="#fdf0d2"/>' +
    '</svg>';

  // A real view of a run: hearts, score, ground, the dino in the air, a cactus.
  const snapshot = '<svg viewBox="0 0 320 200" aria-hidden="true" class="gm-shotsvg" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="320" height="200" rx="16" fill="#fdf0d2"/>' +
    '<g fill="#e2412f"><path d="M14 22c-4-4-11 0-8 5l8 7 8-7c3-5-4-9-8-5z"/>' +
    '<path d="M34 22c-4-4-11 0-8 5l8 7 8-7c3-5-4-9-8-5z"/>' +
    '<path d="M54 22c-4-4-11 0-8 5l8 7 8-7c3-5-4-9-8-5z"/></g>' +
    '<circle cx="82" cy="20" r="12" fill="none" stroke="#e2412f" stroke-width="2.5"/>' +
    '<text x="82" y="26" text-anchor="middle" font-family="Chewy,cursive" font-size="16" fill="#3d2410">3</text>' +
    '<text x="304" y="34" text-anchor="end" font-family="Nunito,sans-serif" font-size="22" font-weight="800" fill="#a0612a">7</text>' +
    // the dino, in the air: body, head, snout, tail, legs, eye
    '<g fill="#7a4a1c">' +
    '<rect x="98" y="96" width="26" height="20" rx="9"/>' +
    '<rect x="116" y="82" width="20" height="22" rx="8"/>' +
    '<rect x="130" y="92" width="12" height="9" rx="4"/>' +
    '<path d="M100 106l-18 8 18 6z"/>' +
    '<rect x="102" y="114" width="7" height="12" rx="3"/><rect x="114" y="114" width="7" height="12" rx="3"/>' +
    '</g>' +
    '<circle cx="128" cy="90" r="2.8" fill="#fdf0d2"/>' +
    // the cactus, waiting
    '<g fill="#5b8c3f">' +
    '<rect x="196" y="104" width="26" height="66" rx="9"/>' +
    '<rect x="176" y="124" width="26" height="10" rx="5"/><rect x="176" y="110" width="10" height="24" rx="5"/>' +
    '<rect x="220" y="134" width="26" height="10" rx="5"/><rect x="236" y="118" width="10" height="26" rx="5"/>' +
    '</g>' +
    // the ground and its dashes
    '<path d="M10 170h300" stroke="#c9a96a" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M26 182h22M60 182h14M86 182h26M128 182h18M162 182h24M202 182h16M228 182h28M266 182h22" stroke="#e3cf9f" stroke-width="3" stroke-linecap="round"/>' +
    '</svg>';

  function mount(host, api) {
    const blob = api.blob;
    const el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls; if (text != null) n.textContent = text; return n;
    };

    const wrap = el('div', 'gm-trex');
    const bar = el('div', 'gm-bar');
    const livesEl = el('span', 'gm-lives');
    const scoreEl = el('span', 'gm-score');
    bar.append(livesEl, scoreEl);
    const stage = el('div', 'gm-stage');
    const canvas = document.createElement('canvas');
    canvas.className = 'gm-canvas';
    canvas.width = W; canvas.height = H;
    stage.append(canvas);
    const hint = el('p', 'gm-trex-hint', 'Touche le dinosaure pour sauter.');
    const jumpRow = el('div', 'row centre');
    const jumpBtn = el('button', 'gm-jump', 'Sauter');
    jumpBtn.type = 'button';
    jumpRow.append(jumpBtn);
    wrap.append(bar, stage, hint, jumpRow);
    host.append(wrap);

    let ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }
    if (!ctx) {
      // No canvas at all: say so plainly instead of showing an empty box.
      hint.textContent = 'Ce jeu a besoin d’un navigateur plus récent.';
      jumpBtn.disabled = true;
      return { stop() {} };
    }

    // One run, in memory only.
    const run = {
      elapsed: 0, speed: speedAt(0), score: 0, lives: LIVES,
      y: 0, vy: 0, onGround: true, hold: 0, holding: false,
      invuln: 0, obstacles: [], nextIn: 340, cloud: 0, over: false, t: 0
    };
    let raf = 0, last = 0, stopped = false;

    // Three hearts, the spent ones greyed out, and the number in a badge: a child who
    // cannot count the hearts yet still reads "2".
    // NB: an SVG built with createElement('svg') is an HTML element and never draws. The
    // hearts are built as markup inside a span, which the parser puts in the SVG namespace.
    const heartSVG = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">' +
      '<path d="M10 17C4 13 2 10 2 7.5 2 5 4 3 6.5 3c1.5 0 2.7.7 3.5 1.9C10.8 3.7 12 3 13.5 3 16 3 18 5 18 7.5 18 10 16 13 10 17z" fill="currentColor"/></svg>';
    const paintLives = () => {
      livesEl.textContent = '';
      for (let i = 0; i < LIVES; i++) {
        const h = el('span', 'gm-life' + (i < run.lives ? '' : ' gone'));
        h.innerHTML = heartSVG;
        livesEl.append(h);
      }
      const num = el('b', 'gm-lives-n', String(run.lives));
      num.setAttribute('aria-hidden', 'true');
      livesEl.append(num);
      livesEl.setAttribute('aria-label', run.lives + ' vie' + (run.lives > 1 ? 's' : '') + ' sur ' + LIVES);
      livesEl.classList.toggle('danger', run.lives === 1);
    };
    const paintScore = () => { scoreEl.textContent = run.score + ' franchi' + (run.score > 1 ? 's' : ''); };

    // Big cacti: a tall one (52-58 px) stands above the dino, a short one (40-46 px) is
    // chest-high. Widths are kept narrow, because the time a cactus takes to pass the dino
    // must stay shorter than the time one jump spends above its height. The tests check
    // that rule for every size and speed rather than trusting it.
    const SHAPES = {
      tall: () => ({ h: 52 + Math.random() * 6, w: 24 + Math.random() * 6 }),
      short: () => ({ h: 40 + Math.random() * 6, w: 21 + Math.random() * 6 })
    };
    const obstacle = (x, shape) => {
      const s = SHAPES[shape || (Math.random() < 0.45 ? 'tall' : 'short')]();
      return { x, y: GROUND - s.h, w: s.w, h: s.h };
    };
    // Now and then two narrow cacti stand together: more of them on the road, still one
    // jump over both.
    const spawn = () => {
      if (Math.random() < 0.3) {
        const a = obstacle(W + 20, 'short');
        a.w = 16 + Math.random() * 4;
        run.obstacles.push(a);
        const b = obstacle(a.x + a.w + 3, 'short');
        b.w = 16 + Math.random() * 4;
        run.obstacles.push(b);
      } else {
        run.obstacles.push(obstacle(W + 20));
      }
    };

    const dinoBox = () => ({ x: DINO.x, y: GROUND - DINO.h + run.y, w: DINO.w, h: DINO.h });

    function jump() {
      if (run.over || !run.onGround) return;
      run.vy = PHYSICS.vy; run.onGround = false; run.holding = true; run.hold = 0;
      hint.classList.add('bye');
    }

    function loseLife() {
      run.lives -= 1; run.invuln = 1400;
      // a short shake, so losing a heart is felt and not just noticed
      stage.classList.remove('bump'); void stage.offsetWidth; stage.classList.add('bump');
      // The cactus that was hit is behind him now: clear it, so he is not hit twice.
      run.obstacles = run.obstacles.filter(o => o.x > DINO.x + 80);
      paintLives();
      if (run.lives <= 0) finishRound();
    }

    // The run is over: report it, then shut everything down (no frames, no listeners).
    function finishRound() {
      if (run.over) return;
      run.over = true;
      blob.paused = null;
      api.save();
      api.finish('Manche terminée : ' + run.score + ' cactus franchi' + (run.score > 1 ? 's' : '') +
        '. Ton record : ' + blob.progress.best + '.');
      stop();
    }

    // ---- drawing -------------------------------------------------------------
    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function drawDino(x, y, running) {
      ctx.fillStyle = '#7a4a1c';
      roundRect(x + 4, y + 18, 26, 20, 9); ctx.fill();                   // body
      roundRect(x + 22, y + 2, 20, 22, 8); ctx.fill();                   // head
      roundRect(x + 36, y + 12, 12, 10, 4); ctx.fill();                  // snout
      ctx.beginPath();                                                    // tail
      ctx.moveTo(x + 8, y + 22); ctx.lineTo(x - 14, y + 32); ctx.lineTo(x + 8, y + 36);
      ctx.closePath(); ctx.fill();
      // two legs, alternating while he runs
      const t = Math.floor(run.t / 110) % 2;
      const lift = run.onGround && running ? [t ? 0 : 3, t ? 3 : 0] : [0, 0];
      roundRect(x + 8, y + 34 + lift[0], 7, 12, 3); ctx.fill();
      roundRect(x + 20, y + 34 + lift[1], 7, 12, 3); ctx.fill();
      roundRect(x + 22, y + 27, 8, 5, 2); ctx.fill();                    // little arm
      ctx.fillStyle = '#fdf0d2';                                         // eye
      ctx.beginPath(); ctx.arc(x + 34, y + 10, 2.8, 0, 7); ctx.fill();
      ctx.fillStyle = '#7a4a1c';                                         // mouth
      roundRect(x + 44, y + 18, 4, 2.4, 1.2); ctx.fill();
    }

    // A saguaro: a thick trunk and two arms that grow from the trunk and bend upward,
    // sized from the cactus itself, so a big cactus looks like a big cactus.
    function drawCactus(o) {
      const arm = Math.max(7, o.w * 0.28);              // arm thickness
      const reach = o.w * 0.42;                          // how far an arm sticks out
      const up = Math.min(o.h * 0.34, 26);               // how far an arm climbs
      const mid = o.y + o.h * 0.5;
      ctx.fillStyle = '#5b8c3f';
      roundRect(o.x + o.w * 0.3, o.y, o.w * 0.4, o.h, 6); ctx.fill();          // trunk
      roundRect(o.x, mid, reach + arm, arm, arm / 2); ctx.fill();              // left arm, out
      roundRect(o.x, mid - up, arm, up + arm, arm / 2); ctx.fill();            // left arm, up
      roundRect(o.x + o.w - reach - arm, mid + 9, reach + arm, arm, arm / 2); ctx.fill();
      roundRect(o.x + o.w - arm, mid + 9 - up, arm, up + arm, arm / 2); ctx.fill();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#fdf0d2'; ctx.fillRect(0, 0, W, H);                // sky
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(W - 52, 40, 20, 0, 7); ctx.fill();         // sun
      ctx.fillStyle = '#fff8e2';                                          // one drifting cloud
      const cx = ((run.cloud % (W + 140)) - 70);
      roundRect(cx, 46, 56, 16, 8); ctx.fill();
      roundRect(cx + 16, 38, 34, 16, 8); ctx.fill();
      // ground
      ctx.strokeStyle = '#c9a96a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();
      ctx.strokeStyle = '#e3cf9f'; ctx.lineWidth = 3;
      const shift = run.elapsed * run.speed * 0.001;
      for (let i = 0; i < 8; i++) {
        const x = ((i * 64 - shift) % (W + 64) + W + 64) % (W + 64) - 32;
        ctx.beginPath(); ctx.moveTo(x, GROUND + 12); ctx.lineTo(x + 22, GROUND + 12); ctx.stroke();
      }
      run.obstacles.forEach(o => { if (o.x < W + 40) drawCactus(o); });
      drawDino(DINO.x, GROUND - DINO.h + run.y, true);
    }

    // ---- one frame -----------------------------------------------------------
    let saveTick = 0;
    function frame(now) {
      raf = 0;
      if (run.over) return;
      const dt = Math.min(50, now - last) / 1000;
      last = now;
      run.t += dt * 1000;
      run.elapsed += dt * 1000;
      run.speed = speedAt(run.elapsed);
      if (run.invuln > 0) run.invuln -= dt * 1000;

      // jump arc, with a little more lift while the child keeps holding
      if (!run.onGround) {
        if (run.holding) { run.hold += dt * 1000; if (run.hold < PHYSICS.boostMs && run.vy < 0) run.vy -= PHYSICS.boost * dt; }
        run.vy += PHYSICS.g * dt;
        run.y += run.vy * dt;
        if (run.y >= 0) { run.y = 0; run.vy = 0; run.onGround = true; run.holding = false; }
      }

      // cacti
      run.nextIn -= run.speed * dt;
      if (run.nextIn <= 0) { spawn(); run.nextIn = gapAt(run.elapsed) + Math.random() * 60; }
      const box = dinoBox();
      run.obstacles.forEach(o => { o.x -= run.speed * dt; });
      run.obstacles = run.obstacles.filter(o => {
        if (o.x + o.w < DINO.x + 8 && !o.passed) {
          o.passed = true; run.score += 1;
          if (run.score > blob.progress.best) blob.progress.best = run.score;
          paintScore();
        }
        return o.x + o.w > -60;
      });
      if (run.invuln <= 0 && run.obstacles.some(o => hits(box, o))) loseLife();
      if (run.over) return;                       // finishRound() already shut us down

      run.cloud += run.speed * dt * 0.25;
      draw();

      // the record must survive a child who walks away mid-run
      saveTick += dt * 1000;
      if (saveTick > 4000) { saveTick = 0; api.save(); }

      raf = requestAnimationFrame(frame);
    }

    const onKey = e => {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'z' || e.key === 'w') { e.preventDefault(); jump(); }
    };
    const onDown = e => { e.preventDefault(); jump(); };
    const onJumpBtn = e => { e.preventDefault(); jump(); };
    const onUp = () => { run.holding = false; };
    canvas.addEventListener('pointerdown', onDown);
    jumpBtn.addEventListener('click', onJumpBtn);
    document.addEventListener('keydown', onKey);
    document.addEventListener('keyup', onUp);

    // stop() is the leave hook: no more frames, nothing kept for a resume.
    const stop = () => {
      if (stopped) return;
      stopped = true; run.over = true;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      canvas.removeEventListener('pointerdown', onDown);
      jumpBtn.removeEventListener('click', onJumpBtn);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('keyup', onUp);
      document.removeEventListener('visibilitychange', onVis);
      api.save();
    };
    // Switching app freezes the run (the time cannot be cheated) but does not end it:
    // the round ends when the child leaves it, not when a notification arrives.
    function onHide() {
      run.holding = false;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    const onShow = () => {
      if (run.over || stopped || raf || document.hidden) return;
      last = performance.now ? performance.now() : Date.now();
      raf = requestAnimationFrame(frame);
    };
    function onVis() { if (document.hidden) onHide(); else onShow(); }
    document.addEventListener('visibilitychange', onVis);
    host.addEventListener('gm-leave', stop);

    paintLives(); paintScore();
    last = performance.now ? performance.now() : Date.now();
    raf = requestAnimationFrame(frame);
    return { stop };
  }

  Games.register({
    id: 'trex',
    name: 'Le petit dino',
    blurb: 'Saute par-dessus les cactus.',
    art,
    snapshot,
    roundText: 'une manche = une course, 3 vies',
    price: PRICE,
    fresh,
    mount
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LIVES, PRICE, speedAt, gapAt, hits, PHYSICS, GROUND, DINO, FULL_SPEED_MS,
      START_SPEED, TOP_SPEED, HITBOX };
  }
})(typeof window !== 'undefined' ? window : globalThis);
