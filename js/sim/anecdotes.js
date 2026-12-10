// Les petites histoires : ce qui leur arrive entre amis, en couple, en famille.
// Chaque histoire part de ce que vit vraiment la simulation (où ils sont, l'heure, le temps qu'il fait,
// une note, une séance…) et a un effet sur l'humeur et les relations. Certaines ont une suite.
import { hacher, Hasard, borne, jourSemaine, de, que, virgule } from '../util.js';

export const THEMES = { amitie: ['Amitié', 'users'], amour: ['Amour', 'heart'], famille: ['Famille', 'house'], lycee: ['Lycée', 'school'], solo: ['Perso', 'smile'] };
const e = (p) => p.genre === 'f' ? 'e' : '', il = (p) => p.genre === 'f' ? 'elle' : 'il', Il = (p) => p.genre === 'f' ? 'Elle' : 'Il', lui = (p) => p.genre === 'f' ? 'elle' : 'lui', ils = (c) => c.a.genre === 'f' && c.b.genre === 'f' ? 'elles' : 'ils';
const qu = (p) => `qu'${il(p)}`;
const OBJETS = ['son chargeur', 'sa calculatrice', 'ses écouteurs', 'son parapluie', 'sa gourde', 'son pull préféré'];
const SERIES = ['une série policière', 'une série coréenne', 'un vieux dessin animé', 'une émission de cuisine', 'un documentaire sur l\'espace'];

