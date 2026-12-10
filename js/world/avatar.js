// Personnage 3D articulé, entièrement procédural et personnalisable.
import { T, Kit } from './kit.js';

const L = { hanche: 0.84, cuisse: 0.4, tibia: 0.4, torse: 0.5, bras: 0.27, avant: 0.25, tete: 0.185 };
const os = (k) => { const g = k.construire({ recoit: false }); return g; };
const fonce = (c, k) => '#' + new T.Color(c).multiplyScalar(k).getHexString();

export const COIFFURES = { court: 'Court', meche: 'Mèche', ras: 'Ras', boucle: 'Bouclé', carre: 'Carré', long: 'Long', queue: 'Queue de cheval', chauve: 'Sans cheveux' };
export const HAUTS = { tshirt: 'T-shirt', sweat: 'Sweat', chemise: 'Chemise', veste: 'Veste' };
export const BAS = { jean: 'Jean', jogging: 'Jogging', short: 'Short', jupe: 'Jupe' };

export class Avatar {
  constructor(ap, tenue = 'ville') {
    this.racine = new T.Group(); this.corps = new T.Group(); this.racine.add(this.corps);
    this.b = {}; this.p = {}; this.cible = null; this.phase = Math.random() * 6; this.vetir(ap, tenue);
  }
  vetir(ap, tenue) {
    this.ap = ap; this.tenue = tenue;
    this.corps.traverse((o) => { if (o.isMesh && !o.userData.partage) o.geometry.dispose(); });
    this.corps.clear();
    const sport = tenue === 'sport', nuit = tenue === 'nuit', P = ap.peau, r = ap.carrure || 1;
    const haut = sport ? 'tshirt' : nuit ? 'tshirt' : ap.haut, bas = sport ? 'short' : nuit ? 'jogging' : ap.bas;
    const cH = sport ? ap.sport : nuit ? '#8fa3b8' : ap.couleurHaut, cB = sport ? '#23262d' : nuit ? '#6d7f93' : ap.couleurBas, cP = nuit ? P : ap.chaussures;
    const manches = haut !== 'tshirt', k = (f) => { const q = new Kit(); f(q); return os(q); };
    const B = this.b = {};
    const grp = (parent, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    B.bassin = grp(this.corps, 0, L.hanche, 0);
    B.bassin.add(k((q) => { q.capsule(0, 0.02, 0, 0.125 * r, 0.1, cB, 'mat', { rz: Math.PI / 2, sz: 0.86 }); if (bas === 'jupe') q.cyl(0, -0.3, 0, 0.24 * r, 0.34, cB, 'mat', { r2: 0.14 * r }); }));
    B.torse = grp(B.bassin, 0, 0.06, 0);
    B.torse.add(k((q) => {
      q.capsule(0, 0.24, 0, 0.152 * r, 0.2, cH, 'mat', { sx: 1.16, sz: 0.8 });
      if (haut === 'sweat') { q.tore(0, 0.47, -0.03, 0.095, 0.042, fonce(cH, 0.9), 'mat', { rx: Math.PI / 2 - 0.35 }); q.douce(0, 0.07, 0.112, 0.19 * r, 0.11, 0.03, fonce(cH, 0.92), 0.014); }
      if (haut === 'chemise') { q.boite(0, 0.06, 0.119, 0.014, 0.36, 0.008, fonce(cH, 0.75)); q.tore(0, 0.465, 0, 0.074, 0.022, fonce(cH, 1.08), 'mat', { rx: Math.PI / 2 }); }
      if (haut === 'veste') { q.boite(0, 0.02, 0.116, 0.07, 0.4, 0.014, '#f2f0ea'); q.boite(0.05, 0.02, 0.121, 0.02, 0.42, 0.012, fonce(cH, 0.75)); q.boite(-0.05, 0.02, 0.121, 0.02, 0.42, 0.012, fonce(cH, 0.75)); }
      if (sport) q.boite(0, 0.3, 0.117, 0.2, 0.018, 0.008, '#ffffff');
      q.cyl(0, 0.43, 0, 0.058, 0.1, P);
    }));
    B.tete = grp(B.torse, 0, 0.52, 0);
    B.tete.add(k((q) => {
      const t = L.tete, y = t * 0.94, C = ap.cheveux;
      q.boule(0, y, 0, t, P, 'mat', { sx: 0.92, sy: 1.06, sz: 0.95, seg: 18 });
      q.boule(-t * 0.9, y - 0.01, 0, 0.035, P, 'mat', { sx: 0.5 }); q.boule(t * 0.9, y - 0.01, 0, 0.035, P, 'mat', { sx: 0.5 });
      q.boule(0, y - 0.024, 0.196, 0.023, fonce(P, 0.95), 'mat', { sz: 0.9 });
      for (const s of [-1, 1]) {
        q.boule(s * 0.063, y + 0.018, 0.18, 0.0225, '#1c1a1d', 'lisse', { sy: 1.15, sz: 0.5 }); q.boule(s * 0.063 + 0.007, y + 0.027, 0.19, 0.0065, '#ffffff', 'lisse', { seg: 6 });
        q.boite(s * 0.064, y + 0.06, 0.17, 0.05, 0.011, 0.016, fonce(C, 0.8), 'mat', { rz: -s * 0.08 });
      }
      q.boite(0, y - 0.08, 0.181, 0.05, 0.0095, 0.012, fonce(P, 0.6)); for (const s of [-1, 1]) q.boite(s * 0.029, y - 0.076, 0.179, 0.016, 0.009, 0.012, fonce(P, 0.6), 'mat', { rz: s * 0.5 });
      if (ap.barbe) q.boule(0, y - 0.078, 0.052, t * 0.8, fonce(C, 0.9), 'mat', { sy: 0.62, sz: 0.93 });
      const f = ap.coiffure;
      if (f !== 'chauve') {
        const ras = f === 'ras';
        q.boule(0, y + (ras ? 0.022 : 0.034), -0.018, t * (ras ? 1.0 : 1.06), C, 'mat', { sx: 0.95, sy: ras ? 1.02 : 1.04, sz: 0.97, seg: 18 });
        // la coupe dégage le visage : calotte de peau replacée devant
        q.boule(0, y - 0.014, 0.022, t * 0.985, P, 'mat', { sx: 0.9, sy: 0.96, sz: 0.97, seg: 18 });
        if (f === 'court') q.capsule(0, y + 0.145, 0.075, 0.05, 0.14, C, 'mat', { rz: Math.PI / 2 });
        if (f === 'meche') { q.capsule(0.02, y + 0.142, 0.1, 0.058, 0.13, C, 'mat', { rz: Math.PI / 2 - 0.2 }); q.capsule(-0.085, y + 0.115, 0.115, 0.036, 0.06, C, 'mat', { rz: Math.PI / 2 + 0.75 }); q.caillou(0.03, y + 0.17, 0.0, 0.1, C); }
        if (f === 'boucle') for (let i = 0; i < 22; i++) { const a = i * 2.4, h = 0.25 + (i / 22) * 0.75, rr = Math.sqrt(1 - Math.min(0.96, h * h * 0.92)); q.boule(Math.cos(a) * rr * t * 1.0, y + h * t * 1.06, Math.sin(a) * rr * t * 0.92 - 0.012, 0.056, i % 3 ? C : fonce(C, 0.86), 'mat', { seg: 8 }); }
        if (f === 'long' || f === 'carre') { const l = f === 'long' ? 0.3 : 0.15; q.capsule(0, y - l * 0.42, -0.085, 0.118, l, C, 'mat', { sx: 1.22, sz: 0.62 }); for (const s of [-1, 1]) q.capsule(s * 0.15, y - l * 0.28, -0.005, 0.044, l * 0.85, C, 'mat', { sz: 1.3 }); q.capsule(0, y + 0.142, 0.072, 0.048, 0.15, C, 'mat', { rz: Math.PI / 2 }); }
        if (f === 'queue') { q.boule(0, y + 0.08, -0.2, 0.045, fonce(C, 0.7)); q.capsule(0, y - 0.05, -0.235, 0.055, 0.2, C, 'mat', { rx: 0.18 }); q.capsule(0, y + 0.14, 0.075, 0.045, 0.15, C, 'mat', { rz: Math.PI / 2 }); }
      }
      if (ap.lunettes) for (const s of [-1, 1]) { q.tore(s * 0.065, y + 0.018, 0.193, 0.041, 0.0058, '#22242a', 'lisse', { ry: s * 0.25 }); q.boite(s * 0.15, y + 0.02, 0.085, 0.006, 0.008, 0.17, '#22242a', 'mat', { ry: s * 0.18 }); } if (ap.lunettes) q.boite(0, y + 0.026, 0.205, 0.03, 0.006, 0.006, '#22242a');
      if (ap.casquette && !nuit) { q.boule(0, y + 0.05, -0.008, t * 1.08, '#2d3340', 'mat', { sy: 0.92 }); q.boule(0, y - 0.014, 0.022, t * 0.985, P, 'mat', { sx: 0.9, sy: 0.96, sz: 0.97, seg: 18 }); q.douce(0, y + 0.07, 0.2, 0.2, 0.022, 0.16, '#2d3340', 0.07); }
    }));
    for (const [c, s] of [['G', 1], ['D', -1]]) {
      B['epaule' + c] = grp(B.torse, s * 0.205 * r, 0.395, 0);
      B['epaule' + c].add(k((q) => { q.capsule(0, -L.bras / 2, 0, 0.054 * r, L.bras - 0.06, manches ? cH : P); q.capsule(0, -0.06, 0, 0.064 * r, 0.09, cH); }));
      B['coude' + c] = grp(B['epaule' + c], 0, -L.bras, 0);
      B['coude' + c].add(k((q) => { q.capsule(0, -L.avant / 2, 0, 0.044 * r, L.avant - 0.06, manches ? cH : P); q.boule(0, -L.avant - 0.02, 0, 0.05, P, 'mat', { sy: 1.2, sz: 0.8 }); }));
      B['main' + c] = grp(B['coude' + c], 0, -L.avant - 0.04, 0);
      B['hanche' + c] = grp(B.bassin, s * 0.088 * r, -0.02, 0);
      const jambeNue = bas === 'short' || bas === 'jupe';
      B['hanche' + c].add(k((q) => { q.capsule(0, -L.cuisse / 2, 0, 0.075 * r, L.cuisse - 0.1, bas === 'jupe' ? P : cB); }));
      B['genou' + c] = grp(B['hanche' + c], 0, -L.cuisse, 0);
      B['genou' + c].add(k((q) => {
        q.capsule(0, -L.tibia / 2 + 0.03, 0, (jambeNue ? 0.052 : bas === 'jogging' ? 0.066 : 0.06) * r, L.tibia - 0.14, jambeNue ? P : cB);
        q.douce(0, -L.tibia - 0.02, 0.042, 0.1, 0.085, 0.25, cP, 0.045); if (!nuit) q.douce(0, -L.tibia - 0.025, 0.042, 0.106, 0.026, 0.258, '#e9e7e1', 0.045);
      }));
    }
    this.corps.scale.setScalar((ap.taille || 1.75) / 1.75);
    this.accessoire(null);
  }
  // Objets tenus en main
  accessoire(nom) {
    if (this._acc === nom) return; this._acc = nom;
    for (const g of this._accs || []) g.parent?.remove(g);
    this._accs = [];
    if (!nom) return;
    const tenir = (main, f) => { const q = new Kit(); f(q); const g = q.construire(); this.b[main].add(g); this._accs.push(g); };
    const H = {
      tel: () => tenir('mainD', (q) => { q.douce(0, -0.07, 0.03, 0.07, 0.14, 0.012, '#16181d', 0.005, 'lisse'); q.boite(0, -0.06, 0.037, 0.06, 0.12, 0.002, '#9fd0ff', 'lueur'); }),
      verre: () => tenir('mainD', (q) => { q.cyl(0, -0.07, 0.03, 0.032, 0.13, '#dfe9f0', 'verre', { r2: 0.038 }); q.cyl(0, -0.065, 0.03, 0.029, 0.09, '#e2a13a', 'lisse'); }),
      livre: () => tenir('mainG', (q) => { q.boite(-0.08, -0.03, 0.06, 0.26, 0.02, 0.18, '#b8463a'); q.boite(-0.08, -0.008, 0.06, 0.24, 0.012, 0.165, '#f7f3e8'); }),
      stylo: () => tenir('mainD', (q) => q.cyl(0, -0.1, 0.02, 0.006, 0.15, '#2b5fb8', 'lisse', { rx: 0.5 })),
      fourchette: () => tenir('mainD', (q) => q.boite(0, -0.11, 0.02, 0.012, 0.16, 0.006, '#c9ced6', 'metal', { rx: 0.6 })),
      halteres: () => { for (const m of ['mainG', 'mainD']) tenir(m, (q) => { q.cyl(-0.11, -0.03, 0.02, 0.014, 0.22, '#8d939c', 'metal', { rz: -Math.PI / 2 }); for (const s of [-1, 1]) q.cyl(s * 0.09 - 0.025, -0.03, 0.02, 0.052, 0.05, '#22252b', 'mat', { rz: -Math.PI / 2 }); }); },
      barre: () => tenir('mainD', (q) => { q.cyl(-0.55, -0.03, 0.02, 0.014, 1.5, '#b5bbc4', 'metal', { rz: -Math.PI / 2 }); for (const x of [-0.5, 0.86]) { q.cyl(x, -0.03, 0.02, 0.17, 0.04, '#22252b', 'mat', { rz: -Math.PI / 2, seg: 20 }); q.cyl(x + 0.045, -0.03, 0.02, 0.13, 0.04, '#c23b34', 'mat', { rz: -Math.PI / 2, seg: 20 }); } }),
      sac: () => { const q = new Kit(); q.douce(0, 0.1, -0.2, 0.27, 0.36, 0.15, '#39424f', 0.06); q.douce(0, 0.13, -0.285, 0.2, 0.17, 0.05, '#2c333d', 0.03); for (const s of [-1, 1]) q.boite(s * 0.1, 0.16, 0.118, 0.035, 0.27, 0.016, '#2c333d'); const g = q.construire(); this.b.torse.add(g); this._accs.push(g); },
      sacsport: () => { const q = new Kit(); q.capsule(0, 0, 0, 0.11, 0.26, '#23262d', 'mat', { rx: Math.PI / 2 }); const g = q.construire(); g.position.set(0.08, -0.12, 0.02); this.b.mainG.add(g); this._accs.push(g); }
    };
    H[nom]?.();
  }
  // Pose demandée + temps réel -> angles cibles
  poser(nom, t, dt, vitesse = 1) {
    const s = Math.sin, p = this.phase, a = { y: 0, rx: 0, rz: 0, dz: 0, tx: 0, ty: 0, tz: 0, nx: 0, ny: 0, eGx: 0.04, eGz: 0.1, eDx: 0.04, eDz: -0.1, cG: -0.22, cD: -0.22, hG: 0, hD: 0, hGz: 0.02, hDz: -0.02, gG: 0.03, gD: 0.03 };
    const marche = (w, amp, pen, coude) => { const q = t * w + p, m = s(q); a.hG = -m * amp; a.hD = m * amp; a.gG = Math.max(0, s(q + 1.9)) * amp * 1.35 + 0.06; a.gD = Math.max(0, s(q + 1.9 + Math.PI)) * amp * 1.35 + 0.06; a.eGx = m * amp * 0.85; a.eDx = -m * amp * 0.85; a.cG = a.cD = -coude; a.y = Math.abs(s(q)) * -0.022 * (amp / 0.5) + 0.01; a.tx = pen; a.ty = m * 0.07; };
    const assis = (h = 0.46) => { a.y = h - L.hanche + 0.1; a.hG = a.hD = -1.5; a.hGz = 0.1; a.hDz = -0.1; a.gG = a.gD = 1.45; };
    const souffle = s(t * 1.6 + p) * 0.012;
    switch (nom) {
      case 'marche': marche(7.2 * Math.min(1.5, Math.max(0.8, vitesse)), 0.5, 0.05, 0.35); break;
      case 'course': marche(11, 0.82, 0.16, 1.45); a.y += 0.02; break;
      case 'trottinette': a.hG = -0.12; a.hD = 0.1; a.gD = 0.16; a.eGx = a.eDx = -0.95; a.cG = a.cD = -0.35; a.tx = 0.05; break;
      case 'couche': a.y = -L.hanche + 0.16; a.rx = -Math.PI / 2; a.eGz = 0.25; a.eDz = -0.25; a.nx = -0.08; a.tx = souffle; break;
      case 'couchetel': a.y = -L.hanche + 0.16; a.rx = -Math.PI / 2; a.eGx = -1.15; a.eDx = -1.2; a.cG = a.cD = -0.85; a.nx = 0.32; a.hG = -0.75; a.gG = 1.25; break;
      case 'assis': assis(); a.tx = 0.02 + souffle; a.eGx = a.eDx = -0.5; a.cG = a.cD = -0.75; a.ny = s(t * 0.5 + p) * 0.2; break;
      case 'canape': assis(0.4); a.tx = -0.2 + souffle; a.nx = 0.14; a.eGx = a.eDx = -0.3; a.cG = a.cD = -0.7; a.eGz = 0.25; a.eDz = -0.25; break;
      case 'manette': assis(0.46); a.tx = 0.08; a.eGx = a.eDx = -0.62; a.cG = a.cD = -1.15 + s(t * 9 + p) * 0.03; a.eGz = -0.08; a.eDz = 0.08; break;
      case 'ordi': assis(); a.tx = 0.08; a.eGx = a.eDx = -0.85; a.cG = -0.72 + s(t * 11 + p) * 0.06; a.cD = -0.72 + s(t * 13 + p + 1) * 0.06; a.nx = 0.06; break;
      case 'ecrire': assis(); a.tx = 0.24 + souffle; a.nx = 0.34; a.eGx = -0.8; a.cG = -0.85; a.eDx = -0.78; a.cD = -0.85 + s(t * 5 + p) * 0.05; a.eDz = -0.02 + s(t * 2.3 + p) * 0.05; break;
      case 'manger': { assis(); const m = Math.max(0, s(t * 1.7 + p)); a.tx = 0.14; a.nx = 0.12 + m * 0.1; a.eDx = -0.72 - m * 0.4; a.cD = -0.9 - m * 1.05; a.eGx = -0.7; a.cG = -0.85; break; }
      case 'boireassis': { assis(); const m = Math.max(0, s(t * 0.9 + p) - 0.55) * 2.2; a.eDx = -0.65 - m * 0.45; a.cD = -1.05 - m * 0.95; a.nx = -m * 0.16; a.ny = s(t * 0.7 + p) * 0.35; a.eGx = -0.6 + s(t * 2.2 + p) * 0.12; a.cG = -0.8; a.tx = 0.04; break; }
      case 'boire': { const m = Math.max(0, s(t * 0.9 + p) - 0.55) * 2.2; a.eDx = -0.35 - m * 0.65; a.cD = -1.35 - m * 0.8; a.nx = -m * 0.16; a.ny = s(t * 0.7 + p) * 0.3; a.eGx = s(t * 1.9 + p) * 0.2 - 0.2; a.cG = -0.7; a.ty = s(t * 0.5 + p) * 0.12; break; }
      case 'parler': a.ny = s(t * 0.8 + p) * 0.25; a.eGx = -0.35 + s(t * 2.1 + p) * 0.28; a.cG = -0.95 + s(t * 2.7 + p) * 0.25; a.eDx = -0.2 + s(t * 1.7 + p + 2) * 0.22; a.cD = -0.7; a.ty = s(t * 0.6 + p) * 0.1; a.hG = 0.05; a.hD = -0.05; break;
      case 'tel': a.eDx = -0.65; a.cD = -1.3; a.nx = 0.36; a.eGx = 0.02; break;
      case 'appel': a.eDx = -0.75; a.cD = -2.25; a.eDz = -0.45; a.ny = s(t * 0.5 + p) * 0.2; a.eGx = -0.2 + s(t * 1.8 + p) * 0.25; a.cG = -0.8; break;
      case 'livre': assis(0.4); a.tx = -0.06; a.nx = 0.32; a.eGx = a.eDx = -0.62; a.cG = a.cD = -1.15; break;
      case 'douche': a.eGx = -2.3 + s(t * 5 + p) * 0.2; a.eDx = -2.3 + s(t * 5 + p + 1) * 0.2; a.cG = a.cD = -1.5; a.nx = 0.2; break;
      case 'cuisiner': a.tx = 0.12; a.nx = 0.28; a.eGx = -0.75; a.cG = -0.8; a.eDx = -0.75 + s(t * 6 + p) * 0.1; a.cD = -0.85 + s(t * 6 + p + 1) * 0.22; break;
      case 'jardiner': a.tx = 0.55; a.y = -0.06; a.hG = -0.35; a.gG = 0.5; a.hD = 0.1; a.gD = 0.2; a.eGx = -0.9; a.eDx = -0.95 + s(t * 2.4 + p) * 0.3; a.cG = a.cD = -0.35; break;
      case 'tapis': marche(11, 0.78, 0.1, 1.5); break;
      case 'velo': { const q = t * 8 + p; a.y = 0.12; a.tx = 0.42; a.nx = -0.25; a.hG = -1.05 + s(q) * 0.42; a.gG = 1.15 + s(q + 1.2) * 0.5; a.hD = -1.05 - s(q) * 0.42; a.gD = 1.15 - s(q + 1.2) * 0.5; a.eGx = a.eDx = -1.25; a.cG = a.cD = -0.2; break; }
      case 'developpe': { const m = 0.5 + 0.5 * s(t * 2 + p); a.y = -L.hanche + 0.62; a.rx = -Math.PI / 2; a.hG = a.hD = -0.35; a.hGz = 0.2; a.hDz = -0.2; a.gG = a.gD = 1.75; a.eGx = a.eDx = -1.57; a.eGz = 0.9 - m * 0.75; a.eDz = -0.9 + m * 0.75; a.cG = a.cD = 0; this._coude = 1 - m; break; }
      case 'squat': { const m = 0.5 + 0.5 * s(t * 1.9 + p); a.y = -0.36 * m; a.hG = a.hD = -1.35 * m; a.gG = a.gD = 1.6 * m; a.tx = 0.5 * m; a.nx = -0.35 * m; a.eGx = a.eDx = -0.25; a.eGz = 0.85; a.eDz = -0.85; a.cG = a.cD = -2.25; a.hGz = 0.14; a.hDz = -0.14; break; }
      case 'curl': { const m = s(t * 2.3 + p); a.cG = -1.2 - m * 1.0; a.cD = -1.2 + m * 1.0; a.eGx = a.eDx = -0.08; a.eGz = 0.14; a.eDz = -0.14; a.hGz = 0.08; a.hDz = -0.08; break; }
      case 'ballon': { const q = t * 8 + p; marche(9, 0.66, 0.12, 1.1); a.hD += s(q * 0.5) * 0.25; break; }
      case 'ecouter': assis(); a.tx = 0.05 + souffle; a.ny = s(t * 0.35 + p) * 0.22; a.eGx = a.eDx = -0.75; a.cG = a.cD = -0.9; break;
      case 'panorama': a.eGz = 0.5; a.eDz = -0.5; a.cG = a.cD = -1.5; a.eGx = a.eDx = 0.35; a.ny = s(t * 0.3 + p) * 0.4; break;
      default: a.tx = souffle; a.ny = s(t * 0.4 + p) * 0.22; a.eGx = 0.04 + souffle; a.eDx = 0.04 - souffle; a.hG = 0.03; a.hD = -0.03;
    }
    if (nom !== this._pose) { this._pose = nom; this._mel = 0; }
    this._mel = Math.min(1, (this._mel || 0) + dt * 3.2);
    const k = 1 - Math.pow(1 - Math.min(1, 0.12 + this._mel * 0.88), Math.max(1, dt * 60)), P = this.p, B = this.b;
    for (const q in a) P[q] = P[q] === undefined ? a[q] : P[q] + (a[q] - P[q]) * Math.min(1, k);
    const E = (this.ap.taille || 1.75) / 1.75;
    this.corps.position.set(0, P.y * E, 0);
    // couché : le corps pivote autour des hanches
    B.bassin.rotation.x = P.rx; B.torse.rotation.set(P.tx, P.ty, P.tz); B.tete.rotation.set(P.nx, P.ny, 0);
    B.epauleG.rotation.set(P.eGx, 0, P.eGz); B.epauleD.rotation.set(P.eDx, 0, P.eDz); B.coudeG.rotation.x = P.cG; B.coudeD.rotation.x = P.cD;
    B.hancheG.rotation.set(P.hG, 0, P.hGz); B.hancheD.rotation.set(P.hD, 0, P.hDz); B.genouG.rotation.x = P.gG; B.genouD.rotation.x = P.gD;
  }
}
