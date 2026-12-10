// Outils communs : hasard reproductible, temps, texte.

export class Hasard {
  constructor(graine = 1) { this.s = (graine >>> 0) || 1; }
  suivant() {
    let t = (this.s = (this.s + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  entre(a, b) { return a + (b - a) * this.suivant(); }
  entier(a, b) { return Math.floor(this.entre(a, b + 1)); }
  chance(p) { return this.suivant() < p; }
  choix(liste) { return liste[Math.floor(this.suivant() * liste.length)]; }
  normal() {
    const u = Math.max(1e-9, this.suivant()), v = this.suivant();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
}

export function hacher(...parts) {
  let h = 2166136261;
  for (const c of parts.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export const borne = (v, a = 0, b = 100) => v < a ? a : v > b ? b : v;
export const mix = (a, b, k) => a + (b - a) * k;
export const moyenne = (l) => l.length ? l.reduce((s, v) => s + v, 0) / l.length : 0;
export const ecartType = (l) => {
  if (l.length < 2) return 0;
  const m = moyenne(l);
  return Math.sqrt(l.reduce((s, v) => s + (v - m) ** 2, 0) / l.length);
};

export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export const JOURS3 = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

export const hm = (txt) => { const [h, m] = String(txt || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
export const versHM = (min) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
export const heureTxt = (min) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0');
};
export const dureeTxt = (min) => {
  const m = Math.round(min), h = Math.floor(m / 60), r = m % 60;
  if (!h) return r + ' min';
  return r ? `${h} h ${String(r).padStart(2, '0')}` : `${h} h`;
};

// Dates : tout est compté en jours depuis la date de départ, sans fuseau horaire.
export function dateDuJour(debut, jour) {
  const [a, m, j] = debut.split('-').map(Number);
  return new Date(a, m - 1, j + jour, 12);
}
// Semaines A et B : elles alternent à partir du lundi `semaineA` des réglages
export const semaineAB = (r, iso) => { if (!r.semaineA) return 'A'; const n = Math.floor(Math.round((dateDuJour(iso, 0) - dateDuJour(r.semaineA, 0)) / 864e5) / 7); return ((n % 2) + 2) % 2 ? 'B' : 'A'; };
// Ce que l'emploi du temps de quelqu'un prévoit à une date (vacances et semaines A/B comprises)
export const agendaDu = (u, p, iso) => {
  const j = (dateDuJour(iso, 0).getDay() + 6) % 7, r = u.reglages, vac = r.vacances.some((v) => iso >= v.debut && iso <= v.fin);
  return p.agenda.filter((c) => c.j === j && !(vac && c.type === 'cours') && (!c.sem || c.sem === semaineAB(r, iso)));
};
export const isoDate = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const jourSemaine = (debut, jour) => (dateDuJour(debut, jour).getDay() + 6) % 7; // 0 = lundi
export const dateTxt = (debut, jour, court = false) => {
  const d = dateDuJour(debut, jour), js = (d.getDay() + 6) % 7;
  const n = d.getDate() === 1 ? '1er' : d.getDate();
  return court ? `${JOURS3[js]} ${n}` : `${JOURS[js]} ${n} ${MOIS[d.getMonth()]}`;
};

const VOYELLE = /^[aeiouyhâàéèêëîïôöûüAEIOUYHÂÀÉÈÊËÎÏÔÖÛÜ]/;
export const de = (nom) => VOYELLE.test(nom) ? `d'${nom}` : `de ${nom}`;
export const que = (nom) => VOYELLE.test(nom) ? `qu'${nom}` : `que ${nom}`;
export const liste = (noms) => noms.length <= 1 ? (noms[0] || '') : noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1];
export const maj = (t) => t ? t[0].toUpperCase() + t.slice(1) : t;
export const echapper = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const copie = (o) => JSON.parse(JSON.stringify(o));
export const virgule = (n, d = 1) => Number(n).toFixed(d).replace('.', ',');
export const idLibre = (base, pris) => {
  const b = (base || 'element').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'element';
  let id = b, n = 2;
  while (pris.has(id)) id = b + '-' + n++;
  return id;
};
