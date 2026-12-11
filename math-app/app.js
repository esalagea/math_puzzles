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
  // A quiet note left by an earlier session is shown on the very first home
  // of this session only, never in the middle of a game.
  let firstHome = true;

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
  // Icons for the tools row: a child who cannot read yet finds a button by its picture.
  // Every icon-only button keeps a word in aria-label and title, so a screen reader and a
  // grown-up still know what it does.
  const ICON_COMPASS = '<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#7a4a1c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.4" fill="#7a4a1c" stroke="none"/><path d="M15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4z" fill="#ffd23f"/></svg>';
  const ICON_HOME = '<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#7a4a1c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5L12 3.5l8.5 7"/><path d="M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5" fill="#fff6dc"/></svg>';
  const ICON_BACK = '<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#7a4a1c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 5l-7 7 7 7"/><path d="M3.5 12H21"/></svg>';
  const STEPS = [[18, 50], [100, 40], [190, 22]];
  const ICON_SPEAKER = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3d2410" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l5 4V6L7 10z" fill="#ffd23f"/><path d="M16 9.5a4 4 0 0 1 0 5"/><path d="M18.5 7a7.5 7.5 0 0 1 0 10"/></svg>';
  // ---- reading out loud: the device's own French voice ---------------------
  // No audio files, nothing to download. If the device has no French voice, or the
  // browser has no speech support, the buttons simply do not appear.
  const speech = window.speechSynthesis;
  // Words rather than symbols: a device reading "7 fois 8 égale ?" is right far more often
  // than one left to guess at "×" and "=".
  const spoken = t => String(t)
    .replace(/\s*×\s*/g, ' fois ')
    .replace(/\s*÷\s*/g, ' divisé par ')
    .replace(/\s*−\s*/g, ' moins ')
    .replace(/\s*\/\s?/g, ' sur ')          // fractions and kilometres par heure
    .replace(/\s*=\s*/g, ' égale ')
    .replace(/° ?C\b/g, ' degrés Celsius').replace(/°/g, ' degrés')
    .replace(/(\d)[.,](\d)/g, '$1 virgule $2')
    .replace(/\s%\s?/g, ' pour cent ')
    .replace(/…/g, ' et ainsi de suite ')
    .replace(/→/g, ' donne ')
    .replace(/≈/g, ' environ ')
    .replace(/√/g, ' racine de ')
    .replace(/²/g, ' au carré ').replace(/³/g, ' au cube ')
    .replace(/⁵/g, ' puissance 5 ').replace(/π/g, ' pi ')
    .replace(/[«»]/g, ' ')
    .replace(/€/g, (m, i, s) => (/(^|\s)1\s?$/.test(s.slice(0, i)) ? ' euro ' : ' euros '))
    .replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
    .replace(/\s*≥\s*/g, ' au moins ').replace(/\s*≤\s*/g, ' au plus ')
    .replace(/\s+/g, ' ').replace(/\s+([.,;:!?…])/g, '$1').trim();
  let voice = null;
  const pickVoice = () => {
    const all = (speech && speech.getVoices) ? speech.getVoices() : [];
    const fr = all.filter(v => /^fr/i.test(v.lang));
    // a real French voice, preferring the ones that are not "novelty" remote voices
    voice = fr.find(v => /Amélie|Audrey|Thomas|Google français|French/i.test(v.name)) || fr[0] || null;
    return !!fr.length;
  };
  const canSpeak = () => !!speech && !!window.SpeechSynthesisUtterance;
  if (canSpeak()) { pickVoice(); if (speech.addEventListener) speech.addEventListener('voiceschanged', pickVoice); }
  let reading = false;                     // we are the ones speaking (not the phone's screen reader)
  const stopReading = () => { if (speech && speech.cancel) { speech.cancel(); reading = false; } };
  function read(text) {
    if (!canSpeak() || !text) return false;
    speech.cancel();                       // one voice at a time: pressing again starts over
    const u = new SpeechSynthesisUtterance(spoken(text));
    u.lang = 'fr-FR';
    u.rate = 0.92;                         // a touch slower for young readers
    u.pitch = 1.05;
    if (!voice) pickVoice();
    if (voice) u.voice = voice;
    u.onend = u.onerror = () => { reading = false; };
    reading = true;
    speech.speak(u);
    return true;
  }
  // An icon-only button: the picture is shown, the word stays in aria-label and title.
  const iconBtn = (icon, label, cls, fn) => {
    const b = btn('', cls || 'alt', fn);
    b.innerHTML = icon;
    b.setAttribute('aria-label', label);
    b.title = label;
    return b;
  };
  const speaker = (label, cls) => {
    const b = btn('', cls || 'link speaker', () => {});
    b.innerHTML = ICON_SPEAKER;
    b.setAttribute('aria-label', label);
    b.title = label;
    return b;
  };



  // Map: one step per clean win toward the next island, the chest at the end. Red dots: misses in a row.
  function meter() {
    const top = isLast();
    if (E.tiered(state.level)) return tierMeter(top);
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

  // On islands 1-2 there is no streak: the path shows the three tiers and the belt.
  function tierMeter(top) {
    const shown = top ? 3 : Math.min(3, state.tier);
    const txt = top ? 'Sommet de l\'île atteint'
      : state.tier === 3 ? 'Sommet de l\'île : la ceinture t\'attend'
      : 'Niveau ' + state.tier + ' sur 3 sur cette île';
    let svg = '<svg class="map" role="img" aria-label="' + shown + ' niveaux sur 3" viewBox="0 0 326 70">' +
      '<path d="M28 56 C70 20, 96 54, 140 40 S236 10, 300 40" fill="none" stroke="#7a4a1c" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>';
    [[28, 56], [112, 46], [196, 26]].forEach(([x, y], i) => {
      svg += i < shown
        ? '<circle cx="' + x + '" cy="' + y + '" r="13" fill="' + (i === 2 ? '#ffd23f' : '#2fb36a') + '"/>' +
          '<text x="' + x + '" y="' + (y + 6) + '" text-anchor="middle" font-family="Chewy,cursive" font-size="15" fill="#3d2410">' + (i + 1) + '</text>'
        : '<circle cx="' + x + '" cy="' + y + '" r="12" fill="#f6e3b4" stroke="#7a4a1c" stroke-width="3"/>';
    });
    // the summit: a gold star on a pole, the belt at the top of the island
    svg += '<g transform="translate(286 44)"><path d="M0 0V-28" stroke="#7a4a1c" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M2 -28L22 -22 2 -16Z" fill="#e2412f"/>' +
      '<path d="M14 6l3.2 6.6 7.2 1-5.2 5.1 1.2 7.2-6.4-3.4-6.4 3.4 1.2-7.2-5.2-5.1 7.2-1z" fill="' +
      (shown >= 3 ? '#ffd23f' : '#f6e3b4') + '" stroke="#7a4a1c" stroke-width="2" transform="translate(6 -26) scale(0.7)"/></g></svg>';
    meterEl.innerHTML = '';
    meterEl.append(el('div', 'm-lab', txt));
    meterEl.insertAdjacentHTML('beforeend', svg);
  }

  // Island map in the fog: visited islands and the next one are visible, the rest hide in clouds.
  // Islands zigzag from the bottom (1) to the top, 96 units apart.
  // The archipelago: one horizontal chain of 7 islands, so the whole map fits on a phone
  // with no scrolling. Island 1 is on the left (CP) and the chest is on the right (5e et +).
  const STEP = 56, PADX = 40, MAP_H = 116;
  const isleX = i => PADX + (i - 1) * STEP;
  const isleXY = i => [isleX(i), 58];
  function islandMap(shownLevel, revealAll) {
    const L = shownLevel || state.level, shown = revealAll ? E.MAX_LEVEL : Math.min(L + 1, E.MAX_LEVEL);
    const hidden = E.MAX_LEVEL - shown;
    let s = '<svg class="islands" viewBox="0 0 ' + (PADX * 2 + STEP * (E.MAX_LEVEL - 1)) + ' ' + MAP_H +
      '" role="img" aria-label="Carte des 7 îles : île ' + L + ' sur ' + E.MAX_LEVEL +
      (hidden ? ', ' + plural(hidden, 'île') + ' encore dans la brume' : '') + '">';

    // the dotted path from island 1 to the chest
    const lastX = isleX(E.MAX_LEVEL) + 16;
    s += '<path d="M' + isleX(1) + ' 58H' + lastX + '" fill="none" stroke="#0e7f8f" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>';

    for (let i = 1; i <= E.MAX_LEVEL; i++) {
      const x = isleX(i), y = 58;
      if (i > shown) {   // still in the clouds
        s += '<g><ellipse cx="' + x + '" cy="' + (y + 2) + '" rx="21" ry="13" fill="#eef6f7"/>' +
          '<ellipse cx="' + (x + 8) + '" cy="' + (y - 6) + '" rx="16" ry="11" fill="#eef6f7"/></g>' +
          '<text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" font-family="Chewy,cursive" font-size="15" fill="#6b7f86">?</text>';
        continue;
      }
      const next = i > L && !revealAll, cur = i === L, op = next ? ' opacity=".55"' : '';
      const isle = '<ellipse rx="23" ry="13" fill="#f6e3b4"' + op + (cur ? ' stroke="#ffd23f" stroke-width="3"' : '') + '/>' +
        '<ellipse cy="-4" rx="14" ry="7" fill="' + (next ? '#8fd19e' : '#2fb36a') + '"' + op + '/>';
      // the treasure chest marks the last island; the ship sits on the current one.
      const chest = i === E.MAX_LEVEL
        ? '<rect x="-8" y="-28" width="16" height="11" rx="2" fill="' + (cur ? '#ffd23f' : '#d9b54a') + '" stroke="#7a4a1c" stroke-width="1.6"/>' +
          '<path d="M-8 -23H8" stroke="#7a4a1c" stroke-width="1.6"/>'
        : '';
      const ship = cur
        ? '<g transform="translate(0 -30)"><path d="M-9 0H9L6 5H-6Z" fill="#7a4a1c"/><path d="M0 0V-12" stroke="#3d2410" stroke-width="2"/>' +
          '<path d="M1 -12L8 -3H1Z" fill="#fff6dc"/></g>'
        : '';
      // tap target: a transparent circle larger than the drawing itself
      s += '<g data-isle="' + i + '" class="isle-hit" role="button" tabindex="0" aria-label="Île ' + i + ' · ' + GRADES[i] + '">' +
        '<circle cx="' + x + '" cy="' + y + '" r="24" fill="transparent"/>' +
        '<g transform="translate(' + x + ' ' + y + ')">' + isle + chest + ship + '</g>' +
        '</g>';
      // the school year under each island ("5e+" keeps the row on one line)
      const lab = i + ' · ' + (i === E.MAX_LEVEL ? '5e+' : GRADES[i]);
      s += '<text x="' + x + '" y="' + (y + 30) + '" text-anchor="middle" font-family="Chewy,cursive" font-size="12" fill="' +
        (cur ? '#ffd23f' : '#d9f4f7') + '">' + lab + '</text>';
    }
    return s;
  }

  // Full-screen map, opened from the map icon in the header.
  // "Ma carte": one screen, the island you are on.
  //   ‹ previous island        archipelago strip (tap an island to go there)        next island ›
  //   the board: one dot per puzzle, grouped by theme, hover/focus names it, a click plays it.
  const mapBtn = document.getElementById('mapbtn');
  const gamesBtn = document.getElementById('gamesbtn');
  const THEMES = ['nombres', 'mental_math', 'dénombrement', 'géométrie', 'logique'];
  // Keys stay machine-friendly; the board shows the French name.
  const THEME_NAMES = { mental_math: 'calcul mental' };
  const themeLabel = t => THEME_NAMES[t] || t;

  // Islands that actually have puzzles, in order, so the arrows skip empty ones.
  const islesWithPuzzles = () => {
    const out = [];
    for (let l = 1; l <= E.MAX_LEVEL; l++) if (problems.some(p => p.level === l)) out.push(l);
    return out;
  };
  // Move the player to `lvl` and open that island's map. Returns false when there is no such island.
  // Choosing an island by hand: the child stays there until they fail their way down
  // (or pass a belt). Nothing is taken away, and going lower never lifts them back on its own.
  const goIsland = lvl => {
    if (lvl < 1 || lvl > E.MAX_LEVEL || !problems.some(p => p.level === lvl)) return false;
    if (!E.walkTo(state, lvl, problems)) return false;
    persist(); badge();
    return true;
  };
  // A line on the board when the child picked this island themselves, so the way up
  // (and the way down) is not a mystery. Never a punishment, just the rule.
  const slideLine = lvl => {
    if (!state.slide || lvl > state.level) return '';
    if (lvl === state.slide) return 'Île choisie : tu restes ici tant que tu y arrives. Si ça devient trop dur, ' +
      'tu descends d\'une île ; pour monter, choisis une autre île sur la carte.';
    return 'Île choisie : l\'île ' + state.slide + '. Trois bonnes réponses d\'affilée te font remonter d\'une île, ' +
      'sans jamais dépasser l\'île ' + state.slide + '.';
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
        el('span', 'th', '· ' + themeLabel(p.theme)));
    };
    board.append(tip);
    if (slideLine(lvl)) board.append(el('p', 'mf-tip mf-slide', slideLine(lvl)));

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
      sec.append(el('h3', null, themeLabel(themeName)), el('em', null, solved + '/' + group.length));
      const grid = el('div', 'mf-grid');
      group.forEach(p => {
        n += 1;
        const st = E.mark(state, p.id);
        const wrap = el('div', 'cell');
        const b = btn('', 'dot ' + st, () => openDot(p));
        const word = st === 'solved' ? 'trouvée' : st === 'missed' ? 'déjà vue' : 'pas encore vue';
        b.setAttribute('aria-label', 'Énigme ' + n + ' : ' + p.titre + ' (' + themeLabel(p.theme) + ', ' + word + ')');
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
      const strip = el('div', 'mf-scroll');           // keeps the class for CSS, but never scrolls
      strip.innerHTML = islandMap(lvl, true);         // every island drawn and tappable
      strip.querySelectorAll('[data-isle]').forEach(g => {
        const target = Number(g.getAttribute('data-isle'));
        g.classList.add('isle-hit');
        g.style.cursor = 'pointer';
        g.setAttribute('role', 'button');
        g.setAttribute('tabindex', '0');
        g.setAttribute('aria-label', 'Aller à l’île ' + target + ' · ' + GRADES[target]);
        const go = () => { if (target !== lvl && goIsland(target)) { lvl = target; ov.replaceChildren(); paint(); } };
        // the inner shapes would otherwise eat the tap
        g.querySelectorAll('*').forEach(n => { n.style.pointerEvents = 'none'; });
        g.addEventListener('click', go);
        g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      });
      ov.append(strip);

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
  if (gamesBtn) gamesBtn.addEventListener('click', () => { gamesRoom(); gamesBtn.blur(); });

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
    stopReading();
    cur = null; badge(); app.replaceChildren();
    const page = el('section', 'page hero pop');
    page.append(el('p', 'tag', 'Ton île'), el('div', 'big', String(state.level)), el('h2', null, NAMES[state.level]), el('p', 'grade', GRADES[state.level]));
    let msg;
    if (isLast()) msg = 'Tu es sur la dernière île. Bravo, capitaine !';
    else if (E.tiered(state.level))
      msg = 'Les énigmes se corsent petit à petit sur cette île. Au sommet du niveau, tu pourras tenter la ceinture de l\'île suivante.';
    else
      msg = 'Résous ' + E.NEED + ' énigmes d\'affilée, du premier coup et sans boussole, pour trouver le trésor et partir vers l\'île suivante.';
    const row = el('div', 'row'); row.style.justifyContent = 'center';
    row.append(btn('À l\'aventure !', '', play), btn('Ma carte', 'alt', openMap),
      btn('La salle de jeux', 'alt', gamesRoom), btn('Mon carnet de bord', 'alt', progress));
    page.append(el('p', 'starline', 'Tu as ' + plural(state.stars, 'étoile') + ' ★'), el('p', null, msg));
    // A note left by the engine during an earlier session: shown once, here, never mid-game.
    if (state.quiet && firstHome) {
      const q = E.takeQuiet(state); persist();
      if (q && q.kind === 'tier') page.append(el('p', 'tag', 'On reprend un peu plus doucement sur cette île, pour bien consolider.'));
      if (q && q.kind === 'island') page.append(el('p', 'tag', 'Direction l\'île ' + q.to + ' : on consolide d\'abord les bases.'));
    }
    page.append(row);
    app.append(page);
    firstHome = false;
  }


  // ---- the games room: pay, play one round, spend nothing else -----------------
  // Only this screen touches the balance (docs/decisions.md, sections 2, 3 and 8).
  let inRoom = false;
  function gamesRoom() {
    stopReading(); inRoom = true;
    cur = null; badge(); app.replaceChildren();
    const page = el('section', 'page pop room');
    page.append(el('p', 'tag', 'La salle de jeux'), el('h2', null, 'Le port des jeux'),
      el('p', 'starline', 'Tu as ' + plural(state.stars, 'étoile') + ' ★ à dépenser'));

    // A grid of tiles: the game's own picture, its name, its price. Text stays short.
    const list = el('div', 'gm-grid');
    for (const g of Games.all()) {
      const saved = Games.loadGame(g, store);
      // A round left behind is dropped: one round is paid for, played, finished. No resume.
      if (saved.blob.paused) { saved.blob.paused = null; saved.save(); }
      const affordable = state.stars >= g.price;
      const card = el('div', 'gm-tile' + (affordable ? '' : ' short'));

      const pic = el('div', 'gm-pic');
      pic.innerHTML = g.art || '';                        // each game brings its own small SVG
      pic.append(el('b', null, g.name), el('span', 'gm-price', '★ ' + g.price));
      card.append(pic);

      const row = el('div', 'row');
      const b = btn('Jouer · ' + g.price + ' ★', '', () => confirmThenPlay(g));
      b.disabled = !affordable;
      row.append(b);
      card.append(row);

      const sub = [];
      if (saved.blob.progress && saved.blob.progress.best) sub.push('record ' + saved.blob.progress.best);
      if (!affordable) sub.push('il te manque ' + (g.price - state.stars) + ' ★');
      card.append(el('span', 'gm-sub', sub.length ? sub.join(' · ') : g.roundText));
      list.append(card);
    }
    // One line per game, plus a way to wipe a game's own state.
    const resetRow = el('div', 'row');
    resetRow.append(iconBtn(ICON_BACK, 'Retour', 'alt idbtn', home));
    const wipe = btn('Effacer les jeux', 'link', () => {
      resetRow.replaceChildren(el('span', null, 'Effacer les records des jeux ?'),
        btn('Oui, effacer', '', () => { Games.all().forEach(g => Games.clearGame(g, store)); gamesRoom(); }),
        btn('Non', 'alt', gamesRoom));
    });
    resetRow.append(wipe);
    page.append(list, el('p', 'tag', 'Une manche, c’est une manche : quittée en route, elle est terminée.'),
      resetRow);
    app.append(page);
  }

  // Before the first game of the session, say what it costs and what is left.
  function confirmThenPlay(g) {
    if (state.stars < g.price) return;
    const page = app.querySelector('.page');
    // One panel at a time: asking again replaces the question instead of stacking it.
    page.querySelectorAll('.gm-confirm').forEach(n => n.remove());
    const asked = el('div', 'gm-confirm pop');
    // A real snapshot of the game, so the child sees what they are buying.
    if (g.snapshot) {
      const shot = el('div', 'gm-shot');
      shot.innerHTML = g.snapshot;
      asked.append(shot);
    }
    asked.append(el('p', null, g.name + ' : une manche coûte ' + g.price + ' étoiles.' +
      ' Il t’en restera ' + (state.stars - g.price) + '.'));
    const row = el('div', 'row');
    row.append(btn('Oui, je joue !', '', () => { asked.remove(); payAndPlay(g); }),
      btn('Non, plus tard', 'alt', () => asked.remove()));
    asked.addEventListener('gm-close', () => asked.remove());
    asked.append(row);
    page.append(asked);
    row.querySelector('button').focus({ preventScroll: true });
  }

  function payAndPlay(g) {
    if (!E.spend(state, g.price)) return;             // the one place stars are spent
    const saved = Games.loadGame(g, store);
    saved.blob.paused = null;                          // a paid round always starts fresh
    saved.save(); persist(); badge();
    openGame(g);
  }

  function openGame(g) {
    stopReading(); inRoom = false;
    cur = null; badge(); app.replaceChildren();
    const saved = Games.loadGame(g, store);
    saved.blob.paused = null;                          // a round is always paid for, never resumed
    saved.save();
    const page = el('section', 'page pop room gm-play');
    page.append(el('p', 'tag', 'La salle de jeux · ' + g.name), el('p', 'gm-round', g.roundText));
    const host = el('div', 'gm-host');
    const tools = el('div', 'row');
    page.append(host, tools);
    app.append(page);

    const leave = () => {
      host.dispatchEvent(new Event('gm-leave'));       // lets the game freeze its clock
      gamesRoom();
    };
    const mounted = g.mount(host, {
      blob: saved.blob,
      save: () => saved.save(),
      finish: text => {
        const done = el('div', 'gm-done pop');
        done.append(el('p', null, text));
        const row = el('div', 'row');
        // The price stays in words: it is a number to pay, not a word to read.
        const replay = btn('Rejouer · ' + g.price + ' ★', '', () => { gamesRoom(); confirmThenPlay(g); });
        if (state.stars < g.price) replay.disabled = true;
        row.append(replay,
          iconBtn(ICON_BACK, 'Retour aux jeux', 'alt idbtn', gamesRoom),
          iconBtn(ICON_HOME, 'Retour aux énigmes', 'alt idbtn', home));
        done.append(row);
        host.replaceChildren(done);
      },
      leave
    });

    // Leaving ends the round: it was paid for, it is not carried over.
    tools.append(btn('Quitter la manche', 'alt', leave), iconBtn(ICON_HOME, 'Accueil', 'alt idbtn', home));
  }

  function progress() {
    badge(); app.replaceChildren();
    const page = el('section', 'page pop');
    page.append(el('h2', null, 'Mon carnet de bord'),
      el('p', 'starline', plural(state.earned || 0, 'étoile') + ' gagnées ★'),
      el('p', 'tag', 'Il t\'en reste ' + (state.stars || 0) + ' à dépenser.'));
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
    if (E.tiered(state.level)) {
      // Where the child stands inside the island (islands 1-2 only).
      page.append(el('p', 'tag', 'Sur cette île, tu joues le niveau ' + state.tier + ' sur 3' +
        (state.tier === 3 ? ' : la ceinture de l\'île suivante est ouverte.' : '.')));
    }
    row.append(iconBtn(ICON_BACK, 'Retour', 'alt idbtn', home), resetBtn);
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
    stopReading();
    lastId = p.id;
    cur = { p, tries: 0, hintUsed: false, start: Date.now(), done: false, probe: !!state.probe };
    badge(); app.replaceChildren();
    const page = el('section', 'page pop');
    page.append(el('p', 'tag', 'Énigme · ' + themeLabel(p.theme) + (p.source ? ' · ' + p.source : '')), el('h2', null, p.titre));
    const qLine = el('div', 'qline');
    qLine.append(el('p', 'q', p.enonce));
    // Read the question aloud, with the device's French voice. Only where the device has one.
    if (canSpeak()) {
      const b = speaker('Écouter l\'énigme', 'speaker qspeak');
      b.addEventListener('click', () => {
        // `spoken` is the same question in words, for the voice only: "7 + 5 − 3 = ?" is
        // read as "7 plus 5 moins 3 égale ?" by a French voice, which is fine, but the
        // worded form is what a voice reads best. The card itself shows digits.
        if (!read(p.spoken || p.enonce)) return;
        b.classList.add('on');
        setTimeout(() => b.classList.remove('on'), 1200);
      });
      if (pickVoice()) qLine.append(b);
    }
    page.append(qLine);
    if (p.figure) { const f = el('div', 'fig'); f.innerHTML = p.figure; page.append(f); } // figures are our own SVG
    const hintBox = el('div'); page.append(hintBox);
    const zone = el('div'); page.append(zone);
    const fb = el('div'); page.append(fb);
    const tools = el('div', 'row'); page.append(tools);
    app.append(page);
    // A new card starts at its top: the end of the previous one scrolled us down to its button.
    if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);

    const showHint = () => {
      if (cur.hintUsed) return;
      cur.hintUsed = true;
      const line = el('p', 'hint', 'Boussole : ' + p.indice);
      hintBox.replaceChildren(line);
      if (canSpeak() && pickVoice()) {
        const b = speaker('Écouter l\'indice', 'speaker hspeak');
        b.addEventListener('click', () => read('Boussole. ' + p.indice));
        line.append(b);
      }
      hintBtn.disabled = true;
    };
    // A compass, not a sentence: the tool is the picture, the word is in the label.
    const hintBtn = iconBtn(ICON_COMPASS, 'Regarder la boussole', 'alt idbtn hintbtn', showHint);
    tools.append(hintBtn, iconBtn(ICON_HOME, 'Accueil', 'alt idbtn', home));
    if (state.probe) {
      hintBtn.disabled = true;
      fb.append(el('p', 'tag', 'Ceinture de l\'île ' + state.probe.island + ' · question ' +
        (state.probe.asked.length + 1) + ' sur ' + E.PROBE_LEN + ' — pas de boussole cette fois.'));
    } else if (E.autoHint(state)) showHint();

    let inp = null;
    const submit = (ans, choiceBtn) => {
      if (cur.done || String(ans).trim() === '') return;
      cur.tries += 1;
      if (E.check(p, ans)) return finish(true);
      if (choiceBtn) choiceBtn.disabled = true;
      if (cur.tries < 2) {
        fb.replaceChildren(box('no', 'Presque ! Réessaie.', cur.hintUsed ? 'Relis bien la boussole.' : 'Tu peux regarder la boussole si tu veux.'));
        if (inp) { inp.value = ''; if (!state.keypad) inp.focus(); }   // the pad keeps the focus
      } else finish(false);
    };

    if (p.type === 'choix') {
      zone.classList.add('choices-zone');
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
        // The input is not only an input: with the pad open it is the display of the number
        // being typed, so it has to look bigger than a letterbox.
        zone.classList.toggle('withpad', on);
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
      const beforeStars = state.stars;
      const ms = Date.now() - cur.start;
      const inProbe = !!state.probe;
      const ev = E.record(state, p, {
        correct, tries: cur.tries, hintUsed: cur.hintUsed, ms, probe: inProbe
      }, problems);
      persist(); badge();
      if (correct) celebrate();
      const head = correct ? (cur.tries === 1 && !cur.hintUsed ? 'Trésor trouvé !' : 'Bien joué, tu as trouvé !') : 'Pas cette fois.';
      const sol = correct ? p.explication : 'La réponse était ' + p.reponse + '. ' + p.explication;
      const paidNow = E.starsFor({ correct, tries: cur.tries, hintUsed: cur.hintUsed }, p) > 0 &&
        state.stars !== beforeStars;
      fb.replaceChildren(starRow(paidNow ? E.valueOf(p) : 0, p.level), box(correct ? 'ok' : 'no', head, sol));
      if (correct && !ev && state.streak === before && !isLast())
        fb.append(el('p', 'tag', 'Le chemin avance quand tu trouves du premier coup, sans la boussole, et sans traîner.'));
      if (ev === 'up') fb.prepend(el('div', 'banner pop', 'Cap sur l\'île ' + state.level + ' !'));
      if (ev === 'down') fb.prepend(el('div', 'banner pop', 'Retour à l\'île ' + state.level + ' pour s\'entraîner.'));
      if (ev === 'tier-up') fb.prepend(el('div', 'banner pop', 'Niveau plus difficile débloqué !'));
      if (ev === 'probe-pass') fb.prepend(el('div', 'banner pop', 'Ceinture passée : cap sur l\'île ' + state.level + ' !'));
      if (ev === 'probe-fail') fb.prepend(el('div', 'banner pop', 'La ceinture n\'est pas encore là. On reste sur l\'île ' + state.level + ', sans rien perdre.'));
      const next = btn(inProbe ? 'Question suivante' : 'Énigme suivante', '', play);
      next.className = 'next';
      tools.replaceChildren(next, iconBtn(ICON_HOME, 'Accueil', 'alt idbtn', home));
      // At the top tier, offer the belt of the island above (once per island).
      if (correct && !inProbe && !state.probe) {
        const offer = E.probeOffer(state, problems);
        if (offer) {
          const b = btn('Tenter la ceinture de l\'île ' + offer.island + ' ?', 'alt', () => {
            if (!E.startProbe(state, problems)) return;
            persist();
            play();                       // play() sees the probe and draws its first question
          });
          tools.insertBefore(b, next);
        }
      }
      next.focus({ preventScroll: true });
      // The answer panel is tall (pad, correction, explanation): the next-puzzle button was
      // below the fold, so a child had to scroll before every single question. Bring it into
      // view, then let the celebration cover the screen as it likes.
      bringIntoView(next);
    }
  }

  // Scroll the smallest amount that makes an element visible, and never leave it half cut.
  function bringIntoView(node) {
    if (!node || typeof node.getBoundingClientRect !== 'function') return;
    const box = node.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    if (!vh) return;
    const margin = 76;                       // clear of the sticky header
    if (box.bottom > vh - 16) {
      const by = box.bottom - (vh - 16);
      window.scrollBy({ top: by, behavior: 'smooth' });
    } else if (box.top < margin) {
      window.scrollBy({ top: box.top - margin, behavior: 'smooth' });
    }
  }

  // Confetti rain over the whole screen (~5 s). Doesn't block clicks; skipped if the viewer asks for less motion.
  const CONF_COLORS = ['#ff4f8b', '#3a86ff', '#ffd23f', '#2fb36a', '#a35cff', '#ff8a3d', '#18c3d6'];
  let confLayer = null, confTimer = 0;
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
    // Confetti only: no character pops up over the page (the request was explicit, and the
    // result panel already says "Trésor trouvé !"). The layer never blocks a click.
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
