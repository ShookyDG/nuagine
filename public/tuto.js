// Moteur du tutoriel : une vraie partie, découpée en étapes, où l'on joue chaque action soi-même.
// Une étape : { t titre, d texte (ou fonctions), prep() prépare la partie, attend(m) dit si l'action convient (true ou un conseil), hasards [..] tirages imposés, fini() étape accomplie ?, montre sélecteur à éclairer, css règles en plus, bravo, pause }
export function creerTuto({ coach, etapes, rendre, agir }) {
  let i = 0, occupe = false, mot = ''; const style = document.createElement('style'); document.head.append(style); const lire = v => typeof v === 'function' ? v() : v ?? '';
  function dessiner() {
    const e = etapes[i], dernier = i === etapes.length - 1;
    coach.innerHTML = `<div class="tuto-barre" role="progressbar" aria-valuemin="1" aria-valuemax="${etapes.length}" aria-valuenow="${i + 1}"><i style="width:${100 * (i + 1) / etapes.length}%"></i></div><small>Leçon, étape ${i + 1} sur ${etapes.length}</small><h2>${lire(e.t)}</h2><p>${lire(e.d)}</p><p class="tuto-mot" role="status">${mot}</p><div class="tuto-boutons">${dernier ? '<a href="/local"><button class="fort">Jouer une partie</button></a><button data-encore>Refaire la leçon</button>' : `${e.attend ? '' : '<button class="fort" data-suite>Suivant</button>'}`}<a href="/"><button>${dernier ? 'Accueil' : 'Quitter'}</button></a></div>`;
    const s = lire(e.montre); style.textContent = (s && !occupe ? `${s} { outline: 4px solid var(--or) !important; outline-offset: 3px; animation: tuto-appel .7s infinite alternate !important; } @keyframes tuto-appel { to { outline-offset: 7px; } } ` : '') + (occupe ? '' : lire(e.css));
  }
  function aller(n) { i = n; mot = ''; occupe = false; etapes[i].prep?.(); rendre(); dessiner(); const c = coach.closest('.cote'); if (c) c.scrollTop = 0; coach.scrollIntoView({ block: 'nearest' }); }
  coach.addEventListener('click', e => { if (e.target.closest('[data-suite]') && !occupe) aller(i + 1); else if (e.target.closest('[data-encore]')) location.reload(); });
  function envoyer(m) {
    const e = etapes[i]; if (occupe) return; if (!e.attend) { mot = 'Lis l\'étape, puis appuie sur Suivant.'; return dessiner(); }
    const r = e.attend(m); if (r !== true) { mot = typeof r === 'string' ? r : lire(e.indice) || 'Pas tout de suite : suis la consigne.'; rendre(); return dessiner(); }
    const vrai = Math.random; if (e.hasards) { const l = [...e.hasards]; Math.random = () => l.length ? l.shift() : vrai(); } let err; try { err = agir(m); } finally { Math.random = vrai; } if (err) { mot = err; return dessiner(); }
    const fini = !e.fini || e.fini(); if (fini) { occupe = true; mot = lire(e.bravo) || 'Bien joué !'; } else mot = lire(e.encore); rendre(); dessiner(); if (fini) setTimeout(() => aller(i + 1), e.pause ?? 1700);
  }
  aller(0); return { envoyer, etape: () => i };
}
