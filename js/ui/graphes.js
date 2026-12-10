// Graphiques SVG dessinés à la taille réelle, avec survol et lecture au doigt.
import { echapper, virgule } from '../util.js';

export const SERIES = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)'];
let n = 0; const defs = new Map();
export function graphe(type, donnees, { h = 180, titre = '', sous = '', legende = null, classe = '' } = {}) {
  const id = 'g' + ++n; defs.set(id, { type, d: donnees });
  return `<figure class="graphe ${classe}">${titre ? `<figcaption><b>${titre}</b>${sous ? `<span>${sous}</span>` : ''}</figcaption>` : ''}${legende ? `<div class="legende">${legende.map(([t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>` : ''}<div class="dessin" id="${id}" style="height:${h}px" tabindex="0" role="img" aria-label="${echapper(titre)}"></div></figure>`;
}
const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver((l) => l.forEach((e) => dessiner(e.target))) : null;
export function monter(racine) { for (const el of racine.querySelectorAll('.dessin')) { if (el._vu) continue; el._vu = 1; dessiner(el); ro?.observe(el); } for (const k of defs.keys()) if (!document.getElementById(k)) defs.delete(k); }
let bulle = null;
export function infobulle(txt, x, y) { bulle ||= document.body.appendChild(Object.assign(document.createElement('div'), { className: 'bulle' })); if (!txt) { bulle.style.opacity = 0; return; } bulle.innerHTML = txt; bulle.style.opacity = 1; const r = bulle.getBoundingClientRect(); bulle.style.transform = `translate(${Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2))}px,${Math.max(8, y - r.height - 14)}px)`; }

function dessiner(el) {
  const g = defs.get(el.id); if (!g) return; const W = el.clientWidth, H = el.clientHeight; if (W < 30) return; el.innerHTML = `<svg width="${W}" height="${H}">${D[g.type](g.d, W, H)}</svg>`; const svg = el.firstChild;
  const z = svg.querySelectorAll('[data-i]'); const bouger = (cx, cy) => { const r = svg.getBoundingClientRect(), x = cx - r.left; if (g.d.points) { const i = g.d.points(x, W); if (i === null) return infobulle(''); const c = svg.querySelector('.croix'); if (c) { c.setAttribute('x1', g.d._x(i, W)); c.setAttribute('x2', g.d._x(i, W)); c.style.opacity = 1; } infobulle(g.d.bulle(i), r.left + g.d._x(i, W), r.top + 26); } else { const e = document.elementFromPoint(cx, cy)?.closest?.('[data-i]'); if (e && svg.contains(e)) { const b = e.getBoundingClientRect(); infobulle(g.d.bulle(+e.dataset.i, +e.dataset.k || 0), b.left + b.width / 2, b.top); } else infobulle(''); } };
  svg.onpointermove = (e) => bouger(e.clientX, e.clientY); svg.onpointerdown = (e) => bouger(e.clientX, e.clientY); svg.onpointerleave = () => { infobulle(''); const c = svg.querySelector('.croix'); if (c) c.style.opacity = 0; }; if (g.d.clic) svg.onclick = (e) => { const t = e.target.closest?.('[data-i]'); const i = t ? +t.dataset.i : g.d.points?.(e.clientX - svg.getBoundingClientRect().left, W); if (i !== null && i !== undefined) g.d.clic(i); };
}
const joli = (a, b, n = 4) => { const p = (b - a) / n || 1, m = 10 ** Math.floor(Math.log10(p)), s = [1, 2, 2.5, 5, 10].map((k) => k * m).find((k) => k >= p), r = []; for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) r.push(+v.toFixed(6)); return r; };
const t = (x, y, s, c = 'ax', a = 'middle') => `<text x="${x}" y="${y}" class="${c}" text-anchor="${a}">${s}</text>`;

const D = {
  // { series:[{nom,c,v:[]}], x:[étiquettes], min, max, unite }
  ligne(d, W, H) {
    const g = 34, dr = d.series.length > 1 ? 10 : 34, b = 22, ht = 10, N = d.x.length, X = (i) => g + (N < 2 ? 0 : i / (N - 1) * (W - g - dr)); const tout = d.series.flatMap((s) => s.v).filter((v) => v != null), a0 = d.min ?? Math.min(...tout), a1 = d.max ?? Math.max(...tout), Y = (v) => ht + (1 - (v - a0) / ((a1 - a0) || 1)) * (H - ht - b);
    d._x = (i) => X(i); d.points = (x) => N ? Math.max(0, Math.min(N - 1, Math.round((x - g) / (W - g - dr) * (N - 1)))) : null; let o = joli(a0, a1, H < 130 ? 2 : 4).map((v) => `<line x1="${g}" x2="${W - dr}" y1="${Y(v)}" y2="${Y(v)}" class="gr"/>${t(g - 7, Y(v) + 4, virgule(v, v % 1 ? 1 : 0), 'ax', 'end')}`).join('');
    const pas = Math.max(1, Math.ceil(N / Math.floor((W - g) / 46))); for (let i = 0; i < N; i += pas) o += t(X(i), H - 5, d.x[i]);
    for (const s of d.series) { const p = s.v.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean); if (!p.length) continue; const l = p.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(''); if (d.series.length === 1) o += `<path d="${l}L${p.at(-1)[0]} ${H - b}L${p[0][0]} ${H - b}Z" fill="${s.c}" opacity=".1"/>`; o += `<path d="${l}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ${s.fin ? 'opacity=".45"' : ''}/><circle cx="${p.at(-1)[0]}" cy="${p.at(-1)[1]}" r="4.5" fill="${s.c}" class="an"/>`; if (d.series.length === 1) o += t(p.at(-1)[0] + 8, p.at(-1)[1] + 4, virgule(s.v.at(-1), d.dec ?? 0), 'val', 'start'); }
    return o + `<line class="croix" y1="${ht}" y2="${H - b}" x1="0" x2="0"/>`;
  },
  // { v:[], x:[], c, max, sel } colonnes ; s = index mis en avant
  colonnes(d, W, H) {
    const g = d.axe === false ? 4 : 34, b = 22, ht = 18, N = d.v.length, p = (W - g - 4) / N, l = Math.min(24, p - 2), mx = d.max ?? Math.max(...d.v), mn = d.min ?? 0, Y = (v) => ht + (1 - (v - mn) / ((mx - mn) || 1)) * (H - ht - b); let o = d.axe === false ? '' : joli(mn, mx, 3).map((v) => `<line x1="${g}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" class="gr"/>${t(g - 7, Y(v) + 4, virgule(v, v % 1 ? 1 : 0), 'ax', 'end')}`).join('');
    const pas = Math.max(1, Math.ceil(N / Math.floor((W - g) / (d.large || 34)))); d.v.forEach((v, i) => { const x = g + i * p + (p - l) / 2, y = Y(Math.max(mn, v)), h = Math.max(0, H - b - y), r = Math.min(4, l / 2, h); o += `<g data-i="${i}"><rect x="${g + i * p}" y="0" width="${p}" height="${H - b}" fill="transparent"/><path d="M${x} ${H - b}v${-(h - r)}q0 ${-r} ${r} ${-r}h${l - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="${d.s == null || d.s === i ? (d.cs?.[i] || d.c) : 'var(--gris)'}"/></g>`; if (i % pas === 0 || i === d.s) o += t(x + l / 2, H - 5, d.x[i], i === d.s ? 'val' : 'ax'); if (d.s === i || d.tous) o += t(x + l / 2, y - 6, virgule(v, d.dec ?? 1), 'val'); }); return o;
  },
  // { v:[], x:[], c, min, max, s, relier } points sur une échelle resserrée (elle ne part pas de zéro, donc pas de colonnes)
  points(d, W, H) {
    const g = d.axe === false ? 4 : 34, b = 22, ht = 20, N = d.v.length, p = (W - g - 4) / N, Y = (v) => ht + (1 - (v - d.min) / ((d.max - d.min) || 1)) * (H - ht - b - 6), X = (i) => g + (i + 0.5) * p; let o = d.axe === false ? '' : joli(d.min, d.max, 3).map((v) => `<line x1="${g}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" class="gr"/>${t(g - 7, Y(v) + 4, virgule(v, v % 1 ? 1 : 0), 'ax', 'end')}`).join('');
    if (d.relier) o += `<path d="${d.v.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('')}" fill="none" stroke="var(--gris)" stroke-width="2" stroke-linejoin="round"/>`;
    const pas = Math.max(1, Math.ceil(N / Math.floor((W - g) / (d.large || 34)))); d.v.forEach((v, i) => { const u = i === d.s; o += `<g data-i="${i}"><rect x="${g + i * p}" y="0" width="${p}" height="${H - b}" fill="transparent"/><circle cx="${X(i)}" cy="${Y(v)}" r="${u ? 7 : 4.5}" fill="${u ? d.c : 'var(--gris)'}" class="an"/></g>`; if (i % pas === 0 || u) o += t(X(i), H - 5, d.x[i], u ? 'val' : 'ax'); if (u) o += t(X(i), Y(v) - 12, virgule(v, d.dec ?? 1), 'val'); }); return o;
  },
  // { v:[[a,b,c]], x:[], cs:[], max } colonnes empilées
  empile(d, W, H) {
    const g = 30, b = 22, ht = 6, N = d.v.length, p = (W - g) / N, l = Math.min(24, p - 3), mx = d.max, Y = (v) => ht + (1 - v / mx) * (H - ht - b); let o = [0, 6, 12, 18, 24].map((v) => `<line x1="${g}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" class="gr"/>${t(g - 7, Y(v) + 4, v, 'ax', 'end')}`).join(''); const pas = Math.max(1, Math.ceil(N / Math.floor((W - g) / 40)));
    d.v.forEach((c, i) => { let s = 0; const x = g + i * p + (p - l) / 2; o += `<g data-i="${i}"><rect x="${g + i * p}" y="0" width="${p}" height="${H - b}" fill="transparent"/>`; c.forEach((v, k) => { const y1 = Y(s + v), h = Y(s) - y1 - 2; if (h > 0.5) o += `<rect x="${x}" y="${y1}" width="${l}" height="${h}" rx="${k === c.length - 1 ? 3 : 1}" fill="${d.cs[k]}"/>`; s += v; }); o += '</g>'; if (i % pas === 0) o += t(x + l / 2, H - 5, d.x[i]); }); return o;
  },
  // { noeuds:[{id,nom,x,y,p}], liens:[{a,b,c,l}] } relations
  reseau(d, W, H) {
    const X = (n) => W / 2 + n.x * (W / 2 - 52), Y = (n) => H / 2 + n.y * (H / 2 - 44), m = new Map(d.noeuds.map((n) => [n.id, n])); let o = d.liens.map((l, i) => { const a = m.get(l.a), b = m.get(l.b); return `<line x1="${X(a)}" y1="${Y(a)}" x2="${X(b)}" y2="${Y(b)}" stroke="${l.c}" stroke-width="${l.l}" stroke-linecap="round" opacity=".75"/><line data-i="${i}" x1="${X(a)}" y1="${Y(a)}" x2="${X(b)}" y2="${Y(b)}" stroke="transparent" stroke-width="16"/>`; }).join('');
    d.noeuds.forEach((n, i) => { const r = n.gros ? 27 : 21; o += `<g data-a="perso" data-id="${n.id}" class="noeud"><circle cx="${X(n)}" cy="${Y(n)}" r="${r + 2}" class="fd"/><clipPath id="cp${i}"><circle cx="${X(n)}" cy="${Y(n)}" r="${r}"/></clipPath>${n.p ? `<image href="${n.p}" x="${X(n) - r}" y="${Y(n) - r}" width="${2 * r}" height="${2 * r}" clip-path="url(#cp${i})"/>` : ''}${t(X(n), Y(n) + r + 15, echapper(n.nom), 'val')}</g>`; }); return o;
  }
};
export const jauge = (nom, v, { txt = null, c = null, cible = null } = {}) => `<div class="jauge"><span>${nom}</span><div class="piste"><i style="width:${Math.max(2, Math.min(100, v))}%;${c ? `background:${c}` : ''}"></i>${cible != null ? `<u style="left:${cible}%"></u>` : ''}</div><b>${txt ?? Math.round(v)}</b></div>`;
