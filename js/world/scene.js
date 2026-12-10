// Scène principale : rendu, ciel, lumière, météo et caméra (souris, trackpad, tactile).
import { T, Kit, MATIERES } from './kit.js';
import { construireVille, matieresVille, arbre } from './ville.js';
import { Transport } from './transport.js';
import { Batiment, cathedrale } from './batiments.js';
import { borne, mix } from '../util.js';

const C = (h) => new T.Color(h), V3 = T.Vector3;
export const LYON_X = 24000;
const doux = (a, b, x) => { const k = borne((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

export class Scene {
  constructor(toile) {
    this.toile = toile;
    const r = this.rendu = new T.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    this.qualite = 'auto'; this.ratio = Math.min(devicePixelRatio || 1, 2);
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(36, 1, 0.5, 17000);
    this.ciel(); this.lumieres(); this.pluie();
    this.batiments = new Map(); this.ray = new T.Raycaster(); this.surClic = () => {}; this.surDeplacement = () => {};
    this.cam = { c: new V3(0, 0, 0), az: 0.35, pol: 0.8, d: 3600 }; this.but = { c: new V3(0, 0, 0), az: 0.35, pol: 0.95, d: 2100 }; this.souplesse = 4; this.decal = [0, 0]; this.decalV = [0, 0];
    this.controles(); this.trajets = new T.Group(); this.scene.add(this.trajets);
    this.temps = 0;
    this.redimensionner(); addEventListener('resize', () => this.redimensionner());
  }
  ciel() {
    this.uc = { haut: { value: C('#6aaee6') }, horizon: { value: C('#e3f0fa') }, soleil: { value: new V3(0, 1, 0) }, lueur: { value: C('#ffe2b0') }, etoiles: { value: 0 } };
    const m = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false, uniforms: this.uc,
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 haut, horizon, lueur, soleil; uniform float etoiles;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.98,78.23,37.71)))*43758.54); }
        void main(){ vec3 n = normalize(d); float k = smoothstep(-.25,.62,n.y); vec3 c = mix(horizon, haut, k); float s = max(0., dot(n, normalize(soleil))); c += lueur * (pow(s, 8.)*.28 + pow(s, 220.)*.8);
        vec3 q = floor(n*190.); float e = step(.9965, h(q)) * smoothstep(.0,.3,n.y); c += etoiles * e * vec3(.8,.85,1.); gl_FragColor = vec4(c,1.); #include <colorspace_fragment> }`.replace('#include', '\n#include').replace('fragment> }', 'fragment>\n}')
    });
    this.dome = new T.Mesh(new T.SphereGeometry(15500, 32, 20), m); this.dome.renderOrder = -10; this.dome.frustumCulled = false; this.scene.add(this.dome);
    this.scene.fog = new T.Fog('#e3f0fa', 1500, 16000);
    const k = new Kit(); for (const [x, y, z, s] of [[-2600, 1500, -2600, 210], [-5200, 1750, -900, 280], [-4700, 1650, 2600, 240], [2600, 1600, -3600, 260], [3900, 1500, 1200, 230], [600, 1700, 4300, 250], [-7600, 2000, 900, 300]]) for (const [a, b, e, q] of [[0, 0, 0, 1], [1.1, -0.15, 0.2, 0.75], [-1.15, -0.1, -0.1, 0.8], [0.4, 0.4, -0.3, 0.7], [2, -0.3, 0, 0.5]]) k.boule(x + a * s, y + b * s, z + e * s, q * s, '#ffffff', 'mat', { sy: 0.55, seg: 14 });
    this.nuages = k.construire({ ombre: false, recoit: false }); this.nuages.children[0].material = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.92, emissive: C('#ffffff'), emissiveIntensity: 0.12 }); this.scene.add(this.nuages);
  }
  lumieres() {
    this.hemi = new T.HemisphereLight('#dcecff', '#b9ab90', 1.25); this.scene.add(this.hemi);
    this.soleil = new T.DirectionalLight('#fff1dc', 3); this.soleil.castShadow = true; const s = this.soleil.shadow; s.mapSize.set(2048, 2048); s.bias = -0.0004; s.normalBias = 0.35; s.radius = 3; this.scene.add(this.soleil, this.soleil.target);
    const g = new T.PMREMGenerator(this.rendu), e = new T.Scene(); e.add(new T.Mesh(new T.SphereGeometry(20, 16, 10), new T.MeshBasicMaterial({ color: '#cfe2f2', side: T.BackSide }))); const p = new T.Mesh(new T.BoxGeometry(14, 1, 14), new T.MeshBasicMaterial({ color: '#ffffff' })); p.position.y = 10; e.add(p); const b = new T.Mesh(new T.BoxGeometry(40, 1, 40), new T.MeshBasicMaterial({ color: '#8d8676' })); b.position.y = -8; e.add(b);
    this.scene.environment = g.fromScene(e, 0.03).texture; this.scene.environmentIntensity = 0.4; g.dispose();
    // une lampe d'intérieur suit le bâtiment ouvert, la nuit
    this.lampe = new T.PointLight('#ffe3bd', 0, 34, 1.4); this.scene.add(this.lampe);
  }
  pluie() {
    const n = 900, p = new Float32Array(n * 6); this.gouttes = []; for (let i = 0; i < n; i++) this.gouttes.push([(Math.random() - 0.5) * 90, Math.random() * 45, (Math.random() - 0.5) * 90, 26 + Math.random() * 12]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); this.eau = new T.LineSegments(g, new T.LineBasicMaterial({ color: '#b9cfe0', transparent: true, opacity: 0.5 })); this.eau.frustumCulled = false; this.eau.visible = false; this.scene.add(this.eau);
  }

  // ── Construction du monde ─────────────────────────────────────────────────
  charger(u, plan) {
    if (this.ville) { this.scene.remove(this.ville.groupe); this.ville.groupe.traverse((o) => o.geometry?.dispose?.()); }
    for (const b of this.batiments.values()) { this.scene.remove(b.groupe); b.groupe.traverse((o) => o.geometry?.dispose?.()); } this.batiments.clear();
    if (!this.reseauT2C) this.reseauT2C = new Transport(plan, this.scene);
    this.plan = plan; this.ville = construireVille(plan, u.lieux); this.scene.add(this.ville.groupe);
    for (const l of u.lieux) if (l.genre !== 'ailleurs') this.ajouterLieu(l);
    this.ouvert = null;
    const c = plan.places.cathedrale; if (this.cath) this.cath.visible = !!c; if (c) { if (!this.cath) this.scene.add(this.cath = cathedrale()); this.cath.position.set(c[0], 0, c[1]); this.cath.rotation.y = c[2] * Math.PI / 180; this.cath.scale.set(c[4] / 16, 1.55, c[3] / 27); }
    if (!this.lyon) { // quatre scènes de la vie lyonnaise, sans modéliser la ville
      const k = new Kit(); k.disque(0, -0.05, 0, 900, '#a9b68f', 'mat', { seg: 48 }); k.disque(0, 0, 0, 170, '#cfc9bc', 'mat', { seg: 48 }); k.plan(-70, 0.04, 0, 34, 700, '#86aebf', 'eau'); for (let i = 0; i < 46; i++) { const a = i * 2.39, q = 130 + (i * 37) % 60; if (Math.abs(Math.cos(a) * q + 70) > 24) arbre(k, Math.cos(a) * q, 0, Math.sin(a) * q, 1.6, i % 3 ? 0 : 2); }
      this.lyon = k.construire(); this.lyon.position.set(LYON_X, 0, 0); this.scene.add(this.lyon);
    }
    if (!this.repere) { const m = new T.MeshBasicMaterial({ color: '#ff7a45', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }); this.repere = new T.Mesh(new T.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), m); this.repere.visible = false; this.scene.add(this.repere); }
  }
  ajouterLieu(l) { const a = this.batiments.get(l.id); if (a) { this.scene.remove(a.groupe); a.groupe.traverse((o) => o.geometry?.dispose?.()); } const b = new Batiment(l); this.batiments.set(l.id, b); this.scene.add(b.groupe); return b; }
  ouvrirLieu(id, etage = 0) {
    for (const b of this.batiments.values()) if (b.id !== id && b.cible) b.ouvrir(false);
    const b = this.batiments.get(id); if (b?.interieur) b.ouvrir(true, etage); this.ouvert = b?.interieur ? id : null;
  }

  // ── Caméra ────────────────────────────────────────────────────────────────
  viser(x, y, z, { d, az, pol, vite } = {}) { this.but.c.set(x, y, z); if (d) this.but.d = d * this.facteur(); if (az !== undefined) this.but.az = this.tour(az); if (pol !== undefined) this.but.pol = pol; if (vite) { this.cam.c.copy(this.but.c); this.cam.d = this.but.d; this.cam.az = this.but.az; this.cam.pol = this.but.pol; } }
  tour(az) { const d = az - this.but.az; return this.but.az + Math.atan2(Math.sin(d), Math.cos(d)); }
  facteur() { const a = this.l / this.h; return a < 1 ? Math.pow(1 / a, 0.72) : 1; }
  vueGlobale(vite) { this.viser(0, 0, 80, { d: 1750, az: 0.5, pol: 0.98, vite }); }
  vueLieu(id, interieur) {
    const b = this.batiments.get(id); if (!b) return; const ry = b.ry;
    if (interieur && b.interieur) { const [x, z] = b.monde(0, 0); this.viser(x, b.hauteurEtage + 0.6, z, { d: b.vue.dist, az: ry + 0.45, pol: 0.62 }); }
    else { const r = b.repos, [x, z] = b.monde(r.x, r.z); this.viser(x, (b.relief ? b.dehors.position.y : 0) + 1.5, z, { d: b.ouvert ? b.repos.dist : r.dist, az: ry + 0.5, pol: 1.02 }); }
  }
  controles() {
    const el = this.toile, pts = new Map(); let depl = 0, mode = null, der = 0, t0 = 0; el.style.touchAction = 'none';
    const pan = (dx, dy) => { const k = this.but.d * 0.0012, s = Math.sin(this.but.az), c = Math.cos(this.but.az); this.but.c.x += (-dx * c - dy * s) * k; this.but.c.z += (dx * s - dy * c) * k; this.borner(); this.surDeplacement('pan'); };
    const tourner = (dx, dy) => { this.but.az -= dx * 0.0055; this.but.pol = borne(this.but.pol - dy * 0.0045, 0.16, 1.42); this.surDeplacement('tour'); };
    el.addEventListener('pointerdown', (e) => { try { el.setPointerCapture(e.pointerId); } catch { /* pointeur synthétique */ } pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { depl = 0; t0 = performance.now(); mode = e.button === 2 || e.button === 1 || e.shiftKey ? 'pan' : 'tour'; } else { mode = 'deux'; depl = 99; } der = 0; });
    el.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1];
      if (pts.size === 2) { const [a, b] = [...pts.values()]; const d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); p[0] = e.clientX; p[1] = e.clientY; const d1 = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0 && d1) this.zoomer(d0 / d1); pan(dx / 2, dy / 2); return; }
      p[0] = e.clientX; p[1] = e.clientY; depl += Math.abs(dx) + Math.abs(dy); if (depl < 5) return; mode === 'pan' ? pan(dx, dy) : tourner(dx, dy);
    });
    const fin = (e) => { const p = pts.get(e.pointerId); pts.delete(e.pointerId); if (p && pts.size === 0 && depl < 7 && performance.now() - t0 < 600 && e.type === 'pointerup') this.cliquer(e.clientX, e.clientY); };
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin); el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { e.preventDefault(); if (e.ctrlKey || Math.abs(e.deltaY) > Math.abs(e.deltaX) * 0.6) this.zoomer(Math.exp(borne(e.deltaY, -90, 90) * (e.ctrlKey ? 0.011 : 0.0022))); else tourner(-e.deltaX * 0.5, 0); }, { passive: false });
    for (const g of ['gesturestart', 'gesturechange']) el.addEventListener(g, (e) => e.preventDefault());
    el.tabIndex = 0; el.addEventListener('keydown', (e) => { const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (k) { e.shiftKey ? tourner(...k) : pan(...k); e.preventDefault(); } if (e.key === '+' || e.key === '=') this.zoomer(0.85); if (e.key === '-') this.zoomer(1.18); });
  }
  zoomer(k) { this.but.d = borne(this.but.d * k, 5, 5200); this.surDeplacement('zoom'); }
  borner() { const c = this.but.c; if (c.x < 12000 && c.x > -6000) { c.x = borne(c.x, -3600, 3600); c.z = borne(c.z, -3400, 3400); } }
  cliquer(x, y) {
    const r = this.toile.getBoundingClientRect(), p = new T.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); this.ray.setFromCamera(p, this.camera);
    if (this.choixPoint) { const t = -this.ray.ray.origin.y / this.ray.ray.direction.y, q = this.ray.ray.origin.clone().addScaledVector(this.ray.ray.direction, t); const f = this.choixPoint; this.choixPoint = null; return f(t > 0 ? [q.x, q.z] : null); }
    const a = this.ray.intersectObjects((this.cliquables || []).filter((o) => o.parent?.visible), false)[0]; if (a) return this.surClic({ perso: a.object.userData.perso });
    const h = this.ray.intersectObjects([...this.batiments.values()].map((b) => b.clic), false).filter((q) => q.object.userData.lieu !== this.ouvert)[0]; if (h) return this.surClic({ lieu: h.object.userData.lieu });
    this.surClic({});
  }
  projeter(x, y, z, o = {}) { const v = (this._v ||= new V3()).set(x, y, z).project(this.camera); o.x = (v.x + 1) / 2 * this.l; o.y = (1 - v.y) / 2 * this.h; o.z = v.z; return o; }
  redimensionner() { const r = this.toile.parentElement.getBoundingClientRect(); this.l = Math.max(1, r.width); this.h = Math.max(1, r.height); this.rendu.setPixelRatio(this.ratio); this.rendu.setSize(this.l, this.h, false); this.camera.aspect = this.l / this.h; this.camera.updateProjectionMatrix(); }

  // Rubans de trajet posés au sol
  tracer(listes) {
    for (const o of [...this.trajets.children]) { o.geometry.dispose(); o.material.dispose(); this.trajets.remove(o); }
    for (const { pts, c, l = 0.7, o = 0.9, y = 0.34 } of listes) {
      if (pts.length < 2) continue; const p = [], ix = [];
      pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, h = y; p.push(q[0] - dz / L * l / 2, h, q[1] + dx / L * l / 2, q[0] + dz / L * l / 2, h, q[1] - dx / L * l / 2); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false, toneMapped: false })); m.renderOrder = 3; this.trajets.add(m);
    }
  }

  // ── Image ─────────────────────────────────────────────────────────────────
  image(dt, { h, lever, meteo, jour = 0, rythme = 1, suivi = null }) {
    this.temps += dt * rythme; const c = this.cam, b = this.but;
    if (suivi) b.c.set(suivi.x, suivi.y, suivi.z);
    const k = 1 - Math.exp(-dt * (suivi ? 5 : this.souplesse)); c.c.lerp(b.c, k); c.d += (b.d - c.d) * k; c.az += (b.az - c.az) * (1 - Math.exp(-dt * 7)); c.pol += (b.pol - c.pol) * (1 - Math.exp(-dt * 7));
    const s = Math.sin(c.pol), cam = this.camera; cam.position.set(c.c.x + Math.sin(c.az) * s * c.d, Math.max(c.c.y + 0.4, c.c.y + Math.cos(c.pol) * c.d), c.c.z + Math.cos(c.az) * s * c.d); cam.lookAt(c.c.x, c.c.y, c.c.z);
    if (cam.position.y < 1.2) cam.position.y = 1.2;
    cam.near = borne(c.d * 0.03, 0.3, 70); for (const i of [0, 1]) this.decalV[i] += (this.decal[i] - this.decalV[i]) * Math.min(1, dt * 5);
    cam.setViewOffset(this.l, this.h, this.decalV[0], this.decalV[1], this.l, this.h); this.dome.position.copy(cam.position);

    // Soleil, ciel, ambiance
    const [L, S] = lever, q = (h - L) / (S - L), el = q > 0 && q < 1 ? Math.sin(q * Math.PI) : -Math.min(0.5, (q <= 0 ? L - h : h - S) * 0.12), j = doux(-0.1, 0.2, el), or = doux(-0.12, 0.06, el) * (1 - doux(0.18, 0.6, el)), gris = meteo.type === 'pluie' ? 1 : meteo.type === 'nuages' ? 0.4 : 0, tombe = meteo.pluie && h >= meteo.pluie[0] && h < meteo.pluie[1];
    this.gr = (this.gr ?? gris) + ((tombe ? 1 : gris * 0.6) - (this.gr ?? gris)) * Math.min(1, dt * 0.8); const g = this.gr;
    const haut = C('#0c1430').lerp(C('#5c9fdc'), j).lerp(C('#7486bd'), or * 0.75).lerp(C(j > 0.5 ? '#9fb0bf' : '#1b2333'), g * 0.75), hor = C('#27335a').lerp(C('#dcebf7'), j).lerp(C('#ffc793'), or * 0.85).lerp(C(j > 0.5 ? '#ccd5dc' : '#30394a'), g * 0.75);
    this.uc.haut.value.copy(haut); this.uc.horizon.value.copy(hor); this.uc.etoiles.value = (1 - j) * (1 - g) * 0.9; this.scene.fog.color.copy(hor); this.scene.fog.near = mix(1400, 300, g * 0.8) + c.d * 0.6; this.scene.fog.far = mix(19000, 8000, g);
    const a = borne(q, 0, 1) * Math.PI, nuit = el < -0.02, dir = nuit ? new V3(-0.45, 0.8, 0.5) : new V3(Math.cos(a), Math.max(0.16, Math.sin(a) * 0.95), 0.62); dir.normalize(); this.uc.soleil.value.copy(nuit ? new V3(0, -1, 0) : dir); this.uc.lueur.value.set(or > 0.3 ? '#ffb066' : '#fff0cf').multiplyScalar((1 - g * 0.8) * j);
    this.soleil.color.set('#fff2df').lerp(C('#ff9d55'), or * 0.75).lerp(C('#8ea6e6'), nuit ? 1 : 0); this.soleil.intensity = nuit ? 0.75 : mix(0.4, 3.1, j) * (1 - g * 0.62);
    this.hemi.color.set('#5f74b8').lerp(C('#dbeaff'), j).lerp(C('#ffd9b8'), or * 0.35); this.hemi.groundColor.set('#3a3a52').lerp(C('#bfae90'), j); this.hemi.intensity = mix(0.95, 1.35, j) + g * 0.25 * j; this.scene.environmentIntensity = mix(0.14, 0.42, j);
    const soir = 1 - doux(-0.02, 0.26, el - g * 0.16); this.soir = soir; MATIERES.vitre.emissiveIntensity = soir * (h > 23.2 || h < 5.6 ? 0.25 : 1.15); MATIERES.lampe.emissiveIntensity = soir * 2.4; this.ville.matRoute.emissiveIntensity = soir * 0.2; matieresVille().matMur.emissiveIntensity = soir * (h > 23.2 || h < 5.6 ? 0.3 : 1.05);
    const t = borne(c.d * 0.75, 16, 1500), sc = this.soleil.shadow.camera, px = t * 2 / 2048; if (Math.abs((this._t || 0) - t) > this._t * 0.08 || !this._t) { this._t = t; sc.left = sc.bottom = -t; sc.right = sc.top = t; sc.near = 20; sc.far = 5200; sc.updateProjectionMatrix(); this.soleil.shadow.normalBias = 0.02 + t * 0.0022; this.soleil.shadow.bias = -0.0002 - t * 4e-7; }
    this.soleil.target.position.set(Math.round(c.c.x / px / 8) * px * 8, 0, Math.round(c.c.z / px / 8) * px * 8); this.soleil.position.copy(this.soleil.target.position).addScaledVector(dir, 2400);
    const o = this.batiments.get(this.ouvert); if (o && o.k > 0.3) { this.lampe.position.set(o.l.x, o.hauteurEtage + 6.5, o.l.z); this.lampe.intensity = soir * 62 * o.k; } else this.lampe.intensity = 0;
    // Pluie
    this.eau.visible = !!tombe && c.d < 190; if (this.eau.visible) { const P = this.eau.geometry.attributes.position, f = borne(c.d / 40, 0.5, 2.4); this.gouttes.forEach((w, i) => { w[1] -= w[3] * dt; if (w[1] < 0) w[1] += 45; const x = c.c.x + w[0] * f, y = w[1] * f, z = c.c.z + w[2] * f; P.setXYZ(i * 2, x, y, z); P.setXYZ(i * 2 + 1, x + 0.05, y + 0.75 * f, z); }); P.needsUpdate = true; }
    this.nuages.position.x = Math.sin(this.temps * 0.008) * 400; this.nuages.children[0].material.opacity = mix(0.4, 0.9, j);
    for (const x of this.batiments.values()) x.animer(dt);
    this.reseauT2C.image(dt * rythme, c.d, h, jour);
    this.rendu.render(this.scene, cam);
  }
}
export { T };
