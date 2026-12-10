// Réseau T2C en 3D : lignes colorées, arrêts, tram, bus à haut niveau de service, bus et voitures.
import { T, Kit, MATIERES } from './kit.js';
import { borne, mix, Hasard } from '../util.js';

const module_ = (f) => { const k = new Kit(); f(k); const g = k.construire(); return g.children.map((m) => ({ g: m.geometry, m: m.material, n: m.name })); };
// Un véhicule = plusieurs caisses qui suivent la courbe de la ligne
const CAISSES = {
  tram: { n: 4, pas: 8.1, f: (k, c) => { k.douce(0, 0.32, 0, 2.2, 2.75, 7.6, c, 0.4, 'lisse'); k.boite(0, 1.35, 0, 2.26, 1.15, 6.5, '#2d3a46', 'vitre'); k.boite(0, 0.32, 0, 2.23, 0.4, 7.2, '#f1efea'); k.boite(0, 0.55, 4.0, 1.9, 2.3, 0.6, '#3a3d44'); k.boite(0, 3.05, 0, 1.3, 0.22, 3.6, '#e7e5e0'); for (const z of [-2, 2]) k.boite(0, 0.6, z, 2.29, 2.05, 1.2, '#24303a', 'vitreOff'); } },
  bhns: { n: 2, pas: 9.2, f: (k, c) => { k.douce(0, 0.38, 0, 2.5, 2.7, 8.7, c, 0.4, 'lisse'); k.boite(0, 1.3, 0, 2.56, 1.25, 7.8, '#26323d', 'vitre'); k.boite(0, 0.4, 4.6, 2.1, 2.3, 0.6, '#3a3d44'); k.boite(0, 3.06, 0, 2, 0.28, 5, '#eceae5'); for (const x of [-1.15, 1.15]) for (const z of [-2.6, 2.6]) k.cyl(x - 0.14, 0.48, z, 0.48, 0.28, '#1d1f23', 'mat', { rz: -Math.PI / 2 }); } },
  bus: { n: 1, pas: 12, f: (k, c) => { k.douce(0, 0.38, 0, 2.5, 2.6, 11.8, '#f2f1ed', 0.35, 'lisse'); k.boite(0, 0.42, 0, 2.54, 0.62, 11.2, c); k.boite(0, 1.3, 0, 2.56, 1.15, 10.8, '#26323d', 'vitre'); k.boite(0, 2.6, 5.86, 1.7, 0.3, 0.06, '#ffc861', 'lueur'); for (const x of [-1.15, 1.15]) for (const z of [-3.6, 3.4]) k.cyl(x - 0.14, 0.48, z, 0.48, 0.28, '#1d1f23', 'mat', { rz: -Math.PI / 2 }); } }
};

