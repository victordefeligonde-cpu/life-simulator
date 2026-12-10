// Charge la carte et place les lieux de l'univers dessus.
import { Plan, ReseauReel } from './world/plan.js';
import { PUY } from './world/ville.js';
import { synchroLieux, prevusSaisis } from './sim/semaine.js';

const LYON_X = 24000, LYON = { 'gare-lyon': [LYON_X + 70, -60, 200], colline: [LYON_X + 34, 44, 160], 'appart-lyon': [LYON_X - 20, -34, 30], 'vieux-lyon': [LYON_X - 36, 22, 270] };

export async function chargerPlan() {
  if (globalThis.__PLAN__) return new Plan(globalThis.__PLAN__);
  const r = await fetch('donnees/clermont.json'); if (!r.ok) throw new Error('carte introuvable'); return new Plan(await r.json());
}
// Donne une position à chaque lieu : choisie à la main, sinon celle du plan
export function placer(u, plan) {
  let i = 0;
  for (const l of u.lieux) {
    if (l.fixe) continue;
    const p = l.id === 'puy' ? [PUY.x + 60, PUY.z + 90, 70] : LYON[l.id] || plan.places[l.id]; if (p) { l.x = p[0]; l.z = p[1]; l.rot = p[2]; }
    else if (l.x === undefined) { if (l.ville === 'lyon') { l.x = LYON_X + 60; l.z = 80 + 30 * i++; } else { l.x = 300 + 60 * i++; l.z = -300; } l.rot = 0; }
  }
  u.reseau = null; return u;
}
export function brancher(u, plan) {
  synchroLieux(u); if (!u.plan) u.prevus = prevusSaisis(u); // les événements saisis comptent aussi dans le mois simulé
  const R = new ReseauReel(u.lieux, plan, u.reglages.dureeTrain), modes = [...new Set(['t2c', 'bus', 'voiture', ...u.personnages.map((p) => p.transport || 't2c')])];
  u.reseau = R; u.matrice = R.matrice(modes); return R;
}
// Copie transmissible à un Worker ou enregistrable (sans les objets du monde 3D)
export function alleger(u, avecMatrice) { const { reseau, matrice, ...r } = u; return avecMatrice ? { ...r, matrice } : r; }
