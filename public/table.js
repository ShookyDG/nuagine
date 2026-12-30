// Le grand écran : archipel, équipages, chronique, dés et annonces. Sert à la TV et au mode un seul écran.
import * as G from './jeu.js';
import { esc } from './commun.js';
import { creerEffets } from './effets.js';
import { blason, icone, iconeInv, creerCarteVue } from './dessin.js';
const POINTS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }, POSES = { 1: '0deg,0deg', 2: '0deg,-90deg', 3: '-90deg,0deg', 4: '90deg,0deg', 5: '0deg,90deg', 6: '0deg,180deg' };
const faces = [1, 2, 3, 4, 5, 6].map(v => `<svg class="f${v}" viewBox="0 0 40 40">${POINTS[v].map(p => `<circle cx="${9 + p % 3 * 11}" cy="${9 + Math.floor(p / 3) * 11}" r="4"/>`).join('')}</svg>`).join('');
const de = (v, i) => { const [a, b] = POSES[v].split(','); return `<span class="de ${i ? 'b' : ''}" role="img" aria-label="${v}"><span class="cube" style="--rx:${a};--ry:${b};--d:${i * 90}ms">${faces}</span></span>`; };
const pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`, nb = v => Array.isArray(v) ? v.reduce((a, b) => a + (typeof b === 'number' ? b : 1), 0) : v;
export const lot = t => t.map((n, r) => n ? `<span class="lot">${n}${icone(r)}</span>` : '').join('');
export const listeJoueurs = g => g.joueurs.map((p, k) => `<li class="${k === g.tour && g.phase === 'jeu' ? 'actif' : ''}" style="--c:${G.EQUIPAGES[p.mai].c}">${blason(p.mai)}<div><b>${esc(p.nom)}</b><small>${pl(nb(p.res), 'ressource')} · ${pl(nb(p.inv), 'invention')}${p.bot || p.on ? '' : ' · absent'}</small><small class="titres"><span class="${g.titrePont === k ? 'tient' : ''}">Passerelle ${p.route}</span><span class="${g.titreGarde === k ? 'tient' : ''}">Garde ${p.gardes}</span></small></div><strong aria-label="${p.pts} points">${p.pts}</strong><i style="width:${Math.min(100, 100 * p.pts / g.but)}%"></i></li>`).join('');
export function phrase(g) { const p = g.joueurs[g.tour], n = esc(p.nom); if (g.phase === 'fin') return `${esc(g.joueurs[g.vainqueur].nom)} règne sur Nuagine`; if (g.etape === 'defausse') return 'L\'orage gronde'; return n + ' ' + { pose: g.sous === 'refuge' ? 'choisit un refuge' : 'tend une passerelle', lancer: 'va lancer les dés', orage: 'déplace l\'orage', voler: 'choisit sa victime', jouer: g.gratuits ? 'ouvre un chantier' : 'commerce et bâtit' }[g.etape]; }
export function creerTable({ carte, seigneurs, chronique, bandeau, pancarte }, opts) {
  const peindre = creerCarteVue(carte, opts), effets = creerEffets(carte, { ambiance: true }), zone = pancarte.parentElement; let avant = null, mD, mA, file = Promise.resolve();
  const annonce = document.createElement('div'), fin = document.createElement('div'); annonce.className = 'annonce'; fin.className = 'victoire'; annonce.hidden = fin.hidden = true; zone.append(annonce, fin);
  const annoncer = (h, c, d = 1700) => { annonce.innerHTML = h; annonce.style.setProperty('--c', c); annonce.hidden = true; void annonce.offsetWidth; annonce.hidden = false; clearTimeout(mA); mA = setTimeout(() => annonce.hidden = true, d); };
  return (g, choix) => {
    peindre(g, choix); const C = k => G.EQUIPAGES[g.joueurs[k].mai].c, neuf = avant !== g ? effets.jouer(avant, g) : [];
    seigneurs.innerHTML = listeJoueurs(g); chronique.innerHTML = g.journal.slice(-7).reverse().map(j => `<li>${esc(j.t)}</li>`).join('');
    bandeau.innerHTML = g.phase === 'fin' ? `<b>${phrase(g)}</b>` : `<span>${g.etape === 'pose' ? 'Installation' : 'Tour ' + g.manche}</span><b>${phrase(g)}</b><span>${g.vent ? `Vent favorable : ${g.vent} · ` : ''}${g.but} points pour gagner</span>`;
    const d = neuf.find(e => e.t === 'des');
    if (d) { pancarte.className = 'pancarte des-pancarte'; pancarte.innerHTML = `<div class="des">${d.d.map(de).join('')}<b class="total ${d.d[0] + d.d[1] === 7 ? 'sept' : ''}">${d.d[0] + d.d[1]}</b></div>`; pancarte.hidden = false; clearTimeout(mD); mD = setTimeout(() => { pancarte.hidden = true; mD = 0; }, 2500); }
    else if (g.offre && g.phase === 'jeu') { clearTimeout(mD); mD = 0; pancarte.className = 'pancarte'; pancarte.innerHTML = `<p>${blason(g.joueurs[g.tour].mai)}<b>${esc(g.joueurs[g.tour].nom)}</b> propose ${lot(g.offre.donne)} contre ${lot(g.offre.veut)}</p><p class="reponses">${g.joueurs.map((p, k) => k === g.tour ? '' : `<span class="${g.offre.rep[k] === true ? 'oui' : g.offre.rep[k] === false ? 'non' : ''}">${blason(p.mai)}${g.offre.rep[k] === true ? 'Oui' : g.offre.rep[k] === false ? 'Non' : '…'}</span>`).join('')}</p>`; pancarte.hidden = false; }
    else if (!mD) pancarte.hidden = true;
    const t = neuf.find(e => e.t === 'titre'), i = neuf.find(e => e.t === 'invention'), to = neuf.find(e => e.t === 'tour');
    if (t) setTimeout(() => annoncer(`${blason(g.joueurs[t.k].mai)}<b>${t.q === 'pont' ? 'La plus longue passerelle' : 'La plus grande garde'}</b><span>+2 points</span>`, C(t.k), 2300), 500); else if (i) annoncer(`${iconeInv(i.c)}<b>${G.INVENTIONS[i.c].n}</b>`, C(i.k)); else if (to || (avant?.carte?.id !== g.carte.id && g.phase === 'jeu')) annoncer(`${blason(g.joueurs[g.tour].mai)}<b>${esc(g.joueurs[g.tour].nom)}</b>`, C(g.tour), 1500);
    if (g.phase === 'fin') { const v = g.joueurs[g.vainqueur], c = v.inv.filter(x => x.t === 'merveille').length; if (fin.hidden) setTimeout(() => { fin.hidden = !avant || avant.phase !== 'fin'; }, 700); fin.innerHTML = `<div class="rayons"></div><svg class="couronne" viewBox="-60 -60 120 110" aria-hidden="true"><path d="M0-52L13-18 50-15 22 8 31 44 0 24-31 44-22 8-50-15-13-18Z" fill="#ffd34d" stroke="#7a5200" stroke-width="4" stroke-linejoin="round"/><path d="M0-40L9-14" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>${blason(v.mai)}<h2>${esc(v.nom)}</h2><p>${v.pts} points${c ? `, dont ${pl(c, 'merveille')} gardée${c > 1 ? 's' : ''} secrète${c > 1 ? 's' : ''}` : ''}</p>`; } else fin.hidden = true;
    avant = g;
  };
}
