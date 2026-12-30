// Les règles de Nuagine. Ce fichier tourne sur le serveur ET dans le navigateur (mode un seul écran).
import { creerCarte, melanger, CARTES, VIDE, PRISME } from './carte.js';
export { CARTES };
export const VERSION = 1;
export const REGLAGES = {
  joueursMax: 6, ponts: 15, refuges: 5, citadelles: 4, // pièces de chaque joueur
  mainMax: 7,                                         // au-delà, un 7 fait perdre la moitié de la main
  pontMin: 5, gardeMin: 3,                            // seuils des deux titres
  tempsDefausse: 45000, tempsOffre: 14000,
};
export const DUREES = { 8: 'Courte', 10: 'Normale', 13: 'Longue' };
export const RES = [{ n: 'Bambou', c: '#3fae6a' }, { n: 'Ambre', c: '#f0932f' }, { n: 'Soie', c: '#e58bc0' }, { n: 'Thé', c: '#c4d64c' }, { n: 'Cristal', c: '#63b4ee' }];
export const COUTS = { pont: [1, 1, 0, 0, 0], refuge: [1, 1, 1, 1, 0], citadelle: [0, 0, 0, 2, 3], invention: [0, 0, 1, 1, 1] };
export const EQUIPAGES = [{ n: 'Corail', c: '#ef5b4c', e: 'coeur' }, { n: 'Indigo', c: '#4b5fd6', e: 'lune' }, { n: 'Tournesol', c: '#f4b81f', e: 'soleil' }, { n: 'Menthe', c: '#22a58a', e: 'feuille' }, { n: 'Prune', c: '#8d48b5', e: 'etoile' }, { n: 'Nacre', c: '#f3efe6', e: 'goutte' }];
export const INVENTIONS = {
  garde: { n: 'Garde du vent', d: 'Déplace l\'orage et vole une ressource.', q: [15, 20] },
  chantier: { n: 'Chantier volant', d: 'Tends deux passerelles gratuites.', q: [2, 3] },
  recolte: { n: 'Corne des nuages', d: 'Prends deux ressources de ton choix.', q: [2, 3] },
  aimant: { n: 'Grand aimant', d: 'Tous les autres te donnent une ressource de ton choix.', q: [2, 3] },
  merveille: { n: 'Merveille', d: 'Vaut 1 point, gardé secret jusqu\'à la victoire.', q: [5, 5] },
};
const somme = t => t.reduce((a, b) => a + b, 0), a5 = t => Array.isArray(t) && t.length === 5 && t.every(v => Number.isInteger(v) && v >= 0 && v < 100), assez = (r, c) => c.every((v, i) => r[i] >= v);
export const pions = (g, k) => ({ ponts: REGLAGES.ponts - g.ponts.filter(o => o === k).length, refuges: REGLAGES.refuges - g.bat.filter(b => b?.[0] === k && b[1] === 1).length, citadelles: REGLAGES.citadelles - g.bat.filter(b => b?.[0] === k && b[1] === 2).length });
export const points = (g, k, secret = false) => g.bat.reduce((s, b) => s + (b?.[0] === k ? b[1] : 0), 0) + (g.titrePont === k ? 2 : 0) + (g.titreGarde === k ? 2 : 0) + (secret && Array.isArray(g.joueurs[k].inv) ? g.joueurs[k].inv.filter(c => c.t === 'merveille').length : 0);
export const taux = (g, k, r) => { let t = 4; g.bat.forEach((b, s) => { if (b?.[0] === k) { const p = g.carte.som[s].p; if (p === r) t = 2; else if (p === 5) t = Math.min(t, 3); } }); return t; };

// ---------- Où peut-on bâtir ? ----------
const libre = (g, s) => !g.bat[s] && g.carte.som[s].v.every(v => !g.bat[v]);
export const refugesPossibles = (g, k) => g.carte.som.map((_, s) => s).filter(s => libre(g, s) && (g.etape === 'pose' || g.carte.som[s].a.some(e => g.ponts[e] === k)));
export const citadellesPossibles = (g, k) => g.bat.flatMap((b, s) => b?.[0] === k && b[1] === 1 ? [s] : []);
const pontLibre = (g, k, e) => g.ponts[e] < 0 && [g.carte.ar[e].a, g.carte.ar[e].b].some(s => g.bat[s]?.[0] === k || (!g.bat[s] && g.carte.som[s].a.some(x => g.ponts[x] === k)));
export const pontsPossibles = (g, k) => g.etape === 'pose' ? g.carte.som[g.dernier].a.filter(e => g.ponts[e] < 0) : g.ponts.flatMap((_, e) => pontLibre(g, k, e) ? [e] : []);
export const victimes = (g, k, i) => [...new Set(g.carte.iles[i].s.flatMap(s => g.bat[s] && g.bat[s][0] !== k ? [g.bat[s][0]] : []))].filter(j => (Array.isArray(g.joueurs[j].res) ? somme(g.joueurs[j].res) : g.joueurs[j].res) > 0);
export const libreAction = g => g.etape === 'jouer';

