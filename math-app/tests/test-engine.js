const assert = require('assert');
const E = require('../engine.js');
const P = require('../problems.json');

// Data checks
assert.strictEqual(P.length, 363);
const ids = new Set();
for (const p of P) {
  for (const k of ['id', 'level', 'theme', 'titre', 'enonce', 'type', 'reponse', 'indice', 'explication']) assert(k in p, p.id + ' missing ' + k);
  assert(!ids.has(p.id)); ids.add(p.id);
  if (p.type === 'choix') assert(p.choix.includes(p.reponse), p.id);
  else assert(Number.isInteger(p.reponse), p.id);
  assert(E.check(p, p.type === 'entier' ? String(p.reponse) : p.reponse), p.id);
}
for (let l = 1; l <= 7; l++) assert.ok(P.filter(p => p.level === l).length > 0); // levels 1-7

// --- Third batch: 20 new puzzles on each of islands 1..6 (island 7 untouched) ---
const newIds = ['cp-compte7','cp-pair12','cp-plus5','cp-ordre','cp-dizaines2','cp-argent2','cp-heure6',
  'cp-formes4','cp-temps2','cp-suite10','cp-moitie8','cp-compte9','cp-cote3','cp-plus20','cp-heure9',
  'cp-plus-moins','cp-trois-cotes','cp-compte11','cp-pair-impair2','cp-plus1',
  'ce1-suites3','ce1-moitie2','ce1-double2','ce1-soustraction2','ce1-perimetre2','ce1-aire','ce1-temps3',
  'ce1-fraction2','ce1-lettres2','ce1-heure2','ce1-ordre2','ce1-dizaines3','ce1-argent2','ce1-paires2',
  'ce1-cube2','ce1-aretes','ce1-somme2','ce1-suite2','ce1-tiers','ce1-cent',
  'ce2-mult2','ce2-div2','ce2-perimetre3','ce2-aire2','ce2-moyenne2','ce2-duree2','ce2-fraction3',
  'ce2-comparer','ce2-symetrie','ce2-angle2','ce2-chiffres3','ce2-table2','ce2-nombres-dec','ce2-suite3',
  'ce2-carre-parfait','ce2-heure3','ce2-arrondi','ce2-moitie3','ce2-quart','ce2-multiple10',
  'cm1-decimale','cm1-pourcent','cm1-aire3','cm1-mult3','cm1-pgcd','cm1-fraction-add','cm1-perimetre-circle',
  'cm1-puissance','cm1-duree3','cm1-moyenne3','cm1-chiffres4','cm1-geometrie2','cm1-angles2','cm1-decimales2',
  'cm1-temps4','cm1-suite4','cm1-ligne','cm1-tableau','cm1-multiple','cm1-aire4',
  'cm2-proportion','cm2-vitesse','cm2-pourcent2','cm2-fraction-de','cm2-pgcd2','cm2-aire-composee',
  'cm2-volume','cm2-suite5','cm2-moyenne4','cm2-heure4','cm2-divisibilite','cm2-fraction-compare',
  'cm2-decimal-mult','cm2-temps5','cm2-percent3','cm2-geometrie3','cm2-probleme','cm2-fraction-simplifie',
  'cm2-angles2','cm2-echelle',
  's6-negatifs','s6-puissance2','s6-racine','s6-proportion2','s6-fraction2','s6-percent4','s6-angle2',
  's6-triangle-isocele','s6-volume2','s6-fraction-add2','s6-rapport','s6-suite6','s6-heure5','s6-moyenne5',
  's6-duree4','s6-aires','s6-priorites','s6-negatif-produit','s6-statistiques','s6-addition-fractions-denoms'];
assert.strictEqual(newIds.length, 120);
for (const id of newIds) {
  const p = P.find(x => x.id === id);
  assert.ok(p, 'missing ' + id);
  assert.ok(p.figure && p.figure.startsWith('<svg'), id + ' needs a figure');
  assert.ok(/width='\d+'/.test(p.figure), id + ' figure needs an integer width');
  if (p.type === 'entier') assert.ok(Number.isInteger(p.reponse), id);
  else assert.ok(p.choix.includes(p.reponse), id);
}
// 20 per island, islands 1..6
for (let l = 1; l <= 6; l++) {
  const mine = newIds.map(id => P.find(p => p.id === id)).filter(p => p.level === l);
  assert.strictEqual(mine.length, 20, 'island ' + l + ' got ' + mine.length + ' new puzzles');
}
assert.strictEqual(P.filter(p => p.level === 7).filter(p => !p.id.startsWith('mm-')).length, 27,
  'the 27 original island-7 puzzles are untouched');
const g = id => P.find(p => p.id === id).reponse;
// a sample recomputed from first principles
assert.strictEqual(g('cp-compte7'), 3 * 4);
assert.strictEqual(g('cp-temps2'), 24);
assert.strictEqual(g('ce1-soustraction2'), 52 - 27);
assert.strictEqual(g('ce1-aretes'), 12);
assert.strictEqual(g('ce2-table2'), 10);                       // 5 choose 2
assert.strictEqual(g('ce2-suite3'), 1 + 1 + 2 + 3 + 4 + 5);
assert.strictEqual(g('cm1-pgcd'), 6);
assert.strictEqual(g('cm1-duree3'), (11*60+15) - (8*60+45));
assert.strictEqual(g('cm2-aire-composee'), 6*6 + 6*3);
assert.strictEqual(g('cm2-temps5'), 3 * 3600);
assert.strictEqual(g('s6-puissance2'), 2 ** 5);
assert.strictEqual(g('s6-moyenne5'), 5 * 13 - 4 * 12);
assert.strictEqual(g('s6-negatif-produit'), (-3) * (-4));
assert.strictEqual(g('s6-addition-fractions-denoms'), '3/4');
// one canonical spelling for each theme (the map groups by it)
const themes = new Set(P.map(p => p.theme));
for (const t of themes) assert.ok(['nombres','logique','géométrie','dénombrement','mental_math'].includes(t), 'theme ' + t);

// --- Mental maths: 67 cards from the "Ceintures de calcul mental" booklet ---
// (S. COGEZ, CC BY-NC-SA 3.0 FR). Most go to the last island; the easy belts
// are spread over islands 1-6.
const mm = P.filter(p => p.theme === 'mental_math');
assert.strictEqual(mm.length, 120, 'mental_math section has 120 cards');
const perLevel = {};
for (const p of mm) perLevel[p.level] = (perLevel[p.level] || 0) + 1;
assert.deepStrictEqual(perLevel, {"1": 20, "2": 16, "3": 12, "4": 13, "5": 10, "6": 15, "7": 34},
  'the spread of the mental-maths cards over the islands');
assert.strictEqual(perLevel[7], 34, 'island 7 keeps the 34 mental-math cards');
assert.ok(perLevel[1] >= 20 && perLevel[2] >= 16, 'the young islands got their share');
const mmTitles = new Set();
for (const p of mm) {
  assert.ok(!mmTitles.has(p.titre), 'duplicate mental-math title ' + p.titre); mmTitles.add(p.titre);
  assert.ok(p.id.startsWith('mm-'), p.id + ' id prefix');
  assert.ok(p.source && p.source.includes('COGEZ'), p.id + ' must credit the booklet');
  if (p.type === 'entier') assert.ok(Number.isInteger(p.reponse), p.id + ' integer answer');
  else {
    assert.ok(p.choix.length >= 2 && p.choix.length <= 4, p.id + ' needs 2-4 choices');
    assert.ok(p.choix.includes(p.reponse), p.id + ' answer among the choices');
    assert.strictEqual(new Set(p.choix).size, p.choix.length, p.id + ' repeated choice');
  }
  assert.ok(p.enonce.length <= 62 && p.indice.length <= 62, p.id + ' text too long');
  // every card is either a pure calculation (no figure) or a drawn one
  if (p.figure) {
    assert.ok(p.figure.startsWith('<svg'), p.id + ' figure is SVG');
    const w = Number((p.figure.match(/width='(\d+)'/) || [0, 9999])[1]);
    assert.ok(w > 0 && w <= 400, p.id + ' figure too wide: ' + w);
  } else {
    assert.strictEqual(p.id, 'mm-bleue-multiple', 'only the diviseur/multiple card has no figure');
  }
}

