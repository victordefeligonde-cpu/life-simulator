// Rapport final : chaque chiffre et chaque phrase viennent des journées simulées.
import { moyenne, borne, versHM, dureeTxt, virgule, maj, ecartType, JOURS } from '../util.js';
import { CRENEAUX, STRATEGIES } from './actions.js';
import { INDICATEURS } from './bilan.js';

// Régression linéaire (moindres carrés) : effet de chaque habitude, les autres étant tenues égales
function regression(X, y) {
  const n = X.length, p = X[0].length, A = Array.from({ length: p }, () => new Float64Array(p + 1));
  for (let i = 0; i < n; i++) for (let a = 0; a < p; a++) { for (let b = 0; b < p; b++) A[a][b] += X[i][a] * X[i][b]; A[a][p] += X[i][a] * y[i]; }
  for (let a = 0; a < p; a++) A[a][a] += 1e-3;
  for (let c = 0; c < p; c++) {
    let m = c; for (let r = c + 1; r < p; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r;
    [A[c], A[m]] = [A[m], A[c]];
    for (let r = 0; r < p; r++) if (r !== c) { const k = A[r][c] / A[c][c]; for (let q = c; q <= p; q++) A[r][q] -= k * A[c][q]; }
  }
  return A.map((l, i) => l[p] / l[i]);
}

const HABITUDES = [
  { id: 'coucher', nom: 'Se coucher avant 23 h', t: (b) => b.coucher !== null && b.coucher <= 23, si: (b) => b.coucher !== null },
  { id: 'huit', nom: 'Dormir 8 h ou plus', t: (b) => b.sommeilH >= 8 },
  { id: 'revision', nom: 'Réviser entre 40 min et 1 h 40', t: (b) => b.etude >= 40 && b.etude <= 100 },
  { id: 'revisionL', nom: 'Réviser plus de 1 h 40', t: (b) => b.etude > 100 },
  { id: 'sport', nom: 'Faire une séance de sport', t: (b) => b.sport >= 30 },
  { id: 'amis', nom: 'Passer 1 h ou plus avec ses amis', t: (b) => b.amis >= 60 },
  { id: 'famille', nom: 'Dîner en famille', t: (b) => b.dinerFam > 0 },
  { id: 'petitdej', nom: 'Prendre un petit-déjeuner', t: (b) => b.petitdej > 0 },
  { id: 'ecran', nom: 'Rester sur un écran après 23 h', t: (b) => b.ecranTard > 0 },
  { id: 'tard', nom: 'Sortir tard une veille de cours', t: (b) => b.sortieTard > 0 }
];

export function classerHabitudes(series) {
  const X = [], y = [], n = HABITUDES.map(() => 0);
  for (const B of series) for (let j = 1; j < B.length - 1; j++) {
    const b = B[j], f = HABITUDES.map((h, i) => { const v = h.t(b) ? 1 : 0; n[i] += v; return v; });
    X.push([1, ...f, b.js >= 5 ? 1 : 0, b.js === 4 ? 1 : 0, b.malade, B[j - 1].score / 10, B[j - 1].repos / 10]);
    y.push((b.score + B[j + 1].score) / 2);
  }
  if (X.length < 60) return [];
  const c = regression(X, y);
  return HABITUDES.map((h, i) => ({ id: h.id, nom: h.nom, effet: c[i + 1], n: n[i], part: n[i] / X.length })).filter((h) => h.n >= Math.max(40, X.length * 0.02) && h.n <= X.length * 0.98).sort((a, b) => b.effet - a.effet);
}

const groupe = (liste, cle, val) => {
  const m = new Map();
  for (const x of liste) { const k = cle(x); if (k === null || k === undefined) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(val(x)); }
  return [...m].map(([k, v]) => ({ k, v: moyenne(v), n: v.length })).sort((a, b) => (a.k > b.k ? 1 : -1));
};

export function construireRapport({ u, observe, comparaison, optimum, nom }) {
  const series = [...(observe?.bilans.length > 3 ? [observe.bilans] : []), ...Object.values(comparaison).flatMap((c) => c.runs.map((r) => r.bilans)), ...optimum.tousJours];
  const jours = series.flatMap((B) => B.map((b, i) => ({ ...b, dem: B[i + 1], veille: B[i - 1] })));
  const ressenti = (b) => (b.ind.energie + b.ind.bienetre) / 2;
  const R = { nbJours: jours.length, nbMois: series.length };

  // Sommeil : énergie et bien-être du jour selon la durée de la nuit précédente (jours de cours)
  const semaine = jours.filter((b) => b.cours > 60 && b.sommeilH > 0);
  R.sommeil = groupe(semaine, (b) => Math.round(borne(b.sommeilH, 5.5, 10) * 2) / 2, ressenti).filter((g) => g.n >= 60);
  const maxS = Math.max(...R.sommeil.map((g) => g.v)); // plus petite durée à moins de 1,5 point du maximum
  R.sommeilIdeal = (R.sommeil.find((g) => g.v >= maxS - 1.5) || R.sommeil[0])?.k ?? 8;
  const levers = semaine.map((b) => b.lever).filter(Boolean).sort((a, b) => a - b), lever = levers[Math.floor(levers.length / 2)] ?? 7;
  R.lever = lever; R.coucherConseille = lever + 24 - R.sommeilIdeal;

  // Créneau de sport : ressenti le jour même et le lendemain, corrigé du type de journée
  const ref = {}; for (const g of groupe(jours.filter((b) => b.dem), (b) => b.js, (b) => (ressenti(b) + ressenti(b.dem)) / 2)) ref[g.k] = g.v;
  R.creneaux = groupe(jours.filter((b) => b.dem && b.creneau), (b) => b.creneau, (b) => (ressenti(b) + ressenti(b.dem)) / 2 - ref[b.js]).filter((g) => g.n >= 15).sort((a, b) => b.v - a.v);
  R.meilleurCreneau = R.creneaux[0]?.k ?? 'apres-cours';
  R.jourSport = groupe(jours.filter((b) => b.dem && b.sport >= 30), (b) => b.js, (b) => (ressenti(b) + ressenti(b.dem)) / 2 - ref[b.js]).filter((g) => g.n >= 10).sort((a, b) => b.v - a.v);

  // Par mois simulé : fréquence de sport, amis, révisions, régularité
  const E = [...optimum.essais, ...Object.values(comparaison).flatMap((c) => c.runs.map((r) => ({ ...r, bienetre: r.ind.bienetre })))];
  const tri = (cle, val) => groupe(E, cle, val).filter((g) => g.n >= 2);
  R.frequence = tri((e) => Math.round(borne(e.seances, 0, 6)), (e) => e.score);
  R.formeFreq = tri((e) => Math.round(borne(e.seances, 0, 6)), (e) => e.forme);
  R.amis = tri((e) => Math.round(borne(e.amis, 4, 24) / 4) * 4, (e) => e.score);
  R.etude = tri((e) => Math.round(borne(e.etude, 20, 180) / 30) * 30, (e) => e.score);
  R.etudeNiveau = tri((e) => Math.round(borne(e.etude, 20, 180) / 30) * 30, (e) => e.niveau);
  R.sorties = tri((e) => Math.round(borne(e.sorties, 0, 6)), (e) => e.score);
  const meilleur = (l) => l.filter((g) => g.n >= 3).sort((a, b) => b.v - a.v)[0] || l[0];

  // Sortie tardive la veille d'un cours
  const veilles = jours.filter((b) => b.dem && b.dem.cours > 60);
  const av = veilles.filter((b) => b.sortieTard), sans = veilles.filter((b) => !b.sortieTard);
  R.sortieTard = av.length >= 40 ? { n: av.length, energie: moyenne(av.map((b) => b.dem.energie)) - moyenne(sans.map((b) => b.dem.energie)), sommeil: moyenne(av.map((b) => b.dem.sommeilH)) - moyenne(sans.map((b) => b.dem.sommeilH)) } : null;

  // Notes selon les révisions des trois jours précédents
  const notes = []; for (const B of series) B.forEach((b, i) => b.notes.forEach((n) => notes.push({ n, r: (B[i - 1]?.etude || 0) + (B[i - 2]?.etude || 0) + (B[i - 3]?.etude || 0) })));
  R.notes = groupe(notes, (x) => x.r < 60 ? 0 : x.r < 180 ? 1 : x.r < 300 ? 2 : 3, (x) => x.n).filter((g) => g.n >= 12);
  R.nbNotes = notes.length;
  R.energieJour = groupe(jours, (b) => b.js, (b) => b.energie);
  R.habitudes = classerHabitudes(series);
  const reg = [...E].sort((a, b) => a.ecartCoucher - b.ecartCoucher), tiers = Math.floor(reg.length / 3);
  R.regularite = { reguliers: moyenne(reg.slice(0, tiers).map((e) => e.score)), irreguliers: moyenne(reg.slice(-tiers).map((e) => e.score)), seuil: reg[tiers]?.ecartCoucher ?? 0 };

  // Classement des stratégies
  R.classement = [...Object.values(comparaison), { cle: 'optimum', ...optimum }].sort((a, b) => b.score - a.score).map((c) => ({ ...c, runs: undefined, essais: undefined, tousJours: undefined, nom: c.cle === 'optimum' ? 'Meilleure routine trouvée' : STRATEGIES[c.cle].nom }));
  const O = optimum.R, spont = comparaison.spontane;
  R.optimum = { R: O, score: optimum.score, ind: optimum.ind, seances: optimum.seances, etude: optimum.etude, amis: optimum.amis, sorties: optimum.sorties, sommeil: optimum.sommeil, coucher: optimum.coucher, niveau: optimum.niveau, niveau0: optimum.niveau0, forme: optimum.forme, energie: optimum.energie, stress: optimum.stress, mois: optimum.mois, courbe: optimum.courbe };
  R.gain = spont ? optimum.score - spont.score : 0;
  R.observe = observe ? { ...observe, bilans: observe.bilans.map((b) => ({ j: b.j, js: b.js, score: b.score })) } : null;

  // ── Phrases ──
  // Créneau réellement le plus utilisé pendant les meilleurs mois
  const cr = {}; for (const q of optimum.runs) for (const b of q.bilans) if (b.creneau) cr[b.creneau] = (cr[b.creneau] || 0) + 1;
  const creneauO = Object.keys(cr).sort((a, b) => cr[b] - cr[a])[0] || O.creneau;
  R.optimum.creneau = creneauO;
  const N = nom, seances = Math.round(optimum.seances), nb = ['aucune séance', 'une séance', 'deux séances', 'trois séances', 'quatre séances', 'cinq séances', 'six séances', 'sept séances'][seances] || `${seances} séances`;
  const C = optimum.courbes, oj = optimum.runs.flatMap((r) => r.bilans), veilleCours = oj.filter((b) => b.coucher && b.cours > 60);
  const co = moyenne(veilleCours.map((b) => b.coucher)), dort = moyenne(veilleCours.map((b) => b.sommeilH)), q15 = (h) => Math.round(h * 4) / 4;
  const parJour = groupe(oj.filter((b) => b.sport >= 30), (b) => b.js, () => 1).sort((x, y) => y.n - x.n);
  // La réponse en quatre lignes : coucher, récupération, salle, travail
  R.routine = {
    coucher: { h: q15(co), lever: R.lever, sommeil: dort },
    recup: { sommeil: dort, repos: O.repos * 24, jours: Math.max(0, 7 - seances) },
    salle: { n: seances, creneau: creneauO, jours: parJour.slice(0, Math.max(1, seances)).map((g) => g.k).sort(), duree: Math.round(optimum.seance / 5) * 5 || 75 },
    travail: { min: Math.round(optimum.etude / 5) * 5, semaine: Math.round(moyenne(oj.filter((b) => b.js < 5).map((b) => b.etude)) / 5) * 5, weekend: Math.round(moyenne(oj.filter((b) => b.js >= 5).map((b) => b.etude)) / 5) * 5 },
    sorties: Math.round(optimum.sorties)
  };
  // Rendement : points de score gagnés par heure quotidienne investie dans chaque réglage
  const choisi = (l) => C[l].find((x) => x.v === O[l]) || C[l][0];
  const rendement = (l, zero, heures) => { const a = choisi(l), z = zero(C[l]), h = heures(a, z); return { gain: a.s - z.s, heures: h, taux: h > 0.2 ? (a.s - z.s) / h : null }; };
  R.rendement = [
    { id: 'sommeil', nom: 'Se coucher plus tôt', icone: 'moon', ref: 'par rapport à un coucher à 00:30', ...rendement('coucher', (c) => c.at(-1), (a, z) => a.sommeil - z.sommeil) },
    { id: 'travail', nom: 'Travailler', icone: 'pencil', ref: 'par rapport à un mois sans révisions prévues', ...rendement('revision', (c) => c[0], (a, z) => (a.etude - z.etude) / 60) },
    { id: 'salle', nom: 'Aller à la salle', icone: 'dumbbell', ref: 'par rapport à un mois sans séance prévue', ...rendement('sport', (c) => c[0], (a, z) => (a.seances - z.seances) * 1.4 / 7) }
  ].filter((x) => x.gain !== undefined).sort((x, y) => y.gain - x.gain);
  R.courbes = C; R.etapes = optimum.etapes;
  const il = u.personnages.find((p) => p.principal)?.genre === 'f' ? 'Elle' : 'Il';
  R.verdict = `${N} se couche vers ${versHM(R.routine.coucher.h * 60)} les veilles de cours et dort ${dureeTxt(Math.round(dort * 12) * 5)}. ${seances ? `${il} fait ${nb} de salle par semaine, surtout ${CRENEAUX[creneauO].toLowerCase()}, avec au moins ${O.repos * 24} h de récupération entre deux.` : `${il} ne s'impose pas de séance de salle.`} ${il} travaille ${dureeTxt(R.routine.travail.semaine)} par jour en semaine et ${R.routine.travail.weekend >= 10 ? dureeTxt(R.routine.travail.weekend) + ' par jour le week-end' : 'se repose le week-end'}. ${il} garde ${R.routine.sorties <= 1 ? 'une sortie' : R.routine.sorties + ' sorties'} par semaine.`;
  const bA = meilleur(R.amis), bE = meilleur(R.etude), bF = meilleur(R.frequence);
  const s0 = R.sommeil[0], reco = [];
  const serie = (l, dire) => C[l].map((x) => `${dire(x.v)} : ${virgule(x.s)}`).join(' ; ');
  if (R.sommeil.length > 1) reco.push({ id: 'sommeil', icone: 'moon', titre: `Se coucher vers ${versHM(R.routine.coucher.h * 60)} les veilles de cours`, txt: `Dans les mois simulés, le ressenti de ${N} passe de ${Math.round(s0.v)} après ${virgule(s0.k, s0.k % 1 ? 1 : 0)} h de sommeil à ${Math.round(maxS)} au mieux. Viser 00:30 au lieu de ${versHM(O.coucher * 60)} coûterait ${virgule(choisi('coucher').s - C.coucher.at(-1).s)} points de score.`, n: semaine.length });
  if (seances) reco.push({ id: 'recup', icone: 'battery-charging', titre: `Laisser ${O.repos * 24} h entre deux séances`, txt: `Score selon la récupération : ${serie('repos', (v) => v * 24 + ' h')}. ${C.repos.every((x) => Math.abs(x.s - C.repos[0].s) < 0.6) ? 'Les écarts sont faibles : la plus longue récupération est gardée, parce qu\'elle demande le moins d\'effort.' : 'La récupération évite d\'empiler la fatigue musculaire.'}`, n: E.length });
  const zone = (l, marge = 1) => { const ok = l.filter((g) => g.n >= 3), m = Math.max(...ok.map((g) => g.v)), z = ok.filter((g) => g.v >= m - marge).map((g) => g.k); return { a: Math.min(...z), b: Math.max(...z), m }; };
  const zA = zone(R.amis), zF = zone(R.frequence), zE = zone(R.etude), eO = Math.round(optimum.etude / 10) * 10;
  const entre = (z, f) => z.a === z.b ? `autour de ${f(z.a)}` : `entre ${f(z.a)} et ${f(z.b)}`;
  if (bF) reco.push({ id: 'sport', icone: 'dumbbell', titre: seances ? `${maj(nb)} de salle par semaine` : 'Ne pas s\'imposer de séances de sport', txt: `Les meilleurs mois se situent ${entre(zF, (k) => k)} séances par semaine.${seances && zF.b > zF.a && zF.b > seances ? ' En faire plus ne rapporte presque rien : le plus léger est gardé.' : ''} Score selon le moment prévu : ${serie('creneau', (v) => CRENEAUX[v].toLowerCase())}.`, n: E.length });
  if (bE) {
    const haut = R.etude.filter((g) => g.n >= 3).at(-1), hN = R.etudeNiveau.find((g) => g.k === haut.k), oN = R.etudeNiveau.find((g) => g.k === bE.k);
    const suite = haut.k > bE.k && hN && oN && hN.v > oN.v ? `À ${dureeTxt(haut.k)} par jour, la moyenne monte encore (${virgule(hN.v)} contre ${virgule(oN.v)}/20), mais la fatigue fait baisser le score global à ${virgule(haut.v)}. ` : '';
    reco.push({ id: 'etude', icone: 'pencil', titre: `Travailler environ ${dureeTxt(eO)} par jour`, txt: `Les meilleurs scores se trouvent ${entre(zE, dureeTxt)} par jour. ${suite}${R.notes.length > 1 ? `Les contrôles bien préparés dans les trois jours donnent ${virgule(R.notes.at(-1).v)}/20 en moyenne, contre ${virgule(R.notes[0].v)}/20 avec peu de révisions.` : ''}`, n: R.nbNotes });
  }
  if (bA) reco.push({ id: 'amis', icone: 'users', titre: `Environ ${Math.round(optimum.amis)} h par semaine avec ses amis`, txt: `C'est le temps passé avec eux pendant les meilleurs mois. Sur l'ensemble des essais, les bons scores vont ${zA.a === zA.b ? `d'environ ${zA.a} h` : `de ${zA.a} à ${zA.b} h`} par semaine${R.amis.length > 2 && R.amis.at(-1).k > zA.b ? `, puis baissent (${virgule(R.amis.at(-1).v)}/100 à ${R.amis.at(-1).k} h et plus)` : ''}.`, n: E.length });
  if (R.sortieTard) reco.push({ id: 'sorties', icone: 'glass-water', titre: R.sortieTard.energie < -1 ? 'Garder les soirées pour les veilles de repos' : 'Les sorties en semaine restent possibles', txt: `Après une sortie tardive la veille d'un cours, ${N} dort ${R.sortieTard.sommeil < 0 ? dureeTxt(-R.sortieTard.sommeil * 60) + ' de moins' : 'autant'} et son énergie du lendemain change de ${virgule(R.sortieTard.energie)} points.`, n: R.sortieTard.n });
  reco.push({ id: 'regularite', icone: 'repeat', titre: 'Garder des horaires de coucher réguliers', txt: `Les mois les plus réguliers obtiennent ${virgule(R.regularite.reguliers)}/100 de moyenne, les plus irréguliers ${virgule(R.regularite.irreguliers)}/100.`, n: E.length });
  const eMin = [...R.energieJour].sort((a, b) => a.v - b.v)[0];
  if (eMin) reco.push({ id: 'energie', icone: 'zap', titre: `Alléger le ${JOURS[eMin.k].toLowerCase()}`, txt: `C'est le jour où son énergie est la plus basse (${Math.round(eMin.v)} % en moyenne). Mieux vaut y éviter une grosse séance ou une sortie tardive.`, n: eMin.n });
  R.recommandations = reco.filter((r) => r.id !== 'regularite' || R.regularite.reguliers > R.regularite.irreguliers);

  // Équilibre lycée et loisirs sur le mois observé
  const part = (B, c) => B.reduce((s, b) => s + c.reduce((q, k) => q + (b.cat[k] || 0), 0), 0) / Math.max(1, B.length) / 60;
  const eq = (B) => ({ lycee: part(B, ['cours', 'etude']), loisirs: part(B, ['amis', 'loisir', 'sport', 'famille']), sommeil: part(B, ['sommeil']), reste: part(B, ['repas', 'quotidien', 'trajet', 'travail']) });
  R.equilibre = { observe: observe ? eq(observe.bilans) : null, spontane: eq(comparaison.spontane.runs.flatMap((r) => r.bilans)), optimum: eq(optimum.runs.flatMap((r) => r.bilans)) };
  return R;
}
export { HABITUDES, INDICATEURS };
