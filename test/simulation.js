// Vérifie les cartes et les règles, puis fait jouer des parties complètes à des robots.
import assert from 'node:assert';
import { creerCarte, CARTES } from '../public/carte.js';
import * as G from '../public/jeu.js';
const S = t => t.reduce((a, b) => a + b, 0);
for (const type of Object.keys(CARTES)) for (const n of [4, 6]) { let max = 0; for (let i = 0; i < 60; i++) { const t = performance.now(), c = creerCarte(type, n, i * 1231); max = Math.max(max, performance.now() - t); assert.equal(c.iles.length, n > 4 ? 30 : 19); assert(c.som.every(s => s.v.length >= 2 && s.v.length <= 3)); assert(c.iles.every(t => (t.n > 0) === (t.r !== 5))); const vus = new Set([0]); for (const a of vus) c.som[a].v.forEach(b => vus.add(b)); assert.equal(vus.size, c.som.length); } console.log(type, n, 'joueurs : carte au plus en', Math.round(max), 'ms'); }
const neuve = (n = 3) => { const g = G.nouvellePartie(); for (let i = 0; i < n; i++) G.nouveauJoueur(g, { nom: 'J' + i, jeton: String(i).repeat(20) }); assert(G.agir(g, 0, { t: 'lancer' }), 'carte obligatoire'); G.agir(g, 0, { t: 'monde', v: 'nuee' }); assert.equal(G.agir(g, 0, { t: 'lancer' }), null); return g; };
const installer = g => { while (g.etape === 'pose') assert.equal(G.jouerBot(g), null); };
{ const g = neuve(), k = g.tour; const s = 0; assert.equal(G.agir(g, k, { t: 'refuge', s }), null); assert(G.agir(g, k, { t: 'refuge', s: 5 })); assert(G.agir(g, k, { t: 'pont', e: g.carte.ar.findIndex(a => a.a !== 0 && a.b !== 0) })); assert.equal(G.agir(g, k, { t: 'pont', e: g.carte.som[0].a[0] }), null); assert(G.agir(g, g.tour, { t: 'refuge', s: g.carte.som[0].v[0] }), 'règle de distance'); }
{ const g = neuve(); installer(g); const k = g.tour, p = g.joueurs[k], j = (k + 1) % 3, q = g.joueurs[j]; assert(G.agir(g, k, { t: 'fin' })); assert(G.agir(g, j, { t: 'lancer' })); g.etape = 'jouer';
  p.res = [4, 0, 0, 0, 0]; const t = G.taux(g, k, 0); assert.equal(G.agir(g, k, { t: 'banque', d: 0, v: 1 }), null); assert.deepEqual(p.res, [4 - t, 1, 0, 0, 0]);
  p.res = [2, 0, 0, 0, 0]; q.res = [0, 0, 3, 0, 0]; assert.equal(G.agir(g, k, { t: 'offre', d: [1, 0, 0, 0, 0], v: [0, 0, 1, 0, 0] }), null); assert(G.agir(g, k, { t: 'conclure', j })); assert.equal(G.agir(g, j, { t: 'repondre', ok: true }), null); assert.equal(G.agir(g, k, { t: 'conclure', j }), null); assert.deepEqual([p.res, q.res], [[1, 0, 1, 0, 0], [1, 0, 2, 0, 0]]);
  p.res = [0, 0, 1, 1, 1]; g.pioche.push('garde'); assert.equal(G.agir(g, k, { t: 'invention' }), null); assert(G.agir(g, k, { t: 'inventer', i: 0 }), 'pas le tour même'); delete p.inv[0].neuf; assert.equal(G.agir(g, k, { t: 'inventer', i: 0 }), null); assert.equal(g.etape, 'orage'); assert(G.agir(g, k, { t: 'orage', i: g.orage }));
  g.etape = 'defausse'; g.doit = { [j]: 2 }; q.res = [1, 1, 3, 3, 0]; assert(G.agir(g, j, { t: 'defausser', r: [2, 0, 0, 0, 0] })); assert.equal(G.agir(g, j, { t: 'defausser', r: [0, 0, 1, 1, 0] }), null); assert.equal(g.etape, 'orage');
  const v = G.vue(g, j), s = JSON.stringify(v); assert(!s.includes('jeton')); assert.equal(typeof v.joueurs[k].res, 'number'); assert.equal(typeof v.pioche, 'number'); }
{ const g = neuve(2); g.bat.fill(null); g.ponts.fill(-1); const c = [0]; const E = []; while (E.length < 6) { const s = c.at(-1), e = g.carte.som[s].a.find(e => { const u = g.carte.ar[e].a === s ? g.carte.ar[e].b : g.carte.ar[e].a; return !c.includes(u); }); if (e === undefined) break; E.push(e); c.push(g.carte.ar[e].a === s ? g.carte.ar[e].b : g.carte.ar[e].a); } E.forEach(e => g.ponts[e] = 0); assert.equal(G.longueur(g, 0), E.length); g.bat[c[2]] = [1, 1]; assert.equal(G.longueur(g, 0), Math.max(2, E.length - 2)); }
console.log('Règles vérifiées');
for (const monde of Object.keys(CARTES)) for (const n of [2, 3, 4, 6]) {
  const N = 40, ordre = Array(n).fill(0), tours = [];
  for (let e = 0; e < N; e++) {
    const g = G.nouvellePartie(); g.monde = monde; for (let i = 0; i < n; i++) G.nouveauJoueur(g, { bot: true }); assert.equal(G.agir(g, 0, { t: 'lancer' }), null); const tot = n > 4 ? 24 : 19; let pas = 0;
    while (g.phase === 'jeu') { assert(++pas < 20000, 'partie sans fin ' + monde + n); const err = G.jouerBot(g, G.doitAgir(g)[0]); assert(!err, err + ' ' + g.etape); for (let r = 0; r < 5; r++) assert.equal(g.reserve[r] + S(g.joueurs.map(p => p.res[r])), tot); assert(g.joueurs.every((p, k) => p.res.every(v => v >= 0) && Object.values(G.pions(g, k)).every(v => v >= 0))); }
    ordre[(g.vainqueur - g.premier + n) % n]++; tours.push(g.manche);
  }
  tours.sort((a, b) => a - b); console.log(`${monde}, ${n} joueurs : ${tours[N / 2]} tours de table en médiane, ${tours[N - 1]} au plus, victoires selon l'ordre ${ordre.map(v => Math.round(100 * v / N) + '%').join(' ')}`);
}
