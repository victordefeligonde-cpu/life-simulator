// La ville réelle : bâtiments extrudés, rues, parcs, rivières, arbres et volcans à l'horizon.
import { T, Kit, MATIERES } from './kit.js';
import { Plan } from './plan.js';
import { Hasard, hacher, borne, mix } from '../util.js';

export const TOITS = ['#b3674b', '#a65a45', '#bb7a5a', '#985545', '#ad6c52'];
const FACADES = ['#efe4d0', '#e8d6b8', '#f3ead9', '#e2c9a6', '#dcd3c4', '#eadfce', '#f0d9c0', '#d8cdbb', '#e9e2d6', '#d9c9b4'];
const C = (h) => new T.Color(h);

export function fenetres(kit, w, h, d, o = {}) {
  const { etages = Math.max(1, Math.floor(h / 3)), bas = 0, pas = 2.6, taille = [1.05, 1.5], rng, volets = null, cotes = [0, 1, 2, 3], cadre = '#f7f4ee', allume = 0.45 } = o, he = h / etages;
  for (const c of cotes) {
    const L = c % 2 ? d : w, P = c % 2 ? w : d, n = Math.max(1, Math.floor((L - 1) / pas)), ry = c * Math.PI / 2, s = Math.sin(ry), co = Math.cos(ry);
    for (let e = bas; e < etages; e++) for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * (L - 1) / n, y = e * he + he * 0.3, k = P / 2 + 0.03, pos = (du, dk) => [co * (u + du) + s * (k + dk), -s * (u + du) + co * (k + dk)];
      let [x, z] = pos(0, 0); kit.panneau(x, y - 0.08, z, taille[0] + 0.2, taille[1] + 0.2, cadre, 'mat', ry);
      [x, z] = pos(0, 0.03); kit.panneau(x, y, z, taille[0], taille[1], '#6f8ba3', rng.chance(allume) ? 'vitre' : 'vitreOff', ry);
      if (volets) for (const q of [-1, 1]) { [x, z] = pos(q * (taille[0] / 2 + 0.28), 0.02); kit.panneau(x, y, z, 0.36, taille[1], volets, 'mat', ry); }
    }
  }
}
export function arbre(kit, x, y, z, s, genre) {
  const v = [['#6f8f55', '#819f63'], ['#577a55', '#698c62'], ['#8aa565', '#9ab374'], ['#a08850', '#b1985c']][genre % 4];
  kit.cyl(x, y, z, 0.16 * s, 1.5 * s, '#7a5c45', 'mat', { r2: 0.11 * s, seg: 7 });
  if (genre === 1) for (let i = 0; i < 3; i++) kit.cyl(x, y + (0.9 + i * 0.95) * s, z, (1.25 - i * 0.32) * s, 1.5 * s, v[i % 2], 'mat', { r2: 0.05, seg: 9 });
  else { kit.caillou(x, y + 2.5 * s, z, 1.25 * s, v[0], 'mat', { sy: 0.95 }); kit.caillou(x + 0.65 * s, y + 2.1 * s, z + 0.35 * s, 0.85 * s, v[1]); kit.caillou(x - 0.6 * s, y + 2.2 * s, z - 0.3 * s, 0.9 * s, v[1]); kit.caillou(x + 0.1 * s, y + 3.2 * s, z - 0.15 * s, 0.8 * s, v[1]); }
}
export function voiture(k, c, suv = false) {
  const h = suv ? 1.05 : 0.85, l = suv ? 4.6 : 4;
  k.douce(0, 0.34, 0, 1.8, h * 0.72, l, c, 0.3, 'lisse'); k.douce(0, 0.34 + h * 0.62, suv ? -0.25 : -0.2, 1.62, suv ? 0.74 : 0.6, l * (suv ? 0.66 : 0.52), suv ? c : '#26323d', 0.26, 'lisse');
  k.boite(0, 0.42 + h * 0.66, suv ? -0.25 : -0.2, 1.66, suv ? 0.42 : 0.36, l * (suv ? 0.58 : 0.44), '#20303c', 'vitreOff'); k.boite(0, 0.42 + h * 0.66, suv ? -0.25 : -0.2, 1.4, suv ? 0.42 : 0.36, l * (suv ? 0.67 : 0.53), '#20303c', 'vitreOff');
  for (const x of [-0.82, 0.82]) for (const z of [-l * 0.31, l * 0.31]) { k.cyl(x - 0.11, 0.34, z, 0.34, 0.22, '#1d1f23', 'mat', { rz: -Math.PI / 2 }); k.cyl(x + (x > 0 ? 0.1 : -0.13), 0.34, z, 0.19, 0.03, '#b8bdc4', 'metal', { rz: -Math.PI / 2 }); }
  for (const x of [-0.62, 0.62]) { k.douce(x, 0.62, l / 2 - 0.04, 0.36, 0.16, 0.08, '#fff6df', 0.03, 'lampe'); k.douce(x, 0.66, -l / 2 + 0.03, 0.34, 0.13, 0.06, '#b3261e', 0.02); }
  if (suv) { k.boite(0, 0.6, l / 2 + 0.005, 0.7, 0.22, 0.04, '#9aa0a8', 'metal'); for (const x of [-0.7, 0.7]) k.boite(x, 1.78, -0.25, 0.06, 0.06, 2.6, '#aeb3ba', 'metal'); }
}

