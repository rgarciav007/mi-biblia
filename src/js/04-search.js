/* ============================================================
   MÓDULO: MOTOR DE BÚSQUEDA
   Búsqueda por palabras (sin distinguir acentos ni mayúsculas):
   - mode 'all'   : contiene todas las palabras (cualquier orden)
   - mode 'phrase': frase exacta
   - mode 'any'   : al menos una palabra
   - whole        : solo palabras completas
   Filtros por testamento y libro; orden canónico o por relevancia.
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible;
  let IDX = null, IDXver = null;

  function index() {
    if (IDX && IDXver === Bi.version().id) return IDX;
    const f = Bi.flatIndex(), arr = new Array(f.size);
    for (let p = 0; p < f.size; p++) arr[p] = ' ' + Bi.norm(Bi.text(f.B[p], f.C[p], f.V[p]) || '').replace(/[^a-z0-9ñ]+/g, ' ') + ' ';
    IDX = arr; IDXver = Bi.version().id;
    return IDX;
  }
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const STOP = new Set('a al de del el la las los lo y e o u en por para con que se su sus un una no ni mi tu le les me te nos'.split(' '));

  function terms(q) {
    return Bi.norm(q).replace(/[^a-z0-9ñ ]+/g, ' ').split(/\s+/).filter(Boolean);
  }

  /** @returns {results:[pos], total, perBook:{b:n}, terms} */
  function search(q, opt = {}) {
    const mode = opt.mode || 'all', whole = !!opt.whole;
    let ws = terms(q);
    if (mode !== 'phrase' && ws.length > 1) { const f = ws.filter(w => !STOP.has(w)); if (f.length) ws = f; }
    if (!ws.length) return { results: [], total: 0, perBook: {}, terms: [] };
    const I = index(), F = Bi.flatIndex();
    const wb = whole ? ' ' : '';
    const needles = mode === 'phrase' ? [wb + ws.join(' ') + wb] : ws.map(w => wb + w + wb);
    const res = [], perBook = {};
    const lo = opt.testament === 'NT' ? F.bookStart[39] : 0;
    const hi = opt.testament === 'AT' ? F.bookStart[39] : F.size;
    for (let p = lo; p < hi; p++) {
      const t = I[p];
      let ok;
      if (mode === 'any') ok = needles.some(n => t.includes(n));
      else ok = needles.every(n => t.includes(n));
      if (!ok) continue;
      const b = F.B[p];
      perBook[b] = (perBook[b] || 0) + 1;
      if (opt.book !== undefined && opt.book !== '' && opt.book !== null && +opt.book !== b) continue;
      res.push(p);
    }
    if (opt.sort === 'relevance') {
      const score = p => {
        const t = I[p]; let s = 0;
        for (const w of ws) { const m = t.match(new RegExp(esc(w), 'g')); s += m ? m.length * 10 : 0; if (t.includes(' ' + w + ' ')) s += 15; }
        if (t.includes(ws.join(' '))) s += 25;
        return s - t.length / 60;
      };
      const sc = new Map(res.map(p => [p, score(p)]));
      res.sort((a, b) => sc.get(b) - sc.get(a) || a - b);
    }
    return { results: res, total: res.length, perBook, terms: ws, phrase: mode === 'phrase' ? ws.join(' ') : null };
  }

  /** Marca coincidencias en el texto original (respeta acentos) devolviendo HTML seguro */
  function highlight(text, ws, escHtml) {
    if (!ws || !ws.length) return escHtml(text);
    const n = Bi.norm(text); // misma longitud que text en la mayoría de los casos (NFD+filtro mantiene 1:1 para letras latinas)
    if (n.length !== text.length) return escHtml(text);
    const marks = new Uint8Array(text.length);
    for (const w of ws) { let i = -1; while ((i = n.indexOf(w, i + 1)) >= 0) marks.fill(1, i, i + w.length); }
    let out = '', open = false;
    for (let i = 0; i < text.length; i++) {
      if (marks[i] && !open) { out += '<mark>'; open = true; }
      if (!marks[i] && open) { out += '</mark>'; open = false; }
      out += escHtml(text[i]);
    }
    return out + (open ? '</mark>' : '');
  }

  MB.Search = { search, highlight, index, terms };
})(globalThis.MB);