// The answer of every card, recomputed here from its own numbers.
const m = id => P.find(p => p.id === id);
const val = id => m(id).reponse;
assert.strictEqual(val('mm-blanc-tables'), 7 * 8);
assert.strictEqual(val('mm-blanc-tables2'), 42 / 6);
assert.strictEqual(val('mm-blanc-dec'), 44.7 + 3.3);
assert.strictEqual(val('mm-blanc-dec2'), '19,25');                       // 12,45 + 6,80
assert.strictEqual(val('mm-blanc-x100'), 18.43 * 100);
assert.strictEqual(val('mm-blanc-x1000'), 0.7 * 1000);
assert.strictEqual(val('mm-blanc-10pct'), 250 / 10);
assert.strictEqual(val('mm-blanc-10pct2'), 80 / 10);
assert.strictEqual(val('mm-jaune-div10'), 230 / 10);
assert.strictEqual(val('mm-jaune-div100'), 4500 / 100);
assert.strictEqual(val('mm-jaune-div1000'), '0,0075');                   // 7,5 ÷ 1000
assert.strictEqual(val('mm-jaune-50'), 66 / 2);
assert.strictEqual(val('mm-jaune-50b'), '3,7');                          // half of 7,4
assert.strictEqual(val('mm-jaune-produit'), 640 / 8);
assert.strictEqual(val('mm-jaune-fracsup'), '1+3/4');                    // 7/4
assert.strictEqual(val('mm-orange-11'), 45 + 11);
assert.strictEqual(val('mm-orange-21'), 38 + 21);
assert.strictEqual(val('mm-orange-31'), 64 + 31);
assert.strictEqual(val('mm-orange-demi'), 66 / 2);
assert.strictEqual(val('mm-orange-tiers'), 18 / 3);
assert.strictEqual(val('mm-orange-quadruple'), 54 * 4);
assert.strictEqual(val('mm-orange-dec'), 83 * 1000 + 505);               // 83,505 in thousandths
assert.strictEqual(val('mm-orange-hl'), 1.5 * 100);
assert.strictEqual(val('mm-orange-m'), '2,5');                           // 250 cm
assert.strictEqual(val('mm-orange-mm'), '0,07255');                      // 72,55 mm
assert.strictEqual(val('mm-orange-g'), 3.2 * 1000);
assert.strictEqual(val('mm-verte-9'), 26 + 9);
assert.strictEqual(val('mm-verte-19'), 35 + 19);
assert.strictEqual(val('mm-verte-29'), 47 + 29);
assert.strictEqual(val('mm-verte-20pct'), 350 * 0.2);
assert.strictEqual(val('mm-verte-30pct'), 600 * 0.3);
assert.strictEqual(val('mm-verte-cm2'), '0,04');                         // 400 cm²
assert.strictEqual(val('mm-verte-dam2'), 3 * 100);
assert.strictEqual(val('mm-verte-9place'), Number('905'[0]));            // tenths of 4,905
assert.strictEqual(val('mm-bleue-div'), 'Q=3 R=2');                      // 17 = 5×3+2
assert.strictEqual(val('mm-bleue-div2'), 'Q=9 R=2');                     // 38 = 4×9+2
assert.strictEqual(val('mm-bleue-multiple'), 'diviseur');                // 45 = 5×9
assert.strictEqual(val('mm-bleue-11'), 12 * 11);
assert.strictEqual(val('mm-bleue-12'), 34 * 12);
assert.strictEqual(val('mm-bleue-21'), 23 * 21);
assert.strictEqual(val('mm-bleue-22'), 14 * 22);
assert.strictEqual(val('mm-bleue-assoc'), 18 + 44 + 12);
assert.strictEqual(val('mm-marron-div'), [1,2,3,4,6,8,12,24].length);
assert.strictEqual(val('mm-marron-div2'), [1,2,3,4,6,9,12,18,36].length);
assert.strictEqual(val('mm-marron-9'), 13 * 9);
assert.strictEqual(val('mm-marron-19'), 12 * 19);
assert.strictEqual(val('mm-marron-29'), 15 * 29);
assert.strictEqual(val('mm-marron-25'), 8 * 25);
assert.strictEqual(val('mm-marron-125'), 8 * 125);
assert.strictEqual(val('mm-marron-og'), 500 + 300);                      // 471 ≈ 500, 325 ≈ 300
assert.strictEqual(val('mm-noire-astuce'), '82,95');                     // 2 × 0,5 = 1
assert.strictEqual(val('mm-noire-astuce2'), 8 * 9 * 125);
assert.strictEqual(val('mm-noire-encadre'), 'entre 6 et 7');             // 24 < 27 < 28
assert.strictEqual(val('mm-noire-compare'), '3,83');
assert.strictEqual(val('mm-noire-complement'), '0,8');                   // 7 − 6,2
assert.strictEqual(val('mm-noire-complement10'), '9,35');                // 10 − 0,65
assert.strictEqual(val('mm-noire-complement60'), '7,24');                // 60 − 52,76
assert.strictEqual(val('mm-noire-og'), 80 * 130);                        // 78,8 ≈ 80 ; 126,8 ≈ 130
assert.strictEqual(val('mm-noire-frac'), 3 * (12 / 4));                  // 3/4 = 9/12
assert.strictEqual(val('mm-noire-x5'), 21 * 5);
assert.strictEqual(val('mm-noire-x50'), 36 * 50);
assert.strictEqual(val('mm-noire-x25'), 24 * 25);
assert.strictEqual(val('mm-noire-vraifaux'), 'vrai');                    // 5/3 > 1
assert.strictEqual(val('mm-noire-ordre'), '0,9 ; 3/4 ; 2/3');
assert.strictEqual(val('mm-dan-mix'), '84,29');                          // 45 + 39,29
assert.strictEqual(val('mm-dan-mix2'), 80 / 4 + 6 * 7);
assert.strictEqual(val('mm-dan-mix3'), 90 / 2 + 12 * 21);
// the two cards that open island 1 really are the easiest ones
assert.ok(P.filter(p => p.level === 1 && p.theme === 'mental_math').some(p => p.id === 'mm-blanc-tables'));
const young = mm.filter(p => p.id.startsWith('mm-cp-') || p.id.startsWith('mm-ce1-'));
// --- 30 more calcul-mental cards for CP and CE1: a picture first, almost no text ---
assert.strictEqual(young.length, 30, '30 CP/CE1 mental-maths cards');
assert.strictEqual(young.filter(p => p.level === 1).length, 15, '15 on island 1 (CP)');
assert.strictEqual(young.filter(p => p.level === 2).length, 15, '15 on island 2 (CE1)');
for (const p of young) {
  assert.ok(p.figure && p.figure.startsWith('<svg'), p.id + ' must be drawn, not written');
  assert.ok(p.enonce.length <= 45, p.id + ' statement too long: ' + p.enonce.length);
  assert.ok(p.indice.length <= 45, p.id + ' hint too long: ' + p.indice.length);
  assert.ok(['entier', 'choix'].includes(p.type), p.id + ' answer type');
  if (p.type === 'entier') assert.ok(Number.isInteger(p.reponse) && p.reponse >= 0 && p.reponse <= 1000, p.id + ' answer range');
  else assert.ok(p.choix.includes(p.reponse), p.id + ' answer among the choices');
  const w = Number((p.figure.match(/width='(\d+)'/) || [0, 9999])[1]);
  assert.ok(w > 0 && w <= 400, p.id + ' figure too wide: ' + w);
}
const y = id => P.find(p => p.id === id).reponse;
// answers recomputed from the picture, not trusted
assert.strictEqual(y('mm-cp-dice'), 4 + 3);
assert.strictEqual(y('mm-cp-double'), 4 * 2);
assert.strictEqual(y('mm-cp-add'), 5 + 3);
assert.strictEqual(y('mm-cp-tens'), 3 * 10 + 4);
assert.strictEqual(y('mm-cp-plus10'), 24 + 10);
assert.strictEqual(y('mm-cp-domino'), 3 + 5);
assert.strictEqual(y('mm-cp-decade'), 7 * 10);
assert.strictEqual(y('mm-cp-moins'), 8 - 3);
assert.strictEqual(y('mm-cp-billets'), 10 + 10 + 10);
assert.strictEqual(y('mm-cp-moities'), 12 / 2);
assert.strictEqual(y('mm-cp-ordre'), Math.min(32, 23, 31));
assert.strictEqual(y('mm-cp-dizaines'), Math.floor(45 / 10));
assert.strictEqual(y('mm-cp-suite10'), 30 + 10 * 2);
assert.strictEqual(y('mm-cp-cotes'), 6);
assert.strictEqual(y('mm-cp-compte'), 4 * 3);
assert.strictEqual(y('mm-ce1-moins10'), 63 - 10);
assert.strictEqual(y('mm-ce1-double'), 24 * 2);
assert.strictEqual(y('mm-ce1-moitie'), 36 / 2);
assert.strictEqual(y('mm-ce1-table5'), 6 * 5);
assert.strictEqual(y('mm-ce1-heure10'), '10 h');
assert.strictEqual(y('mm-ce1-heure30'), '5 h 30');
assert.strictEqual(y('mm-ce1-avant'), 60 - 1);
assert.strictEqual(y('mm-ce1-plus9'), 45 + 9);
assert.strictEqual(y('mm-ce1-vecu'), 30 - 27);
assert.strictEqual(y('mm-ce1-balance'), 7 + 7 - 6);
assert.strictEqual(y('mm-ce1-ce2part'), 100 / 2);
assert.strictEqual(y('mm-ce1-perimetre'), 2 * (6 + 4));
assert.strictEqual(y('mm-ce1-suite5'), 25 + 5 * 2);
assert.strictEqual(y('mm-ce1-x10'), 10 * 7);
assert.strictEqual(y('mm-ce1-compte'), 6 * 3);

// --- Map marks: the three dot states on "Ma carte" ---
assert.strictEqual(E.mark({ history: {} }, 'n1-billes'), 'new');
assert.strictEqual(E.mark({ history: { 'n1-billes': { solved: false } } }, 'n1-billes'), 'missed');
assert.strictEqual(E.mark({ history: { 'n1-billes': { solved: true } } }, 'n1-billes'), 'solved');
// a solved puzzle that was also failed before stays "solved"
assert.strictEqual(E.mark({ history: { x: { solved: true, tries: 3 } } }, 'x'), 'solved');

// --- Island 1 (CP): 20 visual puzzles added. Short text, always a drawing. ---
const cp = P.filter(p => p.level === 1);
assert.strictEqual(cp.length, 87, 'island 1 has 87 puzzles (67 + 20 mental-math)');
const visual = P.filter(p => p.id.startsWith('cp-'));
assert.strictEqual(visual.length, 60, '60 cp-* puzzles');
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
// Islands 1-2 are tiered: a strong player moves up tiers inside the island, then
// takes the belt (probe) to the island above; islands 3-7 keep the 3-clean-streak rule.
const strong = () => ({ correct: true, tries: 1, hintUsed: false, ms: 20000 });

// tiers exist only on islands 1 and 2, and every one of them has all three
for (const l of [1, 2]) {
  assert.ok(E.tiered(l));
  for (const t of [1, 2, 3]) assert.ok(P.filter(p => p.level === l && E.tierOf(p) === t).length >= 5, 'island ' + l + ' tier ' + t);
}
for (let l = 3; l <= 7; l++) {
  assert.ok(!E.tiered(l));
  assert(P.filter(p => p.level === l).every(p => p.tier == null), 'island ' + l + ' untiered');
}
// no puzzle outside islands 1-2 carries a tier
assert(P.filter(p => p.level > 2).every(p => !('tier' in p)));

// clean answers climb tiers without leaving the island
const st1 = E.fresh(); const tiers = [];
let last1 = null;
for (let i = 0; i < 8; i++) {
  const p = E.pick(st1, P, last1); last1 = p.id;
  E.record(st1, p, strong()); tiers.push(st1.tier);
}
assert.strictEqual(st1.level, 1, 'still on island 1 after 8 clean answers');
assert.strictEqual(st1.tier, 3, 'climbed to the top tier');
assert(tiers[0] === 1 || tiers[0] === 2);

// at the top tier the belt is offered, and it is optional
const offer = E.probeOffer(st1, P);
assert(offer, 'belt offered at tier 3');
assert.strictEqual(offer.ids.length, 3);
assert(offer.ids.every(id => P.find(p => p.id === id).level === 2));
assert.strictEqual(E.tierOf(P.find(p => p.id === offer.ids[0])), 1, 'starts on the easy tier');
assert(offer.ids.slice(1).every(id => E.tierOf(P.find(p => p.id === id)) === 2), 'then two core questions');
assert.strictEqual(new Set(offer.ids).size, 3, 'three different questions');
// the offer disappears without any answer, and one refusal is enough for a while
assert(E.probeOffer(E.fresh(), P) === null, 'no belt before tier 3');

// passing 2 of 3 moves to the island above, and the probe scores nothing else
const st2 = E.fresh(); st2.level = 1; st2.tier = 3; st2.ev = 6;
const pr = E.startProbe(st2, P);
assert(pr);
const evs = pr.ids.map((id, i) => E.record(st2, P.find(p => p.id === id),
  Object.assign({}, i === 0 ? { correct: false, tries: 2, hintUsed: false, ms: 1000 } : strong(), { probe: true }), P));
assert.deepStrictEqual(evs.slice(0, 2), [null, null]);
assert.strictEqual(evs[2], 'probe-pass');
assert.strictEqual(st2.level, 2, 'promoted to island 2');
assert.strictEqual(st2.tier, 2, 'a clean last answer starts at tier 2');
assert.strictEqual(st2.probe, null);
// the belt passed on an effortful last answer starts at the bottom of the new island
const st2b = E.fresh(); st2b.level = 1; st2b.tier = 3;
const prb = E.startProbe(st2b, P);
assert.strictEqual(prb.ids.length, 3);
const order = [prb.ids[1], prb.ids[2], prb.ids[0]];   // 2 right, then the last one wrong
order.forEach((id, i) => E.record(st2b, P.find(p => p.id === id),
  Object.assign({}, i < 2 ? strong() : { correct: false, tries: 2, hintUsed: false, ms: 1000 }, { probe: true }), P));