// Petite citadine arrondie à cinq portes, toit haut et capot court (type C3)
export function citadine(k, c) {
  const noir = '#0e0f12', gris = '#8d939c';
  k.douce(0, 0.3, 0.02, 1.74, 0.72, 3.9, c, 0.32, 'lisse'); k.douce(0, 0.5, 1.28, 1.66, 0.5, 1.2, c, 0.26, 'lisse'); // caisse et capot bombé
  k.douce(0, 0.86, -0.36, 1.56, 0.66, 2.35, c, 0.32, 'lisse'); // pavillon
  k.boite(0, 1.0, -0.36, 1.6, 0.34, 1.78, '#1b2731', 'vitreOff'); k.boite(0, 1.0, -0.36, 1.3, 0.36, 2.37, '#1b2731', 'vitreOff'); // vitrage
  for (const x of [-0.885, 0.885]) { k.douce(x, 0.46, -0.05, 0.05, 0.16, 1.5, '#23252a', 0.02); k.boite(x * 0.99, 0.97, 0.55, 0.16, 0.12, 0.1, noir); } // baguettes de portes, rétroviseurs
  for (const x of [-0.8, 0.8]) for (const z of [-1.22, 1.22]) { k.cyl(x - 0.11, 0.32, z, 0.32, 0.22, '#17181b', 'mat', { rz: -Math.PI / 2 }); k.cyl(x + (x > 0 ? 0.1 : -0.13), 0.32, z, 0.19, 0.03, gris, 'metal', { rz: -Math.PI / 2 }); }
  for (const x of [-0.62, 0.62]) { k.douce(x, 0.82, 1.86, 0.42, 0.07, 0.1, '#ffffff', 0.02, 'lampe'); k.douce(x, 0.62, 1.93, 0.34, 0.17, 0.08, '#fff6df', 0.03, 'lampe'); k.douce(x * 1.08, 0.84, -1.9, 0.26, 0.2, 0.08, '#b3261e', 0.03); }
  k.boite(0, 0.84, 1.93, 0.92, 0.025, 0.04, gris, 'metal'); k.boite(0, 0.4, 1.96, 1.1, 0.18, 0.05, noir); k.boite(0, 0.56, -1.95, 0.52, 0.12, 0.03, '#f2f1ed'); k.boite(0, 0.46, 1.985, 0.52, 0.11, 0.02, '#f2f1ed');
}

// ── Texture de façade : 8 colonnes x 8 étages ; l'étage 0 est le rez-de-chaussée ──
const COL = 8, RANG = 8;
function textureFacade() {
  const S = 1024, P = S / COL, jour = document.createElement('canvas'), nuit = document.createElement('canvas'); jour.width = jour.height = nuit.width = nuit.height = S; const j = jour.getContext('2d'), n = nuit.getContext('2d'), r = new Hasard(77);
  j.fillStyle = '#ffffff'; j.fillRect(0, 0, S, S); n.fillStyle = '#000'; n.fillRect(0, 0, S, S);
  for (let y = 0; y < RANG; y++) for (let x = 0; x < COL; x++) {
    const X = x * P, Y = S - (y + 1) * P, lu = r.chance(0.42), teinte = r.choix(['#ffd18a', '#ffc06a', '#ffe2b3', '#f7b765']); const vitre = (a, b, w, h) => { const g = j.createLinearGradient(a, b, a + w * 0.4, b + h); g.addColorStop(0, '#8fa9bd'); g.addColorStop(0.5, '#5d768b'); g.addColorStop(1, '#4a6074'); j.fillStyle = g; j.fillRect(a, b, w, h); if (lu) { n.fillStyle = teinte; n.globalAlpha = r.entre(0.55, 1); n.fillRect(a, b, w, h); n.globalAlpha = 1; } };
    if (y === 0) {
      const type = x % 4; j.fillStyle = 'rgba(70,66,64,.28)'; j.fillRect(X, Y + P * 0.82, P, P * 0.18);
      if (type === 0) { j.fillStyle = r.choix(['#5a6f63', '#6e4b3c', '#4c5f78', '#8a4a3c']); j.fillRect(X + P * 0.34, Y + P * 0.24, P * 0.32, P * 0.76); j.fillStyle = 'rgba(255,255,255,.25)'; j.fillRect(X + P * 0.38, Y + P * 0.3, P * 0.24, P * 0.18); }
      else if (type === 2) { j.fillStyle = '#d8d3c8'; j.fillRect(X + P * 0.12, Y + P * 0.28, P * 0.76, P * 0.72); for (let i = 0; i < 6; i++) { j.fillStyle = 'rgba(90,90,90,.16)'; j.fillRect(X + P * 0.12, Y + P * (0.34 + i * 0.11), P * 0.76, 2); } }
      else { j.fillStyle = '#f3efe6'; j.fillRect(X + P * 0.25, Y + P * 0.24, P * 0.5, P * 0.5); vitre(X + P * 0.28, Y + P * 0.27, P * 0.44, P * 0.44); j.fillStyle = '#f3efe6'; j.fillRect(X + P * 0.49, Y + P * 0.27, P * 0.02, P * 0.44); }
    } else {
      const l = y % 3 === 0 ? 0.36 : 0.32, h = 0.54, a = X + P * (0.5 - l / 2), b = Y + P * 0.22; j.fillStyle = '#f8f4ea'; j.fillRect(a - P * 0.035, b - P * 0.035, P * (l + 0.07), P * (h + 0.07)); vitre(a, b, P * l, P * h); j.fillStyle = '#f8f4ea'; j.fillRect(X + P * 0.49, b, P * 0.02, P * h); j.fillRect(a, b + P * h * 0.36, P * l, P * 0.015);
      j.fillStyle = 'rgba(80,70,60,.22)'; j.fillRect(a - P * 0.05, b + P * (h + 0.035), P * (l + 0.1), P * 0.025); // appui
      if (x % 2) { j.fillStyle = ['#9fb0a4', '#b99a84', '#a9b6c4', '#8f9d92'][(x >> 1) % 4]; for (const q of [a - P * 0.16, a + P * l + P * 0.035]) j.fillRect(q, b - P * 0.02, P * 0.125, P * (h + 0.04)); }
    }
    j.fillStyle = 'rgba(120,108,92,.12)'; j.fillRect(X, Y + P - 2, P, 2);
  }
  const tx = (c, srgb) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t; };
  return [tx(jour), tx(nuit)];
}
let matMur = null, matToit = null;
export function matieresVille() {
  if (!matMur) { const [a, b] = textureFacade(); matMur = new T.MeshStandardMaterial({ map: a, emissiveMap: b, emissive: C('#ffffff'), emissiveIntensity: 0, vertexColors: true, roughness: 0.9 }); matToit = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide }); }
  return { matMur, matToit };
}

