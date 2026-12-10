// Le plan de Clermont-Ferrand : rues, lignes T2C, itinéraires.
// Coordonnées en mètres autour de la cathédrale, x vers l'est, z vers le sud.
export const ORIGINE = [45.7785, 3.086];
const KX = Math.cos(ORIGINE[0] * Math.PI / 180) * 111320, KZ = 110574;
export const versXZ = (lat, lon) => [(lon - ORIGINE[1]) * KX, -(lat - ORIGINE[0]) * KZ];

export const MODES = {
  t2c: { nom: 'À pied et en T2C', v: 78 }, bus: { nom: 'Bus, sans le tram', v: 78 }, pied: { nom: 'Seulement à pied', v: 78 }, trottinette: { nom: 'Trottinette', v: 250 }, velo: { nom: 'Vélo', v: 240 }, voiture: { nom: 'Voiture', v: 400 }
};
const DETOUR = 1.28, MARCHE = 78; // m par minute

const deplier = (a) => { const r = new Array(a.length / 2); let x = 0, z = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; r[i / 2] = [x / 10, z / 10]; } return r; };

export class Plan {
  constructor(d) {
    this.noms = d.noms; this.credit = d.credit || ''; this.rues = d.rues.map(([c, l, f, n, p]) => ({ c, l: l / 10, f, n, p: deplier(p) }));
    this.bat = d.bat; this.zones = d.zones.map(([k, p]) => ({ k, p: deplier(p) })); this.arbres = deplier(d.arbres); this.rails = d.rails.map(deplier); this.places = d.places;
    this.lignes = d.lignes.map((l) => this.preparerLigne(l));
    this.arrets = []; this.lignes.forEach((l, il) => l.arrets.forEach((a, i) => this.arrets.push({ x: a.x, z: a.z, nom: a.nom, l: il, i })));
    const g = this.grille = new Map(); this.arrets.forEach((a, k) => { const c = Math.floor(a.x / 200) + ',' + Math.floor(a.z / 200); if (!g.has(c)) g.set(c, []); g.get(c).push(k); });
    this.cacheMarche = new Map();
  }
  static deplier = deplier;
  preparerLigne(l) {
    const pts = deplier(l.pts), cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const pause = 0.35, arrets = l.arrets.map(([n, x, z, s, t]) => ({ nom: this.noms[n], x: x / 10, z: z / 10, s: s / 10, t })); arrets.forEach((a, i) => { if (i) a.t = Math.max(a.t, arrets[i - 1].t + 0.5); }); // minutes officielles depuis le terminus
    const type = l.mode === 'tram' ? 'tram' : /^[BC]$/.test(l.ref) ? 'bhns' : 'bus';
    return { ref: l.ref, mode: l.mode, type, c: l.c, nom: l.n, de: l.de, a: l.a, pts, cum, L: cum[cum.length - 1], arrets, T: arrets[arrets.length - 1].t, f: l.f, H: 60 / Math.max(0.5, l.f[0].slice(7, 20).reduce((a, b) => a + b, 0) / 13), pause };
  }
  // Position le long de la ligne, t minutes après le départ du terminus
  avance(l, t) { const A = l.arrets; if (t <= 0) return A[0].s; if (t >= l.T) return A[A.length - 1].s; let i = 1; while (A[i].t < t) i++; const a = A[i - 1], b = A[i], d = b.t - l.pause, k = Math.min(1, (t - a.t) / Math.max(0.05, d - a.t)), e = k * k * (3 - 2 * k) * 0.35 + k * 0.65; return a.s + (b.s - a.s) * e; }
  sur(l, s) { const c = l.cum; let a = 0, b = c.length - 1; while (b - a > 1) { const m = (a + b) >> 1; c[m] <= s ? a = m : b = m; } const p = l.pts[a], q = l.pts[b], k = (s - c[a]) / ((c[b] - c[a]) || 1); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, Math.atan2(q[0] - p[0], q[1] - p[1])]; }
  troncon(l, s0, s1) { const inv = s1 < s0, a = Math.min(s0, s1), b = Math.max(s0, s1), r = [this.sur(l, a).slice(0, 2)]; for (let i = 0; i < l.pts.length; i++) if (l.cum[i] > a && l.cum[i] < b) r.push(l.pts[i]); r.push(this.sur(l, b).slice(0, 2)); return inv ? r.reverse() : r; }

  proches(x, z, r) { const o = [], n = Math.ceil(r / 200), cx = Math.floor(x / 200), cz = Math.floor(z / 200); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const k of this.grille.get((cx + i) + ',' + (cz + j)) || []) { const a = this.arrets[k], d = Math.hypot(a.x - x, a.z - z); if (d <= r) o.push([k, d]); } return o; }
  // Meilleur itinéraire à pied + T2C, avec au plus une correspondance
  itineraire(A, B, bus = false) {
    const dir = Math.hypot(A[0] - B[0], A[1] - B[1]) * DETOUR, pied = { min: dir / MARCHE, etapes: [{ m: 'pied', de: A, a: B, min: dir / MARCHE }] };
    if (dir < (bus ? 350 : 520)) return pied;
    const m = (d) => d * DETOUR / MARCHE, dep = this.proches(A[0], A[1], 620), arr = new Map(this.proches(B[0], B[1], 620));
    let best = bus ? { min: 1e9 } : pied; const etape = (l, i, j) => ({ m: 't2c', l, i, j, min: Math.abs(this.lignes[l].arrets[j].t - this.lignes[l].arrets[i].t), att: this.lignes[l].H / 2 });
    const marche = (p, q, d) => ({ m: 'pied', de: p, a: q, min: m(d) });
    const atteint = new Map(); // arrêt -> meilleur temps après une première ligne
    for (const [k, d] of dep) {
      const a = this.arrets[k], L = this.lignes[a.l]; if (bus && L.mode === 'tram') continue;
      L.arrets.forEach((b, j) => {
        if (j === a.i) return; const t = m(d) + L.H / 2 + Math.abs(b.t - L.arrets[a.i].t), id = a.l + ':' + j, q = atteint.get(id);
        if (!q || q.t > t) atteint.set(id, { t, k, d, l: a.l, i: a.i, j });
      });
    }
    const indice = this._ind ||= new Map(this.arrets.map((a, k) => [a.l + ':' + a.i, k]));
    for (const [id, q] of atteint) {
      const k = indice.get(id), d = arr.get(k); if (d === undefined) continue; const t = q.t + m(d) + 1.5;
      if (t < best.min) { const a = this.arrets[q.k], b = this.arrets[k]; best = { min: t, etapes: [marche(A, [a.x, a.z], q.d), etape(q.l, q.i, q.j), marche([b.x, b.z], B, d)] }; }
    }
    for (const [id, q] of atteint) {
      if (q.t + 5 > best.min) continue; const c = this.arrets[indice.get(id)];
      for (const [k2, d2] of this.correspondances(indice.get(id))) {
        const s = this.arrets[k2], L = this.lignes[s.l]; if (s.l === q.l || bus && L.mode === 'tram') continue; const t0 = q.t + m(d2) + L.H / 2 + 3; if (t0 > best.min) continue;
        L.arrets.forEach((b, j) => { if (j === s.i) return; const d = arr.get(indice.get(s.l + ':' + j)); if (d === undefined) return; const t = t0 + Math.abs(b.t - L.arrets[s.i].t) + m(d); if (t < best.min) { const a = this.arrets[q.k]; best = { min: t, etapes: [marche(A, [a.x, a.z], q.d), etape(q.l, q.i, q.j), marche([c.x, c.z], [s.x, s.z], d2), etape(s.l, s.i, j), marche([b.x, b.z], B, d)] }; } });
      }
    }
    return best.etapes ? best : this.itineraire(A, B);
  }
  correspondances(k) { const c = this._cor ||= new Map(); let r = c.get(k); if (!r) { const a = this.arrets[k]; c.set(k, r = this.proches(a.x, a.z, 170)); } return r; }

  // Chemin à pied par les vraies rues (A*)
  graphe() {
    if (this._g) return this._g; const N = [], ids = new Map(), cle = (p) => Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2), noeud = (p) => { const k = cle(p); let i = ids.get(k); if (i === undefined) { ids.set(k, i = N.length); N.push({ p, v: [] }); } return i; };
    for (const r of this.rues) { if (r.f & 4) continue; const c = [1.25, 1.08, 1, 1, 1.02, 0.95, 0.95][r.c] ?? 1; let a = noeud(r.p[0]); for (let i = 1; i < r.p.length; i++) { const b = noeud(r.p[i]), d = Math.hypot(N[a].p[0] - N[b].p[0], N[a].p[1] - N[b].p[1]); N[a].v.push(b, d * c); N[b].v.push(a, d * c); a = b; } }
    // on ne garde que la plus grande partie connexe, pour ne jamais partir d'une rue isolée
    const comp = new Int32Array(N.length).fill(-1); let bestC = 0, bestN = 0; for (let s = 0, c = 0; s < N.length; s++) { if (comp[s] >= 0) continue; const f = [s]; comp[s] = c; let n = 0; while (f.length) { const u = f.pop(); n++; for (let i = 0; i < N[u].v.length; i += 2) if (comp[N[u].v[i]] < 0) { comp[N[u].v[i]] = c; f.push(N[u].v[i]); } } if (n > bestN) { bestN = n; bestC = c; } c++; }
    const gr = new Map(); N.forEach((n, i) => { if (comp[i] !== bestC) return; const k = Math.floor(n.p[0] / 60) + ',' + Math.floor(n.p[1] / 60); if (!gr.has(k)) gr.set(k, []); gr.get(k).push(i); });
    return (this._g = { N, gr });
  }
  plusProche(p) { const { N, gr } = this.graphe(), cx = Math.floor(p[0] / 60), cz = Math.floor(p[1] / 60); for (let r = 0; r < 9; r++) { let b = -1, bd = 1e9; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (const k of gr.get((cx + i) + ',' + (cz + j)) || []) { const d = Math.hypot(N[k].p[0] - p[0], N[k].p[1] - p[1]); if (d < bd) { bd = d; b = k; } } if (b >= 0 && (bd < (r + 0.5) * 60 || r === 8)) return b; } return -1; }
  marche(A, B) {
    const k = [A, B].flat().map((v) => Math.round(v)).join(), c = this.cacheMarche.get(k); if (c) return c; const { N } = this.graphe(), s = this.plusProche(A), f = this.plusProche(B); let r = [A, B];
    if (s >= 0 && f >= 0 && s !== f) {
      const F = N[f].p, h = (i) => Math.hypot(N[i].p[0] - F[0], N[i].p[1] - F[1]) * 0.95, g = new Map([[s, 0]]), pr = new Map(), T = [[h(s), s]], fait = new Set();
      const pousser = (e) => { T.push(e); let i = T.length - 1; while (i) { const p = (i - 1) >> 1; if (T[p][0] <= T[i][0]) break; [T[p], T[i]] = [T[i], T[p]]; i = p; } }, tirer = () => { const t = T[0], l = T.pop(); if (T.length) { T[0] = l; let i = 0; for (;;) { let m = i; const a = 2 * i + 1, b = a + 1; if (a < T.length && T[a][0] < T[m][0]) m = a; if (b < T.length && T[b][0] < T[m][0]) m = b; if (m === i) break; [T[m], T[i]] = [T[i], T[m]]; i = m; } } return t; };
      while (T.length) { const [, u] = tirer(); if (u === f) break; if (fait.has(u)) continue; fait.add(u); const v = N[u].v, gu = g.get(u); for (let i = 0; i < v.length; i += 2) { const nd = gu + v[i + 1]; if (nd < (g.get(v[i]) ?? 1e12)) { g.set(v[i], nd); pr.set(v[i], u); pousser([nd + h(v[i]), v[i]]); } } }
      if (pr.has(f)) { r = [B]; for (let i = f; i !== undefined; i = pr.get(i)) r.unshift(N[i].p); r.unshift(A); }
    }
    this.cacheMarche.set(k, r); return r;
  }
}

