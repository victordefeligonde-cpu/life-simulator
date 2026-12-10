// Catalogue des actions et calcul d'utilité.
// Chaque action expose `score(a, p, c, F)` : F(code, valeur) ajoute un facteur.
// Les facteurs servent ensuite à expliquer la décision en français.
import { borne } from '../util.js';

// eff : effets par heure -> e énergie, h humeur, s stress, so sociabilité, f faim, m motivation
export const ACTIONS = {
  dormir: { nom: 'se coucher', ing: 'dort', titre: 'Nuit', icone: 'moon', cat: 'sommeil', spot: 'lit', chezSoi: true, dur: [360, 600], eff: {} },
  sieste: { nom: 'faire une sieste', ing: 'fait une sieste', titre: 'Sieste', icone: 'moon', cat: 'sommeil', spot: 'lit', chezSoi: true, dur: [25, 60], eff: { e: 17, h: 1, s: -5 } },
  preparer: { nom: 'se préparer', ing: 'se prépare', titre: 'Se préparer', icone: 'shower-head', cat: 'quotidien', spot: 'douche', chezSoi: true, dur: [15, 25], eff: { e: 5, h: 2 } },
  petitdej: { nom: 'prendre son petit-déjeuner', ing: 'prend son petit-déjeuner', titre: 'Petit-déjeuner', icone: 'croissant', cat: 'repas', spot: 'table', chezSoi: true, dur: [15, 25], repas: 45, eff: { e: 8, h: 3, so: 3 } },
  dejeuner: { nom: 'déjeuner à la maison', ing: 'déjeune', titre: 'Déjeuner', icone: 'utensils', cat: 'repas', spot: 'table', chezSoi: true, dur: [30, 45], repas: 62, eff: { h: 3, so: 4 } },
  cantine: { nom: 'manger à la cantine', ing: 'mange à la cantine', titre: 'Cantine', icone: 'utensils', cat: 'repas', spot: 'cantine', genres: ['ecole', 'bureau'], monEcole: true, dur: [35, 50], repas: 60, eff: { h: 3, so: 11, s: -3 } },
  dejdehors: { nom: 'manger dehors près du lycée', ing: 'déjeune dehors', titre: 'Déjeuner dehors', icone: 'utensils', cat: 'repas', spot: 'resto', genres: ['resto'], midi: true, dur: [30, 40], repas: 60, eff: { h: 5, so: 10, s: -5 } },
  diner: { nom: 'dîner en famille', ing: 'dîne', titre: 'Dîner', icone: 'utensils', cat: 'famille', spot: 'table', chezSoi: true, dur: [35, 50], repas: 65, eff: { h: 5, so: 9, s: -4 } },
  grignoter: { nom: 'grignoter', ing: 'grignote quelque chose', titre: 'En-cas', icone: 'croissant', cat: 'repas', spot: 'cuisine', chezSoi: true, dur: [10, 10], repas: 22, eff: { h: 2 } },
  souffler: { nom: 'souffler un peu', ing: 'souffle un peu', titre: 'Pause à la maison', icone: 'sofa', cat: 'loisir', spot: 'canape', chezSoi: true, dur: [20, 40], eff: { e: 2, h: 1, s: -4 } },
  telephone: { nom: 'traîner sur son téléphone', ing: 'traîne sur son téléphone', titre: 'Téléphone', icone: 'smartphone', cat: 'loisir', spot: 'lit-assis', chezSoi: true, dur: [30, 60], ecran: true, eff: { e: -1, h: 1, s: -2, so: 2 } },
  jeux: { nom: 'jouer à l\'ordi', ing: 'joue à l\'ordi', titre: 'Ordi', icone: 'gamepad-2', cat: 'loisir', spot: 'ordi', chezSoi: true, jeune: true, dur: [45, 110], ecran: true, eff: { e: -2, h: 6, s: -8, so: 3 } },
  tele: { nom: 'regarder la télé', ing: 'regarde la télé au salon', titre: 'Télé', icone: 'tv', cat: 'loisir', spot: 'canape', chezSoi: true, dur: [40, 100], ecran: true, eff: { e: 1, h: 4, s: -6, so: 4 } },
  famille: { nom: 'passer du temps en famille', ing: 'passe du temps en famille', titre: 'En famille', icone: 'heart', cat: 'famille', spot: 'canape', chezSoi: true, dur: [40, 80], eff: { h: 5, s: -6, so: 9 } },
  lire: { nom: 'lire au calme', ing: 'lit au calme', titre: 'Lecture', icone: 'book-open', cat: 'loisir', spot: 'canape', chezSoi: true, adulte: true, dur: [40, 90], eff: { e: 2, h: 3, s: -8 } },
  jardin: { nom: 'prendre l\'air au jardin', ing: 'est au jardin', titre: 'Jardin', icone: 'trees', cat: 'loisir', spot: 'jardin', chezSoi: true, exterieur: true, dur: [40, 90], eff: { e: -3, h: 5, s: -9, so: 2 } },
  cuisiner: { nom: 'préparer le repas', ing: 'prépare le repas', titre: 'Cuisine', icone: 'utensils', cat: 'quotidien', spot: 'cuisine', chezSoi: true, adulte: true, dur: [30, 45], eff: { h: 1, so: 3 } },
  reviser: { nom: 'réviser', ing: 'révise à son bureau', titre: 'Révisions', icone: 'pencil', cat: 'etude', spot: 'bureau', chezSoi: true, eleve: true, dur: [45, 90], etude: 1, eff: { e: -6, h: -2.5 } },
  biblio: { nom: 'réviser à la médiathèque', ing: 'révise à la médiathèque', titre: 'Médiathèque', icone: 'library', cat: 'etude', spot: 'lecture', genres: ['biblio'], eleve: true, groupe: 'possible', dur: [60, 120], etude: 1.15, eff: { e: -6, h: -0.5, so: 4 } },
  jouer: { nom: 'jouer aux Lego et aux Playmobil', ing: 'joue aux Lego et aux Playmobil', titre: 'Lego et Playmobil', icone: 'gamepad-2', cat: 'loisir', spot: 'tapis', chezSoi: true, dur: [45, 110], eff: { e: -3, h: 8, s: -9, so: 2 } },
  poissons: { nom: 's\'occuper de son aquarium', ing: 's\'occupe de son aquarium', titre: 'Aquarium', icone: 'heart', cat: 'loisir', spot: 'aquarium', chezSoi: true, dur: [20, 45], eff: { e: -1, h: 7, s: -9 } },
  projet: { nom: 'avancer sur son projet', ing: 'avance sur son projet', titre: 'Son projet', icone: 'zap', cat: 'travail', spot: 'bureau', chezSoi: true, dur: [45, 90], eff: { e: -4, h: 3.5, s: -2 } },
  salle: { nom: 'aller à la salle', ing: 's\'entraîne', titre: 'Séance de sport', icone: 'dumbbell', cat: 'sport', spot: 'sport', genres: ['sport'], groupe: 'possible', dur: [60, 95], sport: 1, eff: { e: -15, h: 7, s: -13, f: -8, so: 3 } },
  courir: { nom: 'aller courir', ing: 'court au parc', titre: 'Footing', icone: 'footprints', cat: 'sport', spot: 'course', genres: ['parc'], exterieur: true, dur: [35, 55], sport: 0.85, eff: { e: -17, h: 7, s: -14, f: -8 } },
  foot: { nom: 'jouer au foot au city-stade', ing: 'joue au foot', titre: 'Foot', icone: 'volleyball', cat: 'sport', spot: 'match', genres: ['stade'], exterieur: true, jeune: true, groupe: 'requis', dur: [60, 100], sport: 0.8, eff: { e: -14, h: 9, s: -13, f: -8, so: 17 } },
  verre: { nom: 'boire un verre', ing: 'boit un verre', titre: 'Un verre', icone: 'glass-water', cat: 'amis', spot: 'terrasse', genres: ['terrasse'], groupe: 'requis', payant: true, sortie: true, dur: [75, 150], eff: { e: -3, h: 9, s: -9, so: 22, f: 4 } },
  manger: { nom: 'manger dehors', ing: 'mange dehors', titre: 'Repas dehors', icone: 'utensils', cat: 'amis', spot: 'resto', genres: ['resto'], groupe: 'possible', payant: true, repas: 62, dur: [45, 75], eff: { h: 6, s: -5, so: 13 } },
  cine: { nom: 'aller au cinéma', ing: 'est au cinéma', titre: 'Cinéma', icone: 'clapperboard', cat: 'amis', spot: 'cine', genres: ['cinema'], groupe: 'requis', payant: true, sortie: true, dur: [125, 140], eff: { e: -1, h: 8, s: -10, so: 10 } },
  balade: { nom: 'se balader', ing: 'se balade', titre: 'Balade', icone: 'footprints', cat: 'amis', spot: 'balade', genres: ['parc', 'centre'], exterieur: true, groupe: 'possible', dur: [45, 90], eff: { e: -5, h: 6, s: -10, so: 13 } },
  shopping: { nom: 'faire les magasins', ing: 'fait les magasins', titre: 'Magasins', icone: 'shopping-bag', cat: 'loisir', spot: 'balade', genres: ['centre', 'commerce'], payant: true, coutFixe: 14, dur: [45, 80], eff: { e: -5, h: 6, s: -5, so: 4 } },
  chezami: { nom: 'passer chez un ami', ing: 'est chez un ami', titre: 'Chez un ami', icone: 'users', cat: 'amis', spot: 'salon', jeune: true, chezAmi: true, dur: [75, 150], eff: { e: -2, h: 8, s: -9, so: 20 } },
  appel: { nom: 'appeler un ami', ing: 'est au téléphone', titre: 'Appel', icone: 'phone', cat: 'amis', spot: 'lit-assis', chezSoi: true, jeune: true, dur: [20, 40], eff: { h: 6, s: -5, so: 20 } },
  rando: { nom: 'monter au puy de Dôme', ing: 'est en rando au puy de Dôme', titre: 'Puy de Dôme', icone: 'mountain', cat: 'sport', spot: 'sommet', genres: ['sommet'], exterieur: true, groupe: 'possible', dur: [60, 100], sport: 0.8, eff: { e: -13, h: 12, s: -18, f: -6, so: 12 } },
  // Actions imposées par le planning
  cours: { nom: 'suivre les cours', ing: 'est en cours', titre: 'Cours', icone: 'school', cat: 'cours', spot: 'classe', dur: [60, 240], eff: { e: -4.5, h: -1, s: 1.2, so: 4 }, impose: true },
  pause: { nom: 'faire une pause', ing: 'est en pause', titre: 'Récréation', icone: 'users', cat: 'cours', spot: 'cour', dur: [10, 30], eff: { e: 2, h: 4, s: -4, so: 14 }, impose: true },
  travail: { nom: 'travailler', ing: 'travaille', titre: 'Travail', icone: 'briefcase', cat: 'travail', spot: 'poste', dur: [120, 300], eff: { e: -4.5, s: 2, so: 3 }, impose: true },
  prevu: { nom: 'honorer un rendez-vous', ing: 'est à son rendez-vous', titre: 'Rendez-vous', icone: 'calendar-days', cat: 'quotidien', spot: 'salon', dur: [15, 240], eff: { e: -1, h: 1 }, impose: true },
  soiree: { nom: 'aller en soirée', ing: 'est en soirée', titre: 'Soirée', icone: 'glass-water', cat: 'amis', spot: 'salon', dur: [60, 420], sortie: true, eff: { e: -4, h: 9, s: -9, so: 26 }, impose: true },
  absent: { nom: 'partir', ing: 'est parti', titre: 'Absent', icone: 'map-pin', cat: 'amis', spot: null, dur: [30, 20000], eff: { e: -1, h: 5, s: -6, so: 14 }, impose: true },
  arrivee: { nom: 'poser ses affaires', ing: 'pose ses affaires', titre: 'Arrivée', icone: 'house', cat: 'quotidien', spot: 'canape', dur: [15, 20], eff: { e: 2, h: 2 }, impose: true },
  trajet: { nom: 'se déplacer', ing: 'est en chemin', titre: 'Trajet', icone: 'route', cat: 'trajet', spot: null, dur: [5, 240], eff: { e: -2.5, h: 0.5 }, impose: true }
};

