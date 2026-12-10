// Campagnes de 30 jours : comparaison des stratégies et recherche de la meilleure routine.
import { Simulation } from './moteur.js';
import { STRATEGIES } from './actions.js';
import { INDICATEURS } from './bilan.js';
import { LEVIERS, ORDRE, DEPART } from './leviers.js';
import { hacher, moyenne, ecartType } from '../util.js';

const souffle = () => new Promise((r) => setTimeout(r, 0));

export function simulerMois(u, { strategie = 'spontane', routine = null, graine = 1, modif = {}, jours } = {}) {
  const s = new Simulation(u, { muet: true, strategie, routine, graine, modif });
  const n = jours ?? u.reglages.duree;
  while (s.t < n * 1440) s.pas();
  return resumer(s, n);
}
export function resumer(s, n = s.bilans.length) {
  const B = s.bilans, a = s.s.ag[s.principal], sem = Math.max(1, B.length) / 7, m = (f) => moyenne(B.map(f));
  const ind = {}; for (const k in INDICATEURS) ind[k] = m((b) => b.ind[k]);
  return {
    bilans: B, score: m((b) => b.score), ind,
    sommeil: m((b) => b.sommeilH), coucher: moyenne(B.filter((b) => b.coucher).map((b) => b.coucher)), ecartCoucher: ecartType(B.filter((b) => b.coucher).map((b) => b.coucher)),
    energie: m((b) => b.energie), humeur: m((b) => b.humeur), stress: m((b) => b.stress), seances: B.filter((b) => b.sport >= 30).length / sem, etude: m((b) => b.etude),
    amis: B.reduce((x, b) => x + b.amis, 0) / 60 / sem, sorties: B.reduce((x, b) => x + b.sortie, 0) / sem, niveau: a.niveau, niveau0: s.pers.get(s.principal).niveau ?? 12, forme: a.forme, argent: a.argent,
    seance: moyenne(B.filter((b) => b.sport >= 30).map((b) => b.sport)), retards: B.reduce((x, b) => x + b.retard, 0), notes: B.flatMap((b) => b.notes), hab: { ...a.hab }
  };
}

// Les quatre stratégies vivent exactement les mêmes mois (même météo, mêmes imprévus)
export async function comparer(u, { mois = 5, graine, modif = {}, surProgres = () => {}, arret = () => false, cles = ['spontane', 'equilibre', 'etudes', 'social'] }) {
  const res = {}; let k = 0; const total = cles.length * mois;
  for (const c of cles) res[c] = { cle: c, runs: [] };
  for (let g = 0; g < mois; g++) for (const c of cles) {
    if (arret()) return null;
    res[c].runs.push(simulerMois(u, { strategie: c, graine: g === 0 ? graine : hacher(graine, 'mois', g), modif }));
    surProgres(++k / total, `${STRATEGIES[c].nom}, mois ${g + 1} sur ${mois}`); await souffle();
  }
  for (const c of cles) res[c] = { ...res[c], ...agreger(res[c].runs) };
  return res;
}
export function agreger(runs) {
  const m = (f) => moyenne(runs.map(f)), o = { ind: {}, n: runs.length };
  for (const k of ['score', 'sommeil', 'coucher', 'ecartCoucher', 'energie', 'humeur', 'stress', 'seances', 'etude', 'amis', 'sorties', 'niveau', 'niveau0', 'forme', 'argent', 'retards']) o[k] = m((r) => r[k]);
  for (const k in INDICATEURS) o.ind[k] = m((r) => r.ind[k]);
  o.ecart = ecartType(runs.map((r) => r.score));
  const L = Math.min(...runs.map((r) => r.bilans.length)); o.courbe = [];
  for (let j = 0; j < L; j++) o.courbe.push(m((r) => r.bilans[j].score));
  return o;
}

