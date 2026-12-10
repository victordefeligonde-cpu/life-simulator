// Démarrage et boucle principale.
import { universInitial } from './data/univers.js';
import { chargerPlan, placer } from './monde.js';
import { Partie } from './partie.js';
import { stock, pref } from './stockage.js';
import { Scene } from './world/scene.js';
import { Acteurs } from './world/acteurs.js';
import { Atelier } from './world/atelier.js';
import { Interface } from './ui/interface.js';
import { parti } from './ui/textes.js';

const $ = (s) => document.querySelector(s), BASE = 0.6; // minutes simulées par seconde à la vitesse x1
const attendre = () => new Promise((r) => setTimeout(r, 30));
const etape = async (k, t) => { $('#accueil .avance i').style.width = k + '%'; $('#accueil p').textContent = t; await attendre(); };

const PALIERS = [[2, 1, 1], [1.5, 1, 1], [1.5, 1, 0], [1.1, 0, 0], [0.75, 0, 0]]; // résolution, ombres, flou
class Jeu {
  constructor() { this.vitesse = pref.lire('vitesse', 2); this.lecture = true; this.suivi = null; this.options = { nuit: pref.lire('nuit', true), ambiance: pref.lire('ambiance', 'auto'), qualite: pref.lire('qualite', 'auto') }; this.vueMode = ''; }
  async demarrer() {
    await etape(6, 'On déplie la carte de Clermont-Ferrand'); this.plan = await this.obtenirPlan();
    await etape(34, 'On réveille tout le monde'); let d = await stock.lire('partie'), garde = null; if (d && (d.v !== 2 || !(d.u?.version >= 4))) { garde = d.u?.aFaire; d = null; await stock.effacer('mois'); } // partie trop ancienne : on garde ce qui a été saisi dans « Sa semaine »
    this.reprise = !!d;
    try { this.partie = d ? Partie.restaurer(d, this.plan) : null; } catch (e) { console.warn('Sauvegarde illisible, nouvelle partie', e); this.partie = null; } if (!this.partie) { const u = universInitial(); if (Array.isArray(garde)) u.aFaire = garde; this.partie = new Partie(placer(u, this.plan), this.plan); this.partie.nouvelle(); this.reprise = false; }
    await etape(52, 'On construit les immeubles un par un'); this.scene = new Scene($('#toile')); this.palier = Math.min(4, pref.lire('palier', 0)); this.qualite(this.options.qualite); this.scene.charger(this.partie.u, this.plan);
    await etape(86, 'On met le tram en route'); this.acteurs = new Acteurs(this.scene); this.acteurs.charger(this.partie.u); this.atelier = new Atelier(); this.ui = new Interface(this); this.brancher(); this.ui.tout();
    this.suivi = this.principal; this.ui.hud(); this.saut = true; this.scene.vueGlobale(true); this.scene.cam.d *= 1.5; this.scene.but.d *= 0.9; this.intro = 2.6; await etape(100, 'C\'est parti'); let der = performance.now(); const b = (t) => { requestAnimationFrame(b); const dt = Math.min(0.1, (t - der) / 1000); if (!document.hidden) this.surveiller(t - der); der = t; if (document.hidden) return; try { this.image(dt); } catch (e) { if (!this._err) { this._err = 1; console.error(e); } } }; requestAnimationFrame(b);
    setTimeout(() => $('#accueil').classList.add('off'), 350); setInterval(() => this.partie.sauver(), 9000); const s = () => this.partie.sauver(); addEventListener('pagehide', s); for (const g of ['gesturestart', 'gesturechange']) document.addEventListener(g, (e) => e.preventDefault(), { passive: false }); let perdu = 0; const T3 = $('#toile'); T3.addEventListener('webglcontextlost', () => { perdu = setTimeout(async () => { await this.partie.sauver(); location.reload(); }, 5000); }); T3.addEventListener('webglcontextrestored', () => clearTimeout(perdu)); document.addEventListener('visibilitychange', () => document.hidden && s());
  }
  async obtenirPlan() {
    for (;;) {
      try { return await chargerPlan(); }
      catch (e) { console.warn('Carte :', e); $('#accueil p').textContent = 'La carte n\'a pas pu se charger. Vérifie ta connexion.'; const c = $('#choix'); c.innerHTML = '<button class="btn plein">Réessayer</button>'; await new Promise((ok) => { c.firstChild.onclick = ok; }); c.innerHTML = ''; }
    }
  }
  get principal() { return this.partie.sim.principal; }
  brancher() {
    this.partie.ecoute = (k, v) => this.evenement(k, v);
    this.scene.surClic = (c) => { if (c.perso) this.suivre(c.perso); else if (c.lieu) this.visiter(c.lieu); };
    this.scene.surDeplacement = (t) => { if (t === 'pan' && this.suivi) { this.suivi = null; this.ui.hud(); } };
  }
  changerPartie(p) { this.partie = p; p.ecoute = (k, v) => this.evenement(k, v); this.scene.charger(p.u, this.plan); this.acteurs.charger(p.u); this.saut = true; this.suivi = this.principal; this.vueMode = ''; this.ui.tout(); p.sale = true; p.sauver(); }
  evenement(k, v) {
    if (['saut', 'nouvelle', 'direct'].includes(k)) { this.saut = true; this.vueMode = ''; }
    if (k === 'univers') { if (v?.lieux) this.scene.charger(this.partie.u, this.plan); this.acteurs.charger(this.partie.u); this.saut = true; this.vueMode = ''; if (this.suivi && !this.partie.u.personnages.some((p) => p.id === this.suivi)) this.suivi = this.principal; }
    if (k === 'fin' && this.partie.scenario === 'semaine') { this.ui.toast('La semaine est passée.', 'flag', () => this.ui.preparerSemaine()); this.lecture = false; }
    else if (k === 'fin') { this.ui.toast('Les 30 jours sont passés. Le rapport se calcule tout seul.', 'flask-conical'); this.resultat(false); }
    this.ui?.evenement(k, v);
  }
  // Un seul bouton : finit le mois, compare, cherche la meilleure routine et ouvre le rapport
  async resultat(ouvrir = true) { if (this.partie.calcul) return; this.ouvrirRapport = ouvrir; try { const r = await this.partie.toutCalculer(() => this.ui.calcul()); if (r) { if (this.ouvrirRapport) this.ui.ouvrir('rapport'); else this.ui.toast('Routine trouvée.', 'trophy', () => this.ui.ouvrir('rapport')); } } catch (e) { console.error(e); this.ui.toast('Le calcul a échoué. Relance-le depuis Simulation.', 'triangle-alert'); } this.ui.tout(); }
  // Joue en 3D la semaine optimale ; le mois en cours est mis de côté
  async vivreSemaine(lundi) {
    const P = this.partie, r = P.u.semaines?.[lundi]?.res; if (!r) return; if (P.scenario !== 'semaine') await stock.ecrire('mois', JSON.parse(JSON.stringify(P.donnees())));
    const u = { ...P.u, prevus: r.prevus, plan: true, routine: r.routine, evenements: P.u.evenements.map((e) => ({ ...e, actif: false })), reglages: { ...P.u.reglages, dateDebut: lundi, duree: 7, examensParSemaine: 0 }, personnages: P.u.personnages.map((p) => p.principal ? { ...p, habitudes: [] } : p) }, n = new Partie(u, this.plan);
    n.nouvelle({ strategie: 'perso', graine: 7, nom: 'semaine' }); this.lecture = true; this.changerPartie(n); this.ui.fermer(); this.ui.toast('C\'est parti pour sa meilleure semaine.', 'calendar-days');
  }
  async revenirAuMois() {
    const P = this.partie, d = await stock.lire('mois'); let n; if (d) { d.u.aFaire = P.u.aFaire; d.u.semaines = P.u.semaines; n = Partie.restaurer(d, this.plan); } else { n = new Partie(placer({ ...universInitial(), aFaire: P.u.aFaire, semaines: P.u.semaines }, this.plan), this.plan); n.nouvelle(); }
    this.changerPartie(n); await stock.effacer('mois'); this.ui.fermer();
  }
  suivre(id) { this.suivi = id; this.lieuVu = null; this.vueMode = ''; this.ui.hud(); }
  visiter(id, etage = 0) { this.suivi = null; this.lieuVu = id; const b = this.scene.batiments.get(id); if (!b) return; this.scene.ouvrirLieu(id, etage); this.sauterVers(b.l.x, b.l.z); this.scene.vueLieu(id, true); this.ui.hud(); }
  sauterVers(x, z) { const c = this.scene.cam.c; if (Math.hypot(c.x - x, c.z - z) > 5000) { c.set(x, 0, z); this.scene.cam.d = 60; } }
  global() { this.suivi = null; this.lieuVu = null; this.scene.ouvrirLieu(null); this.sauterVers(0, 0); this.scene.vueGlobale(); this.ui.hud(); }
  regler(v) { this.vitesse = v; this.lecture = true; pref.ecrire('vitesse', v); this.ui.hud(); }
  // Résolution, ombres, flou de l'interface ; en automatique, on descend d'un palier tant que l'image rame
  qualite(q) {
    const s = this.scene, [r, ombres, flou] = q === 'legere' ? [1, 0, 0] : q === 'max' ? [2, 1, 1] : PALIERS[this.palier || 0]; s.ratio = Math.min(devicePixelRatio || 1, r); document.documentElement.classList.toggle('leger', !flou);
    if (s.rendu.shadowMap.enabled !== !!ombres) { s.rendu.shadowMap.enabled = !!ombres; s.scene.traverse((o) => { if (o.material) for (const m of [o.material].flat()) m.needsUpdate = true; }); } s.redimensionner(); this._mes = null;
  }
  surveiller(ms) { // durée réelle entre deux images
    if (this.options.qualite !== 'auto' || this.intro > 0 && ms < 250 || this.partie.calcul || this.ui._semCours) { this._mes = null; return; } const m = (this._mes ||= { t: 0, n: 0 }); m.t += Math.min(ms, 1000); m.n++; if (m.t < 3000) return; const moy = m.t / m.n; this._mes = null;
    if (moy < 30 || this.palier >= PALIERS.length - 1) return; do this.palier++; while (this.palier < PALIERS.length - 1 && PALIERS[this.palier][0] >= (devicePixelRatio || 1) && PALIERS[this.palier][1] && PALIERS[this.palier][2]); pref.ecrire('palier', this.palier); this.qualite('auto');
  }

