// Musique d'ambiance et bruitages. La musique est public/musique.mp3, tous les bruitages sont fabriqués par le code.
const FONDU = 5; // secondes de fondu entre la fin et le début du morceau
let ac, maitre, busMusique, busEffets, echo, blanc, pistes = null, voulu = false, prefs = { m: .5, e: .8, muet: false };
try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem('son') || '{}') }; } catch { /* stockage bloqué */ }
const garder = () => { try { localStorage.setItem('son', JSON.stringify(prefs)); } catch { /* idem */ } };
export const enMarche = () => ac?.state === 'running';
function creer() {
  ac = new AudioContext(); maitre = ac.createGain(); maitre.connect(ac.destination); busMusique = ac.createGain(); busMusique.connect(maitre); busEffets = ac.createGain(); busEffets.connect(maitre);
  blanc = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = blanc.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const salle = ac.createBuffer(2, ac.sampleRate * 1.8, ac.sampleRate); for (const c of [0, 1]) { const s = salle.getChannelData(c); for (let i = 0; i < s.length; i++) s[i] = (Math.random() * 2 - 1) * (1 - i / s.length) ** 3; }
  echo = ac.createConvolver(); echo.buffer = salle; const g = ac.createGain(); g.gain.value = .22; echo.connect(g).connect(busEffets); appliquer(); ac.onstatechange = () => majBouton();
}
function appliquer() { if (!ac) return; const t = ac.currentTime; maitre.gain.setTargetAtTime(prefs.muet ? 0 : 1, t, .08); busMusique.gain.setTargetAtTime(prefs.m ** 1.6, t, .15); busEffets.gain.setTargetAtTime(prefs.e ** 1.3, t, .05); }
function reveil() { try { if (!ac) creer(); ac.resume().then(() => { if (voulu) lancerMusique(); majBouton(); }).catch(() => {}); } catch { /* pas de son sur cet appareil */ } }
addEventListener('pointerdown', reveil); addEventListener('keydown', reveil);
document.addEventListener('visibilitychange', () => { if (pistes) for (const p of pistes) if (document.hidden) { p.reprendre = !p.a.paused; p.a.pause(); } else if (p.reprendre) p.a.play().catch(() => {}); });

let charge = false;
async function lancerMusique() {
  if (pistes || charge || !enMarche()) return; charge = true;
  let source = '/musique.mp3'; try { const r = await fetch(source); if (!r.ok) throw 0; source = URL.createObjectURL(await r.blob()); } catch { /* lecture directe */ }
  pistes = [0, 1].map(() => { const a = new Audio(source), g = ac.createGain(); a.preload = 'auto'; g.gain.value = 0; ac.createMediaElementSource(a).connect(g).connect(busMusique); return { a, g }; });
  const jouer = (i, montee) => {
    const p = pistes[i], q = pistes[1 - i], t = ac.currentTime; p.a.currentTime = 0; p.a.play().catch(() => {}); p.g.gain.cancelScheduledValues(t); p.g.gain.setValueAtTime(0, t); p.g.gain.linearRampToValueAtTime(1, t + montee); let fait = false;
    p.a.ontimeupdate = () => { if (fait || !p.a.duration || p.a.currentTime < p.a.duration - FONDU) return; fait = true; const u = ac.currentTime; p.g.gain.setValueAtTime(1, u); p.g.gain.linearRampToValueAtTime(0, u + FONDU - .3); jouer(1 - i, FONDU - 1); };
    p.a.onended = () => { if (!fait) { fait = true; jouer(1 - i, .5); } }; q.g.gain.setValueAtTime(q.g.gain.value, t);
  };
  jouer(0, 2.5);
}
export function musique() { voulu = true; reveil(); }
// Baisse la musique pendant un moment fort.
function baisser(d) { if (!ac || !pistes) return; const t = ac.currentTime, v = prefs.m ** 1.6, g = busMusique.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v * .45, t, .08); g.setTargetAtTime(v, t + d, .6); }

