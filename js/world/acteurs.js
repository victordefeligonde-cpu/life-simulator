// Met en scène les personnages : traduit l'état de la simulation en positions, poses et tenues.
import { T, Kit } from './kit.js';
import { Avatar } from './avatar.js';
import { voiture, citadine } from './ville.js';
import { ACTIONS } from '../sim/actions.js';
import { estEPS } from '../sim/moteur.js';
import { borne, mix, Hasard, hacher } from '../util.js';

const ANGLE = (a, b, k) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * k; };
const EXT = new Set(['jardin', 'cour', 'eps', 'quai']);

// Silhouettes inventées, sans nom ni rôle dans la simulation
const inconnu = (n) => { const r = new Hasard(900 + n * 7); return { taille: r.entre(1.6, 1.84), carrure: r.entre(0.94, 1.06), peau: r.choix(['#f0c9a8', '#e6b58f', '#c98f66', '#8d5a3c', '#f4d3b5']), cheveux: r.choix(['#2b211c', '#5a3b26', '#8a6238', '#c79a5b', '#1d1a1a']), coiffure: r.choix(['court', 'meche', 'boucle', 'carre', 'long', 'queue', 'ras']), haut: r.choix(['tshirt', 'sweat', 'chemise', 'veste']), couleurHaut: r.choix(['#6d8aa8', '#a86d6d', '#7b9a78', '#c9b27a', '#55606e', '#b9b4c7', '#d9d4c8', '#8a6f9c']), bas: r.choix(['jean', 'jean', 'jogging']), couleurBas: r.choix(['#2f3e55', '#3a3a3f', '#5b6470']), chaussures: r.choix(['#f1f1ee', '#2a2b2e', '#b35b3c']) }; };