// Même forme d'objet pour toutes les actions : le moteur JavaScript les lit bien plus vite
for (const id in ACTIONS) {
  const d = ACTIONS[id], e = d.eff || {};
  ACTIONS[id] = {
    id, nom: d.nom, ing: d.ing, titre: d.titre, icone: d.icone, cat: d.cat, spot: d.spot, dur: d.dur, genres: d.genres || null, groupe: d.groupe || null,
    chezSoi: !!d.chezSoi, chezAmi: !!d.chezAmi, monEcole: !!d.monEcole, midi: !!d.midi, jeune: !!d.jeune, adulte: !!d.adulte, eleve: !!d.eleve, impose: !!d.impose, payant: !!d.payant, sortie: !!d.sortie, ecran: !!d.ecran, exterieur: !!d.exterieur,
    coutFixe: d.coutFixe ?? null, repas: d.repas || 0, sport: d.sport || 0, etude: d.etude || 0, eff: { e: e.e || 0, h: e.h || 0, s: e.s || 0, so: e.so || 0, f: e.f || 0 }
  };
}

export const CATEGORIES = {
  sommeil: { nom: 'Sommeil', ordre: 0 }, cours: { nom: 'Cours', ordre: 1 }, etude: { nom: 'Révisions', ordre: 2 }, travail: { nom: 'Travail', ordre: 2 },
  sport: { nom: 'Sport', ordre: 3 }, amis: { nom: 'Amis', ordre: 4 }, famille: { nom: 'Famille', ordre: 5 }, loisir: { nom: 'Loisirs', ordre: 6 },
  repas: { nom: 'Repas', ordre: 7 }, quotidien: { nom: 'Quotidien', ordre: 8 }, trajet: { nom: 'Trajets', ordre: 9 }
};