// ---------- Briques sonores ----------
const env = (t, d, v, att = .008) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(d, att + .02)); g.connect(busEffets); g.connect(echo); return g; };
function note(f, t, d, { type = 'triangle', v = .16, f2 = f, att } = {}) { const o = ac.createOscillator(), a = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(f2, a + d); o.connect(env(a, d, v, att)); o.start(a); o.stop(a + d + .05); }
function souffle(t, d, { filtre = 'bandpass', f = 1000, f2 = f, q = 1, v = .3, att } = {}) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.currentTime + t; s.buffer = blanc; s.loop = true; b.type = filtre; b.Q.value = q; b.frequency.setValueAtTime(f, a); b.frequency.exponentialRampToValueAtTime(f2, a + d); s.connect(b).connect(env(a, d, v, att)); s.start(a, Math.random()); s.stop(a + d + .05); }
const tambour = (t, v = .6, f = 88) => { note(f, t, .32, { type: 'sine', v, f2: 40 }); souffle(t, .07, { filtre: 'lowpass', f: 900, v: v * .4 }); };
const cor = (f, t, d, v = .1) => { for (const [m, k] of [[1, 1], [2, .45], [3, .22], [1.004, .7]]) note(f * m, t, d, { type: 'sawtooth', v: v * k * .5, att: .07 }); };
const bois = (t, v = .3) => { note(420 + Math.random() * 120, t, .07, { type: 'square', v: v * .25, f2: 260 }); souffle(t, .04, { f: 1500, q: 2, v }); };
const cloche = (f, t, d = .9, v = .1) => { for (const [m, k] of [[1, 1], [2.01, .5], [3.02, .22], [5.1, .1]]) note(f * m, t, d / m ** .4, { type: 'sine', v: v * k }); };
const SONS = {
  clic: () => note(720, 0, .05, { v: .07, f2: 560 }), choix: () => { note(587, 0, .09, { v: .09 }); note(880, .06, .16, { v: .09 }); },
  tour: () => { cloche(659, 0); cloche(988, .14, 1.1); },
  des: () => { for (let i = 0; i < 12; i++) souffle(i * .06 + Math.random() * .03, .035, { f: 1500 + Math.random() * 1700, q: 5, v: .8 * (1 - i / 16) }); },
  recolte: () => [523, 659, 784, 988, 1175].forEach((f, i) => note(f, i * .07, .4, { v: .1 })),
  pont: () => { for (const t of [0, .1, .2, .3]) bois(t, .35); note(330, .32, .3, { v: .09, f2: 440 }); },
  refuge: () => { for (const t of [0, .13, .26]) bois(t, .45); cloche(784, .36, .8); cloche(1047, .46, .9, .07); },
  citadelle: () => { baisser(1.6); tambour(0, .4); for (const t of [.05, .16, .27]) bois(t, .4); [523, 659, 784, 1047].forEach((f, i) => cloche(f, .35 + i * .1, 1.3)); cor(262, .35, .9, .09); },
  orage: () => { baisser(1.6); souffle(0, .1, { filtre: 'highpass', f: 1800, v: .2 }); souffle(.05, 1.9, { filtre: 'lowpass', f: 420, f2: 60, v: .5, att: .05 }); note(52, 0, 1.3, { type: 'sine', v: .35, f2: 32 }); },
  vol: () => { souffle(0, .28, { f: 700, f2: 2800, q: 3, v: .18 }); note(880, .16, .16, { v: .08, f2: 440 }); }, perte: () => [494, 415, 330].forEach((f, i) => note(f, i * .1, .26, { v: .11 })),
  offre: () => { cloche(880, 0, .5); cloche(880, .16, .6); }, echange: () => { for (let i = 0; i < 5; i++) note(1800 + Math.random() * 900, i * .06, .12, { type: 'square', v: .025 }); cloche(1175, .3, .6, .07); },
  achat: () => { souffle(0, .3, { filtre: 'highpass', f: 2500, v: .1 }); cloche(740, .1, .7); }, invention: () => { baisser(1); [440, 554, 659, 880, 1109, 1319].forEach((f, i) => note(f, i * .055, .5, { type: 'sine', v: .1 })); },
  titre: () => { baisser(1.8); [[392, 0], [523, .16], [659, .32], [784, .5]].forEach(([f, t]) => cor(f, t, t === .5 ? 1 : .22, .13)); tambour(.5, .5); }, vent: () => souffle(0, 1.4, { f: 500, f2: 1400, q: 1.500, v: .2, att: .4 }), tonnerreLoin: () => souffle(0, 2.2, { filtre: 'lowpass', f: 170, f2: 50, v: .15, att: .35 }),
  victoire: () => { baisser(4); [[392, 0], [392, .16], [392, .32], [523, .48], [659, .8], [784, 1.12], [1047, 1.5]].forEach(([f, t]) => { cor(f / 2, t, t === 1.5 ? 2 : .36, .13); cloche(f, t, .9, .09); }); for (const t of [0, .48, 1.12, 1.5, 1.7, 1.9]) tambour(t, .6); },
  artifice: () => { souffle(0, .35, { f: 700, f2: 2600, q: 4, v: .05 }); souffle(.36, .6, { filtre: 'lowpass', f: 1500, f2: 200, v: .22 }); },
};
export function son(n) { if (enMarche() && !prefs.muet && !document.hidden) SONS[n]?.(); }

