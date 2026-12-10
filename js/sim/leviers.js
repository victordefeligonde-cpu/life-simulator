// Les réglages que le pilote automatique a le droit d'essayer.
import { versHM, dureeTxt } from '../util.js';
import { CRENEAUX } from './actions.js';

export const LEVIERS = {
  coucher: { nom: 'Heure de coucher', icone: 'moon', ordonne: true, effort: 'haut', valeurs: [21.5, 22, 22.5, 23, 23.5, 24, 24.5], dire: (v) => versHM(v * 60), court: (v) => versHM(v * 60) },
  revision: { nom: 'Travail personnel', icone: 'pencil', ordonne: true, effort: 'bas', valeurs: [0, 20, 40, 60, 80, 100, 130], dire: (v) => v ? dureeTxt(v) + ' par jour' : 'aucune révision imposée', court: (v) => v ? dureeTxt(v) : '0' },
  sport: { nom: 'Séances de salle', icone: 'dumbbell', ordonne: true, effort: 'bas', valeurs: [0, 1, 2, 3, 4, 5, 6], dire: (v) => v + (v > 1 ? ' séances' : ' séance') + ' par semaine', court: (v) => String(v) },
  repos: { nom: 'Récupération entre deux séances', icone: 'battery-charging', ordonne: true, effort: 'haut', valeurs: [1, 2, 3], dire: (v) => v * 24 + ' h', court: (v) => v * 24 + ' h' },
  creneau: { nom: 'Moment de la séance', icone: 'clock', ordonne: false, valeurs: ['midi', 'apres-cours', 'soir'], dire: (v) => '« ' + CRENEAUX[v].toLowerCase() + ' »', court: (v) => CRENEAUX[v] },
  sorties: { nom: 'Sorties', icone: 'glass-water', ordonne: true, valeurs: [0, 1, 2, 3, 4, 5], dire: (v) => v + (v > 1 ? ' sorties' : ' sortie') + ' par semaine', court: (v) => String(v) }
};
export const ORDRE = ['coucher', 'revision', 'sport', 'repos', 'sorties', 'creneau'];
// Point de départ : à peu près ce que ferait Victor sans réfléchir
export const DEPART = { coucher: 24, sport: 2, repos: 1, creneau: 'soir', revision: 20, sorties: 4, sortiesSemaine: true };
