// Les lieux : façades, intérieurs en coupe et emplacements où les personnages agissent.
import { T, Kit, MATIERES } from './kit.js';
import { porte } from './plan.js';
import { fenetres, citadine, arbre, TOITS, sommetPuy } from './ville.js';
import * as M from './meubles.js';
import { Hasard, hacher } from '../util.js';

const PI = Math.PI, NOIRE = '#3a3b41', NOIRE2 = '#4a4b52';

export function panneauTexte(texte, w, h, { c = '#ffffff', fond = null, lueur = false, poids = 700 } = {}) {
  const cv = document.createElement('canvas'), k = 256 / h * 0.5; cv.width = Math.min(2048, Math.round(w * k)); cv.height = Math.round(h * k);
  const x = cv.getContext('2d'); if (fond) { x.fillStyle = fond; x.fillRect(0, 0, cv.width, cv.height); }
  let t = cv.height * 0.66; const police = (s) => `${poids} ${s}px -apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif`;
  x.font = police(t); const l = x.measureText(texte).width; if (l > cv.width * 0.94) t *= cv.width * 0.94 / l;
  x.font = police(t); x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texte, cv.width / 2, cv.height * 0.53);
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
  const m = lueur ? new T.MeshBasicMaterial({ map: tx, transparent: !fond, toneMapped: false }) : new T.MeshStandardMaterial({ map: tx, transparent: !fond, roughness: 0.7 });
  return new T.Mesh(new T.PlaneGeometry(w, h), m);
}

class Chantier {
  constructor(l) { this.l = l; this.ry = (l.rot || 0) * PI / 180; this.spots = {}; this.noeuds = {}; this.liens = []; this.etages = []; this.coques = []; this.toit = null; this.dehors = null; this.hEtage = 2.75; }
  kit(y = 0) { const k = new Kit(); return k; }
  spot(type, x, z, ry, pose, n, o = {}) { (this.spots[type] ||= []).push({ x, z, ry, pose, n, e: o.e || 0, y: o.y || 0, ...o }); }
  noeud(id, x, z, e = 0, y = 0) { this.noeuds[id] = { x, z, e, y }; }
  lier(...c) { for (let i = 0; i < c.length - 1; i++) this.liens.push([c[i], c[i + 1]]); }
}

