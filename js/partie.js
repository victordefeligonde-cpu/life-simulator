// Une partie : la simulation en cours, son historique rejouable, les calculs et la sauvegarde.
import { Simulation, PAS } from './sim/moteur.js';
import { resumer } from './sim/campagne.js';
import { executer } from './sim/calcul.js';
import { stock } from './stockage.js';
import { alleger, brancher, placer } from './monde.js';
import { synchroLieux } from './sim/semaine.js';
import { mettreAJour } from './data/univers.js';

let ouvrier = null, num = 0; const attente = new Map();
function lancerOuvrier() {
  if (ouvrier !== null) return ouvrier;
  try {
    ouvrier = globalThis.__OUVRIER__ ? new Worker(URL.createObjectURL(new Blob([globalThis.__OUVRIER__], { type: 'text/javascript' }))) : new Worker(new URL('./sim/calcul.js', import.meta.url), { type: 'module' });
    ouvrier.onmessage = ({ data: m }) => { const a = attente.get(m.id); if (!a) return; if (m.p) return a.dire(m.p); attente.delete(m.id); m.err ? a.non(new Error(m.err)) : a.ok(m.r); };
    ouvrier.onerror = (e) => { e.preventDefault?.(); ouvrier = false; for (const a of attente.values()) a.repli(); attente.clear(); };
  } catch { ouvrier = false; }
  return ouvrier;
}
function calculer(nom, arg, dire) {
  const o = lancerOuvrier(); if (!o) return executer(nom, arg, dire);
  return new Promise((ok, non) => { const id = ++num; attente.set(id, { ok, non, dire, repli: () => executer(nom, arg, dire).then(ok, non) }); try { o.postMessage({ id, nom, arg }); } catch { attente.delete(id); executer(nom, arg, dire).then(ok, non); } });
}
export function arreterCalcul() { if (ouvrier) { ouvrier.terminate(); ouvrier = null; } for (const a of attente.values()) a.non(new Error('arret')); attente.clear(); }

const memoT = (k) => typeof k === 'string' ? +k.slice(1) * 1440 : k;

export class Partie {
  constructor(u, plan) { this.u = u; this.plan = plan; this.ecoute = () => {}; this.acc = 0; this.versions = 0; brancher(u, plan); }
  nouvelle({ strategie = 'auto', modif = {}, graine = this.u.reglages.graine, nom = null } = {}) {
    this.strategie = strategie; this.modif = modif; this.graine = graine; this.scenario = nom; this.fin = this.u.reglages.duree; this.acc = 0; this.relecture = null; this.rapport = null; this.calcul = null;
    this.sim = new Simulation(this.u, { strategie, graine, modif }); this.instantanes = [{ t: this.sim.t, etat: JSON.stringify(this.sim.s) }]; this.finie = false; this.sale = true; this.ecoute('nouvelle');
  }
  get vue() { return this.relecture || this.sim; }
  get tc() { return this.vue.t + this.acc; }
  get progression() { return Math.min(1, this.sim.t / (this.fin * 1440)); }

  // Avance le temps affiché de `min` minutes simulées
  avancer(min) {
    if (this.calcul?.bloque) return; this.acc += min; let n = 0;
    while (this.acc >= PAS && n++ < 400) {
      const s = this.vue; if (!this.relecture && s.t >= this.fin * 1440) { this.acc = 0; this.terminer(); return; }
      const jour = s.jour; s.pas(); this.acc -= PAS;
      if (this.relecture) { if (s.t >= this.sim.t) { this.relecture = null; this.acc = 0; this.ecoute('direct'); } else { const i = this.instantanes.find((x) => x.t === s.t && x.t !== this._depuis); if (i) this.charger(i, s.t); } }
      else { this.sale = true; if (s.jour !== jour) { this.instantanes.push({ t: s.t, etat: JSON.stringify(s.s) }); this.ecoute('jour', s.bilans.at(-1)); } }
    }
    if (n >= 400) this.acc = 0;
  }
  terminer() { if (this.finie) return; this.finie = true; this.sale = true; this.ecoute('fin'); }