export const creneau = (h) => h < 11.5 ? 'matin' : h < 14.25 ? 'midi' : h < 18.75 ? 'apres-cours' : 'soir';
export const CRENEAUX = { matin: 'Le matin', midi: 'Le midi', 'apres-cours': 'Après les cours', soir: 'Le soir' };

export const STRATEGIES = {
  auto: { nom: 'Pilote automatique', court: 'Il teste, compare, garde le meilleur', icone: 'sparkles', desc: 'À chaque décision, plusieurs futurs sont simulés et le meilleur est choisi. Chaque nuit, la routine est ajustée.', disc: 0.85, T: 3, R: null },
  spontane: { nom: 'Spontané', court: 'Ce qu\'il veut, quand il veut', icone: 'sparkles', desc: 'Victor suit ses envies. Il décide sur le moment, avec ses habitudes et ses erreurs.', disc: null, T: 6.5, R: {} },
  equilibre: { nom: 'Routine équilibrée', court: 'Un peu de tout, à heures fixes', icone: 'scale', desc: 'Coucher à 22 h 45, trois séances par semaine, une heure de révisions, sorties le week-end.', disc: 0.85, T: 3, R: { coucher: 22.75, sport: 3, creneau: 'apres-cours', revision: 60, sorties: 2, sortiesSemaine: false } },
  etudes: { nom: 'Priorité études', court: 'Les notes d\'abord', icone: 'book-open', desc: 'Plus de deux heures de révisions par jour, une séance de sport et une sortie par semaine.', disc: 0.85, T: 3, R: { coucher: 22.5, sport: 1, creneau: 'apres-cours', revision: 130, sorties: 1, sortiesSemaine: false } },
  social: { nom: 'Sport et vie sociale', court: 'On profite', icone: 'dumbbell', desc: 'Cinq séances et cinq sorties par semaine, révisions réduites au minimum.', disc: 0.8, T: 4, R: { coucher: 24.25, sport: 5, creneau: 'apres-cours', revision: 20, sorties: 5, sortiesSemaine: true } },
  perso: { nom: 'Ma routine', court: 'Tes propres réglages', icone: 'sliders-horizontal', desc: 'Une routine que tu règles toi-même.', disc: 0.85, T: 3, R: null }
};

