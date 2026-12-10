// ─────────────────────────────────────────────────────────────────────────────
//  UNIVERS DE DÉPART
//  Toutes les informations personnelles du projet sont dans ce seul fichier.
//  Tout est aussi modifiable dans l'application (sections Personnages,
//  Emploi du temps et Paramètres).
//
//  À savoir avant de publier : un site GitHub Pages est public. Ce fichier ne
//  contient ni adresse, ni nom de famille, et il vaut mieux que cela reste ainsi.
// ─────────────────────────────────────────────────────────────────────────────

export const VERSION_UNIVERS = 6;

// Horaires PROVISOIRES pour les autres personnages : « À préciser » signale
// chaque information à compléter dans l'application.
const cours = (j, h1, h2, lieu, titre = 'À préciser', extra = {}) => ({ j, h1, h2, lieu, titre, type: 'cours', provisoire: true, ...extra });
const semaineType = (lieu) => [
  cours(0, '08:00', '10:00', lieu), cours(0, '10:15', '12:15', lieu), cours(0, '13:30', '16:30', lieu),
  cours(1, '08:00', '10:00', lieu), cours(1, '10:15', '12:15', lieu), cours(1, '14:00', '17:00', lieu),
  cours(2, '08:00', '10:00', lieu), cours(2, '10:15', '12:15', lieu),
  cours(3, '09:00', '10:00', lieu), cours(3, '10:15', '12:15', lieu), cours(3, '13:30', '17:30', lieu),
  cours(4, '08:00', '10:00', lieu), cours(4, '10:15', '12:15', lieu), cours(4, '13:30', '15:30', lieu)
];
// Horaires d'exemple du personnage principal, à modifier dans l'application.
const reel = (j, h1, h2, titre, extra = {}) => ({ j, h1, h2, lieu: 'lycee', titre, type: 'cours', salle: '', prof: '', ...extra });
const semainePrincipal = () => [
  reel(0, '08:00', '10:00', 'Mathématiques'), reel(0, '10:15', '12:15', 'Français'), reel(0, '14:00', '16:00', 'Physique-chimie'),
  reel(1, '09:00', '10:00', 'Anglais LV1'), reel(1, '10:15', '12:15', 'Histoire-géographie'), reel(1, '13:30', '15:30', 'Sciences de l\'ingénieur', { spe: true }),
  reel(2, '08:00', '10:00', 'EPS'), reel(2, '10:15', '12:15', 'Mathématiques'),
  reel(3, '08:00', '10:00', 'Physique-chimie'), reel(3, '10:15', '11:15', 'Espagnol LV2'), reel(3, '13:30', '16:30', 'Sciences de l\'ingénieur', { spe: true }),
  reel(4, '09:00', '10:00', 'Enseignement scientifique'), reel(4, '10:15', '12:15', 'Français'), reel(4, '14:00', '15:00', 'Anglais LV1')
];
const semaineTravail = (lieu, h1, h2, h3, h4) => [0, 1, 2, 3, 4].flatMap((j) => [
  { j, h1, h2, lieu, titre: 'Travail', type: 'travail' }, { j, h1: h3, h2: h4, lieu, titre: 'Travail', type: 'travail' }
]);
// Les frères : mêmes matins que Victor quand leur père les emmène. Le reste est à préciser.
const semaineFreres = (lieu) => semaineType(lieu).map((c) => c.j === 3 && c.h1 === '09:00' ? { ...c, h1: '08:00' } : c);

// Tom, 8 ans : l'école, puis l'étude jusqu'à ce qu'on vienne le chercher. À préciser.
const semaineEcole = (lieu) => [0, 1, 2, 3, 4].flatMap((j) => [cours(j, '08:30', j === 2 ? '12:15' : '11:45', lieu, 'École'), ...(j === 2 ? [] : [cours(j, '13:30', '16:30', lieu, 'École'), cours(j, '16:40', '17:30', lieu, 'Étude')])]);
// Mêmes pauses que leurs amis du même lycée, matières à préciser
const semaineCopieA = () => semaineType('lyceenord').map((c) => ({ ...c, titre: 'À préciser', note: undefined, spe: false, provisoire: true }));
const semaineCopieB = () => semainePrincipal().filter((c) => !(c.j === 4 && c.h1 >= '12')).map((c) => ({ ...c, titre: 'À préciser', spe: false, provisoire: true }));

