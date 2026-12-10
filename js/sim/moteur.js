// Moteur de simulation : une horloge par pas de 5 minutes, des personnages
// autonomes, des besoins, des décisions pondérées et une vie sociale.
// Aucune dépendance au navigateur : il tourne aussi sous Node pour les tests.
import { Hasard, hacher, borne, hm, jourSemaine, dateDuJour, isoDate, agendaDu, de, que, liste, maj, copie, versHM, dureeTxt, virgule, ecartType } from '../util.js';
import { ReseauTable } from '../world/plan.js';
import { ACTIONS, SCORES, STRATEGIES, creneau, clause } from './actions.js';
import { bilanDuJour } from './bilan.js';
import { LEVIERS, ORDRE, DEPART } from './leviers.js';
import { raconter, PAS_ANECDOTE } from './anecdotes.js';

export const PAS = 5;
export const estEPS = (t) => /^eps\b|sport|éducation physique/i.test(t || '');
// Selon l'âge : pas de sorties seul, pas de téléphone, et un couvre-feu
const PETIT = new Set(['dormir', 'sieste', 'preparer', 'petitdej', 'dejeuner', 'cantine', 'diner', 'grignoter', 'souffler', 'tele', 'famille', 'jardin', 'jouer', 'poissons', 'reviser']), PAS_ADO = new Set(['salle', 'verre', 'manger', 'cine', 'chezami', 'rando', 'shopping', 'biblio', 'dejdehors']);
const permis = (p, id) => !p.age || (p.age < 12 ? PETIT.has(id) : p.age < 15 ? !PAS_ADO.has(id) : true);
const couvreFeu = (p, libre) => !p.age || p.age >= 15 ? 0 : (p.age < 12 ? 20.5 : 21.75) + (libre ? 0.75 : 0);
const SANS_NOTE = /accompagnement|moral|^eps\b|vie de classe|méthodo|religieuse|devoir surveillé/i, SURVEILLE = /^ds\b|devoir surveillé/i;
const PARTAGE = new WeakMap(); // plan de rues réutilisé entre deux simulations du même univers
const ESSAIS_DECISION = 2;
const OPTIONS = Object.entries(ACTIONS).filter(([, d]) => !d.impose);
const deInf = (n) => /^[aeiouéè]/.test(n) ? `d'${n}` : `de ${n}`;
const cleRel = (a, b) => a < b ? a + '|' + b : b + '|' + a;
const METEO_MOIS = [0.36, 0.34, 0.33, 0.36, 0.4, 0.34, 0.28, 0.28, 0.3, 0.36, 0.38, 0.38];
const TEMP_MOIS = [[0, 8], [0, 9], [2, 13], [5, 16], [9, 20], [12, 24], [14, 27], [14, 27], [11, 22], [7, 17], [3, 11], [0, 8]];

export class Simulation {
  constructor(univers, opt = {}) {
    this.u = univers;
    this.muet = !!opt.muet;
    this.strategie = opt.strategie || 'auto';
    this.memo = opt.memo || new Map(); // choix déjà faits, pour rejouer l'historique à l'identique
    this.routine = opt.routine || (opt.strategie === 'perso' ? univers.routine : null) || null; // routine imposée (recherche de la meilleure routine)
    this.indexer();
    this.journal = [];
    this.fil = {};      // activités vécues, par personnage
    this.bilans = [];   // bilans quotidiens du personnage principal
    this.bilansTous = {};
    this._obl = new Map();
    if (opt.etat) { this.s = opt.etat; this.lierRelations(); this.brancherAuto(); } else this.initialiser(opt.graine ?? univers.reglages.graine, opt.modif || {});
  }
  preparer(u) {
    const parGenre = {}; for (const l of u.lieux) (parGenre[l.genre] ||= []).push(l);
    return { reseau: u.reseau || new ReseauTable(u.matrice || {}), dur: {}, parGenre, typ: {}, amis: {}, lieux: new Map(u.lieux.map((l) => [l.id, l])), pers: new Map(u.personnages.map((p) => [p.id, p])) };
  }
  brancherAuto() {
    if (!this.auto) return;
    this.s.auto ||= { R: { ...DEPART }, est: {}, essais: [], n: 0 };
    this.conduite[this.principal].R = this.s.auto.R;
  }
  lierRelations() {
    this._rels = [];
    for (const k in this.s.rel) {
      const i = k.indexOf('|'), a = k.slice(0, i), b = k.slice(i + 1), A = this.s.ag[a], B = this.s.ag[b];
      if (A && B) this._rels.push({ a, b, A, B, r: this.s.rel[k], fam: this.typeRel(a, b)?.type === 'famille' });
    }
  }

  indexer() {
    const u = this.u;
    if (!PARTAGE.get(u)) PARTAGE.set(u, this.preparer(u));
    const pre = PARTAGE.get(u);
    this.reseau = pre.reseau; this._dur = pre.dur; this.parGenre = pre.parGenre; this._typ = pre.typ; this._amis = pre.amis; this.lieux = pre.lieux; this.pers = pre.pers; this.options = OPTIONS;
    this.ids = u.personnages.map((p) => p.id);
    this.principal = (u.personnages.find((p) => p.principal) || u.personnages[0]).id;
    this.obj = {};
    for (const o of u.objectifs) if (o.actif) this.obj[o.indicateur] = o.cible;
    this.debut = u.reglages.dateDebut;
    const main = this.pers.get(this.principal);
    const st = STRATEGIES[this.strategie] || STRATEGIES.spontane;
    const R = this.routine || (this.strategie === 'perso' ? u.strategiePerso : st.R) || {};
    this.auto = this.strategie === 'auto' && !this.routine;
    this.conduite = {
      [this.principal]: this.auto ? { R: main.salle ? { ...DEPART, sport: main.salle } : DEPART, T: 3, disc: 0.85 } : { R, T: this.routine ? 3 : st.T, disc: this.routine ? 0.85 : st.disc ?? main.traits.discipline / 100 * 0.6 }
    };
    for (const p of u.personnages) this.conduite[p.id] ||= { R: {}, T: 5.5, disc: p.traits.discipline / 100 * 0.6 };
  }

  initialiser(graine, modif) {
    this.s = { t: 6 * 60, graine, rng: hacher(graine, 'decisions'), ag: {}, rel: {}, plans: [], num: 1, retard: 0, meteo: null, modif, annules: {} };
    for (const r of this.u.relations) this.s.rel[cleRel(r.a, r.b)] = { aff: r.aff, vu: -2 * 1440, min: 0, dep: r.aff, disc: -999 };
    for (const p of this.u.personnages) {
      const m = p.id === this.principal ? modif : {};
      const base = p.logement;
      this.s.ag[p.id] = {
        id: p.id, lieu: base, base, act: null, suite: null, traj: null,
        energie: m.energie ?? 62, sommeil: m.sommeil ?? 84, faim: 45, humeur: m.humeur ?? 62, forme: m.forme ?? p.forme ?? 50, motivation: m.motivation ?? 55, social: m.social ?? 55, stress: m.stress ?? 28,
        niveau: m.niveau ?? p.niveau ?? 12, devoirs: p.etudes ? 60 : 0, argent: m.argent ?? p.argent ?? 50, fatigue: 8, malade: 0,
        pret: false, petitdej: false, repasMidi: false, repasSoir: false, cuisine: false, reveil: 6 * 60, nuit: 0, qNuit: 1,
        etudeJour: 0, charge: 40, sportJour: 0, sortieJour: 0, insomnie: false, revisions: [], bonus: 0,
        couchers: [], coucherMoyen: p.adulte ? 23 : couvreFeu(p) || 23.4, hab: {}, fait: {}, sport: [], sorties: [], amis: [], exams: [], notes: [], extras: [], obs: [],
        sug: null, invite: -999, co: null, alarme: false, sejour: -30, jour: null, seche: 0, retards: 0
      };
      this.s.ag[p.id].jour = this.neuf();
    }
    for (const id of this.ids) {
      const a = this.s.ag[id];
      a.act = { id: 'dormir', lieu: a.lieu, d: 0, f: 6 * 60 + 30, r: null };
    }
    this.lierRelations(); this.brancherAuto();
    this.nouveauJour(true);
    for (const id of this.ids) { const a = this.s.ag[id]; a.act.f = this.heureReveil(a, this.pers.get(id), 360); a.nuit = a.act.f + 45; a.jour.coucher = couvreFeu(this.pers.get(id)) || 23.25; }
  }
  neuf() { return { cat: {}, e: 0, h: 0, s: 0, so: 0, n: 0, sommeil: 0, sport: 0, etude: 0, amis: 0, famille: 0, sortie: 0, sortieTard: 0, dep: 0, ecranTard: 0, petitdej: 0, dinerFam: 0, retard: 0, notes: [], coucher: null, lever: null, creneau: null, seche: 0, dm: 0, repos: null, qualite: 1, traine: 0 }; }

  // ── Accès pratiques ───────────────────────────────────────────────────────
  get t() { return this.s.t; }
  get jour() { return Math.floor(this.s.t / 1440); }
  js(jour = this.jour) { return jourSemaine(this.debut, jour); }
  nom(id) { return this.pers.get(id)?.nom ?? '?'; }
  lieu(id) { return this.lieux.get(id); }
  nomLieu(id) { return this.lieux.get(id)?.nom ?? 'ailleurs'; }
  rel(a, b) { return this.s.rel[cleRel(a, b)]; }
  typeRel(a, b) {
    const k = cleRel(a, b), m = (this._typ ||= {});
    return k in m ? m[k] : (m[k] = this.u.relations.find((r) => cleRel(r.a, r.b) === k));
  }
  ville(id) { return this.lieux.get(id)?.ville || 'clermont'; }
  alea() { const r = new Hasard(1); r.s = this.s.rng; const v = r.suivant(); this.s.rng = r.s; return v; }
  normal() { const r = new Hasard(1); r.s = this.s.rng; const v = r.normal(); this.s.rng = r.s; return v; }
  env(...k) { return new Hasard(hacher(this.s.graine, ...k)); } // hasard du monde, identique d'une stratégie à l'autre
  duree(a, b, m) { return this.reseau.duree(a, b, m); }
  // Moyen de transport : celui de la personne, sauf trajet décidé à l'avance (« le mercredi, bus »)
  modePour(p, vers, js) {
    if (js === undefined) { const h = this.s.t % 1440; if (h >= 30 && h < 300 && (p.transport === 't2c' || p.transport === 'bus')) return 'voiture'; js = this.js(); } // la nuit, plus de bus : on se fait ramener
    const x = p.trajets?.find((q) => q.vers === vers && q.jours.includes(js)); return x ? x.mode : p.transport;
  }
  trajet(a, b, p, js) {
    if (a === b) return 0;
    const n = this.s.t % 1440, mode = p.trajets?.length || n >= 30 && n < 300 ? this.modePour(p, b, js) : p.transport, m = this._dur, l = (m[mode] ||= {}), x = (l[a] ||= {});
    return (x[b] ??= this.reseau.duree(a, b, mode)) + this.s.retard;
  }
  // Temps à prévoir avant une obligation ; en covoiturage, c'est l'heure de départ convenue qui compte
  avant(lieu, o, p, js) { return o.cov && lieu === o.cov.de && this.s.t <= o.cov.dep ? o.d - o.cov.dep : this.trajet(lieu, o.lieu, p, js); }
  noter(type, qui, txt, lieu, imp = 1, avec = []) {
    if (this.muet) return;
    this.journal.push({ i: this.s.num++, t: this.s.t, type, qui, txt, lieu, imp, avec });
  }
  proches(id) {
    const r = [];
    for (const k in this.s.rel) { const [a, b] = k.split('|'); if (a === id) r.push(b); else if (b === id) r.push(a); }
    return r;
  }
  amisDe(id) {
    return (this._amis[id] ||= this.u.relations.filter((r) => (r.a === id || r.b === id) && r.type !== 'famille').map((r) => r.a === id ? r.b : r.a));
  }

