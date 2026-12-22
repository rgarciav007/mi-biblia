/* ============================================================
   MÓDULO: REFERENCIAS CRUZADAS
   Fuente única: la base de referencias cruzadas incorporada en
   la versión (clave b*1e6+c*1e3+v → lista de claves).
   - direct    : referencias cruzadas del versículo (base de datos)
   - inverse   : versículos que remiten a este (misma base, sentido inverso)
   - shared    : pasajes que comparten varias referencias (calculado)
   - topics    : relación temática curada (identificada como tal)
   No se inventan relaciones: todo sale de la base o del catálogo
   temático explícito.
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible;
  let REV = null, REVver = null;

  const XR = () => Bi.version().xr || {};
  function reverse() {
    if (REV && REVver === Bi.version().id) return REV;
    REV = new Map();
    for (const [k, list] of Object.entries(XR())) {
      const from = +k;
      for (const t of list) { let a = REV.get(t); if (!a) REV.set(t, (a = [])); a.push(from); }
    }
    REVver = Bi.version().id;
    return REV;
  }

  function direct(b, c, v) { return (XR()[Bi.key(b, c, v)] || []).slice(); }

  /** Agrupa relaciones para uno o varios versículos seleccionados */
  function related(keys) {
    const own = new Set(keys);
    const dir = [], seen = new Set();
    for (const k of keys) for (const t of XR()[k] || []) if (!own.has(t) && !seen.has(t)) { seen.add(t); dir.push(t); }
    const rv = reverse(), inv = [];
    for (const k of keys) for (const f of rv.get(k) || []) if (!own.has(f) && !seen.has(f)) { seen.add(f); inv.push(f); }
    // Co-referencias: versículos que remiten a dos o más de las mismas referencias
    const cnt = new Map();
    for (const t of dir) for (const f of rv.get(t) || []) if (!own.has(f) && !seen.has(f)) cnt.set(f, (cnt.get(f) || 0) + 1);
    const shared = [...cnt.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 12).map(([k, n]) => ({ k, n }));
    const b0 = Bi.dec(keys[0])[0];
    return {
      sameBook: dir.filter(k => Bi.dec(k)[0] === b0),
      otherBooks: dir.filter(k => Bi.dec(k)[0] !== b0),
      inverse: inv.slice(0, 30),
      shared,
      total: dir.length
    };
  }

  /** Capítulos más conectados con un pasaje (cuenta de referencias hacia fuera) */
  function chapterLinks(passages) {
    const cnt = new Map(), inside = new Set();
    for (const p of passages) for (const [b, c] of MB.Bible.passageVerses(p)) inside.add(b * 1000 + c);
    for (const p of passages) for (const [b, c, v] of MB.Bible.passageVerses(p))
      for (const t of XR()[Bi.key(b, c, v)] || []) {
        const id = Math.floor(t / 1000);
        if (inside.has(id)) continue;
        cnt.set(id, (cnt.get(id) || 0) + 1);
      }
    return [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([id, n]) => ({ b: Math.floor(id / 1000), c: id % 1000, n }));
  }

  const count = (b, c, v) => (XR()[Bi.key(b, c, v)] || []).length;
  MB.Xref = { direct, related, chapterLinks, reverse, count };
})(globalThis.MB);