// Interface commune avec le moteur : durées entre lieux
export class ReseauReel {
  constructor(lieux, plan, dureeTrain = 150) { this.plan = plan; this.lieux = new Map(lieux.map((l) => [l.id, l])); this.dureeTrain = dureeTrain; this.c = new Map(); }
  porte(id) { const l = this.lieux.get(id); return porte(l); }
  trajet(a, b, mode) {
    const k = a + '>' + b + '>' + mode; let r = this.c.get(k); if (r) return r; const A = this.lieux.get(a), B = this.lieux.get(b), vA = A.ville || 'clermont', vB = B.ville || 'clermont';
    if (vA !== vB) { const ga = vA === 'lyon' ? 'gare-lyon' : 'gare', gb = vB === 'lyon' ? 'gare-lyon' : 'gare', t1 = a === ga ? { min: 0, etapes: [] } : this.trajet(a, ga, mode), t2 = b === gb ? { min: 0, etapes: [] } : this.trajet(gb, b, mode); r = { min: t1.min + 10 + this.dureeTrain + t2.min, etapes: [...t1.etapes, { m: 'train', vers: vB, min: this.dureeTrain + 10 }, ...t2.etapes] }; }
    else if (A.loin || B.loin) { const l = A.loin ? A : B; r = { min: l.loin, etapes: [{ m: 'coupe', de: porte(A), a: porte(B), min: l.loin }] }; }
    else if (vA === 'lyon') { const m = 18; r = { min: m, etapes: [{ m: 'coupe', de: porte(A), a: porte(B), min: m }] }; }
    else if (mode === 't2c' || mode === 'bus') r = this.plan.itineraire(porte(A), porte(B), mode === 'bus');
    else { const p = porte(A), q = porte(B), d = Math.hypot(p[0] - q[0], p[1] - q[1]) * DETOUR, m = d / (MODES[mode]?.v || 78) + (mode === 'voiture' ? 4 : 0); r = { min: m, etapes: [{ m: mode, de: p, a: q, min: m }] }; }
    this.c.set(k, r); return r;
  }
  duree(a, b, mode = 't2c') { return a === b ? 0 : Math.max(5, Math.ceil(this.trajet(a, b, mode).min / 5) * 5); }
  // Table complète des durées, transmise au calcul en arrière-plan
  matrice(modes) { const M = {}; for (const m of modes) { M[m] = {}; for (const a of this.lieux.keys()) { M[m][a] = {}; for (const b of this.lieux.keys()) if (a !== b) M[m][a][b] = this.duree(a, b, m); } } return M; }
}
export class ReseauTable { constructor(M) { this.M = M; } duree(a, b, mode = 't2c') { return a === b ? 0 : (this.M[mode] || this.M.t2c)?.[a]?.[b] ?? 20; } }

export function porte(l) {
  const r = (l.rot || 0) * Math.PI / 180, s = Math.sin(r), c = Math.cos(r), [px, pz] = l.porte || [0, l.d / 2 + 1.6];
  return [l.x + c * px + s * pz, l.z - s * px + c * pz];
}
