// Écran « Sa semaine » : on saisit ce qu'il y a à faire, la meilleure semaine se calcule toute seule.
import { ico } from './icones.js';
import { ACTIONS } from '../sim/actions.js';
import { lundiDe, empreinte, estEvenement, ouTxt, AILLEURS } from '../sim/semaine.js';
import { echapper as h, dateDuJour, isoDate, versHM, hm, dureeTxt, JOURS, JOURS3, idLibre, liste, agendaDu } from '../util.js';

const $ = (s) => document.querySelector(s), HH = 44, H0 = 6, H1 = 24;
const TYPES = { devoir: ['Devoir', 'pencil'], controle: ['Contrôle', 'graduation-cap'], evenement: ['Événement', 'calendar-days'] };
// Raccourcis : titre, début, fin, où, jours de plus, jour de départ, destination
const MODELES = [['Soirée', '20:00', '01:00', 'ami'], ['Anniversaire', '19:00', '23:30', 'ami'], ['Ciné', '20:00', '22:30', 'cinema'], ['Verre', '18:00', '20:00', 'terrasse'], ['Repas de famille', '12:00', '15:00', 'maison'], ['Concert', '20:00', '23:30', 'centre'], ['Rendez-vous', '15:00', '16:00', 'centre'], ['Ski', '08:00', '18:30', AILLEURS, 0, 5, 'Super-Besse'], ['Tennis', '15:00', '16:30', 'stade'], ['Scouts', '09:00', '17:00', AILLEURS, 1, 5], ['Week-end', '18:00', '18:00', AILLEURS, 2, 4], ['Voyage', '08:00', '19:00', AILLEURS, 4, 0]];
const COUL = { sommeil: 'var(--s7)', cours: 'var(--gris)', etude: 'var(--s4)', travail: 'var(--s4)', sport: 'var(--s2)', amis: 'var(--s1)', famille: 'var(--s5)', loisir: 'var(--s3)', repas: 'var(--s5)', quotidien: 'var(--gris)', trajet: 'var(--gris)' };
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const auj = () => isoDate(new Date()), plus = (iso, n) => isoDate(dateDuJour(iso, n)), jourCourt = (iso) => { const d = dateDuJour(iso, 0); return `${JOURS3[(d.getDay() + 6) % 7].toLowerCase()} ${d.getDate()} ${MOIS[d.getMonth()]}`; };
const champ = (t, m, v, type = 'text', x = '') => `<label class="ch">${t}<input type="${type}" data-o="item" ${m} value="${h(v ?? '')}" ${x}></label>`;
const choix = (t, m, o, v) => `<label class="ch">${t}<select data-o="item" ${m}>${o.map(([k, l]) => `<option value="${h(k)}" ${String(k) === String(v ?? '') ? 'selected' : ''}>${h(l)}</option>`).join('')}</select></label>`;

export const lundiParDefaut = () => { const l = lundiDe(auj()), j = (new Date().getDay() + 6) % 7; return j >= 3 ? plus(l, 7) : l; }; // dès le jeudi, on prépare la semaine suivante
const principal = (u) => u.personnages.find((p) => p.principal) || u.personnages[0];
const matieres = (u) => [...new Set(principal(u).agenda.filter((c) => c.type === 'cours').map((c) => c.titre))].sort((a, b) => a.localeCompare(b, 'fr'));
const lieuxVille = (u) => u.lieux.filter((l) => !l.ville && l.genre !== 'gare' && l.genre !== 'ailleurs').map((l) => [l.id, l.nom]);
const nomItem = (x) => x.titre || (x.matiere && (x.type === 'devoir' || x.type === 'controle') ? `${x.type === 'controle' ? 'Contrôle' : 'Devoir'} : ${x.matiere}` : TYPES[x.type][0]);
const quandEv = (x) => { const fin = x.date2 && x.date2 > x.date; return `${jourCourt(x.date)}, ${x.h1} ${fin ? `au ${jourCourt(x.date2)}, ${x.h2}` : `à ${x.h2}`}${x.lieu === AILLEURS ? `, ${ouTxt(x.ou)}` : ''}`; };

// « Noé a cours jusqu'à 18:05 : il arrive vers 18:20 »
const retardTxt = (u, y) => { const p = u.personnages.find((q) => q.id === y.qui), il = p?.genre === 'f' ? 'elle' : 'il'; if (!p) return ''; return y.loin ? `${p.nom} rate ${y.type === 'cours' ? `${y.n} cours` : 'le travail'}` : `${p.nom} ${y.type === 'cours' ? 'a cours' : 'travaille'} jusqu'à ${versHM(y.f)} : ${il} ${y.vient ? `arrive vers ${versHM(y.la)}` : 'ne peut pas venir'}`; };
const nomsDe = (u, ids) => liste(ids.map((q) => u.personnages.find((p) => p.id === q)?.nom).filter(Boolean));

