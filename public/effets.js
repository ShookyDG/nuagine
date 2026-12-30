// Ciel vivant et animations : nuages, oiseaux, cyclone, ressources qui s'envolent, chantiers, orage, feux d'artifice.
import { L, H } from './carte.js';
import { EQUIPAGES } from './jeu.js';
import { iconeURL } from './dessin.js';
import { son } from './son.js';
const TAU = Math.PI * 2, al = (a, b) => a + Math.random() * (b - a), CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;
function nuage(c, n = 26) { const e = document.createElement('canvas'); e.width = 300; e.height = 150; const x = e.getContext('2d'); for (let i = 0; i < n; i++) { const cx = al(60, 240), cy = 95 - Math.abs(cx - 150) * -.1 - al(0, 34) * (1 - Math.abs(cx - 150) / 130), r = al(20, 46), g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${c},.34)`); g.addColorStop(.6, `rgba(${c},.16)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(0, 0, 300, 150); } return e; }
let IMG; const images = () => IMG ??= { clairs: [0, 1, 2].map(() => nuage('255,255,255')), sombre: nuage('40,34,84'), ico: [0, 1, 2, 3, 4].map(r => { const i = new Image(); i.src = iconeURL(r); return i; }) };

export function creerEffets(el, { ambiance = false, telephone = false, couvre = false } = {}) {
  const fond = document.createElement('canvas'), cv = document.createElement('canvas'), xf = fond.getContext('2d'), x = cv.getContext('2d'); fond.className = 'effets derriere'; cv.className = 'effets'; if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  let P = [], g = null, carte = '', vu = 0, loin = [], pres = [], oiseaux = [], tourne = false, t0 = 0, qualite = 1, lent = 0, fete = 0, eclat = 0, trou = null, larg = 0, haut = 0, dpr = 1;
  const plus = (n, f) => { for (let i = 0; i < Math.ceil(n * (qualite ? 1 : .5)); i++) P.push({ age: 0, vie: 1, s: 3, vx: 0, vy: 0, g: 0, ...f(i) }); }, coul = k => EQUIPAGES[g.joueurs[k].mai].c, dans = (ms, f) => setTimeout(() => { if (cv.isConnected) f(); reveiller(); }, ms);
  const secouer = (n = 5, d = 400) => { if (!CALME) el.animate([0, 1, -1, .7, -.6, .3, 0].map(k => ({ transform: `translate(${k * n}px, ${-k * n * .6}px)` })), { duration: d }); };
  function peindre(p) {
    const q = p.age / p.vie; x.globalAlpha = Math.max(0, Math.min(1, q < .1 ? q * 10 : 1 - Math.max(0, (q - .55) / .45))); x.fillStyle = x.strokeStyle = p.c || '#fff';
    switch (p.k) {
      case 'trait': x.lineWidth = p.s * .6; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * .045, p.y - p.vy * .045); x.stroke(); break;
      case 'anneau': x.lineWidth = p.s * (1 - q) + 1; x.beginPath(); x.arc(p.x, p.y, Math.max(0, p.r * (1 - (1 - q) ** 3)), 0, TAU); x.stroke(); break;
      case 'confetti': x.save(); x.translate(p.x, p.y); x.rotate(p.r + p.age * p.vr); x.scale(1, Math.cos(p.age * 9 + p.r)); x.fillRect(-p.s, -p.s * .6, p.s * 2, p.s * 1.2); x.restore(); break;
      case 'bouffee': { const r = p.s * (1 + q * 1.8), I = p.sombre ? images().sombre : images().clairs[0]; x.globalAlpha *= .9; x.drawImage(I, p.x - r * 1.4, p.y - r * .9, r * 2.8, r * 1.6); break; }
      case 'icone': { if (p.age < 0) return; const m = Math.min(1, q / .35), f = q < .35 ? 0 : (q - .35) / .65, e = f * f, X = p.x + p.dx * m + (p.bx - p.x - p.dx) * e, Y = p.y - 46 * Math.sin(m * Math.PI / 2) + (p.by - p.y + 46) * e, s = p.s * (m < 1 ? .4 + .6 * m : 1 - f * .4); x.globalAlpha = q > .92 ? (1 - q) / .08 : 1; x.fillStyle = '#fffaf0'; x.strokeStyle = p.c; x.lineWidth = 4; x.beginPath(); x.arc(X, Y, s, 0, TAU); x.fill(); x.stroke(); x.drawImage(images().ico[p.res], X - s * .8, Y - s * .8, s * 1.6, s * 1.6); break; }
      case 'eclair': x.globalAlpha = q < .25 || (q > .4 && q < .6) ? 1 : .15; x.lineWidth = 4; x.lineJoin = 'round'; x.strokeStyle = '#fff6b0'; x.beginPath(); p.pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); break;
      default: x.beginPath(); x.arc(p.x, p.y, p.s, 0, TAU); x.fill();
    }
  }
  const gerbe = (X, Y, n, C, v = 260) => plus(n, () => { const a = al(0, TAU), w = al(v * .3, v); return { k: 'trait', x: X, y: Y, vx: Math.cos(a) * w, vy: Math.sin(a) * w - 60, g: 380, vie: al(.35, .8), s: al(2, 5), c: C[Math.floor(al(0, C.length))] }; }), confettis = (X, Y, n, C) => plus(n, () => ({ k: 'confetti', x: X, y: Y, vx: al(-200, 200), vy: al(-330, -90), g: 460, vie: al(1, 1.9), s: al(3, 6), r: al(0, 6), vr: al(-7, 7), c: C[Math.floor(al(0, C.length))] })), poussiere = (X, Y, n, s = 24) => plus(n, () => ({ k: 'bouffee', x: X + al(-18, 18), y: Y + al(-6, 14), vx: al(-30, 30), vy: al(-26, 6), vie: al(.5, 1), s: al(s * .6, s) })), anneau = (X, Y, r, c, s = 10) => P.push({ k: 'anneau', x: X, y: Y, r, s, c, age: 0, vie: .7 });
  const foudre = (X, Y) => { const pts = [[X + al(-30, 30), Y - 150]]; for (let y = Y - 130; y < Y; y += al(14, 28)) pts.push([X + al(-20, 20), y]); pts.push([X, Y]); P.push({ k: 'eclair', pts, age: 0, vie: .5 }); };
  function moment(e) {
    const c = g.carte, moi = !telephone || e.k === g.moi || e.de === g.moi || e.j === g.moi, s = n => moi && son(n), S = i => c.som[i];
    switch (e.t) {
      case 'des': s('des'); return 1050;
      case 'recolte': { const l = telephone ? e.gains.filter(q => q[1] === g.moi) : e.gains; if (l.length) son('recolte'); new Set(l.map(q => q[0])).forEach(i => anneau(c.iles[i].x, c.iles[i].y, c.R, '#fff6c8', 12)); l.forEach(([i, k, r], n) => { const t = c.iles[i]; P.push({ k: 'icone', res: r, x: t.x, y: t.y, dx: ((n * 37) % 61) - 30, bx: telephone ? L / 2 : L + 30, by: telephone ? H + 30 : 70 + k * 88, c: coul(k), s: telephone ? 34 : 24, age: -n * .09, vie: 1.7 }); }); return 700; }
      case 'pont': { const A = S(c.ar[e.i].a), B = S(c.ar[e.i].b), X = (A.x + B.x) / 2, Y = (A.y + B.y) / 2; s('pont'); poussiere(X, Y, 7, 18); gerbe(X, Y, 12, [coul(e.k), '#fff']); return 250; }
      case 'refuge': case 'citadelle': { const q = S(e.i), gd = e.t === 'citadelle'; s(e.t); poussiere(q.x, q.y + 6, gd ? 14 : 9, gd ? 34 : 25); anneau(q.x, q.y, gd ? 110 : 70, coul(e.k), gd ? 16 : 10); confettis(q.x, q.y - 14, gd ? 40 : 18, [coul(e.k), '#ffd34d', '#fff']); if (gd) secouer(4); return 500; }
      case 'orage': { const t = c.iles[e.i]; dans(850, () => { if (!telephone || g.bat.some((b, i) => b?.[0] === g.moi && c.iles[e.i].s.includes(i))) son('orage'); eclat = .5; for (let i = 0; i < 3; i++) dans(i * 130, () => foudre(t.x + al(-24, 24), t.y + 12)); secouer(6, 500); plus(10, () => ({ k: 'bouffee', sombre: true, x: t.x + al(-40, 40), y: t.y, vx: al(-40, 40), vy: al(-30, 10), vie: al(.8, 1.4), s: al(28, 46) })); }); return 1300; }
      case 'vol': s('vol'); return 300; case 'perte': s('perte'); return 250; case 'offre': son('offre'); return 200; case 'echange': s('echange'); return 300; case 'achat': s('achat'); return 300;
      case 'invention': if (!telephone) confettis(L / 2, H / 2, 30, [coul(e.k), '#ffd34d', '#b58bff']); s('invention'); return 500; case 'titre': s('titre'); return 600;
      case 'vent': if (!telephone) { son('vent'); plus(40, () => ({ k: 'trait', x: al(-200, L * .7), y: al(20, H - 20), vx: al(600, 1100), vy: 0, vie: al(.6, 1.2), s: al(2, 5), c: '#ffffff' })); } return 500;
      case 'tour': if (!telephone || e.k === g.moi) son('tour'); return 200; case 'fin': son('victoire'); fete = 14; return 0;
    } return 0;
  }
  function jouer(a, b) { g = b; if (!b.carte) return []; accrocher(); if (carte !== b.carte.id) { preparer(); vu = Math.max(0, ...b.evts.map(e => e.id)); reveiller(); return []; } const l = b.evts.filter(e => e.id > vu); let t = 0; for (const e of l) { vu = e.id; if (t) dans(t, () => moment(e)); const d = t ? { des: 1050, recolte: 700, orage: 1300, refuge: 500 }[e.t] ?? 250 : moment(e); t += d; } reveiller(); return l; }

  // ---------- Ciel ----------
  function preparer() {
    carte = g.carte.id; images(); loin = []; pres = []; oiseaux = []; trou = g.monde === 'cyclone' ? { x: g.carte.iles.reduce((s, t) => s + t.x, 0) / g.carte.iles.length, y: H / 2 - 4, r: g.carte.R * (g.carte.iles.length > 19 ? 2.5 : .95) } : null; if (trou) { const m = g.carte.som, q = g.carte.iles.filter(t => t.v.length > 3); trou.x = q.reduce((s, t) => s + t.x, 0) / q.length; void m; }
    loin = Array.from({ length: 15 }, (_, i) => ({ x: al(-300, L + 100), y: al(-40, H - 40), v: al(3, 11), s: al(.7, 2.1), i: i % 3, a: al(.5, .95) })).sort((a, b) => a.s - b.s); if (ambiance) { pres = Array.from({ length: 3 }, (_, i) => ({ x: al(-300, L), y: al(-60, H - 80), v: al(14, 24), s: al(1.4, 2.3), i })); oiseaux = Array.from({ length: 7 }, (_, i) => ({ x: al(-60, L), y: al(30, H - 60), v: al(18, 30), f: al(0, 6), s: al(4, 7) })); }
  }
  function arriere(d, t) {
    const X = xf; X.globalAlpha = .55; const s = X.createRadialGradient(190, 60, 0, 190, 60, 420); s.addColorStop(0, '#fffbe0'); s.addColorStop(.15, '#fff3c090'); s.addColorStop(1, '#fff3c000'); X.fillStyle = s; X.fillRect(-400, -400, L + 800, H + 800);
    for (const n of loin) { if (ambiance) n.x += n.v * d; if (n.x > L + 420) n.x = -760; X.globalAlpha = n.a * (g.monde === 'cyclone' ? .55 : .95); X.drawImage(images().clairs[n.i], n.x, n.y, 300 * n.s, 150 * n.s); }
    if (trou) { X.save(); X.translate(trou.x, trou.y); for (let i = 0; i < 26; i++) { const r = trou.r * (1.12 - i / 26), a = t * (.25 + i * .035) + i * 2.4; X.globalAlpha = .1 + i * .012; X.strokeStyle = i % 2 ? '#cfc4ff' : '#231c52'; X.lineWidth = trou.r * .11; X.beginPath(); X.ellipse(0, 0, Math.max(1, r), Math.max(1, r * .8), 0, a, a + 2.6); X.stroke(); } X.restore(); }
  }
  function devant(d, t) {
    x.strokeStyle = '#3a3466'; x.lineWidth = 1.900; x.lineCap = 'round'; for (const o of oiseaux) { o.x += o.v * d; if (o.x > L + 40) { o.x = -40; o.y = al(30, H - 60); } const b = Math.sin(t * 6 + o.f) * o.s * .6; x.globalAlpha = .7; x.beginPath(); x.moveTo(o.x - o.s * 1.500, o.y - b); x.quadraticCurveTo(o.x - o.s * .5, o.y - o.s * .5, o.x, o.y); x.quadraticCurveTo(o.x + o.s * .5, o.y - o.s * .5, o.x + o.s * 1.500, o.y - b); x.stroke(); }
    if (qualite) for (const n of pres) { n.x += n.v * d; if (n.x > L + 420) { n.x = -760; n.y = al(-60, H - 80); } x.globalAlpha = .22; x.drawImage(images().clairs[n.i], n.x, n.y, 300 * n.s, 150 * n.s); }
    const o = g.carte.iles[g.orage]; x.globalAlpha = .55; x.strokeStyle = '#dfe8ff'; x.lineWidth = 1.500; x.beginPath(); for (let i = 0; i < 14; i++) { const q = (t * 1.7 + i * .37) % 1, a = o.x - 36 + (i * 29) % 74 - q * 8, b = o.y + q * 44; x.moveTo(a, b); x.lineTo(a - 2, b + 9); } x.stroke(); if (Math.random() < d * .06) { foudre(o.x, o.y + 16); son('tonnerreLoin'); }
    if (g.monde === 'prisme' && Math.random() < d * 4) { const l = g.carte.iles.filter(i => i.r === 6), i = l[Math.floor(al(0, l.length))]; plus(1, () => ({ x: i.x + al(-45, 45), y: i.y + al(-40, 10), vy: al(-30, -10), vie: al(.7, 1.4), s: al(1.500, 3.500), c: ['#ff7a7a', '#ffe66b', '#7fdc8c', '#6bb8ff', '#b58bff'][Math.floor(al(0, 5))] })); }
  }
  const accrocher = () => { if (!cv.isConnected) { el.prepend(fond); el.append(cv); } };
  function image(ms) {
    if (document.hidden || !el.isConnected || !g) { tourne = false; return; } const brut = (ms - t0) / 1000, d = Math.max(0, Math.min(.05, brut)); t0 = ms; if (brut > .034 && brut < .5) { if (++lent > 90) qualite = 0; } else lent = Math.max(0, lent - .5);
    accrocher(); const w = el.clientWidth, h = el.clientHeight, r = Math.min(devicePixelRatio || 1, qualite ? 1.5 : 1), neuf = w !== larg || h !== haut || r !== dpr || !fond.dataset.p || fond.dataset.p !== carte; if (!w || !h) { tourne = false; return; } if (neuf) { larg = w; haut = h; dpr = r; fond.dataset.p = carte; for (const c of [cv, fond]) { c.width = w * r; c.height = h * r; } }
    const e = (couvre ? Math.max : Math.min)(w / L, h / H), T = c => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, cv.width, cv.height); c.setTransform(e * r, 0, 0, e * r, (w - L * e) / 2 * r, (h - H * e) / 2 * r); }, vit = ambiance && !CALME;
    if (vit || neuf) { T(xf); arriere(d, ms / 1000); } T(x); if (vit) devant(d, ms / 1000);
    if (fete > 0) { fete -= d; if (Math.random() < d * 2.6) { const X = al(120, 880), Y = al(90, 400), C = [['#ffd34d', '#fff'], ['#ef5b4c', '#ffd0a0'], ['#63b4ee', '#fff'], ['#8fe3a5', '#fff'], [coul(g.vainqueur), '#ffd34d']][Math.floor(al(0, 5))]; son('artifice'); dans(330, () => { plus(60, i => { const a = i / 60 * TAU, v = al(140, 260); return { k: 'trait', x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 130, vie: al(.9, 1.6), s: al(3, 6), c: C[i % 2] }; }); anneau(X, Y, 90, C[0], 5); }); } if (Math.random() < d * 12) plus(1, () => ({ k: 'confetti', x: al(0, L), y: -10, vx: al(-20, 20), vy: al(60, 130), g: 10, vie: al(4, 6), s: al(4, 7), r: al(0, 6), vr: al(-4, 4), c: ['#ffd34d', '#fff', coul(g.vainqueur)][Math.floor(al(0, 3))] })); }
    const l = P; P = []; for (const p of l) { p.age += d; if (p.age >= p.vie) continue; if (p.vx !== undefined) { p.vy += p.g * d; p.x += p.vx * d; p.y += p.vy * d; } peindre(p); P.push(p); }
    if (eclat > .01) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = eclat * .6; x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); eclat *= .86; }
    if (vit || P.length || fete > 0) requestAnimationFrame(image); else tourne = false;
  }
  function reveiller() { if (tourne || document.hidden) return; tourne = true; t0 = performance.now(); requestAnimationFrame(image); }
  document.addEventListener('visibilitychange', reveiller); addEventListener('resize', reveiller);
  return { jouer, regarder(b) { g = b; accrocher(); if (carte !== b.carte.id) preparer(); reveiller(); } };
}
