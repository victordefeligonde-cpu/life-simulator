// « Sa semaine » : à partir des cours, des devoirs, des contrôles, des sorties et des rendez-vous saisis,
// construit des centaines de semaines possibles, les simule, et garde la plus rentable.
import { Simulation } from './moteur.js';
import { ACTIONS } from './actions.js';
import { hm, isoDate, dateDuJour, hacher, moyenne, agendaDu } from '../util.js';

const souffle = () => new Promise((r) => setTimeout(r, 0)), arr5 = (t) => Math.ceil(t / 5) * 5;
const ACT_LIEU = { terrasse: 'verre', cinema: 'cine', resto: 'manger', sport: 'salle', stade: 'foot', parc: 'balade', centre: 'balade', logement: 'chezami', sommet: 'rando', biblio: 'biblio' };
export const DUREE_SALLE = 75;
export const lundiDe = (iso) => { const d = dateDuJour(iso, 0); return isoDate(dateDuJour(iso, -((d.getDay() + 6) % 7))); };

// Anciennes saisies (« Sortie », « Rendez-vous ») -> événement
export const estEvenement = (x) => ['evenement', 'sortie', 'prevu'].includes(x.type);
export const AILLEURS = 'ailleurs';
// « Paris » -> « à Paris », « chez ses cousins » reste tel quel
export const ouTxt = (t) => !t?.trim() ? 'hors de Clermont' : /^(à|au|aux|en|chez|dans|sur|hors|vers)\s/i.test(t.trim()) ? t.trim() : 'à ' + t.trim();
// Un lieu sans décor pour chaque événement hors de la ville ; renvoie vrai si la liste a changé
export function synchroLieux(u) {
  const voulu = (u.aFaire || []).filter((x) => estEvenement(x) && x.lieu === AILLEURS).map((x) => ({ id: 'ailleurs-' + x.id, nom: x.ou?.trim() || 'Hors de Clermont', ou: ouTxt(x.ou), genre: 'ailleurs', loin: 5, x: 0, z: 0, rot: 0, w: 1, d: 1, fixe: true })), avant = u.lieux.filter((l) => l.genre === 'ailleurs' && !l.garde);
  if (JSON.stringify(avant.map((l) => [l.id, l.ou])) === JSON.stringify(voulu.map((l) => [l.id, l.ou]))) return false; u.lieux = [...u.lieux.filter((l) => l.genre !== 'ailleurs' || l.garde), ...voulu]; return avant.length !== voulu.length || avant.some((l, i) => l.id !== voulu[i].id);
}
// Événement saisi -> obligation du moteur (minutes comptées depuis minuit du premier jour)
export function enObligation(x, u, principal) {
  const maison = u.personnages.find((p) => p.id === principal).logement, jours = x.date2 && x.date2 > x.date ? Math.round((dateDuJour(x.date2, 0) - dateDuJour(x.date, 0)) / 864e5) : 0, d = hm(x.h1), f0 = hm(x.h2) + jours * 1440, f = f0 <= d ? f0 + 1440 : f0, loin = x.lieu === AILLEURS, l = loin ? u.lieux.find((q) => q.id === 'ailleurs-' + x.id) : u.lieux.find((q) => q.id === x.lieu) || u.lieux.find((q) => q.id === maison);
  const soir = /soir|f[êe]te|anniv|concert|bo[îi]te|festival/i.test(x.titre || ''), neutre = /rendez|dentiste|m[ée]decin|coiffeur|conduite|code|cours|examen|r[ée]union|repas|famille|travail|job|stage/i.test(x.titre || '');
  return { id: x.id, date: x.date, d, f, lieu: l ? l.id : maison, titre: x.titre || 'Événement', action: loin ? 'absent' : soir ? 'soiree' : neutre || !ACT_LIEU[l.genre] ? 'prevu' : ACT_LIEU[l.genre], qui: [principal, ...(x.avec || []).filter((q) => u.personnages.some((p) => p.id === q))], saisi: true };
}
export const prevusSaisis = (u) => { const id = (u.personnages.find((p) => p.principal) || u.personnages[0]).id; return (u.aFaire || []).filter(estEvenement).map((x) => enObligation(x, u, id)); };