class Tas { // accumulateur de géométrie en tableaux typés : une ville entière doit tenir dans un iPhone
  constructor(uv) { this.k = 0; this.cap = 1536; this.p = new Float32Array(this.cap * 3); this.n = new Int8Array(this.cap * 3); this.c = new Uint8Array(this.cap * 3); this.u = uv ? new Float32Array(this.cap * 2) : null; }
  grandir() { this.cap = Math.ceil(this.cap * 1.7); const g = (a, n) => { const b = new a.constructor(this.cap * n); b.set(a); return b; }; this.p = g(this.p, 3); this.n = g(this.n, 3); this.c = g(this.c, 3); if (this.u) this.u = g(this.u, 2); }
  som(v, n, col, u) { const i = this.k * 3; this.p[i] = v[0]; this.p[i + 1] = v[1]; this.p[i + 2] = v[2]; this.n[i] = Math.round(n[0] * 127); this.n[i + 1] = Math.round(n[1] * 127); this.n[i + 2] = Math.round(n[2] * 127); this.c[i] = borne(col[0], 0, 1) * 255; this.c[i + 1] = borne(col[1], 0, 1) * 255; this.c[i + 2] = borne(col[2], 0, 1) * 255; if (this.u) { this.u[this.k * 2] = u[0]; this.u[this.k * 2 + 1] = u[1]; } this.k++; }
  tri(a, b, c, n, col, ua, ub, uc) {
    if (this.k + 3 > this.cap) this.grandir();
    // face toujours tournée du côté de sa normale, sinon elle serait éclairée à l'envers
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2]; if ((y1 * z2 - z1 * y2) * n[0] + (z1 * x2 - x1 * z2) * n[1] + (x1 * y2 - y1 * x2) * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    this.som(a, n, col, ua); this.som(b, n, col, ub); this.som(c, n, col, uc); }
  maille(mat) {
    if (!this.k) return null; const g = new T.BufferGeometry(), at = (a, n, norme) => new T.BufferAttribute(a.slice(0, this.k * n), n, norme);
    g.setAttribute('position', at(this.p, 3)); g.setAttribute('normal', at(this.n, 3, true)); g.setAttribute('color', at(this.c, 3, true)); if (this.u) g.setAttribute('uv', at(this.u, 2)); g.computeBoundingSphere();
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; this.p = this.n = this.c = this.u = null; return m;
  }
}
const aire = (p) => { let a = 0; for (let i = 0, n = p.length; i < n; i++) { const q = p[(i + 1) % n]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
export function boiteOrientee(p) { // plus petit rectangle englobant, aligné sur un des côtés
  let b = null; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length], L = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); if (L < 1.5) continue; const ux = (q[0] - p[i][0]) / L, uz = (q[1] - p[i][1]) / L; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const r of p) { const a = r[0] * ux + r[1] * uz, c = -r[0] * uz + r[1] * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, c); b1 = Math.max(b1, c); } const S = (a1 - a0) * (b1 - b0); if (!b || S < b.S) b = { S, ux, uz, a0, a1, b0, b1 }; }
  return b;
}