// ── Maison de Victor, d'après les plans des trois niveaux ───────────────────
function maison(c) {
  const F = '#ece4d3', BL = '#f7f5f0', k0 = new Kit(), r = new Hasard(7), hE = c.hEtage = 2.75;
  // Jardin, allée, haies, muret
  const G = new Kit();
  G.douce(0, 0.02, -8.4, 15.8, 0.09, 43, '#8aa468', 0.6); G.douce(3.1, 0.05, 9.5, 3.3, 0.09, 8.2, '#a7a39a', 0.2); G.douce(-0.3, 0.06, 6.6, 1.5, 0.09, 2.4, '#b5afa4', 0.1); G.douce(1.5, 0.055, 7.6, 3.4, 0.085, 1.2, '#a7a39a', 0.1);
  for (const [x, w] of [[-4.2, 6.6], [6.6, 2.4]]) { G.boite(x, 0, 13.3, w, 0.95, 0.32, '#e7dfcd'); G.douce(x, 0.95, 13.1, w, 0.75, 0.9, '#5d7d4c', 0.25); }
  for (const x of [1.15, 5.25]) { G.boite(x, 0, 13.3, 0.62, 1.75, 0.62, '#eee6d6'); G.toit4(x, 1.75, 13.3, 0.82, 0.22, 0.82, '#d9cfbc'); }
  G.douce(0.82, 1.0, 13.0, 0.3, 0.36, 0.34, '#8a4a3c', 0.04);
  for (const x of [-7.8, 7.8]) G.boite(x, 0, -8.4, 0.18, 1.1, 43.4, '#d9cdb9'); G.boite(0, 0, -30, 15.8, 1.3, 0.2, '#d9cdb9');
  G.douce(7.2, 0, 9.4, 0.9, 1.5, 7.4, '#5d7d4c', 0.3);
  for (const [x, z] of [[-2.4, 11.2], [-1.7, 9.6], [-3.2, 12]]) for (let i = 0; i < 11; i++) { const a = i * 0.57; G.boite(x + Math.cos(a) * 0.3, 0.1, z + Math.sin(a) * 0.3, 0.07, 0.95, 0.07, i % 2 ? '#6f8f5a' : '#89a56a', 'mat', { rz: -Math.cos(a) * 0.75, rx: Math.sin(a) * 0.75 }); }
  // Arbre taillé devant la maison
  G.cyl(-5.6, 0, 10.6, 0.26, 2.3, '#7d6a5c', 'mat', { r2: 0.2 }); for (let i = 0; i < 9; i++) { const a = i * 0.7, q = 0.75 + (i % 3) * 0.12; G.cyl(-5.6, 2.1, 10.6, 0.1, 1.5 + (i % 3) * 0.3, '#7d6a5c', 'mat', { r2: 0.06, rz: -Math.cos(a) * q, rx: Math.sin(a) * q, seg: 6 }); const l = 1.5 + (i % 3) * 0.3; G.caillou(-5.6 + Math.cos(a) * Math.sin(q) * l, 2.1 + Math.cos(q) * l, 10.6 + Math.sin(a) * Math.sin(q) * l, 0.28, i % 2 ? '#9ab36a' : '#84a05a'); }
  // Arbres du jardin, serre et cabane
  for (const [x, z, s, g] of [[-3.5, -14.5, 1.9, 0], [2.6, -18.5, 1.5, 2], [5.4, -11, 1.0, 0], [-6, -24, 1.2, 0]]) arbre(G, x, 0.05, z, s, g, r);
  G.douce(-3.4, 0, -28.2, 4, 0.5, 1.7, '#d9cdb9', 0.1); G.boite(-3.4, 0.5, -28.2, 3.9, 1.1, 1.6, '#cfe3ea', 'verre'); G.boite(-3.4, 1.58, -28.2, 4, 0.06, 1.7, '#59616a'); G.boite(5.9, 0, -28, 2.4, 2, 2.2, '#b99a73'); G.toit2(5.9, 2, -28, 2.8, 0.8, 2.6, '#8a5a44');
  M.table(G, 1.5, -8.6, 1.6, 0.9, { c: '#8fa3a8', pied: '#7a8a8f' }); for (const [x, z, a] of [[0.9, -7.9, PI], [2.1, -7.9, PI], [0.9, -9.3, 0], [2.1, -9.3, 0]]) M.chaise(G, x, z, a, '#8fa3a8');
  c.dehors = G.construire(); const A = new Kit(); A.entrer(3.1, 0.12, 9.2, 0); citadine(A, '#15161a'); A.sortir(); c.auto = A.construire(); c.dehors.add(c.auto); // la voiture du père, quand il est là
  // Façades par niveau
  const cadre = (k, x, y, w, h, vol) => { const z = 5.53; k.panneau(x, y - 0.14, z, w + 0.34, h + 0.28, BL, 'mat'); k.panneau(x, y, z + 0.03, w, h, '#7d94a8', 'vitre'); k.boite(x, y, z + 0.04, 0.06, h, 0.03, BL); if (vol) for (const s of [-1, 1]) k.boite(x + s * (w / 2 + 0.17), y - 0.05, z + 0.06, 0.3, h + 0.1, 0.05, '#26332f'); k.boite(x, y - 0.2, z + 0.08, w + 0.5, 0.09, 0.22, BL); };
  const murs = (k) => { k.boite(0, 0, 0, 10, hE, 11, F); };
  const a = new Kit(); murs(a); a.boite(0, 0, 0, 10.06, 0.55, 11.06, '#dfd5c2');
  cadre(a, -3.1, 1.0, 1.6, 1.15, true); a.boite(-0.3, 0, 5.54, 1.75, 2.55, 0.1, BL); a.boite(-0.3, 0.02, 5.6, 1.1, 2.2, 0.08, '#1f4a3c', 'lisse'); for (let i = 0; i < 3; i++) a.boite(-0.05, 0.75 + i * 0.45, 5.65, 0.16, 0.16, 0.02, '#9fc0b4', 'vitreOff'); a.boite(-0.3, 2.55, 5.9, 3, 0.14, 0.9, F);
  a.boite(2.95, 0, 5.54, 3.1, 2.4, 0.1, BL); for (let i = 0; i < 9; i++) a.boite(2.95, 0.04 + i * 0.245, 5.6, 2.7, 0.23, 0.05, i % 2 ? '#cfe0e6' : '#dbe8ec');
  a.panneau(-3, 0.9, -5.53, 1.2, 1.1, '#7d94a8', 'vitreOff', PI); a.boite(5.03, 0, -4, 0.06, 2.05, 0.9, '#e8e4da');
  const b = new Kit(); murs(b); cadre(b, -3.1, 0.75, 1.9, 1.6, true); cadre(b, 0.15, 1.0, 1.1, 1.35, true); cadre(b, 3.2, 0.75, 1.9, 1.6, true); for (const x of [-3.1, 3.2]) { b.boite(x, 0.95, 5.78, 2.5, 0.05, 0.05, '#26332f', 'metal'); }
  b.boite(0, hE - 0.22, 0, 10.5, 0.22, 11.5, BL); for (const [x, w] of [[-3, 1.6], [2.8, 1.4], [0, 1]]) b.panneau(x, 0.8, -5.53, w, 1.4, '#7d94a8', 'vitre', PI);
  const t = new Kit(); t.toit2(0, 0, 0, 10.7, 3.35, 12, '#b8694a'); t.boite(0, 3.3, 0, 10.7, 0.12, 0.3, '#a35a3f');
  for (let i = 0; i < 12; i++) { const q = (i + 0.5) / 12; t.boite(0, 3.35 * q + 0.02, 6 * (1 - q), 10.74, 0.035, 0.06, '#a35a3f'); t.boite(0, 3.35 * q + 0.02, -6 * (1 - q), 10.74, 0.035, 0.06, '#a35a3f'); }
  const pente = Math.atan2(3.35, 6); for (const x of [-2.9, -0.6, 3.4]) { const q = 0.5; t.boite(x, 3.35 * q + 0.04, 6 * (1 - q), 0.95, 0.07, 1.25, '#3b4047', 'mat', { rx: pente }); t.boite(x, 3.35 * q + 0.1, 6 * (1 - q) + 0.02, 0.75, 0.04, 1.02, '#86a3b8', 'vitre', { rx: pente }); }
  t.boite(1.2, 1.8, 1.4, 0.85, 2.5, 0.65, '#ecd9c6'); t.boite(1.2, 4.3, 1.4, 1, 0.12, 0.8, '#b8694a'); t.cyl(1.2, 4.4, 1.4, 0.16, 0.4, '#b8694a');
  c.coques = [a.construire(), b.construire()]; c.toit = t.construire();
  // Voisin mitoyen
  const v = new Kit(); v.boite(-8.2, 0, -0.4, 6, 4.9, 9.6, '#e6ddca'); v.toit2(-8.2, 4.9, -0.4, 6, 2.9, 10.4, '#80574a'); v.panneau(-8.2, 2.9, 4.45, 2, 1.3, '#7d94a8', 'vitre'); v.panneau(-6.6, 0.1, 4.45, 1, 2.1, '#9bb04a'); v.panneau(-9.2, 0.7, 4.45, 1.5, 1.2, '#7d94a8', 'vitreOff'); c.dehors.add(v.construire());

  const sol = (k, x1, z1, x2, z2, col) => k.boite((x1 + x2) / 2, 0, (z1 + z2) / 2, Math.abs(x2 - x1), 0.03, Math.abs(z2 - z1), col);
  const tour = (k, porte) => { M.mur(k, -5, 5.5, 5, 5.5, { e: 0.22, c: F, trous: porte }); M.mur(k, -5, -5.5, 5, -5.5, { e: 0.22, c: F }); M.mur(k, -5, -5.5, -5, 5.5, { e: 0.22, c: F }); };
  // ─ Rez-de-chaussée
  let k = new Kit(); k.boite(0, -0.02, 0, 10, 0.03, 11, '#d8cdb8');
  sol(k, -5, 5.5, -1.2, 1.54, '#c9a676'); sol(k, -1.2, 5.5, 0.6, -5.5, '#d9cdb8'); sol(k, 0.6, 5.5, 5, -2.97, '#b3b2af'); sol(k, 0.6, -2.97, 5, -5.5, '#c7cfd2'); sol(k, -5, -3.08, -1.2, -5.5, '#c7cfd2'); sol(k, -5, 1.54, -1.2, 0.33, '#c9a676');
  M.mur(k, -5, 5.5, 5, 5.5, { e: 0.22, c: F, trous: [[4.2, 5.2], [6.6, 9.3]] }); M.mur(k, -5, -5.5, 5, -5.5, { e: 0.22, c: F }); M.mur(k, -5, -5.5, -5, 5.5, { e: 0.22, c: F }); M.mur(k, 5, -5.5, 5, 5.5, { e: 0.22, c: F, trous: [[1.0, 1.95]] });
  M.mur(k, -1.2, -5.5, -1.2, 5.5, { trous: [[1.3, 2.4], [2.45, 3.95], [7.9, 8.8]] }); M.mur(k, -5, 1.54, -1.2, 1.54, { trous: [[2.2, 3.4]] }); M.mur(k, -5, 0.33, -1.2, 0.33); M.mur(k, -5, -3.08, -1.2, -3.08);
  M.mur(k, 0.6, -5.5, 0.6, 5.5, { trous: [[1.1, 2.4]] }); M.mur(k, 0.6, -2.97, 5, -2.97, { trous: [[1.3, 2.6]] });
  M.lit(k, -3.3, 4.2, 0, { double: true, c: '#8c6f63' }); k.entrer(0, 0, 0, 0); k.sortir(); M.armoire(k, -4.2, 0.95, PI, 1.5, 1.05, '#a5573f'); M.armoire(k, -2.5, 0.95, PI, 1.4, 1.05, '#a5573f'); M.plante(k, -1.6, 5.05, 0.9);
  M.marches(k, -3.0, -2.3, -PI / 2, { l: 3.2, w: 1.3 }); M.marches(k, -4.35, -0.75, 0, { l: 2, w: 1.15, h: 1.1, n: 6 }); k.boite(-2.6, 0, -0.65, 1.0, 0.9, 0.06, '#3f7a52');
  M.lave(k, -4.5, -5, 0); M.lave(k, -3.8, -5, 0); M.etagere(k, -2.4, -5.2, 0, 1.4);
  M.bureau(k, 4.45, 0.9, -PI / 2, {}); M.chaise(k, 3.85, 0.9, PI / 2, '#2f3238'); M.bureau(k, 4.45, -0.75, -PI / 2, {}); M.chaise(k, 3.85, -0.75, PI / 2, '#2f3238'); M.tapisSol(k, 3.5, 0.1, 2.2, 3.4, '#5b6f8f');
  M.etagere(k, 1, 4.8, PI / 2, 1.1); k.douce(1.1, 0, 2.6, 0.5, 0.75, 1.6, '#8a6a4d', 0.03); for (const z of [2.2, 2.7, 3.1]) k.boite(1.1, 0.75, z, 0.26, 0.2, 0.26, '#c23b34'); k.tore(1.1, 0.5, 0.9, 0.32, 0.03, '#2a2c31', 'mat', { ry: PI / 2 }); k.tore(1.1, 0.5, -0.2, 0.32, 0.03, '#2a2c31', 'mat', { ry: PI / 2 }); k.boite(1.1, 0.55, 0.35, 0.05, 0.05, 1.1, '#3f6b58');
  M.lavabo(k, 4.6, -5.05, -PI / 2); M.etagere(k, 1.6, -5.2, 0, 1.5);
  c.etages[0] = k.construire();
  // ─ 1er étage
  k = new Kit(); k.boite(0, -0.02, 0, 10, 0.03, 11, '#d9cdb8');
  sol(k, -5, -5.5, -0.8, -0.88, '#dcdad2'); sol(k, -5, 1.98, 3, 5.5, '#c79f6c'); sol(k, 0.8, -5.5, 5, -2.2, '#cfae80'); sol(k, 3, -2.2, 5, 5.5, '#cbd8dc'); sol(k, 0.8, 0, 3, 1.65, '#cbd8dc');
  tour(k); M.mur(k, 5, -5.5, 5, 5.5, { e: 0.22, c: F });
  M.mur(k, -5, -0.88, -0.8, -0.88, { trous: [[2.85, 3.75]] }); M.mur(k, -0.8, -5.5, -0.8, -0.88); M.mur(k, 0.8, -5.5, 0.8, -1.7); M.mur(k, 0.8, -2.2, 5, -2.2, { trous: [[1.0, 1.9]] });
  M.mur(k, 3, -2.2, 3, 5.5, { trous: [[0.4, 1.3]] }); M.mur(k, 0.8, 0, 3, 0, { trous: [[1.1, 1.9]] }); M.mur(k, 0.8, 0, 0.8, 1.65); M.mur(k, 1.45, 0, 1.45, 1.65); M.mur(k, -5, 1.98, 3, 1.98, { trous: [[4.3, 5.5]] });
  M.marches(k, -3.2, 0.95, PI / 2, { l: 2.4, w: 0.95 }); M.marches(k, -3.2, -0.2, -PI / 2, { l: 2.4, w: 0.9, h: 0.35, n: 5 });
  M.cuisine(k, -3.25, -5.08, 0, 2.6); M.table(k, -2.9, -2.6, 1.9, 1.05, {}); for (const [x, z, q] of [[-3.5, -1.85, PI], [-2.9, -1.85, PI], [-2.3, -1.85, PI], [-3.5, -3.35, 0], [-2.9, -3.35, 0], [-2.3, -3.35, 0]]) M.chaise(k, x, z, q, '#e2b168');
  for (const x of [-3.5, -2.9, -2.3]) for (const z of [-2.3, -2.9]) k.cyl(x, 0.75, z, 0.12, 0.015, '#ffffff', 'lisse'); k.boule(-2.6, 0.82, -2.6, 0.09, '#d9772b');
  M.lit(k, 4.2, -4.1, 0, { c: '#4f8f6b' }); M.bureau(k, 1.75, -5, 0, { ecran: false }); M.chaise(k, 1.75, -4.4, PI); M.etagere(k, 2.95, -5.25, 0, 0.8); M.aquarium(k, 4.72, -2.62, -PI / 2); M.canne(k, 3.5, -2.36);
  M.wc(k, 2.5, 1.3, PI); M.douche(k, 4.4, 4.8); M.lavabo(k, 4.65, 1.2, -PI / 2); M.lavabo(k, 4.65, 2.2, -PI / 2); M.lave(k, 3.5, 5.05, PI);
  M.tapisSol(k, -2.6, 3.8, 3, 2.2, '#a9bcc9'); M.canape(k, -2.6, 2.75, 0, 2.4, '#64788f'); M.canape(k, -4.35, 4.1, PI / 2, 1.5, '#64788f'); M.tele(k, -2.6, 5.15, PI); M.table(k, -2.6, 3.9, 1, 0.5, { h: 0.36 }); M.plante(k, 2.5, 5, 1.2); M.etagere(k, 1.2, 5.2, PI, 1.6); M.canape(k, 0.9, 3.1, -PI / 4, 1.0, '#c98b4a');
  c.etages[1] = k.construire();
  // ─ 2e étage, sous les toits
  k = new Kit(); k.boite(0, -0.02, 0, 10, 0.03, 11, '#d9cdb8');
  sol(k, -5, -5.5, 5, -1, '#cfae80'); sol(k, -5, 1.2, 5, 5.5, '#c79f6c'); sol(k, 2, -1, 5, 1.2, '#cbd8dc');
  tour(k); M.mur(k, 5, -5.5, 5, 5.5, { e: 0.22, c: F }); M.mur(k, -5, -1, 5, -1, { trous: [[5.2, 6.2]] }); M.mur(k, -5, 1.2, 5, 1.2, { trous: [[5.2, 6.2]] }); M.mur(k, 2, -1, 2, 1.2, { trous: [[0.7, 1.5]] });
  M.marches(k, -2.9, 0.1, -PI / 2, { l: 2.8, w: 1.5, h: 0.3, n: 5 });
  M.lit(k, -4.1, 3.6, 0, { c: '#2f5fa8' }); M.bureau(k, 4.4, 3.1, -PI / 2, {}); M.chaise(k, 3.8, 3.1, PI / 2, '#2f3238'); M.etagere(k, 1.9, 5.2, PI, 1.6); M.armoire(k, -1.9, 5.1, PI, 1.6, 1.05); M.tapisSol(k, 0.3, 3.4, 2.8, 2, '#d6dfe8'); M.canape(k, 0.1, 4.6, PI, 1.5, '#3c4656'); M.plante(k, 4.5, 5, 1); k.douce(-3, 0, 4.5, 0.45, 0.45, 0.4, '#b98a5a', 0.04); M.halteres(k, 3.9, 1.6, PI); M.skis(k, -4.75, 1.75);
  M.lit(k, -4.1, -3.9, 0, { c: '#a5573f' }); M.bureau(k, 4.4, -3.2, -PI / 2, { ecran: false }); M.chaise(k, 3.8, -3.2, PI / 2); M.armoire(k, 1.6, -5.1, 0, 1.6, 1.05); M.etagere(k, -1.2, -5.2, 0, 1.6); M.tapisSol(k, -0.4, -3.1, 2.4, 1.7, '#c9d4bb'); M.lego(k, -0.4, -3.5);
  M.douche(k, 4.4, 0.6); M.lavabo(k, 3.3, -0.65, 0); M.wc(k, 4.5, -0.55, 0);
  c.etages[2] = k.construire();

  // Circulation
  const n = (...a) => c.noeud(...a); n('rue', 0.8, 14); n('portail', 0.5, 11.4); n('perron', -0.3, 6.6); n('entree', -0.3, 4.6); n('cA', -0.3, 1); n('cB', -0.3, -2.3); n('cC', -0.3, -4.3); n('parents', -1.9, 3.1); n('arr', 2, -4.2); n('gar', 2.2, -1.6); n('gar2', 2.9, 0.1); n('porteJ', 5.6, -4); n('jA', 6.2, -7); n('jB', 2, -11);
  n('e0', -3.6, -2.3); n('p1', -2.2, 0.9, 1); n('h1', -0.2, 0.5, 1); n('cuiP', -1.7, -0.4, 1); n('cui', -1.55, -1.5, 1); n('salP', -0.1, 1.5, 1); n('sal', -0.4, 3.4, 1); n('f1P', 2.25, -1.5, 1); n('f1', 2.4, -3.4, 1); n('sdbP', 2.5, -1.3, 1); n('sdb', 3.8, -1.3, 1); n('sdb2', 3.9, 3.6, 1);
  n('e1', -3.2, -0.2, 1); n('p2', -1.4, 0.1, 2); n('h2', 0.7, 0.1, 2); n('vic', 0.7, 2.6, 2); n('fr2', 0.7, -2.4, 2); n('sdbH', 3, 0.1, 2);
  c.lier('rue', 'portail', 'perron', 'entree', 'cA', 'cB', 'cC', 'arr', 'gar', 'gar2'); c.lier('cA', 'parents'); c.lier('arr', 'porteJ', 'jA', 'jB'); c.lier('cB', 'e0', 'p1', 'h1', 'cuiP', 'cui'); c.lier('h1', 'salP', 'sal'); c.lier('h1', 'f1P', 'f1'); c.lier('h1', 'sdbP', 'sdb', 'sdb2'); c.lier('h1', 'p1', 'e1', 'p2', 'h2', 'vic'); c.lier('h2', 'fr2'); c.lier('h2', 'sdbH');
  c.entree = 'rue';
  const L = (id, x, z, e, nn) => { c.spot('lit-' + id, x, z - 0.1, 0, 'couche', nn, { e, y: 0.4 }); c.spot('lit-assis-' + id, x, z - 0.1, 0, 'couchetel', nn, { e, y: 0.4 }); };
  L('principal', -4.1, 3.6, 2, 'vic'); L('frere1', 4.2, -4.1, 1, 'f1'); L('frere2', -4.1, -3.9, 2, 'fr2'); L('parents', -3.72, 4.2, 0, 'parents'); L('parents', -2.88, 4.2, 0, 'parents'); L('ami', -2.6, 2.8, 1, 'sal');
  c.spots['lit-ami'][0].ry = PI / 2; c.spots['lit-assis-ami'][0].ry = PI / 2;
  c.spot('bureau-principal', 3.8, 3.1, PI / 2, 'ecrire', 'vic', { e: 2 }); c.spot('bureau-frere1', 1.75, -4.4, PI, 'ecrire', 'f1', { e: 1 }); c.spot('bureau-frere2', 3.8, -3.2, PI / 2, 'ecrire', 'fr2', { e: 2 }); c.spot('tapis-frere2', -0.4, -2.7, PI, 'jardiner', 'fr2', { e: 2 }); c.spot('aquarium-frere1', 4.1, -2.65, PI / 2, 'cuisiner', 'f1', { e: 1 }); c.spot('bureau', -2.3, -1.85, PI, 'ecrire', 'cui', { e: 1 });
  for (const [x, z, q] of [[-3.5, -1.85, PI], [-2.9, -3.35, 0], [-2.3, -1.85, PI], [-3.5, -3.35, 0], [-2.9, -1.85, PI], [-2.3, -3.35, 0]]) c.spot('table', x, z, q, 'manger', 'cui', { e: 1 });
  c.spot('douche', 4.4, 0.6, PI, 'douche', 'sdbH', { e: 2 }); c.spot('douche', 4.4, 4.8, PI, 'douche', 'sdb2', { e: 1 }); c.spot('douche', 4.1, 1.2, PI / 2, 'cuisiner', 'sdb', { e: 1 }); c.spot('douche', 4.1, 2.2, PI / 2, 'cuisiner', 'sdb', { e: 1 });
  c.spot('cuisine', -3.6, -4.5, PI, 'cuisiner', 'cui', { e: 1 }); c.spot('cuisine', -2.7, -4.5, PI, 'cuisiner', 'cui', { e: 1 });
  for (const x of [-3.2, -2.6, -2]) c.spot('canape', x, 2.82, 0, 'canape', 'sal', { e: 1 }); c.spot('canape', -4.3, 4.35, PI / 2, 'canape', 'sal', { e: 1 }); c.spot('canape', 0.9, 3.1, -PI / 4, 'canape', 'sal', { e: 1 });
  c.spot('ordi', 3.85, 0.9, PI / 2, 'ordi', 'gar2'); c.spot('ordi', 3.85, -0.75, PI / 2, 'ordi', 'gar2');
  for (const [x, z, q, p] of [[0.9, -7.9, PI, 'assis'], [2.1, -9.3, 0, 'assis'], [-3.5, -10.5, 1, 'jardiner'], [4.2, -14.5, 2.4, 'debout']]) c.spot('jardin', x, z, q, p, 'jB');
  c.spot('lecture', -4.3, 4.35, PI / 2, 'livre', 'sal', { e: 1 });
  c.zone = { w: 10, d: 11, h: 9 }; c.vue = { dist: 19, haut: 1.05 }; c.repos = { x: 0, z: 3, dist: 34 };
}