  // ── Temps ─────────────────────────────────────────────────────────────────
  avancer(min) { const fin = this.s.t + min; while (this.s.t < fin) this.pas(); }
  pas() {
    this.s.t += PAS;
    if (this.s.t % 1440 === 0) { this.finJour(); this.nouveauJour(false); }
    this.evenementsDuMoment();
    for (const id of this.ids) this.vivre(this.s.ag[id], this.pers.get(id));
    this.gererPlans();
    for (const id of this.ids) {
      const a = this.s.ag[id];
      if (this.s.t >= a.act.f) this.terminer(a, this.pers.get(id));
    }
    this.croisements();
    if (this.s.t % PAS_ANECDOTE === 0) raconter(this);
  }

  nouveauJour(premier) {
    const s = this.s, j = this.jour, js = this.js(j), d = dateDuJour(this.debut, j), iso = isoDate(d);
    const r = this.env('meteo', j), mois = d.getMonth();
    const mode = s.modif.meteo || this.u.reglages.meteo;
    const p = mode === 'soleil' ? 0 : mode === 'pluie' ? 0.8 : METEO_MOIS[mois];
    const x = r.suivant(), [tmin, tmax] = TEMP_MOIS[mois], e = r.entre(-3, 3);
    const pd = r.entier(7, 18);
    s.meteo = {
      type: x < p ? 'pluie' : x < p + (mode === 'soleil' ? 0.15 : 0.3) ? 'nuages' : 'soleil',
      pluie: x < p ? [pd, Math.min(24, pd + r.entier(3, 9))] : null, min: Math.round(tmin + e), max: Math.round(tmax + e + (x < p ? -2 : 1.5))
    };
    s.retard = 0; s.annules = {}; s.match = this.env('match', j).chance(js === 1 || js === 2 ? 0.45 : js === 6 ? 0.5 : 0.08);
    s.vacances = this.u.reglages.vacances.some((v) => iso >= v.debut && iso <= v.fin);
    // événements tirés au sort pour la journée
    s.evts = [];
    for (const ev of this.u.evenements) {
      if (!ev.actif) continue;
      const re = this.env('evt', ev.id, j);
      const ok = (!ev.mois || ev.mois.includes(mois + 1)) && (ev.quand === 'tous' || (ev.quand === 'vendredi' ? js === 4 : ev.quand === 'semaine' ? js < 5 && !s.vacances : js >= 5));
      if (ev.jours?.length && !ev.jours.includes(js)) continue;
      if (ok && re.chance(ev.proba / 100)) {
        const [h1, h2] = ev.special === 'annuleCours' || ev.special === 'retard' ? [6, 7] : ev.special === 'insomnie' ? [20, 21] : ev.heures ? ev.heures.map((v) => hm(v) / 60) : ev.special === 'controle' ? [9, 11] : [9, 19];
        s.evts.push({ id: ev.id, t: j * 1440 + Math.max(premier ? 420 : 0, Math.round(re.entre(h1, h2) * 12) * 5) });
      }
    }
    for (const p of this.u.personnages) {
      const a = s.ag[p.id];
      if (js === 0 || premier) {
        if (!premier) { const ap = (p.id === this.principal ? s.modif.argentPoche : null) ?? p.argentPoche ?? 0; a.argent += ap; if (ap && p.id === this.principal) this.noter('argent', p.id, `${p.nom} reçoit ${ap} € d'argent de poche.`, a.lieu); }
        this.programmerControles(a, p, j - js);
      }
      // charge mentale : moyenne glissante du travail personnel
      if (!premier) a.charge = a.charge * 0.82 + a.etudeJour * 0.18;
      a.jour = this.neuf();
      Object.assign(a, { etudeJour: 0, sportJour: 0, sortieJour: 0, repasMidi: false, repasSoir: false, cuisine: false });
      if (a.malade > 0 && !premier) a.malade--;
      for (const k in a.hab) { a.hab[k] *= 0.978; if (a.hab[k] < 2) delete a.hab[k]; }
      a.sport = a.sport.filter((x) => x > s.t - 7 * 1440); a.sorties = a.sorties.filter((x) => x > s.t - 7 * 1440); a.revisions = a.revisions.filter((x) => x[0] > j - 4);
      a.obs = copie(this.obligations(a, p, j));
    }
    // l'amitié s'étiole doucement sans contact
    if (this.auto && !this.muet) this.apprendre();
    for (const k in s.rel) { const r = s.rel[k], jours = (s.t - r.vu) / 1440; if (jours > 4) r.aff = Math.max(5, r.aff - 0.12 * Math.min(4, jours / 4)); }
  }

  programmerControles(a, p, lundi) {
    if (!p.etudes || p.age && p.age < 11) return;
    const nb = this.s.modif.examensParSemaine ?? this.u.reglages.examensParSemaine, r = this.env('controles', p.id, lundi), jourK = [0, 1, 2, 3, 4].map((k) => agendaDu(this.u, p, isoDate(dateDuJour(this.debut, lundi + k))).filter((c) => c.type === 'cours'));
    const jours = [1, 2, 3, 4].filter((k) => p.agenda.some((c) => c.j === k && c.type === 'cours'));
    a.exams = a.exams.filter((e) => e.j >= this.jour);
    // contrôles saisis dans « Sa semaine »
    if (p.id === this.principal) for (const x of this.u.aFaire || []) if (x.type === 'controle') for (let k = 0; k < 7; k++) if (isoDate(dateDuJour(this.debut, lundi + k)) === x.date) { const b = p.agenda.filter((c) => c.j === this.js(lundi + k) && c.type === 'cours'), q = b.find((c) => c.titre === x.matiere) || b[0]; if (q) a.exams.push({ j: lundi + k, titre: x.matiere || x.titre, h: hm(q.h1) }); }
    // les devoirs surveillés ont leur créneau : le contrôle de la semaine tombe là
    const ds = jourK.flat().find((c) => SURVEILLE.test(c.titre)), M = ds && nb ? jourK.flat().filter((c) => !SANS_NOTE.test(c.titre)) : [];
    if (M.length) { a.exams.push({ j: lundi + ds.j, titre: M[Math.floor(r.suivant() * M.length)].titre, h: hm(ds.h1) }); if (jours.includes(ds.j)) jours.splice(jours.indexOf(ds.j), 1); }
    for (let i = M.length ? 1 : 0; i < nb && jours.length; i++) {
      const k = jours.splice(Math.floor(r.suivant() * jours.length), 1)[0];
      const blocs = jourK[k].filter((c) => !SANS_NOTE.test(c.titre)); if (!blocs.length) continue;
      const b = blocs[Math.floor(r.suivant() * blocs.length)];
      a.exams.push({ j: lundi + k, titre: b.titre, h: hm(b.h1) });
    }
  }

  obligations(a, p, j) {
    const malade = a.malade - (j - this.jour), k = a.id + '|' + j + '|' + (malade > 1 ? 1 : 0) + '|' + a.extras.length;
    let o = this._obl.get(k);
    if (!o) { if (this._obl.size > 400) this._obl.clear(); this._obl.set(k, o = this.calculerObligations(a, p, j, malade > 1)); }
    return o;
  }
  calculerObligations(a, p, j, malade) {
    const js = this.js(j), obs = [];
    const iso = isoDate(dateDuJour(this.debut, j));
    const vac = this.u.reglages.vacances.some((v) => iso >= v.debut && iso <= v.fin);
    for (const c of agendaDu(this.u, p, iso)) {
      if (!this.lieux.has(c.lieu)) continue;
      const d = j * 1440 + hm(c.h1), f = j * 1440 + hm(c.h2);
      if (f <= d) continue;
      if (malade && c.type !== 'autre') continue;
      obs.push({ d, f, lieu: c.lieu, type: c.type, titre: c.titre, spe: !!c.spe, action: c.action || null, ...(c.provisoire ? { flou: 1 } : {}) });
    }
    for (const x of a.extras) if (x.j === j) obs.push(x.ob);
    // Ce qui a été prévu à la main pour cette date : sorties, rendez-vous, séances du planning optimal
    for (const x of this.u.prevus || []) {
      if (!(x.qui || [this.principal]).includes(p.id) || !this.lieux.has(x.lieu)) continue; const j0 = x.date === iso ? j : x.f > 1440 || x.saisi ? Math.round((dateDuJour(x.date, 0) - dateDuJour(this.debut, 0)) / 864e5) : -1, f = j0 * 1440 + x.f; let d = j0 * 1440 + x.d;
      // un invité qui a cours ou qui travaille arrive après, ou ne vient pas ; un départ, lui, se fait tous ensemble
      if (x.saisi && p.id !== this.principal && x.action !== 'absent') { const g = obs.filter((o) => !o.prevu && !o.flou && (o.type === 'cours' || o.type === 'travail') && Math.min(f, o.f) > Math.max(d, o.d)); if (g.length) { d = Math.ceil(Math.max(...g.map((o) => o.f + this.trajet(o.lieu, x.lieu, p, js))) / 5) * 5; if (f - d < 30) continue; } }
      // un événement saisi passe avant les cours et le travail qu'il recouvre
      if (x.saisi) for (let i = obs.length - 1; i >= 0; i--) if (!obs[i].prevu && Math.min(f, obs[i].f) - Math.max(d, obs[i].d) >= 15) { if (d > obs[i].d + 30 && f >= obs[i].f) obs[i].f = d - 5; else obs.splice(i, 1); }
      if (j0 === j) obs.push({ d, f, lieu: x.lieu, type: 'autre', titre: x.titre, spe: false, action: x.action, prevu: x.id });
    }
    obs.sort((x, y) => x.d - y.d);
    for (const c of this.u.covoiturages || []) if (c.actif && !vac && (c.conducteur === p.id || c.passagers.includes(p.id)) && this.pers.get(c.pour) && agendaDu(this.u, this.pers.get(c.pour), iso).some((x) => x.type === 'cours' && x.h1 === c.debut)) {
      const o = obs.find((x) => x.type === 'cours' || x.type === 'travail'), dep = j * 1440 + hm(c.depart), arr = j * 1440 + hm(c.arrivee); if (o && o.d >= arr && o.d - dep <= 120) o.cov = { id: c.id, de: p.logement, dep, arr };
    }
    return obs;
  }
  // Première obligation à venir (cours, rendez-vous, voyage)
  prochaine(a) {
    const t = this.s.t;
    let best = null;
    for (const o of a.obs) if (o.f > t + 5 && !o.fait && (!best || o.d < best.d)) best = o;
    for (const pl of this.s.plans) if (pl.f > t + 10 && pl.qui.includes(a.id) && !pl.fini && (!best || pl.d < best.d)) best = { d: pl.d, f: pl.f, lieu: pl.lieu, type: 'plan', plan: pl.id, titre: pl.titre };
    return best;
  }
  premierCours(a, p, j) {
    const o = this.obligations(a, p, j).filter((x) => x.type !== 'voyage' && (!x.prevu || x.d - j * 1440 < 600))[0];
    return o ? (o.d - j * 1440) / 60 : null;
  }

