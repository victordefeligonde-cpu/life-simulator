// Note d'une journée : huit indicateurs de 0 à 100, pondérés par les priorités choisies.
import { borne, ecartType } from '../util.js';

export const INDICATEURS = {
  sommeil: 'Sommeil', energie: 'Énergie', bienetre: 'Bien-être', ecole: 'École', forme: 'Forme', social: 'Amis', regularite: 'Régularité', budget: 'Budget'
};

export function bilanDuJour(sim, a, p, j) {
  const d = a.jour, n = Math.max(1, d.n), e = d.e / n, h = d.h / n, st = d.s / n, so = d.so / n;
  const hs = d.sommeil / 60, besoin = p.besoinSommeil;
  const amis7 = a.amis.filter((x) => x[0] > j - 7).reduce((s, x) => s + x[1], 0) / 60;
  const manque = besoin - hs;
  const i = {
    sommeil: borne(0.7 * (100 - Math.max(0, manque) * 24 - Math.max(0, -manque - 1.3) * 12) + 0.3 * (d.repos ?? a.sommeil)),
    energie: borne((e - 22) / 0.56),
    bienetre: borne(0.65 * ((h - 25) / 0.5) + 0.35 * (100 - st) * 1.15),
    ecole: borne(0.75 * ((a.niveau - 6) / 0.095) + 25 * (1 - Math.min(1, a.devoirs / 260)) - d.dm * 12 - d.seche * 12),
    forme: borne((a.forme - 20) / 0.55 - Math.max(0, a.fatigue - 60) * 0.5),
    social: borne(0.55 * so * 1.25 + 0.45 * Math.min(100, amis7 / 9 * 100)),
    regularite: borne(100 - ecartType(a.couchers.slice(-7)) * 62),
    budget: borne(a.argent * 2.2 + 12)
  };
  const w = sim.u.poids; let s = 0, t = 0;
  for (const k in i) { s += i[k] * (w[k] ?? 0); t += w[k] ?? 0; }
  return {
    j, js: sim.js(j), score: t ? s / t : 0, ind: i, energie: e, humeur: h, stress: st, social: so, forme: a.forme, motivation: a.motivation, repos: d.repos ?? a.sommeil,
    sommeilH: hs, coucher: d.coucher, lever: d.lever, qualite: d.qualite ?? 1, sport: d.sport, creneau: d.creneau, etude: d.etude, amis: d.amis, famille: d.famille, sortie: d.sortie, sortieTard: d.sortieTard,
    ecranTard: d.ecranTard, petitdej: d.petitdej, dinerFam: d.dinerFam, retard: d.retard, seche: d.seche, dm: d.dm, notes: d.notes, niveau: a.niveau, devoirs: a.devoirs, argent: a.argent, dep: d.dep, amis7, fatigue: a.fatigue,
    cat: d.cat, meteo: sim.s.meteo.type, malade: a.malade > 0 ? 1 : 0, cours: (d.cat.cours || 0)
  };
}