// ── Lycée ───────────────────────────────────────────────────────────────────
function lycee(c) {
  const F = c.l.couleur || '#e6d3b3', rng = new Hasard(31), cour = new Kit(), q = new Kit(), t = new Kit(), h = 9.6;
  cour.douce(0, 0.03, 0, 45, 0.08, 29, '#cdc6b8', 0.5); cour.douce(0, 0.06, 6, 22, 0.08, 14, '#b9a894', 0.6);
  cour.boite(0, 0.12, 6, 0.08, 0.03, 14, '#f3eee4'); cour.tore(0, 0.15, 6, 2, 0.05, '#f3eee4', 'mat', { rx: PI / 2 }); for (const s of [-1, 1]) { cour.cyl(s * 10.4, 0, 6, 0.08, 3, '#5a5f68'); cour.boite(s * 10.1, 2.5, 6, 0.06, 0.8, 1.2, '#ffffff'); cour.tore(s * 9.7, 2.6, 6, 0.24, 0.02, '#d9572b', 'mat', { rx: PI / 2 }); }
  for (const x of [-9, 9]) for (const z of [0.5, 11.5]) arbre(cour, x, 0.1, z, 1.15, 0, rng); for (const x of [-4, 4]) M.banc(cour, x, -2.6, 0); for (const z of [3.5, 8.5]) M.banc(cour, -10.3, z, PI / 2);
  for (const s of [-1, 1]) { cour.boite(s * 7.2, 0.1, 13.8, 9, 0.5, 0.3, '#cfc4b2'); for (let x = 0; x < 15; x++) cour.boite(s * (3 + x * 0.6), 0.6, 13.8, 0.06, 1.3, 0.06, '#3c4a44'); cour.boite(s * 2.6, 0, 13.8, 0.6, 2.5, 0.6, '#cfc4b2'); }
  c.dehors = cour.construire();
  const aile = (x, z, w, d, cotes) => { q.entrer(x, 0, z, 0); q.boite(0, 0, 0, w, h, d, F); q.boite(0, 0, 0, w + 0.14, 0.8, d + 0.14, NOIRE2); fenetres(q, w, h, d, { etages: 3, rng, pas: 2.7, taille: [1.3, 1.75], cotes, cadre: '#f6efe2' }); q.boite(0, h, 0, w + 0.5, 0.3, d + 0.5, '#f1e7d4'); q.sortir(); t.toit4(x, h + 0.3, z, w + 0.8, 2.8, d + 0.8, TOITS[0]); };
  aile(0, -9, 44, 10, [0, 1, 2, 3]); aile(-17, 5, 10, 18, [0, 1, 3]); aile(17, 5, 10, 18, [0, 1, 3]);
  q.boite(0, 0, -3.8, 7, h + 1.2, 1.2, '#f1e7d4'); q.toit2(0, h + 1.2, -3.8, 7.6, 2, 1.6, '#f1e7d4', 'mat', { ry: 0 }); q.panneau(0, 0.2, -3.15, 2.6, 2.9, '#4b5d55'); q.cyl(0, h - 0.7, -3.2, 0.95, 0.1, '#ffffff', 'mat', { rx: PI / 2 }); q.boite(0, h - 0.7, -3.08, 0.06, 0.62, 0.02, '#25272c'); q.boite(0.2, h - 0.72, -3.08, 0.42, 0.06, 0.02, '#25272c');
  c.coques = [q.construire()]; c.toit = t.construire(); const p = panneauTexte(c.l.nom.toUpperCase(), 13, 1.1, { c: '#3a3b41' }); p.position.set(0, 7.15, -3.12); p.scale.setScalar(0.5); c.coques[0].add(p);
  const k = new Kit();
  k.boite(0, 0, -9, 44, 0.04, 10, '#d8c7a6'); k.boite(-17, 0, 5, 10, 0.04, 18, '#c5cfd1'); k.boite(17, 0, 5, 10, 0.04, 18, '#d8c7a6'); k.boite(15, 0.01, -9, 14, 0.04, 10, '#d9d6cc');
  M.mur(k, -22, -14, 22, -14, { e: 0.25, c: F }); M.mur(k, -22, -14, -22, 14, { e: 0.25, c: F }); M.mur(k, 22, -14, 22, 14, { e: 0.25, c: F }); M.mur(k, -12, -4, 12, -4, { e: 0.25, c: F, trous: [[10.6, 13.4]] }); for (const s of [-1, 1]) { M.mur(k, s * 12, -4, s * 12, 14, { e: 0.25, c: F, trous: [[1, 2.2]] }); M.mur(k, s * 12, 14, s * 22, 14, { e: 0.25, c: F }); }
  M.mur(k, -8, -14, -8, -4, { trous: [[7.6, 8.8]] }); M.mur(k, 8, -14, 8, -4, { trous: [[7, 8.8]] }); M.mur(k, -22, -4, -12, -4, {}); M.mur(k, 12, -4, 22, -4, {}); M.mur(k, 12, 4, 22, 4, { trous: [[1.4, 2.6]] });
  // salle de cours (aile principale gauche), face au tableau à gauche
  k.boite(-21.8, 0.5, -9, 0.06, 0.85, 4.6, '#2f5d4a'); M.bureau(k, -20.4, -9, PI / 2, {});
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = -17.8 + i * 2.3, z = -12.4 + j * 2.2; M.table(k, x, z, 0.6, 1.35, { c: '#d9c39a' }); for (const e of [-0.35, 0.35]) { M.chaise(k, x + 0.62, z + e, -PI / 2, '#5b8bb0'); c.spot('classe', x + 0.62, z + e, -PI / 2, 'ecrire', 'cl'); } }
  // salle de spécialité (aile gauche) : paillasses et maquettes
  k.boite(-17, 0.5, 13.8, 4.4, 0.85, 0.06, '#f5f7f8'); for (let j = 0; j < 4; j++) for (const x of [-19.3, -14.9]) { const z = 10.6 - j * 3.1; M.table(k, x, z, 2.6, 0.8, { c: '#eef0f1', pied: '#59616a' }); k.boite(x - 0.7, 0.74, z, 0.4, 0.22, 0.3, '#e2572b'); k.cyl(x + 0.75, 0.74, z, 0.1, 0.26, '#3c8fb5', 'lisse'); for (const e of [-0.6, 0.6]) { M.chaise(k, x + e, z - 0.72, 0, '#59616a'); c.spot('classe-spe', x + e, z - 0.72, 0, j % 2 ? 'ecrire' : 'ecouter', 'sp'); } }
  // cantine
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 10.4 + i * 3.1, z = -7 - j * 3.9; M.table(k, x, z, 1.6, 2.6, { c: '#f2e7cf' }); for (const s of [-1, 1]) for (const e of [-0.8, 0, 0.8]) { M.chaise(k, x + s * 1.05, z + e, s > 0 ? -PI / 2 : PI / 2, '#d9772b'); c.spot('cantine', x + s * 1.05, z + e, s > 0 ? -PI / 2 : PI / 2, 'manger', 'ca'); } }
  k.douce(15, 0, -13.4, 9, 0.95, 0.8, '#c3c8ce', 0.05, 'metal');
  // hall et CDI
  for (const x of [-6, -3, 3, 6]) k.douce(x, 0, -13.5, 2.6, 1.1, 0.5, ['#3c5a86', '#b8463a', '#3f6b58', '#e0a83f'][(x + 6) / 3 | 0], 0.03); M.banc(k, 0, -10, 0);
  for (let i = 0; i < 4; i++) M.etagere(k, 21.6, 6 + i * 2, -PI / 2, 1.8); for (const z of [7, 10.5]) { M.table(k, 16.5, z, 2.4, 1.2); for (const e of [-0.6, 0.6]) { M.chaise(k, 16.5 + e, z - 0.95, 0); M.chaise(k, 16.5 + e, z + 0.95, PI); } } M.bureau(k, 17, 0, PI, {});
  c.etages = [k.construire()];
  const n = (...a) => c.noeud(...a); n('rue', 0, 15); n('cour', 0, 8); n('cg', -9, -1.6); n('cd', 9, -1.6); n('port', 0, -2.8); n('hall', 0, -5.6); n('hg', -6.8, -5.7); n('cl', -9.6, -5.2); n('hd', 6.8, -6.2); n('ca', 8.9, -5.2); n('spP', -12, -2.3); n('sp', -17, -2.2);
  c.lier('rue', 'cour', 'port', 'hall', 'hg', 'cl'); c.lier('hall', 'hd', 'ca'); c.lier('cour', 'cg', 'spP', 'sp'); c.entree = 'rue';
  [[-2, 1, 0.6], [-1, 1.4, -2.4], [3, 3, 1], [4, 3.6, 3.8], [-6, 7, 0.4], [-5.2, 7.9, -2.6], [6, 9.4, 2], [6.9, 8.8, -1], [0, 5, 3], [-3.4, 10.4, 1.4], [2, 8.2, -2], [-7.6, 2.4, 0.7]].forEach(([x, z, a]) => c.spot('cour', x, z, a, 'parler', 'cour'));
  c.spot('eps', 0, 6, 0, 'ballon', 'cour', { zone: [-9.5, 9.5, -0.5, 12.2] }); c.ballon = true;
  c.zone = { w: 44, d: 28, h: 11 }; c.vue = { dist: 30, haut: 1.0 }; c.repos = { x: 0, z: 0, dist: 62 };
}