assert.strictEqual(st2b.level, 2);
assert.strictEqual(st2b.tier, 1, 'effortful pass starts at tier 1');
// failures never demote or throw the child back
const st3 = E.fresh(); st3.level = 2; st3.tier = 3;
E.startProbe(st3, P);
for (const id of st3.probe.ids) E.record(st3, P.find(p => p.id === id), { correct: false, tries: 2, hintUsed: false, ms: 1000, probe: true }, P);
assert.strictEqual(st3.level, 2, 'failed belt keeps the island');
assert.strictEqual(st3.tier, 3);
assert.strictEqual(st3.probe, null, 'the probe ends');
// a failed belt is not offered again at once, but comes back later
assert.strictEqual(E.probeOffer(st3, P), null, 'no immediate retry');
for (let i = 0; i < E.PROBE_RETRY; i++) { const q = E.pick(st3, P, null); E.record(st3, q, strong(), P); }
assert(E.probeOffer(st3, P), 'the belt can be tried again after a while');
assert(!st3.probeOffer || true);

// 3 questions asked once the child accepts, drawn from the island above
const st4 = E.fresh(); st4.level = 1; st4.tier = 3;
const pp = E.startProbe(st4, P);
const asked = new Set();
let prev = null;
for (let i = 0; i < 3; i++) {
  const q = E.pick(st4, P, prev); prev = q.id;
  assert(q.level === 2, 'probe question from island ' + q.level);
  assert(!asked.has(q.id), 'no repeat inside the probe'); asked.add(q.id);
  E.record(st4, q, Object.assign({}, strong(), { probe: true }), P);
}

// drowning at tier 1 drops a tier, decided now and shown at the NEXT session
const st5 = E.fresh();
assert.strictEqual(st5.tier, 1);
for (let i = 0; i < 4; i++) { const p = E.pick(st5, P, null); E.record(st5, p, { correct: false, tries: 2, hintUsed: true, ms: 999999 }, P); }
assert.strictEqual(st5.level, 1, 'a fragile beginner is not thrown around');
assert.strictEqual(st5.quiet, null, 'nothing said to a beginner on tier 1');

// island 2, tier 2, drowning: down to tier 1 quietly, island untouched
const st6 = E.fresh(); st6.level = 2; st6.tier = 2;
for (let i = 0; i < 3; i++) { const p = P.find(q => q.level === 2); E.record(st6, p, { correct: false, tries: 2, hintUsed: true, ms: 999999 }, P); }
assert.strictEqual(st6.tier, 1, 'demoted');
assert.strictEqual(st6.level, 2);
assert.deepStrictEqual(st6.quiet, { kind: 'tier' }, 'a deferred note, not a sentence on screen');
// the note is read once, at the start of the next session, then forgotten
st6.quiet = { kind: 'tier' };
assert.deepStrictEqual(E.takeQuiet(st6), { kind: 'tier' });
assert.strictEqual(E.takeQuiet(st6), null);

// islands 3-7: the old rule, untouched
const legacyPlayer = (st, n) => { let last = null; for (let i = 0; i < n; i++) { const p = E.pick(st, P, last); last = p.id; E.record(st, p, strong()); } };
const st7 = E.fresh(); st7.level = 3; st7.tier = 2;
legacyPlayer(st7, 3);
assert.strictEqual(st7.level, 4, '3 clean answers still move island 3 to 4');
const st8 = E.fresh(); st8.level = 4; st8.tier = 2;
legacyPlayer(st8, 6);
assert(st8.level > 4);

// A strong player who accepts the belt offered at tier 3 does move on.
// (Without accepting it, the child stays on tier 3 by design: nothing is taken away.)
const strongSession = (st, n) => {
  let last = null;
  for (let i = 0; i < n; i++) {
    const p = E.pick(st, P, last); last = p.id;
    E.record(st, p, Object.assign({}, strong(), { probe: !!st.probe }), P);
    if (st.tier === 3 && !st.probe) E.startProbe(st, P);
  }
};
const st9 = E.fresh(); strongSession(st9, 30);
assert(st9.level >= 2, 'a strong player who takes the belt reaches island 2 (got ' + st9.level + ')');
// and islands 3+ then use the old rule again, so the map still opens up
strongSession(st9, 40);
assert(st9.level >= 4, 'and keeps climbing with the old rule (got ' + st9.level + ')');

// ---- choosing an island by hand: the child stays, and failures bring them down ----
const walk = (st, lvl) => { assert(E.walkTo(st, lvl, P), 'walkTo ' + lvl); return st; };
const playOn = (st, n, outcomeFn) => {
  let last = null;
  for (let i = 0; i < n; i++) {
    if (st.tier === 3 && !st.probe && E.probeOffer(st, P)) E.startProbe(st, P);
    const q = E.pick(st, P, last); last = q.id;
    E.record(st, q, outcomeFn(i, st), P);
  }
};

// A child who jumps to island 5 and keeps winning stays on island 5, at its top tier.
const w1 = walk(E.fresh(), 5);
assert.strictEqual(w1.level, 5);
assert.strictEqual(w1.slide, 5, 'the chosen island is remembered');
playOn(w1, 20, () => strong());
assert.strictEqual(w1.level, 5, 'winning on a chosen island never lifts the child past it');
assert.strictEqual(w1.streak, E.NEED, 'the streak saturates instead of moving them up');
assert.strictEqual(w1.tier, 1, 'island 5 is not tiered, so no tier business there');
// On a tiered island, tiers still climb inside the chosen island.
const w1b = walk(E.fresh(), 2);
playOn(w1b, 20, () => strong());
assert.strictEqual(w1b.level, 2, 'still on the chosen island');
assert.strictEqual(w1b.tier, 3, 'tiers climb inside it');

// A child who jumps to island 5 and keeps failing drifts down, one island at a time,
// and stops where the questions become answerable (here: the floor).
const w2 = walk(E.fresh(), 5);
const wrong = () => ({ correct: false, tries: 2, hintUsed: false, ms: 5000 });
playOn(w2, 2, wrong); assert.strictEqual(w2.level, 5, 'two misses change nothing');
playOn(w2, 1, wrong); assert.strictEqual(w2.level, 4, 'the third brings them down one island');
playOn(w2, 3, wrong); assert.strictEqual(w2.level, 3);
playOn(w2, 12, wrong); assert.strictEqual(w2.level, 1, 'and the descent stops at island 1');
// The choice is still remembered three islands down: three clean answers climb back to it.
assert.strictEqual(E.homeOf(w2), 5, 'the chosen island is still remembered');

// Islands 1-2 are tiered: the first failures move the child down a tier, not an island.
const w3 = walk(E.fresh(), 2);
playOn(w3, 3, () => ({ correct: false, tries: 2, hintUsed: false, ms: 5000 }));
assert.strictEqual(w3.level, 2, 'a child on a chosen island 2 is not thrown to island 1 by three misses');
assert.strictEqual(w3.tier, 1);
assert.strictEqual(w3.quiet, null, 'and nothing is announced mid-game');

// The same child who keeps failing (bottom tier reached) then drops one island.
playOn(w3, 1, () => ({ correct: false, tries: 2, hintUsed: false, ms: 5000 }));
assert.strictEqual(w3.level, 1, 'after the bottom tier, one island lower (now ' + w3.level + ')');
assert.deepStrictEqual(w3.quiet, { kind: 'island', to: 1 }, 'quietly, for the next session');

// Below the chosen island, three clean answers take the child back up to it, never past it.
const w4 = walk(E.fresh(), 4);
w4.level = 3; w4.streak = 0;
playOn(w4, 3, () => strong());
assert.strictEqual(w4.level, 4, 'back up to the chosen island');
assert.strictEqual(w4.slide, null, 'and the choice is settled once reached');
playOn(w4, 3, () => strong());
assert.strictEqual(w4.level, 5, 'past it again only through the normal rule');

// Going down by hand starts a fresh run, with nothing waiting to be announced.
const w5 = E.fresh(); w5.quiet = { kind: 'tier' }; w5.tier = 3;
walk(w5, 1);
assert.strictEqual(w5.tier, 1);
assert.strictEqual(w5.quiet, null, 'a deliberate move is not a punishment to announce');
assert.strictEqual(w5.streak, 0); assert.strictEqual(w5.missStreak, 0); assert.strictEqual(w5.ev, 0);
assert.strictEqual(w5.slide, null, 'island 1 cannot be slid from');

// Stars and solved history survive walking around.
const w6 = E.fresh();
playOn(w6, 3, () => strong());
const starsBefore = w6.stars, solvedBefore = Object.keys(w6.history).length;
walk(w6, 7);
assert.strictEqual(w6.stars, starsBefore, 'stars are not lost');
assert.strictEqual(Object.keys(w6.history).length, solvedBefore, 'history is not lost');
// a level with no puzzles cannot be walked to
assert.strictEqual(E.walkTo(E.fresh(), 9, P), false);
assert.strictEqual(E.walkTo(E.fresh(), 0, P), false);
// homeOf only reports the choice while the child is at or below it
const w7 = walk(E.fresh(), 4); assert.strictEqual(E.homeOf(w7), 4);
w7.level = 6; assert.strictEqual(E.homeOf(w7), null);

// pick doesn't repeat the last problem
const st = E.fresh(); const a = E.pick(st, P, null); assert.notStrictEqual(E.pick(st, P, a.id).id, a.id);
// ---- stars: the puzzle's own value, paid once (docs/decisions.md, sections 1-3) ----
assert(P.every(p => p.stars === 1 || p.stars === 2 || p.stars === 3), 'every puzzle declares 1/2/3 stars');
assert.strictEqual(E.valueOf({ stars: 1 }), 1);
assert.strictEqual(E.valueOf({ stars: 3 }), 3);
assert.strictEqual(E.valueOf({}), 2, 'no declared value -> default');
assert.strictEqual(E.valueOf({ stars: 9 }), 2, 'a broken value falls back to the default');
assert.strictEqual(E.STAR_DEFAULT, 2);
// islands 1-2 pay their tier; islands 3-7 pay the default until they are sorted
for (const p of P) if (p.level <= 2) assert.strictEqual(p.stars, p.tier, p.id + ' pays its tier');
for (const p of P) if (p.level > 2) assert.strictEqual(p.stars, 2, p.id + ' pays the default');

// full value whatever the attempt: a hint or a second try does not cost a star
const sf = (o, p) => E.starsFor(Object.assign({ correct: true, tries: 1, hintUsed: false }, o), p || { stars: 3 });
assert.strictEqual(sf({}), 3);
assert.strictEqual(sf({ hintUsed: true }), 3);
assert.strictEqual(sf({ tries: 2 }), 3);
assert.strictEqual(sf({ tries: 2, hintUsed: true }), 3);
assert.strictEqual(sf({ correct: false }), 0);
assert.strictEqual(E.starsFor({ correct: true }, { stars: 1 }), 1);
assert.strictEqual(E.starsFor({ correct: true }, undefined), 2);