// ---------- Création ----------
export const nouvellePartie = () => ({ v: VERSION, phase: 'salon', but: 10, monde: null, joueurs: [], journal: [], evts: [], n: 0 });
const NOMS_BOT = ['Zéphyr', 'Nimbe', 'Alizé', 'Brume', 'Cirrus', 'Aurore'];
export function nouveauJoueur(g, { jeton = '', nom, bot = false, mai }) {
  const l = EQUIPAGES.map((_, i) => i).filter(i => !g.joueurs.some(p => p.mai === i));
  g.joueurs.push({ jeton, bot, on: true, auto: false, mai: l.includes(mai) ? mai : l[0], nom: nom || NOMS_BOT.find(n => !g.joueurs.some(q => q.nom === n)), res: [0, 0, 0, 0, 0], inv: [], gardes: 0, route: 0 }); return g.joueurs.length - 1;
}
export function lancer(g, graine = Math.floor(Math.random() * 2 ** 31)) {
  const n = g.joueurs.length; if (n < 2) return 'Il faut au moins deux équipages : ajoute un adversaire'; if (!Object.hasOwn(CARTES, g.monde ?? '')) return 'Choisis d\'abord une carte';
  const carte = creerCarte(g.monde, n, graine), gd = n > 4 ? 1 : 0, vide = carte.iles.findIndex(t => t.r === VIDE);
  Object.assign(g, { phase: 'jeu', carte, bat: carte.som.map(() => null), ponts: carte.ar.map(() => -1), orage: vide >= 0 ? vide : carte.iles.findIndex(t => t.n === 2 || t.n === 12), reserve: Array(5).fill(gd ? 24 : 19), pioche: melanger(Object.entries(INVENTIONS).flatMap(([t, i]) => Array(i.q[gd]).fill(t))), titrePont: -1, titreGarde: -1, des: null, offre: null, offres: 0, doit: {}, gratuits: 0, vent: 0, retour: null, jouee: false, vainqueur: -1, manche: 0, evts: [], journal: [], dernier: -1, lim: 0 });
  g.joueurs.forEach(p => Object.assign(p, { res: [0, 0, 0, 0, 0], inv: [], gardes: 0, route: 0, auto: false }));
  g.premier = Math.floor(Math.random() * n); const o = g.joueurs.map((_, i) => (g.premier + i) % n); g.ordre = [...o, ...o.reverse()]; g.pose = 0; g.etape = 'pose'; g.sous = 'refuge'; g.tour = g.ordre[0]; dire(g, `${g.joueurs[g.tour].nom} s'installe en premier`, g.tour); return null;
}
function dire(g, t, k = -1) { g.journal.push({ id: ++g.n, t, k }); if (g.journal.length > 30) g.journal.shift(); }
function evt(g, t, o = {}) { g.evts.push({ id: ++g.n, t, ...o }); if (g.evts.length > 24) g.evts.shift(); } // sert aux animations
const nom = (g, k) => g.joueurs[k].nom;
function payer(g, k, c) { c.forEach((v, i) => { g.joueurs[k].res[i] -= v; g.reserve[i] += v; }); }
function recevoir(g, k, r, n = 1) { n = Math.min(n, g.reserve[r]); g.reserve[r] -= n; g.joueurs[k].res[r] += n; return n; }

