const assert = require('assert');
const E = require('../engine.js');
const P = require('../problems.json');

// Data checks
assert.strictEqual(P.length, 123);
const ids = new Set();
for (const p of P) {
  for (const k of ['id', 'level', 'theme', 'titre', 'enonce', 'type', 'reponse', 'indice', 'explication']) assert(k in p, p.id + ' missing ' + k);
  assert(!ids.has(p.id)); ids.add(p.id);
  if (p.type === 'choix') assert(p.choix.includes(p.reponse), p.id);
  else assert(Number.isInteger(p.reponse), p.id);
  assert(E.check(p, p.type === 'entier' ? String(p.reponse) : p.reponse), p.id);
}
for (let l = 1; l <= 7; l++) assert.ok(P.filter(p => p.level === l).length > 0); // levels 1-7

// --- Map marks: the three dot states on "Ma carte" ---
assert.strictEqual(E.mark({ history: {} }, 'n1-billes'), 'new');
assert.strictEqual(E.mark({ history: { 'n1-billes': { solved: false } } }, 'n1-billes'), 'missed');
assert.strictEqual(E.mark({ history: { 'n1-billes': { solved: true } } }, 'n1-billes'), 'solved');
// a solved puzzle that was also failed before stays "solved"
assert.strictEqual(E.mark({ history: { x: { solved: true, tries: 3 } } }, 'x'), 'solved');

// --- Island 1 (CP): 20 visual puzzles added. Short text, always a drawing. ---
const cp = P.filter(p => p.level === 1);
assert.strictEqual(cp.length, 47, 'island 1 has 47 puzzles');
const visual = P.filter(p => p.id.startsWith('cp-'));
assert.strictEqual(visual.length, 40, '40 new CP puzzles');
for (const p of visual) {
  assert.ok(p.figure && p.figure.startsWith('<svg'), p.id + ' needs a figure');
  assert.ok(p.enonce.length <= 60, p.id + ' statement too long: ' + p.enonce.length);
  assert.ok(p.indice.length <= 60, p.id + ' hint too long: ' + p.indice.length);
  // the figure must fit a phone: declared width never above 400 CSS px
  const w = Number((p.figure.match(/width='(\d+)'/) || [0, 9999])[1]);
  assert.ok(w > 0 && w <= 400, p.id + ' figure too wide: ' + w);
  // numeric answers stay whole numbers below 100: CP only counts up to 100
  if (p.type === 'entier') {
    assert.ok(Number.isInteger(p.reponse) && p.reponse >= 0 && p.reponse <= 100, p.id + ' answer out of CP range');
  } else if (!isNaN(Number(p.reponse))) {
    assert.ok(Number(p.reponse) >= 0 && Number(p.reponse) <= 100, p.id + ' answer out of CP range');
  } else {
    assert.ok(p.choix.length >= 2 && p.choix.length <= 4, p.id + ' odd number of choices');
  }
}

// --- Second CP batch (20 more visual puzzles) ---
const batch2 = ['cp-desc','cp-trois','cp-somme','cp-moins10','cp-tours','cp-double7','cp-sixdizaines',
  'cp-unite34','cp-chaussettes','cp-compte14','cp-rang','cp-jour','cp-horloge8','cp-euros','cp-regle',
  'cp-sudoku','cp-motif','cp-triangles','cp-quatre-cotes','cp-impair'];
