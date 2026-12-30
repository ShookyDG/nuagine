// Fabrique les archipels volants : îles, carrefours (où l'on bâtit) et liaisons (où l'on tend une passerelle).
export const L = 1000, H = 720;
export const CARTES = {
  nuee: { n: 'La Grande Nuée', d: 'Un archipel de forme nouvelle à chaque partie, sans surprise. Idéal pour apprendre.' },
  cyclone: { n: 'L\'Œil du Cyclone', d: 'Des îles autour d\'un grand vide. À chaque tour de table, l\'orage dérive seul sur une île voisine.' },
  prisme: { n: 'Les Îles Prisme', d: 'Deux rives et un détroit. Deux îles arc-en-ciel donnent une ressource au hasard.' },
  ruban: { n: 'Le Long Ruban', d: 'Une traînée d\'îles étirée. À chaque tour de table, un vent favorable double un numéro.' },
};
export const VIDE = 5, PRISME = 6; // après les cinq ressources 0 à 4
export function hasard(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function melanger(t, r = Math.random) { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const DIR = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], cle = (q, r) => q + ',' + r, pos = (q, r) => [Math.sqrt(3) * (q + r / 2), 1.5 * r];

function forme(type, n, r) {
  const grand = n > 19, S = new Map(), mettre = (q, l) => S.set(cle(q, l), [q, l]);
  if (type === 'cyclone') {
    const anneau = d => { for (let q = -d; q <= d; q++) for (let l = -d; l <= d; l++) if (Math.max(Math.abs(q), Math.abs(l), Math.abs(q + l)) === d) mettre(q, l); };
    if (grand) { anneau(2); anneau(3); } else { anneau(1); anneau(2); const [q, l] = melanger([[3, -1], [-3, 1], [3, -2], [-3, 2]], r)[0]; mettre(q, l); }
  } else if (type === 'prisme') { // les coordonnées sont en (colonne, rangée) puis converties
    const rangs = grand ? { 0: [0, 1, 2, 3, 4, 5, 6, 7, 8], 1: [0, 1, 2, 6, 7, 8, 5], 2: [0, 1, 7, 8], [-1]: [0, 1, 2, 6, 7, 8], [-2]: [0, 1, 7, 8] } : { 0: [0, 1, 2, 3, 4, 5, 6], 1: [0, 1, 5, 6], 2: [1, 5], [-1]: [0, 1, 5, 6], [-2]: [1, 5] };
    for (const [l, c] of Object.entries(rangs)) for (const x of c) mettre(x - Math.floor(l / 2) - (grand ? 4 : 3), +l);
  } else if (type === 'ruban') {
    const rangs = grand ? [[0, 6], [1, 6], [1, 6], [2, 6], [2, 6]] : [[0, 5], [1, 5], [2, 5], [4, 4]], m = r() < .5 ? 1 : -1;
    rangs.forEach(([d, k], l) => { for (let i = 0; i < k; i++) { const x = (d + i) * m; mettre(x - Math.floor(l / 2), l); } });
  } else {
    mettre(0, 0);
    while (S.size < n) {
      const c = []; for (const [q, l] of S.values()) for (const [a, b] of DIR) if (!S.has(cle(q + a, l + b))) { const [x, y] = pos(q + a, l + b), v = DIR.filter(([d, e]) => S.has(cle(q + a + d, l + b + e))).length; c.push([v * .55 - Math.hypot(x / 1.45, y) * .5 + r() * 2.1, q + a, l + b]); }
      c.sort((p, q) => q[0] - p[0]); mettre(c[0][1], c[0][2]);
    }
    for (let q = -9; q < 9; q++) for (let l = -9; l < 9; l++) if (!S.has(cle(q, l)) && DIR.filter(([a, b]) => S.has(cle(q + a, l + b))).length > 4) return null; // pas de trou ni d'encoche
  }
  return [...S.values()];
}
function essai(type, grand, r) {
  const T = forme(type, grand ? 30 : 19, r); if (!T) return null; const n = T.length, som = [], ar = [], cs = new Map(), ca = new Map(), brut = T.map(([q, l]) => pos(q, l));
  const X = brut.map(p => p[0]), Y = brut.map(p => p[1]), l = Math.max(...X) - Math.min(...X) + Math.sqrt(3), h = Math.max(...Y) - Math.min(...Y) + 2, R = Math.min(850 / l, 590 / h), ox = L / 2 - (Math.max(...X) + Math.min(...X)) / 2 * R, oy = H / 2 - 4 - (Math.max(...Y) + Math.min(...Y)) / 2 * R, f = v => Math.round(v * 10) / 10;
  if (type === 'nuee' && l / h > 1.75) return null;
  const iles = brut.map(([x, y]) => {
    const s = [0, 1, 2, 3, 4, 5].map(k => { const a = Math.PI / 180 * (60 * k - 90), px = x + Math.cos(a), py = y + Math.sin(a), c = Math.round(px * 50) + '_' + Math.round(py * 50); if (!cs.has(c)) { cs.set(c, som.length); som.push({ x: f(px * R + ox), y: f(py * R + oy), v: [], a: [], i: [], p: -1 }); } return cs.get(c); });
    return { x: f(x * R + ox), y: f(y * R + oy), s };
  });
  iles.forEach((t, i) => { t.s.forEach((a, k) => { som[a].i.push(i); const b = t.s[(k + 1) % 6], c = Math.min(a, b) + '_' + Math.max(a, b); if (!ca.has(c)) { ca.set(c, ar.length); som[a].v.push(b); som[b].v.push(a); som[a].a.push(ar.length); som[b].a.push(ar.length); ar.push({ a, b, i: [] }); } ar[ca.get(c)].i.push(i); }); });
  iles.forEach((t, i) => t.v = [...new Set(t.s.flatMap(s => som[s].i))].filter(j => j !== i));
  // Ressources et numéros : on recommence tant que deux 6 ou 8 se touchent ou qu'une ressource est trop groupée.
  const vides = type === 'prisme' ? (grand ? 1 : 0) : grand ? 2 : 1, pr = type === 'prisme' ? 2 : 0, total = n - vides - pr, res = Array.from({ length: total }, (_, i) => [0, 2, 3, 1, 4][i % 5]), nums = grand ? [2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12] : [2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
  const detroit = iles.map((t, i) => [Math.abs(t.x - L / 2), i]).filter(([d, i]) => d > R * .5 && Math.abs(iles[i].y - H / 2) < R).sort((a, b) => a[0] - b[0]).slice(0, 2).map(p => p[1]);
  for (let e = 0; ; e++) {
    if (e > 3000) return null; const R1 = melanger([...res, ...Array(vides).fill(VIDE)], r), N = melanger(n - vides > nums.length ? [...nums, 4] : nums.slice(0, n - vides), r); let a = 0, b = 0;
    iles.forEach((t, i) => { t.r = pr && detroit.includes(i) ? PRISME : R1[a++]; t.n = t.r === VIDE ? 0 : N[b++]; });
    if (iles.some((t, i) => t.v.some(j => ([6, 8].includes(t.n) && [6, 8].includes(iles[j].n)) || (t.n && t.n === iles[j].n)) || t.v.filter(j => iles[j].r === t.r).length > 1 || (t.r === PRISME && [6, 8, 2, 12].includes(t.n)))) continue; break;
  }
  // Comptoirs : répartis le long du plus grand contour.
  const bord = new Set(ar.flatMap((x, i) => x.i.length === 1 ? [i] : [])), tours = [];
  while (bord.size) { const d = [...bord][0], tour = [d]; bord.delete(d); let bout = ar[d].b; for (;;) { const s = som[bout].a.find(e => bord.has(e)); if (s === undefined) break; tour.push(s); bord.delete(s); bout = ar[s].a === bout ? ar[s].b : ar[s].a; } tours.push(tour); }
  const tour = tours.sort((a, b) => b.length - a.length)[0], np = grand ? 11 : 9, types = melanger([0, 1, 2, 3, 4, ...Array(np - 5).fill(5)], r), dec = Math.floor(r() * tour.length);
  const ports = types.map((t, k) => { const e = tour[(dec + Math.round(k * tour.length / np)) % tour.length], A = som[ar[e].a], B = som[ar[e].b], I = iles[ar[e].i[0]], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, d = Math.hypot(mx - I.x, my - I.y); A.p = B.p = t; return { t, s: [ar[e].a, ar[e].b], x: f(mx + (mx - I.x) / d * R * .62), y: f(my + (my - I.y) / d * R * .62) }; });
  if (new Set(ports.flatMap(p => p.s)).size !== np * 2 || ports.some((p, i) => ports.some((q, j) => i < j && Math.hypot(p.x - q.x, p.y - q.y) < R * .8))) return null;
  return { R: f(R), iles, som, ar, ports };
}
export function creerCarte(type, joueurs, graine) { for (let e = 0; e < 400; e++) { const c = essai(type, joueurs > 4, hasard(graine + e * 7919 | 0)); if (c) return { ...c, id: type + graine + (joueurs > 4 ? 'g' : '') }; } throw new Error('carte impossible'); }
