/* ============================================================
   MÓDULO: BASE DE DATOS BÍBLICA
   - Registro de versiones (permite añadir traducciones futuras)
   - Metadatos de libros (abreviaturas, testamento, género)
   - Acceso a capítulos y versículos, claves numéricas
   ============================================================ */
(function (MB) {
  'use strict';

  // Metadatos fijos del canon protestante de 66 libros (independientes de la traducción).
  // [abreviatura, alias extra separados por |, grupo]
  const META = [
    ['Gn', 'gen|gn|ge', 'Pentateuco'], ['Éx', 'ex|exo|exodo', 'Pentateuco'], ['Lv', 'lv|lev', 'Pentateuco'],
    ['Nm', 'nm|num', 'Pentateuco'], ['Dt', 'dt|deut', 'Pentateuco'],
    ['Jos', 'jos', 'Históricos'], ['Jue', 'jue|jc', 'Históricos'], ['Rt', 'rt|rut', 'Históricos'],
    ['1 S', '1s|1sa|1sam', 'Históricos'], ['2 S', '2s|2sa|2sam', 'Históricos'],
    ['1 R', '1r|1re|1rey', 'Históricos'], ['2 R', '2r|2re|2rey', 'Históricos'],
    ['1 Cr', '1cr|1cro', 'Históricos'], ['2 Cr', '2cr|2cro', 'Históricos'],
    ['Esd', 'esd', 'Históricos'], ['Neh', 'neh|ne', 'Históricos'], ['Est', 'est', 'Históricos'],
    ['Job', 'job|jb', 'Poéticos'], ['Sal', 'sal|sl|salmo|ps', 'Poéticos'], ['Pr', 'pr|prov|pro', 'Poéticos'],
    ['Ec', 'ec|ecl|ecles', 'Poéticos'], ['Cnt', 'cnt|cant|cantar|cantardeloscantares|cantaresdesalomon', 'Poéticos'],
    ['Is', 'is|isa', 'Profetas mayores'], ['Jer', 'jer|jr', 'Profetas mayores'], ['Lm', 'lm|lam', 'Profetas mayores'],
    ['Ez', 'ez|eze', 'Profetas mayores'], ['Dn', 'dn|dan', 'Profetas mayores'],
    ['Os', 'os', 'Profetas menores'], ['Jl', 'jl', 'Profetas menores'], ['Am', 'am', 'Profetas menores'],
    ['Abd', 'abd', 'Profetas menores'], ['Jon', 'jon', 'Profetas menores'], ['Mi', 'mi|miq', 'Profetas menores'],
    ['Nah', 'nah|nahum', 'Profetas menores'], ['Hab', 'hab', 'Profetas menores'], ['Sof', 'sof', 'Profetas menores'],
    ['Hag', 'hag', 'Profetas menores'], ['Zac', 'zac', 'Profetas menores'], ['Mal', 'mal', 'Profetas menores'],
    ['Mt', 'mt|mat', 'Evangelios'], ['Mr', 'mr|mc|mar', 'Evangelios'], ['Lc', 'lc|luc', 'Evangelios'],
    ['Jn', 'jn|juan', 'Evangelios'], ['Hch', 'hch|hech|hechosdelosapostoles', 'Historia de la Iglesia'],
    ['Ro', 'ro|rom', 'Epístolas paulinas'], ['1 Co', '1co|1cor', 'Epístolas paulinas'], ['2 Co', '2co|2cor', 'Epístolas paulinas'],
    ['Gá', 'ga|gal', 'Epístolas paulinas'], ['Ef', 'ef|efe', 'Epístolas paulinas'], ['Fil', 'fil|flp', 'Epístolas paulinas'],
    ['Col', 'col', 'Epístolas paulinas'], ['1 Ts', '1ts|1tes', 'Epístolas paulinas'], ['2 Ts', '2ts|2tes', 'Epístolas paulinas'],
    ['1 Ti', '1ti|1tim', 'Epístolas paulinas'], ['2 Ti', '2ti|2tim', 'Epístolas paulinas'], ['Tit', 'tit', 'Epístolas paulinas'],
    ['Flm', 'flm|filem', 'Epístolas paulinas'], ['He', 'he|heb', 'Epístolas generales'], ['Stg', 'stg|sant|stgo', 'Epístolas generales'],
    ['1 P', '1p|1pe|1ped', 'Epístolas generales'], ['2 P', '2p|2pe|2ped', 'Epístolas generales'],
    ['1 Jn', '1jn|1juan', 'Epístolas generales'], ['2 Jn', '2jn|2juan', 'Epístolas generales'], ['3 Jn', '3jn|3juan', 'Epístolas generales'],
    ['Jud', 'jud', 'Epístolas generales'], ['Ap', 'ap|apoc|rev|revelacion', 'Profecía']
  ];

  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const versions = {};
  let cur = null;          // versión activa
  let flat = null;         // índice plano de posiciones de versículo (caché por versión)

  /** Registra una traducción. data = {books:[66 nombres], text:[libro][capítulo][versículo], xr?:{}} */
  function registerVersion(id, info) {
    if (!info || !Array.isArray(info.books) || info.books.length !== 66 || !Array.isArray(info.text) || info.text.length !== 66)
      throw new Error('Versión bíblica no válida: ' + id);
    versions[id] = Object.assign({ id }, info);
    if (!cur) use(id);
  }
  function use(id) {
    if (!versions[id]) return false;
    cur = versions[id];
    flat = null;
    return true;
  }
  const v = () => cur;

  // ---- Acceso básico (b = índice de libro 0..65, c y v desde 1) ----
  const bookCount = () => 66;
  const name = b => cur.books[b];
  const abbr = b => META[b][0];
  const group = b => META[b][2];
  const testament = b => (b < 39 ? 'AT' : 'NT');
  const chapters = b => cur.text[b].length;
  const verses = (b, c) => (cur.text[b][c - 1] || []).length;
  const text = (b, c, vv) => {
    const ch = cur.text[b] && cur.text[b][c - 1];
    return ch ? ch[vv - 1] : undefined;
  };
  const exists = (b, c, vv) => b >= 0 && b < 66 && c >= 1 && c <= chapters(b) && (vv === undefined || (vv >= 1 && vv <= verses(b, c)));
  /** Algunas posiciones de la numeración están vacías: su contenido aparece en el versículo vecino
      (diferencias de versificación de la RV 1909). */
  const isEmpty = (b, c, vv) => !String(text(b, c, vv) || '').trim();

  // Clave numérica compatible con la base de referencias cruzadas: b*1e6 + c*1e3 + v
  const key = (b, c, vv) => b * 1e6 + c * 1e3 + (vv || 0);
  const dec = k => [Math.floor(k / 1e6), Math.floor((k % 1e6) / 1e3), k % 1e3];

  /** Índice plano: cada posición de versículo en orden canónico. */
  function flatIndex() {
    if (flat) return flat;
    const B = [], C = [], V = [], chapStart = [], bookStart = [];
    let i = 0;
    for (let b = 0; b < 66; b++) {
      bookStart.push(i);
      const cs = [];
      for (let c = 1; c <= chapters(b); c++) {
        cs.push(i);
        const n = verses(b, c);
        for (let vv = 1; vv <= n; vv++) { B.push(b); C.push(c); V.push(vv); i++; }
      }
      chapStart.push(cs);
    }
    bookStart.push(i);
    flat = { B: Int8Array.from(B), C: Int16Array.from(C), V: Int16Array.from(V), size: i, chapStart, bookStart };
    return flat;
  }
  /** Posición plana (0..N-1) de un versículo. */
  function pos(b, c, vv) { const f = flatIndex(); return f.chapStart[b][c - 1] + (vv - 1); }
  function at(p) { const f = flatIndex(); return [f.B[p], f.C[p], f.V[p]]; }

  /** Recorre todos los versículos de un pasaje {s:[b,c,v], e:[b,c,v]} */
  function* walk(p) {
    const a = pos(...p.s), z = pos(...p.e);
    for (let i = a; i <= z; i++) yield at(i);
  }
  function passageVerses(p) { return Array.from(walk(p)); }

  function stats() {
    let ch = 0, vs = 0, empty = 0;
    for (let b = 0; b < 66; b++) for (let c = 1; c <= chapters(b); c++) {
      ch++; const n = verses(b, c); vs += n;
      for (let vv = 1; vv <= n; vv++) if (isEmpty(b, c, vv)) empty++;
    }
    return { books: 66, chapters: ch, verses: vs, empty, withText: vs - empty };
  }

  MB.Bible = {
    META, norm, registerVersion, use, version: v, versions: () => Object.values(versions),
    bookCount, name, abbr, group, testament, chapters, verses, text, exists, isEmpty,
    key, dec, flatIndex, pos, at, walk, passageVerses, stats
  };
})(globalThis.MB = globalThis.MB || {});