  // ── Physiologie ───────────────────────────────────────────────────────────
  qualiteNuit(a, p) {
    let q = 1;
    if (a.stress > 55) q -= (a.stress - 55) * 0.004;
    if (a.insomnie) q -= 0.28;
    const ds = a.sport.length ? this.s.t - a.sport[a.sport.length - 1] : 9999;
    if (ds < 120) q -= 0.09; else if (a.sportJour) q += 0.04;
    if (a.couchers.length > 3) q -= Math.min(0.14, Math.max(0, ecartType(a.couchers.slice(-7)) - 0.4) * 0.12);
    const h = (this.s.t % 1440) / 60, hc = h < 12 ? h + 24 : h;
    if (hc > 24.5) q -= Math.min(0.14, (hc - 24.5) * 0.05);
    return borne(q, 0.5, 1.06);
  }
  vivre(a, p) {
    const dt = PAS / 60, t = this.s.t, h = (t % 1440) / 60, act = a.act, D = ACTIONS[act.id] || ACTIONS.souffler, eff = D.eff, j = a.jour;
    const dort = act.id === 'dormir' || act.id === 'sieste', loinLongtemps = act.id === 'absent' && act.f - act.d > 14 * 60;
    if (dort) {
      const gain = 4.2 * (24 - p.besoinSommeil) / p.besoinSommeil * (act.id === 'dormir' ? a.qNuit : 0.8);
      a.sommeil = borne(a.sommeil + gain * dt);
      a.energie = borne(a.energie + (act.id === 'sieste' ? eff.e : (Math.min(100, 22 + 0.82 * a.sommeil) - a.energie) * 0.3) * dt);
      a.faim = borne(a.faim - 2.6 * dt); a.stress = borne(a.stress - 1.6 * dt);
      if (act.id === 'dormir') a.nuit += PAS;
    } else {
      const circ = h > 13 && h < 15.5 ? -6 : (h > 9.5 && h < 12.5) || (h > 16 && h < 19.5) ? 4 : h > 23 || h < 6 ? -8 : 0;
      const cible = 26 + 0.66 * a.sommeil + 0.2 * (a.forme - 18) - 0.24 * a.fatigue - 0.08 * Math.max(0, a.charge - 68) - 0.12 * Math.max(0, a.stress - 45) + 0.12 * (a.faim - 50) + circ - (a.malade ? 16 : 0);
      a.energie = borne(a.energie + ((cible - a.energie) * 0.2 + (eff.e || 0)) * dt);
      a.sommeil = borne(a.sommeil - 4.2 * dt);
      a.faim = borne(a.faim - (6.5 + (eff.f ? -eff.f : 0)) * dt);
      const seul = !act.avec && act.id !== 'soiree' && act.id !== 'absent';
      a.social = borne(a.social + ((eff.so || 0) * (seul && (eff.so || 0) > 6 ? 0.3 : 1) * Math.max(0.04, 1.05 - a.social / 98) - 2.3) * dt);
      const chStress = 24 + Math.min(36, a.devoirs * 0.13) + (this.controleDans(a) <= 1 ? 13 : 0) + Math.max(0, 45 - a.sommeil) * 0.35 + (a.argent < 10 ? 8 : 0) + Math.max(0, a.charge - 62) * 0.3;
      a.stress = borne(a.stress + ((chStress - a.stress) * 0.11 + ((eff.s || 0) < 0 ? eff.s * Math.min(1.2, a.stress / 48) : (eff.s || 0))) * dt);
      j.e += a.energie; j.h += a.humeur; j.s += a.stress; j.so += a.social; j.n++;
    }
    // Parti plusieurs jours : il mange et dort là-bas
    if (loinLongtemps) { a.faim = borne(a.faim + (72 - a.faim) * 0.4 * dt); if (h < 8) { a.sommeil = borne(a.sommeil + (85 - a.sommeil) * 0.25 * dt + 4.2 * dt); a.energie = borne(a.energie + (78 - a.energie) * 0.3 * dt); j.sommeil += PAS; } Object.assign(a, { repasMidi: true, repasSoir: true }); }
    const chHumeur = 50 + 0.2 * (a.energie - 50) + 0.14 * (a.sommeil - 55) + 0.2 * (a.social - 50) - 0.3 * (a.stress - 32) + 0.1 * (a.faim - 50) + 0.16 * (a.forme - 50) + a.bonus - Math.max(0, a.charge - 68) * 0.16;
    a.humeur = borne(a.humeur + ((chHumeur - a.humeur) * 0.17 + (dort ? 0 : (eff.h || 0) > 0 ? eff.h * borne(1.35 - a.humeur / 72, 0.06, 1.1) : (eff.h || 0))) * dt);
    a.bonus *= 0.994;
    const chMotiv = 34 + 0.24 * a.energie + 0.24 * a.humeur + 0.1 * (a.sommeil - 50) - 0.12 * (a.stress - 30) - Math.max(0, a.charge - 68) * 0.16;
    a.motivation = borne(a.motivation + (chMotiv - a.motivation) * 0.1 * dt);
    a.fatigue = borne(a.fatigue - (dort ? 1.9 : 1.05) * dt);
    a.forme = borne(a.forme - 0.034 * dt);
    const cat = D.cat;
    j.cat[cat] = (j.cat[cat] || 0) + PAS;
    if (act.avec && !dort && act.id !== 'cours') {
      for (const b of act.avec) {
        const r = this.rel(a.id, b);
        if (r && a.id < b) { r.aff = borne(r.aff + 0.9 * dt * (1.04 - r.aff / 100) * (this.s.ag[b].humeur + a.humeur > 90 ? 1 : 0.3)); r.min += PAS; r.vu = t; }
      }
    }
  }
  controleDans(a) { let m = 99; const j = this.jour; for (const e of a.exams) if (!e.fait && e.j >= j) m = Math.min(m, e.j - j); return m; }

  // ── Cycle d'activité ──────────────────────────────────────────────────────
  commencer(a, p, act) {
    act = a.act = { id: act.id, lieu: act.lieu, d: this.s.t, f: act.f, r: act.r || null, titre: act.titre, plan: act.plan || null, spe: !!act.spe, avec: null, ami: act.ami || null, panne: false, base: act.base || null, prevu: act.prevu || null };
    a.traj = null;
    if (act.f <= act.d) act.f = act.d + PAS;
    const D = ACTIONS[act.id];
    if (act.id === 'dormir') {
      a.qNuit = this.qualiteNuit(a, p); a.nuit = 0; a.insomnie = false;
      const h = (this.s.t % 1440) / 60, hc = h < 12 ? h + 24 : h;
      a.co = hc; a.couchers.push(hc); if (a.couchers.length > 10) a.couchers.shift();
      a.coucherMoyen = a.coucherMoyen * 0.8 + hc * 0.2;
      act.f = this.heureReveil(a, p, null);
      for (const o of a.obs) if (o.d < this.s.t) o.fait = true;
    }
    if (D.payant) {
      const l = this.lieux.get(act.lieu), c = D.coutFixe ?? l?.prix ?? 0;
      if (c) { a.argent = Math.max(0, a.argent - c); a.jour.dep += c; }
    }
    if (act.id === 'dejdehors' && p.midi) a.argent = Math.max(0, a.argent - p.midi.prix); // déjà viré le matin : ça ne compte pas dans ses dépenses
    this.groupes(act.lieu);
    if (p.id === this.principal && !this.muet) this.noter(D.cat === 'cours' ? 'cours' : D.cat, p.id, this.phraseDebut(a, p, act), act.lieu, act.r ? 2 : 1, act.avec || []);
  }
  // Les jours de voiture, toute la maison se lève ensemble : pas de panne de réveil
  reveille(a) { return a.obs.some((o) => o.cov && !o.fait); }
  // Recalcule qui est avec qui dans un lieu
  groupes(lieu) {
    if (!lieu) return;
    const la = [];
    for (const id of this.ids) { const a = this.s.ag[id]; if (a.lieu === lieu && !a.traj) la.push(a); }
    for (const a of la) {
      let avec = null;
      const A = ACTIONS[a.act.id];
      for (const b of la) {
        if (a === b) continue;
        const memePlan = a.act.plan && a.act.plan === b.act.plan, B = ACTIONS[b.act.id];
        const memeSpot = A.spot === B.spot && A.spot !== 'lit' && A.spot !== 'douche' && A.spot !== 'bureau' && A.spot !== 'sport' && A.spot !== 'lit-assis' && A.spot !== 'poste' && this.rel(a.id, b.id);
        if (memePlan || (memeSpot && (A.spot !== 'classe' || a.act.spe === b.act.spe))) (avec ||= []).push(b.id);
      }
      a.act.avec = avec;
    }
  }
  heureReveil(a, p, dep) {
    const t = this.s.t, C = this.conduite[a.id];
    const gain = 4.2 * (24 - p.besoinSommeil) / p.besoinSommeil * a.qNuit;
    const jourReveil = (t % 1440) / 60 < 12 ? this.jour : this.jour + 1;
    let naturel = dep !== null ? this.jour * 1440 + 8.5 * 60 : t + Math.min(600, Math.max(p.besoinSommeil * 60 + 45, (93 - a.sommeil) / gain * 60));
    if (C.R.coucher && dep === null) naturel = Math.min(naturel, Math.max(t + p.besoinSommeil * 60, jourReveil * 1440 + 9.25 * 60));
    let alarme = null;
    for (const o of this.obligations(a, p, jourReveil)) { if (o.fait || o.d < t) continue; alarme = o.d - this.avant(a.lieu, o, p, this.js(jourReveil)) - 50; break; }
    for (const pl of this.s.plans) if (!pl.fini && pl.qui.includes(a.id) && pl.d > t) alarme = Math.min(alarme ?? 1e9, pl.d - this.trajet(a.lieu, pl.lieu, p) - 50);
    let f = alarme !== null ? Math.min(naturel, alarme) : naturel;
    a.alarme = alarme !== null && alarme <= naturel;
    return Math.max(t + (dep !== null ? 5 : 60), Math.round(f / PAS) * PAS);
  }

  terminer(a, p) {
    const act = a.act, D = ACTIONS[act.id], t = this.s.t, dureeMin = t - act.d;
    if (act.id === 'trajet') return this.arriver(a, p);
    if (act.id === 'dormir') {
      // panne de réveil : plus probable quand la dette de sommeil est forte
      if (a.alarme && !act.panne && !this.reveille(a) && this.alea() < (0.012 + Math.max(0, 82 - a.sommeil) * 0.0035) * (1.3 - this.conduite[a.id].disc)) {
        act.panne = true; act.f = t + 20 + Math.floor(this.alea() * 5) * PAS; a.alarme = false;
        if (a.id === this.principal) this.noter('imprevu', a.id, `Panne de réveil : ${p.nom} n'a pas entendu son alarme.`, a.lieu, 3);
        return;
      }
      Object.assign(a, { reveil: t, pret: false, petitdej: false });
      a.jour.sommeil = a.nuit; a.jour.lever = (t % 1440) / 60; a.jour.coucher = a.co ?? null; a.jour.repos = a.sommeil; a.jour.qualite = a.qNuit;
      if (a.id === this.principal) this.noter('sommeil', a.id, `${p.nom} se réveille après ${dureeTxt(a.nuit)} de sommeil${a.qNuit < 0.85 ? ', mais la nuit a été agitée' : ''}.`, a.lieu, 2);
    } else this.consequences(a, p, act, D, dureeMin);
    this.enregistrer(a, act);
    a.act.avec = null;
    this.decider(a, p);
  }
  enregistrer(a, act) {
    if (this.muet) return;
    (this.fil[a.id] ||= []).push({ a: act.id, l: act.lieu, d: act.d, f: act.f && act.id === 'trajet' ? act.f : this.s.t, av: act.avec || undefined, ti: act.titre, m: act.m, pr: act.prevu || undefined });
  }