const look = (o) => ({
  peau: '#e8b995', cheveux: '#4a3222', coiffure: 'court', haut: 'sweat', couleurHaut: '#3d6fb4', bas: 'jean', couleurBas: '#34435c',
  chaussures: '#f3f3f0', sport: '#e2572b', lunettes: false, casquette: false, barbe: false, taille: 1.75, carrure: 1, ...o
});

// Une partie commencée avec la version précédente continue : seuls les emplois du temps encore
// provisoires sont remplacés par les vrais. Renvoie vrai si quelque chose a changé.
export function mettreAJour(u) {
  if (!(u?.version >= 4 && u.version < VERSION_UNIVERS)) return false; const neuf = universInitial();
  for (const p of u.personnages) { const n = neuf.personnages.find((x) => x.id === p.id); if (n && p.agenda.some((c) => c.provisoire) && !n.agenda.some((c) => c.provisoire)) p.agenda = n.agenda; }
  // les frères ont maintenant leur âge, et deux nouveaux venus rejoignent la bande
  for (const id of ['jules', 'tom']) { const p = u.personnages.find((x) => x.id === id), n = neuf.personnages.find((x) => x.id === id); if (p && n && !p.age) Object.assign(p, { age: n.age, passions: n.passions, besoinSommeil: n.besoinSommeil, argentPoche: n.argentPoche, transport: n.transport }, p.agenda.every((c) => c.provisoire) ? { agenda: n.agenda } : {}), Object.assign(p.apparence, { taille: n.apparence.taille, carrure: n.apparence.carrure }); }
  for (const id of ['nassim', 'emma']) { const n = neuf.personnages.find((x) => x.id === id); if (!n || u.personnages.some((x) => x.id === id) || !neuf.relations.every((r) => r.a !== id && r.b !== id || u.personnages.some((x) => x.id === (r.a === id ? r.b : r.a)))) continue; u.personnages.push(n); u.lieux.push(neuf.lieux.find((l) => l.id === n.logement)); u.relations.push(...neuf.relations.filter((r) => r.a === id || r.b === id)); }
  { const t = u.personnages.find((x) => x.id === 'robin'); if (t) t.rentreWE ??= true; const m = u.lieux.find((x) => x.id === 'midi'); if (m?.prix === 8) m.prix = 6; }
  // profil du personnage principal : on ne touche qu'à ce qui n'a pas été réglé à la main
  const p = u.personnages.find((x) => x.principal), n = p && neuf.personnages.find((x) => x.id === p.id);
  if (n) {
    const m = u.lieux.find((x) => x.id === 'midi'); if (m?.nom === 'Snack près du lycée') m.art = 'le ';
    for (const k of ['projet', 'midi', 'salle', 'coeur']) p[k] ??= n[k]; if (JSON.stringify(p.traits) === '{"discipline":42,"sociabilite":74,"sportif":62,"studieux":40,"spontaneite":66}') p.traits = n.traits;
    for (const l of neuf.lieux) if (l.garde && !u.lieux.some((x) => x.id === l.id)) u.lieux.push(l);
    for (const e of neuf.evenements) if (e.special === 'partir' && u.personnages.some((x) => x.id === e.cible) && !u.evenements.some((x) => x.id === e.id)) u.evenements.push(e);
    const o = u.objectifs.find((x) => x.id === 'bac'); if (o?.nom === 'Assurer sa moyenne' && o.cible === 12) Object.assign(o, neuf.objectifs.find((x) => x.id === 'bac'));
  }
  u.reglages.semaineA ??= neuf.reglages.semaineA; u.version = VERSION_UNIVERS; return true;
}