// qui : lien entre a et b ; ou : présents ensemble (défaut), 'tel' à distance ; si : condition ; t : texte ;
// r : relation, h : humeur des deux, ha / hb : humeur de chacun ; suite : [histoire, jours mini, jours maxi]
const T = {
  // ── Amitié ──
  fourire: { qui: 'amitie', t: (c) => `${c.a.nom} et ${c.b.nom} partent en fou rire. Impossible de s'arrêter, et personne autour ne comprend pourquoi.`, r: 1.5, h: 5 },
  surnom: { qui: 'amitie', t: (c) => `${c.a.nom} trouve un surnom ridicule à ${c.b.nom}. ${Il(c.b)} fait semblant de s'en moquer.`, r: 0.5, ha: 3, suite: ['surnom2', 1, 4] },
  surnom2: { suite: 1, t: (c) => `Le surnom ${de(c.b.nom)} a pris : toute la bande l'utilise. ${c.b.nom} cherche déjà comment se venger ${de(c.a.nom)}.`, r: 0.5, h: 2 },
  pret: { qui: 'amitie', x: OBJETS, t: (c) => `${c.a.nom} prête ${c.x} à ${c.b.nom}. « Promis, demain je te rends tout », dit ${il(c.b)}.`, r: 0.5, h: 1, suite: ['pret2', 2, 5] },
  pret2: { suite: 1, t: (c, n) => n < 0.55 ? `${c.b.nom} a encore oublié de rendre ${c.x} à ${c.a.nom}. C'est devenu une blague entre eux.` : `${c.b.nom} rend enfin ce ${qu(c.b)} avait emprunté à ${c.a.nom}, avec un paquet de gâteaux pour se faire pardonner.`, r: 1, h: 2 },
  pari: { qui: 'amitie', t: (c) => `${c.a.nom} parie un goûter avec ${c.b.nom} ${qu(c.a)} tient trois jours sans réseaux sociaux.`, r: 0.5, h: 2, suite: ['pari2', 3, 4] },
  pari2: { suite: 1, t: (c, n) => n < 0.7 ? `${c.a.nom} a craqué : ${il(c.a)} doit un goûter à ${c.b.nom}, qui ne se prive pas de le rappeler.` : `${c.a.nom} a tenu ses trois jours. ${c.b.nom} paie le goûter, ${c.b.genre === 'f' ? 'belle joueuse' : 'beau joueur'}.`, r: 1.5, h: 3 },
  confidence: { qui: 'amitie', si: (c) => c.r.aff > 60 && c.h > 15, t: (c) => `${c.a.nom} se confie à ${c.b.nom} sur ce qui ${c.a.genre === 'f' ? 'la' : 'le'} stresse en ce moment. ${c.b.nom} écoute sans juger.`, r: 3, ha: 6 },
  desaccord: { qui: 'amitie', si: (c) => c.A.humeur < 64, t: (c) => `${c.a.nom} et ${c.b.nom} s'accrochent pour une broutille : une histoire de message laissé en « vu ».`, r: -4, h: -5, suite: ['reconcil', 1, 3] },
  reconcil: { suite: 1, t: (c, n) => n < 0.6 ? `${c.b.nom} fait le premier pas et ${c.a.nom} s'excuse aussi. L'histoire du message est oubliée.` : `${c.a.nom} envoie une vidéo débile à ${c.b.nom}. ${Il(c.b)} répond par un cœur : c'est réglé.`, r: 5, h: 5 },
  photo: { qui: 'amitie', si: (c) => c.dehors, t: (c) => `${c.a.nom} prend ${c.b.nom} en photo au pire moment. La photo finit dans le groupe dans la minute.`, r: 0.5, ha: 4, hb: -1 },
  souvenir: { qui: 'amitie', si: (c) => c.r.aff > 65, t: (c) => `${c.a.nom} et ${c.b.nom} ressortent leurs vieilles photos et n'en reviennent pas de leurs coupes de cheveux.`, r: 2, h: 5 },
  midi: { qui: 'amitie', si: (c) => c.genre === 'resto' && c.h > 10.8 && c.h < 14.2, t: (c) => `${c.a.nom} et ${c.b.nom} débattent dix minutes pour savoir quoi manger et prennent exactement comme d'habitude.`, r: 1, h: 3 },
  sauce: { qui: 'amitie', si: (c) => c.genre === 'resto' && c.h > 10.8 && c.h < 14.2, t: (c) => `${c.a.nom} fait tomber de la sauce sur son pull juste avant les cours. ${c.b.nom} propose de dire que c'est la mode.`, r: 0.8, ha: -1, hb: 4 },
  frites: { qui: 'amitie', si: (c) => c.genre === 'resto' && c.h > 10.8 && c.h < 14.2, t: (c) => `« Je n'ai pas faim », dit ${c.b.nom}, avant de finir les frites ${de(c.a.nom)}.`, r: 0.5, ha: -1, hb: 3 },
  retardmidi: { qui: 'amitie', cat: 'lycee', si: (c) => c.genre === 'resto' && c.h > 12 && c.h < 14.2, t: (c) => `${c.a.nom} et ${c.b.nom} n'ont pas vu l'heure passer et remontent au lycée en courant, le sandwich à la main.`, r: 1.5, h: 3 },
  conseilcoeur: { qui: 'amitie', cat: 'amour', si: (c) => c.flirt && c.flirt !== c.b.nom, t: (c) => `${c.a.nom} montre son message à ${c.b.nom} avant de l'envoyer à ${c.flirt}. Verdict : trop long, enlève les trois smileys.`, r: 2, ha: 3, hb: 3 },
  taquine: { qui: 'amitie', cat: 'amour', si: (c) => c.flirt && c.flirt !== c.b.nom, t: (c) => `${c.b.nom} demande à ${c.a.nom} où ça en est avec ${c.flirt}. « On parle, c'est tout. » Il est devenu tout rouge.`.replace('Il est', Il(c.a) + ' est').replace('tout rouge', c.a.genre === 'f' ? 'toute rouge' : 'tout rouge'), r: 1, ha: 1, hb: 4 },
  celib: { qui: 'amitie', cat: 'amour', si: (c) => c.a.coeur && c.r.aff > 65, t: (c) => `${c.b.nom} demande à ${c.a.nom} où ${il(c.a)} en est côté cœur. « Tranquille, j'ai un projet et une salle de sport. »`, r: 1.5, h: 3 },
  avantami: { qui: 'amitie', cat: 'amour', si: (c) => c.a.coeur?.avant && c.r.aff > 72 && c.h > 16, t: (c) => `${c.a.nom} reparle ${de(c.a.coeur.avant)} avec ${c.b.nom}. Pas de regrets, mais ça fait du bien d'en parler à quelqu'un.`, r: 3, ha: 5 },
  addition: { qui: 'amitie', si: (c) => ['terrasse', 'resto'].includes(c.genre), t: (c) => `Au moment de payer, ${c.a.nom} s'aperçoit ${qu(c.a)} a oublié son portefeuille. ${c.b.nom} avance, « comme d'habitude ».`, r: 0.5, h: 1 },
  commande: { qui: 'amitie', si: (c) => ['terrasse', 'resto'].includes(c.genre), t: (c) => `Le serveur inverse les commandes ${de(c.a.nom)} et ${de(c.b.nom)}. Chacun goûte, et ils décident de ne rien dire.`, r: 0.5, h: 3 },
  inconnu: { qui: 'amitie', si: (c) => c.genre === 'terrasse' || c.genre === 'centre', t: (c) => `${c.a.nom} fait de grands signes à quelqu'un de l'autre côté de la place. Ce n'était pas la bonne personne. ${c.b.nom} en pleure de rire.`, r: 1, ha: -1, hb: 5 },
  pluie: { qui: 'amitie', si: (c) => c.pluie && c.dehors, t: (c) => `L'averse tombe d'un coup. ${c.a.nom} et ${c.b.nom} courent s'abriter et arrivent trempés.`, r: 1.5, h: 3 },
  muscu: { qui: 'amitie', si: (c) => c.genre === 'sport', t: (c) => `${c.a.nom} met un peu trop de poids pour impressionner ${c.b.nom}. ${c.b.nom} vient l'aider à reposer la barre.`, r: 1, ha: -1, hb: 3 },
  record: { qui: 'amitie', si: (c) => c.genre === 'sport', t: (c) => `${c.b.nom} encourage ${c.a.nom} jusqu'à la dernière répétition : c'est son nouveau record.`, r: 2, ha: 7, hb: 3 },
  film: { qui: 'amitie', si: (c) => c.genre === 'cinema', t: (c) => `${c.a.nom} a adoré le film, ${c.b.nom} s'est endormi${e(c.b)} au milieu. Le débat dure jusqu'à l'arrêt de bus.`, r: 1, h: 3 },
  projet: { qui: 'amitie', si: (c) => c.a.projet?.min || c.b.projet?.min, t: (c) => { const [p, q] = c.a.projet?.min ? [c.a, c.b] : [c.b, c.a]; return `${p.nom} montre ses dernières idées pour ${p.projet.nom} à ${q.nom}, qui joue le client le plus pénible du monde.`; }, r: 2, h: 4 },
  projet2: { qui: 'amitie', si: (c) => c.a.projet?.min, t: (c) => `${c.b.nom} trouve un défaut dans ${c.a.projet.nom}. ${c.a.nom} boude dix secondes, puis note tout : c'est une bonne remarque.`, r: 1.5, ha: 2 },
  ski: { qui: 'amitie', si: (c) => /ski/i.test(c.sejour || ''), t: (c) => `${c.sejourDe.nom} raconte sa journée au ski à ${c.sejourA.nom}. À chaque version, la piste devient plus raide.`, r: 1, h: 4 },
  scouts: { qui: 'amitie', si: (c) => /scout/i.test(c.sejour || ''), t: (c) => `${c.sejourDe.nom} raconte le week-end scout à ${c.sejourA.nom} : la tente, le froid et les pâtes trop cuites.`, r: 1, h: 4 },
  weekend: { qui: 'amitie', si: (c) => c.js === 3 || c.js === 4, t: (c) => `${c.a.nom} et ${c.b.nom} passent vingt minutes à organiser le week-end et finissent sans avoir rien décidé.`, r: 0.5, h: 2 },
  goutsm: { qui: 'amitie', t: (c) => `${c.a.nom} fait écouter son morceau du moment à ${c.b.nom}. Verdict : « Non. Remets-le quand même. »`, r: 1, h: 3 },
  retardami: { qui: 'amitie', si: (c) => c.dehors, t: (c) => `${c.b.nom} avait écrit « j'arrive » en partant de chez ${lui(c.b)}. ${c.a.nom} n'est même plus surpris${e(c.a)}.`, r: 0, ha: -1, hb: 1 },
  gouter: { qui: 'amitie', si: (c) => c.h > 15 && c.h < 18.5, t: (c) => `${c.a.nom} partage son dernier pain au chocolat avec ${c.b.nom}. Le plus gros morceau part du mauvais côté.`, r: 1.5, h: 3 },
  defi: { qui: 'amitie', si: (c) => c.dehors, t: (c) => `${c.a.nom} met ${c.b.nom} au défi de commander avec un accent anglais. ${c.b.nom} va jusqu'au bout.`, r: 1.5, h: 5 },
  theorie: { qui: 'amitie', t: (c) => `${c.a.nom} explique une théorie absurde avec un sérieux total. ${c.b.nom} est à deux doigts d'y croire.`, r: 0.8, h: 3 },
  cadeauami: { qui: 'amitie', si: (c) => c.r.aff > 62, t: (c) => `${c.a.nom} a vu un truc en vitrine qui ferait plaisir à ${c.b.nom} et le garde en tête pour son anniversaire.`, r: 1, ha: 2 },
  voyage: { qui: 'amitie', si: (c) => c.r.aff > 60, t: (c) => `${c.a.nom} et ${c.b.nom} imaginent leurs vacances d'été : un train, deux sacs et zéro plan.`, r: 2, h: 5, suite: ['voyage2', 3, 8] },
  voyage2: { suite: 1, t: (c, n) => n < 0.5 ? `Les vacances ${de(c.a.nom)} et ${de(c.b.nom)} avancent : ils ont enfin un budget. Il est ridicule, mais il existe.` : `${c.a.nom} a fait un tableau pour les vacances. ${c.b.nom} y a ajouté une colonne « glaces ».`, r: 1.5, h: 4 },
  jaloux: { qui: 'amitie', si: (c) => c.r.aff > 70 && c.A.social < 50, t: (c) => `${c.a.nom} apprend que ${c.b.nom} est sorti${e(c.b)} sans ${lui(c.a)} et le prend un peu mal, sans oser le dire.`.replace(/que ([AEIOUÉ])/, "qu'$1"), r: -3, ha: -5, suite: ['jaloux2', 1, 3] },
  jaloux2: { suite: 1, t: (c) => `${c.b.nom} comprend que ${c.a.nom} s'est senti${e(c.a)} mis${e(c.a)} de côté. La prochaine sortie, c'est ${c.a.nom} qui choisit.`.replace(/que ([AEIOUÉ])/, "qu'$1"), r: 5, h: 5 },
  // ── À distance ──
  groupe: { qui: 'amitie', ou: 'tel', t: (c) => `${c.a.nom} renomme la conversation de groupe. ${c.b.nom} la renomme aussitôt. Ça dure une heure.`, r: 1, h: 3 },
  vocal: { qui: 'amitie', ou: 'tel', t: (c) => `${c.a.nom} envoie un vocal de quatre minutes à ${c.b.nom}, qui l'écoute en vitesse double.`, r: 1, h: 2 },
  message: { qui: 'amitie', ou: 'tel', si: (c) => c.B.humeur < 55, t: (c) => `${c.a.nom} sent que ${c.b.nom} n'a pas le moral et lui écrit juste « ça va toi ? ». Ça fait du bien.`, r: 3, hb: 7, ha: 2 },
  loin: { qui: 'amitie', ou: 'tel', si: (c) => c.villes, t: (c) => `${c.lyon.nom} appelle ${c.clermont.nom} depuis Lyon. Ils comptent les jours avant de se revoir.`, r: 2, h: 4 },
  soutien: { qui: 'amitie', ou: 'tel', si: (c) => c.B.malade > 0, t: (c) => `${c.b.nom} est malade. ${c.a.nom} lui envoie des nouvelles, les cours, et trois blagues pas drôles.`, r: 3, hb: 6 },
  revisions: { qui: 'amitie', ou: 'tel', si: (c) => c.B.exams.some((x) => !x.fait && x.j - c.jour === 1), t: (c) => `${c.b.nom} panique pour son contrôle de demain. ${c.a.nom} reste au téléphone ${c.h > 21 ? 'tard ' : ''}pour ${c.b.genre === 'f' ? 'la' : 'le'} faire réviser.`, r: 3, hb: 4 },
  // ── Lycée ──
  pionne: { qui: 'amitie', cat: 'lycee', si: (c) => c.genre === 'ecole', t: (c) => `${c.a.nom} et ${c.b.nom} se font reprendre dans le couloir parce qu'${ils(c)} rient trop fort.`, r: 1, h: 2 },
  machine: { qui: 'amitie', cat: 'lycee', si: (c) => c.genre === 'ecole', t: (c) => `Le distributeur avale la pièce ${de(c.a.nom)}. ${c.b.nom} tape dessus au bon endroit et deux barres tombent.`, r: 1, h: 4 },
  rumeur: { qui: 'amitie', cat: 'lycee', si: (c) => c.genre === 'ecole', t: (c) => `Une rumeur circule : le prof de demain serait absent. ${c.a.nom} et ${c.b.nom} y croient à moitié.`, r: 0.3, h: 2, suite: ['rumeur2', 1, 1] },
  rumeur2: { suite: 1, cat: 'lycee', t: (c) => `Le prof était bien là, à l'heure. ${c.a.nom} et ${c.b.nom} ne croiront plus jamais une rumeur. Jusqu'à la prochaine.`, h: -1 },
  notes: { qui: 'amitie', cat: 'lycee', si: (c) => c.genre === 'ecole' && c.A.notes.length && c.B.notes.length, t: (c) => { const x = c.A.notes.at(-1)[1], y = c.B.notes.at(-1)[1], n = (v) => virgule(v, v % 1 ? 1 : 0); return x === y ? `${c.a.nom} et ${c.b.nom} ont eu la même note : ${n(x)}. Le prof les regarde bizarrement.` : `${c.a.nom} et ${c.b.nom} comparent leurs dernières notes : ${n(x)} contre ${n(y)}. ${x > y ? c.a.nom : c.b.nom} savoure en silence.`; }, r: 0.5, h: 1 },
  groupeexpo: { qui: 'amitie', cat: 'lycee', si: (c) => c.genre === 'ecole' && c.A.act.spe, t: (c) => `${c.a.nom} et ${c.b.nom} se mettent ensemble pour un exposé. ${c.a.nom} s'occupe du fond, ${c.b.nom} promet de faire « un truc beau ».`, r: 2, h: 2, suite: ['expo2', 4, 7] },
  expo2: { suite: 1, cat: 'lycee', t: (c, n) => n < 0.6 ? `L'exposé ${de(c.a.nom)} et ${de(c.b.nom)} se passe bien, même si la clé USB a marché au troisième essai.` : `Exposé terminé la veille à 23 h. ${c.a.nom} et ${c.b.nom} jurent de s'y prendre plus tôt la prochaine fois.`, r: 2, h: 3 },
  // ── Amour ──
  regard: { qui: 'amour', t: (c) => `${c.a.nom} et ${c.b.nom} se tiennent la main et oublient complètement les autres.`, r: 1.5, h: 6 },
  pull: { qui: 'amour', t: (c) => `${c.a.nom} porte un pull ${de(c.b.nom)}. ${c.b.nom} fait remarquer que c'est le troisième ce mois-ci.`, r: 1, h: 4 },
  cadeau: { qui: 'amour', t: (c) => `${c.a.nom} offre un petit carnet à ${c.b.nom}, sans raison particulière. Grand sourire.`, r: 3, ha: 4, hb: 8 },
  serie: { qui: 'amour', x: SERIES, t: (c) => `${c.a.nom} et ${c.b.nom} commencent ${c.x} à deux, avec interdiction de prendre de l'avance.`, r: 2, h: 5, suite: ['serie2', 2, 5] },
  serie2: { suite: 1, t: (c, n) => n < 0.65 ? `${c.b.nom} a regardé deux épisodes en avance. ${c.a.nom} l'a deviné à sa tête. C'est une trahison.` : `${c.a.nom} et ${c.b.nom} terminent leur saison. La fin divise le couple.`, r: -0.5, h: 2 },
  brouille: { qui: 'amour', si: (c) => c.A.humeur < 66, t: (c) => `Petite tension entre ${c.a.nom} et ${c.b.nom} : ils n'ont pas eu une minute à deux cette semaine.`, r: -4, h: -7, suite: ['paix', 1, 2] },
  paix: { suite: 1, t: (c) => `${c.a.nom} et ${c.b.nom} se parlent franchement et décident de se garder un moment à eux chaque semaine.`, r: 6, h: 8 },
  chocolat: { qui: 'amour', si: (c) => c.dehors, t: (c) => `${c.a.nom} et ${c.b.nom} partagent un chocolat chaud, une seule cuillère, et la négocient à chaque tour.`, r: 1.5, h: 5 },
  parents: { qui: 'amour', t: (c) => `${c.a.nom} est invité${e(c.a)} à déjeuner chez les parents ${de(c.b.nom)} et demande trois fois quoi mettre.`, r: 1, ha: -1, hb: 4, suite: ['parents2', 3, 6] },
  parents2: { suite: 1, t: (c, n) => n < 0.75 ? `Le déjeuner chez les parents ${de(c.b.nom)} s'est très bien passé. ${c.a.nom} a repris deux fois du dessert.` : `Au déjeuner chez les parents ${de(c.b.nom)}, ${c.a.nom} a renversé son verre. Tout le monde en a ri, surtout ${c.b.nom}.`, r: 3, h: 6 },
  bonnenuit: { qui: 'amour', ou: 'tel', si: (c) => c.h > 20.5, t: (c) => `${c.a.nom} et ${c.b.nom} se disent bonne nuit quatre fois. Aucun des deux ne raccroche.`, r: 1.5, h: 5 },
  manque: { qui: 'amour', ou: 'tel', t: (c) => `${c.a.nom} envoie une photo de son chocolat chaud à ${c.b.nom} : « il manque quelqu'un ».`, r: 1.5, h: 4 },
  surprise: { qui: 'amour', ou: 'tel', t: (c) => `${c.a.nom} prépare une surprise pour ${c.b.nom} et demande à tout le monde de garder le secret.`, r: 0, ha: 4, suite: ['surprise2', 2, 5] },
  surprise2: { suite: 1, t: (c) => `La surprise ${de(c.a.nom)} est dévoilée : une balade et un goûter préparé maison. ${c.b.nom} n'avait rien vu venir.`, r: 5, ha: 6, hb: 10 },
  // ── Ils se parlent, mais ne sont pas encore ensemble ──
  papote: { qui: 'flirt', cat: 'amour', si: (c) => c.genre === 'ecole', t: (c) => `${c.a.nom} et ${c.b.nom} restent à discuter après la sonnerie. Ils sont les derniers à partir.`, r: 1.5, h: 6 },
  rire: { qui: 'flirt', cat: 'amour', t: (c) => `${c.a.nom} raconte une blague ratée à ${c.b.nom}, qui rit quand même. Les amis échangent un regard.`, r: 1.5, h: 5 },
  place: { qui: 'flirt', cat: 'amour', si: (c) => c.genre === 'ecole', t: (c) => `Comme par hasard, ${c.a.nom} se retrouve encore à côté ${de(c.b.nom)} à la pause.`, r: 1, h: 4 },
  ecouteurs: { qui: 'flirt', cat: 'amour', t: (c) => `${c.a.nom} et ${c.b.nom} partagent une paire d'écouteurs et ne sont d'accord sur aucune chanson.`, r: 1.5, h: 5 },
  tard: { qui: 'flirt', cat: 'amour', ou: 'tel', t: (c) => `${c.a.nom} et ${c.b.nom} s'écrivent toute la soirée. De tout, de rien, surtout de rien.`, r: 1.5, h: 5 },
  ecrit: { qui: 'flirt', cat: 'amour', ou: 'tel', t: (c) => `${c.a.nom} voit que ${c.b.nom} est en train d'écrire. Puis plus. Puis encore. Finalement : « mdr ».`.replace(/que ([AEIOUÉ])/, "qu'$1"), r: 0.5, h: 3 },
  hesite: { qui: 'flirt', cat: 'amour', ou: 'tel', t: (c) => `${c.a.nom} écrit un message à ${c.b.nom}, l'efface, le réécrit, et envoie une photo de son chat à la place.`.replace('une photo de son chat', 'une vidéo drôle'), r: 0.5, h: 2, suite: ['hesite2', 2, 5] },
  hesite2: { suite: 1, t: (c, n) => n < 0.6 ? `${c.a.nom} et ${c.b.nom} se retrouvent pour un chocolat chaud. « Juste comme ça », précisent-ils tous les deux.` : `${c.a.nom} et ${c.b.nom} se disent bonjour en même temps, au revoir en même temps, et rougissent en même temps.`, r: 2, h: 6 },
  // ── Parents (couple) ──
  cafe: { qui: 'epoux', cat: 'famille', si: (c) => c.h < 18, t: (c) => `${c.a.nom} et ${c.b.nom} prennent enfin un café tranquilles, sans que personne ne les appelle depuis l'étage. Ça dure six minutes.`, r: 1, h: 4 },
  courses: { qui: 'epoux', cat: 'famille', t: (c) => `${c.a.nom} a fait les courses mais a oublié le seul truc demandé par ${c.b.nom}.`, r: -0.3, ha: -1, hb: 1 },
  vacances: { qui: 'epoux', cat: 'famille', si: (c) => c.h > 18, t: (c) => `${c.a.nom} et ${c.b.nom} cherchent une location pour les vacances. ${c.a.nom} veut la montagne, ${c.b.nom} la mer.`, r: 0.5, h: 3, suite: ['vacances2', 2, 6] },
  vacances2: { suite: 1, cat: 'famille', t: (c, n) => `Débat tranché pour les vacances : ce sera ${n < 0.5 ? 'la montagne' : 'la mer'}. ${n < 0.5 ? c.a.nom : c.b.nom} a gagné, et le rappelle.`, r: 1, h: 4 },
  // ── Parent et enfant ──
  bravo: { qui: 'parent', si: (c) => c.note >= 14, t: (c) => `${c.b.nom} annonce son ${c.noteT} à ${c.a.nom}, l'air de rien. ${c.a.nom} est très ${c.a.genre === 'f' ? 'fière' : 'fier'} et le répète deux fois au dîner.`, r: 3, h: 7 },
  mauvaise: { qui: 'parent', si: (c) => c.note !== null && c.note < 9, t: (c) => `${c.b.nom} met deux heures à avouer son ${c.noteT} à ${c.a.nom}. ${c.a.nom} propose de l'aider plutôt que de crier.`, r: 1, ha: -2, hb: -1 },
  chambre: { qui: 'parent', t: (c) => `${c.a.nom} demande à ${c.b.nom} de ranger sa chambre. « Elle est rangée. » Elle n'est pas rangée.`, r: -0.5, ha: -2, suite: ['chambre2', 1, 3] },
  chambre2: { suite: 1, t: (c, n) => n < 0.5 ? `${c.b.nom} a rangé sa chambre. ${c.a.nom} ouvre le placard : tout est dedans.` : `La chambre ${de(c.b.nom)} est vraiment rangée. ${c.a.nom} se demande ce ${qu(c.b)} veut demander.`, r: 1, ha: 3 },
  telephone: { qui: 'parent', si: (c) => c.h > 18.5 && c.h < 21, t: (c) => `${c.a.nom} impose une soirée sans téléphone à table. Au bout de dix minutes, c'est ${c.a.nom} qui regarde le sien.`, r: 0.5, hb: 4 },
  recette: { qui: 'parent', si: (c) => c.h > 11 && c.h < 13.5 || c.h > 18 && c.h < 20.5, t: (c) => `${c.b.nom} aide ${c.a.nom} en cuisine. Le résultat n'a rien à voir avec la photo, mais tout le monde se ressert.`, r: 2, h: 5 },
  jeunesse: { qui: 'parent', si: (c) => c.h > 18, t: (c) => `${c.a.nom} raconte une histoire de ses 18 ans. ${c.b.nom} la connaît déjà, mais la fin a encore changé.`, r: 1.5, h: 4 },
  couchetard: { qui: 'parent', si: (c) => c.B.couchers.at(-1) > 24.2 && !(c.b.age < 12) && c.h < 12, t: (c) => `${c.a.nom} remarque les cernes ${de(c.b.nom)} au petit-déjeuner. « Tu t'es couché${e(c.b)} à quelle heure ? » Long silence.`, r: 0, hb: -2 },
  sport: { qui: 'parent', si: (c) => c.B.sport.length && c.t - c.B.sport.at(-1) < 360, t: (c) => `${c.b.nom} rentre de sa séance et vide la moitié du frigo sous les yeux ${de(c.a.nom)}.`, r: 0.5, h: 2 },
  projetp: { qui: 'parent', si: (c) => c.b.projet?.min && c.h > 17, t: (c) => `${c.b.nom} explique ${c.b.projet.nom} à ${c.a.nom}. ${c.a.nom} pose enfin une vraie question : ${c.b.nom} est aux anges.`, r: 3, hb: 7, ha: 3 },
  conseil: { qui: 'parent', si: (c) => c.B.stress > 45, t: (c) => `${c.a.nom} voit ${que(c.b.nom)} est tendu${e(c.b)} et propose un tour dehors, juste pour parler.`, r: 4, hb: 7 },
  voiture: { qui: 'parent', cov: 1, t: (c) => `Dans la voiture, ${c.a.nom} met sa musique. Réclamation générale au premier feu rouge.`, r: 0.5, ha: 3, hb: 1 },
  // ── Frères et sœurs ──
  cereales: { qui: 'fratrie', si: (c) => c.h < 11, t: (c) => `${c.a.nom} a fini les céréales et remis le paquet vide dans le placard. ${c.b.nom} mène l'enquête.`, r: -1, hb: -3 },
  telecommande: { qui: 'fratrie', si: (c) => c.h > 17, t: (c) => `${c.a.nom} et ${c.b.nom} se disputent la télécommande. Elle tombe derrière le canapé : match nul.`, r: -0.5, h: 1 },
  jeu: { qui: 'fratrie', si: (c) => c.h > 12, t: (c) => `${c.b.nom} bat ${c.a.nom} à la console. ${c.a.nom} accuse la manette.`, r: 1, hb: 5, ha: 1 },
  devoirs: { qui: 'fratrie', si: (c) => c.h > 16 && c.a.etudes && (c.a.age || 15) > (c.b.age || 15), t: (c) => `${c.a.nom} aide ${c.b.nom} pour un exercice et découvre ${qu(c.a)} a tout oublié du programme.`, r: 2, h: 3 },
  vetement: { qui: 'fratrie', si: (c) => c.h < 10 && !(c.a.age < 12 || c.b.age < 12), t: (c) => `${c.a.nom} reconnaît son sweat sur ${c.b.nom}. « Je l'ai trouvé propre, donc il est à tout le monde. »`, r: -0.5, ha: -2, hb: 2 },
  complices: { qui: 'fratrie', t: (c) => `${c.a.nom} et ${c.b.nom} se couvrent mutuellement pour le gâteau disparu. Les parents ne sont pas dupes.`, r: 2, h: 5 },
  salledebain: { qui: 'fratrie', si: (c) => c.h > 6 && c.h < 9, t: (c) => `${c.b.nom} occupe la salle de bain depuis vingt minutes. ${c.a.nom} négocie à travers la porte.`, r: -0.5, ha: -3 },
  blague: { qui: 'fratrie', si: (c) => !(c.b.age < 12), t: (c) => `${c.a.nom} change la sonnerie du téléphone ${de(c.b.nom)}. Elle se déclenche au pire moment.`, r: 0.5, ha: 5, hb: -2, suite: ['blague2', 1, 4] },
  blague2: { suite: 1, t: (c) => `Vengeance ${de(c.b.nom)} : du sel dans le sucrier. ${c.a.nom} reconnaît que c'est mérité.`, r: 1, hb: 5 },
  plan: { qui: 'fratrie', si: (c) => c.h > 17, t: (c) => `${c.a.nom} et ${c.b.nom} montent un plan pour avoir des pizzas ce soir. Argument principal : « ça ferait plaisir à maman ».`, r: 1.5, h: 4 },
  secret: { qui: 'fratrie', si: (c) => c.r.aff > 60 && c.h > 19, t: (c) => `${c.b.nom} raconte un secret à ${c.a.nom} et lui fait jurer de ne rien dire.`, r: 3, hb: 5 },
  disputef: { qui: 'fratrie', si: (c) => c.A.humeur < 64, t: (c) => `${c.a.nom} entre dans la chambre ${de(c.b.nom)} sans frapper. Porte qui claque, silence dans la maison.`, r: -3, h: -4, suite: ['paixf', 1, 2] },
  paixf: { suite: 1, t: (c) => `${c.b.nom} glisse un mot sous la porte ${de(c.a.nom)} : « on joue ? ». La dispute est finie.`, r: 5, h: 6 },
  lego: { qui: 'fratrie', si: (c) => c.b.passions?.includes('lego'), t: (c) => `${c.a.nom} marche pieds nus sur un Lego ${de(c.b.nom)}. Toute la maison l'entend.`, r: -0.3, ha: -4, hb: 2 },
  lego2: { qui: 'fratrie', si: (c) => c.b.passions?.includes('lego') && c.h > 9 && c.h < 20, t: (c) => `${c.a.nom} voulait juste aider ${c.b.nom} cinq minutes avec ses Lego. Une heure plus tard, ils construisent une tour.`, r: 3, h: 7 },
  playmo: { qui: 'fratrie', si: (c) => c.b.passions?.includes('lego') && c.h > 9 && c.h < 20, t: (c) => `Grande bataille de Playmobil dans la chambre ${de(c.b.nom)}. ${c.a.nom} joue les méchants et perd, évidemment.`, r: 2.5, h: 6 },
  histoire: { qui: 'fratrie', si: (c) => c.b.age < 10 && c.h > 19, t: (c) => `${c.a.nom} lit une histoire à ${c.b.nom} avant de dormir et saute deux pages. ${c.b.nom} s'en rend compte.`, r: 3, h: 5 },
  peche: { qui: 'fratrie', si: (c) => c.a.passions?.includes('peche'), t: (c) => `${c.a.nom} raconte sa dernière pêche à ${c.b.nom}. Le poisson a pris dix centimètres depuis la dernière version.`, r: 1, ha: 4, hb: 2 },
  poisson: { qui: 'fratrie', si: (c) => c.a.passions?.includes('poissons'), t: (c) => `${c.a.nom} présente chaque poisson de son aquarium à ${c.b.nom}, avec son nom, son espèce et son caractère.`, r: 2, ha: 5, hb: 2 },
  // ── Enfants et parents, selon leurs passions ──
  constr: { qui: 'parent', si: (c) => c.b.passions?.includes('lego') && c.h > 9 && c.h < 20.5, t: (c) => `${c.b.nom} interdit à ${c.a.nom} de passer l'aspirateur : « il y a toute une ville, là ».`, r: 1, h: 4 },
  piece: { qui: 'parent', si: (c) => c.b.passions?.includes('lego'), t: (c) => `Il manque une pièce au vaisseau ${de(c.b.nom)}. ${c.a.nom} finit à quatre pattes sous le canapé et la retrouve.`, r: 3, ha: 2, hb: 8 },
  dent: { qui: 'parent', si: (c) => c.b.age < 10 && c.h > 19, t: (c) => `${c.b.nom} pose vingt questions d'affilée à ${c.a.nom} juste au moment d'éteindre la lumière.`, r: 1, ha: 1, hb: 3 },
  riviere: { qui: 'parent', si: (c) => c.b.passions?.includes('peche') && c.h > 12, t: (c) => `${c.b.nom} montre une vidéo de pêche de quarante minutes à ${c.a.nom}. ${c.a.nom} tient jusqu'au bout.`, r: 2, hb: 5 },
  nouveaupoisson: { qui: 'parent', si: (c) => c.b.passions?.includes('poissons'), t: (c) => `${c.b.nom} négocie un nouveau poisson avec ${c.a.nom}, arguments et tableau à l'appui.`, r: 1, h: 3, suite: ['nouveaupoisson2', 2, 5] },
  nouveaupoisson2: { suite: 1, t: (c, n) => n < 0.65 ? `Le nouveau poisson ${de(c.b.nom)} est arrivé. Toute la famille vote pour son nom.` : `${c.a.nom} a dit non pour le nouveau poisson. ${c.b.nom} demande si « peut-être à Noël » compte comme un oui.`, r: 2, hb: 5, ha: 2 },
  // ── Seul ──
  relit: { qui: 'solo', cat: 'amour', si: (c) => c.a.coeur?.avant && c.chezSoi && c.h > 20, t: (c) => `${c.a.nom} retombe sur une vieille conversation avec ${c.a.coeur.avant}. ${Il(c.a)} sourit, puis range son téléphone.`, ha: -1 },
  reponse: { qui: 'solo', cat: 'amour', si: (c) => c.a.coeur?.message && c.chezSoi && c.h > 16, t: (c) => `${c.a.nom} repense au message d'excuses ${de(c.a.coeur.message)} et réécrit sa réponse quatre fois pour qu'elle ait l'air naturelle.`, ha: 1, suite: ['reponse2', 1, 2] },
  reponse2: { suite: 1, cat: 'amour', t: (c) => `${c.a.nom} a enfin répondu à ${c.a.coeur?.message || 'ce message'}, simplement, sans rancune. Ça lui enlève un poids.`, ha: 6 },
  croise: { qui: 'solo', cat: 'amour', trajet: 't2c', si: (c) => c.a.coeur, t: (c) => `Échange de sourires dans le tram. ${c.a.nom} cherche quoi dire jusqu'à son arrêt, et descend.`, ha: 3 },
  legoseul: { qui: 'solo', cat: 'famille', si: (c) => c.a.passions?.includes('lego') && c.chezSoi && c.h > 8, t: (c) => `${c.a.nom} a construit un bateau pirate avec un garage. « C'est pour garer la voiture du capitaine. »`, ha: 6 },
  legoseul2: { qui: 'solo', cat: 'famille', si: (c) => c.a.passions?.includes('lego') && c.chezSoi && c.h > 8, t: (c) => `${c.a.nom} installe ses Playmobil dans l'escalier. Interdiction de monter sans mot de passe.`, ha: 5 },
  bulle: { qui: 'solo', cat: 'famille', si: (c) => c.a.passions?.includes('poissons') && c.chezSoi, t: (c) => `${c.a.nom} passe vingt minutes à regarder ses poissons. D'après ${lui(c.a)}, le plus gros l'a reconnu.`, ha: 5 },
  hamecon: { qui: 'solo', cat: 'famille', si: (c) => c.a.passions?.includes('peche') && c.chezSoi, t: (c) => `${c.a.nom} range sa boîte de pêche par taille, puis par couleur, puis change d'avis.`, ha: 3 },
  cles: { qui: 'solo', si: (c) => c.chezSoi && c.h > 6 && !(c.a.age < 12), t: (c) => `${c.a.nom} cherche ses clés partout pendant dix minutes. Elles étaient dans sa poche.`, ha: -1 },
  alarme: { qui: 'solo', si: (c) => c.h > 6 && c.h < 9 && c.A.sommeil < 70 && !(c.a.age < 12), t: (c) => `${c.a.nom} a repoussé son réveil trois fois et part avec deux chaussettes différentes.`, ha: -1 },
  playlist: { qui: 'solo', si: (c) => c.chezSoi && c.h > 16 && !(c.a.age < 13), t: (c) => `${c.a.nom} se refait une playlist « motivation ». ${Il(c.a)} y passe plus de temps qu'à travailler.`, ha: 3 },
  compliment: { qui: 'solo', si: (c) => !c.chezSoi, t: (c) => `Un inconnu fait un compliment à ${c.a.nom} sur sa veste. Ça suffit à faire sa journée.`, ha: 6 },
  oubli: { qui: 'solo', cat: 'lycee', si: (c) => c.genre === 'ecole' && c.a.etudes, t: (c) => `${c.a.nom} s'aperçoit en plein cours ${qu(c.a)} a pris le cahier de la mauvaise matière.`, ha: -2 },
  prof: { qui: 'solo', cat: 'lycee', si: (c) => c.A.act.id === 'cours' && c.a.etudes && !(c.a.age < 12) && !/eps|préciser/i.test(c.A.act.titre || ''), t: (c) => `Interrogé${e(c.a)} par surprise en ${matiere(c.A.act.titre)}, ${c.a.nom} improvise avec aplomb. Le prof n'est pas dupe, mais sourit.`, ha: 3 },
  eps: { qui: 'solo', cat: 'lycee', si: (c) => c.A.act.id === 'cours' && /eps/i.test(c.A.act.titre || ''), t: (c) => `En EPS, ${c.a.nom} marque le point de la victoire et s'en souviendra toute la semaine.`, ha: 6 },
  bus: { qui: 'solo', trajet: 't2c', t: (c) => `${c.a.nom} tombe sur une vieille connaissance dans les transports. Impossible de retrouver son prénom.`, ha: 1 },
  bus2: { qui: 'solo', trajet: 't2c', t: (c) => `${c.a.nom} laisse sa place à une dame âgée, qui lui raconte toute sa vie en six arrêts.`, ha: 4 }
};
const matiere = (t) => (t || 'cours').replace(/^(LV\d)$/, 'langue').replace(/^([A-ZÉ])(?=[a-zéè])/, (x) => x.toLowerCase());
const LISTE = Object.entries(T).filter(([, d]) => d.suite !== 1).map(([id, d]) => ({ id, ...d }));
const PAR = (q) => LISTE.filter((d) => d.qui === q);
const JEUX = { amitie: PAR('amitie'), amour: PAR('amour'), epoux: PAR('epoux'), flirt: PAR('flirt'), parent: PAR('parent'), fratrie: PAR('fratrie'), solo: PAR('solo') };
const DOMICILE = new Set(['parent', 'fratrie', 'epoux']); // ces histoires se passent à la maison
const CAT = { amitie: 'amitie', amour: 'amour', epoux: 'famille', parent: 'famille', fratrie: 'famille', solo: 'solo' };