  consequences(a, p, act, D, min) {
    const h = min / 60, j = a.jour, t = this.s.t, hFin = (t % 1440) / 60;
    if (D.repas) {
      a.faim = borne(a.faim + D.repas);
      const hd = (act.d % 1440) / 60;
      if (act.id === 'petitdej') { a.petitdej = true; j.petitdej = 1; }
      else if (act.id === 'grignoter') { /* un en-cas ne remplace pas un repas */ } else if (hd >= 10.9 && hd < 15) a.repasMidi = true; else if (hd >= 18) a.repasSoir = true;
      if (act.id === 'diner' && act.avec) j.dinerFam = 1;
    }
    if (act.id === 'preparer') a.pret = true;
    if (act.id === 'cuisiner') a.cuisine = true;
    if (D.sport) {
      // gain décroissant si les muscles n'ont pas récupéré, rendement selon l'énergie et l'affluence
      const cr = creneau((act.d % 1440) / 60), foule = cr === 'apres-cours' && act.id === 'salle' && this.js() < 5 ? 0.94 : 1;
      const rendement = borne(0.45 + a.energie / 110, 0.4, 1.1) * foule * (hFin < 10.5 ? 0.92 : 1);
      a.forme = borne(a.forme + 2.9 * h * D.sport * rendement * Math.max(0.05, 1 - a.fatigue / 85) * (1 - (a.forme / 100) ** 2));
      const av = a.fatigue; a.fatigue = borne(a.fatigue + 33 * h * D.sport);
      a.sport.push(t); a.sportJour++; j.sport += min; j.creneau = cr; a.bonus += 3.5;
      if (av > 62 && this.alea() < 0.12 + (av - 62) * 0.008) {
        a.bonus -= 9; a.fatigue = borne(a.fatigue + 22); a.energie = borne(a.energie - 10);
        if (a.id === this.principal) this.noter('imprevu', a.id, `${p.nom} a trop forcé : petite douleur musculaire, il faudra quelques jours de repos.`, act.lieu, 3);
      }
    }
    if (D.etude) {
      const prod = borne(0.3 + a.energie * 0.005 + a.motivation * 0.003 - Math.max(0, a.etudeJour - 100) * 0.003, 0.15, 1.1) * D.etude;
      a.devoirs = Math.max(0, a.devoirs - min * prod * 1.1); a.etudeJour += min; j.etude += min;
      a.niveau = borne(a.niveau + 0.034 * h * prod * (1 - a.niveau / 24), 0, 20);
      a.revisions.push([this.jour, min * prod]);
    }
    if (act.id === 'cours') {
      const att = borne(0.18 + a.energie * 0.0048 + a.sommeil * 0.0022 + a.motivation * 0.002 - Math.max(0, a.stress - 50) * 0.004, 0.1, 1);
      a.niveau = borne(a.niveau + (att - 0.68) * 0.035 * h, 0, 20);
      if (estEPS(act.titre)) { a.forme = borne(a.forme + 0.7 * h); a.fatigue = borne(a.fatigue + 9 * h); a.stress = borne(a.stress - 5 * h); a.bonus += 1; }
      else a.devoirs += h * (SANS_NOTE.test(act.titre) ? 4 : 17);
      this.passerControle(a, p, act);
      if (a.devoirs > 240 && !(this.u.plan && a.id === this.principal) && this.alea() < 0.2) { a.devoirs -= 60; a.niveau -= 0.12; a.stress = borne(a.stress + 7); j.dm++; if (a.id === this.principal) this.noter('ecole', a.id, `${p.nom} n'a pas rendu un devoir à temps.`, act.lieu, 3); }
    }
    if (D.cat === 'amis' || D.groupe) {
      const av = (act.avec || []).filter((b) => this.typeRel(a.id, b)?.type !== 'famille');
      if (av.length || act.id === 'appel') { j.amis += min; a.amis.push([this.jour, min]); if (a.amis.length > 40) a.amis.shift(); }
    }
    if (act.id === 'famille' || act.id === 'diner' || act.id === 'tele') if (act.avec) j.famille += min;
    if (D.sortie) { a.sorties.push(t); a.sortieJour++; j.sortie++; if ((hFin > 21.2 || hFin < 5) && this.premierCours(a, p, hFin < 5 ? this.jour : this.jour + 1) !== null) j.sortieTard = 1; }
    if (D.ecran && (hFin > 23 || hFin < 4)) j.ecranTard = 1;
    if (act.id === 'shopping' || act.id === 'cine' || act.id === 'verre') a.bonus += 1;
    if (act.id === 'rando') a.bonus += 4;
    if (act.id === 'projet') a.motivation = borne(a.motivation + 2.5 * h);
    if (act.id === 'absent' && /\bski\b|rando|scout|routier/i.test(act.titre || '')) { a.fatigue = borne(a.fatigue + 28); a.forme = borne(a.forme + 1.2); a.sport.push(t); a.bonus += 4; } // une journée dehors, ça compte comme du sport
    a.fait[act.id] = t;
    // renforcement des habitudes
    if (!D.impose && !['souffler', 'preparer', 'grignoter'].includes(act.id)) {
      const k = act.id + '|' + creneau((act.d % 1440) / 60) + '|' + (this.js() >= 5 ? 'we' : 'sem');
      a.hab[k] = borne((a.hab[k] || 0) + 10 * (1 - (a.hab[k] || 0) / 100) * borne(a.humeur / 60, 0.5, 1.4));
    }
  }

  passerControle(a, p, act) {
    const e = a.exams.find((x) => !x.fait && x.j === this.jour && x.h + this.jour * 1440 <= this.s.t);
    if (!e) return;
    e.fait = true;
    const r = this.env('note', a.id, e.j, e.h);
    const rev = a.revisions.reduce((s, x) => s + x[1] * (this.jour - x[0] <= 3 ? 1 : 0), 0);
    const note = borne(a.niveau - 1.5 + Math.min(2.4, rev / 85) + (a.sommeil - 58) / 34 + (a.energie - 52) / 42 - Math.max(0, a.stress - 55) / 18 + r.normal() * 1.2, 2, 20);
    const n = Math.round(note * 2) / 2;
    a.notes.push([this.jour, n]); a.jour.notes.push(n);
    a.niveau = borne(a.niveau + (n - a.niveau) * 0.05, 0, 20);
    a.bonus += (n - 11.5) * 0.9; a.stress = borne(a.stress - 6);
    if (a.id === this.principal) this.noter('ecole', a.id, `Contrôle${/préciser/.test(e.titre) ? '' : ` (${e.titre})`} : ${p.nom} obtient ${virgule(n, n % 1 ? 1 : 0)}/20.${rev > 110 ? ' Les révisions ont payé.' : rev < 25 ? ' Il avait très peu révisé.' : ''}`, act.lieu, 3);
  }

  // ── Déplacements ──────────────────────────────────────────────────────────
  aller(a, p, lieu, act) {
    if (a.lieu === lieu) return this.commencer(a, p, act);
    const t = this.s.t, cov = act.cov && a.lieu === act.cov.de && t <= act.cov.dep ? this.u.covoiturages.find((c) => c.id === act.cov.id) : null;
    const d = cov ? act.cov.arr - t : this.trajet(a.lieu, lieu, p), vA = this.ville(a.lieu), vB = this.ville(lieu);
    a.traj = { de: a.lieu, vers: lieu, d: t, f: t + d, mode: cov ? 'voiture' : this.modePour(p, lieu), train: vA !== vB, retard: this.s.retard, cov: cov ? cov.id : null };
    if (a.traj.train) {
      if (!p.rentreWE) { a.argent = Math.max(0, a.argent - this.u.reglages.prixTrain); a.jour.dep += this.u.reglages.prixTrain; }
    }
    a.suite = act;
    const ancien = a.lieu;
    a.act = { id: 'trajet', lieu: null, d: t, f: t + d, r: act.r || null, titre: undefined, plan: null, spe: false, avec: null, ami: null, panne: false, base: null };
    this.groupes(ancien);
    if (cov) { const av = [cov.conducteur, ...cov.passagers].filter((x) => x !== a.id && this.s.ag[x] && !(this.s.ag[x].malade > 1)); a.act.avec = av; a.social = borne(a.social + 2); if (!this.muet && a.id === this.principal) this.noter('trajet', a.id, `${p.nom} part en ${cov.vehicule}${cov.conducteur === a.id ? '' : ` avec ${this.nom(cov.conducteur)}`}. Arrivée à ${cov.arrivee.replace(/^0/, '')}.`, lieu, 1, av); }
    else if (act.cov && !this.muet && a.id === this.principal) this.noter('imprevu', a.id, `${p.nom} a raté la voiture : il y va par ses propres moyens.`, lieu, 3);
    if (!cov && !this.muet && a.id === this.principal && act.id !== 'absent') this.noter('trajet', a.id, `${p.nom} part ${this.versLieu(lieu)}${a.traj.train ? ' en train' : ''} (${dureeTxt(d)}).`, lieu, 1);
  }
  arriver(a, p) {
    const act = a.suite, tr = a.traj;
    this.enregistrer(a, { id: 'trajet', lieu: tr.vers, d: tr.d, f: tr.cov ? tr.f : undefined, titre: undefined, avec: a.act.avec, m: tr.cov ? 'cov' : tr.mode });
    a.lieu = tr.vers; a.suite = null; a.traj = null;
    if (act.base) a.base = act.base;
    if (act.id === 'cours' || act.id === 'travail') {
      const r = this.s.t - act.debut;
      if (r > 5) { a.retards++; a.jour.retard = 1; a.stress = borne(a.stress + 4); a.niveau -= 0.015; if (a.id === this.principal) this.noter('imprevu', a.id, `${p.nom} arrive avec ${dureeTxt(r)} de retard.`, a.lieu, 3); }
    }
    if (act.f && act.duree) act.f = this.s.t + act.duree;
    if (act.f <= this.s.t + 5) act.f = this.s.t + 10;
    // rendez-vous à l'arrivée : on attend l'heure, mais le temps compte déjà
    this.commencer(a, p, act);
  }
  versLieu(id) { return 'vers ' + this.auLieu(id); }
  // Nom avec son article quand il en a un : « la place de la Victoire »
  auLieu(id) { const l = this.lieux.get(id); return !l ? 'ailleurs' : l.art ? l.art + l.nom[0].toLowerCase() + l.nom.slice(1) : l.nom; }