// ── Salle la salle ────────────────────────────────────────────────────────────
function salleSport(c) {
  const { w, d } = c.l, q = new Kit(), t = new Kit(), g = new Kit(), h = 5.4, C = c.l.couleur || '#2b2d33';
  g.douce(0, 0.03, 0.6, w + 2, 0.08, d + 3, '#bdb8ae', 0.5); for (const x of [-w / 2 - 0.2, w / 2 + 0.2]) M.plante(g, x, d / 2 + 1.1, 1.6); c.dehors = g.construire();
  q.boite(0, 0, 0, w, h, d, C); for (let x = -w / 2 + 0.5; x < w / 2; x += 1) for (const s of [-1, 1]) q.boite(x, 0, s * (d / 2 + 0.03), 0.07, h, 0.05, '#1f2126');
  const n = Math.max(3, Math.floor((w - 5) / 3)); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w - 4) / n; q.boite(x, 0.3, d / 2 + 0.06, (w - 4) / n - 0.22, 3, 0.06, '#7e93a3', 'vitre'); } q.boite(0, 0.1, d / 2 + 0.1, 2.4, 2.6, 0.1, '#9fb2bf', 'vitre'); q.boite(0, 3.5, d / 2 + 0.5, w * 0.72, 1.35, 0.5, '#1b1c20'); q.boite(0, 3.4, d / 2 + 0.8, w * 0.72, 0.08, 0.05, '#ff6a3d', 'lueur');
  t.boite(0, 0, 0, w + 0.4, 0.5, d + 0.4, '#3a3c43'); for (const x of [-w * 0.3, w * 0.1]) t.boite(x, 0.5, -1.5, 2.2, 1.1, 2, '#8d939c'); c.coques = [q.construire()]; c.toit = t.construire(); c.toitY = h;
  const p = panneauTexte(c.l.nom.toUpperCase(), w * 0.5, 1.05, { c: '#ffffff', lueur: true, poids: 800 }); p.position.set(0, 4.18, d / 2 + 0.77); c.coques[0].add(p);
  const k = new Kit(), x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
  k.boite(0, 0, 0, w, 0.04, d, '#4c5058'); k.boite(x0 + 3, 0.005, 0, 6, 0.04, d, '#c7b08c'); k.boite(w * 0.14, 0.01, z0 + 3.3, w * 0.56, 0.04, 5.2, '#2f5d8c');
  M.mur(k, x0, z1, x1, z1, { e: 0.25, c: C, trous: [[w / 2 - 1.2, w / 2 + 1.2]] }); M.mur(k, x0, z0, x1, z0, { e: 0.25, c: C }); M.mur(k, x0, z0, x0, z1, { e: 0.25, c: C }); M.mur(k, x1, z0, x1, z1, { e: 0.25, c: C }); M.mur(k, x0, -2, x0 + 6, -2, { trous: [[4.3, 5.4]] }); M.mur(k, x0 + 6, z0, x0 + 6, -2, {});
  k.douce(x0 + 2.4, 0, 5, 0.8, 1.05, 3.2, '#ff6a3d', 0.2); k.douce(x0 + 2.4, 1.05, 5, 1, 0.06, 3.4, '#f4f2ed', 0.2); for (let i = 0; i < 4; i++) k.douce(x0 + 0.45, 0, -2.9 - i * 1.45, 0.6, 1.1, 1.3, i % 2 ? '#8d939c' : '#a5abb3', 0.03, 'lisse'); M.banc(k, x0 + 3, -5.5, PI / 2);
  for (let i = 0; i < 5; i++) { const x = 1 + i * 2.3; if (x < x1 - 1.2) { M.tapisCourse(k, x, z1 - 2.2, 0); c.spot('sport', x, z1 - 2.3, 0, 'tapis', 'ce', { y: 0.2 }); } }
  for (let i = 0; i < 3; i++) { const x = x0 + 7.4 + i * 1.7; M.velo(k, x, z1 - 2.2, 0); c.spot('sport', x, z1 - 2.45, 0, 'velo', 'ce'); }
  for (let i = 0; i < 3; i++) { const x = x0 + 9 + i * 3.1; M.bancMuscu(k, x, 0.4, 0); c.spot('sport', x, 0.95, 0, 'developpe', 'ce', { obj: 'barre' }); }
  for (let i = 0; i < 2; i++) { const x = x0 + 10 + i * 3.6; M.rack(k, x, z0 + 2.2, 0); c.spot('sport', x, z0 + 2.5, 0, 'squat', 'ce', { obj: 'barre' }); }
  M.halteres(k, x1 - 4, z0 + 1, 0); M.halteres(k, x1 - 7.2, z0 + 1, 0); for (const x of [x1 - 2.8, x1 - 4.8, x1 - 6.8]) c.spot('sport', x, z0 + 3, PI, 'curl', 'ce', { obj: 'halteres' });
  k.boite(x1 - 5.5, 0.02, z0 + 0.2, 8, 1.5, 0.05, '#b9cfdb', 'lisse'); M.plante(k, x1 - 0.9, z1 - 1, 1.3);
  c.etages = [k.construire()]; c.noeud('rue', 0, z1 + 1.8); c.noeud('po', 0, z1 - 0.5); c.noeud('ce', 0, 2.8); c.lier('rue', 'po', 'ce'); c.entree = 'rue';
  c.spots.sport = [0, 8, 11, 5, 13, 1, 9, 6, 14, 2, 10, 3, 12, 7, 4].map((i) => c.spots.sport[i]).filter(Boolean);
  c.zone = { w, d, h: 6.5 }; c.vue = { dist: 20, haut: 1.0 }; c.repos = { x: 0, z: 0, dist: 42 };
}

