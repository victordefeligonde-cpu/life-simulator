// Mobilier : chaque fonction dessine dans le repère courant du kit (y = sol).
const BOIS = '#b98a5a', BOIS2 = '#d8b98c', BLANC = '#f4f2ed', GRIS = '#8b9097', NOIR = '#25272c';

export function lit(k, x, z, ry, { double = false, c = '#5b7fa6' } = {}) {
  const w = double ? 1.7 : 1.05; k.entrer(x, 0, z, ry);
  k.douce(0, 0.02, 0, w + 0.1, 0.26, 2.12, BOIS, 0.05); k.douce(0, 0.26, 0, w, 0.2, 2.02, BLANC, 0.09); k.douce(0, 0.4, 0.3, w + 0.06, 0.12, 1.45, c, 0.08);
  for (const p of double ? [-0.42, 0.42] : [0]) k.douce(p, 0.44, -0.76, 0.6, 0.13, 0.38, '#ffffff', 0.1);
  k.douce(0, 0.02, -1.08, w + 0.14, 0.86, 0.09, BOIS, 0.04); k.sortir();
}
export function chaise(k, x, z, ry, c = BOIS2) {
  k.entrer(x, 0, z, ry); k.douce(0, 0.42, 0, 0.42, 0.06, 0.42, c, 0.05); k.douce(0, 0.46, -0.2, 0.4, 0.46, 0.05, c, 0.02);
  for (const a of [-0.17, 0.17]) for (const b of [-0.17, 0.17]) k.boite(a, 0, b, 0.04, 0.42, 0.04, '#6b5a4a'); k.sortir();
}
export function table(k, x, z, w, d, { c = BOIS2, h = 0.74, ry = 0, pied = '#6b5a4a' } = {}) {
  k.entrer(x, 0, z, ry); k.douce(0, h - 0.05, 0, w, 0.06, d, c, 0.06); for (const a of [-1, 1]) for (const b of [-1, 1]) k.boite(a * (w / 2 - 0.08), 0, b * (d / 2 - 0.08), 0.055, h - 0.05, 0.055, pied); k.sortir();
}
export function bureau(k, x, z, ry, { c = BOIS2, ecran = true, double = false } = {}) {
  table(k, x, z, 1.35, 0.65, { c, ry }); k.entrer(x, 0, z, ry);
  if (ecran) { k.douce(0, 0.82, -0.17, 0.62, 0.38, 0.035, NOIR, 0.015, 'lisse'); k.boite(0, 0.84, -0.15, 0.57, 0.33, 0.004, '#8fc4ff', 'lueur'); k.boite(0, 0.74, -0.19, 0.08, 0.1, 0.06, NOIR); k.boite(0, 0.745, 0.08, 0.42, 0.018, 0.14, '#dfe1e4'); }
  else { k.boite(-0.1, 0.745, 0.05, 0.3, 0.02, 0.22, '#f8f6ef'); k.boite(0.3, 0.745, -0.1, 0.2, 0.1, 0.15, '#b8463a'); }
  k.cyl(0.54, 0.74, -0.18, 0.05, 0.3, '#e0a83f', 'mat'); k.cyl(0.54, 1.0, -0.14, 0.09, 0.1, '#ffe2ad', 'lampe', { r2: 0.05 }); k.sortir();
}
export function canape(k, x, z, ry, w = 2.1, c = '#7c8ea3') {
  k.entrer(x, 0, z, ry); k.douce(0, 0.08, 0, w, 0.32, 0.86, c, 0.1); k.douce(0, 0.3, -0.34, w, 0.5, 0.24, c, 0.1); for (const s of [-1, 1]) k.douce(s * (w / 2 - 0.09), 0.08, 0, 0.2, 0.5, 0.86, c, 0.08);
  k.douce(-w * 0.28, 0.42, -0.14, 0.4, 0.36, 0.14, '#e0a83f', 0.07, 'mat', { rx: -0.2 }); k.sortir();
}
export function tele(k, x, z, ry) { k.entrer(x, 0, z, ry); k.douce(0, 0.02, 0, 1.7, 0.4, 0.4, BOIS, 0.04); k.douce(0, 0.5, 0, 1.35, 0.78, 0.05, NOIR, 0.02, 'lisse'); k.boite(0, 0.53, 0.03, 1.28, 0.72, 0.004, '#7fb2e8', 'lueur'); k.sortir(); }
export function armoire(k, x, z, ry, w = 1.2, h = 1.12, c = BOIS) { k.entrer(x, 0, z, ry); k.douce(0, 0, 0, w, h, 0.55, c, 0.03); k.boite(0, 0.05, 0.28, 0.015, h - 0.1, 0.01, '#6b5a4a'); k.sortir(); }
export function etagere(k, x, z, ry, w = 1.2, h = 1.1) {
  k.entrer(x, 0, z, ry); k.boite(0, 0, -0.12, w, h, 0.03, BOIS); for (let i = 0; i < 3; i++) { k.boite(0, i * h / 3 + 0.02, 0, w, 0.03, 0.28, BOIS); let a = -w / 2 + 0.06, n = 0; while (a < w / 2 - 0.1) { const e = 0.045 + ((n * 7 + i * 3) % 5) * 0.012; k.boite(a + e / 2, i * h / 3 + 0.05, 0, e * 0.9, h / 3 * (0.62 + ((n * 5 + i) % 4) * 0.07), 0.2, ['#b8463a', '#3c5a86', '#e0a83f', '#3f6b58', '#eae4d6', '#6b4a8c'][(n + i * 2) % 6]); a += e; n++; } } k.boite(0, h, 0, w, 0.03, 0.28, BOIS); k.sortir();
}
export function cuisine(k, x, z, ry, w = 3.4) {
  k.entrer(x, 0, z, ry); k.douce(0, 0, 0, w, 0.88, 0.62, BLANC, 0.02); k.boite(0, 0.88, 0.01, w + 0.04, 0.05, 0.66, '#4a4d54', 'lisse');
  for (let i = 1; i < 5; i++) k.boite(-w / 2 + i * w / 5, 0.06, 0.315, 0.012, 0.76, 0.01, '#cfcbc2'); k.boite(-w * 0.28, 0.92, 0, 0.5, 0.03, 0.4, '#b8bdc4', 'metal'); k.cyl(-w * 0.28, 0.93, -0.22, 0.02, 0.24, '#b8bdc4', 'metal'); k.boite(w * 0.12, 0.925, 0, 0.56, 0.015, 0.46, '#1b1c20', 'lisse');
  k.cyl(w * 0.06, 0.94, 0.04, 0.1, 0.13, '#b8463a', 'lisse'); k.douce(w / 2 + 0.38, 0, 0, 0.68, 1.12, 0.66, '#e4e6e8', 0.04, 'lisse'); k.sortir();
}
export function douche(k, x, z) { k.entrer(x, 0, z, 0); k.douce(0, 0, 0, 0.95, 0.08, 0.95, '#ffffff', 0.05); k.boite(0.46, 0.08, 0, 0.02, 1.04, 0.92, '#cfe6f2', 'verre'); k.boite(0, 0.08, 0.46, 0.92, 1.04, 0.02, '#cfe6f2', 'verre'); k.cyl(-0.4, 0.08, -0.4, 0.02, 1.5, '#c3c8ce', 'metal'); k.cyl(-0.28, 1.55, -0.28, 0.1, 0.03, '#c3c8ce', 'metal'); k.sortir(); }
export function lavabo(k, x, z, ry) { k.entrer(x, 0, z, ry); k.douce(0, 0, 0, 0.8, 0.8, 0.45, BOIS2, 0.03); k.douce(0, 0.8, 0.02, 0.86, 0.09, 0.5, '#ffffff', 0.07, 'lisse'); k.sortir(); }
export function wc(k, x, z, ry) { k.entrer(x, 0, z, ry); k.douce(0, 0, 0.08, 0.36, 0.4, 0.5, '#ffffff', 0.15, 'lisse'); k.douce(0, 0.38, -0.2, 0.38, 0.38, 0.16, '#ffffff', 0.05, 'lisse'); k.sortir(); }
export function plante(k, x, z, s = 1) { k.cyl(x, 0, z, 0.16 * s, 0.28 * s, '#c97b54', 'mat', { r2: 0.2 * s }); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.caillou(x + Math.cos(a) * 0.14 * s, (0.48 + (i % 3) * 0.14) * s, z + Math.sin(a) * 0.14 * s, 0.17 * s, i % 2 ? '#5f8a55' : '#76a063'); } }
export function tapisSol(k, x, z, w, d, c) { k.douce(x, 0.02, z, w, 0.03, d, c, 0.12); }
export function lave(k, x, z, ry) { k.entrer(x, 0, z, ry); k.douce(0, 0, 0, 0.6, 0.85, 0.6, '#f5f6f7', 0.04, 'lisse'); k.cyl(0, 0.42, 0.3, 0.2, 0.02, '#6d8295', 'lisse', { rx: Math.PI / 2 }); k.sortir(); }
export function parasol(k, x, z, c) { k.cyl(x, 0, z, 0.035, 2.5, '#e8e6e0', 'mat', { seg: 8 }); k.cyl(x, 2.2, z, 1.55, 0.5, c, 'mat', { r2: 0.06, seg: 10 }); k.cyl(x, 0, z, 0.26, 0.08, '#6a6d73'); }
export function banc(k, x, z, ry) { k.entrer(x, 0, z, ry); k.douce(0, 0.42, 0, 1.6, 0.07, 0.45, BOIS, 0.03); k.douce(0, 0.55, -0.22, 1.6, 0.36, 0.05, BOIS, 0.02, 'mat', { rx: -0.15 }); for (const s of [-0.65, 0.65]) k.boite(s, 0, 0, 0.07, 0.42, 0.4, '#3a3d44'); k.sortir(); }
// Salle de sport
export function tapisCourse(k, x, z, ry) { k.entrer(x, 0, z, ry); k.douce(0, 0.02, 0, 0.82, 0.2, 1.9, '#2b2e35', 0.06); k.boite(0, 0.215, 0.05, 0.54, 0.015, 1.7, '#15161a'); for (const s of [-0.38, 0.38]) k.boite(s, 0.2, 0.82, 0.06, 1.05, 0.06, '#8d939c', 'metal', { rx: 0.1 }); k.douce(0, 1.16, 0.88, 0.8, 0.28, 0.07, '#1b1d22', 0.03, 'lisse', { rx: 0.3 }); k.boite(0, 1.2, 0.845, 0.5, 0.18, 0.005, '#7fe0c0', 'lueur', { rx: 0.3 }); k.sortir(); }
export function velo(k, x, z, ry) { k.entrer(x, 0, z, ry); k.douce(0, 0, 0, 0.5, 0.08, 1.15, '#2b2e35', 0.05); k.boite(0, 0.08, 0.1, 0.08, 0.6, 0.5, '#e2572b', 'lisse'); k.cyl(-0.05, 0.42, 0.42, 0.25, 0.1, '#22252b', 'mat', { rz: -Math.PI / 2 }); k.boite(0, 0.6, -0.22, 0.05, 0.22, 0.05, '#8d939c', 'metal'); k.douce(0, 0.82, -0.22, 0.22, 0.07, 0.28, '#1b1d22', 0.05); k.boite(0, 0.6, 0.42, 0.05, 0.52, 0.05, '#8d939c', 'metal'); k.boite(0, 1.1, 0.44, 0.48, 0.04, 0.04, '#1b1d22'); k.sortir(); }
export function bancMuscu(k, x, z, ry) { k.entrer(x, 0, z, ry); k.douce(0, 0.36, 0, 0.32, 0.1, 1.3, '#1f2126', 0.05); for (const s of [-0.45, 0.45]) k.boite(0, 0, s, 0.4, 0.36, 0.07, '#8d939c', 'metal'); for (const s of [-0.62, 0.62]) { k.boite(s, 0, -0.62, 0.07, 1.05, 0.07, '#c23b34', 'lisse'); } k.sortir(); }
export function rack(k, x, z, ry) { k.entrer(x, 0, z, ry); for (const a of [-0.65, 0.65]) for (const b of [-0.5, 0.5]) k.boite(a, 0, b, 0.08, 2.1, 0.08, '#c23b34', 'lisse'); for (const b of [-0.5, 0.5]) k.boite(0, 2.06, b, 1.38, 0.08, 0.08, '#c23b34', 'lisse'); k.boite(0, 0.005, 0, 1.9, 0.03, 1.7, '#3a3d44'); for (let i = 0; i < 3; i++) k.cyl(0.72, 0.4 + i * 0.42, -0.5, 0.17, 0.05, '#22252b', 'mat', { rz: -Math.PI / 2 }); k.sortir(); }
export function halteres(k, x, z, ry) { k.entrer(x, 0, z, ry); for (let e = 0; e < 2; e++) { k.boite(0, 0.3 + e * 0.42, e * -0.14, 2.6, 0.05, 0.3, '#5d636c', 'metal'); for (let i = 0; i < 8; i++) { const q = -1.12 + i * 0.32, r = 0.06 + i * 0.006; for (const s of [-1, 1]) k.cyl(q, 0.43 + e * 0.42, e * -0.14 + s * 0.1 - (s > 0 ? 0.04 : 0), r, 0.05, '#22252b', 'mat', { rx: Math.PI / 2 }); k.boite(q, 0.42 + e * 0.42, e * -0.14, 0.03, 0.03, 0.22, '#b8bdc4', 'metal'); } } for (const s of [-1.2, 1.2]) k.boite(s, 0, -0.06, 0.06, 0.85, 0.4, '#3a3d44'); k.sortir(); }