  cadence() {
    const P = this.partie, s = P.vue, a = s.s.ag[this.suivi || this.principal]; if (!this.lecture || P.calcul?.bloque) return 0; let c = this.vitesse * BASE; if (this.intro > 0) return 0; if (!a) return c;
    if (this.options.nuit && s.s.ag[this.principal].act.id === 'dormir') c = Math.max(c, 42);
    const loin = this.suivi && parti(s, this.suivi); if (loin) return Math.max(c, (loin.f - s.t) / 4, 20); // le temps passe vite jusqu'au retour
    if (this.suivi && a.traj) { const T = this.vitesse <= 2 ? 13 : this.vitesse <= 5 ? 8 : this.vitesse <= 10 ? 5 : 2.6; c = Math.max(c, (a.traj.f - a.traj.d) / T); } return c;
  }
  image(dt) {
    if (this.intro > 0) this.intro -= dt; const P = this.partie, cad = this.cadence(); P.avancer(cad * dt); const s = P.vue, tc = P.tc, vit = cad / BASE, h = (tc % 1440) / 60;
    this.acteurs.synchroniser(s, tc, dt, this.lecture ? Math.max(0.0001, Math.min(vit, 60)) : 0, this.saut, { cadence: cad || 0.6, suivi: this.suivi }); this.acteurs.figurants(s, tc, dt, this.lieuVu || (this.suivi && !s.s.ag[this.suivi]?.traj && s.s.ag[this.suivi]?.lieu) || null); const saut = this.saut; this.saut = false;
    let cible = null; const a = this.suivi && this.acteurs.m.get(this.suivi), ag = this.suivi && s.s.ag[this.suivi]; if (this.vueMode.startsWith('parti') !== !!this._parti) { this._parti = this.vueMode.startsWith('parti'); if (!this._parti && !this.surCarte) this.ui.voyage(null); }
    if (this.surCarte && a?.phase !== 'carte') { this.surCarte = false; this.scene.tracer([]); this.scene.reseauT2C.montrer(null); this.ui.voyage(null); } if (a && ag && this.intro <= 0) cible = this.camera(a, ag, s, saut);
    const lever = s.lever(Math.floor(tc / 1440)); this.scene.image(dt, { h, lever, meteo: s.s.meteo, jour: [0, 0, 0, 0, 0, 1, 2][s.js(Math.floor(tc / 1440))], rythme: this.lecture ? Math.min(2.4, 0.8 + this.vitesse * 0.06) : 0, suivi: cible }); this.ui.image(dt, tc, h, lever);
  }
  camera(a, ag, s, saut) {
    const sc = this.scene, r = this.scene.reseauT2C, loin = parti(s, a.id);
    // Hors de Clermont : pas de décor, la ville vue du ciel et un mot
    if (loin) { const k = 'parti' + loin.f; if (this.vueMode !== k) { this.vueMode = k; sc.ouvrirLieu(null); sc.tracer([]); r.montrer(null); this.sauterVers(0, 0); sc.viser(0, 0, 80, { d: 1500, pol: 1.02 }); this.ui.absence(a.id, loin, s); } return null; }
    if (a.phase === 'carte') {
      this.surCarte = true;      const k = 'carte' + ag.traj.d; if (this.vueMode !== k) { this.vueMode = k; sc.ouvrirLieu(null); const L = a.trajet.E.etapes.map((e) => [e, this.acteurs.piste(e)]).filter((x) => x[1]); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [, p] of L) for (const [x, z] of p.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } if (!L.length) { x0 = x1 = a.x; z0 = z1 = a.z; } this.sauterVers((x0 + x1) / 2, (z0 + z1) / 2); sc.viser((x0 + x1) / 2, 0, (z0 + z1) / 2 + 20, { d: Math.max(430, Math.min(4300, Math.hypot(x1 - x0, z1 - z0) * 1.75)), pol: 0.6 }); sc.tracer(L.map(([e, p]) => ({ pts: p.pts, c: e.m === 't2c' ? this.plan.lignes[e.l].c : '#ff7a45', l: e.m === 't2c' ? 13 : 7, y: 2.2, o: 0.95 }))); this.ui.voyage(a.trajet, s); }
      const e = a.trajet.el, el = e?.e; if (e?.m === 't2c') { const L = this.plan.lignes[el.l], A = L.arrets[el.i].s, B = L.arrets[el.j].s; r.montrer(L, A + (B - A) * a.u, B > A ? 1 : -1, Math.max(1, Math.min(5, sc.cam.d / 260))); } else r.montrer(null); this.ui.etapeVoyage(e); return null;
    }
    const b = ag.traj ? null : sc.batiments.get(ag.lieu), k = ag.traj ? 'rue' + a.phase : 'lieu' + ag.lieu + (b?.interieur && !a.sortieExt ? a.e : 0);
    if (this.vueMode !== k) { const avant = this.vueMode; this.vueMode = k; this.sauterVers(a.x, a.z); if (b) { const ext = b.ouvert || ['jardin', 'cour', 'eps'].some((t) => b.spots[t]?.includes(a.spot)); sc.ouvrirLieu(b.interieur && !ext ? ag.lieu : null, a.e); sc.but.d = (b.interieur && !ext ? Math.min(b.vue.dist, 17) : 19) * sc.facteur(); sc.but.pol = b.interieur && !ext ? 0.66 : 0.98; sc.but.az = sc.tour(b.ry + 0.45); } else { sc.ouvrirLieu(null); sc.but.d = 15 * sc.facteur(); sc.but.pol = 1.12; sc.but.az = sc.tour(a.ry + Math.PI * 0.82); } if (saut || avant === '') { sc.cam.c.set(a.x, a.y + 1, a.z); sc.cam.d = sc.but.d * 1.25; } }
    return { x: a.x, y: a.y + 0.95, z: a.z };
  }
}
const jeu = new Jeu(); globalThis.jeu = jeu;
jeu.demarrer().catch((e) => { console.error(e); $('#accueil p').textContent = /webgl/i.test(e.message) ? 'La 3D n\'est pas disponible dans ce navigateur. Essaie avec Safari ou Chrome à jour.' : location.protocol === 'file:' ? 'Ouvre ce site depuis une adresse web (GitHub Pages), pas en double-cliquant sur le fichier.' : 'Impossible de démarrer : ' + e.message; });
