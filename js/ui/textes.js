// Phrases affichées : activité en cours et raison de la décision.
import { ACTIONS } from '../sim/actions.js';
import { de, maj, liste, dureeTxt, versHM, dateTxt } from '../util.js';

// Parti hors de Clermont ? Renvoie { ou, f } : où, et l'heure de retour
export function parti(sim, id) { const a = sim.s.ag[id], x = a.traj ? a.suite : a.act, l = sim.lieu(a.traj ? a.traj.vers : a.lieu); const r = a.traj && sim.lieu(a.traj.de); if (r?.genre === 'ailleurs') return { ou: r.ou, f: a.traj.f, titre: 'Sur le retour' }; return x?.id === 'absent' && l?.genre === 'ailleurs' ? { ou: l.ou, f: x.f, titre: x.titre } : null; }
export function quoi(sim, id, tc) {
  const loin = parti(sim, id); if (loin) return `Est parti${sim.pers.get(id).genre === 'f' ? 'e' : ''} ${loin.ou}`;
  const a = sim.s.ag[id], p = sim.pers.get(id), D = ACTIONS[a.act.id]; if (a.traj) { const c = a.traj.cov && sim.u.covoiturages.find((x) => x.id === a.traj.cov); return c ? c.conducteur === id ? `Conduit tout le monde en ${c.vehicule}` : `En ${c.vehicule}, ${sim.versLieu(a.traj.vers)}` : `Va ${sim.versLieu(a.traj.vers)}`; }
  if (a.act.id === 'cours') return a.act.titre; if (a.act.titre && (a.act.plan || a.act.prevu)) return a.act.titre; if (a.act.id === 'projet' && a.act.titre) return `Travaille sur ${a.act.titre}`; return maj(D.ing);
}
export function ou(sim, id) {
  const loin = parti(sim, id); if (loin) return `${loin.titre}, retour ${dateTxt(sim.debut, Math.floor(loin.f / 1440)).toLowerCase()} à ${versHM(loin.f % 1440)}`;
  const a = sim.s.ag[id]; if (a.traj?.cov && a.act.avec?.length) return `avec ${liste(a.act.avec.map((x) => sim.nom(x)))}`; if (a.traj) { const s = a.suite, D = s && ACTIONS[s.id]; return s ? `pour ${s.id === 'cours' ? 'les cours' : s.id === 'arrivee' ? 'rentrer' : D.nom}` : ''; }
  const av = a.act.avec?.length ? `avec ${liste(a.act.avec.slice(0, 4).map((x) => sim.nom(x)))}${a.act.avec.length > 4 ? '…' : ''}` : ''; return [sim.nomLieu(a.lieu), av].filter(Boolean).join(', ');
}
export function pourquoi(sim, id) {
  const a = sim.s.ag[id], p = sim.pers.get(id), act = a.traj ? a.suite : a.act, r = (act && act.r) || a.act.r, n = p.nom, il = p.genre === 'f' ? 'elle' : 'il'; if (!act) return '';
  if (a.traj?.cov) return 'Son père les emmène les jours où il commence à 8 h.'.replace('Son père', sim.nom(sim.u.covoiturages.find((x) => x.id === a.traj.cov).conducteur)); if (act.id === 'absent') return ''; if (act.prevu) return 'C\'est prévu dans sa semaine.'; if (act.id === 'cours') return `C'est l'heure prévue dans son emploi du temps${act.titre ? ` : ${act.titre.toLowerCase()}` : ''}.`; if (act.id === 'travail') return 'C\'est son heure de travail.'; if (act.id === 'pause') return 'Petite pause entre deux cours.'; if (act.id === 'arrivee') return 'Le temps de poser ses affaires.'; if (act.id === 'preparer' && !r) return `${maj(il)} doit bientôt partir.`;
  if (!r) return ''; const c = r.pour.slice(0, 2).map((x) => x.t), verbe = act.id === 'dormir' ? 'de se coucher' : (/^[aeiouéè]/.test(ACTIONS[act.id].nom) ? 'd\'' : 'de ') + (act.id === 'projet' ? `avancer sur ${act.titre}` : ACTIONS[act.id].nom);
  if (r.invite) return `${n} a accepté l'invitation ${de(sim.nom(r.invite))} parce ${c.length ? `que ${c.join(' et que ').replace(/que (il|elle)/g, 'qu\'$1')}` : `qu'${il} en avait envie`}.`;
  return `${n} a décidé ${verbe}${c.length ? ` parce que ${c.join(' et que ')}`.replace(/que (il|elle) /g, 'qu\'$1 ') : ''}.${r.contre?.length ? ` Pourtant, ${r.contre[0].t}.` : ''}`;
}
export function essais(sim, id) {
  const a = sim.s.ag[id], r = (a.traj ? a.suite?.r : a.act.r); if (!r?.testes) return null; const m = Math.max(...r.testes.map((x) => x.v)), n = Math.min(...r.testes.map((x) => x.v)); return r.testes.map((x, i) => ({ nom: maj(ACTIONS[x.id].nom), v: x.v, k: 18 + 82 * (x.v - n) / Math.max(0.6, m - n), choisi: x.id === (a.traj ? a.suite.id : a.act.id) }));
}
export const METEO = { soleil: ['sun', 'Grand soleil'], nuages: ['cloud-sun', 'Quelques nuages'], pluie: ['cloud-rain', 'Pluie'] };
export { dureeTxt, versHM };