  // ── Historique ──
  charger(i) { this._depuis = i.t; const s = new Simulation(this.u, { strategie: this.strategie, etat: JSON.parse(i.etat), memo: this.sim.memo }); s.journal = []; this.relecture = s; return s; }
  sauterA(t) {
    t = Math.round(Math.max(this.instantanes[0].t, Math.min(this.sim.t, t)) / PAS) * PAS; if (t >= this.sim.t) { this.direct(); return; }
    let i = this.instantanes[0]; for (const x of this.instantanes) if (x.t <= t) i = x; const s = this.charger(i); while (s.t < t) s.pas(); this.acc = 0; this.ecoute('saut');
  }
  direct() { this.relecture = null; this.acc = 0; this.ecoute('saut'); }
  reprendreIci() { // l'avenir déjà vécu est effacé : l'histoire repart de cet instant
    const s = this.relecture; if (!s) return; const t = s.t, o = this.sim; const n = new Simulation(this.u, { strategie: this.strategie, etat: JSON.parse(JSON.stringify(s.s)) });
    n.journal = o.journal.filter((e) => e.t <= t); n.bilans = o.bilans.filter((b) => (b.j + 1) * 1440 <= t); n.fil = {}; for (const k in o.fil) n.fil[k] = o.fil[k].filter((x) => x.f <= t); n.bilansTous = {}; for (const k in o.bilansTous) n.bilansTous[k] = o.bilansTous[k].filter((b) => (b.j + 1) * 1440 <= t); n.memo = new Map([...o.memo].filter(([k]) => memoT(k) < t)); n.s.num = o.s.num;
    this.sim = n; this.instantanes = this.instantanes.filter((x) => x.t <= t); this.figer(); this.relecture = null; this.finie = false; this.rapport = null; this.acc = 0; this.sale = true; this.ecoute('saut');
  }
  figer() { const t = this.sim.t; this.instantanes = this.instantanes.filter((x) => x.t < t); this.instantanes.push({ t, etat: JSON.stringify(this.sim.s) }); }
  suggerer(id, action) { if (this.relecture) this.reprendreIci(); const r = this.sim.suggerer(id, action); this.figer(); this.sale = true; return r; }

  // Après une modification de l'univers : la partie continue avec les nouvelles règles
  appliquerUnivers({ lieux = false } = {}) {
    if (lieux) placer(this.u, this.plan); brancher(this.u, this.plan); const o = this.sim; if (this.relecture) this.relecture = null;
    const u = this.u = { ...this.u }, e = JSON.parse(JSON.stringify(o.s)), neuf = new Simulation(u, { muet: true, strategie: this.strategie, graine: this.graine, modif: this.modif }), L = new Set(u.lieux.map((l) => l.id));
    for (const p of u.personnages) if (!e.ag[p.id]) { e.ag[p.id] = neuf.s.ag[p.id]; const a = e.ag[p.id]; a.act = { ...a.act, id: 'souffler', d: e.t, f: e.t + 5 }; a.reveil = e.t; a.extras = []; a.exams = []; }
    for (const id in e.ag) if (!u.personnages.some((p) => p.id === id)) delete e.ag[id];
    for (const p of u.personnages) { const a = e.ag[p.id]; if (!L.has(a.base) || a.base !== p.logement && a.base !== p.logement2 && !a.extras.length) a.base = p.logement; if (!L.has(a.lieu) || a.act.lieu && !L.has(a.act.lieu) || a.traj && (!L.has(a.traj.de) || !L.has(a.traj.vers)) || a.suite && !L.has(a.suite.lieu)) { a.lieu = a.base; a.traj = null; a.suite = null; a.act = { ...a.act, id: 'souffler', lieu: a.base, d: e.t, f: e.t + 5, plan: null, avec: null }; } }
    for (const k in neuf.s.rel) e.rel[k] ||= neuf.s.rel[k]; for (const k in e.rel) if (!neuf.s.rel[k]) delete e.rel[k];
    e.plans = e.plans.filter((p) => L.has(p.lieu)).map((p) => ({ ...p, qui: p.qui.filter((q) => e.ag[q]) })).filter((p) => p.qui.length);
    const n = new Simulation(u, { strategie: this.strategie, etat: e, memo: new Map([...o.memo].filter(([k]) => memoT(k) < e.t)) }); Object.assign(n, { journal: o.journal, fil: o.fil, bilans: o.bilans, bilansTous: o.bilansTous });
    for (const id of n.ids) n.s.ag[id].obs = JSON.parse(JSON.stringify(n.obligations(n.s.ag[id], n.pers.get(id), n.jour))).map((x) => ({ ...x, fait: x.d < e.t }));
    this.sim = n; this.figer(); this.rapport = null; this.sale = true; this.ecoute('univers', { lieux });
  }