// ---------- Titres ----------
export function longueur(g, k) {
  const { som, ar } = g.carte; let m = 0;
  const suivre = (s, vus, n) => { if (n > m) m = n; if (n && g.bat[s] && g.bat[s][0] !== k) return; for (const e of som[s].a) if (g.ponts[e] === k && !vus.has(e)) { vus.add(e); suivre(ar[e].a === s ? ar[e].b : ar[e].a, vus, n + 1); vus.delete(e); } };
  new Set(g.ponts.flatMap((o, e) => o === k ? [ar[e].a, ar[e].b] : [])).forEach(s => suivre(s, new Set(), 0)); return m;
}
function titres(g) {
  g.joueurs.forEach((p, k) => p.route = longueur(g, k));
  const max = Math.max(...g.joueurs.map(p => p.route)), t = g.joueurs.flatMap((p, k) => p.route === max ? [k] : []); let n = g.titrePont;
  if (max < REGLAGES.pontMin) n = -1; else if (!t.includes(n)) n = t.length === 1 ? t[0] : -1;
  if (n !== g.titrePont) { g.titrePont = n; if (n >= 0) { dire(g, `${nom(g, n)} possède la plus longue passerelle (+2 points)`, n); evt(g, 'titre', { k: n, q: 'pont' }); } }
  const G = Math.max(...g.joueurs.map(p => p.gardes)); if (G >= REGLAGES.gardeMin && (g.titreGarde < 0 || g.joueurs[g.titreGarde].gardes < G)) { g.titreGarde = g.joueurs.findIndex(p => p.gardes === G); dire(g, `${nom(g, g.titreGarde)} commande la plus grande garde (+2 points)`, g.titreGarde); evt(g, 'titre', { k: g.titreGarde, q: 'garde' }); }
}

// ---------- Tours ----------
function production(g, s) {
  const dus = g.joueurs.map(() => [0, 0, 0, 0, 0]), l = [], f = g.vent === s ? 2 : 1;
  g.carte.iles.forEach((t, i) => { if (t.n !== s || i === g.orage) return; for (const v of t.s) { const b = g.bat[v]; if (!b) continue; for (let x = 0; x < b[1] * f; x++) { const r = t.r === PRISME ? Math.floor(Math.random() * 5) : t.r; dus[b[0]][r]++; l.push([i, b[0], r]); } } });
  for (let r = 0; r < 5; r++) { const q = dus.flatMap((d, k) => d[r] ? [k] : []), tot = q.reduce((a, k) => a + dus[k][r], 0); if (tot > g.reserve[r] && q.length > 1) q.forEach(k => dus[k][r] = 0); }
  const reel = dus.map((d, k) => d.map((n, r) => recevoir(g, k, r, n))), reste = reel.map(d => [...d]), gains = l.filter(([, k, r]) => reste[k][r]-- > 0); evt(g, 'recolte', { gains });
  const txt = reel.flatMap((d, k) => somme(d) ? [`${nom(g, k)} +${somme(d)}`] : []); dire(g, txt.length ? `Récolte du ${s} : ${txt.join(', ')}` : `Le ${s} ne rapporte rien`);
}
function nouvelleManche(g) {
  g.manche++;
  if (g.monde === 'ruban') { const l = [...new Set(g.carte.iles.map(t => t.n))].filter(n => n && n !== g.vent); g.vent = melanger(l)[0]; dire(g, `Vent favorable : le ${g.vent} rapporte double`); evt(g, 'vent', { v: g.vent }); }
  if (g.monde === 'cyclone' && g.manche > 1) { const de = g.orage; g.orage = melanger(g.carte.iles[g.orage].v)[0]; dire(g, 'L\'orage dérive sur une île voisine'); evt(g, 'orage', { de, i: g.orage }); }
}
function debutTour(g, k) { if (k === g.premier) nouvelleManche(g); Object.assign(g, { tour: k, etape: 'lancer', offre: null, offres: 0, jouee: false, gratuits: 0, retour: null }); evt(g, 'tour', { k }); }
function apresSept(g) { g.etape = 'orage'; g.retour = 'jouer'; }
function voler(g, k, j) { const r = g.joueurs[j].res, l = r.flatMap((n, i) => Array(n).fill(i)); if (l.length) { const x = l[Math.floor(Math.random() * l.length)]; r[x]--; g.joueurs[k].res[x]++; dire(g, `${nom(g, k)} vole une ressource à ${nom(g, j)}`, k); evt(g, 'vol', { de: j, k }); } g.etape = g.retour; g.retour = null; }
function finChantier(g) { if (g.gratuits && (!pontsPossibles(g, g.tour).length || !pions(g, g.tour).ponts)) g.gratuits = 0; }
export const doitAgir = g => g.phase !== 'jeu' ? [] : g.etape === 'defausse' ? Object.keys(g.doit).map(Number) : [g.tour];
export const automatique = p => p.bot || p.auto;