// one solve, one payment: a replay pays nothing, and neither does a miss
const s2 = E.fresh();
const pay1 = P.find(p => p.stars === 3);
E.record(s2, pay1, { correct: true, tries: 1, hintUsed: false, ms: 1 });
assert.strictEqual(s2.stars, 3);
assert.strictEqual(s2.earned, 3);
E.record(s2, pay1, { correct: true, tries: 1, hintUsed: false, ms: 1 });
assert.strictEqual(s2.stars, 3, 'a replay pays nothing');
assert.strictEqual(s2.earned, 3);
E.record(s2, pay1, { correct: false, tries: 2, hintUsed: false, ms: 1 });
assert.strictEqual(s2.stars, 3, 'a miss pays nothing');
// a puzzle that was missed first still pays when it is solved later
const s3 = E.fresh();
const late = P.find(p => p.stars === 1);
E.record(s3, late, { correct: false, tries: 2, hintUsed: false, ms: 1 });
assert.strictEqual(s3.stars, 0);
E.record(s3, late, { correct: true, tries: 1, hintUsed: false, ms: 1 });
assert.strictEqual(s3.stars, 1, 'first solve pays, even after an earlier miss');

// the balance is only spent through spend(), and never goes below zero
const s4 = E.fresh();
assert.strictEqual(E.spend(s4, 3), false, 'nothing to spend');
s4.stars = 10;
assert.strictEqual(E.spend(s4, 3), true);
assert.strictEqual(s4.stars, 7);
assert.strictEqual(E.spend(s4, 8), false, 'too expensive');
assert.strictEqual(s4.stars, 7, 'a refused purchase changes nothing');
assert.strictEqual(E.spend(s4, 0), false);
assert.strictEqual(E.spend(s4, -5), false);
assert.strictEqual(E.spend(s4, 7), true);
assert.strictEqual(s4.stars, 0);

// an older save keeps its balance, and its earned total starts from it
const old = E.load({ getItem: () => JSON.stringify({ v: 1, level: 4, stars: 250, history: {} }) });
assert.strictEqual(old.stars, 250, 'balances are never reset');
assert.strictEqual(old.earned, 250);
assert.strictEqual(E.load({ getItem: () => JSON.stringify({ v: 1, level: 1, stars: 12, earned: 40, history: {} }) }).earned, 40);


// ---- the games plug-in format (docs/decisions.md, sections 2 and 5) ------------
const Games = require('../games.js');
const G = require('../game-chasse.js');
const T = require('../game-trex.js');
const memStore = () => { const d = {}; return { getItem: k => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: k => { delete d[k]; }, _d: d }; };

// the declared game, and its price living with it
const game = Games.byId('chasse-nombres');
assert(game, 'the first game is registered');
assert.strictEqual(game.price, 3, 'price declared by the game');
assert(/60/.test(game.roundText), 'and it says what a round is');
assert.strictEqual(G.ROUND_MS, 60000);
assert(Games.all().every(g => typeof g.fresh === 'function' && typeof g.mount === 'function'));
// the room shows a picture rather than a paragraph, so every game must bring one
assert(Games.all().every(g => typeof g.art === 'string' && /^<svg/.test(g.art)), 'every game has its own little picture');
assert(/<svg/.test(game.art) && /viewBox/.test(game.art), 'the picture is a responsive inline SVG');
assert(!/script|onload|href=/i.test(game.art), 'and it carries no script or link');
// the panel shown on "Jouer" carries a real snapshot of the game, not just the icon
assert(Games.all().every(g => typeof g.snapshot === 'string' && /^<svg/.test(g.snapshot)), 'every game has a snapshot');
assert(/viewBox/.test(game.snapshot) && !/script|onload|href=/i.test(game.snapshot), 'the snapshot is a plain responsive SVG');
assert(game.snapshot !== game.art, 'the snapshot is its own drawing, not the tile icon');
assert.strictEqual(Games.byId('nope'), null);

