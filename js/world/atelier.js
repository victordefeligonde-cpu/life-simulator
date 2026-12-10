// Portraits des personnages et aperçu 3D de l'éditeur d'apparence.
import { T } from './kit.js';
import { Avatar } from './avatar.js';

export class Atelier {
  constructor() { this.cache = new Map(); this.r = null; }
  init() {
    if (this.r) return; const c = this.toile = document.createElement('canvas'); this.r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }); this.r.toneMapping = T.NeutralToneMapping; this.r.setClearColor(0, 0);
    this.s = new T.Scene(); this.s.add(new T.HemisphereLight('#ffffff', '#c9b79f', 2)); const l = new T.DirectionalLight('#fff3e0', 2.4); l.position.set(2, 4, 4); this.s.add(l); const b = new T.DirectionalLight('#bcd3ff', 1); b.position.set(-3, 2, -2); this.s.add(b); this.c = new T.PerspectiveCamera(24, 1, 0.1, 30);
  }
  portrait(p) {
    const k = JSON.stringify(p.apparence); let u = this.cache.get(k); if (u) return u; this.init(); const r = this.r; r.setPixelRatio(1); r.setSize(160, 160, false); this.c.aspect = 1; this.c.updateProjectionMatrix();
    const a = new Avatar(p.apparence); a.phase = 0; a._mel = 1; a.poser('debout', 0, 1); a.poser('debout', 0, 1); a.racine.rotation.y = 0.32; this.s.add(a.racine); const y = 1.5 * (p.apparence.taille || 1.75) / 1.75; this.c.position.set(0, y + 0.06, 2.05); this.c.lookAt(0, y - 0.02, 0);
    const f = document.createElement('canvas'); f.width = f.height = 160; const x = f.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, '#dfe7ec'); g.addColorStop(1, '#f3ddc9'); x.fillStyle = g; x.fillRect(0, 0, 160, 160); r.render(this.s, this.c); x.drawImage(this.toile, 0, 0); this.s.remove(a.racine); u = f.toDataURL('image/jpeg', 0.86); this.cache.set(k, u); return u;
  }
  // Aperçu tournant dans une toile donnée
  ouvrir(toile, p) {
    this.fermer(); this.init(); const x = toile.getContext('2d'), a = this.modele = new Avatar(p.apparence); this.s.add(a.racine); let ry = 0.5, dx = 0.004, t0 = performance.now(), px = null; toile.onpointerdown = (e) => { px = e.clientX; toile.setPointerCapture?.(e.pointerId); dx = 0; }; toile.onpointermove = (e) => { if (px !== null) { ry += (e.clientX - px) * 0.012; px = e.clientX; } }; toile.onpointerup = toile.onpointercancel = () => { px = null; };
    this.tenue = 'ville'; const boucle = (t) => { if (!toile.isConnected || this.modele !== a) return this.fermer(a); this._r = requestAnimationFrame(boucle); const d = Math.min(0.05, (t - t0) / 1000); t0 = t; ry += dx; const w = toile.clientWidth, h = toile.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (!w) return; if (toile.width !== w * k) { toile.width = w * k; toile.height = h * k; } this.r.setPixelRatio(1); this.r.setSize(w * k, h * k, false); this.c.aspect = w / h; this.c.updateProjectionMatrix(); a.racine.rotation.y = ry; a.poser(a.tenue === 'sport' ? 'course' : 'debout', t / 1000, d); this.c.position.set(0, 1.05, 5.3); this.c.lookAt(0, 0.92, 0); this.r.render(this.s, this.c); x.clearRect(0, 0, w * k, h * k); x.drawImage(this.toile, 0, 0); };
    this._r = requestAnimationFrame(boucle);
  }
  rhabiller(p, tenue) { if (this.modele) this.modele.vetir(p.apparence, tenue || this.modele.tenue); }
  fermer(a = this.modele) { if (a) this.s?.remove(a.racine); if (a === this.modele) this.modele = null; cancelAnimationFrame(this._r); }
}