// ── Cathédrale Notre-Dame-de-l'Assomption : repère 15,5 x 27, façade vers +z ──
export function cathedrale() {
  const k = new Kit();
  // Cathédrale en pierre noire
  k.entrer(0, 0, 0, 0); k.boite(0, 0, 0, 9, 13, 24, NOIRE); k.boite(0, 0, -1, 15.5, 8, 21, NOIRE2); k.toit2(0, 13, 0, 24, 4.4, 9.6, '#4d5560', 'mat', { ry: PI / 2 }); k.boite(0, 8, -1, 15.7, 0.35, 21.2, '#55575e');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) { k.boite(s * 8.1, 0, -9.5 + i * 3.6, 0.9, 10, 0.9, NOIRE); k.toit4(s * 8.1, 10, -9.5 + i * 3.6, 1, 1.5, 1, NOIRE); k.boite(s * 6.2, 9, -9.5 + i * 3.6, 4, 0.4, 0.4, NOIRE2, 'mat', { rz: -s * 0.5 }); k.panneau(s * 7.78, 2.4, -7.7 + i * 3.6, 1.2, 4, '#c98b5a', 'vitre', s * PI / 2); }
    k.entrer(s * 5.2, 0, 12, 0); k.boite(0, 0, 0, 4.6, 19, 4.6, NOIRE); for (const a of [-1, 1]) for (const b of [-1, 1]) { k.boite(a * 2.2, 0, b * 2.2, 0.8, 20, 0.8, NOIRE2); k.toit4(a * 2.2, 20, b * 2.2, 0.9, 2.6, 0.9, NOIRE); } k.cyl(0, 19, 0, 2.5, 17, '#43454c', 'mat', { r2: 0.05, seg: 8 }); k.boule(0, 36.1, 0, 0.2, '#b8a264', 'metal'); for (const y of [8, 13.4]) for (let f = 0; f < 4; f++) { const a = f * PI / 2; k.panneau(Math.sin(a) * 2.34, y, Math.cos(a) * 2.34, 1.1, 3.6, '#1d1e22', 'mat', a); } k.sortir();
  }
  k.boite(0, 0, 12.4, 6, 14, 2.4, NOIRE); k.toit2(0, 14, 12.4, 6, 3.4, 2.4, NOIRE, 'mat'); k.cyl(0, 9.6, 13.62, 1.9, 0.12, '#d9a05f', 'vitre', { rx: PI / 2, seg: 20 }); k.tore(0, 9.6, 13.75, 1.9, 0.18, NOIRE2, 'mat'); for (const x of [-5.2, 0, 5.2]) { k.panneau(x, 0.2, x ? 14.36 : 13.66, 2, 4.2, '#5e3f2c'); } k.boite(0, 0, 14.4, 15, 0.3, 2, '#77756f'); k.sortir();
  return k.construire();
}

// ── Place de la Victoire ────────────────────────────────────────────────────
function tableBar(c, k, x, z, col, n) { k.cyl(x, 0, z, 0.05, 0.72, '#4b4f57', 'metal'); k.cyl(x, 0.72, z, 0.42, 0.04, '#e9e4d8', 'lisse'); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, X = x + Math.cos(a) * 0.82, Z = z + Math.sin(a) * 0.82, ry = Math.atan2(x - X, z - Z); M.chaise(k, X, Z, ry, col); c.spot('terrasse', X, Z, ry, 'boireassis', n, { obj: 'verre' }); } for (const a of [0.6, 3.4]) { k.cyl(x + Math.cos(a) * 0.2, 0.76, z + Math.sin(a) * 0.2, 0.03, 0.12, '#e2a13a', 'lisse'); } }
function placeVictoire(c) {
  const k = new Kit(), r = new Hasard(5);
  k.douce(0, 0.03, 0, 34, 0.1, 26, '#8b8880', 0.4); for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) k.boite(-15.1 + i * 3.6 + 0.7, 0.1, -11 + j * 3.6, 3.5, 0.045, 3.5, '#a29e94');
  // Fontaine et statue
  k.entrer(-5, 0.12, 1, 0); for (let i = 0; i < 3; i++) k.cyl(0, i * 0.16, 0, 3.4 - i * 0.35, 0.17, NOIRE2, 'mat', { seg: 8 }); k.cyl(0, 0.48, 0, 2.5, 0.5, NOIRE, 'mat', { seg: 8 }); k.cyl(0, 0.9, 0, 2.2, 0.1, '#8fc1d4', 'eau', { seg: 8 }); k.boite(0, 0.5, 0, 1.2, 2.7, 1.2, NOIRE); k.boite(0, 3.2, 0, 1.5, 0.2, 1.5, NOIRE2); k.capsule(0, 4.2, 0, 0.34, 1, '#5d6d62'); k.boule(0, 5.15, 0, 0.22, '#5d6d62'); k.capsule(0.35, 4.75, 0.2, 0.08, 0.7, '#5d6d62', 'mat', { rx: -0.9 }); k.sortir();
  for (const [x, z] of [[11.6, -6.4], [11.6, -1.4], [11.6, 3.6], [8, -3.9], [8, 1.1]]) { k.entrer(0, 0.1, 0, 0); tableBar(c, k, x, z, '#b98a5a', 'tb'); k.sortir(); }
  for (const [x, z, q] of [[13.4, -3.9, '#f1e9d8'], [13.4, 1.1, '#f1e9d8'], [9.8, -1.4, '#b23a3a'], [9.8, 4.6, '#f1e9d8'], [9.8, -6.8, '#b23a3a']]) M.parasol(k, x, z, q); for (const z of [-8.6, 6.4]) M.plante(k, 13.6, z, 1.7);
  for (const [x, z, a] of [[-13, -4, PI / 2], [-13, 4, PI / 2]]) M.banc(k, x, z, a);
  c.dehors = k.construire(); 
  c.noeud('rue', 0, 14.5); c.noeud('pl', 2.5, 8); c.noeud('tb', 6.2, 0); c.lier('rue', 'pl', 'tb'); c.entree = 'rue';
  c.spots.terrasse = [0, 4, 8, 12, 16, 1, 2, 3].flatMap((i) => i < 5 && i % 4 === 0 ? c.spots.terrasse.slice(i, i + 4) : []).concat(c.spots.terrasse.slice(8));
  for (const [x, z, a] of [[-2, 4.6, 2.6], [-8, -3, 0.9], [2, -6, 0], [-9, 5, 1.8]]) c.spot('balade', x, z, a, 'debout', 'pl');
  c.zone = { w: 34, d: 28, h: 3 }; c.vue = { dist: 17, haut: 1.12 }; c.repos = { x: 3, z: 0, dist: 62 }; c.ouvert = true;
}

