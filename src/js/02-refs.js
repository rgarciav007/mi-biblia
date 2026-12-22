/* ============================================================
   MÓDULO: REFERENCIAS Y PASAJES
   Un pasaje es { s:[b,c,v], e:[b,c,v] } (inclusive, orden canónico).
   - parse("Juan 3:16-21"), parse("Sal 23"), parse("Rut 4:10-1 Samuel 2:5")
   - format(pasaje) → "Juan 3:16-21"
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible;
  let LOOKUP = null;

  function bookKey(s) {
    let k = Bi.norm(s).trim().replace(/\.$/, '');
    k = k.replace(/^(iii|ii|i)\s+/, (_, r) => r.length + ' ');
    k = k.replace(/^(primer[ao]?|primero)\s*(de\s+)?/, '1').replace(/^segund[ao]\s*(de\s+)?/, '2').replace(/^tercer[ao]?\s*(de\s+)?/, '3');
    k = k.replace(/[\s.]+/g, '');
    return k.replace(/^([123])(?:r[ao]|d[ao]|[ao])(?=[a-z])(?!mos|pocal)/, '$1');
  }
  function buildLookup() {
    LOOKUP = { exact: new Map(), names: [] };
    for (let b = 0; b < 66; b++) {
      const full = bookKey(Bi.name(b));
      LOOKUP.exact.set(full, b);
      LOOKUP.names.push(full);
      LOOKUP.exact.set(bookKey(Bi.abbr(b)), b);
      Bi.META[b][1].split('|').forEach(a => { if (!LOOKUP.exact.has(a)) LOOKUP.exact.set(a, b); });
    }
    // Formas singulares/alternativas frecuentes
    [['salmo', 18], ['proverbio', 19], ['cantar', 21], ['lamentacion', 24], ['hecho', 43], ['apocalipsi', 65]]
      .forEach(([k, b]) => LOOKUP.exact.set(k, b));
  }
  /** Devuelve índice de libro o -1 */
  function findBook(s) {
    if (!LOOKUP) buildLookup();
    const k = bookKey(s);
    if (!k) return -1;
    if (LOOKUP.exact.has(k)) return LOOKUP.exact.get(k);
    const minLen = /^\d/.test(k) ? 3 : 3;
    if (k.length < minLen) return -1;
    return LOOKUP.names.findIndex(n => n.startsWith(k));
  }

  const make = (b, c, v1, c2, v2) => {
    c2 = c2 || c;
    return { s: [b, c, v1 || 1], e: [b, c2, v2 || Bi.verses(b, c2)] };
  };
  const chapter = (b, c) => make(b, c);
  const verse = (b, c, v) => ({ s: [b, c, v], e: [b, c, v] });
  const fromKeys = (a, z) => ({ s: Bi.dec(a), e: Bi.dec(z) });

  const NUM = '(\\d+)(?:\\s*[:.,]\\s*(\\d+))?';
  /** Interpreta una cita. Devuelve pasaje, {err} o null si no parece una cita. */
  function parse(input) {
    if (!input) return null;
    let s = Bi.norm(input).replace(/[\u2010-\u2015]/g, '-').replace(/\s+/g, ' ').trim();
    const m = s.match(/^((?:[123]|i{1,3}|primer[ao]?|segund[ao]|tercer[ao]?|[123](?:r[ao]|d[ao]|[ao]))?\s*(?:de\s+)?[a-zñ][a-zñ .]*?)\.?\s*(\d.*)?$/);
    if (!m) return null;
    const b = findBook(m[1]);
    if (b < 0) return null;
    const rest = (m[2] || '').trim();
    if (!rest) return chapter(b, 1);
    const parts = rest.split(/\s*-\s*/);
    if (parts.length > 2) return { err: 'La cita tiene demasiados guiones.' };
    const L = parts[0].match(new RegExp('^' + NUM + '$'));
    if (!L) return null;
    const c = +L[1], v1 = L[2] ? +L[2] : 0;
    if (c < 1 || c > Bi.chapters(b)) return { err: `${Bi.name(b)} tiene ${Bi.chapters(b)} capítulos.` };
    if (v1 && (v1 < 1 || v1 > Bi.verses(b, c))) return { err: `${Bi.name(b)} ${c} tiene ${Bi.verses(b, c)} versículos.` };
    if (parts.length === 1) return v1 ? verse(b, c, v1) : chapter(b, c);

    // Lado derecho del rango: puede llevar otro libro
    let r = parts[1], b2 = b;
    const rb = r.match(/^((?:[123]\s?)?[a-zñ][a-zñ .]*?)\.?\s*(\d.*)$/);
    if (rb) { b2 = findBook(rb[1]); if (b2 < 0) return { err: 'No reconozco el libro final del rango.' }; r = rb[2]; }
    const R = r.match(new RegExp('^' + NUM + '$'));
    if (!R) return { err: 'Rango no válido.' };
    let c2, v2;
    if (b2 !== b) {
      c2 = +R[1]; v2 = R[2] ? +R[2] : 0;
      if (c2 < 1 || c2 > Bi.chapters(b2)) return { err: `${Bi.name(b2)} tiene ${Bi.chapters(b2)} capítulos.` };
      const s0 = [b, c, v1 || 1], e0 = [b2, c2, v2 ? Math.min(v2, Bi.verses(b2, c2)) : Bi.verses(b2, c2)];
      if (b2 < b) return { err: 'El rango termina antes de empezar.' };
      return { s: s0, e: e0 };
    }
    if (R[2]) { c2 = +R[1]; v2 = +R[2]; }            // 3:16-4:2
    else if (v1) { c2 = c; v2 = +R[1]; }             // 3:16-21
    else { c2 = +R[1]; v2 = 0; }                      // 3-5 (capítulos)
    if (c2 < c || c2 > Bi.chapters(b)) return { err: 'Rango de capítulos no válido.' };
    v2 = v2 ? Math.min(v2, Bi.verses(b, c2)) : Bi.verses(b, c2);
    if (c2 === c && v1 && v2 < v1) return { err: 'El versículo final es menor que el inicial.' };
    return { s: [b, c, v1 || 1], e: [b, c2, v2] };
  }

  const fullCh = (b, c, v) => v === Bi.verses(b, c);
  /** Texto legible de un pasaje */
  function format(p, opt) {
    const dash = (opt && opt.dash) || '-';
    const [b, c, v] = p.s, [b2, c2, v2] = p.e;
    const wholeStart = v === 1, wholeEnd = fullCh(b2, c2, v2);
    if (b === b2) {
      const N = Bi.name(b);
      if (wholeStart && wholeEnd) return c === c2 ? `${N} ${c}` : `${N} ${c}${dash}${c2}`;
      if (c === c2) return v === v2 ? `${N} ${c}:${v}` : `${N} ${c}:${v}${dash}${v2}`;
      return `${N} ${c}:${v}${dash}${c2}:${v2}`;
    }
    const a = `${Bi.name(b)} ${c}${wholeStart && wholeEnd ? '' : ':' + v}`;
    const z = `${Bi.name(b2)} ${c2}${wholeStart && wholeEnd ? '' : ':' + v2}`;
    return `${a} ${dash} ${z}`;
  }
  const fmtVerse = (b, c, v) => `${Bi.name(b)} ${c}:${v}`;
  /** Formatea una lista de versículos sueltos del mismo capítulo: "Juan 3:16-18, 20" */
  function formatList(keys) {
    if (!keys.length) return '';
    const vs = keys.map(Bi.dec).sort((x, y) => Bi.key(...x) - Bi.key(...y));
    const groups = [];
    for (const k of vs) {
      const g = groups[groups.length - 1];
      if (g && g.b === k[0] && g.c === k[1] && g.z === k[2] - 1) g.z = k[2];
      else groups.push({ b: k[0], c: k[1], a: k[2], z: k[2] });
    }
    let out = '', lb = -1, lc = -1;
    for (const g of groups) {
      const r = g.a === g.z ? '' + g.a : g.a + '-' + g.z;
      if (g.b === lb && g.c === lc) out += ', ' + r;
      else out += (out ? '; ' : '') + `${Bi.name(g.b)} ${g.c}:${r}`;
      lb = g.b; lc = g.c;
    }
    return out;
  }
  const count = p => Bi.pos(...p.e) - Bi.pos(...p.s) + 1;
  const isChapter = p => p.s[0] === p.e[0] && p.s[1] === p.e[1] && p.s[2] === 1 && fullCh(...p.e);
  const same = (a, b) => a && b && a.s.join() === b.s.join() && a.e.join() === b.e.join();
  const contains = (p, b, c, v) => { const x = Bi.pos(b, c, v); return x >= Bi.pos(...p.s) && x <= Bi.pos(...p.e); };

  MB.Refs = { findBook, parse, format, fmtVerse, formatList, make, chapter, verse, fromKeys, count, isChapter, same, contains };
})(globalThis.MB);
