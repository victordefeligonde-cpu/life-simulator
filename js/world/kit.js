// Petit atelier de modélisation : assemble des formes simples en un seul maillage
// par matière, avec la couleur stockée dans les sommets (très peu d'appels de dessin).
import * as T from '../../vendor/three.module.min.js';

const std = (o) => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, ...o });
export const MATIERES = {
  mat: std({}),
  lisse: std({ roughness: 0.32, metalness: 0.08 }),
  metal: std({ roughness: 0.38, metalness: 0.65 }),
  verre: std({ roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false }),
  eau: std({ roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.9 }),
  vitre: std({ roughness: 0.18, metalness: 0.25, emissive: new T.Color('#ffc878'), emissiveIntensity: 0 }),
  vitreOff: std({ roughness: 0.18, metalness: 0.25 }),
  lueur: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  lampe: std({ roughness: 0.5, emissive: new T.Color('#ffd9a0'), emissiveIntensity: 0 })
};
for (const k of ['mat', 'lisse', 'metal']) MATIERES[k].side = T.FrontSide;

const cache = {};
const base = (cle, f) => (cache[cle] ||= (() => { let g = f(); if (g.index) g = g.toNonIndexed(); return g; })());
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _n = new T.Matrix3(), _v = new T.Vector3(), _c = new T.Color();