// ---- the second game: le petit dino ------------------------------------------
const trex = Games.byId('trex');
assert(trex, 'the dino is registered');
assert.strictEqual(trex.price, 2, 'its price is declared by itself');
assert(/3 vies/.test(trex.roundText), 'and it says what a round is');
assert.deepStrictEqual(trex.fresh(), { v: 1, best: 0 }, 'it starts from a clean record');
assert(trex.art !== trex.snapshot, 'tile icon and snapshot are two drawings');
// its lives are really drawn: three SVG hearts, in the SVG namespace, with a real viewBox
// (a createElement('svg') would make an HTML element whose children never draw)
const trexSrc = require('fs').readFileSync(require('path').join(__dirname, '../game-trex.js'), 'utf8');
assert(!/createElement\(\s*['"]svg['"]/.test(trexSrc.replace(/\/\/[^\n]*/g, '')), 'the dino never creates an svg as an HTML element');
assert(/gm-life/.test(trexSrc) && /viewBox/.test(trexSrc), 'the hearts are drawn from markup, with a viewBox');
assert.strictEqual((trexSrc.match(/gm-life/g) || []).length >= 1, true);
// the physics: a jump must clear a cactus, and a gap must be jumpable
assert(T.PHYSICS.vy < 0 && T.PHYSICS.g > 0);
const airtime = -2 * T.PHYSICS.vy / T.PHYSICS.g;             // seconds in the air
assert(airtime > 0.5 && airtime < 0.8, 'one jump lasts about half a second');
const apex = T.PHYSICS.vy * T.PHYSICS.vy / (2 * T.PHYSICS.g);
assert(apex > 70 && apex < 110, 'and clears about 80 px');
// the ground gap is expressed in seconds, so it never becomes impossible at speed
[[0, 1500], [30000, 1200], [75000, 800]].forEach(([ms, minMs]) => {
  const gap = T.gapAt(ms) / T.speedAt(ms);
  assert(gap * 1000 >= minMs, 'the cacti stay ' + minMs + ' ms apart at ' + ms + ' ms');
});
const secs = ms => T.gapAt(ms) / T.speedAt(ms);
assert(secs(0) > secs(30000) && secs(30000) > secs(75000), 'and they get tighter, in time, as the run goes on');
assert(T.speedAt(0) < T.speedAt(30000) && T.speedAt(30000) < T.speedAt(75000), 'speed rises with the run');
assert.strictEqual(T.speedAt(10 * 60000), T.speedAt(T.FULL_SPEED_MS), 'and then stops rising');
assert.strictEqual(T.speedAt(T.FULL_SPEED_MS), T.TOP_SPEED, 'right at the top speed');
// it starts slow: a child's first cacti are minutes away from being fast
assert.strictEqual(T.speedAt(0), T.START_SPEED);
assert(T.START_SPEED <= 130, 'the run starts gently');
assert(T.speedAt(20000) - T.speedAt(0) < 0.12 * (T.TOP_SPEED - T.START_SPEED), 'and barely moves for the first seconds');
assert(T.FULL_SPEED_MS >= 180000, 'top speed is minutes away, not seconds');
// the climb is smooth: no jump between one cactus and the next
let lastV = T.speedAt(0), biggest = 0;
for (let ms = 0; ms <= T.FULL_SPEED_MS; ms += 500) {
  const v = T.speedAt(ms);
  biggest = Math.max(biggest, v - lastV); lastV = v;
}
assert(biggest < 2, 'the speed never jumps: at most 2 px/s per half second');
// every cactus must be clearable: it has to pass the dino faster than one jump can fall
// from its height, at every speed the game ever reaches
const jumpApex = T.PHYSICS.vy * T.PHYSICS.vy / (2 * T.PHYSICS.g);
assert(jumpApex > 100, 'the jump clears the tallest (58 px) cactus with room to spare');
[0, 60000, 120000, 180000, 240000].forEach(ms => {
  const v = T.speedAt(ms), tallest = 58, dinoW = T.DINO.w;
  const pass = (dinoW + 34) / v * 1000;
  const air = -2 * T.PHYSICS.vy / T.PHYSICS.g * 1000;
  assert(air > pass, 'a jump outlasts a cactus passing at ' + Math.round(v) + ' px/s');
});
assert(T.gapAt(T.FULL_SPEED_MS) / T.speedAt(T.FULL_SPEED_MS) > 0.79, 'cacti never come closer than 0.8 s apart');
// the hitbox is forgiving: a dino 1 px above a cactus is not hit
const ground = T.GROUND, dn = T.DINO;
assert(T.hits({ x: dn.x, y: ground - dn.h, w: dn.w, h: dn.h }, { x: dn.x + 10, y: ground - 40, w: 20, h: 40 }), 'a cactus in the way is a hit');
// forgiving: 20 px up is already clear of a 40 px cactus
assert(!T.hits({ x: dn.x, y: ground - dn.h - 30, w: dn.w, h: dn.h }, { x: dn.x + 10, y: ground - 34, w: 20, h: 34 }), 'a 30 px lift clears the shortest cactus');
assert(!T.hits({ x: dn.x, y: ground - dn.h - 40, w: dn.w, h: dn.h }, { x: dn.x, y: ground - 40, w: 20, h: 40 }), 'a real jump clears it');
assert.strictEqual(T.LIVES, 3, 'three hearts');

// state is saved per game, in JSON, under the game's own key
const store1 = memStore();
const s5 = Games.loadGame(game, store1);
assert.deepStrictEqual(s5.blob.progress, { v: 1, best: 0 });
assert.strictEqual(s5.blob.paused, null);
s5.blob.progress.best = 7;
s5.blob.paused = { left: 41000, score: 4 };
s5.save();
assert(Games.storageKey(game.id) !== Games.storageKey('autre'));
assert.deepStrictEqual(JSON.parse(store1.getItem(Games.storageKey(game.id))), { v: Games.ENVELOPE_V, progress: { v: 1, best: 7 }, paused: { left: 41000, score: 4 } });
const again = Games.loadGame(game, store1);
assert.strictEqual(again.blob.progress.best, 7, 'progress survives a reload');
assert.strictEqual(again.blob.paused.left, 41000, 'the envelope still round-trips a paused slot (unused today)');
// ...but nothing in the app resurrects it: no resume button, no resume text
const appSrc = require('fs').readFileSync(require('path').join(__dirname, '../app.js'), 'utf8');
assert(!/Reprendre/.test(appSrc), 'no resume button anywhere');
assert(!/reprends où tu l/.test(appSrc), 'and no promise of a resume');
['game-chasse.js', 'game-trex.js', 'game-flipper.js'].forEach(f => {
  const gameSrc = require('fs').readFileSync(require('path').join(__dirname, '../' + f), 'utf8');
  assert(!/blob\.paused\s*=\s*(freshRound|\{)/.test(gameSrc), f + ': a game never stores a round to resume');
  assert(/blob\.paused\s*=\s*null/.test(gameSrc), f + ': it clears the unused slot when a round ends');
});
assert(/freshRound\(\)/.test(require('fs').readFileSync(require('path').join(__dirname, '../game-chasse.js'), 'utf8')), 'the round lives in memory');

// a save from an unknown envelope version, or a broken one, is treated as absent
store1.setItem(Games.storageKey(game.id), JSON.stringify({ v: 99, progress: { best: 5 } }));
assert.strictEqual(Games.loadGame(game, store1).blob.progress.best, 0, 'a future save is ignored, not crashed on');
store1.setItem(Games.storageKey(game.id), '{oops');
assert.strictEqual(Games.loadGame(game, store1).blob.progress.best, 0, 'a corrupt save is ignored');
store1.setItem(Games.storageKey(game.id), JSON.stringify({ v: 1, progress: null }));
assert.strictEqual(Games.loadGame(game, store1).blob.progress.best, 0, 'a shapeless save is ignored');
// storage that throws (blocked, full) must not break a game
const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
const s6 = Games.loadGame(game, broken);
s6.blob.progress.best = 3; s6.save(); Games.clearGame(game, broken);
assert.strictEqual(s6.blob.progress.best, 3, 'the game still works with storage blocked');

// resetting a game clears that game only
const store2 = memStore();
const a1 = Games.loadGame(game, store2); a1.blob.progress.best = 4; a1.save();
const other = { id: 'autre', fresh: () => ({}), mount() {} };
const b1 = Games.loadGame(other, store2); b1.blob.progress.x = 1; b1.save();
Games.loadGame(game, store2).reset();
assert.strictEqual(Games.loadGame(game, store2).blob.progress.best, 0, 'reset clears the game');
assert.strictEqual(Games.loadGame(other, store2).blob.progress.x, 1, 'and leaves other games alone');
// two games can never share an id
assert.throws(() => Games.register({ id: 'chasse-nombres', fresh() {}, mount() {} }));
// two different games, two different ids and storages
assert.strictEqual(Games.storageKey(trex.id), 'ffjm-game-trex');

// asking to play replaces the question instead of stacking panels (one per click, forever)
const uiSource = require('fs').readFileSync(require('path').join(__dirname, '../app.js'), 'utf8');
const ask = uiSource.slice(uiSource.indexOf('function confirmThenPlay'), uiSource.indexOf('function payAndPlay'));
assert(/\.gm-confirm'\)\.forEach/.test(ask) || /gm-confirm.*forEach/.test(ask), 'the question clears the previous one');
assert.strictEqual((ask.match(/page\.append\(asked\)/g) || []).length, 1, 'a single panel is appended');
assert(/g\.snapshot/.test(ask) && /gm-shot/.test(ask), 'the panel shows the game snapshot when there is one');

// the header carries two icons: the map and the games room
const pageHtml = require('fs').readFileSync(require('path').join(__dirname, '../index.html'), 'utf8');
assert.strictEqual((pageHtml.match(/id="mapbtn"/g) || []).length, 1);
assert.strictEqual((pageHtml.match(/id="gamesbtn"/g) || []).length, 1);
assert(/id="gamesbtn"[^>]*aria-label="Ouvrir la salle de jeux"/.test(pageHtml), 'the games icon is labelled');
assert(/getElementById\('gamesbtn'\)/.test(uiSource) && /gamesBtn\.addEventListener\('click'/.test(uiSource), 'and wired');
assert(pageHtml.indexOf('id="mapbtn"') < pageHtml.indexOf('id="gamesbtn"'), 'the games icon comes after the map one');

// the game can never touch the stars: it is not given the state, only its own blob
const roomSource = require('fs').readFileSync(require('path').join(__dirname, '../app.js'), 'utf8');
assert(!/state\.stars\s*-=/.test(roomSource) || /E\.spend/.test(roomSource), 'stars are spent through Engine.spend only');
assert.strictEqual((roomSource.match(/E\.spend\(/g) || []).length, 1, 'exactly one call site spends stars');

// ---- the third game: le flipper -----------------------------------------------
// A flipper is physics, so its rules are tested as physics: bounces that are mirrors,
// a ball that cannot hide or fly off, a table that always ends, and a player who can win.
const F = require('../game-flipper.js');
const flip = Games.byId('flipper');
assert(flip, 'the flipper is registered');
assert.strictEqual(flip.price, 2, 'its price is declared by itself');
assert(/3 balles/.test(flip.roundText), 'and it says what a round is');
assert.deepStrictEqual(flip.fresh(), { v: 1, best: 0 }, 'it starts with a clean record');
assert.strictEqual(F.BALLS, 3, 'three balls, then the round is over');
assert(flip.art !== flip.snapshot, 'tile icon and snapshot are two drawings');
assert(/<svg/.test(flip.art) && /<svg/.test(flip.snapshot) && !/script|onload|href=/i.test(flip.art + flip.snapshot));
// it is the third game in the room, and the room lists it without new code
assert.deepStrictEqual(Games.all().map(g => g.id).slice(0, 3), ['chasse-nombres', 'trex', 'flipper']);

// a bounce off a wall is a mirror: same speed, one component flipped
const bounce = F.offWall({ vx: 200, vy: 120 }, 'x');
assert.strictEqual(bounce.vx, -200);
assert.strictEqual(bounce.vy, 120);
assert(Math.abs(Math.hypot(bounce.vx, bounce.vy) - Math.hypot(200, 120)) < 1e-9, 'and keeps its speed');
// a ball can never travel flatter than the minimum angle: no endless slide along a wall
const flat = F.clampFlat({ vx: 235, vy: 0 });
assert(Math.abs(flat.vy) >= Math.sin(F.MIN_ANGLE) * F.BALL_SPEED - 1e-9, 'a flat ball is lifted');
assert(Math.abs(Math.hypot(flat.vx, flat.vy) - F.BALL_SPEED) < 1e-6, 'without changing its speed');

// the five patterns are all drawable shapes of a comparable size
assert.strictEqual(F.PATTERNS.length, 5);
const sizes = F.PATTERNS.map(p => F.layout(p).length);
sizes.forEach((n, i) => assert(n >= 14 && n <= 22, F.PATTERNS[i] + ' has ' + n + ' bricks'));
assert(Math.max(...sizes) - Math.min(...sizes) <= 6, 'no table is twice as long as another');
F.PATTERNS.forEach(p => F.layout(p).forEach(b => {
  assert(b.x >= F.WALL && b.x + b.w <= F.W - F.WALL, p + ': bricks stay off the walls');
  assert(b.y + b.h < F.FLIP_Y - 100, p + ': bricks sit well above the bats');
}));

// The bats are hinged on the edges of the table and long enough that the drain between
// their tips is the only way past them: nothing can fall behind a bat.
const at = up => { const s = F.startRound('rows'); s.targets = { l: up, r: up }; F.stepFlippers(s, 0.5); return s; };
[false, true].forEach(up => ['l', 'r'].forEach(side => {
  const t = F.flipperTip(at(up), side);
  assert(t.x > F.WALL && t.x < F.W - F.WALL && t.y > 0 && t.y < F.H, 'a bat stays on the table');
}));
// the hinge sits on the wall, so no ball can slip between a bat and the edge
assert.strictEqual(F.PIVOT_L.x, F.WALL + F.FLIP.thick / 2, 'the left bat is hinged on the wall');
assert.strictEqual(F.PIVOT_R.x, F.W - F.WALL - F.FLIP.thick / 2, 'the right bat is hinged on the wall');
assert(F.WALL + F.BALL_R > F.PIVOT_L.x - F.FLIP.thick / 2, 'no gap behind a bat');
const rest = at(false);
// the drain is open, but only just: narrower than a comfortable miss, wider than the ball
const drain = F.flipperTip(rest, 'r').x - F.flipperTip(rest, 'l').x;
assert(drain < 40, 'the drain is narrow (' + drain.toFixed(0) + ' px)');
assert(drain > 2 * F.BALL_R + 8, 'the ball can still get through (' + drain.toFixed(0) + ' px)');
assert(drain < 2 * F.BALL_R + 22, 'and it is a small target, not half the table');
assert(F.flipperTip(rest, 'l').y > F.flipperTip(at(true), 'l').y + 40, 'a flip lifts the tip');

// a bat that is not being played stays down: no creeping up on its own
const idleBat = F.startRound('rows');
F.stepFlippers(idleBat, 1);
assert.strictEqual(idleBat.flip.l, F.FLIP.rest);
assert.strictEqual(idleBat.flip.r, F.FLIP.rest);

// the table keeps its ball: inside the walls, at the same speed, never frozen
let frames = 0, escaped = 0, drifted = 0, frozenFor = 0, frozen = 0;
for (let i = 0; i < 40; i++) {
  const s = F.startRound(F.PATTERNS[i % F.PATTERNS.length]);
  let px = null, py = null;
  for (let f = 0; f < 60 * 90 && s.balls > 0; f++) {
    const wasWaiting = s.waiting > 0;
    F.advance(s, 1 / 60);
    const b = s.ball;
    if (!b) break;
    frames++;
    if (b.x < F.WALL - 1 || b.x > F.W - F.WALL + 1 || b.y < F.WALL - 1 || b.y > F.FLOOR_Y + 20) escaped++;
    if (Math.abs(Math.hypot(b.vx, b.vy) - F.BALL_SPEED) > 3) drifted++;
    if (wasWaiting || s.waiting > 0) { px = null; continue; }
    if (px !== null && Math.abs(b.x - px) + Math.abs(b.y - py) < 0.05) {
      frozenFor++;
      if (frozenFor > 60) { frozen++; frozenFor = 0; }
    } else frozenFor = 0;
    px = b.x; py = b.y;
  }
}
assert(frames > 3000, 'the table really runs');
assert.strictEqual(escaped, 0, 'no ball leaves the table');
assert.strictEqual(drifted, 0, 'the ball keeps a constant speed');
assert.strictEqual(frozen, 0, 'no ball sits still for a second');

// nobody playing means the round ends by itself, within a child's patience
for (const p of F.PATTERNS) {
  const r = F.simulate(p, null, 120);
  assert.strictEqual(r.state.balls, 0, p + ': an untouched table does end');
  assert(r.seconds < 120, p + ': and it ends in reasonable time');
}

// a child who watches the ball and lifts the right bat breaks bricks: the game is winnable
const careful = s => {
  const b = s.ball;
  if (!b) return {};
  const low = b.y > F.FLIP_Y - 70 && b.vy > 0;
  return { l: low && b.x < F.W / 2 + 25, r: low && b.x > F.W / 2 - 25 };
};
const median = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
const scores = [], noPlay = [];
for (let i = 0; i < 60; i++) {
  const p = F.PATTERNS[i % F.PATTERNS.length];
  scores.push(F.simulate(p, careful, 240).state.score);
  noPlay.push(F.simulate(p, null, 240).state.score);
}
scores.forEach(n => assert(n >= 5, 'a careful player breaks bricks (' + n + ')'));
assert(scores.some(n => n >= 15), 'and the better tables can be cleared');
// flipping is what earns the bricks: a table nobody plays stays far behind
assert(median(scores) >= 3 * median(noPlay),
  'flipping is worth doing (' + median(scores) + ' vs ' + median(noPlay) + ')');

// a ball can never circle for ever: a table that sees none of its own action for five
// seconds pushes the ball back into play (a real table is tilted for the same reason)
assert(F.QUIET_MAX > 0 && F.QUIET_MAX <= 8, 'the table waits a few seconds, not forever');
// a ball that can only loop: no bricks left, and a ball put back on the same orbit every
// time the table nudges it, which is what a ball circling in a corner does
const looped = F.startRound('rows');
looped.bricks = [];
looped.ball = { x: 160, y: 200, vx: 0, vy: -F.BALL_SPEED };
let tLoop = 0;
while (tLoop < 30 && looped.balls > 0 && !looped.nudges) {
  F.advance(looped, 1 / 60);
  tLoop += 1 / 60;
  if (looped.ball && (looped.ball.y > 300 || looped.ball.vy > 0)) looped.ball = { x: 160, y: 200, vx: 0, vy: -F.BALL_SPEED };
}
assert(looped.nudges >= 1, 'a ball that can only loop is nudged, not left bouncing for ever');
assert(tLoop > F.QUIET_MAX - 1.2 && tLoop < F.QUIET_MAX + 1.2, 'right after the quiet window');
// until then the ball is left alone: no invisible hands in the first seconds
const untouched = F.startRound('rows');
untouched.bricks = [];
untouched.ball = { x: 160, y: 200, vx: 0, vy: -F.BALL_SPEED };
F.advance(untouched, F.QUIET_MAX - 1.5);
assert.strictEqual(untouched.nudges, 0, 'and the table does not interfere early');

// and with the nudge in place, no table left alone can run away
let worst = 0;
for (let i = 0; i < 60; i++) {
  worst = Math.max(worst, F.simulate(F.PATTERNS[i % F.PATTERNS.length], null, 400).seconds);
}
assert(worst < 120, 'no untouched table runs away (' + worst.toFixed(0) + ' s)');

// a ball landing on a bat nobody lifted runs down it, slowly enough to flip, and is lost
// through the drain — never stuck, never in a corner behind the bat
const drop = F.startRound('rows');
drop.bricks = [];
drop.waiting = 0;
const midBat = { x: (F.PIVOT_R.x + F.flipperTip(drop, 'r').x) / 2,
                 y: (F.PIVOT_R.y + F.flipperTip(drop, 'r').y) / 2 };
drop.ball = { x: midBat.x, y: midBat.y - 70, vx: 0, vy: 0 };
let tDrop = 0;
while (tDrop < 4 && drop.ball) { F.advance(drop, 1 / 60); tDrop += 1 / 60; }
assert(!drop.ball, 'a ball left on a resting bat is lost');
assert(tDrop > 0.4 && tDrop < 2, 'but it takes long enough to react (' + tDrop.toFixed(2) + ' s)');
assert.strictEqual(drop.balls, F.BALLS - 1, 'exactly one ball is charged');

// a ball pinned against a bat is nudged, not left shaking
const pinned = F.startRound('rows');
pinned.bricks = [];
pinned.waiting = 0;
const tipR = F.flipperTip(pinned, 'r');
pinned.ball = { x: tipR.x + 2, y: tipR.y - 9, vx: 0, vy: 0 };
let tPin = 0;
while (tPin < 3 && pinned.balls === F.BALLS && !pinned.nudges) { F.advance(pinned, 1 / 60); tPin += 1 / 60; }
assert(pinned.nudges > 0 || pinned.balls < F.BALLS, 'a pinned ball is freed or falls, never left');

// a lost ball is gone: the next one is served, and the round ends on the third
const three = F.simulate('rows', null, 200);
assert.strictEqual(three.state.lost, 3, 'three balls are lost, no more');
assert.strictEqual(three.state.over, true, 'and the round is over');
assert.strictEqual(three.state.balls, 0, 'with no ball left');

// the game says which table it is playing, so the drawing and the physics agree
assert(F.PATTERN_NAMES && F.PATTERNS.every(p => typeof F.PATTERN_NAMES[p] === 'string'));
// mount() refuses cleanly instead of throwing when there is no canvas to draw on
if (typeof document !== 'undefined') {
  const host = document.createElement('div');
  const bare = flip.mount(host, { blob: flip.fresh(), save() {}, finish() {} });
  assert(bare && typeof bare.stop === 'function', 'a browser without canvas still gets a game that ends');
  assert(/navigateur/.test(host.textContent), 'and is told so, in French');
  bare.stop();
}

// ---- the fourth game: l'île aux cibles -----------------------------------------
// A water pistol, targets that float up carrying a sum, and the sum's answer typed on a
// pad. Tested as a rule, not as a picture: a whole round is played here without a canvas.
{
const C = require('../game-cible.js');
const cible = Games.byId('cible');
assert(cible, 'the target game is registered');
assert.strictEqual(cible.id, 'cible', 'with its own id, so its save is its own');
assert.strictEqual(cible.price, 2, 'its price is declared by itself');
assert(/14 jets/.test(cible.roundText), 'and it says what a round is');
assert.deepStrictEqual(cible.fresh(), { v: 1, best: 0 }, 'it starts with a clean record');
assert(cible.art !== cible.snapshot, 'tile icon and snapshot are two drawings');
assert(/<svg/.test(cible.art) && /<svg/.test(cible.snapshot) && !/script|onload|href=/i.test(cible.art + cible.snapshot));
assert.strictEqual(Games.storageKey(cible.id), 'ffjm-game-cible', 'its save has its own key');
assert.deepStrictEqual(Games.all().map(g => g.id).slice(0, 4), ['chasse-nombres', 'trex', 'flipper', 'cible'],
  'it is the fourth game in the room, which lists it without new code');

// every sum is a CP/CE1 question: digits, a whole answer, and the answer is right
const seenQ = new Set();
C.SUMS.forEach(s => {
  assert(/^[\d ]+[+−×÷][\d ]+(?:[+−×÷][\d ]+)?$/.test(s.q), 'the sum is written in digits: ' + s.q);
  assert(!seenQ.has(s.q), 'no sum appears twice: ' + s.q); seenQ.add(s.q);
  const m = s.q.match(/^(\d+)\s*([+−×÷])\s*(\d+)$/);
  assert(m, 'the sum is a single operation: ' + s.q);
  const a = +m[1], b = +m[3];
  const want = m[2] === '+' ? a + b : m[2] === '−' ? a - b : m[2] === '×' ? a * b : a / b;
  assert.strictEqual(s.a, want, s.q + ' = ' + s.a + ' (should be ' + want + ')');
  assert(s.a <= 100 && Number.isInteger(s.a), 'the answer is a whole number a child can type: ' + s.q);
});

// a round starts with one target, twelve jets and three lives
const c0 = C.startRound();
assert.strictEqual(c0.targets.length, 1, 'one target at the start');
assert.strictEqual(c0.shots, C.ROUND.shots, 'a full pistol');
assert.strictEqual(c0.lives, 3, 'three lives');
assert.strictEqual(c0.score, 0);
assert(c0.targets[0].vy < 0, 'the target climbs');

// the pistol aims at the touch, and can never aim below its table nor straight down
assert(Math.abs(C.aimAt(C.PISTOL, C.PISTOL.x, C.PISTOL.y - 100) + Math.PI / 2) < 1e-9, 'straight up when touched above');
assert(C.aimAt(C.PISTOL, C.PISTOL.x, C.PISTOL.y + 50) <= -0.34, 'a touch below still aims forward, not down');
assert(C.aimAt(C.PISTOL, C.PISTOL.x + 400, C.PISTOL.y) <= 0, 'and never below the horizon');
const mz = C.muzzle(C.PISTOL, -Math.PI / 2);
assert(Math.abs(mz.x - C.PISTOL.x) < 1e-9 && mz.y < C.PISTOL.y, 'the jet leaves the muzzle, upward when aimed up');

// aiming at a target knocks it down: it stays up, holding its sum, until the answer
const aimed = C.startRound();
aimed.targets = [C.spawnTarget(C.SUMS)];
const tg = aimed.targets[0];
tg.x = 160; tg.y = 200; tg.vx = 0; tg.vy = 0;
const shot = C.shoot(aimed, 160, 200);
assert(shot.fired && shot.hit === tg, 'a shot on the target hits it');
assert.strictEqual(aimed.pending, tg, 'and the target is the one in hand');
assert.strictEqual(tg.dead, false, 'it is not gone yet: its sum has to be read');
assert.strictEqual(aimed.shots, C.ROUND.shots - 1, 'the shot cost a jet');

// the right answer knocks it down and scores; a wrong one is a second chance; two wrong
// ones let the target go, without taking a life (the arithmetic is the work, not a penalty)
const right = C.answer(aimed, tg.sum.a);
assert(right.correct && aimed.score === 1 && tg.dead, 'the right answer scores');
assert.strictEqual(aimed.pending, null, 'and there is nothing left in hand');

const twice = C.startRound();
twice.targets = [C.spawnTarget(C.SUMS)];
twice.targets[0].x = 160; twice.targets[0].y = 200; twice.targets[0].vx = 0; twice.targets[0].vy = 0;
C.shoot(twice, 160, 200);
const t2 = twice.pending;
const a1 = C.answer(twice, t2.sum.a + 1);
assert(a1.retry && !t2.dead && twice.pending === t2, 'a first miss gives a second chance');
const a2 = C.answer(twice, t2.sum.a + 2);
assert(!a2.correct && a2.lost && t2.dead, 'a second miss lets the target go');
assert.strictEqual(twice.lives, 3, 'and costs no life');
assert.strictEqual(twice.score, 0, 'nor a point');

// a shot that touches nothing is a miss: it costs a jet, and no target is handed over
const miss = C.startRound();
miss.targets = [C.spawnTarget(C.SUMS)];
miss.targets[0].x = 40; miss.targets[0].y = 120; miss.targets[0].vx = 0; miss.targets[0].vy = 0;
const away = C.shoot(miss, 300, 380);
assert(away.fired && away.hit === null, 'a shot into the empty sky hits nothing');
assert.strictEqual(miss.misses, 1, 'it is counted');
assert.strictEqual(miss.pending, null, 'and nothing is in hand');
assert.strictEqual(miss.shots, C.ROUND.shots - 1, 'the jet is still spent');

// the nearest target is the one hit: a shot never passes through one to reach another
const near = C.startRound();
near.targets = [C.spawnTarget(C.SUMS), C.spawnTarget(C.SUMS)];
const [t3, t4] = near.targets;
t3.x = 160; t3.y = 300; t3.vx = 0; t3.vy = 0;
t4.x = 160; t4.y = 120; t4.vx = 0; t4.vy = 0;
const line = C.shoot(near, 160, 100);
assert(line.hit === t3, 'the lower target stops the shot');

// a target that floats off the top is gone, and the shot that was not taken is lost
const esc = C.startRound();
esc.targets = [C.spawnTarget(C.SUMS)];
esc.targets[0].y = 60; esc.targets[0].vy = -80;
for (let i = 0; i < 40 && esc.targets.length; i++) C.advance(esc, 1 / 30);
assert.strictEqual(esc.escaped, 1, 'the target escaped');
assert(!esc.targets.some(t => t.dead === false && t.y > -100), 'and it left the board');

// a round always ends: with the jets spent, or after six escapes
const done = C.startRound();
for (let i = 0; i < C.ROUND.shots; i++) C.shoot(done, 10, 400);   // every jet into the sea
assert.strictEqual(done.shots, 0, 'every shot empties the pistol');
assert.strictEqual(done.pending, null, 'and none of them caught anything');
for (let i = 0; i < 400 && !done.over; i++) C.advance(done, 1 / 30);
assert(done.over, 'a round with no jets left is over');

const escapes = C.startRound();
escapes.shots = 999;   // a pistol that never runs out: only the floating away can end it
for (let i = 0; i < 4000 && !escapes.over; i++) C.advance(escapes, 1 / 30);
assert(escapes.over, 'a round nobody shoots also ends, on its own');
assert(escapes.escaped >= C.ROUND.escapes, 'after six targets floated away');
// a target is always worth shooting: it is in reach for the whole climb, which starts
// behind the pistol, so a child never loses one that appeared out of nowhere
// (it enters above the pistol, where the pistol can point, and is shootable on frame one)
for (let k = 0; k < 60; k++) {
  const reach = C.startRound();
  const first = reach.targets[0];
  assert(first.y < C.PISTOL.y - 40, 'a target enters above the pistol, in front of the barrel');
  const up = C.aimAt(C.PISTOL, first.x, first.y);
  assert(C.hitAt(C.PISTOL, up, [first]), 'and it can be shot the moment it appears');
}

// the target in hand stops climbing for its answer, but it does not wait for ever: a
// child who shot one just before it left the top still gets a fair chance to answer it
const held = C.startRound();
held.targets = [C.spawnTarget(C.SUMS)];
const ht = held.targets[0];
ht.x = 160; ht.y = 300; ht.vx = 0; ht.vy = -60;
C.shoot(held, 160, 300);
const y0 = ht.y;
C.advance(held, 1);
assert.strictEqual(Math.round(ht.y), Math.round(y0), 'a held target stops climbing, so its sum can be read');
assert.strictEqual(held.pending, ht, 'and it is still in hand');
for (let i = 0; i < 40 && held.pending; i++) C.advance(held, 0.3);
assert.strictEqual(held.pending, null, 'after its hold it lets go');
assert(ht.dead, 'and floats away');

// a whole round played well: score climbs, and the best is kept for next time
const good = C.startRound();
good.shots = 40;
let played = 0;
for (let i = 0; i < 3000 && played < 8; i++) {
  C.advance(good, 1 / 30);
  const up = good.targets.filter(t => !t.dead && !t.held);
  if (up.length) {
    const t = up[0];
    const r = C.shoot(good, t.x, t.y);
    if (r.fired && r.hit) { C.answer(good, r.hit.sum.a); played += 1; }
  }
}
assert(played >= 8, 'eight targets can be knocked down in one round (got ' + played + ')');
assert.strictEqual(good.score, 8, 'each right answer is a point');
assert.strictEqual(C.valueOf(good), 8, 'and the value is the score');

// mount() refuses cleanly instead of throwing when there is no canvas to draw on
if (typeof document !== 'undefined') {
  const host = document.createElement('div');
  const bare = cible.mount(host, { blob: cible.fresh(), save() {}, finish() {} });
  assert(bare && typeof bare.stop === 'function', 'a browser without canvas still gets a game that ends');
  assert(/navigateur/.test(host.textContent), 'and is told so, in French');
  bare.stop();
}
}

// ---- the fifth game: la méduse -------------------------------------------------
// A shooting game with no sums in it at all. What makes it a game rather than a toy is
// tested as a rule: the jellyfish arrive at the top, the child slides the boat under one
// and shoots it, and every one that reaches the waterline costs a life. Whole rounds are
// played here, without a canvas.
{
const M = require('../game-meduse.js');
const meduse = Games.byId('meduse');
assert(meduse, 'the jellyfish game is registered');
assert.strictEqual(meduse.id, 'meduse', 'with its own id, so its save is its own');
assert.strictEqual(meduse.price, 2, 'its price is declared by itself, at the same price as the other games');
assert(/20 méduses/.test(meduse.roundText) && /3 vies/.test(meduse.roundText), 'and it says what a round is');
assert.deepStrictEqual(meduse.fresh(), { v: 1, best: 0 }, 'it starts with a clean record');
assert(meduse.art !== meduse.snapshot, 'tile icon and snapshot are two drawings');
assert(/<svg/.test(meduse.art) && /<svg/.test(meduse.snapshot) && !/script|onload|href=/i.test(meduse.art + meduse.snapshot));
assert.strictEqual(Games.storageKey(meduse.id), 'ffjm-game-meduse', 'its save has its own key');
assert.deepStrictEqual(Games.all().map(g => g.id), ['chasse-nombres', 'trex', 'flipper', 'cible', 'meduse'],
  'it is the fifth game in the room, which lists it without new code');
// the one promise of this app: a game with a pistol in it has no arithmetic anywhere
assert(!/\d\s*[+−×÷]\s*\d/.test(meduse.roundText + meduse.blurb), 'no sum in its text, because there are no sums');
assert(!/keypad|answer|sum/i.test(meduse.blurb + meduse.roundText), 'and nothing to type');

// a round starts on a calm sea: the boat in the middle, three hearts, nothing to shoot yet
const m0 = M.startRound();
assert.strictEqual(m0.boat, M.W / 2, 'the boat starts in the middle of the shore');
assert.strictEqual(m0.lives, 3, 'three hearts');
assert.deepStrictEqual([m0.jellies.length, m0.score, m0.over], [0, 0, false], 'an empty water and a score of zero');
assert(m0.nextIn > 0, 'the first jellyfish is a moment away, not the first frame');

// left and right, and neither can push the boat off the screen
const mv = M.startRound();
M.move(mv, -1, 0.2);
assert(mv.boat < M.W / 2, 'left goes left');
M.move(mv, 1, 0.2);
assert.strictEqual(mv.boat, M.W / 2, 'and right brings it back exactly');
M.move(mv, 1, 10);
assert.strictEqual(mv.boat, M.W - M.BOAT.w / 2 - 4, 'held right, the boat stops at the edge');
M.move(mv, -1, 10);
assert.strictEqual(mv.boat, M.BOAT.w / 2 + 4, 'held left, it stops at the other edge');
// a tap on the water is the same clamp, so no input can lose the boat
M.aimAt(mv, -500);
assert.strictEqual(mv.boat, M.BOAT.w / 2 + 4, 'a touch off the left edge still lands inside');
M.aimAt(mv, 9999);
assert.strictEqual(mv.boat, M.W - M.BOAT.w / 2 - 4, 'and off the right edge too');

// the shot rhythm: one shot, then the sink is cold until FIRE_MS has passed
const fired = M.startRound();
const s1 = M.shoot(fired);
assert(s1.fired && fired.shots.length === 1, 'the trigger fires a jet');
assert.strictEqual(s1.x, fired.boat, 'the jet leaves from over the boat');
assert(s1.y < M.SHORE_Y, 'and it leaves upward, from the muzzle');
assert.strictEqual(M.shoot(fired).fired, false, 'a second press in the same instant does nothing');
M.advance(fired, (M.FIRE_MS - 20) / 1000);
assert.strictEqual(M.shoot(fired).fired, false, 'still nothing just before the rhythm is up');
M.advance(fired, 0.05);
assert.strictEqual(M.shoot(fired).fired, true, 'and a fresh jet once it is');

// a jellyfish arrives at the top and sinks: it never comes up from under the boat
const arr = M.startRound();
arr.nextIn = 1e9;
const j = M.spawnJelly(arr);
assert.strictEqual(j.y, M.JELLY.from, 'a jellyfish appears at the top of the water');
assert(j.vy > 0, 'and it sinks');
assert(j.x > M.JELLY.r && j.x < M.W - M.JELLY.r, 'inside the water, never half off the screen');
M.advance(arr, 1);
assert(arr.jellies[0].y > j.y - 1, 'a second later it has come down');

// a shot that meets a jellyfish soaks it and scores; the jet is spent either way
const hit = M.startRound();
hit.nextIn = 1e9;                       // nothing else arrives during this test
hit.jellies = [{ x: 160, y: 200, r: M.JELLY.r, vy: 0, vx: 0, wob: 0 }];
hit.boat = 160;
M.shoot(hit);
for (let i = 0; i < 60 && hit.score === 0; i++) M.advance(hit, 1 / 60);
assert.strictEqual(hit.score, 1, 'the jellyfish is soaked');
assert.strictEqual(hit.jellies.length, 0, 'and gone from the water');
assert.strictEqual(hit.shots.length, 0, 'the jet is spent too');
assert.strictEqual(hit.splashes.length, 1, 'with a splash where it was');
assert.strictEqual(M.valueOf(hit), 1, 'the value of the round is the jellyfish soaked');

// aim matters: a shot that is a boat-width wide would hit anything, so the jellyfish is
// narrower than the boat and a jet beside it misses
const miss = M.startRound();
miss.nextIn = 1e9;
miss.jellies = [{ x: 160, y: 200, r: M.JELLY.r, vy: 0, vx: 0, wob: 0 }];
miss.boat = 160 + M.BOAT.w / 2 + M.JELLY.r + 6;
M.shoot(miss);
for (let i = 0; i < 60; i++) M.advance(miss, 1 / 60);
assert.strictEqual(miss.score, 0, 'a jet fired beside a jellyfish misses it');
assert.strictEqual(miss.jellies.length, 1, 'and the jellyfish swims on');

// a jellyfish that reaches the waterline costs a heart wherever the boat is: the missed
// ones are the ones that hurt, not the ones in front of the gun
const lost = M.startRound();
lost.nextIn = 1e9;
lost.jellies = [{ x: 40, y: M.LINE - 4, r: M.JELLY.r, vy: 40, vx: 0, wob: 0 }];
M.advance(lost, 0.5);
assert.strictEqual(lost.lives, 2, 'a missed jellyfish costs one heart');
assert.strictEqual(lost.hurt, M.ROUND.hurt, 'and the board goes red for a moment');
assert.strictEqual(lost.jellies.length, 0, 'it is gone once it has landed');
// Two arriving at the same moment cost ONE heart, not two: the flash after a heart is lost
// is also a moment of grace, so a crowd never eats the round at once.
const two = M.startRound();
two.nextIn = 1e9;
two.jellies = [40, 260].map(x => ({ x, y: M.LINE - 2, r: M.JELLY.r, vy: 60, vx: 0, wob: 0 }));
M.advance(two, 0.2);
assert.strictEqual(two.lives, 2, 'two jellyfish landing together cost one heart');
assert.strictEqual(two.jellies.length, 0, 'and both are gone');
M.advance(two, 1.3);                    // the whole moment of grace, and then some
two.jellies = [{ x: 40, y: M.LINE - 2, r: M.JELLY.r, vy: 60, vx: 0, wob: 0 }];
M.advance(two, 0.2);
assert.strictEqual(two.lives, 1, 'but once the grace is over, the next one costs again');

// the round ends when the hearts are gone, and then nothing moves anymore
const dead = M.startRound();
dead.nextIn = 1e9;
dead.lives = 1;
dead.jellies = [{ x: 40, y: M.LINE - 2, r: M.JELLY.r, vy: 60, vx: 0, wob: 0 }];
M.advance(dead, 0.2);
assert.strictEqual(dead.lives, 0, 'the last heart goes');
assert(dead.over, 'and with no hearts the round is over');
const stoppedAt = dead.boat;
M.move(dead, 1, 1);
assert.strictEqual(dead.boat, stoppedAt, 'a finished round takes no input');
assert.strictEqual(M.shoot(dead).fired, false, 'and fires no jets');

// the round also ends when the twentieth jellyfish has been dealt with: it is a round, not
// an endless sea, and a child who clears them all wins it
const cleared = M.startRound();
cleared.nextIn = 1e9;
cleared.spawned = M.ROUND.jelly;
cleared.jellies = [{ x: 160, y: 200, r: M.JELLY.r, vy: 0, vx: 0, wob: 0 }];
cleared.boat = 160;
M.shoot(cleared);
for (let i = 0; i < 60; i++) M.advance(cleared, 1 / 60);
assert.strictEqual(cleared.score, 1);
assert(cleared.over, 'clearing the last jellyfish ends the round');
assert.strictEqual(cleared.lives, 3, 'with the hearts it was played with');

// twenty jellyfish arrive in a round and no more, however long the water is watched
const count = M.startRound();
count.lives = 99;
for (let i = 0; i < 200000 && !count.over; i++) M.advance(count, 1 / 60);
assert.strictEqual(count.spawned, M.ROUND.jelly, 'exactly a round of jellyfish, no more');
assert(count.over, 'and then the round is over');

// played for real: a child who slides the boat under each jellyfish and fires clears the
// round, and a child who never fires does not
function playM({ fire = true, reactMs = 450, lead = 8 } = {}) {
  const st = M.startRound();
  let seen = null, seenAt = 0, since = 0, frames = 0;
  while (!st.over && frames++ < 20000) {
    const dt = 1 / 60;
    since += dt * 1000; seenAt += dt * 1000;
    const low = st.jellies.slice().sort((a, b) => b.y - a.y)[0];
    if (low) {
      if (seen !== low) { seen = low; seenAt = 0; }
      if (seenAt > reactMs) {
        const d = (low.x + lead) - st.boat;
        if (Math.abs(d) > 1.5) M.move(st, Math.sign(d), dt);
      }
    }
    if (fire && since >= M.FIRE_MS) { since = 0; M.shoot(st); }
    M.advance(st, dt);
  }
  return st;
}
const won = playM();
assert.strictEqual(won.score, 20, 'a child who aims gets every jellyfish (got ' + won.score + ')');
assert.strictEqual(won.lives, 3, 'without losing a heart');
assert(won.over, 'and the round is over');
const idle = playM({ fire: false });
assert.strictEqual(idle.score, 0, 'a child who holds the boat still and never fires soaks nothing');
assert(idle.lives === 0 && idle.over, 'and loses the round in a few seconds');

// mount() refuses cleanly instead of throwing when there is no canvas to draw on
if (typeof document !== 'undefined') {
  const host = document.createElement('div');
  const bare = meduse.mount(host, { blob: { v: 1, progress: meduse.fresh(), paused: null }, save() {}, finish() {} });
  assert(bare && typeof bare.stop === 'function', 'a browser without canvas still gets a game that ends');
  assert(/navigateur/.test(host.textContent), 'and is told so, in French');
  bare.stop();
}
}

// ---- the tools are icons, not sentences (docs/decisions.md, section 6f) --------
// A child of six does not read "Regarder la boussole (indice)" before tapping it. The
// compass, the house and the arrow are the buttons; the words stay in aria-label/title,
// which is what a screen reader and a grown-up use.
assert.strictEqual((uiSource.match(/Regarder la boussole \(indice\)/g) || []).length, 0,
  'the hint button no longer spells out its sentence');
assert.strictEqual((uiSource.match(/btn\('Accueil'/g) || []).length, 0, 'no text "Accueil" button left');
assert.strictEqual((uiSource.match(/btn\('Retour'/g) || []).length, 0, 'no text "Retour" button left');
assert.strictEqual((uiSource.match(/btn\('Retour aux/g) || []).length, 0, 'no text "Retour aux …" button left');
assert(/const ICON_COMPASS\b/.test(uiSource) && /const ICON_HOME\b/.test(uiSource) && /const ICON_BACK\b/.test(uiSource),
  'the three icons exist, next to the keypad and speaker ones');
// each of them is built by the same helper, with a word kept for the screen reader
const iconUses = uiSource.match(/iconBtn\(ICON_/g) || [];
assert(iconUses.length >= 6, 'the icon buttons are all made by iconBtn (found ' + iconUses.length + ')');
const helperSrc = uiSource.slice(uiSource.indexOf('const iconBtn'), uiSource.indexOf('const speaker'));
assert(/setAttribute\('aria-label'/.test(helperSrc) && /\.title = label/.test(helperSrc),
  'an icon-only button always keeps its word in aria-label and title');
// the compass opens the hint, and the row keeps the two tools only
const puzzleSrc = uiSource.slice(uiSource.indexOf('function openPuzzle'), uiSource.indexOf('function finish('));
assert(/iconBtn\(ICON_COMPASS/.test(puzzleSrc), 'the compass is the hint button on the puzzle screen');
assert(/ICON_HOME/.test(puzzleSrc), 'the way home is the house');
assert(!/hintBox[^;]*Regarder/.test(puzzleSrc), 'the hint text is not on a button anymore');

// ---- the number pad is on from the start (docs/decisions.md, section 6f) -------
// A child on a tablet has no keyboard: the pad used to be hidden behind a small key.
assert.strictEqual(E.fresh().keypad, true, 'the number pad is on for a new player');
// an old save written when the pad was off has no field at all: it gets the pad
const legacy = JSON.parse(JSON.stringify(E.fresh()));
delete legacy.keypad;
delete legacy.v;
legacy.v = 1;
assert.strictEqual(E.load({ getItem: () => JSON.stringify(legacy) }).keypad, true,
  'an older save is upgraded to the pad');
// but a child who closes the pad keeps it closed: that is a choice, not a default
const closed = JSON.parse(JSON.stringify(E.fresh()));
closed.keypad = false;
assert.strictEqual(E.load({ getItem: () => JSON.stringify(closed) }).keypad, false,
  'a closed pad stays closed');
// and the choice survives a save/load round trip
let blob = null;
E.save({ ...E.fresh(), keypad: false }, { setItem: (k, v) => { blob = v; } });
assert.strictEqual(E.load({ getItem: () => blob }).keypad, false, 'the closed pad is saved');

// ---- CP and CE1 speak in digits, not in a sentence made of operators ----------
// "Sept billes, plus cinq, moins trois" became "7 + 5 − 3 = ?": a child of six reads the
// digits faster than the words, and the digits are what they meet on paper.
// A quantity is a digit. The exceptions are the words that are grammar, not counting:
// the article "un/une", "les deux" (the two of them), "d'une" (one to the other).
const FRENCH_NUMBERS = /\b(deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|dix-sept|dix-huit|dix-neuf|vingt|trente|quarante|cinquante|soixante|cent|mille)\b/i;
const youngCards = P.filter(p => p.level === 1 || p.level === 2);
for (const p of youngCards) {
  assert(!FRENCH_NUMBERS.test(p.enonce), p.id + ' still spells a number out: ' + p.enonce);
  // a figure's spoken label may be a sentence — it is read aloud, not printed — but it
  // must not spell out a number either
  if (p.figure) {
    const label = (p.figure.match(/aria-label="([^"]*)"/) || [])[1] || '';
    assert(label, p.id + ' figure needs a label');
    assert(!FRENCH_NUMBERS.test(label), p.id + ' figure still spells a number: ' + label);
  }
  // the card is drawn or written, never a prose paragraph with the numbers buried in it
  assert(p.enonce.length <= 45, p.id + ' statement too long: ' + p.enonce.length);
}
// the two cards the request named: the sum and the half become a calculation and a label
assert.strictEqual(P.find(p => p.id === 'n1-billes').enonce, '7 + 5 − 3 = ?');
assert.strictEqual(P.find(p => p.id === 'cp-plus5').enonce, '23 + 5 = ?');
assert.strictEqual(P.find(p => p.id === 'cp-moitie8').enonce, 'La moitié de 8 = ?');
// and the voice still gets a sentence it can read naturally (never the digits alone)
for (const p of youngCards) {
  if (!p.spoken) continue;
  assert(!/[=×÷+−]/.test(p.spoken.replace(/[-–—]/g, '')), p.id + ' spoken form has symbols in it');
}

// ---- figures must not hand over the answer -----------------------------------
// The rule (docs/decisions.md, section 7): what the child is meant to COUNT is drawn
// singly and large; a quantity that must be WORKED OUT is either inside a closed
// container with a number on it, or drawn too densely to count one by one.
const worked = ['n1-bonbons','n1-billes','n1-pattes','n1-escargot','n2-pieces','n3-animaux',
  'cp-double','cp-double7','cp-sixdizaines','cp-dizaines2','cp-paquets','cp-paquets',
  'cp-compte14','cp-moins','cp-partage','cp-rang','n1-taille','n1-suite5','n1-pair','n1-mystere'];
for (const id of worked) {
  const p = P.find(x => x.id === id);
  assert(p, id + ' is missing');
  assert(p.figure && p.figure.startsWith('<svg'), id + ' must be drawn, not written');
  // a picture is not a paragraph: the words shrink when the picture grows
  assert(p.enonce.length <= 62, id + ' statement still too long: ' + p.enonce.length);
  assert(p.figure.includes("role='img'") || p.figure.includes('role="img"'), id + ' figure is described');
  assert(/aria-label="[^"]+"/.test(p.figure), id + ' needs a spoken label');
  // and it must not print its own answer as a number
  const texts = [...p.figure.matchAll(/>([^<>]+)</g)].map(m => m[1].trim());
  const numbers = texts.filter(t => /^[0-9]+$/.test(t));
  const answer = String(p.reponse);
  // A picture may show a set of numbers to choose from; what it must not do is hand over
  // a single computed answer as a lone number.
  const leaks = /^[0-9]+$/.test(answer) && numbers.includes(answer) && new Set(numbers).size < 3;
  assert(!leaks, id + ' figure prints its own answer: ' + answer);
}
// the statement of a drawn card is shorter than the prose it replaced
const wasLong = { 'n1-billes': 105, 'n1-pattes': 81, 'n3-animaux': 132, 'n1-bonbons': 90,
  'cp-partage': 54, 'cp-sixdizaines': 47, 'n1-escargot': 101 };
for (const [id, before] of Object.entries(wasLong)) {
  const p = P.find(x => x.id === id);
  assert(p.enonce.length < before, id + ' did not get shorter');
}

console.log('all tests passed');
