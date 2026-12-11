/* Game 5: La méduse.
 *
 * A plain shooting game, with no sums in it at all: the child slides a little boat along
 * the shore and soaks the jellyfish that come down the water. The pistol is the same toy
 * squirt gun as on the island of targets (fat barrel, bright jet, splash), so the two games
 * look like one world, and nothing in this app ever hurts anything.
 *
 * The loop a six-year-old already knows: move, aim, shoot, do not get touched. One finger
 * holds left, one holds right, one holds the trigger. There is nothing to read on the board
 * and no number to type: hearts for what is left, and a count of jellyfish soaked. The only
 * sentence is the one under the board, for a grown-up.
 *
 * Why the jellyfish come DOWN, not up: the whole height of the board is the aiming time.
 * A child sees one arrive at the top and has ten seconds to slide the boat under it, where
 * a jellyfish that rose from the bottom would touch the hull before anyone could react.
 * (docs/decisions.md, section 6g, has the measurements.)
 *
 * The rules are pure functions (startRound, move, shoot, spawnJelly, hitJelly, advance), so
 * the tests play whole rounds in Node with no screen; mount() only draws and takes input.
 *
 * No resume (docs/decisions.md, section 4): the round lives in memory, leaving ends it, but
 * the record keeps the best number of jellyfish soaked.
 */