// Boîte aux arêtes adoucies : 1 x 1 x 1 avec un chanfrein exprimé en taille réelle
function boiteDouce(w, h, d, r) {
  const s = new T.Shape(), a = w / 2 - r, b = d / 2 - r;
  s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  const ch = Math.min(r * 0.6, h * 0.24), g = new T.ExtrudeGeometry(s, { depth: h - ch * 2, bevelEnabled: true, bevelThickness: ch, bevelSize: ch, bevelOffset: -ch, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(-Math.PI / 2); g.translate(0, ch, 0);
  return g;
}

export class Kit {
  constructor() { this.lots = {}; this.repere = new T.Matrix4(); this.pile = []; }
  entrer(x = 0, y = 0, z = 0, ry = 0) { this.pile.push(this.repere.clone()); this.repere.multiply(_m.makeRotationY(ry).setPosition(x, y, z)); return this; }
  sortir() { this.repere = this.pile.pop(); return this; }
  ajouter(g, x, y, z, couleur, mat = 'mat', o = {}) {
    const l = (this.lots[mat] ||= { p: [], n: [], c: [] });
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ');
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)).premultiply(this.repere);
    _n.getNormalMatrix(_m); _c.set(couleur);
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(_m); l.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); l.n.push(_v.x, _v.y, _v.z);
      l.c.push(_c.r, _c.g, _c.b);
    }
    return this;
  }
  // y désigne toujours le bas de la forme
  boite(x, y, z, w, h, d, c, mat, o) { return this.ajouter(base('b', () => new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)), x, y, z, c, mat, { ...o, sx: w, sy: h, sz: d }); }
  douce(x, y, z, w, h, d, c, r = 0.06, mat, o) { const rr = Math.min(r, w / 2.05, d / 2.05); return this.ajouter(base(['d', w, h, d, rr].map((v) => +v === v ? v.toFixed(3) : v).join(), () => boiteDouce(w, h, d, rr)), x, y, z, c, mat, o); }
  cyl(x, y, z, r, h, c, mat, o = {}) { const n = o.seg || 14, r2 = o.r2 ?? r; return this.ajouter(base(`c${n}/${(r2 / r).toFixed(3)}`, () => new T.CylinderGeometry(r2 / r, 1, 1, n).translate(0, 0.5, 0)), x, y, z, c, mat, { ...o, sx: r, sy: h, sz: r }); }
  boule(x, y, z, r, c, mat, o = {}) { return this.ajouter(base('s' + (o.seg || 12), () => new T.SphereGeometry(1, o.seg || 12, Math.round((o.seg || 12) * 0.7))), x, y, z, c, mat, { ...o, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) }); }
  caillou(x, y, z, r, c, mat, o = {}) { return this.ajouter(base('i' + (o.det || 1), () => new T.IcosahedronGeometry(1, o.det || 1)), x, y, z, c, mat, { ...o, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) }); }
  capsule(x, y, z, r, h, c, mat, o = {}) { return this.ajouter(base('k' + (h / r).toFixed(2), () => new T.CapsuleGeometry(1, h / r, 5, 12)), x, y, z, c, mat, { ...o, sx: r * (o.sx || 1), sy: r, sz: r * (o.sz || 1) }); }
  tore(x, y, z, r, t, c, mat, o = {}) { return this.ajouter(base('t' + (t / r).toFixed(2), () => new T.TorusGeometry(1, t / r, 8, 24)), x, y, z, c, mat, { ...o, sx: r, sy: r, sz: r }); }
  // toit à deux pans : faîtage le long de x
  toit2(x, y, z, w, h, d, c, mat, o) {
    const g = base('toit2', () => { const g = new T.BufferGeometry(), a = 0.5; const f = [[-a, 0, a], [a, 0, a], [a, 1, 0], [-a, 0, a], [a, 1, 0], [-a, 1, 0], [a, 0, -a], [-a, 0, -a], [-a, 1, 0], [a, 0, -a], [-a, 1, 0], [a, 1, 0], [a, 0, a], [a, 0, -a], [a, 1, 0], [-a, 0, -a], [-a, 0, a], [-a, 1, 0], [-a, 0, -a], [a, 0, -a], [a, 0, a], [-a, 0, -a], [a, 0, a], [-a, 0, a]]; g.setAttribute('position', new T.Float32BufferAttribute(f.flat(), 3)); g.computeVertexNormals(); return g; });
    return this.ajouter(g, x, y, z, c, mat, { ...o, sx: w, sy: h, sz: d });
  }
  // toit à quatre pans
  toit4(x, y, z, w, h, d, c, mat, o) {
    const k = Math.max(0.02, 0.5 - Math.min(w, d) / w / 2);
    const g = base('toit4' + k.toFixed(2), () => { const a = 0.5, A = [-a, 0, a], B = [a, 0, a], C = [a, 0, -a], D = [-a, 0, -a], E = [-k, 1, 0], F = [k, 1, 0]; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([A, B, F, A, F, E, C, D, E, C, E, F, B, C, F, D, A, E, D, C, B, D, B, A].flat(), 3)); g.computeVertexNormals(); return g; });
    return this.ajouter(g, x, y, z, c, mat, { ...o, sx: w, sy: h, sz: d });
  }
  plan(x, y, z, w, d, c, mat, o) { return this.ajouter(base('p', () => new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), x, y, z, c, mat, { ...o, sx: w, sz: d }); }
  disque(x, y, z, r, c, mat, o) { return this.ajouter(base('q' + (o?.seg || 24), () => new T.CircleGeometry(1, o?.seg || 24).rotateX(-Math.PI / 2)), x, y, z, c, mat, { ...o, sx: r, sz: r }); }
  // panneau vertical : fenêtre, porte, enseigne (regarde vers ry)
  panneau(x, y, z, w, h, c, mat, ry = 0) { return this.ajouter(base('v', () => new T.PlaneGeometry(1, 1)), x, y + h / 2, z, c, mat, { ry, sx: w, sy: h }); }
  bande(a, b, l, y, c, mat) {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    return this.plan((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, l, L, c, mat, { ry: Math.atan2(dx, dz) });
  }
  construire({ ombre = true, recoit = true } = {}) {
    const g = new T.Group();
    for (const [mat, l] of Object.entries(this.lots)) {
      const b = new T.BufferGeometry();
      b.setAttribute('position', new T.Float32BufferAttribute(l.p, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(l.n, 3)); b.setAttribute('color', new T.Float32BufferAttribute(l.c, 3));
      const m = new T.Mesh(b, MATIERES[mat]); m.name = mat;
      m.castShadow = ombre && !['verre', 'lueur', 'eau', 'vitre', 'vitreOff'].includes(mat); m.receiveShadow = recoit && mat !== 'lueur';
      g.add(m);
    }
    this.lots = {};
    return g;
  }
}
export { T };