  // ── Décision ──────────────────────────────────────────────────────────────
  contexte(a, p) {
    const t = this.s.t, j = this.jour, js = this.js(j), h0 = (t % 1440) / 60, C = this.conduite[a.id], m = this.s.meteo;
    const pluie = m.pluie && h0 >= m.pluie[0] && h0 < m.pluie[1];
    const dem = this.premierCours(a, p, h0 < 5 ? j : j + 1);
    const ecole = p.etudes;
    const ob = this.prochaine(a);
    const proche = this.amiEloigne(a);
    const jl = this.lever(j);
    return {
      h: h0, js, t, R: C.R, disc: C.disc, T: C.T, ob, obj: a.id === this.principal ? this.obj : {},
      demain: dem, veilleCours: dem !== null, veilleWeekend: dem === null, vendredi: js === 4,
      weekend: js >= 5 || this.s.vacances, weekendDemain: dem === null, petit: couvreFeu(p, dem === null), dodo: couvreFeu(p, dem === null) || dem === null && C.R.coucherWE || C.R.coucher, semaine: !!this.u.plan && a.id === this.principal,
      sec: !pluie, beau: !pluie && m.type !== 'pluie' && m.max >= 9, nuit: h0 > jl[1] + 0.4 || h0 < jl[0] - 0.4, match: this.s.match && h0 > 20.3 && h0 < 22,
      controle: (() => { const c = this.controleDans(a); return c < 9 ? c : null; })(),
      depuisReveil: t - a.reveil, reveille: t - a.reveil > 60, enCoursIci: ecole ? a.lieu === ecole : this.lieux.get(a.lieu)?.genre === 'bureau',
      famillePresente: this.ids.some((b) => b !== a.id && this.s.ag[b].lieu === a.base && !this.s.ag[b].traj && this.s.ag[b].act.id !== 'dormir' && this.typeRel(a.id, b)?.type === 'famille'),
      joursSansSport: a.sport.length ? (t - a.sport[a.sport.length - 1]) / 1440 : 6, sport7: a.sport.filter((x) => x > t - 6.6 * 1440).length, sorties7: a.sorties.filter((x) => x > t - 6.6 * 1440).length,
      joursDepuis: (k) => a.fait[k] !== undefined ? (t - a.fait[k]) / 1440 : 14, ami: proche, libre: 0, prix: 0
    };
  }
  lever(j) {
    // lever et coucher du soleil approchés pour Clermont-Ferrand
    if (this._soleil?.j === j) return this._soleil.v;
    const d = dateDuJour(this.debut, j), n = Math.round((d - new Date(d.getFullYear(), 0, 1, 12)) / 864e5);
    const decl = 23.45 * Math.sin(2 * Math.PI * (284 + n) / 365) * Math.PI / 180, lat = 45.78 * Math.PI / 180;
    const ha = Math.acos(-Math.tan(lat) * Math.tan(decl)) * 12 / Math.PI;
    const ete = n > 86 && n < 300 ? 1 : 0, midi = 12.8 + ete;
    this._soleil = { j, v: [midi - ha, midi + ha] };
    return this._soleil.v;
  }
  amiEloigne(a) {
    let best = null;
    for (const b of this.amisDe(a.id)) {
      const r = this.rel(a.id, b), B = this.s.ag[b]; if (!r || !B || r.aff < 45) continue;
      if (['dormir', 'cours', 'trajet'].includes(B.act.id)) continue;
      const jours = (this.s.t - r.vu) / 1440; if (jours < 1.2) continue;
      const v = jours * r.aff; if (!best || v > best.v) best = { id: b, jours, aff: r.aff, v };
    }
    return best;
  }

  lieuxPour(a, p, id, D, c) {
    if (D.chezSoi) return [a.base];
    if (D.monEcole) return c.enCoursIci ? [a.lieu] : [];
    if (D.chezAmi) {
      const v = this.ville(a.lieu), l = [];
      for (const b of this.amisDe(a.id)) { const B = this.s.ag[b]; if (B && this.rel(a.id, b).aff > 50 && B.lieu === B.base && !B.traj && B.act.id !== 'dormir' && B.base !== a.base && this.ville(B.base) === v && !ACTIONS[B.act.id].impose) l.push(B.base); }
      return l.slice(0, 2);
    }
    const v = this.ville(a.lieu), h = (this.s.t % 1440) / 60, out = [];
    for (const g of D.genres) for (const l of this.parGenre[g] || []) {
      if ((l.ville || 'clermont') !== v) continue;
      const hh = h < 5 ? h + 24 : h;
      if (l.ouvert && (hh < l.ouvert[0] || hh > l.ouvert[1] - 0.75)) continue;
      out.push(l.id);
    }
    // à midi, on va au plus près
    if (D.midi) return out.sort((x, y) => this.trajet(a.lieu, x, p) - this.trajet(a.lieu, y, p)).slice(0, 1);
    return out;
  }

  decider(a, p) {
    if (this.lieux.get(a.lieu)?.genre === 'ailleurs') return this.aller(a, p, a.base, { id: 'arrivee', lieu: a.base, f: this.s.t + 20, duree: 15, r: null }); // de retour en ville
    const c = this.contexte(a, p), t = this.s.t, ob = c.ob;
    if (ob) {
      const tr = this.avant(a.lieu, ob, p), reste = ob.d - t - tr;
      // se préparer avant de sortir
      if (!a.pret && a.lieu === a.base && reste < 30) {
        if (reste >= 10) return this.commencer(a, p, { id: 'preparer', lieu: a.lieu, f: t + Math.min(20, Math.floor(reste / 5) * 5), r: null });
        a.pret = true;
      }
      if (reste <= (ob.cov && a.lieu === ob.cov.de || ob.prevu && a.lieu === ob.lieu ? 0 : 5)) return this.honorer(a, p, ob, c);
      if (reste < 15 && (ob.cov || ob.prevu)) return this.commencer(a, p, { id: a.lieu === a.base ? 'souffler' : 'pause', lieu: a.lieu, f: t + reste, r: null });
      c.libre = reste;
      if (reste < 35 && a.lieu === ob.lieu && (ob.type === 'cours' || ob.type === 'travail') && a.lieu !== a.base) return this.commencer(a, p, { id: 'pause', lieu: a.lieu, f: ob.d, r: null });
    } else c.libre = 24 * 60;

    // un enfant ne quitte pas l'école entre deux cours
    if (p.age && p.age < 12 && ob && ob.type === 'cours' && a.lieu === ob.lieu && a.lieu !== a.base && a.repasMidi) return this.commencer(a, p, { id: 'pause', lieu: a.lieu, f: ob.d, r: null });
    // 1. évaluer toutes les options
    const opts = [];
    for (const [id, D] of this.options) {
      if ((D.adulte && !p.adulte) || (D.jeune && p.adulte) || (D.eleve && !p.etudes) || !permis(p, id)) continue;
      if (D.groupe === 'requis' && !this.disponibles(a, p, D).length) continue;
      // Semaine planifiée : tout ce qui compte est déjà posé, il ne reste que le temps libre et les repas
      if (c.semaine && (id === 'reviser' || id === 'projet' || !D.chezSoi && !(D.repas && a.lieu !== a.base))) continue;
      for (const lieu of this.lieuxPour(a, p, id, D, c)) {
        const alle = this.trajet(a.lieu, lieu, p), ret = ob ? this.trajet(lieu, ob.lieu, p) : 0;
        if (!a.pret && lieu !== a.base && a.lieu === a.base) continue;
        const l = ob ? ob.d - t - alle - ret : 24 * 60;
        if (l < (id === 'dormir' ? 75 : D.dur[0])) continue; // même une nuit courte vaut mieux que rien
        c.libre = l; c.prix = this.lieux.get(lieu)?.prix || 0;
        const f = []; let score = 0;
        const F = (code, v) => { if (v) { f.push([code, v]); score += v; } };
        if (SCORES[id](a, p, c, F) === false) continue;
        if (alle > 5) F('trajet', -Math.min(alle, 70) * 0.2);
        const k = a.hab[id + '|' + creneau(c.h) + '|' + (c.js >= 5 ? 'we' : 'sem')];
        if (k) F('habitude', k * 0.13);
        for (const hb of p.habitudes) if (hb.action === id && (!hb.jours?.length || hb.jours.includes(c.js)) && Math.abs(hm(hb.heure) / 60 - c.h) < 1.4) F('habitude', hb.force * 0.28);
        if (a.sug && a.sug.action === id) F('suggestion', 48);
        if (c.libre > 90 && c.libre < 900 && score > 0 && D.dur[0] >= 45) f.push(['temps', 0.01]);
        opts.push({ id, lieu, score, f, alle, l });
      }
    }
    if (!opts.length) return this.commencer(a, p, { id: a.lieu === a.base ? 'souffler' : 'pause', lieu: a.lieu, f: t + (ob ? Math.max(5, Math.min(15, Math.floor((ob.d - t - this.avant(a.lieu, ob, p) - 5) / 5) * 5)) : 15), r: null });
    // 2. tirage pondéré : les bonnes options gagnent souvent, pas toujours
    let best = null;
    const essais = this.auto && !this.muet && a.id === this.principal ? this.essayer(a, p, opts) : null;
    if (this.force && a.id === this.principal) { const f = this.force; this.force = null; for (const o of opts) o.tir = o.id === f.id && o.lieu === f.lieu ? 1e6 : o.score; }
    else if (essais) for (const o of opts) o.tir = o.essai !== undefined ? 1e4 + o.essai : o.score;
    else for (const o of opts) { o.tir = o.score - c.T * 0.62 * Math.log(-Math.log(Math.max(1e-9, this.alea()))); }
    opts.sort((x, y) => y.tir - x.tir);
    for (const o of opts) {
      best = o;
      const D = ACTIONS[o.id];
      if (D.groupe === 'requis' || (D.groupe === 'possible' && this.alea() < p.traits.sociabilite / 100 * 0.75)) {
        const r = this.inviter(a, p, o, c, opts);
        if (r) return;
        if (D.groupe === 'requis') continue;
      }
      break;
    }
    this.lancer(a, p, best, c, opts);
  }