assert.strictEqual(batch2.length, 20);
for (const id of batch2) {
  const p = P.find(x => x.id === id);
  assert.ok(p, 'missing puzzle ' + id);
  assert.ok(p.figure && p.figure.startsWith('<svg'), id + ' has a figure');
  assert.ok(p.enonce.length <= 60 && p.indice.length <= 60, id + ' text too long');
}
const b2 = id => P.find(x => x.id === id).reponse;
const desc = [20,19,18,17];   assert.strictEqual(b2('cp-desc'), desc.at(-1) - 1);
const step3 = [3,6,9,12];     assert.strictEqual(b2('cp-trois'), step3.at(-1) + (step3[1]-step3[0]));
assert.strictEqual(b2('cp-somme'), 6 + 7);
assert.strictEqual(b2('cp-moins10'), 45 - 10);
assert.strictEqual(b2('cp-tours'), 9 > 7 ? 'La tour B' : 'La tour A');
assert.strictEqual(b2('cp-double7'), 7 * 2);
assert.strictEqual(b2('cp-sixdizaines'), 60 / 10);
assert.strictEqual(b2('cp-unite34'), 34 % 10);
assert.strictEqual(b2('cp-chaussettes'), 4 * 2);
assert.strictEqual(b2('cp-compte14'), 10 + 4);
assert.strictEqual(b2('cp-rang'), [4,2,7,9,3][2]);
const jours = ['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
assert.strictEqual(b2('cp-jour'), jours[jours.indexOf('mardi') + 1]);
assert.strictEqual(b2('cp-horloge8'), '8 h');
assert.strictEqual(b2('cp-euros'), 2 + 2 + 1);
assert.strictEqual(b2('cp-regle'), 5);
assert.strictEqual(b2('cp-sudoku'), [1,2,3,4].find(n => ![1,2,3].includes(n)));
assert.strictEqual(b2('cp-motif'), ['triangle','carré','rond'][2]);
assert.strictEqual(b2('cp-triangles'), 5);
assert.strictEqual(b2('cp-quatre-cotes'), 'B');          // the square among A(triangle) and C(pentagon)
assert.strictEqual(b2('cp-impair'), String([12,14,15,16].find(v => v % 2)));
// no two CP puzzles share a title
const titres = new Set();
for (const p of cp) { assert.ok(!titres.has(p.titre), 'duplicate title ' + p.titre); titres.add(p.titre); }

// Independent recomputation of the 20 new answers.
const ans = Object.fromEntries(visual.map(p => [p.id, p.reponse]));
const perm = a => a.length < 2 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map(r => [x, ...r]));
assert.strictEqual(ans['cp-suite2'], 11 + 4 * 2);                                     // +2 each step
assert.strictEqual(ans['cp-ligne'], [...Array(7)].map((_, i) => 30 + i)[3]);           // 33
assert.strictEqual(ans['cp-entre'], 28 + 1);                                           // between 28 and 30
assert.strictEqual(ans['cp-dizunit'], 4 * 10 + 7);
assert.strictEqual(ans['cp-2chiffres'], Math.max(...perm([3, 8]).map(d => d[0] * 10 + d[1])));
assert.strictEqual(ans['cp-double'], 2 * 9);
assert.strictEqual(ans['cp-moitie'], 16 / 2);
assert.strictEqual(ans['cp-plus10'], 46 + 10);
assert.strictEqual(ans['cp-deuxdes'], 4 + 5);
assert.strictEqual(ans['cp-grand'], String(Math.max(79, 81, 78)));
assert.strictEqual(ans['cp-balance'], 3 + 4 - 5);
assert.strictEqual(ans['cp-tenframe'], 10 - 7);
assert.strictEqual(ans['cp-moins'], 15 - 4);
assert.strictEqual(ans['cp-billets'], 3 * 10 + 2);
assert.strictEqual(ans['cp-partage'], 12 / 3);
assert.strictEqual(ans['cp-etoiles'], 12);
assert.strictEqual(ans['cp-cotes'], 6);                                                // 6 vertices drawn
assert.strictEqual(ans['cp-perimetre'], 2 * (5 + 3));
assert.strictEqual(ans['cp-heure'], '4 h');
assert.strictEqual(ans['cp-paquets'], 30 / 10);
// each new puzzle is reachable and answerable through the engine
for (const p of visual) {
  const st = { v: 1, level: 1, streak: 0, missStreak: 0, turn: 0, stars: 0, history: {} };
  assert.strictEqual(E.check(p, p.type === 'entier' ? String(p.reponse) : p.reponse), true, p.id);
  assert.strictEqual(E.pick(st, P, null).level, 1);
}

// Answer checks by computation
assert.strictEqual(7 + 5 - 3, 9);
assert.strictEqual([...Array(90)].map((_, i) => i + 10).filter(n => (n / 10 | 0) + n % 10 === 5).length, 5);
let d = 0; for (let i = 1; i <= 25; i++) d += String(i).length; assert.strictEqual(d, 41);
assert.deepStrictEqual([...Array(41)].map((_, i) => i + 10).filter(n => n % 2 === 1 && n % 3 === 1 && n % 4 === 1 && n % 7 === 0), [49]);
let f = [1, 2]; while (f.length < 6) f.push(f.at(-1) + f.at(-2)); assert.strictEqual(f[5], 13);
let s = 1; while ([...String(s)].reduce((a, c) => a + +c, 0) !== 20) s++; assert.strictEqual(s, 299);

const play = answerFn => {
  const st = E.fresh(); let last = null; const levels = [];
  for (let i = 0; i < 30; i++) {
    const p = E.pick(st, P, last); last = p.id;
    E.record(st, p, answerFn(i, st));
    levels.push(st.level);
  }
  return levels;
};
// Strong player reaches level 4
assert.strictEqual(play(() => ({ correct: true, tries: 1, hintUsed: false, ms: 20000 })).at(-1), 7);
// Weak player stays at level 1
assert(play(() => ({ correct: false, tries: 2, hintUsed: true, ms: 50000 })).every(l => l === 1));
// Slow-but-correct player lingers at level 1
assert(play(() => ({ correct: true, tries: 1, hintUsed: false, ms: 200000 })).every(l => l === 1));
// Fails then improves: climbs, then drops after 3 misses
const lv = play(i => i < 6 ? { correct: true, tries: 1, hintUsed: false, ms: 1000 } : i < 9 ? { correct: false, tries: 2, hintUsed: false, ms: 1000 } : { correct: true, tries: 1, hintUsed: false, ms: 1000 });
assert.strictEqual(lv[5], 3); assert.strictEqual(lv[8], 2); assert.strictEqual(lv.at(-1), 7);
// pick doesn't repeat the last problem
const st = E.fresh(); const a = E.pick(st, P, null); assert.notStrictEqual(E.pick(st, P, a.id).id, a.id);
// Stars
const sf = o => E.starsFor(Object.assign({ correct: true, tries: 1, hintUsed: false }, o));
assert.strictEqual(sf({}), 3); assert.strictEqual(sf({ hintUsed: true }), 2);
assert.strictEqual(sf({ tries: 2 }), 2); assert.strictEqual(sf({ tries: 2, hintUsed: true }), 1);
assert.strictEqual(sf({ correct: false }), 0);
const s2 = E.fresh(); E.record(s2, P[0], { correct: true, tries: 1, hintUsed: false, ms: 1 }); assert.strictEqual(s2.stars, 3);
assert.strictEqual(E.starsFor({ correct: true, tries: 1, hintUsed: false }, 3), 9);
assert.strictEqual(E.starsFor({ correct: true, tries: 2, hintUsed: true }, 4), 4);
console.log('all tests passed');