export class Transport {
  constructor(plan, scene) {
    this.plan = plan; this.g = new T.Group(); scene.add(this.g); this.t = 0; this.fortes = new T.Group(); this.autres = new T.Group(); this.g.add(this.fortes, this.autres); this.mode = 'auto'; this.flotte = [];
    plan.lignes.forEach((l, i) => {
      const m = this.ruban(l.pts, l.type === 'bus' ? 5 : 8, l.type === 'bus' ? 1.1 : 1.5, l.c, 0.9); (l.type === 'bus' ? this.autres : this.fortes).add(m);
      const n = Math.max(1, Math.round(l.T / (60 / Math.max(0.5, Math.max(...l.f[0]))))); for (let k = 0; k < n * 2; k++) this.flotte.push({ l, k, n: n * 2, s: (k + (k % 2) * 0.5) / (n * 2) * l.L, sens: k % 2 ? -1 : 1, pause: 0 }); // autant de véhicules qu'en heure de pointe
    });
    this.lots = {}; for (const type of ['tram', 'bhns', 'bus']) for (const c of [...new Set(plan.lignes.filter((l) => l.type === type).map((l) => l.c))]) {
      const v = this.flotte.filter((x) => x.l.type === type && x.l.c === c), D = CAISSES[type], im = module_((k) => D.f(k, c)).map(({ g, m, n }) => { const i = new T.InstancedMesh(g, m, v.length * D.n); i.castShadow = n === 'lisse'; i.frustumCulled = false; this.g.add(i); return i; }); this.lots[type + c] = { v, D, im };
    }
    this.arrets();
    this.circulation();
    this.special = new T.Group(); this.g.add(this.special); this.speciaux = {}; this.special.visible = false;
  }
  ruban(pts, l, y, c, o) {
    const p = [], ix = []; pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; p.push(q[0] - dz / L * l / 2, y, q[1] + dx / L * l / 2, q[0] + dz / L * l / 2, y, q[1] - dx / L * l / 2); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false, toneMapped: false })); m.renderOrder = 2; m.userData.o = o; return m;
  }
  arrets() {
    const P = this.plan, abri = module_((k) => { k.boite(0, 0, 0, 3.6, 0.18, 1.5, '#cfcac0'); k.boite(0, 0.18, -0.6, 3.2, 2.2, 0.06, '#bcd3dd', 'verre'); k.boite(0, 2.4, -0.1, 3.6, 0.12, 1.5, '#3a3d44'); for (const x of [-1.6, 1.6]) k.boite(x, 0.18, -0.6, 0.08, 2.25, 0.08, '#3a3d44'); k.boite(0, 0.5, -0.4, 1.8, 0.07, 0.4, '#b98a5a'); }), poteau = module_((k) => { k.cyl(0, 0, 0, 0.05, 2.6, '#59616a', 'mat', { seg: 6 }); k.boite(0, 2.1, 0, 0.5, 0.5, 0.06, '#f2f1ed'); k.boite(0, 2.45, 0.01, 0.5, 0.16, 0.06, '#e2572b'); });
    const A = [], B = []; P.lignes.forEach((l) => l.arrets.forEach((a) => { const q = P.sur(l, a.s), dx = Math.cos(q[2]), dz = -Math.sin(q[2]); for (const s of [1, -1]) (l.type === 'bus' ? B : A).push([a.x + dx * 4.6 * s, a.z + dz * 4.6 * s, q[2] + (s > 0 ? -Math.PI / 2 : Math.PI / 2)]); }));
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), u = new T.Vector3(1, 1, 1); for (const [l, mod] of [[A, abri], [B, poteau]]) for (const { g, m: mat, n } of mod) { const im = new T.InstancedMesh(g, mat, l.length); l.forEach(([x, z, r], i) => { m.compose(v.set(x, 0.1, z), q.setFromEuler(e.set(0, r, 0)), u); im.setMatrixAt(i, m); }); im.castShadow = n === 'mat'; im.frustumCulled = false; this.g.add(im); }
  }
  circulation() {
    const R = this.plan.rues.filter((r) => r.c <= 2 && !(r.f & 5) && r.p.length > 1), bout = new Map(), k = (p) => Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2); for (const r of R) { for (const [p, s] of [[r.p[0], 1], [r.p.at(-1), -1]]) { const c = k(p); if (!bout.has(c)) bout.set(c, []); bout.get(c).push([r, s]); } let L = 0; r.cum = [0]; for (let i = 1; i < r.p.length; i++) r.cum.push(L += Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1])); r.L = L; }
    this.bouts = bout; this.cle = k; this.rg = new Hasard(99); this.autos = []; if (!R.length) return; const n = 130; for (let i = 0; i < n; i++) { const r = this.rg.choix(R); this.autos.push({ r, s: this.rg.suivant() * r.L, sens: this.rg.chance(0.5) ? 1 : -1, v: this.rg.entre(8, 13) }); }
    const mod = module_((q) => { q.douce(0, 0.32, 0, 1.8, 0.66, 4.1, '#ffffff', 0.3, 'mat'); q.douce(0, 0.86, -0.2, 1.6, 0.6, 2.2, '#2a3641', 0.25, 'lisse'); for (const x of [-0.82, 0.82]) for (const z of [-1.28, 1.28]) q.cyl(x - 0.11, 0.33, z, 0.33, 0.22, '#1d1f23', 'lisse', { rz: -Math.PI / 2, seg: 10 }); for (const x of [-0.62, 0.62]) q.boite(x, 0.6, 2.04, 0.36, 0.15, 0.06, '#fff6df', 'lampe'); });
    this.autoIM = mod.map(({ g, m, n: nom }) => { const im = new T.InstancedMesh(g, m, n); im.frustumCulled = false; im.castShadow = nom === 'mat'; if (nom === 'mat') for (let i = 0; i < n; i++) im.setColorAt(i, new T.Color(this.rg.choix(['#e9ecef', '#2f5d8c', '#8d2f2f', '#3c3f45', '#c9a44a', '#6c8f7a', '#c7ccd1', '#1f2329', '#ffffff']))); this.g.add(im); return im; });
  }
  // Place les caisses d'un véhicule le long d'une ligne
  caisses(l, s, sens, D, dec, f) { for (let i = 0; i < D.n; i++) { const a = borne(s - sens * i * D.pas, 0, l.L), b = borne(a - sens * D.pas * 0.5, 0, l.L), c = borne(a + sens * D.pas * 0.5, 0, l.L), p = this.plan.sur(l, b), q = this.plan.sur(l, c), r = Math.atan2(q[0] - p[0], q[1] - p[1]); f(i, (p[0] + q[0]) / 2 - Math.cos(r) * dec, (p[1] + q[1]) / 2 + Math.sin(r) * dec, r); } }
  // Part de la flotte en service à cette heure (jour : 0 semaine, 1 samedi, 2 dimanche)
  service(l, h, jour) { const f = l.f[jour]; return Math.max(f[Math.floor(h) % 24], f[Math.floor(h + 0.5) % 24] * 0.5) / Math.max(0.5, Math.max(...l.f[0])); }
  image(dt, d, h = 12, jour = 0) {
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), u = new T.Vector3(1, 1, 1);
    for (const x of this.flotte) { if (x.pause > 0) { x.pause -= dt; continue; } const s0 = x.s; x.s += x.sens * dt * (x.l.type === 'tram' ? 13 : 11); for (const a of x.l.arrets) if ((s0 - a.s) * (x.s - a.s) < 0) { x.pause = 3.2; break; } if (x.s > x.l.L) { x.s = x.l.L; x.sens = -1; x.pause = 5; } if (x.s < 0) { x.s = 0; x.sens = 1; x.pause = 5; } }
    if (d < 2600) for (const k in this.lots) { const { v: V, D, im } = this.lots[k]; V.forEach((x, j) => { const on = x.k < Math.round(x.n * this.service(x.l, h, jour)); u.setScalar(on ? 1 : 0.0001); this.caisses(x.l, x.s, x.sens, D, x.l.type === 'bus' ? 2 : 1.7, (i, X, Z, r) => { m.compose(v.set(X, 0.14, Z), q.setFromEuler(e.set(0, r, 0)), u); for (const o of im) o.setMatrixAt(j * D.n + i, m); }); }); u.setScalar(1); for (const o of im) { o.instanceMatrix.needsUpdate = true; o.visible = true; } } else for (const k in this.lots) for (const o of this.lots[k].im) o.visible = false;
    if (this.autoIM) { const vis = d < 1500; for (const o of this.autoIM) o.visible = vis; this.autos.forEach((a, i) => { a.s += a.sens * a.v * dt; if (a.s > a.r.L || a.s < 0) { const fin = a.s > 0 ? a.r.p.at(-1) : a.r.p[0], ch = (this.bouts.get(this.cle(fin)) || []).filter(([r]) => r !== a.r), n = ch.length ? this.rg.choix(ch) : [a.r, -a.sens]; a.r = n[0]; a.sens = n[1]; a.s = a.sens > 0 ? 0 : a.r.L; } if (!vis) return; let j = 1; while (j < a.r.cum.length - 1 && a.r.cum[j] < a.s) j++; const A = a.r.p[j - 1], B = a.r.p[j], k = (a.s - a.r.cum[j - 1]) / ((a.r.cum[j] - a.r.cum[j - 1]) || 1), r = Math.atan2((B[0] - A[0]) * a.sens, (B[1] - A[1]) * a.sens), L = a.r.l || 7, dec = Math.min(2.3, L * 0.24); m.compose(v.set(mix(A[0], B[0], k) - Math.cos(r) * dec, 0.14, mix(A[1], B[1], k) + Math.sin(r) * dec), q.setFromEuler(e.set(0, r, 0)), u); for (const o of this.autoIM) o.setMatrixAt(i, m); }); if (vis) for (const o of this.autoIM) o.instanceMatrix.needsUpdate = true; }
    const of = this.mode === 'toutes' ? 1 : this.mode === 'aucune' ? 0 : this.mode === 'fortes' ? 1 : borne((d - 420) / 500, 0, 1), oa = this.mode === 'toutes' ? 1 : 0; this.fortes.visible = of > 0.02; this.autres.visible = oa > 0; for (const o of this.fortes.children) o.material.opacity = of * 0.88; for (const o of this.autres.children) o.material.opacity = 0.8;
  }
  // Le véhicule que Victor est en train de prendre
  montrer(l, s, sens, echelle) {
    this.special.visible = !!l; if (!l) return; const D = CAISSES[l.type], cle = l.type + l.c; let g = this.speciaux[cle]; if (!g) { g = this.speciaux[cle] = []; for (let i = 0; i < D.n; i++) { const k = new Kit(); D.f(k, l.c); const o = k.construire(); this.special.add(o); g.push(o); } }
    for (const k in this.speciaux) for (const o of this.speciaux[k]) o.visible = k === cle; const D2 = { ...D, pas: D.pas * echelle }; this.caisses(l, s, sens, D2, 1.7, (i, x, z, r) => { g[i].position.set(x, 0.16, z); g[i].rotation.y = r; g[i].scale.setScalar(echelle); });
  }
}