function jaude(c) {
  const k = new Kit(), r = new Hasard(9); k.douce(0, 0.03, 0, 25, 0.1, 43, '#cfc8ba', 0.5); for (let i = 0; i < 10; i++) k.boite(0, 0.1, -19 + i * 4.2, 24, 0.045, 0.35, '#a9a398');
  // statue équestre sur son socle à colonnes
  k.entrer(0, 0.1, 10, 0); k.douce(0, 0, 0, 5, 0.5, 5, '#b9b2a4', 0.2); for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) k.cyl(a, 0.5, b, 0.3, 3.6, '#e2dccd'); k.douce(0, 4.1, 0, 4.2, 0.5, 4.2, '#d5cebf', 0.1); k.capsule(0, 5.9, 0, 0.5, 1.5, '#5d7566', 'mat', { rx: PI / 2 - 0.25 }); k.capsule(0, 6.7, 1.2, 0.24, 0.8, '#5d7566', 'mat', { rx: 0.5 }); k.boule(0, 7.3, 1.6, 0.28, '#5d7566', 'mat', { sz: 1.6 }); for (const [a, b, q] of [[0.25, 0.8, -0.7], [-0.25, 0.8, -0.4], [0.25, -0.8, 0.5], [-0.25, -0.8, 0.8]]) k.capsule(a, 5.1, b, 0.12, 0.9, '#5d7566', 'mat', { rx: q }); k.capsule(0, 7.0, -0.1, 0.26, 0.7, '#5d7566'); k.boule(0, 7.75, -0.1, 0.2, '#5d7566'); k.boite(0.45, 7.2, 0.1, 0.05, 1.5, 0.05, '#5d7566', 'mat', { rx: -0.6, rz: -0.3 }); k.sortir();
  for (let z = -18; z < 8; z += 5.2) for (const x of [-9.5, 9.5]) { arbre(k, x, 0.1, z, 1.15, 0, r); k.cyl(x, 0.1, z, 0.9, 0.04, '#8b6b4c'); } for (const z of [-15.4, -5, 5.4]) for (const s of [-1, 1]) M.banc(k, s * 7.2, z, -s * PI / 2);
  for (let i = 0; i < 4; i++) { k.cyl(0, 0.1, -14 + i * 4, 0.6, 0.1, '#8fc1d4', 'eau'); k.cyl(0, 0.1, -14 + i * 4, 0.05, 1.5, '#d7ecf4', 'verre'); }
  k.boite(8.6, 0, 17.2, 5, 0.2, 1.8, '#9a958b'); k.boite(8.6, 0.2, 16.4, 4.4, 2.2, 0.06, '#bcd3dd', 'verre'); k.boite(8.6, 2.4, 17, 4.8, 0.1, 1.6, '#3a3d44');
  c.dehors = k.construire(); c.noeud('rue', 0, 22); c.noeud('a', 3.5, 14); c.noeud('b', 3.5, 0); c.noeud('d', 3, -12); c.lier('rue', 'a', 'b', 'd'); c.entree = 'rue';
  [[4, 12, 'a'], [-4, 3, 'b'], [4, -6, 'b'], [-4, -13, 'd'], [5, -17, 'd'], [-5, 8, 'a'], [5, 3, 'b'], [-5, -5, 'b']].forEach(([x, z, n], i) => c.spot('balade', x, z, i, i % 3 ? 'debout' : 'tel', n)); c.zone = { w: 25, d: 43, h: 2 }; c.vue = { dist: 20, haut: 1.05 }; c.repos = { x: 0, z: 0, dist: 60 }; c.ouvert = true;
}

function parc(c) {
  const reel = !!c.l.reel, { w, d } = c.l, k = new Kit(), r = new Hasard(hacher(c.l.id)), R = [w * 0.38, d * 0.34]; if (!reel) k.douce(0, 0.03, 0, w, 0.1, d, '#8aa669', 2);
  const pt = (a, s = 1) => [Math.cos(a) * R[0] * s, Math.sin(a) * R[1] * s]; const b = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI, [x, z] = pt(a); k.cyl(x, 0.1, z, 1.25, 0.04, '#dccba4', 'mat', { seg: 10 }); b.push([x, z]); const [x2, z2] = pt(a + PI / 40); k.cyl(x2, 0.1, z2, 1.25, 0.04, '#dccba4', 'mat', { seg: 10 }); }
  for (let i = 0; i < 8; i++) k.cyl(0, 0.1, R[1] + i * (d / 2 - R[1]) / 7, 1.25, 0.041, '#dccba4', 'mat', { seg: 10 });
  if (!reel) k.ajouter(new T.CircleGeometry(1, 36).rotateX(-PI / 2).toNonIndexed(), -w * 0.06, 0.16, 0, '#7fb6cc', 'eau', { sx: w * 0.17, sz: d * 0.17 }); k.ajouter(new T.RingGeometry(1, 1.07, 36).rotateX(-PI / 2).toNonIndexed(), -w * 0.06, 0.165, 0, '#cfc6b4', 'mat', { sx: w * 0.17, sz: d * 0.17 });
  if (!reel) { k.entrer(w * 0.2, 0.1, -1, 0); k.cyl(0, 0, 0, 2.6, 0.35, '#d9d2c2', 'mat', { seg: 8 }); for (let i = 0; i < 8; i++) k.cyl(Math.cos(i * PI / 4) * 2.2, 0.35, Math.sin(i * PI / 4) * 2.2, 0.07, 2.3, '#f4f2ed'); k.cyl(0, 2.65, 0, 2.9, 1.2, '#5d7a70', 'mat', { r2: 0.1, seg: 8 }); k.sortir(); }
  if (!reel) for (let i = 0; i < 34; i++) { const a = r.entre(0, 2 * PI), s = r.chance(0.65) ? r.entre(1.16, 1.34) : r.entre(0.6, 0.82), [x, z] = pt(a, s); if (Math.abs(x) < 3 && z > 0) continue; if (Math.abs(x) > w / 2 - 1.5 || Math.abs(z) > d / 2 - 1.5 || Math.hypot(x - w * 0.2, z + 1) < 4) continue; arbre(k, x, 0.1, z, r.entre(0.9, 1.5), r.entier(0, 2), r); }
  for (const a of [0.5, 1.2, 2.2, 3.4, 4.3, 5.4]) { const [x, z] = pt(a, 0.86); M.banc(k, x, z, Math.atan2(x, z)); } for (let i = 0; i < 30; i++) { const [x, z] = pt(r.entre(0, 6.28), r.entre(0.55, 0.78)); k.boule(x, 0.2, z, 0.13, r.choix(['#e0607e', '#f2b53c', '#ffffff', '#a06bc9']), 'mat', { seg: 6 }); }
  c.dehors = k.construire(); c.noeud('rue', 0, d / 2 + 0.6); c.noeud('a', 0, R[1]); c.lier('rue', 'a'); c.entree = 'rue';
  for (let i = 0; i < 9; i++) { const [x, z] = pt(0.4 + i * 0.68, i % 2 ? 0.97 : 1.03); c.spot('balade', x, z, i, i % 3 === 0 ? 'parler' : 'debout', 'a'); } c.spot('course', b[10][0], b[10][1], 0, 'course', 'a', { boucle: b }); c.zone = { w, d, h: 2 }; c.vue = { dist: 20, haut: 1.0 }; c.repos = { x: 0, z: 0, dist: 58 }; c.ouvert = true;
}

function stade(c) {
  const { w, d } = c.l, k = new Kit(), W = w - 4, D = d - 4; k.douce(0, 0.03, 0, w, 0.08, d, '#b9b2a4', 0.6); k.douce(0, 0.08, 0, W, 0.07, D, '#4f9a5a', 0.2); const L = '#f4f7f2';
  for (const s of [-1, 1]) { k.boite(0, 0.145, s * (D / 2 - 0.6), W - 1, 0.015, 0.14, L); k.boite(s * (W / 2 - 0.6), 0.145, 0, 0.14, 0.015, D - 1, L); k.entrer(s * (W / 2 - 0.5), 0.14, 0, s * -PI / 2); for (const a of [-2, 2]) k.boite(a, 0, 0, 0.1, 2, 0.1, '#ffffff'); k.boite(0, 1.95, 0, 4.1, 0.1, 0.1, '#ffffff'); k.boite(0, 0, -0.9, 4, 1.9, 0.04, '#dfe6ea', 'verre'); k.sortir(); k.boite(0, 0, s * (d / 2 - 0.3), w - 1, 1.6, 0.05, '#7d9a8a', 'verre'); for (const a of [-1, 1]) { k.cyl(a * (w / 2 - 0.8), 0, s * (d / 2 - 0.6), 0.12, 8, '#8d939c', 'metal'); k.boite(a * (w / 2 - 1), 7.8, s * (d / 2 - 0.8), 1, 0.5, 0.3, '#fff2cf', 'lampe'); } }
  k.boite(0, 0.145, 0, 0.14, 0.015, D - 1, L); k.ajouter(new T.RingGeometry(0.93, 1, 36).rotateX(-PI / 2).toNonIndexed(), 0, 0.165, 0, L, 'mat', { sx: 2.6, sz: 2.6 });
  c.dehors = k.construire(); c.noeud('rue', 0, d / 2 + 0.8); c.noeud('a', 0, D / 2 - 1); c.lier('rue', 'a'); c.entree = 'rue'; c.spot('match', 0, 0, 0, 'ballon', 'a', { zone: [-W / 2 + 2, W / 2 - 2, -D / 2 + 1.5, D / 2 - 1.5] }); c.ballon = true; c.zone = { w, d, h: 2 }; c.vue = { dist: 22, haut: 0.95 }; c.repos = { x: 0, z: 0, dist: 50 }; c.ouvert = true;
}

function sommet(c) { // la place de Victor face aux volcans
  const k = new Kit(); k.cyl(0, -9, 0, 26, 9, '#9aa47c', 'mat', { r2: 19, seg: 26 }); k.cyl(0, 0, 0, 3.4, 0.03, '#cbb78f'); for (let i = 0; i < 16; i++) k.caillou(Math.cos(i * 2.4) * (9 + i % 5 * 2), 0.1, Math.sin(i * 2.4) * (9 + i % 5 * 2), 0.5 + (i % 3) * 0.3, i % 2 ? '#8b8f83' : '#7f8a68'); M.banc(k, 2.4, 1.4, 0.4); M.banc(k, -1.6, 1.8, -0.2); c.dehors = k.construire(); c.dehors.position.y = sommetPuy() - 2; c.noeud('rue', 0, 0); c.entree = 'rue';
  [[1.2, 2.6, 0.4], [0.1, 3.1, 0.1], [2.3, 2.4, 0.8], [-1.2, 3, -0.3]].forEach(([x, z, a]) => c.spot('sommet', x, z, a, 'panorama', 'rue')); c.relief = true; c.zone = { w: 14, d: 14, h: 3 }; c.vue = { dist: 13, haut: 1.15 }; c.repos = { x: 0, z: 0, dist: 60 }; c.ouvert = true;
}