// ---------- Bouton et réglages ----------
let bouton, panneau, avecMusique = false, vuBouton = '';
const HP = o => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9Z" fill="currentColor"/><path d="${o ? 'M16 8q3 4 0 8M18.500 5q6 7 0 14' : 'M16 9l6 6M22 9l-6 6'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
function majBouton() { if (!bouton) return; const attend = avecMusique && !enMarche(), etat = attend + ',' + prefs.muet; if (etat === vuBouton) return; vuBouton = etat; bouton.innerHTML = HP(!prefs.muet && !attend) + (attend ? '<span>Lancer la musique</span>' : ''); bouton.setAttribute('aria-label', attend ? 'Lancer la musique' : 'Réglages du son'); bouton.classList.toggle('appel', attend); }
export function reglagesSon({ musique: m = false, pleinEcran = false } = {}) {
  avecMusique = m; const b = document.createElement('div'); b.className = 'son';
  b.innerHTML = `<div class="panneau" hidden>${m ? '<label>Musique<input type="range" min="0" max="1" step=".05" data-p="m"></label>' : ''}<label>Bruitages<input type="range" min="0" max="1" step=".05" data-p="e"></label><button data-muet></button></div><div class="son-barre">${pleinEcran && document.documentElement.requestFullscreen ? '<button data-plein aria-label="Plein écran"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.400"/></svg></button>' : ''}<button class="son-bouton"></button></div>`;
  document.body.append(b); bouton = b.querySelector('.son-bouton'); panneau = b.querySelector('.panneau'); const mu = b.querySelector('[data-muet]'), texte = () => mu.textContent = prefs.muet ? 'Remettre le son' : 'Couper le son'; texte();
  let appel = false; bouton.onpointerdown = () => appel = bouton.classList.contains('appel'); bouton.onclick = () => { if (appel) { appel = false; return; } panneau.hidden = !panneau.hidden; };
  b.querySelectorAll('[data-p]').forEach(i => { i.value = prefs[i.dataset.p]; i.oninput = () => { prefs[i.dataset.p] = +i.value; appliquer(); garder(); }; i.onchange = () => son('choix'); });
  mu.onclick = () => { prefs.muet = !prefs.muet; appliquer(); garder(); texte(); majBouton(); };
  b.querySelector('[data-plein]')?.addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); });
  addEventListener('pointerdown', e => { if (!b.contains(e.target)) panneau.hidden = true; }); if (m) musique(); majBouton();
}