  // Pilote automatique : simule la suite pour chaque bonne option et note le résultat
  essayer(a, p, opts) {
    const cle = this.s.t, deja = this.memo.get(cle);
    const tri = [...opts].sort((x, y) => y.score - x.score);
    if (deja) { for (const o of opts) { const e = deja.find((x) => x[0] === o.id && x[1] === o.lieu); if (e) o.essai = e[2]; } return deja; }
    // choix évident (dîner affamé, coucher épuisé) : inutile de tester
    if (tri.length < 2 || tri[0].score - tri[1].score > 16) { this.memo.set(cle, [[tri[0].id, tri[0].lieu, 0]]); tri[0].essai = 0; return this.memo.get(cle); }
    const cand = tri.filter((o) => o.score > tri[0].score - 22).slice(0, 4), res = [];
    for (const o of cand) {
      let v = 0;
      for (let k = 0; k < ESSAIS_DECISION; k++) {
        const s = this.futur(this.s.auto.R, k); s.force = { id: o.id, lieu: o.lieu };
        s.decider(s.s.ag[a.id], p);
        const fin = (this.jour + 2) * 1440; while (s.s.t < fin) s.pas();
        v += this.valeur(s, a);
      }
      v = v / ESSAIS_DECISION + o.score * 0.035; // l'envie du moment départage les options proches
      o.essai = v; res.push([o.id, o.lieu, v]); this.s.auto.n += ESSAIS_DECISION;
    }
    this.memo.set(cle, res);
    return res;
  }
  // Note d'un futur simulé : les journées elles-mêmes, plus ce qu'elles laissent derrière elles
  // (forme, niveau scolaire, dette de sommeil, devoirs), qui compte encore après l'horizon simulé.
  valeur(f, a0) {
    const a = f.s.ag[this.principal], n = f.bilans.length, w = this.u.poids;
    let W = 0; for (const k in w) W += +w[k] || 0; W ||= 1;
    const durable = (a.forme - a0.forme) / 0.55 * w.forme * 16 + (a.niveau - a0.niveau) * 7.9 * w.ecole * 20 + (a.sommeil - a0.sommeil) * 0.5 * (w.sommeil + w.energie) * 1 - (a.devoirs - a0.devoirs) * 0.1 * w.ecole * 2 - (a.fatigue - a0.fatigue) * 0.2 * (w.energie + w.bienetre) * 1.5;
    return f.bilans.reduce((x, b) => x + b.score, 0) / n + durable / W / n;
  }
  // Copie silencieuse de l'instant présent, pour regarder ce qui se passerait
  futur(R, k = 0) {
    const etat = { ...this.s, auto: undefined, anec: null, ag: {}, rel: {}, plans: this.s.plans.filter((x) => !x.fini).map((x) => ({ ...x, r: null, qui: x.qui.slice() })), evts: this.s.evts };
    for (const id of this.ids) {
      const a = this.s.ag[id], j = a.jour;
      etat.ag[id] = { ...a, act: { ...a.act, r: null }, suite: a.suite ? { ...a.suite, r: null } : null, traj: a.traj, revisions: a.revisions.slice(), couchers: a.couchers.slice(), hab: { ...a.hab }, fait: { ...a.fait }, sport: a.sport.slice(), sorties: a.sorties.slice(), amis: a.amis.slice(),
        exams: a.exams.map((e) => ({ ...e })), notes: [], extras: a.extras.slice(), obs: a.obs.map((o) => ({ ...o })), jour: { ...j, cat: { ...j.cat }, notes: j.notes.slice() } };
    }
    for (const k in this.s.rel) etat.rel[k] = { ...this.s.rel[k] };
    etat.rng = hacher(etat.rng, 'futur', k);
    return new Simulation(this.u, { muet: true, etat, strategie: 'perso', routine: { ...R } });
  }
  // Chaque nuit : un ou deux réglages de la routine sont mis à l'épreuve sur les jours qui viennent
  apprendre() {
    const A = this.s.auto, j = this.jour, aTester = j < 7 ? [ORDRE[(j * 2) % ORDRE.length], ORDRE[(j * 2 + 1) % ORDRE.length]] : [ORDRE[j % ORDRE.length]];
    if (j < 1) return;
    // déjà décidé (relecture de l'historique) : on reprend le même choix
    const deja = this.memo.get('R' + j); if (deja) { A.R = { ...deja }; this.conduite[this.principal].R = A.R; return; }
    const a0 = this.s.ag[this.principal];
    if (this.pers.get(this.principal).salle) A.R.sport = this.pers.get(this.principal).salle; // nombre de séances décidé à la main
    for (const l of aTester) {
      if (l === 'sport' && this.pers.get(this.principal).salle) continue;
      const L = LEVIERS[l], notes = [];
      for (const v of L.valeurs) {
        let x = 0;
        for (let k = 0; k < 2; k++) { const s = this.futur({ ...A.R, [l]: v }, k), fin = (j + 5) * 1440; while (s.s.t < fin) s.pas(); x += this.valeur(s, a0); }
        notes.push(x / 2); A.n += 2;
      }
      const m = notes.reduce((x, y) => x + y, 0) / notes.length, E = (A.est[l] ||= L.valeurs.map(() => [0, 0]));
      notes.forEach((x, i) => { E[i][0] = (E[i][0] * E[i][1] + (x - m)) / (E[i][1] + 1); E[i][1] = Math.min(6, E[i][1] + 1); });
      // moyenne lissée avec les réglages voisins : évite de suivre un coup de chance
      const lisse = E.map((e, i) => L.ordonne ? (e[0] * 2 + (E[i - 1]?.[0] ?? e[0]) + (E[i + 1]?.[0] ?? e[0])) / 4 : e[0]);
      const avant = A.R[l], i = lisse.indexOf(Math.max(...lisse)), ia = L.valeurs.indexOf(avant);
      const garde = ia >= 0 && lisse[i] - lisse[ia] < 0.25;
      const choix = garde ? avant : L.valeurs[i];
      A.R = { ...A.R, [l]: choix }; this.conduite[this.principal].R = A.R;
      A.essais.push({ j, l, v: L.valeurs.map((v, q) => [v, Math.round(lisse[q] * 100) / 100]), avant, choix, gain: ia >= 0 ? lisse[i] - lisse[ia] : 0 });
      this.noter('routine', this.principal, choix === avant ? `${L.nom} : ${L.valeurs.length} possibilités testées, ${L.dire(choix)} reste le meilleur choix.` : `${L.nom} : ${L.valeurs.length} possibilités testées, la routine passe de ${L.dire(avant)} à ${L.dire(choix)}.`, null, choix === avant ? 1 : 3);
    }
    this.memo.set('R' + j, { ...A.R });
  }

  raison(a, p, o, c, opts) {
    if (this.muet || a.id !== this.principal) return null;
    const x = { controle: c.controle, joursSansSport: c.joursSansSport, libre: o.l, vendredi: c.vendredi, ami: c.ami ? this.nom(c.ami.id) : null };
    const pour = o.f.filter((q) => q[1] > 0 && q[0] !== 'base').sort((m, n) => n[1] - m[1]).map(([k, v]) => ({ t: clause(k, a, p, x), v: Math.round(v) })).filter((q) => q.t).slice(0, 4);
    const contre = o.f.filter((q) => q[1] < -2 && q[0] !== 'base').sort((m, n) => m[1] - n[1]).map(([k, v]) => ({ t: clause(k, a, p, x), v: Math.round(v) })).filter((q) => q.t).slice(0, 2);
    const autres = [...opts].sort((m, n) => n.score - m.score).slice(0, 5).map((q) => ({ id: q.id, s: Math.round(q.score), l: q.lieu, chez: ACTIONS[q.id].chezSoi && a.lieu !== a.base }));
    const meilleur = autres[0], testes = opts.filter((q) => q.essai).sort((m, n) => n.essai - m.essai).map((q) => ({ id: q.id, l: q.lieu, v: Math.round(q.essai * 10) / 10 }));
    return { testes: testes.length > 1 ? testes : null, pour, contre, autres, s: Math.round(o.score), ecart: meilleur && meilleur.id !== o.id ? { id: meilleur.id, s: meilleur.s } : null };
  }
  lancer(a, p, o, c, opts, plan = null) {
    const D = ACTIONS[o.id], [m, M] = D.dur;
    let dureeMin = Math.round((m + (M - m) * this.alea()) / PAS) * PAS;
    if (o.id === 'reviser' || o.id === 'biblio') { const cible = c.R.revision != null ? Math.max(m, c.R.revision - a.etudeJour) : 90; dureeMin = Math.min(dureeMin + 15, Math.max(m, Math.round(cible / 5) * 5), 100); }
    dureeMin = Math.max(m, Math.min(dureeMin, Math.floor(o.l / PAS) * PAS));
    if (c.dodo && o.id !== 'dormir' && c.h > 17 && c.h < c.dodo - 0.05 && !D.genres) {
      // à la maison, la soirée s'arrête à l'heure de coucher prévue
      const reste = Math.floor((c.dodo - c.h) * 60 / PAS) * PAS; if (dureeMin > reste) dureeMin = Math.max(10, reste);
    }
    const act = { id: o.id, lieu: o.lieu, f: this.s.t + dureeMin, duree: dureeMin, r: this.raison(a, p, o, c, opts) };
    if (a.sug && a.sug.action === o.id) a.sug = null;
    if (o.id === 'projet') act.titre = p.projet.nom;
    if (o.id === 'appel' && c.ami) {
      const B = this.s.ag[c.ami.id], r = this.rel(a.id, c.ami.id);
      r.vu = this.s.t; r.aff = borne(r.aff + 0.8); B.social = borne(B.social + 7); B.humeur = borne(B.humeur + 3); act.titre = 'Appel avec ' + this.nom(c.ami.id); act.ami = c.ami.id;
    }
    this.aller(a, p, o.lieu, act);
  }
  honorer(a, p, ob, c) {
    const act = { lieu: ob.lieu, f: ob.f, titre: ob.titre, debut: ob.d, r: null, cov: ob.cov || null, prevu: ob.prevu || null };
    if (ob.type === 'plan') { const pl = this.s.plans.find((x) => x.id === ob.plan); act.id = pl.action; act.plan = pl.id; act.r = pl.r?.[a.id] || null; }
    else if (ob.type === 'travail') act.id = 'travail';
    else if (ob.type === 'voyage') { act.id = 'arrivee'; act.base = ob.lieu; act.f = ob.d + 20; act.duree = 20; }
    else if (ob.type === 'autre') act.id = ob.action && ACTIONS[ob.action] ? ob.action : 'souffler';
    else { act.id = 'cours'; act.spe = ob.spe; }
    if (act.id === 'cours' && !ob.cov) {
      // sécher un cours : rare, seulement épuisé et démotivé
      const pS = (0.006 + Math.max(0, 46 - a.motivation) * 0.003 + Math.max(0, 34 - a.energie) * 0.004) * (1.1 - c.disc) * (a.lieu === a.base ? 1 : 0.3);
      if (pS > 0 && this.controleDans(a) > 0 && this.alea() < Math.min(0.2, pS)) {
        const o = a.obs.find((x) => x === ob || (x.d === ob.d && x.lieu === ob.lieu)); if (o) o.fait = true;
        a.niveau -= 0.1; a.stress = borne(a.stress + 5); a.seche++; a.jour.seche++;
        if (a.id === this.principal) this.noter('imprevu', a.id, `${p.nom} sèche un cours : ${a.energie < 35 ? 'trop fatigué' : 'aucune motivation'}.`, a.lieu, 3);
        return this.decider(a, p);
      }
    }
    // traîner avant de partir : quelques minutes de retard, parfois
    if (act.id === 'cours' && !ob.cov && a.lieu === a.base && !a.jour.traine && this.alea() < 0.07 * (1.1 - c.disc)) {
      a.jour.traine = 1; a.pret = true;
      return this.commencer(a, p, { id: 'souffler', lieu: a.lieu, f: this.s.t + 10 + Math.floor(this.alea() * 2) * PAS, r: null });
    }
    const o = a.obs.find((x) => x.d === ob.d && x.lieu === ob.lieu && x.type === ob.type); if (o) o.fait = true;
    a.pret = true;
    this.aller(a, p, ob.lieu, act);
  }