function gare(c) { // le bâtiment vient du vrai plan : on ajoute le parvis et les voyageurs
  const k = new Kit(); k.douce(0, 0.03, 0, 18, 0.1, 9, '#cfc8ba', 0.5); for (const x of [-6, 6]) M.banc(k, x, 0, 0); for (const x of [-8, 8]) M.plante(k, x, 1, 1.6); k.boite(0, 0, 3.6, 0.3, 3.4, 0.3, '#3a3d44'); c.dehors = k.construire();
  const p = panneauTexte(c.l.nom, 4.6, 0.8, { c: '#ffffff', fond: '#1f5f9f' }); p.position.set(0, 3.1, 3.8); const gr = new T.Group(); gr.add(p); c.dehors.add(gr);
  c.noeud('rue', 0, 5); c.noeud('a', 0, 1.6); c.lier('rue', 'a'); c.entree = 'rue'; for (const x of [-3, 0, 3]) c.spot('quai', x, 1.5, 0, 'debout', 'a'); c.zone = { w: 18, d: 9, h: 4 }; c.vue = { dist: 24, haut: 0.95 }; c.repos = { x: 0, z: 0, dist: 90 }; c.ouvert = true;
}

function terrasse(c) { // bar avec terrasse, pour les lieux ajoutés et les quais de Lyon
  const { w, d } = c.l, k = new Kit(), r = new Hasard(hacher(c.l.id)), col = c.l.couleur || '#3f6b58', db = Math.min(5.5, d * 0.5); k.douce(0, 0.03, 0.5, w, 0.1, d + 1, '#c9c1b1', 0.4); k.entrer(0, 0, -d / 2 + db / 2, 0); k.boite(0, 0, 0, w, 6, db, '#ecdcc0'); k.boite(0, 0, 0, w + 0.1, 2.9, db + 0.1, col); fenetres(k, w, 6, db, { etages: 2, bas: 1, rng: r, allume: 0.7 }); k.toit4(0, 6, 0, w + 0.8, 1.9, db + 0.8, r.choix(TOITS)); for (let x = -w / 2 + 2; x < w / 2 - 1; x += 2.8) k.panneau(x, 0.2, db / 2 + 0.1, 2.2, 2.2, '#c9a46a', 'vitre'); k.boite(0, 2.8, db / 2 + 0.9, w - 0.6, 0.1, 1.8, col, 'mat', { rx: 0.16 }); k.sortir();
  const zt = d / 2 - (d - db) / 2 + 0.4; for (let x = -w / 2 + 2.4; x < w / 2 - 1.6; x += 3.4) { k.entrer(0, 0.1, 0, 0); tableBar(c, k, x, zt, '#b98a5a', 'tb'); k.sortir(); M.parasol(k, x + 1.5, zt - 1.1, r.chance(0.5) ? '#f1e9d8' : col); }
  c.dehors = k.construire(); const p = panneauTexte(c.l.nom, Math.min(w * 0.7, 8), 0.7, { c: '#fff4da' }); p.position.set(0, 2.55, -d / 2 + db + 0.12); c.dehors.add(p); c.noeud('rue', 0, d / 2 + 1); c.noeud('tb', 0, d / 2 - 0.3); c.lier('rue', 'tb'); c.entree = 'rue'; c.zone = { w, d, h: 3 }; c.vue = { dist: 15, haut: 1.1 }; c.repos = { x: 0, z: 0, dist: 40 }; c.ouvert = true;
}