export function universInitial() {
  return {
    version: VERSION_UNIVERS,
    nom: 'La vie de Victor',
    reglages: {
      dateDebut: '2027-01-04', duree: 30, graine: 63, examensParSemaine: 2, dureeTrain: 150, prixTrain: 22, meteo: 'saison',
      semaineA: '2026-08-31', // un lundi de semaine A : les semaines A et B alternent à partir de là
      vacances: [
        { nom: 'Vacances de Noël', debut: '2026-12-19', fin: '2027-01-03' },
        { nom: 'Vacances d\'hiver', debut: '2027-02-13', fin: '2027-02-28' },
        { nom: 'Vacances de printemps', debut: '2027-04-10', fin: '2027-04-25' }
      ]
    },
    personnages: [
      {
        id: 'victor', nom: 'Victor', genre: 'm', age: 18, role: 'Personnage principal', principal: true, logement: 'maison', lit: 'principal', transport: 't2c', midiDehors: true, midi: { prix: 6, paye: 'claire' }, salle: 3, coeur: { avant: 'Manon', message: 'Jade' },
        trajets: [],
        etudes: 'lycee', niveau: 10.8, argent: 70, argentPoche: 30, besoinSommeil: 8, forme: 52,
        projet: { nom: 'Son appli', min: 120 }, // son entreprise : minutes par semaine
        traits: { discipline: 46, sociabilite: 74, sportif: 74, studieux: 50, spontaneite: 62 },
        agenda: semainePrincipal(),
        habitudes: [
          { action: 'verre', jours: [4, 5], heure: '18:30', force: 60, nom: 'Un verre place de la Victoire' },
          { action: 'salle', jours: [0, 2, 4], heure: '17:30', force: 45, nom: 'Séance à la salle' }
        ],
        apparence: look({ cheveux: '#5a3b26', coiffure: 'meche', couleurHaut: '#e9e4d8', haut: 'sweat', couleurBas: '#2c3a55', sport: '#1f6feb', taille: 1.79 })
      },
      {
        id: 'robin', nom: 'Robin', genre: 'm', age: null, role: 'Ami', logement: 'appart-lyon', logement2: 'chez-robin', rentreWE: true, transport: 't2c',
        etudes: 'colline', niveau: 12.5, argent: 110, argentPoche: 45, besoinSommeil: 8, forme: 52,
        traits: { discipline: 60, sociabilite: 66, sportif: 58, studieux: 64, spontaneite: 48 }, agenda: semaineType('colline'), habitudes: [],
        apparence: look({ cheveux: '#2e2320', coiffure: 'court', haut: 'chemise', couleurHaut: '#7fa6cf', couleurBas: '#57524a', sport: '#2b2f36', taille: 1.79 })
      },
      {
        id: 'sacha', nom: 'Sacha', genre: 'm', age: null, role: 'Ami', logement: 'chez-sacha', transport: 't2c',
        etudes: 'lyceenord', niveau: 11.8, argent: 60, argentPoche: 30, besoinSommeil: 8.5, forme: 55,
        traits: { discipline: 48, sociabilite: 68, sportif: 72, studieux: 45, spontaneite: 58 }, agenda: semaineType('lyceenord'),
        habitudes: [{ action: 'salle', jours: [0, 3], heure: '18:00', force: 45, nom: 'Séance à la salle' }],
        apparence: look({ cheveux: '#b98a4e', coiffure: 'boucle', haut: 'tshirt', couleurHaut: '#2f7d5b', couleurBas: '#3a3a3f', sport: '#2f7d5b', taille: 1.83, carrure: 1.08 })
      },
      {
        id: 'noe', nom: 'Noé', genre: 'm', age: null, role: 'Ami', logement: 'chez-noe', transport: 't2c',
        etudes: 'lyceenord', niveau: 12.1, argent: 60, argentPoche: 30, besoinSommeil: 8.5, forme: 50,
        traits: { discipline: 50, sociabilite: 70, sportif: 55, studieux: 52, spontaneite: 55 }, agenda: semaineType('lyceenord'), habitudes: [],
        apparence: look({ cheveux: '#1f1a1a', coiffure: 'ras', haut: 'veste', couleurHaut: '#6b4a8c', couleurBas: '#22242b', sport: '#6b4a8c', taille: 1.77 })
      },
      {
        id: 'louise', nom: 'Louise', genre: 'f', age: null, role: 'Ami', logement: 'chez-louise', transport: 't2c',
        etudes: 'lyceesud', niveau: 13.4, argent: 65, argentPoche: 30, besoinSommeil: 8.5, forme: 50,
        traits: { discipline: 62, sociabilite: 74, sportif: 42, studieux: 64, spontaneite: 50 }, agenda: semaineType('lyceesud'), habitudes: [],
        apparence: look({ cheveux: '#8a5a33', coiffure: 'long', haut: 'sweat', couleurHaut: '#c9566b', couleurBas: '#e5ded0', sport: '#c9566b', taille: 1.68, carrure: 0.92 })
      },
      {
        id: 'ines', nom: 'Inès', genre: 'f', age: null, role: 'Ami', logement: 'chez-ines', transport: 't2c',
        etudes: 'lycee', niveau: 12.9, argent: 55, argentPoche: 25, besoinSommeil: 8.5, forme: 46,
        traits: { discipline: 60, sociabilite: 60, sportif: 44, studieux: 66, spontaneite: 44 }, agenda: semaineType('lycee'), habitudes: [],
        apparence: look({ cheveux: '#231815', coiffure: 'queue', haut: 'veste', couleurHaut: '#d99a2b', couleurBas: '#34435c', sport: '#d99a2b', taille: 1.66, carrure: 0.92 })
      },
      {
        id: 'claire', nom: 'Claire', genre: 'f', age: null, role: 'Famille', logement: 'maison', lit: 'parents', transport: 'bus',
        argent: 900, argentPoche: 120, besoinSommeil: 7.5, forme: 45, adulte: true,
        traits: { discipline: 72, sociabilite: 58, sportif: 40, studieux: 50, spontaneite: 35 }, agenda: semaineTravail('commerce', '09:00', '12:30', '13:30', '17:30'), habitudes: [],
        apparence: look({ cheveux: '#6d4a30', coiffure: 'carre', haut: 'chemise', couleurHaut: '#e7d5c4', couleurBas: '#4a5a52', sport: '#4a5a52', taille: 1.67, carrure: 0.95 })
      },
      {
        id: 'marc', nom: 'Marc', genre: 'm', age: null, role: 'Famille', logement: 'maison', lit: 'parents', transport: 'voiture', voiture: { modele: 'c3', couleur: '#15161a' },
        argent: 900, argentPoche: 120, besoinSommeil: 7.5, forme: 45, adulte: true,
        traits: { discipline: 70, sociabilite: 52, sportif: 46, studieux: 50, spontaneite: 35 }, agenda: semaineTravail('lyceesud', '09:00', '12:30', '13:30', '18:00'), habitudes: [],
        apparence: look({ cheveux: '#7c7670', coiffure: 'court', haut: 'chemise', couleurHaut: '#9db4c8', couleurBas: '#3b3d45', sport: '#3b3d45', taille: 1.82, carrure: 1.08, lunettes: true })
      },
      {
        id: 'jules', nom: 'Jules', genre: 'm', age: 13, passions: ['peche', 'poissons'], role: 'Famille', logement: 'maison', lit: 'frere1', transport: 't2c',
        etudes: 'lyceesud', niveau: 12, argent: 35, argentPoche: 10, besoinSommeil: 9.5, forme: 52,
        traits: { discipline: 50, sociabilite: 55, sportif: 60, studieux: 50, spontaneite: 52 }, agenda: semaineFreres('lyceesud'), habitudes: [],
        apparence: look({ cheveux: '#6a4529', coiffure: 'court', haut: 'tshirt', couleurHaut: '#d2552f', couleurBas: '#34435c', sport: '#d2552f', taille: 1.57, carrure: 0.88 })
      },
      {
        id: 'tom', nom: 'Tom', genre: 'm', age: 8, passions: ['lego'], role: 'Famille', logement: 'maison', lit: 'frere2', transport: 'voiture',
        etudes: 'lyceesud', niveau: 12, argent: 12, argentPoche: 2, besoinSommeil: 10.5, forme: 50,
        traits: { discipline: 46, sociabilite: 55, sportif: 54, studieux: 48, spontaneite: 56 }, agenda: semaineEcole('lyceesud'), habitudes: [],
        apparence: look({ cheveux: '#7a5130', coiffure: 'meche', haut: 'sweat', couleurHaut: '#4f8f8b', couleurBas: '#2f3138', sport: '#4f8f8b', taille: 1.28, carrure: 0.8 })
      },
      {
        id: 'nassim', nom: 'Nassim', genre: 'm', age: null, role: 'Ami', logement: 'chez-nassim', transport: 't2c', midiDehors: true,
        etudes: 'lycee', niveau: 12, argent: 60, argentPoche: 30, besoinSommeil: 8.5, forme: 52,
        traits: { discipline: 50, sociabilite: 70, sportif: 55, studieux: 50, spontaneite: 55 }, agenda: semaineCopieB(), habitudes: [],
        apparence: look({ peau: '#cf9a6f', cheveux: '#17120f', coiffure: 'boucle', haut: 'sweat', couleurHaut: '#3f6f52', couleurBas: '#2a2d35', sport: '#3f6f52', taille: 1.78 })
      },
      {
        id: 'emma', nom: 'Emma', genre: 'f', age: null, role: 'Ami', logement: 'chez-emma', transport: 't2c',
        etudes: 'lyceenord', niveau: 13, argent: 55, argentPoche: 25, besoinSommeil: 8.5, forme: 50,
        traits: { discipline: 56, sociabilite: 66, sportif: 48, studieux: 58, spontaneite: 52 }, agenda: semaineCopieA(), habitudes: [],
        apparence: look({ cheveux: '#a9733f', coiffure: 'long', haut: 'sweat', couleurHaut: '#8fa7d6', couleurBas: '#3a3f52', sport: '#8fa7d6', taille: 1.67, carrure: 0.92 })
      }
    ],
    // Trajets partagés : quand le premier cours de `pour` commence à `debut`
    covoiturages: [{ id: 'matin', actif: true, conducteur: 'marc', passagers: ['victor', 'tom', 'jules'], pour: 'victor', debut: '08:00', depart: '07:25', arrivee: '07:50', vehicule: 'voiture' }],
    // Devoirs, contrôles, sorties et rendez-vous saisis dans « Sa semaine »
    aFaire: [], prevus: [],
    relations: [
      { a: 'victor', b: 'robin', type: 'amitie', label: 'Meilleur ami', aff: 88 },
      { a: 'victor', b: 'louise', type: 'amitie', label: 'Meilleure amie', aff: 86 },
      { a: 'victor', b: 'sacha', type: 'amitie', label: 'Ami', aff: 70 },
      { a: 'victor', b: 'noe', type: 'amitie', label: 'Ami', aff: 70 },
      { a: 'victor', b: 'ines', type: 'amitie', label: 'Même spécialité', aff: 56 },
      { a: 'victor', b: 'nassim', type: 'amitie', label: 'Ami du midi', aff: 74 },
      { a: 'sacha', b: 'emma', type: 'flirt', label: 'Se parlent, pas encore ensemble', aff: 68 },
      { a: 'noe', b: 'louise', type: 'amour', label: 'En couple', aff: 90 },
      { a: 'sacha', b: 'noe', type: 'amitie', label: 'Ami', aff: 72 },
      { a: 'sacha', b: 'louise', type: 'amitie', label: 'Amie', aff: 55 },
      { a: 'robin', b: 'sacha', type: 'amitie', label: 'Ami', aff: 55 },
      { a: 'robin', b: 'noe', type: 'amitie', label: 'Ami', aff: 55 },
      { a: 'robin', b: 'louise', type: 'amitie', label: 'Amie', aff: 55 },
      { a: 'ines', b: 'louise', type: 'amitie', label: 'Connaissance', aff: 34 },
      { a: 'claire', b: 'marc', type: 'amour', label: 'Mariés', aff: 88 },
      { a: 'victor', b: 'claire', type: 'famille', label: 'Mère', aff: 80 },
      { a: 'victor', b: 'marc', type: 'famille', label: 'Père', aff: 78 },
      { a: 'victor', b: 'jules', type: 'famille', label: 'Frère', aff: 74 },
      { a: 'victor', b: 'tom', type: 'famille', label: 'Frère', aff: 74 },
      { a: 'jules', b: 'tom', type: 'famille', label: 'Frère', aff: 74 },
      { a: 'claire', b: 'jules', type: 'famille', label: 'Fils', aff: 82 },
      { a: 'claire', b: 'tom', type: 'famille', label: 'Fils', aff: 82 },
      { a: 'marc', b: 'jules', type: 'famille', label: 'Fils', aff: 80 },
      { a: 'marc', b: 'tom', type: 'famille', label: 'Fils', aff: 80 }
    ],
    // Positions : elles viennent du vrai plan (donnees/clermont.json). `x`, `z` et `rot` peuvent être
    // fixés à la main dans l'application (Paramètres, Lieux, Déplacer).
    lieux: [
      { id: 'maison', art: 'la ', nom: 'Maison de Victor', genre: 'maison', w: 10, d: 11, porte: [0.8, 14.2], emprise: [26, 46, 0, -8] },
      { id: 'lycee', nom: 'Lycée du Plateau', genre: 'ecole', w: 44, d: 28, couleur: '#e6d3b3' },
      { id: 'sallesport', nom: 'La salle', genre: 'sport', w: 28, d: 18, ouvert: [6, 23], prix: 0, couleur: '#2b2d33' },
      { id: 'victoire', art: 'la ', nom: 'Place de la Victoire', genre: 'terrasse', w: 32, d: 24, emprise: [0, 0], porte: [0, 13], ouvert: [9, 25], prix: 5 },
      { id: 'jaude', art: 'la ', nom: 'Place de Jaude', genre: 'centre', w: 24, d: 42, emprise: [0, 0], ouvert: [9, 21], prix: 0 },
      { id: 'lecoq', art: 'le ', nom: 'Jardin Lecoq', genre: 'parc', w: 90, d: 60, emprise: [0, 0], reel: true, ouvert: [7, 21], prix: 0 },
      { id: 'puy', art: 'le ', nom: 'Puy de Dôme', genre: 'sommet', w: 6, d: 6, porte: [0, 0], emprise: [0, 0], loin: 50, ouvert: [7, 20], prix: 0 },
      { id: 'mediatheque', art: 'la ', nom: 'Médiathèque', genre: 'biblio', w: 22, d: 15, ouvert: [10, 19], prix: 0, couleur: '#d9dcd6' },
      { id: 'cinema', art: 'le ', nom: 'Cinéma', genre: 'cinema', w: 18, d: 18, ouvert: [13, 24], prix: 8, couleur: '#b23a3a' },
      { id: 'midi', art: 'le ', nom: 'Snack près du lycée', genre: 'resto', w: 13, d: 12, ouvert: [10.5, 21], prix: 6, couleur: '#c8553d' },
      { id: 'snack', nom: 'Le Comptoir', genre: 'resto', w: 13, d: 12, ouvert: [11, 23], prix: 9, couleur: '#e0a83f' },
      { id: 'stade', art: 'le ', nom: 'City-stade', genre: 'stade', w: 36, d: 24, ouvert: [8, 22], prix: 0 },
      { id: 'gare', art: 'la ', nom: 'Gare de Clermont', genre: 'gare', w: 18, d: 9, emprise: [0, 0] },
      { id: 'ski', nom: 'Super-Besse', ou: 'au ski à Super-Besse', genre: 'ailleurs', garde: true, loin: 5, x: 0, z: 0, rot: 0, w: 1, d: 1, fixe: true },
      { id: 'peche', nom: 'Bord de l\'Allier', ou: 'à la pêche au bord de l\'Allier', genre: 'ailleurs', garde: true, loin: 5, x: 0, z: 0, rot: 0, w: 1, d: 1, fixe: true },
      { id: 'camp', nom: 'Week-end scout', ou: 'en week-end scout', genre: 'ailleurs', garde: true, loin: 5, x: 0, z: 0, rot: 0, w: 1, d: 1, fixe: true },
      { id: 'lyceenord', nom: 'Lycée du Nord', genre: 'ecole', w: 26, d: 20, couleur: '#d9c3a5' },
      { id: 'lyceesud', nom: 'Lycée du Sud', genre: 'ecole', w: 26, d: 20, couleur: '#e3c9b0' },
      { id: 'commerce', nom: 'École de commerce', genre: 'bureau', w: 16, d: 16, couleur: '#b9c7d1' },
      { id: 'chez-sacha', nom: 'Chez Sacha', genre: 'logement', w: 11, d: 10, couleur: '#ecdcc0' },
      { id: 'chez-noe', nom: 'Chez Noé', genre: 'logement', w: 11, d: 10, couleur: '#e8cdb2' },
      { id: 'chez-louise', nom: 'Chez Louise', genre: 'logement', w: 11, d: 10, couleur: '#efe3d2' },
      { id: 'chez-ines', nom: 'Chez Inès', genre: 'logement', w: 11, d: 10, couleur: '#e9d7c9' },
      { id: 'chez-nassim', nom: 'Chez Nassim', genre: 'logement', w: 11, d: 10, couleur: '#ead9bd' },
      { id: 'chez-emma', nom: 'Chez Emma', genre: 'logement', w: 11, d: 10, couleur: '#e6dccf' },
      { id: 'chez-robin', nom: 'Chez Robin (Clermont)', genre: 'logement', w: 11, d: 10, couleur: '#dfe0d4' },
      { id: 'residence', art: 'la ', nom: 'Résidence', genre: 'logement', w: 18, d: 11, couleur: '#dcd2c6', etages: 4 },
      { id: 'gare-lyon', art: 'la ', nom: 'Gare de Lyon Part-Dieu', genre: 'gare', w: 18, d: 9, ville: 'lyon' },
      { id: 'colline', nom: 'École de la Colline', genre: 'ecole', w: 26, d: 18, ville: 'lyon', couleur: '#e9cfa8' },
      { id: 'appart-lyon', art: 'l\'', nom: 'Appartement de Robin', genre: 'logement', w: 13, d: 11, ville: 'lyon', couleur: '#e7b98a', etages: 4 },
      { id: 'vieux-lyon', art: 'les ', nom: 'Quais de Lyon', genre: 'terrasse', w: 18, d: 11, ville: 'lyon', ouvert: [9, 25], prix: 6 }
    ],
    evenements: [
      { id: 'prof-absent', nom: 'Prof absent', actif: true, proba: 9, quand: 'semaine', cible: 'victor', special: 'annuleCours', effets: { humeur: 5, stress: -3 }, texte: 'Un prof est absent : un cours de {nom} est annulé.' },
      { id: 'controle-surprise', nom: 'Contrôle surprise', actif: true, proba: 5, quand: 'semaine', cible: 'victor', special: 'controle', effets: { stress: 10 }, texte: 'Contrôle surprise pour {nom}.' },
      { id: 'tram', nom: 'Rues bloquées', actif: true, proba: 6, quand: 'tous', cible: 'tous', special: 'retard', effets: {}, texte: 'Travaux au centre-ville : tous les trajets sont plus longs aujourd\'hui.' },
      { id: 'rhume', nom: 'Petit rhume', actif: true, proba: 2, quand: 'tous', cible: 'victor', special: 'malade', effets: { energie: -14, humeur: -6 }, texte: '{nom} a attrapé un petit rhume.' },
      { id: 'insomnie', nom: 'Mauvaise nuit', actif: true, proba: 4, quand: 'tous', cible: 'victor', special: 'insomnie', effets: {}, texte: '{nom} va avoir du mal à s\'endormir ce soir.' },
      { id: 'dispute', nom: 'Petite dispute', actif: true, proba: 3, quand: 'tous', cible: 'victor', special: 'dispute', effets: { humeur: -8, stress: 5 }, texte: '{nom} et {ami} se sont pris la tête pour une bêtise.' },
      { id: 'bonne-nouvelle', nom: 'Bonne nouvelle', actif: true, proba: 6, quand: 'tous', cible: 'victor', effets: { humeur: 9, motivation: 6 }, texte: '{nom} a reçu une bonne nouvelle : la journée devient plus légère.' },
      { id: 'coup-de-main', nom: 'Petit service payé', actif: true, proba: 4, quand: 'weekend', cible: 'victor', effets: { argent: 25 }, texte: '{nom} a rendu service à un voisin et a gagné un peu d\'argent.' },
      { id: 'ski', nom: 'Journée au ski', actif: true, proba: 25, quand: 'vendredi', mois: [12, 1, 2, 3], cible: 'victor', special: 'partir', lieu: 'ski', h1: '08:00', h2: '18:30', effets: { humeur: 4 }, texte: '{nom} prépare ses skis : demain, c\'est Super-Besse.' },
      { id: 'peche', nom: 'Matinée pêche', actif: true, proba: 40, quand: 'vendredi', cible: 'jules', avec: ['marc'], special: 'partir', lieu: 'peche', h1: '09:00', h2: '12:30', effets: { humeur: 4 }, texte: '{nom} prépare ses cannes : demain matin, pêche au bord de l\'Allier avec son père.' },
      { id: 'scouts', nom: 'Week-end scout', actif: true, proba: 12, quand: 'vendredi', cible: 'victor', special: 'partir', lieu: 'camp', jours: 2, h1: '09:00', h2: '17:00', effets: {}, texte: '{nom} fait son sac : il part en week-end avec les routiers.' },
      { id: 'anniversaire', nom: 'Anniversaire surprise', actif: true, proba: 3, quand: 'weekend', cible: 'victor', special: 'soiree', effets: { humeur: 6 }, texte: 'Soirée d\'anniversaire improvisée : {ami} invite {nom}.' }
    ],
    objectifs: [
      { id: 'bac', nom: 'Passer les 15 de moyenne', indicateur: 'niveau', cible: 15, actif: true },
      { id: 'forme', nom: 'Gagner en forme physique', indicateur: 'forme', cible: 62, actif: true },
      { id: 'amis', nom: 'Voir ses amis chaque semaine', indicateur: 'amisSemaine', cible: 8, actif: true },
      { id: 'sommeil', nom: 'Dormir assez', indicateur: 'sommeilHeures', cible: 8, actif: true }
    ],
    poids: { sommeil: 5, energie: 5, bienetre: 7, ecole: 7, forme: 6, social: 5, regularite: 3, budget: 2 },
    strategiePerso: { coucher: 23, sport: 3, creneau: 'apres-cours', revision: 60, sorties: 2, sortiesSemaine: false },
    scenarios: [
      { id: 'mois-normal', nom: 'Un mois ordinaire', desc: 'Trente jours de cours, sans rien de spécial.', strategie: 'spontane', base: true, modif: {} },
      { id: 'examens', nom: 'Période d\'examens', desc: 'Quatre contrôles par semaine et un départ déjà stressé.', strategie: 'spontane', base: true, modif: { examensParSemaine: 4, stress: 55 } },
      { id: 'fauche', nom: 'Fauché', desc: 'Cinq euros en poche et plus d\'argent de poche.', strategie: 'spontane', base: true, modif: { argent: 5, argentPoche: 0 } },
      { id: 'epuise', nom: 'Départ épuisé', desc: 'Grosse dette de sommeil et moral en baisse dès le premier jour.', strategie: 'spontane', base: true, modif: { sommeil: 25, energie: 30, humeur: 40 } },
      { id: 'beau-temps', nom: 'Grand soleil', desc: 'Un mois sans pluie : tout le monde est dehors.', strategie: 'spontane', base: true, modif: { meteo: 'soleil' } }
    ]
  };
}

