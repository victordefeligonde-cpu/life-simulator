// Calcul complet, sans interface : fin du mois en pilote automatique, comparaison
// des stratégies, recherche de la meilleure routine et rapport.
// Tourne dans un Web Worker quand c'est possible, sinon dans la page.
import { Simulation } from './moteur.js';
import { comparer, chercherRoutine, resumer, semaineType } from './campagne.js';
import { construireRapport } from './rapport.js';
import { planifier } from './semaine.js';

const souffle = () => new Promise((r) => setTimeout(r, 0));

export async function finirMois({ u, etat, strategie, modif, fin }, dire) {
  const s = new Simulation(u, { etat, strategie }), instantanes = [], t0 = s.t;
  while (s.t < fin * 1440) {
    s.pas();
    if (s.t % 1440 === 0) {
      instantanes.push({ t: s.t, etat: JSON.stringify(s.s) });
      dire({ phase: 'mois', k: (s.t - t0) / Math.max(1, fin * 1440 - t0), jour: s.t / 1440, R: s.s.auto?.R, score: s.bilans.at(-1)?.score, n: s.s.auto?.n || 0 });
      await souffle();
    }
  }
  return { etat: s.s, journal: s.journal, fil: s.fil, bilans: s.bilans, bilansTous: s.bilansTous, instantanes, memo: [...s.memo] };
}

export async function analyser({ u, graine, modif, bilans, depart, observe, nom }, dire) {
  const comparaison = await comparer(u, { mois: 4, graine, modif, surProgres: (k, t) => dire({ phase: 'strategies', k, t }) });
  let best = 0;
  const optimum = await chercherRoutine(u, { graine, modif, depart, surProgres: (k, R, n) => dire({ phase: 'routine', k, R, n }) });
  const semaine = semaineType(u, optimum.R, { graine, modif });
  const R = construireRapport({ u, observe, comparaison, optimum, nom });
  R.semaine = semaine; R.graine = graine;
  return R;
}

const TACHES = { finirMois, analyser, planifier };
export async function executer(nom, arg, dire) { return TACHES[nom](arg, dire); }

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = async (e) => {
    const { id, nom, arg } = e.data;
    try { const r = await executer(nom, arg, (p) => self.postMessage({ id, p })); self.postMessage({ id, r }); }
    catch (err) { self.postMessage({ id, err: String(err?.stack || err) }); }
  };
}