export const PAS_ANECDOTE = 30;
const MAX_JOUR = 7;

export function raconter(sim) {
  if (sim.s.anec === null) return; // futurs explorés par le pilote : on n'invente rien
  const s = sim.s, t = s.t, A0 = (s.anec ||= { j: -1, n: 0, p: {}, u: {}, su: [] }), jour = sim.jour, h = (t % 1440) / 60; if (h < 6.5) return;
  if (A0.j !== jour) { A0.j = jour; A0.n = 0; for (const k in A0.u) if (A0.u[k] < jour - (T[k].suite ? 45 : 15)) delete A0.u[k]; }
  const js = jourSemaine(sim.debut, jour), m = s.meteo, pluie = m?.pluie && h >= m.pluie[0] && h < m.pluie[1];
  const flirt = (id) => { const x = sim.u.relations.find((y) => y.type === 'flirt' && (y.a === id || y.b === id)); return x ? sim.nom(x.a === id ? x.b : x.a) : null; };
  const contexte = (A, B, r) => {
    const a = sim.pers.get(A.id), b = B && sim.pers.get(B.id), l = sim.lieux.get(A.lieu), n = B?.jour.notes?.at(-1) ?? null, sej = (X) => X && X.act.id !== 'absent' ? X.extras.filter((x) => x.ob.action === 'absent' && x.ob.f < t && t - x.ob.f < 2.5 * 1440).at(-1) : null, sa = sej(A), sb = sej(B), va = sim.ville(A.lieu), vb = B && sim.ville(B.lieu);
    return { a, b, A, B, r, t, h, js, jour, pluie, genre: l?.genre, chezSoi: A.lieu === A.base, dehors: !!l && !['maison', 'logement', 'ecole', 'bureau'].includes(l.genre), note: n, noteT: n === null ? '' : virgule(n, n % 1 ? 1 : 0), sejour: (sa || sb)?.ob.titre, sejourDe: sa ? a : b, sejourA: sa ? b : a, flirt: flirt(a.id), villes: !!B && va !== vb, lyon: va === 'lyon' ? a : b, clermont: va === 'lyon' ? b : a };
  };
  const dire = (id, d, c, n, theme) => {
    const { A, B, r } = c, t = s.t; if (r) r.aff = borne(r.aff + (d.r || 0)); const ha = d.ha ?? d.h ?? 0, hb = d.hb ?? d.h ?? 0; A.humeur = borne(A.humeur + ha); A.bonus += ha * 0.15; if (B) { B.humeur = borne(B.humeur + hb); B.bonus += hb * 0.15; }
    A0.n++; A0.u[id] = jour; A0.p[B ? A.id + '|' + B.id : A.id] = t; if (B) A0.p[B.id + '|' + A.id] = t;
    if (!sim.muet) sim.journal.push({ i: s.num++, t, type: 'anecdote', theme, qui: A.id, avec: B ? [B.id] : [], txt: d.t(c, n), lieu: A.lieu, imp: A.id === sim.principal || B?.id === sim.principal ? 2 : 1 });
    if (d.suite && d.suite !== 1) { const z = new Hasard(hacher(s.graine, 'suite', id, t)); A0.su.push({ j: jour + z.entier(d.suite[1], d.suite[2]), id: d.suite[0], a: A.id, b: B?.id, x: c.x, th: theme }); }
  };
  const veille = (A) => A && A.act.id !== 'dormir' && A.act.id !== 'absent' && A.act.id !== 'sieste', ensemble = (A, B) => A.lieu === B.lieu && !A.traj && !B.traj && (A.act.avec?.includes(B.id) || A.lieu === A.base && B.lieu === B.base);
  // 1. les suites en attente
  for (const x of A0.su) {
    if (x.ok || jour < x.j) continue; const A = s.ag[x.a], B = x.b && s.ag[x.b]; if (!A || x.b && !B) { x.ok = 1; continue; } if (!veille(A) || B && !veille(B) || A.act.id === 'cours') continue;
    if (B && !ensemble(A, B) && !(h >= 19 && jour > x.j)) continue; const n = new Hasard(hacher(s.graine, 'fin', x.id, x.j)).suivant(), c = { ...contexte(A, B, B && sim.rel(x.a, x.b)), x: x.x }; x.ok = 1; dire(x.id, T[x.id], c, n, x.th); break;
  }
  if (A0.su.some((x) => x.ok)) A0.su = A0.su.filter((x) => !x.ok);
  if (A0.n >= MAX_JOUR) return;
  const tirer = (jeu, c, z, tel, trajet) => {
    const l = JEUX[jeu].filter((d) => (d.ou === 'tel') === !!tel && !!d.trajet === !!trajet && (A0.u[d.id] === undefined) && (d.cov ? c.A.traj?.cov : !DOMICILE.has(jeu) || c.chezSoi) && (!d.si || d.si(c))); if (!l.length) return false;
    const p = l.map((d) => d.si ? 2.2 : 1), tot = p.reduce((a, b) => a + b, 0); let k = z.suivant() * tot, i = 0; while ((k -= p[i]) > 0 && i < l.length - 1) i++;
    const d = l[i]; if (d.x) c.x = d.x[Math.floor(z.suivant() * d.x.length)]; dire(d.id, d, c, z.suivant(), d.cat || CAT[jeu]); return true;
  };
  // 2. ceux qui se voient, ou qui s'écrivent
  for (const { A, B, r } of sim._rels) {
    if (A0.n >= MAX_JOUR) return; if (!veille(A) || !veille(B)) continue; const k = A.id + '|' + B.id, vu = A0.p[k]; if (vu !== undefined && t - vu < 20 * 60) continue;
    const cov = A.traj?.cov && A.traj.cov === B.traj?.cov, la = cov || ensemble(A, B), tel = !la && !A.traj && !B.traj && h >= 17.5 && h < 23 && A.lieu === A.base && B.lieu === B.base && A.lieu !== B.lieu; if (!la && !tel) continue; if (A.act.id === 'cours' && !A.act.spe) continue;
    const ty = sim.typeRel(A.id, B.id)?.type, pa = sim.pers.get(A.id), pb = sim.pers.get(B.id), jeu = ty === 'famille' ? (pa.adulte !== pb.adulte ? 'parent' : 'fratrie') : ty === 'amour' ? (pa.adulte ? 'epoux' : 'amour') : ty === 'flirt' ? 'flirt' : 'amitie'; if (tel && !['amitie', 'amour', 'flirt'].includes(jeu)) continue;
    const z = new Hasard(hacher(s.graine, 'anecdote', t, k)), P = (tel ? 0.012 : jeu === 'fratrie' || jeu === 'parent' ? 0.035 : 0.09) * (jeu === 'amour' || jeu === 'flirt' ? 2 : 1) * (A.id === sim.principal || B.id === sim.principal ? 1.5 : 1) * (0.5 + r.aff / 160); if (!z.chance(P)) continue;
    const inverse = jeu === 'parent' ? !pa.adulte : z.chance(0.5), X = inverse ? B : A, Y = inverse ? A : B; if (cov && jeu !== 'parent') continue; tirer(jeu, contexte(X, Y, r), z, tel);
  }
  // 3. chacun de son côté
  for (const id of sim.ids) {
    if (A0.n >= MAX_JOUR) return; const A = s.ag[id]; if (!veille(A)) continue; const vu = A0.p[id]; if (vu !== undefined && t - vu < 3 * 1440) continue; const z = new Hasard(hacher(s.graine, 'seul', t, id)); if (!z.chance(id === sim.principal ? 0.025 : sim.pers.get(id).passions ? 0.012 : 0.005)) continue;
    const tr = A.traj && !A.traj.cov && ['t2c', 'bus'].includes(A.traj.mode); if (A.traj && !tr) continue; tirer('solo', contexte(A, null, null), z, false, tr);
  }
}