// Blocs affichés : trajets à part, petits loisirs regroupés
function blocs(res, agenda) {
  const r = []; for (const y of res.fil) {
    // un cours s'affiche à son heure officielle, même si on arrive en avance
    const x = { ...y }, k = x.a === 'cours' && agenda.find((q) => q.titre === x.ti && q.j === Math.floor(x.d / 1440) && Math.abs(hm(q.h1) - x.d % 1440) <= 15); if (k) { x.d += hm(k.h1) - x.d % 1440; x.f = x.d + hm(k.h2) - hm(k.h1); }
    const c = ACTIONS[x.a]?.cat, g = x.a === 'trajet' ? 'trajet' : x.a === 'dormir' ? 'nuit' : x.a === 'cours' ? 'cours' : x.pr ? 'prevu' : x.a === 'diner' || x.a === 'dejeuner' || x.a === 'cantine' || x.a === 'dejdehors' || x.a === 'petitdej' || x.a === 'manger' ? 'repas' : x.a === 'preparer' ? 'pret' : 'libre', d = r.at(-1);
    if (d && g === 'libre' && d.g === 'libre' && x.d - d.f <= 5) { d.f = x.f; continue; } r.push({ ...x, g, cat: c });
  } return r;
}
const titreBloc = (x) => ({ trajet: x.m === 'cov' ? 'Voiture' : x.m === 'bus' ? 'Bus' : 'Trajet', nuit: 'Nuit', libre: 'Temps libre', pret: 'Se préparer' }[x.g] || x.ti || ACTIONS[x.a].titre);

