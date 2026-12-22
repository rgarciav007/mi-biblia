/* ============================================================
   MÓDULO: PLAN ANUAL (BIBLIA EN UN AÑO)
   Genera de forma determinista un plan de 365 días que recorre
   todas las posiciones de versículo de los 66 libros exactamente
   una vez, en orden bíblico dentro de cada recorrido.
   Equilibra la lectura diaria por volumen de texto y prefiere
   cortar al final de un capítulo; si un capítulo es largo, lo
   divide en bloques de versículos.
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible, R = MB.Refs;
  const DAYS = 365;

  const TYPES = {
    '3t': {
      name: 'Tres lecturas diarias',
      desc: 'Antiguo Testamento, Salmos y Nuevo Testamento cada día, cada uno en orden bíblico.',
      tracks: [
        { id: 'at', name: 'Antiguo Testamento', books: b => b < 39 && b !== 18, icon: 'scroll', color: 'amber' },
        { id: 'sal', name: 'Salmos', books: b => b === 18, bias: 0.6, icon: 'music', color: 'rose' },
        { id: 'nt', name: 'Nuevo Testamento', books: b => b >= 39, icon: 'cross', color: 'blue' }
      ]
    },
    canon: {
      name: 'Orden canónico continuo',
      desc: 'De Génesis a Apocalipsis sin interrupciones; un bloque por día.',
      tracks: [{ id: 'all', name: 'Lectura del día', books: () => true, icon: 'book', color: 'blue' }]
    }
  };

  const cache = {};
  const weight = p => { const [b, c, v] = Bi.at(p); return (Bi.text(b, c, v) || '').length + 25; };

  /** Divide la lista de posiciones en `n` segmentos equilibrados. */
  function split(units, n, bias) {
    bias = bias === undefined ? 0.32 : bias;
    const F = Bi.flatIndex();
    const cum = new Float64Array(units.length + 1);
    for (let i = 0; i < units.length; i++) cum[i + 1] = cum[i] + weight(units[i]);
    const total = cum[units.length], daily = total / n;
    const endsChapter = i => { // ¿la unidad i es el último versículo de su capítulo?
      const p = units[i]; return i === units.length - 1 || F.C[p] !== F.C[units[i + 1]] || F.B[p] !== F.B[units[i + 1]];
    };
    const endsBook = i => i === units.length - 1 || F.B[units[i]] !== F.B[units[i + 1]];
    // Programación dinámica: para cada día solo se consideran cortes cercanos a su objetivo
    // de volumen acumulado; se minimiza el desequilibrio diario y los cortes a mitad de capítulo.
    const W = 0.8 * daily;
    const cand = [[-1]];
    for (let d = 1; d < n; d++) {
      const target = daily * d, list = [];
      let lo = 0, hi = units.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m + 1] < target - W) lo = m + 1; else hi = m; }
      for (let i = lo; i < units.length - 1 && cum[i + 1] <= target + W; i++) list.push(i);
      if (!list.length) list.push(lo);
      cand.push(list);
    }
    cand.push([units.length - 1]);
    const cost = [new Float64Array([0])], from = [null];
    for (let d = 1; d <= n; d++) {
      const L = cand[d], P = cand[d - 1], pc = cost[d - 1];
      const cd = new Float64Array(L.length).fill(Infinity), fr = new Int32Array(L.length).fill(-1);
      for (let x = 0; x < L.length; x++) {
        const i = L[x], tail = endsChapter(i) ? (endsBook(i) ? -0.05 : 0) : bias;
        for (let y = 0; y < P.length; y++) {
          const j = P[y];
          if (j >= i || pc[y] === Infinity) continue;
          const dev = (cum[i + 1] - cum[j + 1] - daily) / daily;
          const c = pc[y] + dev * dev + tail;
          if (c < cd[x]) { cd[x] = c; fr[x] = y; }
        }
      }
      cost.push(cd); from.push(fr);
    }
    const cuts = new Array(n);
    let x = 0;
    if (cost[n][0] === Infinity) throw new Error('No se pudo generar el plan');
    for (let d = n; d >= 1; d--) { cuts[d - 1] = cand[d][x]; x = from[d][x]; }
    // Convierte cortes en rangos contiguos de posiciones (un segmento puede saltar huecos, p.ej. Salmos)
    const segs = []; let start = 0;
    for (const z of cuts) {
      const ranges = []; let a = units[start], last = a;
      for (let i = start + 1; i <= z; i++) {
        if (units[i] !== last + 1) { ranges.push([a, last]); a = units[i]; }
        last = units[i];
      }
      ranges.push([a, last]);
      segs.push(ranges); start = z + 1;
    }
    return segs;
  }

  /** Plan: { type, days:[ { n, parts:[ {track, ranges:[[a,z]]} ] } ] } */
  function get(type) {
    type = TYPES[type] ? type : '3t';
    const key = type + ':' + Bi.version().id;
    if (cache[key]) return cache[key];
    const F = Bi.flatIndex(), T = TYPES[type];
    const perTrack = T.tracks.map(tr => {
      const units = [];
      for (let p = 0; p < F.size; p++) if (tr.books(F.B[p])) units.push(p);
      return split(units, DAYS, tr.bias);
    });
    const days = [];
    for (let d = 0; d < DAYS; d++)
      days.push({ n: d + 1, parts: T.tracks.map((tr, ti) => ({ track: ti, ranges: perTrack[ti][d] })) });
    return (cache[key] = { type, def: T, days });
  }

  const rangePassage = ([a, z]) => ({ s: Bi.at(a), e: Bi.at(z) });
  const partPassages = part => part.ranges.map(rangePassage);
  function partInfo(part) {
    let verses = 0, words = 0;
    for (const [a, z] of part.ranges) for (let p = a; p <= z; p++) {
      const t = Bi.text(...Bi.at(p)) || '';
      if (t.trim()) { verses++; words += t.split(/\s+/).length; }
    }
    return {
      label: partPassages(part).map(p => R.format(p)).join('; '),
      verses, words, minutes: Math.max(1, Math.round(words / 200))
    };
  }

  /** Verificación matemática: cada posición de versículo exactamente una vez, orden bíblico. */
  function validate(plan) {
    const F = Bi.flatIndex(), seen = new Uint8Array(F.size);
    const errors = [];
    let ranges = 0;
    if (plan.days.length !== DAYS) errors.push(`El plan tiene ${plan.days.length} días.`);
    const lastByTrack = {};
    plan.days.forEach(day => {
      if (!day.parts.length) errors.push(`Día ${day.n} sin lectura.`);
      day.parts.forEach(part => {
        if (!part.ranges.length) errors.push(`Día ${day.n}: lectura vacía.`);
        part.ranges.forEach(([a, z]) => {
          ranges++;
          if (a > z) errors.push(`Día ${day.n}: rango invertido.`);
          const l = lastByTrack[part.track];
          if (l !== undefined && a <= l) errors.push(`Día ${day.n}: se rompe el orden bíblico.`);
          lastByTrack[part.track] = z;
          for (let p = a; p <= z; p++) seen[p]++;
        });
      });
    });
    let dup = 0, miss = 0;
    const books = new Set(), chapters = new Set();
    for (let p = 0; p < F.size; p++) {
      if (seen[p] === 0) miss++;
      else { if (seen[p] > 1) dup++; books.add(F.B[p]); chapters.add(F.B[p] * 1000 + F.C[p]); }
    }
    if (dup) errors.push(`${dup} versículos repetidos.`);
    if (miss) errors.push(`${miss} versículos omitidos.`);
    const st = Bi.stats();
    if (books.size !== 66) errors.push(`Solo ${books.size} libros.`);
    if (chapters.size !== st.chapters) errors.push(`Solo ${chapters.size} capítulos de ${st.chapters}.`);
    return {
      ok: !errors.length, errors, days: plan.days.length, books: books.size, chapters: chapters.size,
      verses: F.size - miss, totalVerses: F.size, duplicates: dup, omissions: miss, ranges
    };
  }

  /** Progreso a partir de las lecturas marcadas: done = Set("dia.parte") */
  function progress(plan, done) {
    const F = Bi.flatIndex(), read = new Uint8Array(F.size);
    let partsDone = 0, daysDone = 0;
    plan.days.forEach(day => {
      let all = true;
      day.parts.forEach((part, pi) => {
        if (done.has(day.n + '.' + pi)) { partsDone++; part.ranges.forEach(([a, z]) => read.fill(1, a, z + 1)); }
        else all = false;
      });
      if (all) daysDone++;
    });
    let versesRead = 0, chaptersDone = 0, booksDone = 0, totalWithText = 0;
    const bookPct = [];
    for (let b = 0; b < 66; b++) {
      let bAll = true, bRead = 0, bTot = 0;
      for (let c = 1; c <= Bi.chapters(b); c++) {
        const s = F.chapStart[b][c - 1], n = Bi.verses(b, c);
        let cAll = true;
        for (let p = s; p < s + n; p++) {
          const has = !Bi.isEmpty(F.B[p], F.C[p], F.V[p]);
          if (has) { totalWithText++; bTot++; }
          if (read[p]) { if (has) { versesRead++; bRead++; } } else cAll = false;
        }
        if (cAll) chaptersDone++; else bAll = false;
      }
      if (bAll) booksDone++;
      bookPct.push(bTot ? bRead / bTot : 0);
    }
    return { partsDone, daysDone, versesRead, totalVerses: totalWithText, chaptersDone, booksDone, bookPct, pct: versesRead / totalWithText };
  }

  // ---- Fechas del plan (fechas locales en formato AAAA-MM-DD) ----
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parseIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const dayDiff = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  /** Número de día del plan correspondiente a una fecha (puede ser <1 o >365) */
  const dayNumber = (start, date) => dayDiff(parseIso(start), date || new Date()) + 1;
  const dateOf = (start, n) => { const d = parseIso(start); d.setDate(d.getDate() + n - 1); return d; };

  MB.Plan = { DAYS, TYPES, get, validate, progress, partPassages, partInfo, iso, parseIso, dayNumber, dateOf };
})(globalThis.MB);