  // ── Calculs en arrière-plan ──
  async toutCalculer(dire) {
    if (this.relecture) this.direct(); const u = alleger(this.u, true); this.calcul = { phase: 'mois', k: 0, bloque: true }; const suivre = (p) => { this.calcul = { ...this.calcul, ...p }; dire?.(this.calcul); };
    try {
      if (this.sim.t < this.fin * 1440) {
        const r = await calculer('finirMois', { u, etat: this.sim.etat(), strategie: this.strategie, modif: this.modif, fin: this.fin }, suivre), o = this.sim, n = new Simulation(this.u, { strategie: this.strategie, etat: r.etat, memo: new Map([...o.memo, ...r.memo]) });
        n.journal = [...o.journal, ...r.journal]; n.bilans = [...o.bilans, ...r.bilans]; for (const [a, b, c] of [[n.fil = {}, o.fil, r.fil], [n.bilansTous = {}, o.bilansTous, r.bilansTous]]) for (const k of new Set([...Object.keys(b), ...Object.keys(c)])) a[k] = [...(b[k] || []), ...(c[k] || [])];
        this.sim = n; this.instantanes.push(...r.instantanes); this.finie = true; this.acc = 0; this.sale = true; this.ecoute('saut');
      }
      this.calcul = { ...this.calcul, bloque: false };
      const s = this.sim, R = await calculer('analyser', { u, graine: this.graine, modif: this.modif, depart: s.s.auto?.R, observe: resumer(s), nom: s.nom(s.principal) }, suivre);
      this.rapport = R; this.calcul = null; this.sale = true; await this.sauver(); this.ecoute('rapport'); return R;
    } catch (e) { this.calcul = null; this.ecoute('arret', e); if (e.message !== 'arret') throw e; return null; }
  }

  planifier(lundi, apres, dire) { if (synchroLieux(this.u)) { const p = this.u.prevus; brancher(this.u, this.plan); if (this.u.plan) this.u.prevus = p; } return calculer('planifier', { u: alleger(this.u, true), lundi, apres, graine: 7 }, dire); }

  // ── Sauvegarde ──
  donnees() { const s = this.sim; return { v: 2, u: alleger(this.u), etat: s.s, journal: s.journal, fil: s.fil, bilans: s.bilans, bilansTous: s.bilansTous, memo: [...s.memo], instantanes: this.instantanes, fin: this.fin, finie: this.finie, rapport: this.rapport, strategie: this.strategie, modif: this.modif, graine: this.graine, scenario: this.scenario }; }
  async sauver() { if (!this.sale || this.calcul?.bloque) return; this.sale = false; const ok = await stock.ecrire('partie', JSON.parse(JSON.stringify(this.donnees()))); this.ecoute('sauve', ok); }
  static restaurer(d, plan) {
    const change = mettreAJour(d.u), u = placer(d.u, plan), p = new Partie(u, plan); Object.assign(p, { strategie: d.strategie, modif: d.modif || {}, graine: d.graine, fin: d.fin, finie: d.finie, rapport: d.rapport, scenario: d.scenario, instantanes: d.instantanes, relecture: null, calcul: null, acc: 0 });
    p.sim = new Simulation(u, { strategie: d.strategie, etat: d.etat, memo: new Map(d.memo) }); Object.assign(p.sim, { journal: d.journal, fil: d.fil, bilans: d.bilans, bilansTous: d.bilansTous }); p.sale = false; if (change) p.appliquerUnivers(); return p;
  }
}