export class Acteurs {
  constructor(scene) { this.sc = scene; this.m = new Map(); this.occupe = new Map(); this.racine = new T.Group(); scene.scene.add(this.racine); this.chemins = new Map(); const k = new Kit(); k.boule(0, 0, 0, 0.16, '#ffffff', 'lisse'); for (let i = 0; i < 6; i++) k.boule(Math.cos(i) * 0.1, Math.sin(i * 2) * 0.1, Math.sin(i) * 0.1, 0.07, '#25272c', 'lisse', { seg: 6 }); this.balle = k.construire(); this.racine.add(this.balle); this.balle.visible = false; }
  charger(u) {
    for (const a of this.m.values()) this.racine.remove(a.g); this.m.clear(); this.occupe.clear(); this.chemins.clear();
    for (const p of u.personnages) {
      const av = new Avatar(p.apparence), g = new T.Group(); g.add(av.racine); av.racine.scale.setScalar(1.12); const c = new T.Mesh(new T.CylinderGeometry(0.75, 0.75, 2.2, 8), new T.MeshBasicMaterial({ visible: false })); c.position.y = 1.1; c.userData.perso = p.id; g.add(c); this.racine.add(g);
      const anneau = new T.Mesh(new T.RingGeometry(0.5, 0.62, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ff7a45', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false })); anneau.position.y = 0.06; anneau.visible = !!p.principal; g.add(anneau);
      this.m.set(p.id, { id: p.id, p, av, g, clic: c, anneau, x: 0, y: 0, z: 0, ry: 0, cle: null, route: [], lieu: null, tenue: 'ville', n: null, e: 0, vis: false });
    }
    this.sc.cliquables = [...this.m.values()].map((a) => a.clic);
  }
  rhabiller(p) { const a = this.m.get(p.id); if (a) { a.p = p; a.av.vetir(p.apparence, a.tenue); } }
  // Voiture utilisée : la sienne, ou celle du conducteur quand on est passager
  auto(a) { return a.p.voiture || this.m.get(a.conduit)?.p.voiture; }
  vehicule(a, mode) {
    if (a.mode === mode) return; a.mode = mode; a.anneau.visible = !!a.p.principal && mode !== 'voiture'; if (a.veh) { a.g.remove(a.veh); a.veh = null; } if (!['trottinette', 'velo', 'voiture'].includes(mode)) return;
    const k = new Kit();
    if (mode === 'voiture') { const v = this.auto(a); v?.modele === 'c3' ? citadine(k, v.couleur) : voiture(k, a.p.apparence.couleurHaut); }
    else if (mode === 'trottinette') { k.douce(0, 0.1, 0, 0.2, 0.05, 0.85, '#25272c', 0.05); k.cyl(0, 0.12, 0.4, 0.025, 1.05, '#8d939c', 'metal'); k.boite(0, 1.13, 0.4, 0.5, 0.04, 0.04, '#25272c'); for (const z of [-0.42, 0.46]) k.cyl(-0.025, 0.1, z, 0.1, 0.05, '#25272c', 'mat', { rz: -Math.PI / 2 }); }
    else { for (const z of [-0.55, 0.55]) k.tore(0, 0.36, z, 0.34, 0.025, '#25272c', 'mat', { ry: Math.PI / 2 }); k.boite(0, 0.6, 0, 0.05, 0.05, 1, '#e2572b', 'lisse'); k.boite(0, 0.4, 0.5, 0.04, 0.75, 0.04, '#8d939c', 'metal'); k.boite(0, 1.1, 0.5, 0.5, 0.04, 0.04, '#25272c'); k.boite(0, 0.5, -0.25, 0.04, 0.42, 0.04, '#8d939c', 'metal'); k.douce(0, 0.9, -0.25, 0.16, 0.06, 0.26, '#25272c', 0.04); }
    a.veh = k.construire(); a.g.add(a.veh);
  }

  // Étapes d'un trajet, avec leur part de la durée totale
  etapes(sim, tr) {
    const k = tr.de + '>' + tr.vers + '>' + tr.mode + (tr.cov || ''); let r = this.chemins.get(k); if (r) return r;
    let t = sim.reseau.trajet(tr.de, tr.vers, tr.mode); if (tr.cov) t = { min: tr.f - tr.d, etapes: [{ ...t.etapes[0], min: tr.f - tr.d }] }; const l = [], tot = t.etapes.reduce((x, e) => x + e.min + (e.att || 0), 0) || 1; let c = 0;
    for (const e of t.etapes) { if (e.att) { l.push({ m: 'attente', e, a: c / tot, b: (c += e.att) / tot }); } l.push({ m: e.m, e, a: c / tot, b: (c += e.min) / tot }); }
    this.chemins.set(k, r = { l, min: t.min, etapes: t.etapes }); return r;
  }
  piste(e) { // ligne suivie à l'écran pour une étape
    if (e._p) return e._p; const P = this.sc.plan; let pts;
    if (e.m === 't2c') { const L = P.lignes[e.l]; pts = P.troncon(L, L.arrets[e.i].s, L.arrets[e.j].s); } else if (['pied', 'trottinette', 'velo', 'voiture'].includes(e.m)) pts = P.marche(e.de, e.a); else return null;
    const l = [0]; for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return (e._p = { pts, l, L: l.at(-1) || 1 });
  }
  surPiste(m, d) { d = borne(d, 0, m.L); let i = 1; while (i < m.l.length - 1 && m.l[i] < d) i++; const a = m.pts[i - 1], b = m.pts[i] || a, q = (d - m.l[i - 1]) / ((m.l[i] - m.l[i - 1]) || 1); return [mix(a[0], b[0], q), mix(a[1], b[1], q), Math.atan2(b[0] - a[0], b[1] - a[1])]; }

  typesSpot(a, s, act) {
    const D = ACTIONS[act.id], base = D.spot, lit = a.p.lit; let t = [base];
    if (base === 'lit' || base === 'lit-assis') t = s.lieu === a.p.logement && lit ? [base + '-' + lit, base, base + '-ami'] : [base, base + '-ami', 'canape'];
    if (base === 'tapis' || base === 'aquarium') t = [base + '-' + lit, 'bureau-' + lit, 'bureau', 'table']; if (base === 'bureau') t = ['bureau-' + lit, 'bureau', 'table']; if (act.id === 'cours') t = estEPS(act.titre) ? ['eps', 'cour'] : act.spe ? ['classe-spe', 'classe'] : ['classe']; if (act.id === 'lire') t = ['lecture', 'canape']; if (act.id === 'travail') t = ['poste', 'bureau', 'classe']; if (act.id === 'reviser' && s.lieu !== a.p.logement) t = ['table', 'classe', 'cantine']; if (base === 'salon') t = ['salon', 'canape'];
    if (act.id === 'souffler' && !EXT.has(base)) t = ['canape', 'salon', 'balade']; return [...t, 'canape', 'cour', 'balade', 'quai'];
  }
  liberer(a) { if (a.place) { this.occupe.get(a.place[0])?.delete(a.place[1]); a.place = null; } }
  reserver(a, b, types, tour) {
    for (const t of types) { const l = b.spots[t]; if (!l?.length) continue; const k = b.id + '|' + t; let o = this.occupe.get(k); if (!o) this.occupe.set(k, o = new Set()); if (l[0].zone || l[0].boucle) return l[0]; let i = (tour * 4) % l.length, n = 0; while (o.has(i) && n++ < l.length) i = (i + 1) % l.length; o.add(i); a.place = [k, i]; return l[i]; }
    return null;
  }

  // Des inconnus occupent les places libres du lieu regardé : élèves en classe, sportifs, clients
  figurants(sim, tc, dt, lieu) {
    const b = lieu && this.sc.batiments.get(lieu), P = this.fig ||= [], h = (tc % 1440) / 60, jour = Math.floor(tc / 1440), l = b?.l; let L = [];
    const princ = [...this.m.values()].filter((a) => a.lieu === lieu && a.spot && a.vis);
    if (l && l.ouvert && (h < l.ouvert[0] || h > l.ouvert[1] - 0.25)) { /* fermé */ }
    else if (l && ['lycee', 'ecole', 'campus'].includes(l.genre)) { const c = princ.map((a) => ['classe-spe', 'classe', 'cantine', 'cour'].find((t) => b.spots[t]?.includes(a.spot))).filter(Boolean); for (const t of new Set(c)) L.push([t, t === 'cour' ? 5 : 13, t === 'cantine' ? 'fourchette' : t === 'cour' ? null : 'stylo']); }
    else if (b?.spots.sport) L = [['sport', 5, null]];
    else if (b?.spots.terrasse) L = [['terrasse', h > 11 && h < 23 ? 6 : 1, 'verre'], ['balade', 2, null]];
    else if (l?.genre === 'biblio' || l?.genre === 'mediatheque') L = [['table', 4, 'livre']];
    else if (b?.ouvert && b.spots.balade && h > 8 && h < 21) L = [['balade', 4, null]];
    const cle = b ? lieu + jour + L.map((x) => x[0]).join() + Math.floor(h / (b.spots.sport ? 1 : 3)) + (b.etage || 0) : ''; if (cle !== this.cleFig) {
      this.cleFig = cle; let n = 0; const r = new Hasard(hacher(cle)); for (const f of P) { f.g.visible = false; if (f.res) { this.occupe.get(f.res[0])?.delete(f.res[1]); f.res = null; } }
      for (const [t, max, obj] of L) { const S = b.spots[t]; if (!S?.length || S[0].zone || S[0].boucle) continue; const k = b.id + '|' + t; let o = this.occupe.get(k); if (!o) this.occupe.set(k, o = new Set()); const lib = S.map((_, i) => i).filter((i) => !o.has(i) && (S[i].e || 0) === (b.interieur ? b.etage || 0 : S[i].e || 0)); for (let q = Math.min(max, Math.max(0, lib.length - 3)); q > 0; q--) { const i = lib.splice(Math.floor(r.suivant() * lib.length), 1)[0]; o.add(i); let f = P[n]; if (!f) { const g = new T.Group(), av = new Avatar(inconnu(n)); g.add(av.racine); av.racine.scale.setScalar(1.12); this.racine.add(g); P.push(f = { g, av, tenue: 'ville', n }); } n++; const te = t === 'sport' ? 'sport' : 'ville'; if (f.tenue !== te) { f.tenue = te; f.av.vetir(inconnu(f.n), te); } f.res = [k, i]; f.sp = S[i]; f.obj = S[i].obj || obj; const [x, z] = b.monde(f.sp.x, f.sp.z); f.g.position.set(x, (b.relief ? b.dehors.position.y + 0.05 : 0.1) + (f.sp.e || 0) * b.hEtage + (f.sp.y || 0), z); f.g.rotation.y = f.sp.ry + b.ry; } }
    }
    const montre = b && (b.ouvert || b.interieur && b.k > 0.4); for (const f of P) { f.g.visible = !!(f.res && montre); if (f.g.visible) { f.av.accessoire(f.obj || null); f.av.poser(f.sp.pose, this.tt, dt); } }
  }

  synchroniser(sim, tc, dt, vitesse, saut, { cadence = 0.6, suivi = null } = {}) {
    const sc = this.sc; cadence = cadence || 0.6; this.balle.visible = false; this.tt = (this.tt || 0) + dt * Math.min(2, Math.max(vitesse ? 1 : 0.0, vitesse * 0.35)); let joueur = null;
    for (const a of this.m.values()) {
      const s = sim.s.ag[a.id]; if (!s) { a.g.visible = false; continue; } const act = s.act; let pose = 'debout', obj = null, vis = true, vMar = 1, yb = 0;
      const tr = s.traj;
      if (tr) {
        // Déplacement : on voit le départ et l'arrivée ; entre les deux, coupe dans le temps
        a.dedans = null; this.liberer(a); a.cle = null; a.n = null; a.lieu = null; a.spot = null; a.e = 0; a.sortie = true;
        const E = this.etapes(sim, tr), te = (tc - tr.d) / cadence, ts = (tr.f - tc) / cadence, k = borne((tc - tr.d) / Math.max(1, tr.f - tr.d), 0, 1), el = E.l.find((x) => k <= x.b) || E.l.at(-1), prem = E.etapes[0], der = E.etapes.at(-1);
        const bref = a.id === suivi ? Math.min(2.6, (te + ts) * 0.24) : Math.min(7, (te + ts) * 0.45); let p = null; a.phase = 'carte'; const mode = ['trottinette', 'velo', 'voiture'].includes(tr.mode) ? tr.mode : 'pied', vit = mode === 'pied' ? 1.7 : mode === 'voiture' ? 7 : 4.6;
        const A = this.piste(prem), B = this.piste(der);
        if (te < bref && A) { p = this.surPiste(A, te * vit); a.phase = 'depart'; } else if (ts < bref && B) { p = this.surPiste(B, B.L - ts * vit); a.phase = 'arrivee'; }
        a.trajet = { k, el, E };
        if (p) { a.x = p[0]; a.z = p[1]; a.y = 0.1; a.ry = saut ? p[2] : ANGLE(a.ry, p[2], Math.min(1, dt * 9)); }
        else { vis = false; const q = el && this.piste(el.m === 'attente' ? el.e : el.e), u = el ? borne((k - el.a) / Math.max(1e-4, el.b - el.a), 0, 1) : 0; if (q) { const v = this.surPiste(q, el.m === 'attente' ? 0 : u * q.L); a.x = v[0]; a.z = v[1]; a.y = 0; } a.u = u; }
        // En covoiturage, une seule voiture à l'écran : celle de la personne suivie, sinon celle du conducteur
        const cv = tr.cov && sim.u.covoiturages.find((c) => c.id === tr.cov), bord = cv ? [cv.conducteur, ...cv.passagers] : null, porteur = bord && (bord.includes(suivi) ? suivi : cv.conducteur); a.conduit = cv ? cv.conducteur : null; if (cv && a.id !== porteur) vis = false;
        this.vehicule(a, p && vis ? mode : 'pied'); pose = mode === 'trottinette' ? 'trottinette' : mode === 'velo' ? 'velo' : vitesse ? 'marche' : 'debout'; if (mode === 'voiture') pose = 'ordi'; a.av.racine.visible = mode !== 'voiture';
        const but = s.suite?.id; obj = but === 'cours' ? 'sac' : ['salle', 'foot', 'courir'].includes(but) ? 'sacsport' : null;
      } else {
        this.vehicule(a, 'pied'); a.av.racine.visible = true; a.phase = null; a.trajet = null; const b = sc.batiments.get(s.lieu); if (!b) { a.g.visible = false; continue; }
        const rot = act.id === 'salle' ? Math.floor((tc - act.d) / 22) : ['balade', 'shopping'].includes(act.id) ? Math.floor((tc - act.d) / 14) : 0, cle = s.lieu + '|' + act.id + '|' + act.d + '|' + rot;
        if (a.cle !== cle) {
          const meme = a.lieu === s.lieu && a.n; this.liberer(a); const sp = this.reserver(a, b, this.typesSpot(a, s, act), rot) || { x: 0, z: 0, ry: 0, pose: 'debout', n: b.entree, e: 0, y: 0 }; a.spot = sp; a.cle = cle; a.lieu = s.lieu; a.t0 = this.tt;
          const ouvert = b.ouvert || (b.interieur && b.cible) || EXT.has(act.id), dep = meme ? a.n : b.entree, R = saut || !ouvert ? [sp.n] : b.route(dep, sp.n);
          if (!meme && !saut) { const n = b.noeuds[b.entree]; if (n) { const [x, z] = b.monde(n.x, n.z); a.x = x; a.z = z; a.hy = n.e * b.hEtage; } }
          a.route = R.map((id) => { const n = b.noeuds[id] || { x: 0, z: 0, e: 0 }, [x, z] = b.monde(n.x, n.z); return { x, z, h: n.e * b.hEtage, n: id }; }); const [x, z] = b.monde(sp.x, sp.z); a.route.push({ x, z, h: (sp.e || 0) * b.hEtage, fin: true }); if (saut || !ouvert) { const f = a.route[a.route.length - 1]; a.x = f.x; a.z = f.z; a.hy = f.h; a.route = []; a.n = sp.n; }
        }
        const sp = a.spot, sol = b.relief ? b.dehors.position.y + 0.05 : 0.1; let marche = false; const v = 1.75 * (1 + Math.min(vitesse, 60) * 0.5) * (vitesse ? 1 : 0);
        if (a.route.length) { let reste = v * dt; while (reste > 0 && a.route.length) { const q = a.route[0], dx = q.x - a.x, dz = q.z - a.z, dh = q.h - (a.hy ?? 0), L = Math.hypot(dx, dz, dh); if (L <= reste) { a.x = q.x; a.z = q.z; a.hy = q.h; if (q.n) a.n = q.n; a.route.shift(); reste -= L; } else { a.x += dx / L * reste; a.z += dz / L * reste; a.hy = (a.hy ?? 0) + dh / L * reste; a.ry = ANGLE(a.ry, Math.atan2(dx, dz), Math.min(1, dt * 10)); reste = 0; marche = true; } } if (!a.route.length) a.n = sp.n; }
        if (marche) pose = 'marche';
        else if (sp.zone) { // match ou cours d'EPS : chacun court après le jeu
          if (!a.cz || this.tt > a.cz.t) a.cz = { x: mix(sp.zone[0], sp.zone[1], Math.random()), z: mix(sp.zone[2], sp.zone[3], Math.random()), t: this.tt + 1 + Math.random() * 1.6 }; const [x, z] = b.monde(a.cz.x, a.cz.z), dx = x - a.x, dz = z - a.z, L = Math.hypot(dx, dz); if (L > 0.3 && vitesse) { const k = Math.min(L, 3.6 * dt * Math.min(2, vitesse)); a.x += dx / L * k; a.z += dz / L * k; a.ry = ANGLE(a.ry, Math.atan2(dx, dz), Math.min(1, dt * 8)); pose = 'ballon'; } else pose = 'debout'; if (!joueur || a.p.principal) joueur = a;
        } else if (sp.boucle) { a.kb = ((a.kb ?? 10) + dt * 1.7 * Math.min(3, vitesse)) % sp.boucle.length; const i = Math.floor(a.kb), p = sp.boucle[i], q = sp.boucle[(i + 1) % sp.boucle.length], f = a.kb - i, [x, z] = b.monde(mix(p[0], q[0], f), mix(p[1], q[1], f)); a.ry = ANGLE(a.ry, Math.atan2(x - a.x, z - a.z), Math.min(1, dt * 8)); a.x = x; a.z = z; pose = vitesse ? 'course' : 'debout'; }
        else { pose = sp.pose; a.ry = saut ? sp.ry + b.ry : ANGLE(a.ry, sp.ry + b.ry, Math.min(1, dt * 9)); yb = sp.y || 0; if (pose === 'parler' && !act.avec) pose = 'tel'; if (pose === 'debout' && act.avec) pose = 'parler'; if (act.id === 'appel') pose = pose === 'couchetel' ? 'couchetel' : 'appel'; if (act.id === 'cuisiner') pose = 'cuisiner'; }
        const AC = { telephone: 'tel', appel: 'tel', verre: 'verre', lire: 'livre', reviser: 'stylo', biblio: 'stylo', cours: 'stylo', petitdej: 'fourchette', dejeuner: 'fourchette', cantine: 'fourchette', diner: 'fourchette', manger: 'fourchette' }; obj = marche ? null : sp.obj || (pose === 'tel' ? 'tel' : AC[act.id]) || null; if (act.id === 'cours' && estEPS(act.titre)) obj = null;
        a.y = sol + (a.hy || 0) + yb; a.e = Math.round((a.hy || 0) / b.hEtage); const dehors = EXT.has(Object.keys(b.spots).find((k) => b.spots[k].includes(sp)) || ''); vis = b.ouvert || dehors && (!b.cible || a.e === b.etage) || (b.interieur && b.k > 0.4 && a.e === b.etage); a.sortie = b.ouvert || dehors; a.dedans = vis ? null : s.lieu;
      }
      const tenue = ['salle', 'courir', 'foot', 'rando'].includes(act.id) || (act.id === 'cours' && estEPS(act.titre)) ? 'sport' : act.id === 'dormir' || (!s.pret && ['petitdej', 'reviser', 'telephone', 'sieste'].includes(act.id)) ? 'nuit' : 'ville'; if (tenue !== a.tenue) { a.tenue = tenue; a.av.vetir(a.p.apparence, tenue); }
      a.vis = vis; a.g.visible = vis; if (vis) { a.av.accessoire(obj); a.g.position.set(a.x, a.y, a.z); a.g.rotation.y = a.ry; a.av.poser(pose, this.tt, saut ? 1 : dt, vMar); if (saut) a.av._mel = 1; }
    }
    for (const a of this.m.values()) if (a.p.voiture && a.p.logement) { const b = sc.batiments.get(a.p.logement), x = sim.s.ag[a.id]; if (b?.auto && x) b.auto.visible = x.lieu === a.p.logement && !x.traj; }
    if (joueur?.vis) { this.balle.visible = true; const r = this.tt * 3; this.balle.position.set(joueur.x + Math.sin(joueur.ry) * (0.7 + Math.max(0, Math.sin(r)) * 1.1), 0.36, joueur.z + Math.cos(joueur.ry) * (0.7 + Math.max(0, Math.sin(r)) * 1.1)); this.balle.rotation.x = r * 2; }
  }
}