function extruder(anneaux, h, opt, murs, toits, rng) {
  const p = anneaux[0], fac = C(opt.fac), toit = C(opt.toit), F = [fac.r, fac.g, fac.b], R = [toit.r, toit.g, toit.b], n = borne(Math.round(h / 3), 1, 40), fh = h / n, S = Math.abs(aire(p)), rang = 1 + rng.entier(0, 6);
  for (const an of anneaux) {
    const L = an.length, s = (aire(an) > 0 ? 1 : -1) * (an === p ? 1 : -1); let col = rng.entier(0, 7);
    for (let i = 0; i < L; i++) {
      const a = an[i], b = an[(i + 1) % L], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.05) continue; const N = [dz / l * s, 0, -dx / l * s], m = l < 1.7 || opt.nu ? 0 : Math.max(1, Math.round(l / 3.1)); let u0 = col / COL, u1 = (col + m) / COL; if (!m) u0 = u1 = (col + 0.02) / COL; col = (col + m) % COL;
      const quad = (y0, y1, v0, v1) => { const A = [a[0], y0, a[1]], B = [b[0], y0, b[1]], Cc = [b[0], y1, b[1]], D = [a[0], y1, a[1]]; const ok = s > 0; ok ? (murs.tri(A, Cc, B, N, F, [u0, v0], [u1, v1], [u1, v0]), murs.tri(A, D, Cc, N, F, [u0, v0], [u0, v1], [u1, v1])) : (murs.tri(A, B, Cc, N, F, [u0, v0], [u1, v0], [u1, v1]), murs.tri(A, Cc, D, N, F, [u0, v0], [u1, v1], [u0, v1])); };
      quad(0, fh, 0, 1 / RANG); let e = 1, r = rang; while (e < n) { const k = Math.min(n - e, RANG - r); quad(e * fh, (e + k) * fh, r / RANG, (r + k) / RANG); e += k; r = 1; }
    }
  }
  // Toiture
  const bo = anneaux.length === 1 && S < 620 && h < 24 && p.length <= 9 ? boiteOrientee(p) : null;
  if (bo && S / bo.S > 0.86 && !opt.plat) {
    const W = bo.a1 - bo.a0 + 0.7, D = bo.b1 - bo.b0 + 0.7, ca = (bo.a0 + bo.a1) / 2, cb = (bo.b0 + bo.b1) / 2, P = (a, b, y) => [(ca + a) * bo.ux - (cb + b) * bo.uz, y, (ca + a) * bo.uz + (cb + b) * bo.ux], long = W >= D, w = long ? W : D, d = long ? D : W, H = Math.min(4.2, d * 0.27), croupe = opt.croupe ? Math.min(w / 2 - 0.05, d / 2) : 0, q = (u, v, y) => (long ? P(u, v, y) : P(-v, u, y)), y0 = h - 0.12;
    const A = q(-w / 2, -d / 2, y0), B = q(w / 2, -d / 2, y0), E = q(w / 2, d / 2, y0), G = q(-w / 2, d / 2, y0), M = q(-w / 2 + croupe, 0, h + H), K = q(w / 2 - croupe, 0, h + H);
    const tri = (a, b, c, t) => { const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0]; const l = Math.hypot(nx, ny, nz) || 1; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; } toits.tri(a, b, c, [nx / l, ny / l, nz / l], t || R); };
    tri(A, K, B); tri(A, M, K); tri(G, E, K); tri(G, K, M);
    if (croupe) { tri(A, G, M); tri(B, K, E); } else { const pignon = (a, b, c, s) => { const N = [bo.ux * s, 0, bo.uz * s]; if (!long) { N[0] = -bo.uz * s; N[2] = bo.ux * s; } toits.tri(a, b, c, N, F); }; pignon(A, G, M, -1); pignon(B, K, E, 1); }
    if (S > 60 && rng.chance(0.6)) { const c = q(w * 0.22, d * 0.1, 0), z = 0.4, y1 = h + H * 0.45, y2 = h + H + 0.8, b = [[-z, -z], [z, -z], [z, z], [-z, z]].map(([a, b]) => [c[0] + a, c[2] + b]), cc = [0.72, 0.58, 0.48]; for (let i = 0; i < 4; i++) { const a = b[i], e = b[(i + 1) % 4], N = [(a[0] + e[0]) / 2 - c[0], 0, (a[1] + e[1]) / 2 - c[2]].map((v) => v / z); toits.tri([a[0], y1, a[1]], [e[0], y2, e[1]], [e[0], y1, e[1]], N, cc); toits.tri([a[0], y1, a[1]], [a[0], y2, a[1]], [e[0], y2, e[1]], N, cc); } toits.tri([b[0][0], y2, b[0][1]], [b[2][0], y2, b[2][1]], [b[1][0], y2, b[1][1]], [0, 1, 0], cc); toits.tri([b[0][0], y2, b[0][1]], [b[3][0], y2, b[3][1]], [b[2][0], y2, b[2][1]], [0, 1, 0], cc); }
    return;
  }
  const V = (a) => a.map(([x, z]) => new T.Vector2(x, z)); let haut = p, y = h; const trous = anneaux.slice(1);
  if (!opt.plat && !trous.length && p.length >= 4) { // pans coupés : le contour rentre vers l'intérieur
    const s = aire(p) > 0 ? 1 : -1, e = Math.min(3.4, Math.sqrt(S) / 4.5), q = p.map((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, l2 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, n1 = [-(b[1] - a[1]) / l1 * s, (b[0] - a[0]) / l1 * s], n2 = [-(c[1] - b[1]) / l2 * s, (c[0] - b[0]) / l2 * s], k = 1 + n1[0] * n2[0] + n1[1] * n2[1]; return k < 0.25 ? null : [b[0] + (n1[0] + n2[0]) / k * e, b[1] + (n1[1] + n2[1]) / k * e]; });
    const ok = q.every(Boolean) && q.every((a, i) => { const b = q[(i + 1) % q.length], c = p[i], d = p[(i + 1) % p.length]; return (b[0] - a[0]) * (d[0] - c[0]) + (b[1] - a[1]) * (d[1] - c[1]) > 0; }) && Math.abs(aire(q)) > S * 0.12;
    if (ok) { const H = e * 0.55; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = q[(i + 1) % p.length], d = q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, N = [(b[1] - a[1]) / l * s * 0.48, 0.87, -(b[0] - a[0]) / l * s * 0.48]; toits.tri([a[0], h, a[1]], [b[0], h, b[1]], [c[0], h + H, c[1]], N, R); toits.tri([a[0], h, a[1]], [c[0], h + H, c[1]], [d[0], h + H, d[1]], N, R); } haut = q; y = h + H; }
  }
  try { const f = T.ShapeUtils.triangulateShape(V(haut), trous.map(V)), tous = [haut, ...trous].flat(); for (const [a, b, c] of f) toits.tri([tous[a][0], y, tous[a][1]], [tous[b][0], y, tous[b][1]], [tous[c][0], y, tous[c][1]], [0, 1, 0], R); } catch { /* contour illisible */ }
}