export function agir(g, k, m) { const e = executer(g, k, m); if (!e && g.phase === 'jeu' && g.etape !== 'pose' && points(g, g.tour, true) >= g.but) { g.phase = 'fin'; g.vainqueur = g.tour; g.offre = null; dire(g, `${nom(g, g.tour)} atteint ${points(g, g.tour, true)} points et gagne`, g.tour); evt(g, 'fin', { k: g.tour }); } return e; }
function executer(g, k, m) {
  const p = g.joueurs[k], ent = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  if (g.phase === 'salon') {
    if (m.t === 'bot') { if (g.joueurs.length >= REGLAGES.joueursMax) return 'La table est complète'; nouveauJoueur(g, { bot: true }); return null; }
    if (m.t === 'retirer') { if (!g.joueurs[m.j]?.bot) return 'Impossible'; g.joueurs.splice(m.j, 1); return null; }
    if (m.t === 'but') { if (!Object.hasOwn(DUREES, m.v)) return 'Durée inconnue'; g.but = Number(m.v); return null; }
    if (m.t === 'monde') { if (!Object.hasOwn(CARTES, m.v)) return 'Carte inconnue'; g.monde = String(m.v); return null; }
    return m.t === 'lancer' ? lancer(g) : 'La partie n\'a pas commencé';
  }
  if (g.phase === 'fin') { if (m.t !== 'rejouer') return 'La partie est finie'; g.phase = 'salon'; return null; }
  if (m.t === 'remplacer') { const q = g.joueurs[g.tour]; if (q.on || automatique(q)) return 'Ce joueur est présent'; q.auto = true; dire(g, `Un pilote automatique joue pour ${q.nom}`, g.tour); return null; }
  if (m.t === 'defausser') {
    const n = g.doit[k]; if (g.etape !== 'defausse' || !n) return 'Tu n\'as rien à jeter'; if (!a5(m.r) || somme(m.r) !== n || !assez(p.res, m.r)) return `Choisis ${n} ressources`;
    payer(g, k, m.r); delete g.doit[k]; dire(g, `${p.nom} perd ${n} ressources`, k); evt(g, 'perte', { k, n }); if (!Object.keys(g.doit).length) apresSept(g); return null;
  }
  if (m.t === 'repondre') { const o = g.offre; if (!o || k === g.tour) return 'Il n\'y a plus d\'offre'; if (m.ok && !assez(p.res, o.veut)) return 'Tu n\'as pas ces ressources'; o.rep[k] = m.ok === true; return null; }
  if (g.tour !== k) return 'Ce n\'est pas ton tour';
  const { som, ar, iles } = g.carte;
  if (g.etape === 'pose') {
    if (g.sous === 'refuge') {
      if (m.t !== 'refuge') return 'Pose un refuge'; if (!ent(m.s, 0, som.length - 1) || !libre(g, m.s)) return 'Impossible ici : garde deux passerelles d\'écart'; g.bat[m.s] = [k, 1]; g.dernier = m.s; g.sous = 'pont'; evt(g, 'refuge', { i: m.s, k });
      if (g.pose >= g.joueurs.length) { const gains = som[m.s].i.flatMap(i => { const r = iles[i].r === PRISME ? Math.floor(Math.random() * 5) : iles[i].r; return r < 5 && recevoir(g, k, r) ? [[i, k, r]] : []; }); evt(g, 'recolte', { gains }); } return null;
    }
    if (m.t !== 'pont') return 'Pose une passerelle'; if (!pontsPossibles(g, k).includes(m.e)) return 'La passerelle doit toucher ton nouveau refuge'; g.ponts[m.e] = k; evt(g, 'pont', { i: m.e, k }); titres(g); g.pose++; g.sous = 'refuge';
    if (g.pose >= g.ordre.length) debutTour(g, g.premier); else g.tour = g.ordre[g.pose]; return null;
  }
  if (m.t === 'orage') { if (g.etape !== 'orage') return 'L\'orage ne bouge pas maintenant'; if (!ent(m.i, 0, iles.length - 1) || m.i === g.orage) return 'Choisis une autre île'; const de = g.orage; g.orage = m.i; dire(g, `${p.nom} déplace l'orage`, k); evt(g, 'orage', { de, i: m.i }); const v = victimes(g, k, m.i); if (!v.length) { g.etape = g.retour; g.retour = null; } else if (v.length === 1) voler(g, k, v[0]); else g.etape = 'voler'; return null; }
  if (m.t === 'voler') { if (g.etape !== 'voler' || !victimes(g, k, g.orage).includes(m.j)) return 'Choisis un voisin de l\'orage'; voler(g, k, m.j); return null; }
  if (m.t === 'lancer') {
    if (g.etape !== 'lancer') return 'Les dés sont déjà lancés'; if (g.gratuits) return 'Termine d\'abord ton chantier'; const de = () => 1 + Math.floor(Math.random() * 6); g.des = [de(), de()]; const s = g.des[0] + g.des[1]; evt(g, 'des', { d: g.des, k });
    if (s !== 7) { g.etape = 'jouer'; production(g, s); return null; }
    dire(g, `${p.nom} fait 7 : l'orage gronde`, k); g.doit = {}; g.joueurs.forEach((q, j) => { const n = somme(q.res); if (n > REGLAGES.mainMax) g.doit[j] = Math.floor(n / 2); }); if (Object.keys(g.doit).length) { g.etape = 'defausse'; g.lim = Date.now() + REGLAGES.tempsDefausse; } else apresSept(g); return null;
  }
  if (m.t === 'inventer') {
    const c = p.inv[m.i], I = INVENTIONS[c?.t]; if (!I) return 'Invention inconnue'; if (c.t === 'merveille') return 'Les merveilles comptent toutes seules'; if (!['lancer', 'jouer'].includes(g.etape) || g.gratuits) return 'Pas maintenant'; if (g.jouee) return 'Une seule invention par tour'; if (c.neuf) return 'Tu viens de la créer : attends ton prochain tour';
    if (c.t === 'recolte' && !(Array.isArray(m.r) && m.r.length === 2 && m.r.every(r => ent(r, 0, 4)))) return 'Choisis deux ressources'; if (c.t === 'aimant' && !ent(m.r, 0, 4)) return 'Choisis une ressource'; if (c.t === 'chantier' && (!pions(g, k).ponts || !pontsPossibles(g, k).length)) return 'Aucune passerelle possible';
    p.inv.splice(m.i, 1); g.jouee = true; g.offre = null; dire(g, `${p.nom} utilise : ${I.n}`, k); evt(g, 'invention', { k, c: c.t });
    if (c.t === 'garde') { p.gardes++; titres(g); g.retour = g.etape; g.etape = 'orage'; } if (c.t === 'chantier') g.gratuits = Math.min(2, pions(g, k).ponts); if (c.t === 'recolte') m.r.forEach(r => recevoir(g, k, r));
    if (c.t === 'aimant') { let n = 0; g.joueurs.forEach((q, j) => { if (j !== k) { n += q.res[m.r]; q.res[m.r] = 0; } }); p.res[m.r] += n; dire(g, `L'aimant attire ${n} ${RES[m.r].n.toLowerCase()}`, k); } return null;
  }
  if (m.t === 'pont' && g.gratuits) { if (!pontsPossibles(g, k).includes(m.e)) return 'La passerelle doit prolonger ton réseau'; g.ponts[m.e] = k; g.gratuits--; evt(g, 'pont', { i: m.e, k }); titres(g); finChantier(g); return null; }
  if (g.etape !== 'jouer') return g.etape === 'lancer' ? 'Lance d\'abord les dés' : 'Pas maintenant'; if (g.gratuits) return 'Pose d\'abord tes passerelles gratuites';
  const P = pions(g, k), cher = c => !assez(p.res, COUTS[c]) && 'Il te manque des ressources';
  switch (m.t) {
    case 'pont': if (cher('pont')) return cher('pont'); if (!P.ponts) return 'Tu n\'as plus de passerelles'; if (!pontsPossibles(g, k).includes(m.e)) return 'La passerelle doit prolonger ton réseau'; payer(g, k, COUTS.pont); g.ponts[m.e] = k; evt(g, 'pont', { i: m.e, k }); titres(g); break;
    case 'refuge': if (cher('refuge')) return cher('refuge'); if (!P.refuges) return 'Tu n\'as plus de refuges : bâtis une citadelle'; if (!refugesPossibles(g, k).includes(m.s)) return 'Impossible ici'; payer(g, k, COUTS.refuge); g.bat[m.s] = [k, 1]; dire(g, `${p.nom} bâtit un refuge`, k); evt(g, 'refuge', { i: m.s, k }); titres(g); break;
    case 'citadelle': if (cher('citadelle')) return cher('citadelle'); if (!P.citadelles) return 'Tu n\'as plus de citadelles'; if (!citadellesPossibles(g, k).includes(m.s)) return 'Choisis un de tes refuges'; payer(g, k, COUTS.citadelle); g.bat[m.s] = [k, 2]; dire(g, `${p.nom} élève une citadelle`, k); evt(g, 'citadelle', { i: m.s, k }); break;
    case 'invention': if (cher('invention')) return cher('invention'); if (!g.pioche.length) return 'Toutes les inventions ont été créées'; payer(g, k, COUTS.invention); p.inv.push({ t: g.pioche.pop(), neuf: true }); dire(g, `${p.nom} crée une invention`, k); evt(g, 'achat', { k }); break;
    case 'banque': { if (!ent(m.d, 0, 4) || !ent(m.v, 0, 4) || m.d === m.v) return 'Choisis deux ressources différentes'; const t = taux(g, k, m.d); if (p.res[m.d] < t) return `Il te faut ${t} ${RES[m.d].n.toLowerCase()}`; if (!g.reserve[m.v]) return 'La réserve est vide'; p.res[m.d] -= t; g.reserve[m.d] += t; recevoir(g, k, m.v); dire(g, `${p.nom} échange ${t} ${RES[m.d].n.toLowerCase()} contre 1 ${RES[m.v].n.toLowerCase()}`, k); evt(g, 'echange', { k }); break; }
    case 'offre': { if (!a5(m.d) || !a5(m.v) || !somme(m.d) || !somme(m.v) || m.d.some((n, i) => n && m.v[i])) return 'Donne et demande des ressources différentes'; if (!assez(p.res, m.d)) return 'Tu n\'as pas ces ressources'; g.offre = { donne: [...m.d], veut: [...m.v], rep: {}, lim: Date.now() + REGLAGES.tempsOffre }; g.offres++; g.joueurs.forEach((q, j) => { if (j !== k && automatique(q)) g.offre.rep[j] = accepte(g, j); }); evt(g, 'offre', { k }); break; }
    case 'retirer': g.offre = null; break;
    case 'conclure': { const o = g.offre, q = g.joueurs[m.j]; if (!o || !q || m.j === k || !(o.rep[m.j] === true || g.local)) return 'Ce joueur n\'a pas accepté'; if (!assez(q.res, o.veut) || !assez(p.res, o.donne)) return 'Les ressources ont changé'; if (g.local && automatique(q) && !o.rep[m.j]) return 'Ce joueur refuse'; for (let i = 0; i < 5; i++) { p.res[i] += o.veut[i] - o.donne[i]; q.res[i] += o.donne[i] - o.veut[i]; } g.offre = null; dire(g, `${p.nom} et ${q.nom} font affaire`, k); evt(g, 'echange', { k, j: m.j }); break; }
    case 'fin': p.inv.forEach(c => delete c.neuf); debutTour(g, (k + 1) % g.joueurs.length); return null;
    default: return 'Action inconnue';
  }
  if (g.offre && !assez(p.res, g.offre.donne)) g.offre = null; return null;
}

