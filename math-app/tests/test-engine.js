const assert = require('assert');
const E = require('../engine.js');
const P = require('../problems.json');

// Data checks
assert.strictEqual(P.length, 83);
const ids = new Set();
for (const p of P) {
  for (const k of ['id', 'level', 'theme', 'titre', 'enonce', 'type', 'reponse', 'indice', 'explication']) assert(k in p, p.id + ' missing ' + k);
  assert(!ids.has(p.id)); ids.add(p.id);
  if (p.type === 'choix') assert(p.choix.includes(p.reponse), p.id);
  else assert(Number.isInteger(p.reponse), p.id);
  assert(E.check(p, p.type === 'entier' ? String(p.reponse) : p.reponse), p.id);
}
for (let l = 1; l <= 7; l++) assert.ok(P.filter(p => p.level === l).length > 0); // levels 1-7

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