// Recherche de la routine la plus rentable : chaque réglage est balayé en entier pendant que les
// autres restent fixes, le meilleur est adopté, puis on recommence jusqu'à ce que plus rien ne bouge.
const cleR = (r) => [...ORDRE, 'sortiesSemaine'].map((k) => r[k]).join('|');
export async function chercherRoutine(u, { graine, modif = {}, depart = null, surProgres = () => {}, arret = () => false, tours = 2 }) {
  const essais = new Map(), graines = [0, 1, 2, 3, 4, 5].map((g) => hacher(graine, 'essai', g));
  const L = { ...LEVIERS, sortiesSemaine: { valeurs: [false, true] } }, ordre = [...ORDRE, 'sortiesSemaine'];
  let fait = 0; const prevu = 235;
  const evaluer = async (R, n) => {
    const k = cleR(R); let e = essais.get(k); if (!e) essais.set(k, e = { R, runs: [] });
    while (e.runs.length < n) {
      if (arret()) throw new Error('arret');
      e.runs.push(simulerMois(u, { strategie: 'perso', routine: R, graine: graines[e.runs.length], modif }));
      fait++; surProgres(Math.min(0.99, fait / prevu), R, fait); await souffle();
    }
    e.score = moyenne(e.runs.map((x) => x.score)); return e;
  };
  let R = { ...DEPART, coucher: 23, sport: 3, repos: 2, creneau: 'apres-cours', revision: 60, sorties: 2, sortiesSemaine: true, ...(depart || {}) }; const fixe = (u.personnages.find((p) => p.principal) || u.personnages[0]).salle; if (fixe) R.sport = fixe;
  const courbes = {}, etapes = [];
  const balayer = async (l, n) => {
    const v = L[l].valeurs, res = [];
    for (const x of v) { const e = await evaluer({ ...R, [l]: x }, n), m = (f) => moyenne(e.runs.slice(0, n).map(f)); res.push({ v: x, brut: m((q) => q.score), sommeil: m((q) => q.sommeil), etude: m((q) => q.etude), seances: m((q) => q.seances), sortiesR: m((q) => q.sorties) }); }
    // les réglages voisins se lissent entre eux pour ne pas couronner un coup de chance
    res.forEach((x, i) => { const g = res[i - 1]?.brut ?? x.brut, d = res[i + 1]?.brut ?? x.brut; x.s = L[l].ordonne ? (2 * x.brut + g + d) / 4 : x.brut; });
    return res;
  };
  // « Rentable » : à moins d'un demi-point du maximum, on garde l'option qui demande le moins d'effort
  const rentable = (l, res) => {
    const m = Math.max(...res.map((x) => x.s)), ok = res.filter((x) => x.s >= m - 0.5);
    return L[l].effort === 'haut' ? ok.at(-1) : L[l].effort === 'bas' ? ok[0] : res.find((x) => x.s === m);
  };
  try {
    for (let q = 0; q < tours; q++) {
      let bouge = false;
      for (const l of ordre) {
        if (l === 'sport' && fixe) continue;
        const res = await balayer(l, q === 0 ? 2 : 3), actuel = res.find((x) => x.v === R[l]), top = rentable(l, res);
        if (top.v !== R[l] && (!actuel || q === 0 || Math.abs(top.s - actuel.s) > 0.25 || L[l].effort)) { etapes.push({ l, de: R[l], a: top.v, gain: top.s - (actuel?.s ?? top.s) }); R = { ...R, [l]: top.v }; bouge = true; }
      }
      if (!bouge) break;
    }
    // courbes finales autour de la routine retenue : la preuve que bouger un réglage ne rapporte rien
    for (const l of ORDRE) courbes[l] = await balayer(l, 4);
    await evaluer(R, 6);
  } catch (err) { if (err.message === 'arret') return null; throw err; }
  const b = essais.get(cleR(R)), E = [...essais.values()], m = (e, f) => moyenne(e.runs.map(f));
  return {
    R, score: b.score, ...agreger(b.runs), runs: b.runs, courbes, etapes, mois: fait, tousJours: E.flatMap((e) => e.runs.map((x) => x.bilans)),
    essais: E.map((e) => ({ R: e.R, score: e.score, n: e.runs.length, seances: m(e, (x) => x.seances), forme: m(e, (x) => x.forme), amis: m(e, (x) => x.amis), etude: m(e, (x) => x.etude), niveau: m(e, (x) => x.niveau), sorties: m(e, (x) => x.sorties), bienetre: m(e, (x) => x.ind.bienetre), ecartCoucher: m(e, (x) => x.ecartCoucher) }))
  };
}

// Une semaine vécue avec la routine retenue, pour l'afficher en planning
export function semaineType(u, R, { graine, modif = {} } = {}) {
  const s = new Simulation(u, { strategie: 'perso', routine: R, graine, modif });
  while (s.t < 15 * 1440) s.pas();
  return s.fil[s.principal].filter((x) => x.f > 7 * 1440 && x.d < 14 * 1440).map((x) => ({ ...x, d: x.d - 7 * 1440, f: x.f - 7 * 1440 }));
}