// Types de lieux : ce qu'on peut y faire et à quoi ils ressemblent
export const GENRES = {
  ailleurs: { nom: 'Hors de Clermont', icone: 'map-pin', reserve: true },
  maison: { nom: 'Maison détaillée', icone: 'house', reserve: true },
  logement: { nom: 'Logement', icone: 'house' },
  ecole: { nom: 'Établissement scolaire', icone: 'school' },
  bureau: { nom: 'Lieu de travail', icone: 'briefcase' },
  sport: { nom: 'Salle de sport', icone: 'dumbbell' },
  terrasse: { nom: 'Bar avec terrasse', icone: 'glass-water' },
  centre: { nom: 'Place commerçante', icone: 'shopping-bag' },
  commerce: { nom: 'Magasin', icone: 'shopping-bag' },
  parc: { nom: 'Parc', icone: 'trees' },
  sommet: { nom: 'Sommet', icone: 'mountain', reserve: true },
  biblio: { nom: 'Médiathèque', icone: 'library' },
  cinema: { nom: 'Cinéma ou loisir', icone: 'clapperboard' },
  resto: { nom: 'Restaurant', icone: 'utensils' },
  stade: { nom: 'Terrain de sport', icone: 'volleyball' },
  gare: { nom: 'Gare', icone: 'train-front', reserve: true }
};

// Noms de remplacement pour la version anonyme
export const ANONYME = {
  nom: 'Une vie simulée',
  personnages: ['Alex', 'Robin', 'Sacha', 'Noé', 'Louise', 'Inès', 'Claire', 'Marc', 'Jules', 'Tom', 'Zoé', 'Max', 'Léa', 'Hugo', 'Anna', 'Paul'],
  lieux: {
    maison: 'Maison familiale', lycee: 'Lycée du Plateau', sallesport: 'Salle de sport', victoire: 'Place de la Fontaine', jaude: 'Grande Place', lecoq: 'Jardin public',
    'lyceenord': 'Lycée du Nord', lyceesud: 'Lycée du Sud', colline: 'École de la Colline', commerce: 'École de commerce'
  }
};
