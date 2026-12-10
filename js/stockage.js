// Sauvegarde automatique dans le navigateur (IndexedDB, sinon mémoire seule).
const BASE = 'victor-life-simulator', MAGASIN = 'parties';
let bd = null, repli = new Map(), actif = true;
function ouvrir() {
  return bd ||= new Promise((ok, non) => {
    try { const r = indexedDB.open(BASE, 1); r.onupgradeneeded = () => r.result.createObjectStore(MAGASIN); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); r.onblocked = () => non(new Error('bloqué')); } catch (e) { non(e); }
  });
}
async function op(mode, f) { const b = await ouvrir(); return new Promise((ok, non) => { const t = b.transaction(MAGASIN, mode), r = f(t.objectStore(MAGASIN)); t.oncomplete = () => ok(r.result); t.onerror = () => non(t.error); t.onabort = () => non(t.error); }); }
export const stock = {
  get actif() { return actif; },
  async lire(k) { try { return await op('readonly', (s) => s.get(k)); } catch { actif = false; return repli.get(k); } },
  async ecrire(k, v) { try { await op('readwrite', (s) => s.put(v, k)); actif = true; return true; } catch { actif = false; repli.set(k, v); return false; } },
  async effacer(k) { try { await op('readwrite', (s) => s.delete(k)); } catch { /* rien à effacer */ } repli.delete(k); }
};
export const pref = { lire(k, d) { try { return JSON.parse(localStorage.getItem('vls.' + k)) ?? d; } catch { return d; } }, ecrire(k, v) { try { localStorage.setItem('vls.' + k, JSON.stringify(v)); } catch { /* navigation privée */ } } };
