/* ============================================================
   MÓDULO: ALMACENAMIENTO
   IndexedDB con caché en memoria (lecturas síncronas, escrituras
   asíncronas). Si IndexedDB no está disponible, usa localStorage;
   si tampoco, memoria (la sesión sigue funcionando).
   Almacenes: kv, favorites, notes, folders, history
   ============================================================ */
(function (MB) {
  'use strict';
  const DB_NAME = 'mi-biblia', DB_VER = 1;
  const STORES = { kv: 'k', favorites: 'id', notes: 'key', folders: 'id', history: 'id' };
  const cache = {};
  Object.keys(STORES).forEach(s => (cache[s] = new Map()));
  let db = null, mode = 'memory';
  const listeners = new Set();

  function idbOpen() {
    return new Promise((res, rej) => {
      if (!('indexedDB' in globalThis)) return rej(new Error('sin IndexedDB'));
      let rq;
      try { rq = indexedDB.open(DB_NAME, DB_VER); } catch (e) { return rej(e); }
      rq.onupgradeneeded = () => {
        const d = rq.result;
        for (const [s, kp] of Object.entries(STORES)) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: kp });
      };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
      rq.onblocked = () => rej(new Error('IndexedDB bloqueada'));
      setTimeout(() => rej(new Error('IndexedDB no responde')), 4000);
    });
  }
  function idbAll(store) {
    return new Promise((res, rej) => {
      const rq = db.transaction(store).objectStore(store).getAll();
      rq.onsuccess = () => res(rq.result || []);
      rq.onerror = () => rej(rq.error);
    });
  }
  const lsKey = s => 'mibiblia:' + s;
  function lsOk() { try { localStorage.setItem('mibiblia:t', '1'); localStorage.removeItem('mibiblia:t'); return true; } catch (e) { return false; } }

  async function init() {
    try {
      db = await idbOpen();
      for (const s of Object.keys(STORES)) for (const o of await idbAll(s)) cache[s].set(o[STORES[s]], o);
      mode = 'indexeddb';
    } catch (e) {
      db = null;
      if (lsOk()) {
        mode = 'localstorage';
        for (const s of Object.keys(STORES)) {
          try { (JSON.parse(localStorage.getItem(lsKey(s)) || '[]')).forEach(o => cache[s].set(o[STORES[s]], o)); } catch (_) {}
        }
      }
    }
    return mode;
  }

  const pending = new Map();
  function persist(store, op, obj) {
    if (mode === 'indexeddb') {
      try {
        const tx = db.transaction(store, 'readwrite'), os = tx.objectStore(store);
        if (op === 'put') os.put(obj); else if (op === 'del') os.delete(obj); else if (op === 'clear') os.clear();
        tx.onerror = () => console.warn('Error guardando', store, tx.error);
      } catch (e) { console.warn('Error IndexedDB', e); }
    } else if (mode === 'localstorage') {
      clearTimeout(pending.get(store));
      pending.set(store, setTimeout(() => {
        try { localStorage.setItem(lsKey(store), JSON.stringify([...cache[store].values()])); } catch (e) { console.warn('Almacenamiento lleno', e); }
      }, 150));
    }
    listeners.forEach(f => f(store));
  }

  const clone = o => (o === undefined ? o : JSON.parse(JSON.stringify(o)));
  const Store = {
    init, mode: () => mode,
    get: (s, id) => clone(cache[s].get(id)),
    all: s => [...cache[s].values()].map(clone),
    put(s, obj) { cache[s].set(obj[STORES[s]], clone(obj)); persist(s, 'put', clone(obj)); return obj; },
    del(s, id) { cache[s].delete(id); persist(s, 'del', id); },
    clear(s) { cache[s].clear(); persist(s, 'clear'); },
    // Atajos clave-valor
    kv(k, def) { const o = cache.kv.get(k); return o ? clone(o.v) : def; },
    setKv(k, v) { Store.put('kv', { k, v }); },
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },
    uid: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7),

    /** Respaldo completo de los datos personales */
    exportAll() {
      const data = {};
      for (const s of Object.keys(STORES)) data[s] = Store.all(s);
      return { app: 'Mi Biblia', format: 1, exported: new Date().toISOString(), data };
    },
    /** Restaura un respaldo; valida la estructura antes de reemplazar */
    importAll(json) {
      if (!json || json.app !== 'Mi Biblia' || !json.data || typeof json.data !== 'object') throw new Error('El archivo no es un respaldo de Mi Biblia.');
      for (const s of Object.keys(STORES)) {
        const arr = json.data[s];
        if (arr !== undefined && !Array.isArray(arr)) throw new Error('Respaldo dañado: ' + s);
        if (arr) for (const o of arr) if (!o || o[STORES[s]] === undefined) throw new Error('Respaldo dañado: ' + s);
      }
      for (const s of Object.keys(STORES)) {
        Store.clear(s);
        (json.data[s] || []).forEach(o => Store.put(s, o));
      }
    }
  };
  MB.Store = Store;
})(globalThis.MB);