// ── Bâtiments génériques avec un intérieur simple ───────────────────────────
function generique(c) {
  const l = c.l, { w, d } = l, g = l.genre, r = new Hasard(hacher(l.id)), F = l.couleur || '#e8dcc6', q = new Kit(), t = new Kit(), e = new Kit(), k = new Kit(), x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
  const et = l.etages || { logement: 2, ecole: 3, bureau: 6, biblio: 2, cinema: 2, resto: 1, commerce: 2 }[g] || 2, h = et * (g === 'cinema' ? 4 : 3.1);
  e.douce(0, 0.03, 0.4, w + 2.4, 0.08, d + 2.6, g === 'logement' ? '#8fae6b' : '#c5bfb2', 0.5); if (g === 'logement') { e.douce(0, 0.05, z1 + 0.9, 1.4, 0.08, 1.6, '#cfc7b6', 0.1); for (const s of [-1, 1]) e.douce(s * (w / 2 - 1.4), 0.05, z1 + 1.1, 2.6, 0.75, 0.6, '#5d7d4c', 0.25); }
  c.dehors = e.construire();
  q.boite(0, 0, 0, w, h, d, F); q.boite(0, 0, 0, w + 0.12, 0.6, d + 0.12, '#b9ae9c');
  if (g === 'bureau') { for (let i = 0; i < et; i++) for (let f = 0; f < 4; f++) { const a = f * PI / 2, L = f % 2 ? d : w, P = f % 2 ? w : d, n = Math.floor(L / 1.9); for (let j = 0; j < n; j++) { const u = (j - (n - 1) / 2) * L / n; q.panneau(Math.cos(a) * u + Math.sin(a) * (P / 2 + 0.03), i * 3.1 + 0.5, -Math.sin(a) * u + Math.cos(a) * (P / 2 + 0.03), L / n - 0.16, 2.2, '#86a3b8', r.chance(0.5) ? 'vitre' : 'vitreOff', a); } } }
  else if (g === 'cinema') { q.boite(0, 3.2, z1 + 0.9, w * 0.8, 0.5, 2, '#f4efe4'); q.boite(0, 3.12, z1 + 0.9, w * 0.8, 0.07, 1.9, '#ffd98a', 'lueur'); for (const s of [-1, 1]) q.boite(s * w * 0.36, 3.8, z1 + 0.1, 0.3, 3.6, 0.2, '#ffd98a', 'lueur'); for (const x of [-3.6, 0, 3.6]) q.panneau(x, 0.1, z1 + 0.05, 2.8, 2.7, '#c9a46a', 'vitre'); }
  else { fenetres(q, w, h, d, { etages: et, rng: r, volets: g === 'logement' ? r.choix(['#7f9b8c', '#8a5a44', '#5e7690']) : null, taille: g === 'biblio' ? [1.5, 1.9] : g === 'ecole' ? [1.35, 1.7] : [1.05, 1.4], bas: g === 'resto' || g === 'commerce' ? 1 : 0 }); if (g === 'resto' || g === 'commerce') for (let x = x0 + 1.7; x < x1 - 1; x += 2.9) q.panneau(x, 0.25, z1 + 0.07, 2.4, 2.2, '#c9a46a', 'vitre'); q.panneau(0, 0.05, z1 + 0.09, 1.2, 2.2, g === 'logement' ? r.choix(['#3f6b58', '#8a4a3c', '#3c5a86']) : '#4b5d55'); if (g === 'ecole') { q.boite(0, 0, z1 + 0.3, 4.4, h + 0.6, 0.7, '#f3ead8'); q.panneau(0, 0.1, z1 + 0.67, 2.2, 2.6, '#4b5d55'); } if (g === 'resto' || g === 'commerce') q.boite(0, 2.6, z1 + 0.6, w - 0.4, 0.1, 1.2, '#b8463a', 'mat', { rx: 0.2 }); }
  if (['bureau', 'cinema', 'resto', 'commerce', 'biblio'].includes(g)) { t.boite(0, 0, 0, w + 0.4, 0.45, d + 0.4, '#9b968b'); t.boite(w * 0.2, 0.45, 0, 2, 1, 2, '#8d939c'); } else { (g === 'ecole' ? t.toit4 : t.toit2).call(t, 0, 0, 0, w + 0.9, 2.5, d + 0.9, r.choix(TOITS)); t.boite(w * 0.25, 0.5, -1, 0.7, 2.6, 0.7, '#d9c3a5'); }
  c.coques = [q.construire()]; c.toit = t.construire(); c.toitY = h;
  if (g !== 'logement') { const p = panneauTexte(l.nom.replace(/ \(.*\)/, '').toUpperCase(), Math.min(w * 0.7, 12), 0.95, { c: ['cinema', 'bureau'].includes(g) ? '#ffffff' : '#34363c' }); p.position.set(0, g === 'cinema' ? 5.8 : g === 'bureau' ? h - 1 : g === 'resto' || g === 'commerce' ? h - 0.35 : g === 'ecole' ? h - 0.6 : 3.1, z1 + (g === 'ecole' ? 0.72 : 0.14)); if (g === 'ecole') p.scale.setScalar(0.42); c.coques[0].add(p); }
  // intérieur
  k.boite(0, 0, 0, w, 0.04, d, { logement: '#c79f6c', biblio: '#cdb48a', resto: '#d9cdb8', cinema: '#5e2b33', ecole: '#d8c7a6', bureau: '#c3c8ce', commerce: '#e3ddd0' }[g] || '#d9cdb8');
  for (const [a, b, p, s, o] of [[x0, z1, x1, z1, { trous: [[w / 2 - 0.7, w / 2 + 0.7]] }], [x0, z0, x1, z0, {}], [x0, z0, x0, z1, {}], [x1, z0, x1, z1, {}]]) M.mur(k, a, b, p, s, { e: 0.22, c: F, ...o });
  c.noeud('rue', 0, z1 + 1.6); c.noeud('po', 0, z1 - 0.6); c.noeud('ce', 0, 0.3); c.lier('rue', 'po', 'ce'); c.entree = 'rue';
  if (g === 'logement') {
    M.lit(k, x0 + 1.1, z0 + 1.4, 0, { c: r.choix(['#4f8f6b', '#2f5fa8', '#c9566b', '#d99a2b']) }); M.lit(k, x0 + 2.7, z0 + 1.4, 0, { c: '#8c9db0' }); M.bureau(k, 0.4, z0 + 0.6, 0, {}); M.chaise(k, 0.4, z0 + 1.2, PI, '#2f3238'); M.mur(k, x0, -0.6, 1.6, -0.6, { trous: [[4.2, 5.3]] }); M.cuisine(k, x1 - 2.2, z0 + 0.45, 0, 2.2); M.douche(k, x1 - 0.8, -0.2); M.table(k, x1 - 2.1, 2.6, 1.5, 0.9); M.canape(k, x0 + 1.9, 0.5, 0, 2, '#7c8ea3'); M.tele(k, x0 + 1.9, z1 - 0.5, PI); M.plante(k, x0 + 0.6, z1 - 0.6, 1);
    for (const [i, x] of [x0 + 1.1, x0 + 2.7].entries()) { c.spot('lit', x, z0 + 1.3, 0, 'couche', 'ce', { y: 0.4 }); c.spot('lit-assis', x, z0 + 1.3, 0, 'couchetel', 'ce', { y: 0.4 }); } c.spot('bureau', 0.4, z0 + 1.2, PI, 'ecrire', 'ce'); c.spot('ordi', 0.4, z0 + 1.2, PI, 'ordi', 'ce'); c.spot('douche', x1 - 0.8, -0.2, PI, 'douche', 'ce'); for (const [x, z, a] of [[x1 - 2.6, 3.3, PI], [x1 - 1.6, 1.9, 0], [x1 - 1.6, 3.3, PI], [x1 - 2.6, 1.9, 0]]) { M.chaise(k, x, z, a); c.spot('table', x, z, a, 'manger', 'ce'); } c.spot('cuisine', x1 - 2.4, z0 + 1.1, PI, 'cuisiner', 'ce'); for (const x of [-0.6, 0, 0.6]) c.spot('canape', x0 + 1.9 + x, 0.55, 0, 'canape', 'ce'); for (const a of [0, 1, 2]) c.spot('salon', x0 + 1.4 + a * 1, 2.2 + (a % 2) * 0.7, a * 2, 'parler', 'ce');
  } else if (g === 'biblio') { for (let x = x0 + 1.5; x < x1 - 1; x += 2.2) M.etagere(k, x, z0 + 0.35, 0, 1.9); for (const z of [z0 + 3, z0 + 5.2]) for (const x of [x0 + 2, x1 - 2]) M.etagere(k, x, z, 0, 2.6); M.bureau(k, 3.2, z1 - 1.2, PI, {}); for (let i = 0; i < 3; i++) for (const z of [1, 4.2]) { const x = -5.6 + i * 4.6; if (z > 3 && i === 1) continue; M.table(k, x, z, 2.2, 1.1); for (const a of [-0.55, 0.55]) { M.chaise(k, x + a, z - 0.85, 0); M.chaise(k, x + a, z + 0.85, PI); c.spot('lecture', x + a, z - 0.85, 0, 'ecrire', 'ce'); c.spot('lecture', x + a, z + 0.85, PI, 'ecrire', 'ce'); } }
  } else if (g === 'cinema') { k.boite(0, 0.2, z0 + 0.4, w * 0.8, 3.6, 0.1, '#e9eef2', 'lueur'); for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const x = (i - 3) * 1.5, z = z0 + 5 + j * 2; k.douce(x, 0, z, 0.7, 0.45, 0.6, '#b23a3a', 0.1); k.douce(x, 0.4, z + 0.28, 0.7, 0.6, 0.14, '#b23a3a', 0.06); if (i > 0 && i < 6) c.spot('cine', x, z, PI, 'canape', 'ce'); }
  } else if (g === 'resto') { M.cuisine(k, 0, z0 + 0.5, 0, w - 4); for (let x = x0 + 2.1; x < x1 - 1; x += 3.1) for (const z of [0.2, 3.2]) { M.table(k, x, z, 1.1, 1.1, { c: '#e9d2a3' }); for (const s of [-1, 1]) { M.chaise(k, x, z + s * 0.85, s > 0 ? PI : 0, '#b8463a'); c.spot('resto', x, z + s * 0.85, s > 0 ? PI : 0, 'manger', 'ce'); } }
  } else if (g === 'ecole') { k.boite(0, 0.4, z0 + 0.2, 5, 0.9, 0.06, '#2f5d4a'); const nx = Math.max(2, Math.floor((w - 3) / 2.6)), nz = Math.max(2, Math.floor((d - 6) / 2.1)); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i - (nx - 1) / 2) * 2.6, z = z0 + 3.4 + j * 2.1; M.table(k, x, z, 1.35, 0.6); for (const a of [-0.35, 0.35]) { M.chaise(k, x + a, z + 0.62, PI, '#5b8bb0'); c.spot('classe', x + a, z + 0.62, PI, 'ecrire', 'ce'); } } for (let i = 0; i < 6; i++) { c.spot('cour', -4 + i * 1.6, z1 + 1.4 + (i % 2) * 0.6, i, 'parler', 'rue'); c.spot('cantine', c.spots.classe[i * 2 % c.spots.classe.length].x, c.spots.classe[i * 2 % c.spots.classe.length].z, PI, 'manger', 'ce'); }
  } else if (g === 'bureau') { for (let j = 0; j < 3; j++) for (const x of [-4.6, 0, 4.6]) { const z = z0 + 2.2 + j * 3.6; M.bureau(k, x, z, 0, {}); M.chaise(k, x, z + 0.65, PI, '#2f3238'); c.spot('poste', x, z + 0.65, PI, 'ordi', 'ce'); c.spot('cantine', x, z + 0.65, PI, 'manger', 'ce'); } for (const s of [-1, 1]) c.spot('cour', s * 1.5, z1 + 1.8, -s * PI / 2, 'parler', 'rue'); }
  else { for (let x = x0 + 2; x < x1 - 1; x += 2.6) for (const z of [z0 + 1, 0.4]) M.etagere(k, x, z, 0, 2); M.bureau(k, x1 - 2, z1 - 1.6, PI, {}); for (let i = 0; i < 5; i++) c.spot('balade', x0 + 2 + i * 2.2, 2.4, i, 'debout', 'ce'); }
  c.etages = [k.construire()]; c.zone = { w, d, h: h + 1.5 }; c.vue = { dist: Math.max(13, Math.max(w, d) * 0.85), haut: 1.08 }; c.repos = { x: 0, z: 0, dist: Math.max(w, d, h) * 2.1 + 8 };
}

const FABRIQUES = { maison, sport: salleSport, parc, stade, sommet, gare, terrasse, logement: generique, biblio: generique, cinema: generique, resto: generique, ecole: generique, bureau: generique, commerce: generique, centre: generique };

export class Batiment {
  constructor(l) {
    const c = new Chantier(l); (l.id === 'lycee' ? lycee : l.id === 'victoire' ? placeVictoire : l.id === 'jaude' ? jaude : FABRIQUES[l.genre] || generique)(c);
    Object.assign(this, c); this.id = l.id; this.k = 0; this.cible = 0; this.etage = 0; this.groupe = new T.Group(); this.groupe.position.set(l.x, 0, l.z); this.groupe.rotation.y = c.ry;
    if (c.dehors) this.groupe.add(c.dehors);
    this.coques.forEach((g, i) => { g.userData.y = i * this.hEtage; g.position.y = g.userData.y; this.groupe.add(g); });
    if (this.toit) { this.toit.userData.y = this.toitY ?? (l.genre === 'maison' ? this.hEtage * 2 : 0); this.toit.position.y = this.toit.userData.y; this.groupe.add(this.toit); }
    this.etages.forEach((g, i) => { g.position.y = i * this.hEtage + 0.1; g.visible = false; this.groupe.add(g); });
    // volume invisible pour le clic
    const z = this.zone; this.clic = new T.Mesh(new T.BoxGeometry(z.w, z.h, z.d), new T.MeshBasicMaterial({ visible: false })); this.clic.position.y = z.h / 2; this.clic.userData.lieu = l.id; this.groupe.add(this.clic);
    this.interieur = this.etages.length > 0; this._adj = null;
  }
  monde(x, z) { const s = Math.sin(this.ry), c = Math.cos(this.ry); return [this.l.x + c * x + s * z, this.l.z - s * x + c * z]; }
  ouvrir(o, etage = this.etage) { this.cible = o ? 1 : 0; this.etage = Math.max(0, Math.min(this.etages.length - 1, etage)); }
  animer(dt) {
    if (!this.interieur) return;
    const v = this.k + (this.cible - this.k) * Math.min(1, dt * 5.5); this.k = Math.abs(this.cible - v) < 0.002 ? this.cible : v;
    const k = this.k, e = this.etage, multi = this.l.genre === 'maison';
    const lever = (g, a) => { g.visible = a < 0.985; const q = a * a; g.position.y = g.userData.y + q * 16; const s = 1 - q * 0.3; g.scale.set(s, s, s); };
    this.coques.forEach((g, i) => { g._a ??= 0; const c = multi && i < e ? 0 : this.cible; g._a += (c - g._a) * Math.min(1, dt * 5.5); if (Math.abs(g._a - c) < 0.003) g._a = c; lever(g, g._a); });
    if (this.toit) lever(this.toit, k);
    this.etages.forEach((g, i) => { g.visible = k > 0.03 && i === e; });
  }
  get hauteurEtage() { return this.etage * this.hEtage + 0.1; }
  // Chemin intérieur entre deux nœuds
  route(a, b) {
    if (!this._adj) { this._adj = {}; for (const [p, q] of this.liens) { (this._adj[p] ||= []).push(q); (this._adj[q] ||= []).push(p); } }
    if (a === b) return [a];
    const prec = { [a]: null }, f = [a]; while (f.length) { const n = f.shift(); if (n === b) break; for (const m of this._adj[n] || []) if (!(m in prec)) { prec[m] = n; f.push(m); } }
    if (!(b in prec)) return [a, b]; const r = []; for (let n = b; n !== null; n = prec[n]) r.unshift(n); return r;
  }
}