const LARG = [13, 10.5, 8.5, 6.6, 4.4, 6, 2.2];
const COUL = ['#7c7e84', '#808288', '#85878d', '#8b8d92', '#9a9a99', '#cfc8bb', '#cdbf9f'];

export function construireVille(plan, lieux) {
  const g = new T.Group(), rng = new Hasard(4242), { matMur, matToit } = matieresVille();
  // Emprises des lieux modélisés en détail : on y retire les bâtiments du plan
  const empr = lieux.filter((l) => !l.ville && !l.loin).map((l) => { const r = (l.rot || 0) * Math.PI / 180, [w, d, ox, oz] = l.emprise || [l.w + 1, l.d + 1, 0, 0]; return { x: l.x, z: l.z, c: Math.cos(r), s: Math.sin(r), w: w / 2, d: d / 2, ox: ox || 0, oz: oz || 0 }; });
  const dedans = (x, z, m = 0) => empr.some((e) => { const dx = x - e.x, dz = z - e.z, a = dx * e.c - dz * e.s - e.ox, b = dx * e.s + dz * e.c - e.oz; return Math.abs(a) < e.w + m && Math.abs(b) < e.d + m; });

  // Carte d'occupation : sert à la couleur du sol et à la plantation des arbres
  const R0 = 4300, N = 2150, G = 86, petit = globalThis.matchMedia?.('(pointer: coarse)').matches, occ = document.createElement('canvas'); occ.width = occ.height = N; const o = occ.getContext('2d', { willReadFrequently: true }), q = (v) => (v + R0) / (2 * R0) * N;
  const poly = (c, p, f) => { c.beginPath(); p.forEach(([x, z], i) => i ? c.lineTo(f(x), f(z)) : c.moveTo(f(x), f(z))); c.closePath(); c.fill(); };
  o.fillStyle = '#000'; o.fillRect(0, 0, N, N); o.fillStyle = '#f00';

  // Bâtiments, par carreaux
  const TU = 520, tuiles = new Map(), bats = []; const tuile = (x, z) => { const k = Math.floor(x / TU) + ',' + Math.floor(z / TU); let t = tuiles.get(k); if (!t) tuiles.set(k, t = { m: new Tas(true), t: new Tas(false) }); return t; };
  const leger = petit; // téléphones et tablettes : les petites annexes lointaines sont ignorées
  for (const [hh, genre, ...an] of plan.bat) {
    const A = an.map(Plan.deplier), p = A[0]; let cx = 0, cz = 0; for (const v of p) { cx += v[0]; cz += v[1]; } cx /= p.length; cz /= p.length;
    if (dedans(cx, cz, 2) || p.some((v) => dedans(v[0], v[1], -0.5))) continue;
    poly(o, p, q); const h = hh / 10, S = Math.abs(aire(p)); if (leger && S < 48 && cx * cx + cz * cz > 8e5) continue; const centre = Math.hypot(cx, cz) < 620, t = tuile(cx, cz), vieux = centre && rng.chance(0.85), plat = genre === 1 || S > 900 || h > 22;
    extruder(A, h, { nu: genre === 2, fac: genre === 2 ? '#4a4a50' : plat && !vieux ? rng.choix(['#d9d8d2', '#cfd1d0', '#e3ddd0', '#c9c2b6']) : rng.choix(FACADES), toit: genre === 2 ? '#5b5f68' : plat && !vieux ? rng.choix(['#a9a79f', '#b7b3a8', '#9c9a94']) : rng.choix(TOITS), plat: plat && !(vieux && S < 1500), croupe: rng.chance(0.45) }, t.m, t.t, rng); bats.push([cx, cz, h]);
  }
  for (const t of tuiles.values()) for (const m of [t.m.maille(matMur), t.t.maille(matToit)]) if (m) g.add(m);

  // Rues : trottoirs puis chaussées
  o.strokeStyle = '#0f0'; o.lineCap = 'round'; const strates = [new Tas(), new Tas(), new Tas(), new Tas()], rond = (tas, p, r, y, c) => { const n = 12; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; tas.tri([p[0], y, p[1]], [p[0] + Math.cos(b) * r, y, p[1] + Math.sin(b) * r], [p[0] + Math.cos(a) * r, y, p[1] + Math.sin(a) * r], [0, 1, 0], c); } };
  const ruban = (tas, p, l, y, c) => { let pa = null, pb = null; for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[i], d = p[Math.min(p.length - 1, i + 1)]; let x1 = b[0] - a[0], z1 = b[1] - a[1], x2 = d[0] - b[0], z2 = d[1] - b[1]; const l1 = Math.hypot(x1, z1), l2 = Math.hypot(x2, z2); if (!l1) { x1 = x2; z1 = z2; } if (!l2) { x2 = x1; z2 = z1; } const n1 = Math.hypot(x1, z1) || 1, n2 = Math.hypot(x2, z2) || 1, nx = -(z1 / n1 + z2 / n2), nz = x1 / n1 + x2 / n2, k = Math.max(0.6, (nx * nx + nz * nz) / 2), mx = nx / k * l / 2, mz = nz / k * l / 2, A = [b[0] + mx, y, b[1] + mz], B = [b[0] - mx, y, b[1] - mz]; if (pa) { tas.tri(pa, A, pb, [0, 1, 0], c); tas.tri(A, B, pb, [0, 1, 0], c); } pa = A; pb = B; } };
  const rgb = (h) => { const c = C(h); return [c.r, c.g, c.b]; }, trot = rgb('#d5d0c5'), coul = COUL.map(rgb), blanc = rgb('#e9e6de');
  for (const r of plan.rues) {
    const l = r.l || LARG[r.c], pont = r.f & 2; if (r.f & 1) continue; // tunnels
    o.lineWidth = (l + 4) / (2 * R0) * N; o.beginPath(); r.p.forEach(([x, z], i) => i ? o.lineTo(q(x), q(z)) : o.moveTo(q(x), q(z))); o.stroke();
    if (r.c <= 3) { ruban(strates[0], r.p, l + 3.4, 0.07, trot); rond(strates[0], r.p[0], l / 2 + 1.7, 0.07, trot); rond(strates[0], r.p.at(-1), l / 2 + 1.7, 0.07, trot); ruban(strates[1], r.p, l, 0.13, coul[r.c]); rond(strates[1], r.p[0], l / 2, 0.13, coul[r.c]); rond(strates[1], r.p.at(-1), l / 2, 0.13, coul[r.c]); }
    else { ruban(strates[2], r.p, l, r.c === 5 ? 0.1 : 0.09, coul[r.c]); rond(strates[2], r.p[0], l / 2, r.c === 5 ? 0.1 : 0.09, coul[r.c]); rond(strates[2], r.p.at(-1), l / 2, r.c === 5 ? 0.1 : 0.09, coul[r.c]); }
    if (r.c <= 2) { let reste = 3; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = reste; while (s + 3 < L) { const k = s / L, e = (s + 3) / L; ruban(strates[3], [[mix(a[0], b[0], k), mix(a[1], b[1], k)], [mix(a[0], b[0], e), mix(a[1], b[1], e)]], 0.18, 0.17, blanc); s += 9; } reste = Math.max(0, s - L); } }
  }
  const matRoute = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, side: T.DoubleSide, emissive: C('#ffb866'), emissiveIntensity: 0 }); for (const s of strates) { const m = s.maille(matRoute); if (m) { m.castShadow = false; g.add(m); } }
  // Voies ferrées
  const fer = new Tas(), cf = rgb('#8f877c'), ca = rgb('#5f5c5a'); for (const p of plan.rails) { ruban(fer, p, 3.6, 0.05, cf); ruban(fer, p.map((v) => v), 0.9, 0.11, ca); } { const m = fer.maille(matRoute); if (m) { m.castShadow = false; g.add(m); } }

  // Sol peint : densité bâtie, parcs, eau, bois
  const im = o.getImageData(0, 0, N, N).data, occupe = (x, z) => { const a = Math.round(q(x)), b = Math.round(q(z)); if (a < 0 || b < 0 || a >= N || b >= N) return false; const i = (b * N + a) * 4; return im[i] > 60 || im[i + 1] > 60; };
  const S = petit ? 2048 : 3072, sc = document.createElement('canvas'); sc.width = sc.height = S; const c = sc.getContext('2d'), k = (v) => (v + R0) / (2 * R0) * S; c.fillStyle = '#a3b088'; c.fillRect(0, 0, S, S);
  const flou = document.createElement('canvas'); flou.width = flou.height = G; const fx = flou.getContext('2d', { willReadFrequently: true }), dens = new Float32Array(G * G); for (const [x, z, h] of bats) { const a = Math.floor((x + R0) / 100), b = Math.floor((z + R0) / 100); if (a >= 0 && b >= 0 && a < G && b < G) dens[b * G + a] += h > 7 ? 0.055 : 0.02; } const fd = fx.createImageData(G, G); for (let i = 0; i < dens.length; i++) { fd.data[i * 4] = 203; fd.data[i * 4 + 1] = 196; fd.data[i * 4 + 2] = 181; fd.data[i * 4 + 3] = Math.min(250, dens[i] * 255); } fx.putImageData(fd, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(flou, 0, 0, S, S);
  const peint = { parc: '#93aa72', bois: '#7c9663', sport: '#86a868', eau: '#86aebf', cimetiere: '#a9b096', place: '#cdc6b8', ecole: '#c6c0b0', vigne: '#a5a873', haie: '#819a66' }; for (const t of ['ecole', 'place', 'cimetiere', 'parc', 'sport', 'vigne', 'bois', 'haie', 'eau']) for (const zn of plan.zones) if (zn.k === t) { c.fillStyle = peint[t]; poly(c, zn.p, k); }
  const tx = new T.CanvasTexture(sc); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const sol = new T.Mesh(new T.PlaneGeometry(2 * R0, 2 * R0).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: tx, roughness: 1 })); sol.receiveShadow = true; g.add(sol);
  // Communes voisines : un bout de sol autour de chaque lieu hors de la grande carte
  for (const l of lieux) if (!l.ville && !l.loin && Math.max(Math.abs(l.x), Math.abs(l.z)) > R0 - 60) { const m = new T.Mesh(new T.CircleGeometry(520, 48).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#a9b48f', roughness: 1 })); m.position.set(l.x, -0.02, l.z); m.receiveShadow = true; g.add(m); }
  const loin = new T.Mesh(new T.RingGeometry(1, 17000, 72, 1).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#a3b088', roughness: 1 })); loin.position.y = -1.2; g.add(loin);

  // Arbres : parcs, bois et jardins
  const arbres = plan.arbres.filter(([x, z]) => !dedans(x, z, 0)).map(([x, z]) => [x, z, 0]); const pip = (x, z, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
  for (const zn of plan.zones) { if (!['parc', 'bois', 'haie', 'cimetiere'].includes(zn.k)) continue; const A = Math.abs(aire(zn.p)); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of zn.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const n = Math.min(260, A / (zn.k === 'bois' ? 75 : zn.k === 'haie' ? 60 : 190)); for (let i = 0, e = 0; i < n && e < n * 6; e++) { const x = rng.entre(x0, x1), z = rng.entre(z0, z1); if (pip(x, z, zn.p) && !occupe(x, z) && !dedans(x, z)) { arbres.push([x, z, zn.k === 'bois' && rng.chance(0.4) ? 1 : 0]); i++; } } }
  for (let i = 0; i < 12000 && arbres.length < 9500; i++) { const x = rng.entre(-2500, 4100), z = rng.entre(-2500, 2500), d = dens[Math.floor((z + R0) / 100) * G + Math.floor((x + R0) / 100)] || 0; if (d < 0.75 && d > 0.03 && !occupe(x, z) && !occupe(x + 3, z) && !occupe(x, z + 3) && !dedans(x, z, 1)) arbres.push([x, z, rng.chance(0.12) ? 1 : 0]); }
  g.add(planter(arbres, rng)); g.add(horizon());
  return { groupe: g, occupe, matMur, matRoute, dedans };
}

function planter(liste, rng) { // instances regroupées par carreaux pour n'afficher que ce qui est visible
  const g = new T.Group(), modele = (f) => { const k = new Kit(); f(k); return k.construire().children[0].geometry; }, feuillu = modele((k) => { k.cyl(0, 0, 0, 0.17, 2, '#7a5c45', 'mat', { r2: 0.1, seg: 5 }); k.caillou(0, 3.3, 0, 1.75, '#ffffff', 'mat', { sy: 1.05 }); k.caillou(0.75, 2.7, 0.4, 1.1, '#f2f2f2', 'mat', { det: 1 }); }), sapin = modele((k) => { k.cyl(0, 0, 0, 0.15, 1.2, '#7a5c45', 'mat', { seg: 5 }); for (let i = 0; i < 3; i++) k.cyl(0, 1 + i * 1.2, 0, 1.5 - i * 0.4, 2, '#ffffff', 'mat', { r2: 0.05, seg: 7 }); });
  const lots = new Map(); for (const a of liste) { const k = Math.floor(a[0] / 700) + ',' + Math.floor(a[1] / 700) + ',' + a[2]; if (!lots.has(k)) lots.set(k, []); lots.get(k).push(a); } const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(), v = ['#6f8f55', '#819f63', '#8aa565', '#77955c', '#94a868'], w = ['#577a55', '#4f7050', '#648660'];
  for (const [k, l] of lots) { const sp = k.endsWith(',1'), im = new T.InstancedMesh(sp ? sapin : feuillu, MATIERES.mat, l.length); l.forEach(([x, z], i) => { const t = rng.entre(0.85, 1.7); m.compose(p.set(x, 0, z), q.setFromEuler(e.set(0, rng.entre(0, 6), 0)), s.set(t, t * rng.entre(0.9, 1.2), t)); im.setMatrixAt(i, m); im.setColorAt(i, C(rng.choix(sp ? w : v))); }); im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); }
  return g;
}

// Chaîne des Puys et plateaux : silhouettes placées dans leur vraie direction (relief simplifié)
export const PUY = { x: -9400, z: 760, h: 1062 };
const SOMMETS = [[PUY.x, PUY.z, 1062, 1150, 1.5], [-9900, -900, 830, 900, 1.2], [-9700, -2500, 800, 800, 1.1], [-9300, -4000, 760, 900, 1.1], [-9800, -5600, 730, 900, 1.1], [-9600, 2600, 760, 850, 1.1], [-9900, 4300, 800, 900, 1.2], [-9500, 5900, 740, 800, 1.1], [-8300, -1700, 690, 650, 1], [-8600, 3300, 680, 700, 1], [-10400, -7400, 720, 1000, 1], [-9900, 7700, 760, 1000, 1]];
function altitude(x, z) { const e = borne((-3700 - x) / 3000, 0, 1), s = e * e * (3 - 2 * e); let h = s * 470 + Math.sin(x * 0.0021 + z * 0.0013) * 26 * s + Math.sin(z * 0.0031) * 34 * s * Math.sin(e * 3.1); for (const [a, b, t, r, k] of SOMMETS) { const d = Math.hypot(x - a, z - b) / r; if (d < 1.6) h = Math.max(h, 470 + (t - 470) * Math.pow(Math.max(0, 1 - d * d / 2.56), 2.4 * k)); } for (const [a, b, t, r] of [[1700, 8200, 340, 1500], [-900, -4600, 210, 1300], [-2300, -5200, 230, 1500], [-3000, 6200, 260, 1900], [3600, 9600, 260, 1600]]) { const d = Math.hypot(x - a, z - b) / r; if (d < 1) h = Math.max(h, t * Math.pow(1 - d * d, 1.1)); } return h; }
function horizon() {
  const g = new T.Group(), W = 13500, n = 130, geo = new T.PlaneGeometry(W * 1.05, 24000, n, 150).rotateX(-Math.PI / 2), P = geo.attributes.position, col = [], a = C('#9fb07f'), b = C('#6c8560'), d = C('#a6ab85'), q = new T.Color();
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) - 6800, z = P.getZ(i), h = altitude(x, z), br = Math.sin(x * 0.011 + z * 0.004) * Math.cos(z * 0.009); P.setX(i, x); P.setY(i, h < 3 ? -14 : h); q.copy(a).lerp(b, borne(h / 330 + br * 0.3, 0, 1)).lerp(d, borne((h - 780) / 240, 0, 0.85)); col.push(q.r, q.g, q.b); }
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); g.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
  const g2 = new T.PlaneGeometry(8000, 7000, 40, 36).rotateX(-Math.PI / 2), P2 = g2.attributes.position, c2 = []; for (let i = 0; i < P2.count; i++) { const x = P2.getX(i) + 3600, z = P2.getZ(i) + 8800, h = altitude(x, z); P2.setX(i, x); P2.setZ(i, z); P2.setY(i, h < 3 ? -14 : h); q.copy(a).lerp(b, borne(h / 330, 0, 1)); c2.push(q.r, q.g, q.b); } g2.setAttribute('color', new T.Float32BufferAttribute(c2, 3)); g2.computeVertexNormals(); g.add(new T.Mesh(g2, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
  const k = new Kit(), y = altitude(PUY.x, PUY.z); k.cyl(PUY.x, y - 4, PUY.z, 9, 18, '#e8e6e0'); k.cyl(PUY.x, y + 14, PUY.z, 2.6, 48, '#f2f1ee', 'mat', { r2: 1.6 }); k.cyl(PUY.x, y + 62, PUY.z, 1.1, 28, '#c8412f', 'mat', { r2: 0.4 }); g.add(k.construire({ ombre: false }));
  return g;
}
export const sommetPuy = () => altitude(PUY.x, PUY.z);