// Mur en coupe : hauteur basse et tranche sombre, comme sur une maquette d'architecte
export function mur(k, x1, z1, x2, z2, { h = 1.12, e = 0.13, c = '#f6f2ea', trous = [], haut = '#34363c' } = {}) {
  const L = Math.hypot(x2 - x1, z2 - z1), a = Math.atan2(x2 - x1, z2 - z1), pts = [...trous].sort((p, q) => p[0] - q[0]); let s = -e / 2;
  const seg = (p, q) => { if (q - p < 0.02) return; const m = (p + q) / 2 / L, x = x1 + (x2 - x1) * m, z = z1 + (z2 - z1) * m; k.boite(x, 0, z, e, h, q - p, c, 'mat', { ry: a }); k.boite(x, h, z, e + 0.015, 0.035, q - p + 0.01, haut, 'mat', { ry: a }); };
  for (const [p, q] of pts) { seg(s, p); s = q; } seg(s, L + e / 2);
}
export function marches(k, x, z, ry, { n = 9, w = 0.95, l = 2.3, h = 1.1, c = BOIS2 } = {}) { k.entrer(x, 0, z, ry); for (let i = 0; i < n; i++) k.boite(0, 0, l / 2 - (i + 0.5) * l / n, w, (i + 1) * h / n, l / n - 0.02, i % 2 ? c : BOIS); k.sortir(); }
// Petit aquarium sur son meuble, et une paire de skis posée contre le mur
export function aquarium(k, x, z, ry) {
  k.entrer(x, 0, z, ry); k.douce(0, 0, 0, 0.72, 0.62, 0.4, '#8a6a4d', 0.03); k.boite(0, 0.62, 0, 0.62, 0.05, 0.32, '#e9d9a8'); k.boite(0, 0.67, 0, 0.6, 0.3, 0.3, '#6fc3dc', 'eau'); k.boite(0, 0.98, 0, 0.64, 0.04, 0.34, '#22252c');
  for (const [a, b, c, q] of [[-0.18, 0.74, 0.17, '#ff7a1a'], [0.08, 0.84, 0.17, '#ffd21f'], [0.2, 0.76, 0.17, '#2f6fe0']]) k.douce(a, b, c, 0.09, 0.05, 0.02, q, 0.02); for (const a of [-0.24, 0.02, 0.26]) k.boite(a, 0.67, 0.05, 0.03, 0.16, 0.03, '#3f9a55'); k.sortir();
}
export function skis(k, x, z) { for (const a of [0, 0.16]) { k.boite(x, 0, z + a, 0.03, 1.05, 0.11, '#e8442e'); k.boite(x + 0.03, 0.45, z + a, 0.04, 0.2, 0.08, '#22252c'); } }
// Jouets au sol et canne à pêche
export function lego(k, x, z) {
  const C = ['#d8352a', '#f2c21a', '#2a63c8', '#3a9a4a', '#f4f4f0'];
  for (let i = 0; i < 16; i++) k.boite(x + Math.sin(i * 2.4) * (0.25 + i * 0.035), 0.05, z + Math.cos(i * 2.4) * (0.15 + i * 0.022), 0.09, 0.05, 0.06, C[i % 5]);
  for (let i = 0; i < 5; i++) for (const [a, b] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) k.boite(x + 0.55 + a, 0.05 + i * 0.06, z + b, 0.12, 0.06, 0.12, C[(i + (a > 0 ? 1 : 0)) % 5]);
  for (const a of [-0.62, -0.48, -0.34]) { k.boite(x + a, 0.05, z + 0.3, 0.06, 0.11, 0.05, C[Math.round((a + 0.62) * 7) % 5]); k.boule(x + a, 0.19, z + 0.3, 0.035, '#f0c39a'); }
}
export function canne(k, x, z) { k.cyl(x, 0, z, 0.018, 1.1, '#3b5d4c', 'mat', { seg: 6 }); k.cyl(x - 0.04, 0.3, z, 0.05, 0.05, '#22252c', 'mat', { seg: 10 }); }