const g = (x, c, l) => Math.exp(-(((x - c) / l) ** 2));

// ── Utilités ────────────────────────────────────────────────────────────────
const S = {};
S.dormir = (a, p, c, F) => {
  if (!(c.h >= Math.min(20.75, (c.petit || 99) - 0.1) || c.h < 5 || a.sommeil < 12)) return false;
  const h = c.h < 12 ? c.h + 24 : c.h;
  F('base', -24);
  F('sommeil', (100 - a.sommeil) * 0.6);
  F('tard', (h - 22.4) * 12);
  if (c.demain !== null && c.demain < 9.6 && h > 22) F('demain', 8 + 14 * c.disc);
  if (a.coucherMoyen) F('rythme', 13 * g(h, a.coucherMoyen, 0.8));
  if (c.dodo) F(h >= c.dodo - 0.1 ? 'routine' : 'routine-', h >= c.dodo - 0.1 ? 22 + 34 * c.disc : -16 * c.disc - (c.semaine ? 60 : 0));
  if (c.petit && h >= c.petit - 0.1) F('couvrefeu', 48);
  if (c.weekendDemain && !c.R.coucher) F('weekend-', -12);
  if (a.malade > 0) F('malade', 22);
  return true;
};
S.sieste = (a, p, c, F) => {
  if (c.h < 12.5 || c.h > 18 || a.energie > 46 || c.libre < 50) return false;
  F('base', 4); F('energie-', (50 - a.energie) * 1.0); F('sommeil', (60 - a.sommeil) * 0.35);
  if (a.malade > 0) F('malade', 25);
  return true;
};
S.preparer = (a, p, c, F) => { if (a.pret || c.h < 5 || c.h > 22) return false; F('reveil', 44); return true; };
S.petitdej = (a, p, c, F) => {
  if (a.petitdej || c.depuisReveil > 150 || c.h < 5 || c.h > 12) return false;
  F('base', 26); F('faim', (80 - a.faim) * 0.75);
  return true;
};
S.dejeuner = (a, p, c, F) => {
  if (c.h < 11.5 || c.h > 14.6 || a.repasMidi) return false;
  F('base', 20); F('faim', (85 - a.faim) * 0.85);
  return true;
};
S.cantine = (a, p, c, F) => {
  if (c.h < 11 || c.h > 14 || a.repasMidi || !c.enCoursIci || p.midiDehors) return false;
  F('base', 34); F('faim', (85 - a.faim) * 0.85); F('social', (100 - a.social) * 0.08);
  return true;
};
// Ceux qui ne mangent jamais à la cantine sortent dès la pause de midi
S.dejdehors = (a, p, c, F) => {
  if (!p.midiDehors || c.h < 10.9 || c.h > 14 || a.repasMidi || !c.enCoursIci) return false;
  F('base', 40); F('faim', (85 - a.faim) * 0.85); F('social', (100 - a.social) * 0.08);
  return true;
};
S.diner = (a, p, c, F) => {
  if (c.h < 19 || c.h > 22 || a.repasSoir) return false;
  F('base', 34 + 10 * g(c.h, 19.9, 0.7)); F('faim', (85 - a.faim) * 0.8);
  return true;
};
S.grignoter = (a, p, c, F) => {
  if (a.faim > 38 || c.h < 6 || c.h > 11.2 && c.h < 14 && !a.repasMidi || c.h > 18.5 && c.h < 21.5 && !a.repasSoir) return false; // à l'heure des repas, on mange pour de bon
  F('faim', (50 - a.faim) * 1.5);
  return true;
};
S.souffler = (a, p, c, F) => { F('base', 19); F('energie-', Math.max(0, 42 - a.energie) * 0.6); return true; };
S.telephone = (a, p, c, F) => {
  if (!c.reveille) return false;
  F('base', 20); F('tempe', p.traits.spontaneite * 0.12 * (1.1 - c.disc));
  if (c.h > 21 || c.h < 3) F('soir', 15 * (1.15 - c.disc));
  F('energie-', Math.max(0, 45 - a.energie) * 0.3); F('trop', -Math.max(0, (a.jour.cat.loisir || 0) - 150) * 0.06);
  return !p.adulte;
};
S.jeux = (a, p, c, F) => {
  F('base', 20); F('stress', a.stress * 0.14); F('tempe', p.traits.spontaneite * 0.12 * (1.15 - c.disc));
  F('energie-', Math.max(0, 50 - a.energie) * 0.15);
  if (c.h > 20.5 || c.h < 3) F('soir', 11 * (1.1 - c.disc));
  F('trop', -Math.max(0, (a.jour.cat.loisir || 0) - 120) * 0.1);
  if (c.R.revision != null && a.etudeJour < c.R.revision) F('routine-', -14 * c.disc);
  return true;
};
S.tele = (a, p, c, F) => {
  F('base', 15); if (c.h > 20 && c.h < 23.5) F('soir', 13);
  F('energie-', Math.max(0, 50 - a.energie) * 0.25); F('stress', a.stress * 0.08);
  if (c.match) F('match', 14);
  return c.h > 12;
};
S.famille = (a, p, c, F) => {
  if (!c.famillePresente) return false;
  F('base', 14); F('social', (70 - a.social) * 0.16); if (c.weekend) F('weekend', 7);
  if (c.h > 20 && c.h < 22.5) F('soir', 6);
  return c.h > 9;
};
S.lire = (a, p, c, F) => { F('base', 20); F('stress', a.stress * 0.15); if (c.h > 20.5) F('soir', 8); return true; };
S.jardin = (a, p, c, F) => {
  if (c.h < 9 || c.h > 19.5 || !c.beau || c.nuit) return false;
  F('base', p.adulte ? 18 : 10); F('meteo+', 8); F('stress', a.stress * 0.12); if (c.weekend) F('weekend', 7);
  return true;
};
S.cuisiner = (a, p, c, F) => {
  if (c.h < 18.4 || c.h > 19.8 || a.cuisine) return false;
  F('base', 34); return true;
};
const etude = (a, p, c, F) => {
  F('devoirs', Math.min(32, a.devoirs * 0.17)); F('effort', -9 * (1.1 - c.disc));
  if (c.controle !== null && c.controle <= 2) F('controle', [20, 20, 9][c.controle]);
  F('motivation', (a.motivation - 45) * 0.22);
  F('studieux', (p.traits.studieux - 50) * 0.22);
  if (a.energie < 45) F('energie-', -(45 - a.energie) * 0.7);
  F('trop', -Math.max(0, a.etudeJour - 30) * 0.2);
  if (c.R.revision != null) {
    if (a.etudeJour < c.R.revision - 10) F('routine', 14 + 26 * c.disc); else F('trop', (c.controle !== null && c.controle <= 1 ? -22 : -46) * c.disc);
  }
  if (c.obj.niveau && a.niveau < c.obj.niveau) F('objectif-ecole', 6);
  if (c.h >= 22.5 || c.h < 6) F('tard', -24);
  if (c.weekend && c.js === 5 && c.h > 17) F('weekend-', -14);
};
S.reviser = (a, p, c, F) => { F('base', 4); etude(a, p, c, F); return a.energie > 14 && c.h > 7; };
S.jouer = (a, p, c, F) => {
  if (!p.passions?.includes('lego') || c.h < 7.5 || c.h > 20.5) return false;
  F('base', 28); F('passion', 8); F('trop', -Math.max(0, (a.jour.cat.loisir || 0) - 100) * 0.11); return true;
};
S.poissons = (a, p, c, F) => {
  if (!p.passions?.includes('poissons') || c.h < 8 || c.h > 21.5) return false;
  F('base', 14); F('passion', 10); F('nouveau', Math.min(12, c.joursDepuis('poissons') * 9)); if (c.joursDepuis('poissons') < 0.6) F('trop', -30); return true;
};
// Un projet perso motive, mais passe après les devoirs urgents
S.projet = (a, p, c, F) => {
  if (!p.projet?.min || c.h < 9 || c.h > 22) return false;
  F('base', 8); F('projet', Math.min(26, c.joursDepuis('projet') * p.projet.min / 24));
  F('motivation', (a.motivation - 45) * 0.2); F('devoirs-', -Math.max(0, a.devoirs - 90) * 0.08);
  if (c.controle !== null && c.controle <= 1) F('controle-', -12);
  if (c.weekend) F('weekend', 5); if (a.energie < 40) F('energie-', -(40 - a.energie) * 0.6);
  if (c.R.revision != null && a.etudeJour < c.R.revision - 10) F('routine-', -14 * c.disc);
  F('trop', -(a.jour.cat.travail || 0) * 0.5);
  return true;
};
S.biblio = (a, p, c, F) => { F('base', 2); etude(a, p, c, F); F('cadre', 3); if (c.h > 17.5) F('tard', -8); return a.energie > 20; };
const sport = (a, p, c, F) => {
  F('energie', (a.energie - 46) * 0.45);
  F('courbatures', -Math.max(0, a.fatigue - 25) * 0.55);
  F('repos-sport', Math.min(5, c.joursSansSport) * 6 - 9);
  F('sportif', (p.traits.sportif - 50) * 0.3);
  F('motivation', (a.motivation - 48) * 0.2);
  F('stress', a.stress * 0.1);
  if (a.faim < 25) F('faim-', -14);
  if (c.obj.forme && a.forme < c.obj.forme) F('objectif-forme', 6);
  if (c.R.sport != null) {
    const reste = c.R.sport - c.sport7;
    if (reste <= 0) F('trop', -46 * c.disc);
    else if (c.joursSansSport >= 7 / c.R.sport - 0.9) F('routine', 18 + 30 * c.disc);
    else F('trop', -14 * c.disc);
    if (c.R.repos && c.joursSansSport < c.R.repos - 0.4) F('recup', -120);
    if (reste > 0 && c.R.creneau) F(creneau(c.h) === c.R.creneau ? 'creneau' : 'creneau-', creneau(c.h) === c.R.creneau ? 10 : -13 * c.disc);
  }
};
S.salle = (a, p, c, F) => { F('base', 13); sport(a, p, c, F); if (c.h > 20.5) F('tard', -10); if (a.sportJour) F('trop', -50); return a.energie > 24; };
S.courir = (a, p, c, F) => { if (!c.sec || c.nuit) return false; F('base', 6); sport(a, p, c, F); if (c.beau) F('meteo+', 5); if (a.sportJour) F('trop', -50); return a.energie > 28; };
S.foot = (a, p, c, F) => {
  if (!c.sec) return false;
  F('base', 2); sport(a, p, c, F); F('social', (75 - a.social) * 0.2); if (c.weekend) F('weekend', 9); if (c.beau) F('meteo+', 5);
  if (a.sportJour) F('trop', -50);
  return a.energie > 28 && c.h < 20;
};
const sortir = (a, p, c, F, cout) => {
  F('social', (92 - a.social) * 0.4);
  F('sociable', (p.traits.sociabilite - 50) * 0.24);
  F('stress', a.stress * 0.12);
  if (a.energie < 40) F('energie-', -(40 - a.energie) * 0.9);
  if (cout && a.argent < cout * 4) F('argent-', -(cout * 4 - a.argent) * 0.9);
  if (c.veilleCours && c.h > 19) F('demain', -(c.h - 18) * 5 * (0.45 + c.disc));
  if (c.veilleWeekend && c.h > 16) F('weekend', 15); else if (c.weekend) F('weekend', 8);
  if (a.devoirs > 90 && !c.veilleWeekend) F('devoirs-', -Math.min(16, (a.devoirs - 90) * 0.08) * (0.4 + c.disc));
  if (c.controle !== null && c.controle <= 1) F('controle-', -14 * (0.4 + c.disc));
  if (c.R.sorties != null) {
    if (c.sorties7 >= c.R.sorties) F('trop', -40 * c.disc);
    else F('routine', 12);
    if (!c.R.sortiesSemaine && c.veilleCours && c.h > 17) F('routine-', -24 * c.disc);
  }
};
S.verre = (a, p, c, F) => { if (c.h < 15.5 || c.h > 23) return false; F('base', 13); sortir(a, p, c, F, c.prix); if (a.sortieJour) F('trop', -24); return true; };
S.cine = (a, p, c, F) => { if (c.h < 13.5 || c.h > 21.5) return false; F('base', -2); sortir(a, p, c, F, c.prix); F('nouveau', Math.min(12, c.joursDepuis('cine') * 0.8)); if (!c.sec) F('meteo-', 6); if (a.sortieJour) F('trop', -24); return true; };
S.balade = (a, p, c, F) => {
  if (!c.sec || c.h < 9.5 || c.h > 20) return false;
  F('base', 7); F('social', (70 - a.social) * 0.18); F('stress', a.stress * 0.16); if (c.beau) F('meteo+', 8);
  if (c.weekend) F('weekend', 5); if (c.nuit) F('nuit', -10);
  if (a.energie < 35) F('energie-', -10);
  return true;
};
S.manger = (a, p, c, F) => {
  const midi = c.h >= 11.6 && c.h <= 14 && !a.repasMidi, soir = c.h >= 18.8 && c.h <= 21.5 && !a.repasSoir;
  if (!midi && !soir) return false;
  F('base', 9); F('faim', (85 - a.faim) * 0.75); F('social', (75 - a.social) * 0.2);
  if (a.argent < c.prix * 5) F('argent-', -(c.prix * 5 - a.argent) * 0.8);
  if (c.veilleWeekend && soir) F('weekend', 8);
  F('trop', -Math.max(0, 5 - c.joursDepuis('manger')) * 5);
  return true;
};
S.shopping = (a, p, c, F) => {
  if (c.h < 10 || c.h > 18.5) return false;
  F('base', p.adulte ? 12 : 0); if (c.weekend) F('weekend', 6); F('trop', -Math.max(0, 8 - c.joursDepuis('shopping')) * 3);
  if (a.argent < 70) F('argent-', -(70 - a.argent) * 0.6);
  return true;
};
S.chezami = (a, p, c, F) => { if (c.h < 13.5 || c.h > 20.5) return false; F('base', 3); sortir(a, p, c, F, 0); if (!c.sec) F('meteo-', 5); if (a.sortieJour) F('trop', -18); return true; };
S.appel = (a, p, c, F) => {
  if (c.h < 17 || c.h > 22.8 || !c.ami) return false;
  F('base', 9); F('ami', Math.min(20, c.ami.jours * 2.6) * c.ami.aff / 80); F('social', (70 - a.social) * 0.2);
  return true;
};
S.rando = (a, p, c, F) => {
  if (!c.beau || !c.weekend || c.h < 8.5 || c.h > 14.5 || c.libre < 260) return false;
  F('base', 2); F('energie', (a.energie - 50) * 0.35); F('meteo+', 12); F('weekend', 6); F('nouveau', Math.min(16, c.joursDepuis('rando') * 1.1) - 8);
  F('courbatures', -Math.max(0, a.fatigue - 35) * 0.6); F('stress', a.stress * 0.12);
  if (c.R.sport != null && c.sport7 >= c.R.sport) F('trop', -18 * c.disc);
  return a.energie > 40;
};
// Malade, on reste tranquille : ni sport, ni sortie
for (const id of ['chezami', 'cine', 'courir', 'foot', 'salle', 'verre']) { const f = S[id]; S[id] = (a, p, c, F) => a.malade > 0 ? false : f(a, p, c, F); }
export const SCORES = S;