// ---------- Joueurs gérés par l'ordinateur ----------
const pips = n => n ? 6 - Math.abs(7 - n) : 0;
function note(g, k, s) { // intérêt d'un carrefour
  const mien = [0, 0, 0, 0, 0]; g.bat.forEach((b, x) => { if (b?.[0] === k) for (const i of g.carte.som[x].i) if (g.carte.iles[i].r < 5) mien[g.carte.iles[i].r] += pips(g.carte.iles[i].n); });
  let v = 0; const vus = new Set(); for (const i of g.carte.som[s].i) { const t = g.carte.iles[i], q = pips(t.n); v += q * (t.r === PRISME ? 1.05 : 1); if (t.r < 5 && !vus.has(t.r)) { vus.add(t.r); v += mien[t.r] ? .4 : 1.7 * Math.min(1, q / 3); } } const p = g.carte.som[s].p; if (p === 5) v += .8; else if (p >= 0) v += mien[p] > 5 ? 2 : .5; return v;
}
function chemin(g, k) { // meilleure passerelle vers un futur refuge
  let b = null; for (const e of pontsPossibles(g, k)) for (const s of [g.carte.ar[e].a, g.carte.ar[e].b]) { if (g.bat[s]) continue; const essai = (x, d) => { if (libre(g, x)) { const v = note(g, k, x) / (1 + d * .55); if (!b || v > b.v) b = { v, e, x, d }; } }; if (!g.carte.som[s].a.some(x => g.ponts[x] === k)) essai(s, 0); for (const u of g.carte.som[s].v) if (!g.bat[u]) essai(u, 1); } return b;
}
const manque = (r, c) => c.map((v, i) => Math.max(0, v - r[i]));
function projet(g, k) {
  const P = pions(g, k), r = g.joueurs[k].res, l = [], R = P.refuges ? refugesPossibles(g, k) : []; if (P.citadelles && citadellesPossibles(g, k).length) l.push(['citadelle', 2.5]); if (R.length) l.push(['refuge', 3.6]);
  const c = P.ponts && chemin(g, k); if (c && P.refuges && !R.length) l.push(['pont', 2.6]); else if (c && P.ponts && (g.joueurs[k].route >= 4 && g.titrePont !== k)) l.push(['pont', 1.7]); if (g.pioche.length) l.push(['invention', 1.6]);
  return l.map(([t, v]) => ({ t, v: v - somme(manque(r, COUTS[t])) * .75, m: manque(r, COUTS[t]) })).sort((a, b) => b.v - a.v);
}
function accepte(g, k) { const o = g.offre, r = g.joueurs[k].res; if (!assez(r, o.veut) || points(g, g.tour) >= g.but - 2) return false; const v = x => { const m = projet(Object.assign(Object.create(g), { joueurs: g.joueurs.map((q, j) => j === k ? { ...q, res: x } : q) }), k)[0]; return m ? m.v : 0; }, a = r.map((n, i) => n + o.donne[i] - o.veut[i]); return v(a) > v(r) + .3 || (v(a) >= v(r) && somme(o.donne) > somme(o.veut)); }
function cibleOrage(g, k) { const max = Math.max(...g.joueurs.map((_, j) => j === k ? 0 : points(g, j))); return g.carte.iles.map((t, i) => { let v = Math.random() * .5; if (i === g.orage) return [-99, i]; for (const s of t.s) { const b = g.bat[s]; if (b) v += b[0] === k ? -pips(t.n) * b[1] * 1.6 - 2 : pips(t.n) * b[1] * (points(g, b[0]) === max ? 1.4 : 1); } return [v, i]; }).sort((a, b) => b[0] - a[0])[0][1]; }
const jeter = (g, k) => { const r = [...g.joueurs[k].res], c = projet(g, k)[0]?.t ?? 'refuge', d = [0, 0, 0, 0, 0]; for (let n = g.doit[k]; n > 0; n--) { const i = r.map((v, x) => [v - COUTS[c][x] * 1.5 + Math.random() * .1 - (v ? 0 : 99), x]).sort((a, b) => b[0] - a[0])[0][1]; r[i]--; d[i]++; } return d; };
export function jouerBot(g, k = g.tour) {
  const A = m => agir(g, k, m), p = g.joueurs[k]; if (g.etape === 'defausse') return A({ t: 'defausser', r: jeter(g, k) });
  if (g.etape === 'pose') { if (g.sous === 'refuge') { const s = refugesPossibles(g, k).map(s => [note(g, k, s) + Math.random() * .6, s]).sort((a, b) => b[0] - a[0])[0][1]; return A({ t: 'refuge', s }); } const l = pontsPossibles(g, k), e = l.map(e => { const s = g.carte.ar[e].a === g.dernier ? g.carte.ar[e].b : g.carte.ar[e].a; return [Math.max(0, ...g.carte.som[s].v.filter(u => libre(g, u)).map(u => note(g, k, u))), e]; }).sort((a, b) => b[0] - a[0])[0][1]; return A({ t: 'pont', e }); }
  if (g.etape === 'orage') return A({ t: 'orage', i: cibleOrage(g, k) }); if (g.etape === 'voler') return A({ t: 'voler', j: victimes(g, k, g.orage).sort((a, b) => points(g, b) - points(g, a))[0] });
  if (g.gratuits) return A({ t: 'pont', e: chemin(g, k)?.e ?? pontsPossibles(g, k)[0] });
  if (g.offre) { const j = Object.keys(g.offre.rep).map(Number).filter(j => g.offre.rep[j] && assez(g.joueurs[j].res, g.offre.veut)).sort((a, b) => points(g, a) - points(g, b))[0]; return A(j === undefined ? { t: 'retirer' } : { t: 'conclure', j }); }
  const inv = t => p.inv.findIndex(c => c.t === t && !c.neuf), pr = projet(g, k), but = pr[0];
  if (!g.jouee) { const i = inv('garde'); if (i >= 0 && (g.carte.iles[g.orage].s.some(s => g.bat[s]?.[0] === k) || p.gardes + 1 >= REGLAGES.gardeMin || Math.random() < .3)) return A({ t: 'inventer', i }); }
  if (g.etape === 'lancer') return A({ t: 'lancer' });
  if (!g.jouee) { const c = inv('chantier'); if (c >= 0 && pions(g, k).ponts > 1 && chemin(g, k)) return A({ t: 'inventer', i: c }); if (but) { const m = but.m.flatMap((n, i) => Array(n).fill(i)), r = inv('recolte'), a = inv('aimant'); if (r >= 0 && m.length && m.length <= 2) return A({ t: 'inventer', i: r, r: [m[0], m[1] ?? m[0]] }); if (a >= 0 && m.length) return A({ t: 'inventer', i: a, r: m[0] }); } }
  for (const x of pr) { if (somme(x.m)) continue; if (x.t === 'invention' && but.t !== 'invention' && somme(p.res) < 7) continue; if (x.t === 'refuge') return A({ t: 'refuge', s: refugesPossibles(g, k).sort((a, b) => note(g, k, b) - note(g, k, a))[0] }); if (x.t === 'citadelle') return A({ t: 'citadelle', s: citadellesPossibles(g, k).sort((a, b) => somme(g.carte.som[b].i.map(i => pips(g.carte.iles[i].n))) - somme(g.carte.som[a].i.map(i => pips(g.carte.iles[i].n))))[0] }); if (x.t === 'pont') return A({ t: 'pont', e: chemin(g, k).e }); return A({ t: 'invention' }); }
  if (but) { const v = but.m.findIndex(n => n), trop = p.res.map((n, i) => n - COUTS[but.t][i]); if (g.offres < 1 && somme(but.m) <= 2) { const d = trop.map((n, i) => [n, i]).filter(([n, i]) => n > 0 && i !== v).sort((a, b) => b[0] - a[0])[0]; if (d) { const D = [0, 0, 0, 0, 0], V = [0, 0, 0, 0, 0]; D[d[1]] = d[0] > 2 ? 2 : 1; V[v] = 1; return A({ t: 'offre', d: D, v: V }); } } for (let d = 0; d < 5; d++) if (d !== v && trop[d] >= taux(g, k, d) && g.reserve[v]) return A({ t: 'banque', d, v }); }
  return A({ t: 'fin' });
}
// Délai avant la prochaine étape automatique, ou null s'il faut attendre un joueur.
export function delai(g) {
  if (g.phase !== 'jeu') return null;
  if (g.etape === 'defausse') return doitAgir(g).some(k => automatique(g.joueurs[k]) || (!g.joueurs[k].on && !g.local)) ? 700 : g.local ? null : Math.max(200, g.lim - Date.now());
  const p = g.joueurs[g.tour]; if (!automatique(p)) return null;
  if (g.offre) { const att = g.joueurs.some((q, j) => j !== g.tour && !automatique(q) && (q.on || g.local) && g.offre.rep[j] === undefined && assez(q.res, g.offre.veut)); return att ? Math.max(200, g.offre.lim - Date.now()) : 1500; }
  const d = g.evts.at(-1)?.t; return g.etape === 'pose' ? 900 : d === 'recolte' || d === 'des' ? 2600 : d === 'orage' || d === 'vol' || d === 'invention' ? 1500 : 850;
}
export function etapeAuto(g) { if (g.phase !== 'jeu') return; if (g.etape === 'defausse') { const l = doitAgir(g), k = l.find(j => automatique(g.joueurs[j]) || (!g.joueurs[j].on && !g.local)) ?? (Date.now() >= g.lim - 300 ? l[0] : undefined); if (k !== undefined) jouerBot(g, k); return; } if (automatique(g.joueurs[g.tour])) jouerBot(g); }

// Ce qu'un joueur a le droit de voir (k = -1 pour le grand écran).
export function vue(g, k) {
  const { pioche, ...pub } = g, fin = g.phase === 'fin';
  return { ...pub, moi: k, pioche: pioche?.length ?? 0, joueurs: g.joueurs.map((p, i) => { const { jeton, ...q } = p, pts = g.bat ? points(g, i, i === k || fin) : 0; return i === k || fin ? { ...q, pts } : { ...q, pts, res: somme(q.res), inv: q.inv.length }; }) };
}
