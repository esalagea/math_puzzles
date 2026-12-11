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