// Une phrase par facteur, à la 3e personne
const pc = (v) => Math.round(v) + ' %';
const dur = (m) => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 >= 5 ? ' ' + String(Math.round(m % 60)).padStart(2, '0') : ''}` : `${Math.round(m)} min`;
export function clause(code, a, p, x = {}) {
  const il = p.genre === 'f' ? 'elle' : 'il', Il = il;
  switch (code) {
    case 'energie': return `son énergie est bonne (${pc(a.energie)})`;
    case 'energie-': return `${il} manque d'énergie (${pc(a.energie)})`;
    case 'sommeil': return `${il} a du sommeil à rattraper (repos à ${pc(a.sommeil)})`;
    case 'tard': return 'l\'heure avance';
    case 'demain': return 'les cours commencent tôt demain';
    case 'rythme': return `c'est son heure habituelle`;
    case 'routine': return 'c\'est prévu dans sa routine';
    case 'routine-': return 'ça sort de sa routine';
    case 'creneau': return 'c\'est le bon créneau de sa routine';
    case 'creneau-': return 'ce n\'est pas son créneau habituel';
    case 'weekend': return x.vendredi ? 'le week-end commence' : 'c\'est le week-end';
    case 'weekend-': return 'c\'est le week-end';
    case 'malade': return `${il} est malade`;
    case 'reveil': return `${il} vient de se lever`;
    case 'faim': return `${il} a faim (satiété à ${pc(a.faim)})`;
    case 'faim-': return `${il} a le ventre vide`;
    case 'social': return `${il} a envie de voir du monde (sociabilité à ${pc(a.social)})`;
    case 'tempe': return 'c\'est dans son tempérament';
    case 'soir': return 'la soirée est déjà entamée';
    case 'stress': return `${il} a besoin de décompresser (stress à ${pc(a.stress)})`;
    case 'match': return 'il y a un match ce soir';
    case 'meteo+': return 'il fait beau';
    case 'meteo-': return 'il pleut dehors';
    case 'nuit': return 'il fait déjà nuit';
    case 'devoirs': return `${il} a ${dur(a.devoirs)} de devoirs en attente`;
    case 'devoirs-': return `${il} a encore ${dur(a.devoirs)} de devoirs`;
    case 'controle': return x.controle === 0 ? `${il} a un contrôle aujourd'hui` : x.controle === 1 ? `${il} a un contrôle demain` : 'un contrôle approche';
    case 'controle-': return 'un contrôle approche';
    case 'motivation': return a.motivation >= 48 ? `${il} est motivé${p.genre === 'f' ? 'e' : ''}` : 'la motivation n\'est pas là';
    case 'projet': return `${il} a envie de faire avancer ${p.projet?.nom || 'son projet'}`;
    case 'couvrefeu': return `c'est l'heure d'aller au lit pour ${p.genre === 'f' ? 'elle' : 'lui'}`;
    case 'passion': return 'c\'est sa passion';
    case 'effort': return 's\'y mettre demande un effort';
    case 'studieux': return p.traits.studieux >= 50 ? `${il} est plutôt studieu${p.genre === 'f' ? 'se' : 'x'}` : 'travailler n\'est pas son point fort';
    case 'trop': return `${il} en a déjà fait assez`;
    case 'objectif-ecole': return `${il} veut remonter sa moyenne`;
    case 'objectif-forme': return `${il} veut progresser physiquement`;
    case 'cadre': return 'le cadre l\'aide à se concentrer';
    case 'recup': return 'ses muscles doivent encore récupérer';
    case 'courbatures': return 'ses muscles n\'ont pas récupéré';
    case 'repos-sport': return x.joursSansSport >= 1.5 ? `sa dernière séance remonte à ${Math.round(x.joursSansSport)} jours` : `${il} s'est déjà entraîné${p.genre === 'f' ? 'e' : ''} récemment`;
    case 'sportif': return p.traits.sportif >= 50 ? `${il} aime le sport` : 'le sport l\'attire peu';
    case 'sociable': return p.traits.sociabilite >= 50 ? `${il} aime sortir` : `${il} préfère le calme`;
    case 'argent-': return `son budget est serré (${Math.round(a.argent)} €)`;
    case 'nouveau': return 'ça fait longtemps';
    case 'ami': return `${x.ami || 'son ami'} lui manque`;
    case 'habitude': return 'c\'est une habitude bien installée';
    case 'suggestion': return 'tu le lui as suggéré';
    case 'partants': return x.partants || 'des amis sont partants';
    case 'trajet': return 'c\'est loin';
    case 'temps': return `${il} a ${dur(x.libre || 0)} devant ${p.genre === 'f' ? 'elle' : 'lui'}`;
    default: return null;
  }
}