(function (root) {
  const Games = (typeof module !== 'undefined' && module.exports) ? require('./games.js') : root.Games;
  if (!Games) return;

  const PRICE = 2;
  const STATE_V = 1;

  // The board is a fixed 320 x 420 space, scaled by CSS, like the flipper and the targets.
  const W = 320, H = 420;

  // The shore at the bottom, and the boat that slides along it.
  const SHORE_Y = H - 46;
  const BOAT = { w: 46, h: 26, speed: 210 };        // speed: px per second sideways
  const BOAT_X0 = W / 2;

  // The muzzle on the bow, and the waterline just above the boat: a jellyfish that reaches it
  // has "arrived", and that costs a heart wherever the boat happens to be. Same rule as a
  // target escaping on the island of targets, so the two games punish the same mistake.
  const GUN_Y = SHORE_Y - BOAT.h - 6;
  const LINE = SHORE_Y - BOAT.h - 12;

  // A jellyfish sinks at 46 px/s to 92 px/s: between four and seven seconds to cross the
  // water, which is the aiming time a child gets. It is narrower than the boat on purpose,
  // so "roughly in front of it" is not enough and aiming is worth doing.
  const JELLY = { r: 11, speed: 46, top: 92, drift: 22, from: 50 };
  // A shot crosses the board in half a second and is a short jet, not a dot.
  const SHOT = { r: 5, speed: 620, tail: 20 };

  const LIVES = 3;
  // Holding the trigger fires at this rhythm: a tap gets its shot, a held thumb becomes a
  // metronome, and the game never turns into a hose.
  const FIRE_MS = 420;
  // One round: twenty jellyfish arrive, and the round is over when they have all come or the
  // hearts are gone. The waits shorten and the water admits one more as it goes on; those
  // dials are the whole difficulty, and they start gentle and never quite double.
  const ROUND = { lives: LIVES, jelly: 20, every: 1200, fast: 550, most: 3, ramp: 30000, hurt: 1200 };

  function fresh() {
    return { v: STATE_V, best: 0 };
  }

  function startRound() {
    return {
      boat: BOAT_X0, shots: [], jellies: [], splashes: [],
      lives: LIVES, score: 0, over: false,
      t: 0, nextIn: 900, spawned: 0, hurt: 0, cooldown: 0
    };
  }

  // Bring the boat back inside the board. Every way of moving ends here, so no input can
  // push it off the screen.
  function clampBoat(x) {
    return Math.max(BOAT.w / 2 + 4, Math.min(W - BOAT.w / 2 - 4, x));
  }

  // Left/right, one step. The boat stays on the screen: a child holding a button never
  // loses it.
  function move(state, dir, dt) {
    if (state.over) return state;
    state.boat = clampBoat(state.boat + dir * BOAT.speed * dt);
    return state;
  }

  // Aim by touching the water: the boat slides under the finger. Same clamp as the keys.
  function aimAt(state, x) {
    if (state.over) return state;
    state.boat = clampBoat(x);
    return state;
  }

  // One shot, straight up from the muzzle. `fired: false` while the rhythm is still cooling:
  // the caller has nothing to draw and nothing to punish.
  function shoot(state) {
    if (state.over || state.cooldown > 0) return { fired: false };
    state.cooldown = FIRE_MS;
    state.shots.push({ x: state.boat, y: GUN_Y - 30, vy: -SHOT.speed, r: SHOT.r, tail: SHOT.tail });
    return { fired: true, x: state.boat, y: GUN_Y - 30 };
  }

  // A jellyfish arrives at the top, drifts sideways a little and sinks. It never dives at
  // the boat diagonally, so a child's dodge is always a side step and never a guess.
  function spawnJelly(state) {
    const x = 26 + Math.random() * (W - 52);
    const dir = Math.random() < 0.5 ? -1 : 1;
    const heat = Math.min(1, state.t / ROUND.ramp);
    state.jellies.push({
      x, y: JELLY.from, r: JELLY.r,
      vy: JELLY.speed + Math.random() * 10 + (JELLY.top - JELLY.speed) * heat,
      vx: dir * (4 + Math.random() * 14),
      wob: Math.random() * 6.28
    });
    state.spawned += 1;
    return state.jellies[state.jellies.length - 1];
  }

  // A shot is a short jet: test the segment from its head to its tail, so a fast shot can
  // never step over a jellyfish between two frames.
  function hitJelly(j, s) {
    const tail = s.tail || 0;
    const y0 = s.y, y1 = s.y + tail;                 // the tail is behind the head, below it
    const nearY = j.y + j.r >= Math.min(y0, y1) && j.y - j.r <= Math.max(y0, y1);
    return Math.abs(j.x - s.x) <= j.r + s.r && (nearY || Math.hypot(j.x - s.x, j.y - s.y) <= j.r + s.r);
  }

  // One step of the world.
  function advance(state, dt) {
    if (state.over) return state;
    state.t += dt * 1000;
    state.cooldown = Math.max(0, state.cooldown - dt * 1000);
    state.hurt = Math.max(0, state.hurt - dt * 1000);

    // Arrivals: one at a time, never more than a child can watch at once. The waits shorten
    // and the water admits one more as the round goes on.
    const heat = Math.min(1, state.t / ROUND.ramp);
    const most = Math.round(ROUND.most + 2 * heat);            // 3 at first, 5 at full heat
    state.nextIn -= dt * 1000;
    if (state.nextIn <= 0 && state.jellies.length < most && state.spawned < ROUND.jelly) {
      spawnJelly(state);
      state.nextIn = ROUND.every + (ROUND.fast - ROUND.every) * heat;
    }

    for (const s of state.shots) s.y += s.vy * dt;
    state.shots = state.shots.filter(s => s.y > -30);

    for (const j of state.jellies) {
      j.y += j.vy * dt;
      j.x += j.vx * dt;
      if (j.x < j.r + 4) { j.x = j.r + 4; j.vx = Math.abs(j.vx); }
      if (j.x > W - j.r - 4) { j.x = W - j.r - 4; j.vx = -Math.abs(j.vx); }
    }

    // A shot that meets a jellyfish soaks it, and is spent either way.
    for (const s of state.shots) {
      if (s.dead) continue;
      for (const j of state.jellies) {
        if (j.dead) continue;
        if (hitJelly(j, s)) {
          j.dead = true; s.dead = true;
          state.score += 1;
          state.splashes.push({ x: j.x, y: j.y, t: 420 });
          break;
        }
      }
    }
    state.shots = state.shots.filter(s => !s.dead);
    state.jellies = state.jellies.filter(j => !j.dead);

    // A jellyfish that reaches the waterline has arrived: it splashes, a heart is lost, and
    // it is gone. Its splash is drawn where it landed, so the child sees which one it was.
    for (const j of state.jellies) {
      if (j.y + j.r >= LINE) {
        j.dead = true;
        state.splashes.push({ x: j.x, y: j.y, t: 420, miss: true });
        if (state.hurt <= 0) { state.lives -= 1; state.hurt = ROUND.hurt; }
      }
    }
    state.jellies = state.jellies.filter(j => !j.dead);

    for (const p of state.splashes) p.t -= dt * 1000;
    state.splashes = state.splashes.filter(p => p.t > 0);

    if (state.lives <= 0 || (state.spawned >= ROUND.jelly && state.jellies.length === 0)) {
      state.over = true;
    }
    return state;
  }

  // What the games room counts: jellyfish soaked, nothing else.
  function valueOf(state) { return state.score; }

  function plural(n, one, many) { return n + ' ' + (n > 1 ? many : one); }

  // ---- the game's own pictures --------------------------------------------------------
  const jellySVG = (x, y, k) =>
    '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' +
    '<path d="M-18 6a18 18 0 0 1 36 0z" fill="#e2412f"/>' +
    '<path d="M-14 8q4 10 0 16M-4 8q4 12 0 18M6 8q4 10 0 16M16 8q-4 10 0 14" stroke="#e2412f" ' +
    'stroke-width="4" fill="none" stroke-linecap="round"/>' +
    '<circle cx="-6" cy="0" r="3" fill="#fff6dc"/><circle cx="7" cy="0" r="3" fill="#fff6dc"/>' +
    '</g>';
  const boatSVG = (x, y, k) =>
    '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' +
    '<path d="M-26 0h52l-8 16h-36z" fill="#a0612a"/>' +
    '<rect x="-4" y="-24" width="16" height="14" rx="6" fill="#3a86ff"/>' +
    '<circle cx="4" cy="-12" r="2.5" fill="#ffd23f"/>' +
    '</g>';

  const art = '<svg viewBox="0 0 200 120" aria-hidden="true" class="gm-art" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="200" height="120" rx="14" fill="#dff0f7"/>' +
    '<path d="M0 112h200v8H0z" fill="#f6e3b4"/>' +
    '<path d="M0 54h200v58H0z" fill="#8fd3e8"/>' +
    '<path d="M0 66q25 -10 50 0t50 0 50 0 50 0v46H0z" fill="#6ec3dd"/>' +
    jellySVG(78, 40, 1.5) +
    '<path d="M78 70v-14" stroke="#fff6dc" stroke-width="6" stroke-linecap="round"/>' +
    boatSVG(78, 100, 1.4) +
    '</svg>';

  const snapshot = '<svg viewBox="0 0 320 200" aria-hidden="true" class="gm-shotsvg" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="320" height="200" rx="16" fill="#dff0f7"/>' +
    '<path d="M0 186h320v14H0z" fill="#f6e3b4"/>' +
    '<path d="M0 92h320v94H0z" fill="#8fd3e8"/>' +
    '<path d="M0 108q30 -12 60 0t60 0 60 0 60 0 60 0v78H0z" fill="#6ec3dd"/>' +
    jellySVG(70, 34, 1.1) + jellySVG(252, 28, 0.9) + jellySVG(176, 74, 1) +
    '<path d="M150 148v-26" stroke="#fff6dc" stroke-width="6" stroke-linecap="round"/>' +
    '<circle cx="150" cy="118" r="6" fill="#fff6dc"/>' +
    boatSVG(150, 168, 1.2) +
    '<g fill="#e2412f"><path d="M14 20c-4-4-11 0-8 5l8 7 8-7c3-5-4-9-8-5z"/><path d="M34 20c-4-4-11 0-8 5l8 7 8-7c3-5-4-9-8-5z"/>' +
    '<path d="M54 20c-4-4-11 0-8 5l8 7 8-7c3-5-4-9-8-5z"/></g>' +
    '<text x="304" y="30" text-anchor="end" font-family="Nunito,sans-serif" font-size="20" font-weight="800" fill="#7a4a1c">7</text>' +
    '</svg>';

  // ---- the screen ---------------------------------------------------------------------
  function mount(host, api) {
    const blob = api.blob;
    const el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls; if (text != null) n.textContent = text; return n;
    };

    const wrap = el('div', 'gm-squid');
    const bar = el('div', 'gm-bar');
    const livesEl = el('span', 'gm-lives');
    const scoreEl = el('span', 'gm-score');
    bar.append(livesEl, scoreEl);
    const stage = el('div', 'gm-stage');
    const canvas = document.createElement('canvas');
    canvas.className = 'gm-canvas';
    canvas.width = W; canvas.height = H;
    stage.append(canvas);
    const hint = el('p', 'gm-trex-hint', 'Bouge le bateau et tire : aucune méduse ne doit arriver en bas.');
    // Three buttons held down: a thumb on the left, a thumb on the right, and the trigger
    // between them. Holding is how a child on a tablet plays.
    const pad = el('div', 'row centre gm-move');
    const leftBtn = el('button', 'gm-jump gm-arrow', '◀'); leftBtn.type = 'button';
    const fireBtn = el('button', 'gm-jump gm-fire', ''); fireBtn.type = 'button';
    const rightBtn = el('button', 'gm-jump gm-arrow', '▶'); rightBtn.type = 'button';
    fireBtn.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">' +
      '<path d="M12 3v12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M6 2h12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="12" cy="18" r="4" fill="#fff"/></svg>';
    leftBtn.setAttribute('aria-label', 'Aller à gauche');
    fireBtn.setAttribute('aria-label', 'Tirer');
    rightBtn.setAttribute('aria-label', 'Aller à droite');
    pad.append(leftBtn, fireBtn, rightBtn);
    wrap.append(bar, stage, hint, pad);
    host.append(wrap);

    let ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }
    if (!ctx) {
      hint.textContent = 'Ce jeu a besoin d’un navigateur plus récent.';
      leftBtn.disabled = rightBtn.disabled = fireBtn.disabled = true;
      return { stop() {} };
    }

    const state = startRound();
    let raf = 0, last = 0, stopped = false, ended = false, saveTick = 0;
    let held = 0;                 // -1 left, 1 right, 0 still
    let firing = false;           // holding the trigger repeats at FIRE_MS

    const heartSVG = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">' +
      '<path d="M10 17C4 13 2 10 2 7.5 2 5 4 3 6.5 3c1.5 0 2.7.7 3.5 1.9C10.8 3.7 12 3 13.5 3 16 3 18 5 18 7.5 18 10 16 13 10 17z" fill="currentColor"/></svg>';
    const paintLives = () => {
      livesEl.textContent = '';
      for (let i = 0; i < LIVES; i++) {
        const h = el('span', 'gm-life' + (i < state.lives ? '' : ' gone'));
        h.innerHTML = heartSVG;
        livesEl.append(h);
      }
      const num = el('b', 'gm-lives-n', String(state.lives));
      num.setAttribute('aria-hidden', 'true');
      livesEl.append(num);
      livesEl.setAttribute('aria-label', plural(state.lives, 'vie', 'vies') + ' sur ' + LIVES);
      livesEl.classList.toggle('danger', state.lives === 1);
    };
    const paintScore = () => {
      scoreEl.textContent = plural(state.score, 'méduse', 'méduses');
      if (state.score > blob.progress.best) blob.progress.best = state.score;
    };

    // ---- drawing -------------------------------------------------------------------
    function rr(x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    // The jellyfish: a bell, a frill, and a face, so it is a character and not a target.
    function drawJelly(j) {
      const bob = Math.sin((state.t + j.wob * 300) / 220) * 2;
      const x = j.x, y = j.y + bob, r = j.r;
      ctx.fillStyle = '#e2412f';
      ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e2412f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        const dx = i * (r / 2.8);
        ctx.beginPath();
        ctx.moveTo(x + dx, y + 1);
        ctx.quadraticCurveTo(x + dx + 3, y + r * 0.8, x + dx - 1, y + r * 1.25);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff6dc';
      ctx.beginPath(); ctx.arc(x - 4.5, y - 4, 3.4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 4.5, y - 4, 3.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#3d2410';
      ctx.beginPath(); ctx.arc(x - 4.5, y - 4, 1.6, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 4.5, y - 4, 1.6, 0, 7); ctx.fill();
      ctx.strokeStyle = '#3d2410'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(x, y + 2, 3.2, 0.3, Math.PI - 0.3); ctx.stroke();
    }

    function drawBoat() {
      const x = state.boat, y = SHORE_Y;
      // the hull, seen from the shore
      ctx.fillStyle = '#a0612a';
      ctx.beginPath();
      ctx.moveTo(x - BOAT.w / 2, y - BOAT.h + 4);
      ctx.lineTo(x + BOAT.w / 2, y - BOAT.h + 4);
      ctx.lineTo(x + BOAT.w / 2 - 9, y + 2);
      ctx.lineTo(x - BOAT.w / 2 + 9, y + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c9a96a';
      rr(x - BOAT.w / 2 + 2, y - BOAT.h, BOAT.w - 4, 7, 3); ctx.fill();
      // the pistol: the same fat toy squirt gun as on the island of targets
      const gy = GUN_Y;
      ctx.fillStyle = '#3a86ff';
      rr(x - 8, gy - 20, 16, 20, 7); ctx.fill();
      ctx.fillStyle = '#7cc0ff';
      rr(x - 4, gy - 30, 8, 12, 4); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(x, gy - 12, 3, 0, 7); ctx.fill();
      // the puff of the last shot, while the rhythm is hot
      if (state.cooldown > FIRE_MS - 120) {
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, gy - 32); ctx.lineTo(x, gy - 44); ctx.stroke();
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      // sky, a sun and two clouds: a board that looks alive
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#dff0f7'); sky.addColorStop(1, '#bfe6f2');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(W - 44, 40, 20, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      rr(((state.t / 70) % (W + 120)) - 60, 62, 54, 15, 8); ctx.fill();
      rr(W - ((state.t / 95) % (W + 100)), 30, 44, 13, 7); ctx.fill();
      // the water, from the top of the board down to the beach
      ctx.fillStyle = '#8fd3e8'; ctx.fillRect(0, 0, W, SHORE_Y + 8);
      ctx.fillStyle = '#6ec3dd';
      for (let i = 0; i < 5; i++) {
        const y = 70 + i * 62;
        ctx.beginPath(); ctx.moveTo(0, y);
        for (let x = 0; x <= W; x += 40) {
          ctx.quadraticCurveTo(x + 20, y + Math.sin(state.t / 500 + i + x / 60) * 3, x + 40, y);
        }
        ctx.lineTo(W, y + 9); ctx.lineTo(0, y + 9); ctx.closePath(); ctx.fill();
      }
      // the beach the boat sits on
      ctx.fillStyle = '#f6e3b4';
      ctx.fillRect(0, SHORE_Y + 6, W, H - SHORE_Y);
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.fillRect(0, SHORE_Y + 6, W, 3);

      state.jellies.forEach(drawJelly);

      // the jets and their splashes
      ctx.fillStyle = '#fff6dc';
      state.shots.forEach(s => {
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,246,220,.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s.x, s.y + 4); ctx.lineTo(s.x, s.y + s.tail); ctx.stroke();
      });
      state.splashes.forEach(p => {
        const k = p.t / 420;
        ctx.strokeStyle = p.miss ? 'rgba(226,65,47,' + (0.9 * k) + ')' : 'rgba(255,255,255,' + (0.9 * k) + ')';
        ctx.lineWidth = p.miss ? 4 : 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, 10 + (1 - k) * 22, 0, 7); ctx.stroke();
      });

      drawBoat();

      // the red edge when a heart is lost
      if (state.hurt > 0) {
        ctx.fillStyle = 'rgba(226,65,47,' + (state.hurt / ROUND.hurt * 0.3) + ')';
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ---- one frame ------------------------------------------------------------------
    function frame(now) {
      raf = 0;
      if (stopped || ended) return;
      const dt = Math.min(50, Math.max(0, now - last)) / 1000;
      last = now;
      if (held) move(state, held, dt);
      if (firing) shoot(state);
      const before = state.score, wasLives = state.lives;
      advance(state, dt);
      if (state.score !== before) paintScore();
      if (state.lives !== wasLives) paintLives();
      draw();
      saveTick += dt * 1000;
      if (saveTick > 4000) { saveTick = 0; api.save(); }
      if (state.over) { finishRound(); return; }
      raf = requestAnimationFrame(frame);
    }

    const startLoop = () => {
      if (stopped || ended || raf) return;
      last = performance.now ? performance.now() : Date.now();
      raf = requestAnimationFrame(frame);
    };

    function finishRound() {
      if (ended) return;
      ended = true;
      state.over = true;
      blob.paused = null;
      if (state.score > blob.progress.best) blob.progress.best = state.score;
      api.save();
      api.finish('Manche terminée : ' + plural(state.score, 'méduse', 'méduses') +
        ' attrapée' + (state.score > 1 ? 's' : '') + '. Ton record : ' + blob.progress.best + '.');
      stop();
    }

    // ---- controls -------------------------------------------------------------------
    const take = e => { if (e && e.preventDefault) e.preventDefault(); hint.classList.add('bye'); };
    const onLeftDown = e => { take(e); held = -1; };
    const onRightDown = e => { take(e); held = 1; };
    const onHeldUp = () => { held = 0; };
    const onFireDown = e => { take(e); firing = true; shoot(state); };
    const onFireUp = () => { firing = false; };
    // A tap on the water puts the boat under the finger AND fires: the other obvious way to
    // play, and the only one that needs a single hand.
    const onBoard = e => {
      take(e);
      const r = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, width: W };
      const left = (e.clientX == null ? 0 : e.clientX) - (r.left || 0);
      aimAt(state, left * W / (r.width || W));
      firing = true;
      shoot(state);
    };
    const onBoardUp = () => { firing = false; };
    const KEYS = { ArrowLeft: -1, q: -1, a: -1, ArrowRight: 1, d: 1 };
    const onKeyDown = e => {
      if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); firing = true; if (shoot(state).fired) hint.classList.add('bye'); return; }
      const dir = KEYS[e.key];
      if (dir) { e.preventDefault(); held = dir; }
    };
    const onKeyUp = e => {
      if (e.key === ' ' || e.key === 'ArrowUp') { firing = false; return; }
      if (KEYS[e.key]) held = 0;
    };
    leftBtn.addEventListener('pointerdown', onLeftDown);
    leftBtn.addEventListener('pointerup', onHeldUp);
    leftBtn.addEventListener('pointerleave', onHeldUp);
    leftBtn.addEventListener('pointercancel', onHeldUp);
    rightBtn.addEventListener('pointerdown', onRightDown);
    rightBtn.addEventListener('pointerup', onHeldUp);
    rightBtn.addEventListener('pointerleave', onHeldUp);
    rightBtn.addEventListener('pointercancel', onHeldUp);
    fireBtn.addEventListener('pointerdown', onFireDown);
    fireBtn.addEventListener('pointerup', onFireUp);
    fireBtn.addEventListener('pointerleave', onFireUp);
    fireBtn.addEventListener('pointercancel', onFireUp);
    canvas.addEventListener('pointerdown', onBoard);
    canvas.addEventListener('pointerup', onBoardUp);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    // Switching app freezes the game; leaving ends the round (section 4).
    function onVis() {
      if (document.hidden) {
        held = 0; firing = false;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      } else startLoop();
    }
    document.addEventListener('visibilitychange', onVis);
    if (typeof host.addEventListener === 'function') host.addEventListener('gm-leave', stop);

    // stop() is the leave hook: no more frames and nothing kept for a resume.
    function stop() {
      if (stopped) return;
      stopped = true;
      held = 0; firing = false;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      leftBtn.removeEventListener('pointerdown', onLeftDown);
      leftBtn.removeEventListener('pointerup', onHeldUp);
      leftBtn.removeEventListener('pointerleave', onHeldUp);
      leftBtn.removeEventListener('pointercancel', onHeldUp);
      rightBtn.removeEventListener('pointerdown', onRightDown);
      rightBtn.removeEventListener('pointerup', onHeldUp);
      rightBtn.removeEventListener('pointerleave', onHeldUp);
      rightBtn.removeEventListener('pointercancel', onHeldUp);
      fireBtn.removeEventListener('pointerdown', onFireDown);
      fireBtn.removeEventListener('pointerup', onFireUp);
      fireBtn.removeEventListener('pointerleave', onFireUp);
      fireBtn.removeEventListener('pointercancel', onFireUp);
      canvas.removeEventListener('pointerdown', onBoard);
      canvas.removeEventListener('pointerup', onBoardUp);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVis);
      if (typeof host.removeEventListener === 'function') host.removeEventListener('gm-leave', stop);
      api.save();
    }

    paintLives(); paintScore(); draw();
    startLoop();
    return { stop };
  }

  Games.register({
    id: 'meduse',
    name: 'La méduse',
    blurb: 'Bouge le bateau et tire sur les méduses.',
    art,
    snapshot,
    roundText: 'une manche = 20 méduses, 3 vies',
    price: PRICE,
    fresh,
    mount
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      PRICE, W, H, SHORE_Y, LINE, GUN_Y, BOAT, JELLY, SHOT, LIVES, FIRE_MS, ROUND,
      fresh, startRound, move, aimAt, clampBoat, shoot, spawnJelly, hitJelly, advance, valueOf
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