  // ── Vie sociale ───────────────────────────────────────────────────────────
  libreEntre(f, d, fin, lieu) {
    const F = this.s.ag[f], p = this.pers.get(f);
    if (F.act.id === 'dormir' || F.malade > 0 || F.traj?.train || F.act.prevu || this.u.plan && f === this.principal) return false;
    if (ACTIONS[F.act.id].impose && F.act.id !== 'pause' && F.act.f > d - 10) return false;
    for (const o of F.obs) if (!o.fait && o.d - this.trajet(lieu, o.lieu, p) < fin && o.f > d - 20) return false;
    for (const pl of this.s.plans) if (!pl.fini && pl.qui.includes(f) && pl.d - 40 < fin && pl.f + 10 > d) return false;
    return true;
  }
  disponibles(a, p, D) {
    const t = this.s.t, v = this.ville(a.lieu), out = [];
    const m = (this._disp ||= { t: -1, m: new Map() }), k = a.id + D.dur[0];
    if (m.t !== t) { m.t = t; m.m.clear(); }
    const deja = m.m.get(k); if (deja) return deja;
    for (const f of this.amisDe(a.id)) {
      const F = this.s.ag[f]; if (!F) continue;
      const r = this.rel(a.id, f);
      if (r.aff < 32 || this.ville(F.lieu) !== v || !!D.adulte !== !!this.pers.get(f).adulte && D.adulte) continue;
      if (!this.libreEntre(f, t + 20, t + 20 + D.dur[0], a.lieu)) continue;
      out.push(f);
    }
    m.m.set(k, out);
    return out;
  }
  envie(f, action, org, heure, dureeMin) {
    // Accepter ou refuser une invitation : besoin de monde, affinité, fatigue, obligations, budget
    const F = this.s.ag[f], p = this.pers.get(f), D = ACTIONS[action], r = this.rel(f, org), C = this.conduite[f], c = this.contexte(F, p);
    const l = []; let s = 0; const add = (k, v) => { if (v) { l.push([k, v]); s += v; } };
    add('base', 10); add('social', (90 - F.social) * 0.4); add('affinite', r.aff * 0.28); add('sociable', (p.traits.sociabilite - 50) * 0.2);
    add('energie-', -Math.max(0, 42 - F.energie) * 0.9); add('stress', F.stress * 0.08);
    const prix = D.payant ? 7 : 0; if (prix && F.argent < 24) add('argent-', -(24 - F.argent) * 1.4);
    if (F.devoirs > 100 && c.veilleCours) add('devoirs-', -Math.min(18, (F.devoirs - 100) * 0.1) * (0.4 + C.disc));
    if (c.veilleCours && heure + dureeMin / 60 > 21) add('demain', -(heure + dureeMin / 60 - 20.5) * 8 * (0.4 + C.disc));
    if (c.veilleWeekend || c.weekend) add('weekend', 8);
    if (c.controle !== null && c.controle <= 1 && D.cat !== 'etude') add('controle-', -14 * (0.4 + C.disc));
    if (D.sport) { add('courbatures', -Math.max(0, F.fatigue - 28) * 0.7); add('sportif', (p.traits.sportif - 50) * 0.3); if (F.sportJour) add('trop', -40); if (C.R.sport != null) add(c.sport7 < C.R.sport ? 'routine' : 'trop', c.sport7 < C.R.sport ? 16 * C.disc : -40 * C.disc); }
    if (D.etude) add('devoirs', Math.min(18, F.devoirs * 0.1));
    if (D.sortie && C.R.sorties != null) { if (c.sorties7 >= C.R.sorties) add('trop', -38 * C.disc); else add('routine', 10); if (!C.R.sortiesSemaine && c.veilleCours) add('routine-', -26 * C.disc); }
    if (F.sortieJour && D.sortie) add('trop', -22);
    if (F.sug && F.sug.action === action) add('suggestion', 40);
    return { s: s + this.normal() * C.T * 0.8, l, c };
  }
  inviter(a, p, o, c, opts) {
    const D = ACTIONS[o.id], t = this.s.t;
    if (t - a.invite < (D.groupe === 'requis' ? 70 : 40)) return false;
    a.invite = t;
    let dispo = this.disponibles(a, p, D).slice();
    if (D.etude || D.sport) dispo = dispo.filter((f) => D.etude ? this.pers.get(f).etudes : true);
    if (!dispo.length) return false;
    const couple = (f) => this.typeRel(a.id, f)?.type === 'amour' ? 30 : this.typeRel(a.id, f)?.type === 'flirt' ? 12 : 0;
    dispo.sort((x, y) => (this.rel(a.id, y).aff + couple(y)) - (this.rel(a.id, x).aff + couple(x)));
    dispo = dispo.slice(0, D.groupe === 'requis' ? 4 : 2);
    const prop = t + o.alle; let deb = prop;
    const oui = [], non = [], raisons = {}; let dureeMin = Math.round((D.dur[0] + (D.dur[1] - D.dur[0]) * this.alea()) / 5) * 5;
    dureeMin = Math.min(dureeMin, Math.floor(o.l / 5) * 5);
    for (const f of dispo) {
      const F = this.s.ag[f], pf = this.pers.get(f);
      const finAct = ACTIONS[F.act.id].impose || F.act.id === 'trajet' ? F.act.f : t + 5;
      const arr = Math.max(prop, finAct + this.trajet(F.traj ? F.traj.vers : F.lieu, o.lieu, pf) + (F.pret ? 0 : 20));
      if (arr > prop + 90 || !this.libreEntre(f, arr - 5, arr + dureeMin, o.lieu)) { non.push([f, 'pris']); continue; }
      const e = this.envie(f, o.id, a.id, (arr % 1440) / 60, dureeMin);
      if (e.s > 40) { oui.push(f); deb = Math.max(deb, arr); raisons[f] = this.raisonInvitation(f, a.id, e, o.id); }
      else non.push([f, e.l.filter((q) => q[1] < 0).sort((m, n) => m[1] - n[1])[0]?.[0] || 'envie', e]);
    }
    const V = this.principal, ouRDV = this.nomLieu(o.lieu), quoi = D.nom.replace(/^aller /, '');
    if (!oui.length) {
      if (!this.muet && (a.id === V || dispo.includes(V))) {
        const raison = { pris: 'déjà pris', 'energie-': 'trop fatigué', 'argent-': 'plus un sou', 'devoirs-': 'trop de devoirs', demain: 'cours tôt demain', 'controle-': 'contrôle en vue', trop: 'déjà assez sorti', 'routine-': 'pas en semaine', courbatures: 'courbatures', envie: 'pas envie' };
        if (a.id === V) this.noter('social', V, `${p.nom} propose ${deInf(D.nom)}, mais personne ne suit : ${non.map(([f, k]) => `${this.nom(f)} (${raison[k] || 'pas envie'})`).join(', ')}.`, a.lieu, 2, non.map((x) => x[0]));
        else { const n = non.find((x) => x[0] === V); this.noter('social', V, `${this.nom(a.id)} propose à ${this.nom(V)} ${deInf(D.nom)}. Refus : ${raison[n[1]] || 'pas envie'}.`, this.s.ag[V].lieu, 2, [a.id]); }
      }
      if (D.groupe === 'requis') { a.humeur = borne(a.humeur - 1.5); }
      return false;
    }
    deb = Math.ceil(deb / 5) * 5;
    const pl = { id: this.s.num++, action: o.id, lieu: o.lieu, d: deb, f: deb + dureeMin, qui: [a.id, ...oui], org: a.id, titre: D.titre, r: raisons };
    pl.r[a.id] = this.raison(a, p, o, c, opts);
    if (pl.r[a.id]) pl.r[a.id].pour.unshift({ t: liste(oui.map((f) => this.nom(f))) + (oui.length > 1 ? ' sont partants' : ' est partant' + (this.pers.get(oui[0]).genre === 'f' ? 'e' : '')), v: 10 });
    // l'organisateur doit pouvoir tenir son propre engagement
    if (c.ob && pl.f + this.trajet(o.lieu, c.ob.lieu, p) > c.ob.d) return false;
    this.s.plans.push(pl);
    if (a.sug && a.sug.action === o.id) a.sug = null;
    if (!this.muet) {
      const dansPlan = pl.qui.includes(V), imp = dansPlan ? 3 : 1;
      const txt = `${p.nom} propose ${deInf(D.nom)} à ${liste([...oui, ...non.map((x) => x[0])].map((f) => this.nom(f)))}. ${liste(oui.map((f) => this.nom(f)))} ${oui.length > 1 ? 'acceptent' : 'accepte'}${non.length ? `, ${liste(non.map((x) => this.nom(x[0])))} ${non.length > 1 ? 'déclinent' : 'décline'}` : ''}. Rendez-vous à ${versHM(deb)}.`;
      this.noter('social', dansPlan ? V : a.id, txt, o.lieu, imp, pl.qui);
    }
    for (const f of oui) {
      const F = this.s.ag[f], pf = this.pers.get(f);
      if (F.sug && F.sug.action === o.id) F.sug = null;
      if (!ACTIONS[F.act.id].impose && F.act.id !== 'trajet') { const dep = deb - this.trajet(F.lieu, o.lieu, pf) - (F.pret ? 0 : 20); F.act.f = Math.max(t + 5, Math.min(F.act.f, Math.floor(dep / 5) * 5)); }
    }
    this.decider(a, p);
    return true;
  }
  raisonInvitation(f, org, e, action) {
    if (this.muet || f !== this.principal) return null;
    const F = this.s.ag[f], p = this.pers.get(f), r = this.rel(f, org), x = { controle: e.c.controle, joursSansSport: e.c.joursSansSport, vendredi: e.c.vendredi };
    const trad = ([k, v]) => ({ t: k === 'affinite' ? `c'est ${this.nom(org)} qui propose (affinité ${Math.round(r.aff)})` : clause(k, F, p, x), v: Math.round(v) });
    return { invite: org, s: Math.round(e.s), pour: e.l.filter((q) => q[1] > 0 && q[0] !== 'base').sort((m, n) => n[1] - m[1]).map(trad).filter((q) => q.t).slice(0, 4), contre: e.l.filter((q) => q[1] < -2).sort((m, n) => m[1] - n[1]).map(trad).filter((q) => q.t).slice(0, 2), autres: [] };
  }
  gererPlans() {
    const t = this.s.t, s = this.s;
    if (!s.plans.length) return;
    for (const pl of s.plans) {
      if (pl.fini) continue;
      if (t === pl.d - 20) {
        // imprévu de dernière minute
        for (const f of pl.qui.slice()) {
          const F = s.ag[f];
          if (f !== pl.org && (F.energie < 16 || this.alea() < 0.03)) {
            pl.qui = pl.qui.filter((x) => x !== f);
            if (!this.muet && (pl.qui.includes(this.principal) || f === this.principal)) this.noter('imprevu', this.principal, `${this.nom(f)} annule à la dernière minute pour « ${pl.titre.toLowerCase()} ».`, F.lieu, 2, [f]);
            if (F.suite?.plan === pl.id) { F.suite = { id: 'souffler', lieu: F.suite.lieu, f: t + 30 }; }
          }
        }
        if (pl.qui.length < 2 && ACTIONS[pl.action].groupe === 'requis') pl.fini = true;
      }
      if (t >= pl.f) pl.fini = true;
    }
    if (t % 1440 === 0) s.plans = s.plans.filter((x) => x.f > t - 1440);
  }
  croisements() {
    // Discussions spontanées quand deux proches sont au même endroit
    const s = this.s;
    for (const { A, B, r, fam } of this._rels) {
      if (A.lieu !== B.lieu || A.traj || B.traj || A.act.id === 'dormir' || B.act.id === 'dormir') continue;
      if (s.t - r.disc < (fam ? 420 : 150)) continue;
      const enClasse = A.act.id === 'cours' || B.act.id === 'cours';
      if (enClasse && !(A.act.id === B.act.id && A.act.spe && B.act.spe)) continue;
      if (this.alea() > (fam ? 0.02 : 0.05) * (0.3 + r.aff / 100) * (enClasse ? 0.5 : 1)) continue;
      r.disc = s.t;
      const tendu = A.humeur + B.humeur < 62 && this.alea() < 0.4;
      if (tendu) { r.aff = borne(r.aff - 3); A.humeur = borne(A.humeur - 4); B.humeur = borne(B.humeur - 4); }
      else { r.aff = borne(r.aff + 0.5 * (1.05 - r.aff / 100) * 2); A.social = borne(A.social + 3); B.social = borne(B.social + 3); A.humeur = borne(A.humeur + 1.6); B.humeur = borne(B.humeur + 1.6); r.vu = s.t; }
      if (!this.muet) {
        const V = this.principal;
        if (A.id === V || B.id === V) {
          const b = A.id === V ? B.id : A.id, a0 = s.ag[V];
          this.noter('social', V, tendu ? `Échange un peu tendu entre ${this.nom(V)} et ${this.nom(b)}.` : `${this.nom(V)} et ${this.nom(b)} ${this.sujet(a0, s.ag[b], enClasse)}.`, A.lieu, 1, [b]);
        }
      }
    }
  }
  sujet(a, b, enClasse) {
    const l = [];
    if (enClasse) return this.choix(['travaillent ensemble en spécialité', 'se partagent leurs notes de spécialité', 'préparent un exercice à deux']);
    if (this.controleDans(a) <= 2) l.push('parlent du prochain contrôle');
    const fam = this.typeRel(a.id, b.id)?.type === 'famille';
    if (!fam && a.sport.length && this.s.t - a.sport[a.sport.length - 1] < 1440) l.push('comparent leurs séances à la salle');
    if (!fam && this.pers.get(a.id).projet?.min) l.push(`parlent de ${this.pers.get(a.id).projet.nom}`);
    if (this.js() >= 3) l.push('réfléchissent au programme du week-end');
    if (this.s.match) l.push('parlent du match de ce soir');
    if (a.energie < 35) l.push('se plaignent de la fatigue');
    if (fam) l.push('se racontent leur journée', 'plaisantent dans la cuisine', 'discutent des cours');
    else l.push('rigolent pour rien', 'se racontent leur journée', 'partagent une vidéo', 'discutent musique');
    return this.choix(l);
  }
  choix(l) { return l[Math.floor(this.alea() * l.length)]; }