export const maSemaine = {
  // Lance le calcul si quelque chose a changé ; un seul à la fois, le dernier gagne
  suivre() {
    const P = this.p, u = P.u, l = this.etat.lundiP ||= lundiParDefaut(), sig = empreinte(u, l), g = (u.semaines ||= {})[l]; if (g?.sig === sig || this._semE === sig) return; clearTimeout(this._semT); this._semK = this._semK || 0.01;
    this._semT = setTimeout(async () => {
      if (this._semCours) { this._semRe = true; return; } this._semCours = true; const s2 = empreinte(P.u, l), a = auj(), d = l <= a && a <= plus(l, 6) ? (new Date().getDay() + 6) % 7 * 1440 + new Date().getHours() * 60 + new Date().getMinutes() : 0;
      try { const res = await P.planifier(l, d, (p) => { this._semK = p.k; const b = $('#semAv i'), t = $('#semN'); if (b) b.style.width = Math.round(p.k * 100) + '%'; if (t) t.textContent = `${p.n} semaines testées`; }); u.semaines[l] = { sig: s2, res }; const k = Object.keys(u.semaines).sort(); while (k.length > 8) delete u.semaines[k.shift()]; P.sale = true; }
      catch (e) { console.error(e); this._semE = s2; this.toast('Le calcul de la semaine a échoué. Change un élément pour relancer.', 'triangle-alert'); }
      this._semCours = false; this._semK = 0; if (this._semRe) { this._semRe = false; } if (this.page === 'planning' && (this.etat.vuePl || 'optimale') === 'optimale') { const f = document.activeElement; if (f?.matches?.('#contenu input,#contenu select')) { maSemaine.resultat.call(this); maSemaine.suivre.call(this); } else this.rendre(); }
    }, 700);
  },
  html() {
    const l = this.etat.lundiP ||= lundiParDefaut(); for (const x of this.u.aFaire || []) if (x.type !== 'evenement' && estEvenement(x)) x.type = 'evenement'; maSemaine.suivre.call(this); return `<div class="semP"><div class="pile">${maSemaine.saisie.call(this, l)}</div><div id="semRes" class="pile">${maSemaine.contenu.call(this, l)}</div></div>`;
  },
  resultat() { const c = $('#semRes'); if (c) c.innerHTML = maSemaine.contenu.call(this, this.etat.lundiP); const i = $('#semListe'); if (i && !this.etat.item) i.innerHTML = maSemaine.liste.call(this, this.etat.lundiP); },
  saisie(l) {
    const dim = plus(l, 6), a = dateDuJour(l, 0), b = dateDuJour(l, 6), nom = principal(this.u).nom;
    return `<div class="rang entre" style="flex-wrap:nowrap"><button class="rond" data-a="semaineP" data-d="-7" aria-label="Semaine précédente">${ico('chevron-left')}</button><b class="num" style="text-align:center">${a.getDate() === 1 ? '1er' : a.getDate()}${a.getMonth() === b.getMonth() ? '' : ' ' + MOIS[a.getMonth()]} au ${b.getDate()} ${MOIS[b.getMonth()]}</b><button class="rond" data-a="semaineP" data-d="7" aria-label="Semaine suivante">${ico('chevron-right')}</button></div>
    <div class="bloc"><h3>Ce que ${h(nom)} a à faire</h3><div class="ajouts">${Object.entries(TYPES).map(([k, [t, i]]) => `<button class="btn" data-a="ajouterItem" data-k="${k}">${ico(i, 18)}${t}</button>`).join('')}</div><div id="semListe">${maSemaine.liste.call(this, l)}</div></div>${maSemaine.projet.call(this, l)}`;
  },
  // Son projet perso : on choisit combien d'heures, les séances se placent toutes seules
  projet(l) {
    const p = principal(this.u).projet, S = this.u.semaines?.[l]?.res?.projet || []; if (!p) return '';
    return `<div class="bloc"><div class="rang entre" style="flex-wrap:nowrap"><h3 style="margin:0">${h(p.nom)}</h3><select data-c="projet" aria-label="Temps par semaine" style="width:auto;min-height:40px">${[0, 60, 120, 180, 240, 300, 420, 600].map((m) => `<option value="${m}" ${m === p.min ? 'selected' : ''}>${m ? `${m / 60} h par semaine` : 'Pas de temps prévu'}</option>`).join('')}</select></div><div id="semProjet" class="items">${p.min && S.length ? `<span class="quand">${S.map((s) => `${JOURS3[s.j]} ${versHM(s.d)}`).join(', ')}</span>` : ''}</div></div>`;
  },
  liste(l) {
    const dim = plus(l, 6), u = this.u, L = (u.aFaire || []).filter((x) => estEvenement(x) ? (x.date2 > x.date ? x.date2 : x.date) >= l && x.date <= dim : x.date >= l && x.date <= plus(l, 16)).sort((a, b) => a.date.localeCompare(b.date) || (a.h1 || '').localeCompare(b.h1 || '')), res = u.semaines?.[l]?.res;
    if (!L.length) return `<p class="sous" style="margin-top:12px">Ajoute ses devoirs, ses contrôles et tout ce qui est prévu : soirée, anniv, rendez-vous, week-end. Les cours sont déjà comptés.</p>`;
    return `<div class="items">${L.map((x) => {
      if (this.etat.item === x.id) return maSemaine.formulaire.call(this, x); const t = res?.taches.find((y) => y.id === x.id), rate = res?.conflits?.filter((y) => y.id === x.id) || [], dbl = res?.doublons?.filter((y) => y.id === x.id) || [], ret = res?.retards?.filter((y) => y.id === x.id) || [], det = x.type === 'devoir' || x.type === 'controle' ? `${x.type === 'controle' ? 'le' : 'pour le'} ${jourCourt(x.date)}, ${dureeTxt(+x.min || 0)}` : quandEv(x);
      return `<button data-a="ouvrirItem" data-id="${x.id}">${ico(TYPES[x.type][1], 20)}<span class="gr1"><b>${h(nomItem(x))}</b><span class="sous">${det}</span>${t?.seances.length ? `<span class="quand">${t.seances.map((s) => `${JOURS3[s.j]} ${versHM(s.d)}`).join(', ')}</span>` : ''}${t?.manque >= 10 ? `<span class="manque">${t.seances.length ? `Il manque ${dureeTxt(t.manque)} avant l'échéance` : `${dureeTxt(t.manque)} à faire avant cette semaine`}</span>` : ''}${dbl.length ? `<span class="manque">En même temps que : ${h(liste(dbl.map((y) => y.titre)))}</span>` : ''}${ret.length ? `<span class="manque">${ret.map((y) => h(retardTxt(u, y))).join('<br>')}</span>` : ''}${rate.length ? `<span class="manque">Il rate ${rate.length > 3 ? `${rate.length} cours` : liste(rate.map((y) => y.titre.toLowerCase()))}</span>` : ''}</span>${ico('chevron-right', 17)}</button>`;
    }).join('')}</div>`;
  },
  formulaire(x) {
    const u = this.u, M = matieres(u).map((m) => [m, m]), amis = u.personnages.filter((p) => !p.principal); let f;
    if (x.type === 'devoir') f = champ('Devoir', 'data-m="titre"', x.titre, 'text', 'placeholder="DM, exposé, fiche de lecture"') + choix('Matière', 'data-m="matiere"', [['', 'Aucune'], ...M], x.matiere) + champ('Pour le', 'data-m="date"', x.date, 'date') + champ('Temps estimé (min)', 'data-m="min" data-n="1"', x.min, 'number', 'min="10" max="600" step="5"');
    else if (x.type === 'controle') f = choix('Matière', 'data-m="matiere"', M, x.matiere) + champ('Le', 'data-m="date"', x.date, 'date') + champ('Révisions à prévoir (min)', 'data-m="min" data-n="1"', x.min, 'number', 'min="10" max="600" step="5"');
    else {
      const loin = x.lieu === AILLEURS, long = x.date2 && x.date2 > x.date;
      f = champ('Quoi', 'data-m="titre"', x.titre, 'text', 'placeholder="Soirée chez Léo, match, dentiste"') + choix('Où', 'data-m="lieu" data-re="1"', [[AILLEURS, 'Hors de Clermont'], ...lieuxVille(u)], x.lieu) + (loin ? champ('Où exactement', 'data-m="ou"', x.ou, 'text', 'placeholder="Paris, chez ses cousins"') : '')
        + champ(loin ? 'Part le' : 'Le', 'data-m="date" data-re="1"', x.date, 'date') + champ('À', 'data-m="h1" data-re="1"', x.h1, 'time') + (loin || long ? champ(loin ? 'Rentre le' : 'Jusqu\'au', 'data-m="date2" data-re="1"', x.date2 || x.date, 'date') : '') + champ(loin || long ? 'À' : `Jusqu'à${hm(x.h2) <= hm(x.h1) ? ' (le lendemain)' : ''}`, 'data-m="h2" data-re="1"', x.h2, 'time');
    }
    return `<div class="item">${x.type === 'evenement' && !x.titre ? `<div class="puces">${MODELES.map(([t], i) => `<button data-a="modeleItem" data-i="${i}">${t}</button>`).join('')}</div>` : ''}<div class="form">${f}</div>${x.type === 'evenement' ? `<div class="ch">Avec</div><div class="puces" style="margin-top:-6px">${amis.map((p) => `<button data-a="avecItem" data-id="${p.id}" aria-pressed="${(x.avec || []).includes(p.id)}">${this.av(p.id)}${h(p.nom)}</button>`).join('')}</div>` : ''}<div class="rang entre"><button class="btn danger petit" data-a="retirerItem">${ico('trash-2', 17)}Retirer</button><button class="btn plein petit" data-a="fermerItem">Terminé</button></div></div>`;
  },
  contenu(l) {
    const g = this.u.semaines?.[l], frais = g?.sig === empreinte(this.u, l), R = g?.res, nom = h(principal(this.u).nom), av = !frais ? `<div class="bloc"><div class="rang entre"><b>${R ? 'La semaine se recalcule' : 'Recherche de la meilleure semaine'}</b><span class="sous num" id="semN"></span></div><div class="avance" id="semAv"><i style="width:${Math.round((this._semK || 0) * 100)}%"></i></div></div>` : ''; if (!R) return av;
    const S = R.salle, cou = R.nuits.slice(0, 4).filter(Boolean).map((n) => n.d % 1440 < 720 ? n.d % 1440 + 1440 : n.d % 1440), cm = cou.length ? cou.reduce((a, b) => a + b, 0) / cou.length : R.coucher * 60, som = R.jours.slice(1, 5).reduce((a, b) => a + b.sommeil, 0) / 4, rep = S.length > 1 ? Math.min(...S.slice(1).map((s, i) => (s.j * 1440 + s.d - S[i].j * 1440 - S[i].f) / 60)) : 0, manque = R.taches.reduce((a, t) => a + t.manque, 0), n = R.taches.filter((t) => t.seances.length).length;
    const tuile = (i, t, v, s) => `<div>${ico(i, 24)}<span>${t}</span><b>${v}</b><small>${s}</small></div>`;
    return `${av}<div class="reponse" style="margin:0">${tuile('moon', 'Coucher', versHM(Math.round(cm / 5) * 5), 'les veilles de cours')}${tuile('battery-charging', 'Récup', dureeTxt(Math.round(som * 12) * 5), rep ? `par nuit, et ${Math.round(rep)} h entre deux séances` : 'par nuit')}${tuile('dumbbell', 'Salle', S.length ? `${S.length} fois` : 'Repos', S.map((s) => `${JOURS3[s.j].toLowerCase()} ${versHM(s.d)}`).join(', ') || 'pas de bon créneau')}${tuile('pencil', 'Travail', dureeTxt(R.travail), n ? (manque >= 10 ? `il manque ${dureeTxt(manque)}` : 'tout est fini à temps') : 'pour relire ses cours')}</div>
    <div class="rang entre"><p class="sous" style="max-width:46ch">${Math.round(R.score)}/100, contre ${Math.round(R.spontane)} si ${nom} improvise. ${R.essais} semaines simulées.${R.propose?.qui ? ` Sortie proposée : ${JOURS[R.propose.j].toLowerCase()} à ${versHM(R.propose.d)}, ${h(this.u.lieux.find((x) => x.id === R.propose.lieu)?.nom || '').replace(/^Place/, 'place')}. ${h(nomsDe(this.u, R.propose.qui))} ${R.propose.qui.length > 1 ? 'sont libres' : 'est libre'}.` : ''}</p><div class="rang"><button class="btn" data-a="icsSemaine">${ico('calendar-days', 18)}Calendrier</button><button class="btn plein" data-a="vivreSemaine" ${frais ? '' : 'disabled'}>${ico('play', 18)}Voir en 3D</button></div></div>
    ${maSemaine.grille.call(this, R, l)}`;
  },
  grille(R, l) {
    const B = blocs(R, JOURS.flatMap((_, j) => agendaDu(this.u, principal(this.u), plus(l, j)))), a = auj(), H = (H1 - H0) * HH; const col = (j) => `<div class="col" style="height:${H}px;--hh:${HH}px">${B.filter((x) => x.f > (j * 24 + H0) * 60 && x.d < (j + 1) * 1440).map((x) => { const d = Math.max(x.d - j * 1440, H0 * 60), f = Math.min(x.f - j * 1440, H1 * 60), t = (d / 60 - H0) * HH, p = (f - d) / 60 * HH - 1; if (p < 2) return ''; const T = titreBloc(x), fort = x.g === 'prevu' && x.pr; return `<span class="cr bl ${x.g} ${fort ? 'fort' : ''}" title="${h(T)}, ${versHM(d)} à ${versHM(f)}" style="top:${t}px;height:${p}px;${fort ? `background:${COUL[x.cat]}` : ''}">${p > 13 ? `${h(T)}${p > 30 && x.g !== 'libre' && x.d >= j * 1440 + H0 * 60 ? `<small>${versHM(d)}</small>` : ''}` : ''}</span>`; }).join('')}</div>`;
    return `<div class="defil"><div class="sem"><span></span>${JOURS3.map((t, j) => `<span class="jt ${plus(l, j) === a ? 'auj' : ''}">${t} ${dateDuJour(l, j).getDate()}</span>`).join('')}<div class="heures" style="height:${H}px">${Array.from({ length: H1 - H0 }, (_, i) => `<span style="top:${i * HH}px">${H0 + i} h</span>`).join('')}</div>${JOURS.map((_, j) => col(j)).join('')}</div></div><div class="legende"><span><i style="background:var(--s4)"></i>Travail</span><span><i style="background:var(--s2)"></i>Salle</span><span><i style="background:var(--s1)"></i>Amis</span><span><i style="background:var(--creux);box-shadow:inset 0 0 0 1px var(--gris)"></i>Cours</span></div>`;
  },
  cible() { return this.u.aFaire.find((x) => x.id === this.etat.item); },
  // Le mois simulé tient compte, lui aussi, de ce qui vient d'être saisi s'il tombe dedans
  valider(x) { this.p.sale = true; const P = this.p; if (!x || P.scenario === 'semaine' || P.calcul) return; const a = this.sim.debut, b = plus(a, P.fin); if (x.type !== 'devoir' && x.date < b && (x.date2 || x.date) >= a) P.appliquerUnivers(); },
  apres(d) { const x = maSemaine.cible.call(this); if (d.m === 'date' && x.date2 && x.date2 < x.date) x.date2 = x.date; if (d.m === 'lieu' && x.lieu !== AILLEURS) { delete x.date2; } if (d.re) this.rendre(); else { maSemaine.resultat.call(this); maSemaine.suivre.call(this); } },
  actions: {
    semaineP(d) { this.etat.lundiP = plus(this.etat.lundiP, +d.d); this.etat.item = null; this._semK = 0; this.rendre(); },
    ajouterItem(d) {
      const u = this.u, l = this.etat.lundiP, id = idLibre(d.k, new Set((u.aFaire ||= []).map((x) => x.id))), M = matieres(u), ville = new Set(lieuxVille(u).map((x) => x[0])), bar = ville.has('victoire') ? 'victoire' : [...ville][0];
      u.aFaire.push({ id, type: d.k, titre: '', ...{ devoir: { date: plus(l, 3), min: 60, matiere: '' }, controle: { date: plus(l, 3), min: 90, matiere: M[0] || '' }, evenement: { date: plus(l, 5), h1: '20:00', h2: '23:00', lieu: bar, avec: [] } }[d.k] }); this.etat.item = id; this.p.sale = true; this.rendre(); setTimeout(() => $('#semListe .item')?.scrollIntoView({ block: 'nearest' }), 30);
    },
    modeleItem(d) { const x = maSemaine.cible.call(this), [t, h1, h2, ou, n, j0, dest] = MODELES[+d.i], u = this.u, ami = u.personnages.find((p) => !p.principal && !p.adulte && p.logement !== principal(u).logement && !u.lieux.find((l) => l.id === p.logement)?.ville), l = ou === AILLEURS ? { id: ou } : ou === 'maison' ? { id: principal(u).logement } : ou === 'ami' ? { id: ami?.logement } : u.lieux.find((q) => q.genre === ou && !q.ville); Object.assign(x, { titre: t, h1, h2 }); if (l?.id) x.lieu = l.id; if (j0 !== undefined) x.date = plus(this.etat.lundiP, j0); if (dest) x.ou = dest; if (n) x.date2 = plus(x.date, n); else delete x.date2; this.p.sale = true; this.rendre(); },
    ouvrirItem(d) { this.etat.item = d.id; this.rendre(); }, fermerItem() { const x = maSemaine.cible.call(this); this.etat.item = null; maSemaine.valider.call(this, x); this.rendre(); },
    retirerItem() { const x = maSemaine.cible.call(this); this.u.aFaire = this.u.aFaire.filter((y) => y.id !== x.id); this.etat.item = null; maSemaine.valider.call(this, x); this.rendre(); },
    avecItem(d) { const x = maSemaine.cible.call(this); x.avec = (x.avec || []).includes(d.id) ? x.avec.filter((q) => q !== d.id) : [...(x.avec || []), d.id]; this.p.sale = true; this.rendre(); },
    vivreSemaine() { this.j.vivreSemaine(this.etat.lundiP); },
    icsSemaine() {
      const l = this.etat.lundiP, R = this.u.semaines[l]?.res; if (!R) return; const q = (j, m) => { const t = dateDuJour(l, j + Math.floor(m / 1440)), x = ((m % 1440) + 1440) % 1440; return `${isoDate(t).replace(/-/g, '')}T${String(Math.floor(x / 60)).padStart(2, '0')}${String(x % 60).padStart(2, '0')}00`; }, e = (s) => s.replace(/([\;,])/g, '\\$1').replace(/\n/g, '\\n'), ev = [];
      for (const x of R.prevus) { const j = Math.round((dateDuJour(x.date, 0) - dateDuJour(l, 0)) / 864e5), li = this.u.lieux.find((y) => y.id === x.lieu); ev.push([x.id === 'amis' && x.qui?.length > 1 ? `Voir ${nomsDe(this.u, x.qui.slice(1))}` : x.titre, q(j, x.d), q(j, x.f), li && li.genre !== 'maison' && li.nom !== 'Hors de Clermont' ? li.nom : '']); }
      R.nuits.forEach((n, j) => { if (n) ev.push(['Au lit', q(0, n.d), q(0, n.d + 15), '']); });
      const t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Life Simulator//FR', 'CALSCALE:GREGORIAN', ...ev.flatMap(([s, a, b, li], i) => ['BEGIN:VEVENT', `UID:${l}-${i}@life-simulator`, `DTSTAMP:${q(0, 0)}Z`, `DTSTART:${a}`, `DTEND:${b}`, `SUMMARY:${e(s)}`, ...(li ? [`LOCATION:${e(li)}`] : []), 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n'); this.deposer(`semaine-${l}.ics`, t, 'Semaine enregistrée. Ouvre le fichier pour l\'ajouter au calendrier.', 'text/calendar');
    }
  }
};
