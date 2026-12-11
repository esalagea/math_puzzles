{
  const E = window.Engine;
  const app = document.getElementById('app');
  const lvlBadge = document.getElementById('lvl');
  const meterEl = document.getElementById('meter');
  const starsEl = document.getElementById('stars');
  let store = null;
  try { store = window.localStorage; } catch (e) { /* blocked */ }
  const mem = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; }, removeItem(k) { delete this.d[k]; } };
  if (!store) store = mem;

  let problems = [];
  let state = E.load(store);
  let cur = null;     // { p, tries, hintUsed, start, done }
  let lastId = null;

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const btn = (text, cls, fn) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const NAMES = { 1: 'Mousse', 2: 'Explorateur', 3: 'Capitaine', 4: 'Corsaire', 5: 'Légende', 6: 'Amiral', 7: 'Roi des mers' };
  const GRADES = { 1: 'CP', 2: 'CE1', 3: 'CE2', 4: 'CM1', 5: 'CM2', 6: '6e', 7: '5e et +' };
  const isleName = l => 'Île ' + l + ' · ' + NAMES[l] + ' · ' + GRADES[l];
  // True when no island above the current one has puzzles.
  const isLast = () => !E.step(state.level, 1, problems);
  const persist = () => E.save(state, store);
  const plural = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');

  // Fixed icons (our own markup, never user data).
  const ICON_KBD = '<svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#3d2410" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01M12 8h.01M16 8h.01M8 12h.01M12 12h.01M16 12h.01M9 16h6"/></svg>';
  const ICON_DEL = '<svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#3d2410" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h11v14H9l-6-7z"/><path d="M12 9l5 6M17 9l-5 6"/></svg>';
  const STEPS = [[18, 50], [100, 40], [190, 22]];

  // Map: one step per clean win toward the next island, the chest at the end. Red dots: misses in a row.
  function meter() {
    const top = isLast();
    const done = top ? E.NEED : state.streak;
    const left = E.NEED - state.streak;
    const txt = top ? 'Tu es sur la dernière île : le trésor est à toi !'
      : 'Encore ' + plural(left, 'étape') + ' jusqu\'au trésor de l\'île ' + state.level;
    let svg = '<svg class="map" role="img" aria-label="' + done + ' étapes sur ' + E.NEED + '" viewBox="0 0 326 70">' +
      '<path d="M18 50 C60 14, 80 56, 120 34 S220 6, 286 34" fill="none" stroke="#7a4a1c" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>';
    STEPS.forEach(([x, y], i) => {
      svg += i < done
        ? '<circle cx="' + x + '" cy="' + y + '" r="12" fill="#2fb36a"/><path d="M' + (x - 5) + ' ' + y + 'l4 4 7-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'
        : '<circle cx="' + x + '" cy="' + y + '" r="11" fill="#f6e3b4" stroke="#7a4a1c" stroke-width="3"/>';
    });
    svg += '<g transform="translate(270 16)"><rect x="0" y="10" width="40" height="24" rx="3" fill="' + (top ? '#ffd23f' : '#a0612a') + '"/>' +
      '<rect x="0" y="6" width="40" height="8" rx="3" fill="#7a4a1c"/><rect x="17" y="12" width="6" height="9" rx="1" fill="#ffd23f"/></g></svg>';
    meterEl.innerHTML = '';
    meterEl.append(el('div', 'm-lab', txt));
    meterEl.insertAdjacentHTML('beforeend', svg);
    const reds = el('div', 'reds');
    reds.append(document.createTextNode(state.level > 1 ? 'Coups de canon (3 = retour à l\'île d\'avant)' : 'Coups de canon'));
    for (let i = 0; i < 3; i++) reds.append(el('i', i < state.missStreak ? 'on' : ''));
    meterEl.append(reds);
  }

  // Island map in the fog: visited islands and the next one are visible, the rest hide in clouds.
  // Islands zigzag from the bottom (1) to the top, 96 units apart.
  const XS = [null, 80, 240, 310, 170, 75, 200, 290];
  const MAP_H = 90 + 96 * (E.MAX_LEVEL - 1) + 50;
  const isleXY = i => [XS[i], 90 + 96 * (E.MAX_LEVEL - i)];
  function islandMap(shownLevel, revealAll) {
    const L = shownLevel || state.level, shown = revealAll ? E.MAX_LEVEL : Math.min(L + 1, E.MAX_LEVEL);
    const hidden = E.MAX_LEVEL - shown;
    let s = '<svg class="islands" viewBox="0 0 384 ' + MAP_H + '" role="img" aria-label="Carte : île ' + L + ' sur ' + E.MAX_LEVEL +
      (hidden ? ', ' + plural(hidden, 'île') + ' encore dans la brume' : '') + '">';
    for (let i = 1; i < shown; i++) {
      const [x1, y1] = isleXY(i), [x2, y2] = isleXY(i + 1);
      s += '<path d="M' + x1 + ' ' + y1 + 'C' + x1 + ' ' + (y1 - 48) + ' ' + x2 + ' ' + (y2 + 48) + ' ' + x2 + ' ' + y2 +
        '" fill="none" stroke="' + (i < L ? '#ffd23f' : '#fff6dc') + '" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round"/>';
    }
    for (let i = 1; i <= E.MAX_LEVEL; i++) {
      const [x, y] = isleXY(i);
      if (i > shown) {   // in the clouds
        s += '<g fill="#eef6f7"><ellipse cx="' + (x - 22) + '" cy="' + (y + 4) + '" rx="40" ry="22"/><ellipse cx="' + (x + 18) +
          '" cy="' + (y - 4) + '" rx="42" ry="26"/><ellipse cx="' + (x - 2) + '" cy="' + (y - 14) + '" rx="30" ry="22"/></g>' +
          '<text x="' + x + '" y="' + (y + 10) + '" text-anchor="middle" font-family="Chewy,cursive" font-size="32" fill="#6b7f86">?</text>';
        continue;
      }
      const next = i > L && !revealAll, cur = i === L, op = next ? ' opacity=".6"' : '';
      s += '<g data-isle="' + i + '" transform="translate(' + x + ' ' + y + ')"><ellipse rx="46" ry="25" fill="#f6e3b4"' + op +
        (cur ? ' stroke="#ffd23f" stroke-width="4"' : '') + '/><ellipse cy="-6" rx="29" ry="13" fill="' + (next ? '#8fd19e' : '#2fb36a') + '"' + op + '/>';
      if (i < L) s += '<path d="M10 -14V-46" stroke="#7a4a1c" stroke-width="3"/><path d="M10 -46L32 -39 10 -32Z" fill="#2fb36a"/>';
      if (i === E.MAX_LEVEL) s += '<rect x="-15" y="-32" width="30" height="20" rx="3" fill="' + (cur ? '#ffd23f' : '#d9b54a') +
        '" stroke="#7a4a1c" stroke-width="2.5"/><path d="M-15 -25H15" stroke="#7a4a1c" stroke-width="2.5"/>';
      if (next) s += '<ellipse cx="-24" cy="-16" rx="30" ry="14" fill="#eef6f7" opacity=".85"/><ellipse cx="20" cy="8" rx="26" ry="11" fill="#eef6f7" opacity=".75"/>';
      const lab = i + ' · ' + GRADES[i], w = 16 + 8 * lab.length, cx = x - 30;   // label pill: number and school year
      s += '</g><rect x="' + (cx - w / 2) + '" y="' + (y + 10) + '" width="' + w + '" height="24" rx="12" fill="' + (cur ? '#ffd23f' : '#fff6dc') + '"/>' +
        '<text x="' + cx + '" y="' + (y + 28) + '" text-anchor="middle" font-family="Chewy,cursive" font-size="16" fill="#3d2410">' + lab + '</text>';
    }
    // The ship sits beside the current island, on the side with more room; the bubble floats above it.
    const [x, y] = isleXY(L), sx = x <= 192 ? x + 70 : x - 72, bx = Math.min(Math.max(sx, 48), 336), by = y - 46;
    s += '<g transform="translate(' + sx + ' ' + y + ')"><path d="M-22 0H22L14 12H-14Z" fill="#7a4a1c"/><path d="M0 0V-30" stroke="#3d2410" stroke-width="3"/>' +
      '<path d="M2 -30L20 -8H2Z" fill="#fff6dc"/><path d="M-2 -26L-16 -8H-2Z" fill="#e2412f"/></g>' +
      '<rect x="' + (bx - 44) + '" y="' + (by - 14) + '" width="88" height="28" rx="14" fill="#e2412f"/>' +
      '<text x="' + bx + '" y="' + (by + 6) + '" text-anchor="middle" font-family="Chewy,cursive" font-size="16" fill="#fff">Tu es ici</text></svg>';
    return s;
  }

  // Full-screen map, opened from the map icon in the header.
  // "Ma carte": one screen, the island you are on.
  //   ‹ previous island        archipelago strip (tap an island to go there)        next island ›
  //   the board: one dot per puzzle, grouped by theme, hover/focus names it, a click plays it.
  const mapBtn = document.getElementById('mapbtn');
  const THEMES = ['nombres', 'dénombrement', 'géométrie', 'logique'];

  // Islands that actually have puzzles, in order, so the arrows skip empty ones.
  const islesWithPuzzles = () => {
    const out = [];
    for (let l = 1; l <= E.MAX_LEVEL; l++) if (problems.some(p => p.level === l)) out.push(l);
    return out;
  };
  // Move the player to `lvl` and open that island's map. Returns false when there is no such island.
  const goIsland = lvl => {
    if (lvl < 1 || lvl > E.MAX_LEVEL || !problems.some(p => p.level === lvl)) return false;
    state.level = lvl; state.streak = 0; state.missStreak = 0;
    persist(); badge();
    return true;
  };

  function islandBoard(lvl, ov, shut, shutBack) {
    const mine = problems.filter(p => p.level === lvl);
    const dots = [];                 // { b, p } for the keyboard walk
    const board = el('section', 'mf-board');

    // One dot per puzzle, grouped by theme so 67 puzzles still read as a map, not a wall.
    const count = { solved: 0, missed: 0, new: 0 };
    mine.forEach(p => { count[E.mark(state, p.id)] += 1; });
    const title = el('div', 'mf-title');
    title.append(el('b', null, 'Les énigmes de l\'île'),
      el('span', null, plural(mine.length, 'énigme') + ' · ' +
        (count.solved ? count.solved + (count.solved > 1 ? ' trouvées' : ' trouvée') : 'aucune trouvée')));
    board.append(title);

    // Hover / focus note, above the grid so it never covers the dot being read.
    const tip = el('p', 'mf-tip');
    tip.setAttribute('aria-live', 'polite');
    const setTip = p => {
      tip.replaceChildren();
      if (!p) { tip.append(el('span', 'wait', mine.length + ' points, une énigme par point : touche un point pour la jouer.')); return; }
      tip.append(el('i', 'dot ' + E.mark(state, p.id)), el('b', null, p.titre),
        el('span', 'th', '· ' + p.theme));
    };
    board.append(tip);

    // Touch screens cannot hover: the first tap shows the name, the second opens the puzzle.
    const touchFirst = matchMedia('(hover: none)').matches;
    const named = new Set();
    const openDot = p => {
      if (touchFirst && !named.has(p.id)) {
        named.add(p.id); setTip(p);
        tip.append(el('span', 'wait', 'Touche encore le point pour jouer.'));
        return;
      }
      shut(); openPuzzle(p);
    };

    const order = THEMES.concat([...new Set(mine.map(p => p.theme))].filter(t => !THEMES.includes(t)));
    let n = 0;                                  // running number across the whole island
    order.forEach(themeName => {
      const group = mine.filter(p => p.theme === themeName);
      if (!group.length) return;
      const sec = el('div', 'mf-sec');
      const solved = group.filter(p => E.mark(state, p.id) === 'solved').length;
      sec.append(el('h3', null, themeName), el('em', null, solved + '/' + group.length));
      const grid = el('div', 'mf-grid');
      group.forEach(p => {
        n += 1;
        const st = E.mark(state, p.id);
        const wrap = el('div', 'cell');
        const b = btn('', 'dot ' + st, () => openDot(p));
        const word = st === 'solved' ? 'trouvée' : st === 'missed' ? 'déjà vue' : 'pas encore vue';
        b.setAttribute('aria-label', 'Énigme ' + n + ' : ' + p.titre + ' (' + p.theme + ', ' + word + ')');
        b.append(el('span', null, String(n)));
        wrap.append(b);
        if (!touchFirst) wrap.addEventListener('pointerenter', () => setTip(p));
        wrap.addEventListener('focusin', () => setTip(p));
        grid.append(wrap);
        dots.push({ b, p });
      });
      sec.append(grid);
      board.append(sec);
    });

    const legend = el('div', 'mf-legend');
    [['solved', 'trouvée'], ['missed', 'déjà vue'], ['new', 'pas encore vue']].forEach(([k, lab]) => {
      const it = el('span');
      it.append(el('i', 'dot ' + k), document.createTextNode(' ' + lab));
      legend.append(it);
    });
    board.append(legend);

    // Escape closes; ← and → walk the dots so a keyboard hears every title.
    ov.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); shutBack(); return; }
      const at = dots.findIndex(d => d.b === document.activeElement);
      if (at < 0 || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      e.preventDefault();
      const nx = dots[(at + (e.key === 'ArrowRight' ? 1 : dots.length - 1)) % dots.length];
      nx.b.focus({ preventScroll: true });
      if (nx.b.scrollIntoView) nx.b.scrollIntoView({ block: 'nearest' });
    });
    return { board, setTip };
  }

  function openMap() {
    if (document.querySelector('.mapfull')) return;
    let lvl = state.level;
    const ov = el('div', 'mapfull pop');
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Ma carte');
    const shut = () => { ov.remove(); document.body.style.overflow = ''; };
    const shutBack = () => { shut(); mapBtn.focus(); };

    const paint = () => {
      const isles = islesWithPuzzles();
      const at = isles.indexOf(lvl);
      const prev = at > 0 ? isles[at - 1] : null;
      const next = at < isles.length - 1 ? isles[at + 1] : null;

      // Head: island arrows, the island name, close.
      const head = el('div', 'mf-head');
      const arrow = (dir, target, name, cls) => {
        const b = btn(dir < 0 ? '‹' : '›', 'mf-arrow ' + cls, () => {
          if (!target || !goIsland(target)) return;
          lvl = target;
          ov.replaceChildren();
          paint();
          ov.scrollTop = 0;
        });
        b.disabled = !target;
        b.setAttribute('aria-label', (dir < 0 ? 'Île précédente' : 'Île suivante') +
          (target ? ' : île ' + target + ', ' + NAMES[target] + ', ' + GRADES[target] : ' (aucune)'));
        if (name) b.title = name;
        return b;
      };
      const prevB = arrow(-1, prev, prev ? 'Île ' + prev + ' · ' + NAMES[prev] : null, 'prev');
      const nextB = arrow(1, next, next ? 'Île ' + next + ' · ' + NAMES[next] : null, 'next');
      const centre = el('div', 'mf-centre');
      centre.append(el('p', 'mf-step', 'île ' + (at + 1) + ' / ' + isles.length),
        el('h2', null, isleName(lvl)));
      head.append(prevB, centre, btn('✕', 'mf-close', shutBack), nextB);
      head.querySelector('.mf-close').setAttribute('aria-label', 'Fermer la carte');
      ov.append(head);

      // The archipelago: tapping an island goes there, the current one is marked.
      const strip = el('div', 'mf-scroll');
      strip.innerHTML = islandMap(lvl, true);        // all islands visible: any of them can be tapped
      strip.querySelectorAll('[data-isle]').forEach(g => {
        const target = Number(g.getAttribute('data-isle'));
        g.classList.add('isle-hit');
        g.style.cursor = 'pointer';
        g.setAttribute('role', 'button');
        g.setAttribute('tabindex', '0');
        g.setAttribute('aria-label', 'Aller à l’île ' + target + ' · ' + GRADES[target]);
        const go = () => { if (target !== lvl && goIsland(target)) { lvl = target; ov.replaceChildren(); paint(); ov.scrollTop = 0; } };
        g.addEventListener('click', go);
        g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      });
      ov.append(strip);
      const svg = strip.querySelector('.islands');
      if (svg) strip.scrollTop = svg.clientHeight * isleXY(lvl)[1] / MAP_H - strip.clientHeight / 2;

      // The board of this island.
      const { board, setTip } = islandBoard(lvl, ov, shut, shutBack);
      setTip(null);
      ov.append(board);

      ov.append(el('p', 'mf-note', lvl === E.MAX_LEVEL
        ? 'Dernière île : le trésor est au bout du chemin !'
        : '3 énigmes du premier coup : la brume se lève sur l\'île suivante !'));

      // Swipe sideways on a touch screen to change island.
      let x0 = null, y0 = null;
      ov.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
      ov.addEventListener('pointerup', e => {
        if (x0 == null) return;
        const dx = e.clientX - x0, dy = e.clientY - y0;
        x0 = null;
        if (Math.abs(dx) < 70 || Math.abs(dy) > 60) return;
        (dx < 0 ? nextB : prevB).click();
      });
    };

    paint();
    document.body.append(ov); document.body.style.overflow = 'hidden';
    ov.querySelector('.mf-close').focus();
  }
  if (mapBtn) mapBtn.addEventListener('click', openMap);

  const badge = () => {
    lvlBadge.textContent = isleName(state.level);
    starsEl.textContent = '★ ' + state.stars;
    meter();
  };

  // Row of 3 stars (`base` of them lit), times the puzzle level.
  function starRow(base, level) {
    const r = el('div', 'earn pop');
    const s = el('span', 'st');
    for (let i = 0; i < 3; i++) s.append(el('b', i < base ? 'on' : '', '★'));
    const total = base * level;
    const txt = !base ? 'Pas d\'étoile cette fois'
      : level > 1 ? '× ' + level + ' (île ' + level + ') = +' + plural(total, 'étoile')
      : '+' + plural(total, 'étoile');
    r.append(s, el('span', null, txt));
    return r;
  }

  function home() {
    cur = null; badge(); app.replaceChildren();
    const page = el('section', 'page hero pop');
    page.append(el('p', 'tag', 'Ton île'), el('div', 'big', String(state.level)), el('h2', null, NAMES[state.level]), el('p', 'grade', GRADES[state.level]));
    const msg = !isLast()
      ? 'Résous ' + E.NEED + ' énigmes d\'affilée, du premier coup et sans boussole, pour trouver le trésor et partir vers l\'île suivante.'
      : 'Tu es sur la dernière île. Bravo, capitaine !';
    const row = el('div', 'row'); row.style.justifyContent = 'center';
    row.append(btn('À l\'aventure !', '', play), btn('Ma carte', 'alt', openMap), btn('Mon carnet de bord', 'alt', progress));
    page.append(el('p', 'starline', 'Tu as ' + plural(state.stars, 'étoile') + ' ★'), el('p', null, msg), row);
    app.append(page);
  }

  function progress() {
    badge(); app.replaceChildren();
    const page = el('section', 'page pop');
    page.append(el('h2', null, 'Mon carnet de bord'), el('p', 'starline', plural(state.stars, 'étoile') + ' gagnées ★'));
    const bars = el('div', 'bars'); const st = E.stats(state, problems);
    for (let l = 1; l <= E.MAX_LEVEL; l++) {
      const r = el('div', 'bar'), t = el('div', 'track'), f = el('div');
      f.style.width = (st[l].total ? 100 * st[l].solved / st[l].total : 0) + '%'; t.append(f);
      r.append(el('b', null, 'Île ' + l + ' · ' + GRADES[l]), t, el('span', null, st[l].solved + '/' + st[l].total));
      bars.append(r);
    }
    const row = el('div', 'row');
    const resetBtn = btn('Recommencer à zéro', 'link', () => {
      row.replaceChildren(el('span', null, 'Effacer toute la progression ?'),
        btn('Oui, effacer', '', () => { state = E.reset(store); home(); }),
        btn('Non', 'alt', progress));
    });
    row.append(btn('Retour', 'alt', home), resetBtn);
    page.append(bars, row);
    app.append(page);
  }

  function play() {
    const p = E.pick(state, problems, lastId);
    lastId = p.id;
    openPuzzle(p);
  }

  // Play one given puzzle (chosen on the map instead of drawn by the engine).
  function openPuzzle(p) {
    lastId = p.id;
    cur = { p, tries: 0, hintUsed: false, start: Date.now(), done: false };
    badge(); app.replaceChildren();
    const page = el('section', 'page pop');
    page.append(el('p', 'tag', 'Énigme · ' + p.theme + (p.source ? ' · ' + p.source : '')), el('h2', null, p.titre), el('p', 'q', p.enonce));
    if (p.figure) { const f = el('div', 'fig'); f.innerHTML = p.figure; page.append(f); } // figures are our own SVG
    const hintBox = el('div'); page.append(hintBox);
    const zone = el('div'); page.append(zone);
    const fb = el('div'); page.append(fb);
    const tools = el('div', 'row'); page.append(tools);
    app.append(page);

    const showHint = () => {
      if (cur.hintUsed) return;
      cur.hintUsed = true; hintBox.replaceChildren(el('p', 'hint', 'Boussole : ' + p.indice));
      hintBtn.disabled = true;
    };
    const hintBtn = btn('Regarder la boussole (indice)', 'link', showHint);
    tools.append(hintBtn, btn('Accueil', 'link', home));
    if (E.autoHint(state)) showHint();

    let inp = null;
    const submit = (ans, choiceBtn) => {
      if (cur.done || String(ans).trim() === '') return;
      cur.tries += 1;
      if (E.check(p, ans)) return finish(true);
      if (choiceBtn) choiceBtn.disabled = true;
      if (cur.tries < 2) {
        fb.replaceChildren(box('no', 'Presque ! Réessaie.', cur.hintUsed ? 'Relis bien la boussole.' : 'Tu peux regarder la boussole si tu veux.'));
        if (inp) { inp.value = ''; if (!state.keypad) inp.focus(); }
      } else finish(false);
    };

    if (p.type === 'choix') {
      const g = el('div', 'choices');
      for (const c of p.choix) { const b = btn(c, '', () => submit(c, b)); g.append(b); }
      zone.append(g);
    } else {
      const f = el('form', 'ans');
      inp = el('input');
      inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Ta réponse'); inp.placeholder = '?';
      // Keypad button: shows or hides the on-screen keypad; the choice is remembered.
      const kbd = btn('', 'kbd', () => { state.keypad = !state.keypad; persist(); layout(); });
      kbd.innerHTML = ICON_KBD; kbd.setAttribute('aria-label', 'Clavier de chiffres');
      const dig = el('button', 'dig', 'Creuser ici !'); dig.type = 'submit';
      const pad = el('div', 'pad');
      const press = d => { if (inp.value.length < 6) inp.value += d; };
      for (const d of '123456789') pad.append(btn(d, '', () => press(d)));
      const del = btn('', 'del', () => { inp.value = inp.value.slice(0, -1); });
      del.innerHTML = ICON_DEL; del.setAttribute('aria-label', 'Effacer');
      pad.append(del, btn('0', '', () => press('0')), btn('OK', 'ok', () => submit(inp.value)));
      f.append(inp, kbd, pad, dig);
      f.addEventListener('submit', e => { e.preventDefault(); submit(inp.value); });
      function layout() {
        const on = !!state.keypad;
        pad.hidden = on ? false : true;
        dig.hidden = on;
        kbd.setAttribute('aria-pressed', String(on));
        inp.inputMode = on ? 'none' : 'numeric'; // no phone keyboard when the on-screen one is open
        inp.readOnly = on;
        if (!on) inp.focus({ preventScroll: true });
      }
      zone.append(f); layout();
    }

    function finish(correct) {
      cur.done = true;
      zone.querySelectorAll('button,input').forEach(n => { n.disabled = true; });
      hintBtn.disabled = true;
      const before = state.streak;
      const ev = E.record(state, p, { correct, tries: cur.tries, hintUsed: cur.hintUsed, ms: Date.now() - cur.start }, problems);
      persist(); badge();
      if (correct) celebrate();
      const head = correct ? (cur.tries === 1 && !cur.hintUsed ? 'Trésor trouvé !' : 'Bien joué, tu as trouvé !') : 'Pas cette fois.';
      const sol = correct ? p.explication : 'La réponse était ' + p.reponse + '. ' + p.explication;
      fb.replaceChildren(starRow(E.starsFor({ correct, tries: cur.tries, hintUsed: cur.hintUsed }, 1), p.level), box(correct ? 'ok' : 'no', head, sol));
      if (correct && !ev && state.streak === before && !isLast())
        fb.append(el('p', 'tag', 'Le chemin avance quand tu trouves du premier coup, sans la boussole.'));
      if (ev === 'up') fb.prepend(el('div', 'banner pop', 'Cap sur l\'île ' + state.level + ' !'));
      if (ev === 'down') fb.prepend(el('div', 'banner pop', 'Retour à l\'île ' + state.level + ' pour s\'entraîner.'));
      const next = btn('Énigme suivante', '', play);
      tools.replaceChildren(next, btn('Accueil', 'alt', home));
      next.focus({ preventScroll: true });
    }
  }

  // Confetti rain over the whole screen (~5 s). Doesn't block clicks; skipped if the viewer asks for less motion.
  const CONF_COLORS = ['#ff4f8b', '#3a86ff', '#ffd23f', '#2fb36a', '#a35cff', '#ff8a3d', '#18c3d6'];
  let confLayer = null, confTimer = 0;
  const PIRATE = '<svg width="150" height="170" viewBox="0 0 150 170" aria-hidden="true">' +
    '<rect x="44" y="96" width="62" height="74" rx="20" fill="#fff"/>' +
    '<path d="M46 112h58M46 128h58M46 144h58M46 160h58" stroke="#3a86ff" stroke-width="7"/>' +
    '<rect x="20" y="104" width="30" height="16" rx="8" fill="#f2c09a" transform="rotate(25 35 112)"/>' +
    '<g class="arm"><rect x="98" y="58" width="16" height="50" rx="8" fill="#f2c09a"/><circle cx="106" cy="54" r="11" fill="#f2c09a"/></g>' +
    '<circle cx="75" cy="62" r="36" fill="#f2c09a"/>' +
    '<path d="M38 56 q2 -34 37 -34 q35 0 37 34 z" fill="#e2412f"/><circle cx="114" cy="44" r="7" fill="#e2412f"/>' +
    '<g fill="#fff"><circle cx="58" cy="40" r="4"/><circle cx="80" cy="34" r="4"/><circle cx="96" cy="44" r="4"/></g>' +
    '<circle cx="62" cy="64" r="5" fill="#3d2410"/><circle cx="63.5" cy="62.5" r="1.6" fill="#fff"/>' +
    '<path d="M80 58 l18 -4 v14 l-18 0z" fill="#3d2410"/><path d="M44 52 l36 6 l34 -10" stroke="#3d2410" stroke-width="2.5" fill="none"/>' +
    '<circle cx="52" cy="76" r="6" fill="#ff9b9b" opacity=".7"/><circle cx="98" cy="76" r="6" fill="#ff9b9b" opacity=".7"/>' +
    '<path d="M62 80 q13 14 26 0 z" fill="#9e2418"/></svg>';
  function celebrate() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) return;
    if (confLayer) confLayer.remove();
    clearTimeout(confTimer);
    const layer = confLayer = el('div', 'confetti-layer');
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
    const W = window.innerWidth, H = window.innerHeight;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const count = Math.min(160, Math.round(W / 4));
    for (let i = 0; i < count; i++) {
      const c = el('i', 'conf');
      c.style.background = CONF_COLORS[i % CONF_COLORS.length];
      if (Math.random() < .3) { c.style.width = c.style.height = '11px'; c.style.borderRadius = '50%'; }
      layer.append(c);
      const x = rnd(0, W), drift = rnd(-60, 60), spin = rnd(540, 1440);
      c.animate([
        { transform: 'translate(' + x + 'px,-30px) rotate(0deg) rotateX(0deg)' },
        { transform: 'translate(' + (x + drift) + 'px,' + (H * .5) + 'px) rotate(' + spin / 2 + 'deg) rotateX(540deg)' },
        { transform: 'translate(' + (x - drift) + 'px,' + (H + 30) + 'px) rotate(' + spin + 'deg) rotateX(1080deg)' }
      ], { duration: rnd(2800, 4000), delay: rnd(0, 1600), easing: 'linear', fill: 'both' });
    }
    // Little pirate pops up from the bottom, waves and says "Bravo !", then goes back down.
    const kid = el('div', 'pirate');
    kid.innerHTML = PIRATE;
    const bubble = el('div', 'bubble', 'Bravo !');
    kid.append(bubble);
    layer.append(kid);
    kid.animate([
      { transform: 'translate(-50%,110%)' },
      { transform: 'translate(-50%,-4%)', offset: .1 },
      { transform: 'translate(-50%,0)', offset: .14 },
      { transform: 'translate(-50%,0)', offset: .86 },
      { transform: 'translate(-50%,110%)' }
    ], { duration: 4200, easing: 'ease-in-out', fill: 'both' });
    bubble.animate([
      { opacity: 0, transform: 'scale(.3)' },
      { opacity: 1, transform: 'scale(1.15)', offset: .5 },
      { opacity: 1, transform: 'scale(1)' }
    ], { duration: 400, delay: 500, easing: 'ease-out', fill: 'both' });
    const arm = kid.querySelector('.arm');
    arm.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-35deg)' }, { transform: 'rotate(0deg)' }],
      { duration: 450, delay: 450, iterations: 6, easing: 'ease-in-out' });
    confTimer = setTimeout(() => { layer.remove(); if (confLayer === layer) confLayer = null; }, 6000);
  }

  function box(kind, head, text) {
    const d = el('div', 'fb pop ' + kind);
    d.append(el('strong', null, head), el('span', null, text));
    return d;
  }

  fetch('problems.json')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(list => { problems = list; E.settle(state, problems); persist(); home(); })
    .catch(() => { app.replaceChildren(el('p', null, 'Impossible de charger les énigmes. Recharge la page.')); });
}