  // ── Événements ────────────────────────────────────────────────────────────
  evenementsDuMoment() {
    const s = this.s;
    for (const e of s.evts) if (e.t === s.t) this.appliquer(this.u.evenements.find((x) => x.id === e.id));
    const h = s.t % 1440;
    if (h === 20 * 60) this.sejours();
    if (h === 7 * 60 + 15) for (const p of this.u.personnages) if (p.midi?.paye && p.midiDehors) { // le virement du matin pour le repas de midi
      const a = s.ag[p.id], b = s.ag[p.midi.paye]; if (!b || !a.obs.some((o) => o.type === 'cours')) continue; a.argent += p.midi.prix; b.argent = Math.max(0, b.argent - p.midi.prix);
      if (p.id === this.principal) this.noter('argent', p.id, `${this.nom(p.midi.paye)} vire ${p.midi.prix} € à ${p.nom} pour son repas de midi.`, a.lieu, 1, [p.midi.paye]);
    }
  }
  appliquer(ev) {
    if (!ev) return;
    const s = this.s, cibles = ev.cible === 'tous' ? this.ids : this.pers.has(ev.cible) ? [ev.cible] : [this.principal], V = this.principal;
    const x = cibles[0] && cibles.length === 1 ? cibles[0] : V, a = s.ag[x], p = this.pers.get(x), re = this.env('detail', ev.id, this.jour);
    const amis = this.amisDe(x).filter((f) => this.ville(s.ag[f].lieu) === this.ville(a.lieu)), ami = amis.length ? re.choix(amis) : null;
    let txt = ev.texte || ev.nom;
    if (ev.special === 'annuleCours') {
      const l = a.obs.filter((o) => o.type === 'cours' && !o.fait); if (!l.length) return;
      const o = re.choix(l); o.fait = true; a.exams = a.exams.filter((e) => !(e.j === this.jour && e.h + this.jour * 1440 === o.d));
      txt += ` Créneau libéré : ${versHM(o.d)} à ${versHM(o.f)}.`;
      if (a.act.id === 'dormir') a.act.f = Math.max(s.t + 5, this.heureReveil(a, p, null));
    } else if (ev.special === 'controle') {
      if (a.act.id !== 'cours') return; a.exams.push({ j: this.jour, titre: a.act.titre, h: (a.act.d % 1440) });
    } else if (ev.special === 'retard') s.retard = 5;
    else if (ev.special === 'malade') a.malade = re.entier(2, 3);
    else if (ev.special === 'insomnie') a.insomnie = true;
    else if (ev.special === 'partir') { // une sortie d'un jour ou deux, annoncée la veille
      const l = this.lieux.get(ev.lieu), j = this.jour + 1, n = ev.jours || 1; if (!l || a.malade || this.u.plan && x === V || a.extras.some((e) => e.j >= j && e.j <= j + 1)) return;
      const d = j * 1440 + hm(ev.h1), f = (j + n - 1) * 1440 + hm(ev.h2), z = dateDuJour(this.debut, 0);
      if ((this.u.prevus || []).some((q) => { const o = Math.round((dateDuJour(q.date, 0) - z) / 864e5) * 1440; return (q.qui || [V]).includes(x) && o + q.d < f && o + q.f > d; })) return;
      for (const q of [a, ...(ev.avec || []).map((y) => s.ag[y]).filter((y) => y && !y.malade && !y.extras.some((e) => e.j >= j && e.j <= j + 1))]) q.extras.push({ j, ob: { d, f, lieu: ev.lieu, type: 'autre', titre: ev.nom, spe: false, action: 'absent' } });
    }
    else if (ev.special === 'dispute') { if (!ami) return; const r = this.rel(x, ami); r.aff = borne(r.aff - 6); s.ag[ami].humeur = borne(s.ag[ami].humeur - 6); }
    else if (ev.special === 'soiree') {
      if (!ami || a.act.id === 'dormir') return;
      const l = (this.parGenre.terrasse || []).find((q) => this.ville(q.id) === this.ville(a.lieu)); if (!l) return;
      const d = this.jour * 1440 + 19.5 * 60; if (s.t > d - 60) return;
      const qui = [x, ami, ...amis.filter((f) => f !== ami)].filter((f, i) => i < 2 || this.libreEntre(f, d, d + 180, l.id)).slice(0, 5);
      if (!this.libreEntre(x, d, d + 180, l.id)) return;
      s.plans.push({ id: s.num++, action: 'verre', lieu: l.id, d, f: d + 180, qui, org: ami, titre: 'Soirée d\'anniversaire', r: {} });
    }
    for (const c of cibles) { const A = s.ag[c]; for (const k in ev.effets || {}) { const v = +ev.effets[k] || 0; if (k === 'argent') A.argent = Math.max(0, A.argent + v); else if (k in A && typeof A[k] === 'number') A[k] = borne(A[k] + v, 0, k === 'niveau' ? 20 : 100); if (k === 'humeur') A.bonus += v * 0.5; } }
    this.noter('evenement', x, txt.replaceAll('{nom}', p.nom).replaceAll('{ami}', ami ? this.nom(ami) : 'un ami'), a.lieu, 3, ami && /\{ami\}/.test(ev.texte || '') ? [ami] : []);
  }
  // Allers-retours entre Lyon et Clermont
  sejours() {
    const s = this.s, js = this.js(), j = this.jour;
    if (js !== 3 && js !== 4) return;
    for (const p of this.u.personnages) {
      const a = s.ag[p.id], prix = this.u.reglages.prixTrain;
      if (js === 3 && p.logement2 && this.lieux.has(p.logement2) && this.ville(p.logement) !== this.ville(p.logement2) && a.base === p.logement) {
        const manque = this.amisDe(p.id).reduce((m, f) => Math.max(m, this.rel(p.id, f).aff * Math.min(16, (s.t - this.rel(p.id, f).vu) / 1440) / 12), 0);
        const score = manque + (j - a.sejour) * 2.1 + (a.argent > prix * 2.4 ? 6 : -60) - a.devoirs * 0.05 + this.normal() * 9;
        if (score < 62 && !p.rentreWE) continue;
        const cf = this.obligations(a, p, j + 1).filter((o) => o.type === 'cours').pop(), dep = cf ? cf.f : (j + 1) * 1440 + 17 * 60, tr = this.duree(cf ? cf.lieu : a.base, p.logement2, p.transport);
        a.extras.push({ j: j + 1, ob: { d: dep + 10 + tr, f: dep + 40 + tr, lieu: p.logement2, type: 'voyage', titre: 'Retour à Clermont' } });
        const tr2 = this.duree(p.logement2, p.logement, p.transport), d2 = (j + 3) * 1440 + (p.rentreWE ? 18.5 : 17) * 60 + tr2;
        a.extras.push({ j: j + 3, ob: { d: d2, f: d2 + 30, lieu: p.logement, type: 'voyage', titre: 'Retour à Lyon' } });
        a.sejour = j;
        this.noter('social', this.principal, `${p.nom} annonce ${p.genre === 'f' ? 'qu\'elle' : 'qu\'il'} rentre à Clermont ce week-end.`, a.lieu, 3, [p.id]);
      }
      // Le personnage principal peut aller voir un ami à Lyon
      if (js === 4 && p.id === this.principal && this.ville(a.base) === 'clermont') {
        for (const f of this.amisDe(p.id)) {
          const F = s.ag[f], pf = this.pers.get(f); if (!F || this.ville(F.base) !== 'lyon' || F.extras.some((x) => x.j === j + 1 || x.j === j + 2)) continue;
          const r = this.rel(p.id, f), jours = (s.t - r.vu) / 1440, C = this.conduite[p.id];
          const sc = Math.min(20, jours) * 2 * r.aff / 100 + (100 - a.social) * 0.25 + (a.argent - prix * 2 - 20) * 0.6 - a.devoirs * 0.06 * (0.5 + C.disc) - (this.obligations(a, p, j + 3).length ? 4 : 0) + (C.R.sorties != null ? (C.R.sorties > 3 ? 8 : -10 * C.disc) : 0) + this.normal() * 8;
          if (a.argent < prix * 2 + 8 || sc < 30 || j - a.sejour < 12) continue;
          const tr = this.duree(a.base, F.base, p.transport), d = (j + 1) * 1440 + 9 * 60 + tr, d2 = (j + 2) * 1440 + 16 * 60 + tr;
          a.extras.push({ j: j + 1, ob: { d, f: d + 30, lieu: F.base, type: 'voyage', titre: `Week-end chez ${pf.nom}` } }, { j: j + 2, ob: { d: d2, f: d2 + 30, lieu: p.logement, type: 'voyage', titre: 'Retour à Clermont' } });
          a.sejour = j;
          this.noter('social', p.id, `${p.nom} décide d'aller voir ${pf.nom} à Lyon ce week-end.`, a.lieu, 3, [f]);
          break;
        }
      }
    }
  }

  // ── Fin de journée ────────────────────────────────────────────────────────
  finJour() {
    const j = this.jour - 1;
    for (const p of this.u.personnages) {
      if (p.id !== this.principal && this.muet) continue;
      const b = bilanDuJour(this, this.s.ag[p.id], p, j);
      if (p.id === this.principal) { this.bilans.push(b); this.noter('bilan', p.id, `Bilan ${de(this.js(j) === 0 ? 'lundi' : ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'][this.js(j)])} : ${Math.round(b.score)}/100.`, null, 3); }
      else (this.bilansTous[p.id] ||= []).push({ j, score: b.score, humeur: b.humeur, energie: b.energie, social: b.social });
    }
  }

  // ── Actions de l'observateur ──────────────────────────────────────────────
  suggerer(id, action) {
    const a = this.s.ag[id], p = this.pers.get(id), D = ACTIONS[a.act.id];
    a.sug = { action, t: this.s.t };
    const dispo = !D.impose && a.act.id !== 'dormir' && !a.act.plan;
    if (dispo) { a.act.f = Math.min(a.act.f, this.s.t + PAS); a.invite = -999; }
    this.noter('decision', id, `Suggestion à ${p.nom} : ${ACTIONS[action].nom}.`, a.lieu, 2);
    return dispo;
  }

  phraseDebut(a, p, act) {
    const D = ACTIONS[act.id], n = p.nom, l = this.lieux.get(act.lieu), av = act.avec?.length ? ` avec ${liste(act.avec.map((x) => this.nom(x)))}` : '';
    switch (act.id) {
      case 'dormir': return `${n} se couche.`;
      case 'projet': return `${n} travaille sur ${act.titre || 'son projet'}.`;
      case 'cours': return `${n} entre en cours : ${act.titre}${act.spe && act.avec ? `, avec ${liste(act.avec.map((x) => this.nom(x)))}` : ''}.`;
      case 'absent': return `${n} est parti${p.genre === 'f' ? 'e' : ''} ${l?.ou || ''}.`;
      case 'soiree': case 'prevu': return `${n} : ${act.titre}, ${this.auLieu(act.lieu)}${av}.`;
      case 'arrivee': return `${n} est arrivé${p.genre === 'f' ? 'e' : ''}.`;
      case 'appel': return `${n} appelle ${this.nom(act.ami)}.`;
      case 'pause': return `${n} est en pause${av}.`;
      default: return `${n} ${D.ing}${av}${D.chezSoi || /puy|parc|médiathèque|cinéma|city/.test(D.ing) ? '' : !l ? '' : l.art === 'le ' ? ` au ${l.nom[0].toLowerCase()}${l.nom.slice(1)}` : `, ${this.auLieu(act.lieu)}`}.`;
    }
  }

  // ── Instantanés ───────────────────────────────────────────────────────────
  etat() { return copie(this.s); }
}