export async function planifier({ u, lundi, apres = 0, graine = 7 }, dire = () => {}) {
  const perso = u.personnages.find((p) => p.principal) || u.personnages[0], id = perso.id, maison = perso.logement, iso = [0, 1, 2, 3, 4, 5, 6].map((j) => isoDate(dateDuJour(lundi, j)));
  const salle = u.lieux.find((l) => l.genre === 'sport' && !l.ville), mesItems = (u.aFaire || []).filter((x) => x.date >= iso[0]), fixes = prevusSaisis(u).filter((x) => { const a = Math.round((dateDuJour(x.date, 0) - dateDuJour(lundi, 0)) / 864e5) * 1440; return a + x.f > 0 && a <= 6 * 1440; });
  const base = { ...u, evenements: [], covoiturages: u.covoiturages, personnages: u.personnages.map((p) => p.id === id ? { ...p, habitudes: [] } : p), reglages: { ...u.reglages, dateDebut: lundi, duree: 7, examensParSemaine: 0 } };
  const monde = (prevus) => ({ ...base, prevus, plan: true });
  const ref = new Simulation(monde(fixes), { muet: true, strategie: 'perso', routine: { coucher: 23 }, graine }), A = ref.s.ag[id], P = ref.pers.get(id), OB = iso.map((_, j) => ref.obligations(A, P, j).map((o) => ({ ...o, d: o.d - j * 1440, f: o.f - j * 1440 })));
  // événements qui débordent sur les jours suivants (nuit blanche, week-end, voyage)
  for (const x of fixes) { const a = Math.round((dateDuJour(x.date, 0) - dateDuJour(lundi, 0)) / 864e5); for (let j = Math.max(0, a + 1); j < 7; j++) { const f = x.f - (j - a) * 1440; if (f > 0) OB[j].unshift({ d: 0, f: Math.min(1440, f), lieu: x.lieu, type: 'autre', suite: true }); } }
  const tj = (a, b, j) => a === b ? 0 : ref.trajet(a, b, P, j), avant = (lieu, o, j) => o.cov && lieu === o.cov.de ? o.d - (o.cov.dep - j * 1440) : tj(lieu, o.lieu, j);
  const classe = OB.map((l) => l.filter((o) => o.type === 'cours')), heuresCours = classe.map((l) => l.reduce((s, o) => s + o.f - o.d, 0) / 60);

  const coursTous = iso.flatMap((x) => agendaDu(u, perso, x)).filter((c) => c.type === 'cours').map((c) => ({ j: c.j, titre: c.titre, d: c.j * 1440 + hm(c.h1), f: c.j * 1440 + hm(c.h2) }));
  // ── Ce qu'il y a à faire, découpé en séances ──
  const taches = mesItems.filter((x) => (x.type === 'devoir' || x.type === 'controle') && x.date >= iso[0]).map((x) => {
    const j = iso.indexOf(x.date), bloc = j >= 0 && (classe[j].find((o) => o.titre === x.matiere) || classe[j][0] || OB[j][0]); const fin = j >= 0 ? j * 1440 + (bloc ? bloc.d - 10 : 12 * 60) : 7 * 1440;
    // échéance après la semaine : on n'avance que la part qui revient à cette semaine
    const loin = j < 0 ? Math.max(0, Math.round((new Date(x.date) - new Date(iso[6])) / 864e5)) : 0, part = loin ? Math.max(0.3, 1 - loin / 10) : 1; return { ...x, j: j < 0 ? 7 + loin : j, fin, reste: loin > 9 ? 0 : arr5((+x.min || (x.type === 'controle' ? 90 : 45)) * part), loin };
  }).filter((x) => x.reste > 0).sort((a, b) => a.fin - b.fin);

  // Le projet perso : un nombre d'heures par semaine, casé après les devoirs (au prorata si la semaine est entamée)
  const projet = perso.projet?.min ? { id: 'projet', type: 'projet', titre: perso.projet.nom, j: 7, fin: 7 * 1440, loin: 0, reste: arr5(perso.projet.min * Math.max(0, 1 - apres / (7 * 1440))) } : null; if (projet?.reste >= 25) taches.push(projet);

  // ── Temps libres d'une journée, une fois posés cours, sorties et salle ──
  const libres = (j, plus, coucher) => {
    const ev = [...OB[j], ...plus].sort((a, b) => a.d - b.d), F = [], dodo = (OB[j + 1]?.some((o) => o.type === 'cours') || j === 6 ? coucher : coucher + 0.75) * 60, ajoute = (d, f, lieu) => { if (f - d >= 25) F.push({ d: arr5(d), f: Math.floor(f / 5) * 5, lieu }); };
    let t = ev.length && ev[0].type === 'cours' ? ev[0].d : 10 * 60, lieu = maison; const nuit = OB[j].find((o) => o.suite && o.f > 60 && o.f < 8 * 60); if (nuit && !classe[j].length) t = Math.max(t, nuit.f + 10 * 60);
    for (const e of ev) {
      const direct = avant(lieu, e, j), retour = tj(lieu, maison, j), aller = avant(maison, e, j), trou = e.d - t;
      if (lieu === maison) ajoute(t, e.d - direct - 15, maison); else if (trou >= retour + aller + 60) ajoute(t + retour + 10, e.d - aller - 15, maison); else if (lieu === e.lieu && ref.lieux.get(lieu)?.genre === 'ecole') ajoute(t + 5, e.d - 5, lieu);
      t = Math.max(t, e.f); lieu = e.lieu;
    }
    ajoute(t + (lieu === maison ? 0 : tj(lieu, maison, j) + 15), dodo - 40, maison);
    // repas
    const coupe = (a, b, ici) => { for (let i = F.length - 1; i >= 0; i--) { const s = F[i]; if ((s.lieu === maison) !== ici || s.f <= a || s.d >= b) continue; F.splice(i, 1); ajoute(s.d, Math.min(s.f, a), s.lieu); ajoute(Math.max(s.d, b), s.f, s.lieu); } };
    coupe(12 * 60 + 15, 13 * 60 + 15, true); coupe(19 * 60 + 30, 20 * 60 + 30, true); // les jours de cours, la pause repas est gardée dans le premier trou entre 11 h et 14 h 15
    if (classe[j].length) { const C = classe[j], k = C.findIndex((o, i) => C[i + 1] && C[i + 1].d - o.f >= 30 && o.f >= 10.75 * 60 && o.f <= 14.25 * 60); if (k >= 0) coupe(C[k].f, C[k].f + 50, false); else if (C.at(-1).f >= 10.75 * 60 && C.at(-1).f < 13 * 60) coupe(C.at(-1).f, C.at(-1).f + 50, false); }
    const min = apres - j * 1440; return F.map((s) => ({ ...s, d: arr5(Math.max(s.d, min)) })).filter((s) => s.f - s.d >= 25).sort((a, b) => a.d - b.d);
  };
  // ── Créneaux de salle possibles chaque jour ──
  const gym = iso.map((_, j) => {
    if (!salle || OB[j].some((o) => o.lieu === salle.id)) return []; const r = [], suite = OB[j].find((o) => o.suite), C = classe[j], der = C.at(-1), dur = DUREE_SALLE, essai = (d) => { d = arr5(d); const f = d + dur; if (j * 1440 + d < apres + 30 || suite && d < suite.f + 11 * 60 || f > 21.25 * 60 || d < (salle.ouvert?.[0] ?? 6) * 60) return; for (const o of OB[j]) { if (o.f <= d) { if (o.f + tj(o.lieu, salle.id, j) > d + 5) return; } else if (o.d < f + (o.action === 'absent' ? tj(salle.id, maison, j) + 40 : tj(salle.id, o.lieu, j) + 5)) return; } if (!r.some((x) => x.d === d)) r.push({ d, f }); };
    if (der) { const t = der.f + tj(der.lieu, salle.id, j); essai(der.f > 11.5 * 60 && der.f < 14 * 60 ? t + 50 : t); const m = der.f + tj(der.lieu, maison, j); if (m < 16.5 * 60) essai(17.5 * 60); } else { essai(10.5 * 60); essai(16 * 60); essai(17.5 * 60); }
    return r;
  });
  const combos = []; const ext = (j, l, dernier) => { if (j === 7) { combos.push(l); return; } ext(j + 1, l, dernier); if (gym[j].length && j - dernier >= 2 && l.length < (perso.salle || 4)) ext(j + 1, [...l, j], j); }; const dejaSport = OB.findIndex((l) => l.some((o) => o.lieu === salle?.id)); ext(0, [], -9); const C0 = combos.filter((l) => dejaSport < 0 || l.every((j) => Math.abs(j - dejaSport) >= 2));

  // ── Sorties proposées quand la semaine est vide d'amis ──
  const saisies = fixes.filter((x) => x.qui.length > 1 || ['verre', 'cine', 'chezami', 'manger', 'soiree', 'absent'].includes(x.action)).length, bar = u.lieux.find((l) => l.genre === 'terrasse' && !l.ville), propos = [null];
  const ABS = fixes.map((x) => ({ qui: x.qui, d: Math.round((dateDuJour(x.date, 0) - dateDuJour(lundi, 0)) / 864e5) * 1440 + x.d, f: Math.round((dateDuJour(x.date, 0) - dateDuJour(lundi, 0)) / 864e5) * 1440 + x.f }));
  // amis qui habitent en ville et que leurs cours (trajet compris) laissent libres de d à f
  const amis = ref.amisDe(id).filter((q) => { const p = ref.pers.get(q); return p && !p.adulte && (ref.ville(p.logement) === ref.ville(maison) || p.rentreWE && p.logement2); });
  const libresA = (j, d, f) => amis.filter((q) => { const p = ref.pers.get(q); if (ref.ville(p.logement) !== ref.ville(maison) && !(j === 5 || j === 6 && f <= 18 * 60)) return false; return !ABS.some((x) => x.qui.includes(q) && Math.min(x.f, j * 1440 + f) > Math.max(x.d, j * 1440 + d)) && ref.obligations(ref.s.ag[q], p, j).every((o) => o.f - j * 1440 + ref.trajet(o.lieu, bar.id, p, j) <= d || o.d - j * 1440 >= f + ref.trajet(bar.id, o.lieu, p, j)); });
  // chaque jour, l'heure où le plus d'amis peuvent venir (à égalité, la plus agréable)
  if (bar && saisies < 2) for (const [j, h1, h2, mieux, dur] of [[4, 16.5, 19, 18.5, 2], [5, 14, 18, 17, 2.5], [2, 13.5, 17, 15.5, 2], [6, 14.5, 16, 15, 2]]) {
    if (ABS.some((x) => x.qui.length > 1 && Math.min(x.f, j * 1440 + 1440) > Math.max(x.d, j * 1440))) continue; // il voit déjà du monde ce jour-là
    let b = null; for (let h = h1; h <= h2; h += 0.5) { const x = { d: h * 60, f: (h + dur) * 60 }; if (j * 1440 + x.d <= apres + 60 || !OB[j].every((o) => o.f + (o.suite ? 600 : 0) + tj(o.lieu, bar.id, j) <= x.d || o.d >= x.f + tj(bar.id, o.lieu, j))) continue; const qui = libresA(j, x.d, x.f), v = qui.reduce((s, q) => s + ref.rel(id, q).aff, 0) - Math.abs(h - mieux) * 4; if (qui.length && (!b || v > b.v)) b = { j, ...x, qui, v }; } if (b) propos.push(b);
  }

  // ── Construit une semaine complète à partir d'un jeu de choix ──
  const construire = (c) => {
    const plus = iso.map(() => []), prevus = fixes.slice(), poser = (j, o) => { plus[j].push(o); prevus.push({ id: o.id, date: iso[j], d: o.d, f: o.f, lieu: o.lieu, titre: o.titre, action: o.action, qui: o.qui || [id], tache: o.tache }); };
    c.gym.forEach((j, i) => { const g = gym[j][(c.alt?.[j] || 0) % gym[j].length]; poser(j, { id: 'salle' + j, ...g, lieu: salle.id, titre: 'Séance de salle', action: 'salle' }); });
    const pr = propos[c.sortie || 0]; if (pr && !plus[pr.j].some((g) => g.d < pr.f + 45 && g.f > pr.d - 45)) poser(pr.j, { id: 'amis', d: pr.d, f: pr.f, lieu: bar.id, titre: 'Voir ses amis', action: 'verre', qui: [id, ...pr.qui] });
    const F = iso.map((_, j) => libres(j, plus[j], c.coucher)), charge = iso.map(() => 0), seances = []; let manque = 0, n = 0;
    const qualite = (j, s, d, f, x) => {
      const h = (d + f) / 120; let q = s.lieu !== maison ? 1.02 : h < 12.5 ? 1.05 : h < 16.5 ? 0.95 : h < 19.6 ? 1 : h < 21.6 ? 0.78 - c.soir : 0.5 - c.soir;
      q -= charge[j] * 0.0045 + heuresCours[j] * 0.02; if (plus[j].some((g) => g.action === 'salle' && g.f <= d)) q -= 0.12; if (j === 4 && h > 18) q -= 0.2; if (j === 5 && h > 17) q -= 0.35; if (j === 6 && h > 20) q -= 0.1;
      if (x) { const av = x.j - j; if (x.type === 'projet') { if (seances.some((y) => y.x === x && y.j === j)) q -= 0.3; if (j >= 5) q += 0.08; } else if (x.type === 'controle') { q += av <= 0 ? -0.3 : av <= 2 ? 0.12 : av === 3 ? 0.08 : av <= 5 ? 0.04 : -0.05; if (seances.some((y) => y.x === x && y.j === j)) q -= 0.25; } else q += av <= 0 ? -0.15 : Math.min(3, av) * 0.015; } return q;
    };
    const caser = (x, min, titre, action = 'reviser') => {
      let b = null; for (let j = 0; j < 7; j++) for (const s of F[j]) { const lim = x ? Math.min(s.f, x.fin - j * 1440) : s.f; for (let d = s.d; d + min <= lim; d += 15) { const q = qualite(j, s, d, d + min, x); if (!b || q > b.q) b = { q, j, s, d }; } } if (!b) return false;
      const { j, s, d } = b, f = d + min; F[j].splice(F[j].indexOf(s), 1); for (const [a, z] of [[s.d, d - 10], [f + 10, s.f]]) if (z - a >= 25) F[j].push({ d: a, f: z, lieu: s.lieu }); charge[j] += min; seances.push({ x, j, d, f }); poser(j, { id: (x?.id || 'fond') + '-' + n++, d, f, lieu: s.lieu, titre, action, tache: x?.id }); return true;
    };
    for (const x of taches) { let r = x.reste; const act = x.type === 'projet' ? 'projet' : 'reviser'; while (r >= 10) { const m = x.type === 'projet' && r >= 120 ? 60 : r <= 60 ? Math.max(25, r) : r < 100 ? arr5(r / 2) : 50; const ti = x.type === 'controle' ? `Réviser : ${x.matiere || x.titre || 'contrôle'}` : x.titre || `Devoir${x.matiere ? ' : ' + x.matiere : ''}`; if (caser(x, m, ti, act)) r -= m; else if (m > 25 && caser(x, 25, ti, act)) r -= 25; else break; } if (r >= 10) manque += r; }
    if (c.fond) for (const j of [0, 1, 2, 3, 6]) if (charge[j] < c.fond - 10) { const garde = F.map((l, k) => k === j ? l : []), tmp = F.splice(0, 7, ...garde); caser(null, Math.max(25, c.fond - charge[j]), 'Relire ses cours'); const ici = F[j]; F.splice(0, 7, ...tmp); F[j] = ici; }
    return { prevus, manque, seances };
  };
  const R = (c) => ({ coucher: c.coucher, coucherWE: c.coucher + 0.75, sport: 0, repos: 1, creneau: null, revision: 0, sorties: 0, sortiesSemaine: false });
  let essais = 0; const vu = new Map(), evaluer = (c, g = 0) => {
    const k = JSON.stringify([c.coucher, c.gym, c.alt, c.sortie, c.fond, c.soir, g]); if (vu.has(k)) return vu.get(k); const { prevus, manque } = construire(c), s = new Simulation(monde(prevus), { muet: true, strategie: 'perso', routine: R(c), graine: g ? hacher(graine, g) : graine }); while (s.t < 7 * 1440) s.pas(); essais++;
    const v = { score: moyenne(s.bilans.map((b) => b.score)), note: ref.valeur(s, A) - manque * 0.15 + (propos[c.sortie]?.qui.some((q) => ref.pers.get(q).rentreWE) ? 0.7 : 0) - (perso.salle ? (perso.salle - c.gym.length) * 1.5 : c.gym.length * 0.12) - (c.fond || 0) * 0.006 }; vu.set(k, v); return v;
  };
  // ── Recherche ──
  let best = null, dernier = 0; const tester = async (c, k) => { const v = evaluer(c); if (!best || v.note > best.v.note + 0.02) best = { c, v }; if (performance.now() - dernier > 60) { dernier = performance.now(); dire({ k, n: essais, score: best.v.score }); await souffle(); } };
  const depart = { coucher: 22.5, gym: [], alt: {}, sortie: Math.min(1, propos.length - 1), fond: 30, soir: 0 }; let i = 0;
  for (const g of C0) await tester({ ...depart, gym: g }, 0.5 * i++ / C0.length);
  const VOISINS = (c) => [...[21.5, 22, 22.5, 23, 23.5].map((v) => ({ ...c, coucher: v })), ...propos.map((_, v) => ({ ...c, sortie: v })), ...[0, 30, 45, 60].map((v) => ({ ...c, fond: v })), ...[0, 0.25].map((v) => ({ ...c, soir: v })), ...c.gym.filter((j) => gym[j].length > 1).flatMap((j) => gym[j].map((_, v) => ({ ...c, alt: { ...c.alt, [j]: v } }))), ...C0.filter((g) => { const a = new Set(g), b = new Set(c.gym); return g.length && [...a].filter((x) => !b.has(x)).length + [...b].filter((x) => !a.has(x)).length <= 2; }).map((g) => ({ ...c, gym: g }))];
  for (let tour = 0; tour < 3; tour++) { const avantT = best.v.note, l = VOISINS(best.c); for (let q = 0; q < l.length; q++) await tester(l[q], 0.5 + (tour + q / l.length) * 0.15); if (best.v.note <= avantT + 0.02) break; }

  // ── Résultat : la semaine retenue, vécue en détail ──
  const c = best.c, { prevus, manque, seances } = construire(c), s = new Simulation(monde(prevus), { strategie: 'perso', routine: R(c), graine }); while (s.t < 7 * 1440 + 420) s.pas();
  const t = new Simulation(monde(fixes), { muet: true, strategie: 'spontane', graine }); while (t.t < 7 * 1440) t.pas(); dire({ k: 1, n: essais, score: best.v.score });
  const der = s.s.ag[id].act; if (der.id === 'dormir') s.fil[id].push({ a: 'dormir', l: der.lieu, d: der.d, f: der.f });
  const B = s.bilans.slice(0, 7), fil = s.fil[id].filter((x) => x.d < 7 * 1440).map((x) => ({ a: x.a, l: x.l, d: x.d, f: x.f, ti: x.ti, pr: x.pr, m: x.m, av: x.av }));
  const nuits = iso.map((_, j) => fil.find((x) => x.a === 'dormir' && x.d > j * 1440 + 19 * 60 && x.d < (j + 1) * 1440 + 4 * 60)).map((x) => x ? { d: x.d, f: x.f } : null);
  return {
    lundi, calcule: Date.now(), essais, routine: R(c), prevus, fil, nuits, score: moyenne(B.map((b) => b.score)), spontane: moyenne(t.bilans.slice(0, 7).map((b) => b.score)), jours: B.map((b) => ({ score: b.score, sommeil: b.sommeilH, energie: b.energie })),
    salle: c.gym.map((j) => { const g = gym[j][(c.alt?.[j] || 0) % gym[j].length]; return { j, d: g.d, f: g.f }; }), coucher: c.coucher, manque,
    taches: mesItems.filter((x) => x.type === 'devoir' || x.type === 'controle').map((x) => { const q = seances.filter((y) => y.x?.id === x.id), r = taches.find((y) => y.id === x.id), fait = q.reduce((a, y) => a + y.f - y.d, 0); return { id: x.id, seances: q.map(({ j, d, f }) => ({ j, d, f })).sort((a, b) => a.j * 1440 + a.d - b.j * 1440 - b.d), manque: r ? Math.max(0, r.reste - fait) : 0, loin: r?.loin || 0 }; }),
    conflits: fixes.filter((x) => x.saisi).flatMap((x) => { const a = Math.round((dateDuJour(x.date, 0) - dateDuJour(lundi, 0)) / 864e5) * 1440; return coursTous.filter((o) => Math.min(a + x.f, o.f) - Math.max(a + x.d, o.d) >= 15).map((o) => ({ id: x.id, titre: o.titre, j: o.j })); }), doublons: fixes.flatMap((x, i) => fixes.slice(0, i).filter((y) => { const q = (z, k) => Math.round((dateDuJour(z.date, 0) - dateDuJour(lundi, 0)) / 864e5) * 1440 + z[k]; return Math.min(q(x, 'f'), q(y, 'f')) - Math.max(q(x, 'd'), q(y, 'd')) >= 15; }).map((y) => ({ id: x.id, titre: y.titre }))), travail: seances.reduce((a, y) => a + (y.x === projet && projet ? 0 : y.f - y.d), 0), projet: projet ? seances.filter((y) => y.x === projet).map(({ j, d, f }) => ({ j, d, f })).sort((a, b) => a.j - b.j) : [], propose: (() => { const x = prevus.find((y) => y.id === 'amis'); return x ? { j: iso.indexOf(x.date), d: x.d, f: x.f, lieu: x.lieu, qui: x.qui.filter((q) => q !== id) } : null; })(),
    // invités pris par leurs cours ou leur travail à l'heure d'un événement saisi
    retards: fixes.filter((x) => x.saisi).flatMap((x) => x.qui.filter((q) => q !== id).flatMap((q) => {
      const p = ref.pers.get(q), loin = x.action === 'absent'; if (!p) return []; const n = Math.max(1, Math.ceil(x.f / 1440)), g = [];
      for (let k = 0; k < n; k++) for (const c of agendaDu(u, p, isoDate(dateDuJour(x.date, k)))) { const a = k * 1440 + hm(c.h1), b = k * 1440 + hm(c.h2); if (c.type !== 'autre' && !c.provisoire && u.lieux.some((l) => l.id === c.lieu) && a < x.f && (loin ? b > x.d : b + ref.trajet(c.lieu, x.lieu, p, 0) > x.d + 10)) g.push({ f: b, la: b + ref.trajet(c.lieu, x.lieu, p, 0), type: c.type }); }
      if (!g.length) return []; const der = g.reduce((a, b) => b.f > a.f ? b : a), la = Math.ceil(der.la / 5) * 5; return [{ id: x.id, qui: q, n: g.length, type: der.type, f: der.f, la, vient: x.f - la >= 30, loin }];
    }))
  };
}
// Signature des données qui comptent : si elle change, la semaine est à recalculer
export const empreinte = (u, lundi) => { const p = u.personnages.find((x) => x.principal) || u.personnages[0]; return hacher(0, JSON.stringify([lundi, u.aFaire, p.agenda, p.trajets, p.besoinSommeil, p.traits, p.projet, p.salle, p.midi, u.personnages.map((q) => [q.id, q.logement, q === p ? 0 : q.agenda]), u.reglages.semaineA, u.covoiturages, u.poids, u.reglages.vacances, u.lieux.map((l) => [l.id, Math.round(l.x), Math.round(l.z), l.genre, l.ouvert])])); };
