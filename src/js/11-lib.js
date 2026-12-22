/* ============================================================
   ESTADO PERSONAL: progreso del plan, favoritos, carpetas, notas
   y última posición. Todo se guarda mediante MB.Store.
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible, R = MB.Refs, St = MB.Store, P = MB.Plan, UI = MB.UI;

  // ---------------- Plan anual ----------------
  const PlanState = {
    type: () => UI.prefs().planType,
    start() {
      let s = UI.prefs().planStart;
      if (!s) { s = P.iso(new Date()); UI.setPref('planStart', s); }
      return s;
    },
    plan: () => P.get(PlanState.type()),
    done: () => St.kv('planDone', {}),
    doneSet: () => new Set(Object.keys(St.kv('planDone', {}))),
    isDone: (n, p) => !!St.kv('planDone', {})[n + '.' + p],
    set(n, p, val) {
      const d = St.kv('planDone', {}), k = n + '.' + p;
      if (val) d[k] = Date.now(); else delete d[k];
      St.setKv('planDone', d);
      if (val) {
        const part = PlanState.plan().days[n - 1].parts[p];
        UI.addHistory('plan', { label: P.partInfo(part).label, day: n, part: p });
      }
    },
    toggle(n, p) { const v = !PlanState.isDone(n, p); PlanState.set(n, p, v); return v; },
    today: () => P.dayNumber(PlanState.start(), new Date()),
    /** estado de un día: done | part | late | today | pending */
    dayStatus(n) {
      const pl = PlanState.plan(), d = St.kv('planDone', {}), t = PlanState.today();
      const parts = pl.days[n - 1].parts.length;
      let c = 0; for (let i = 0; i < parts; i++) if (d[n + '.' + i]) c++;
      if (c === parts) return 'done';
      if (n < t) return c ? 'part late' : 'late';
      if (c) return 'part';
      return n === t ? 'today' : 'pending';
    },
    /** Siguiente lectura pendiente (la más antigua sin completar) */
    nextPending() {
      const pl = PlanState.plan(), d = St.kv('planDone', {});
      for (const day of pl.days) for (let i = 0; i < day.parts.length; i++) if (!d[day.n + '.' + i]) return { n: day.n, p: i, part: day.parts[i] };
      return null;
    },
    late() {
      const t = Math.min(PlanState.today() - 1, P.DAYS), d = St.kv('planDone', {}), pl = PlanState.plan();
      let n = 0; for (let i = 1; i <= t; i++) if (pl.days[i - 1].parts.some((_, p) => !d[i + '.' + p])) n++;
      return n;
    },
    streak() {
      const d = St.kv('planDone', {}), days = new Set(Object.values(d).map(t => P.iso(new Date(t))));
      let s = 0; const x = new Date();
      if (!days.has(P.iso(x))) x.setDate(x.getDate() - 1);
      while (days.has(P.iso(x))) { s++; x.setDate(x.getDate() - 1); }
      return s;
    },
    reset() { St.setKv('planDone', {}); },
    /** Ruta del lector para una lectura del plan */
    href(n, p) {
      const part = PlanState.plan().days[n - 1].parts[p];
      return { path: 'leer/' + P.partPassages(part).map(x => R.format(x)).join(';'), q: { plan: n + '.' + p } };
    }
  };

  // ---------------- Carpetas ----------------
  const DEFAULT_FOLDERS = [
    ['promesas', 'Promesas de Dios', 'amber'], ['familia', 'Familia', 'rose'], ['oraciones', 'Oraciones', 'teal'],
    ['reflexiones', 'Reflexiones', 'violet'], ['estudio', 'Estudio personal', 'blue']
  ];
  const Folders = {
    ensure() {
      if (St.kv('foldersSeeded')) return;
      DEFAULT_FOLDERS.forEach(([id, name, color], i) => St.put('folders', { id, name, color, order: i }));
      St.setKv('foldersSeeded', true);
    },
    all: () => St.all('folders').sort((a, b) => a.order - b.order),
    get: id => St.get('folders', id),
    add(name) { const id = St.uid(); St.put('folders', { id, name, color: ['amber', 'rose', 'teal', 'violet', 'blue', 'green'][Folders.all().length % 6], order: Date.now() }); return id; },
    rename(id, name) { const f = St.get('folders', id); if (f) { f.name = name; St.put('folders', f); } },
    remove(id) {
      St.del('folders', id);
      St.all('favorites').filter(f => f.folder === id).forEach(f => { f.folder = ''; St.put('favorites', f); });
    }
  };

  // ---------------- Favoritos ----------------
  const Favs = {
    all: () => St.all('favorites').sort((a, b) => b.created - a.created),
    /** id determinista por pasaje, evita duplicados */
    idFor: p => 'f' + Bi.key(...p.s) + '-' + Bi.key(...p.e),
    get: p => St.get('favorites', Favs.idFor(p)),
    has: p => !!St.get('favorites', Favs.idFor(p)),
    add(p, folder = '', note = '') {
      const kind = R.isChapter(p) ? 'chapter' : R.count(p) === 1 ? 'verse' : 'passage';
      const o = Object.assign(Favs.get(p) || { created: Date.now() }, { id: Favs.idFor(p), kind, s: p.s, e: p.e, folder, note, updated: Date.now() });
      St.put('favorites', o); return o;
    },
    update(id, patch) { const o = St.get('favorites', id); if (o) { Object.assign(o, patch, { updated: Date.now() }); St.put('favorites', o); } },
    remove: id => St.del('favorites', id),
    /** Conjunto de claves de versículos marcados como favoritos (versículos y pasajes, no capítulos) */
    verseKeys() {
      const s = new Set();
      for (const f of St.all('favorites')) if (f.kind !== 'chapter') for (const [b, c, v] of Bi.walk(f)) s.add(Bi.key(b, c, v));
      return s;
    }
  };

  // ---------------- Notas por versículo ----------------
  const Notes = {
    get: k => (St.get('notes', k) || {}).text || '',
    set(k, text) { if (text && text.trim()) St.put('notes', { key: k, text: text.trim(), updated: Date.now() }); else St.del('notes', k); },
    all: () => St.all('notes').sort((a, b) => b.updated - a.updated),
    keys: () => new Set(St.all('notes').map(n => n.key))
  };

  // ---------------- Última posición ----------------
  const LastPos = {
    get: () => St.kv('lastPos', null),
    set(o) { St.setKv('lastPos', Object.assign({ t: Date.now() }, o)); }
  };

  MB.Lib = { PlanState, Folders, Favs, Notes, LastPos };
})(globalThis.MB);
