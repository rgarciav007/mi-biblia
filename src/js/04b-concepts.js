/* ============================================================
   MÓDULO: BÚSQUEDA POR SIGNIFICADO
   Cuando una palabra no aparece (o aparece poco) en la RV 1909,
   se buscan palabras relacionadas:
   1. Diccionario de conceptos: palabras actuales → vocabulario
      bíblico (p. ej. «enojo» → ira, enojo, furor, saña, cólera…).
      «*» = cualquier palabra que empiece así; sin «*» = palabra exacta.
   2. Palabras parecidas: corrige errores de escritura comparando con
      el vocabulario real de la Biblia (distancia de edición).
   3. Temas del catálogo relacionados.
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible;
  // [palabras que activan el concepto], [términos de búsqueda], tema relacionado
  const C = [
    ['Enojo e ira', 'enojo enojado enojada enojarse enojar enfado enfadado enojon coraje rabia colera ira molestia molesto irritado furia bronca', 'ira iras enoj* furor cólera indign* aira* furi*', 'paciencia'],
    ['Tristeza', 'tristeza triste depresion deprimido deprimida llanto llorar melancolia pena desanimo desanimado', 'trist* llor* lágrima* angusti* aflic* gemi* gemido* dolor* congoj* abat*', 'consuelo'],
    ['Miedo y temor', 'miedo temor susto panico terror asustado miedoso fobia', 'temor teme* temí* temer* temie* mied* espant* pavor terror* desmay*', 'confianza'],
    ['Ansiedad y preocupación', 'ansiedad ansioso ansiosa preocupacion preocupado estres estresado nervios nervioso inquietud angustia afan', 'afan* congoj* solicitud cuidado* turb* inquiet* angusti*', 'ansiedad'],
    ['Soledad', 'soledad solo sola abandonado abandono aislado desamparado', 'solo sola desampar* olvid* huérfano* viuda*', 'consuelo'],
    ['Perdón', 'perdon perdonar disculpa disculpar reconciliacion reconciliar arrepentimiento arrepentirse', 'perdon* remisión reconcili* arrepent* misericord*', 'perdon'],
    ['Amor', 'amor cariño querer amar afecto ternura', 'amor amar ama amad* amó amaba* amas amamos caridad querid* misericord*', 'amor'],
    ['Odio y rencor', 'odio rencor resentimiento venganza vengarse aborrecer', 'aborrec* odi* rencor veng* malicia', 'perdon'],
    ['Envidia y celos', 'envidia celos celoso envidioso codicia codiciar', 'envidi* celo* codici*', ''],
    ['Orgullo y humildad', 'orgullo orgulloso soberbia vanidad arrogancia humildad humilde ego', 'soberbi* altiv* humild* humill* vanidad jactan* arrogan*', ''],
    ['Mentira y verdad', 'mentira mentir mentiroso engaño engañar falsedad honestidad honesto verdad sinceridad', 'mentir* mentira* engañ* falso* verdad* fiel* lisonj*', ''],
    ['Fe y confianza', 'fe creer confianza confiar seguridad', 'fe cree* creer* creí* creyó crey* confi*', 'fe'],
    ['Esperanza', 'esperanza esperar ilusion optimismo futuro', 'esperanza esper* aguard*', 'esperanza'],
    ['Paz y calma', 'paz calma tranquilidad sosiego serenidad descanso reposo relajarse', 'paz reposo repos* descans* sosieg* quiet*', 'paz'],
    ['Alegría', 'alegria feliz felicidad contento gozo celebrar animo', 'gozo goz* alegr* regocij* contentamiento bienaventurad*', 'gozo'],
    ['Gratitud', 'gratitud agradecer agradecimiento gracias', 'gracias alab* bendec* bendig*', 'gratitud'],
    ['Oración', 'oracion orar rezar pedir suplica plegaria clamor', 'orad orar ora oró oración* oraba* ruego rog* suplic* clam* invoc*', 'oracion'],
    ['Sabiduría', 'sabiduria sabio inteligencia consejo decision decidir discernimiento conocimiento', 'sabidur* sabio* inteligen* entendim* prudencia consejo*', 'sabiduria'],
    ['Fortaleza y valentía', 'fuerza fortaleza valor valentia coraje animo debilidad cansancio cansado agotado', 'fortal* fuerza* esfuerz* valient* cansad* flaqueza', 'fortaleza'],
    ['Paciencia', 'paciencia paciente esperar calma tolerancia', 'pacien* sufrid* espera* longanimidad toleranc*', 'paciencia'],
    ['Salud y sanidad', 'salud enfermedad enfermo enferma sanar sanidad sanacion curar cura medico dolor hospital', 'sana* sanar* sanó sanidad sane* enferm* cura* curó médico* dolencia* llaga*', ''],
    ['Muerte y duelo', 'muerte morir duelo luto fallecimiento difunto funeral perdida', 'muert* muer* sepul* llant* resurrec* duelo luto', 'consuelo'],
    ['Vida eterna y cielo', 'cielo paraiso eternidad vida eterna salvacion', 'cielo* eterna* paraíso resurrec* salva*', 'salvacion'],
    ['Pecado y tentación', 'pecado pecar tentacion tentar vicio adiccion culpa', 'pecad* tentac* tent* iniquidad* culpa* transgres*', 'perdon'],
    ['Familia', 'familia hogar casa parientes', 'casa familia* padre* madre* hijo* herman*', 'familia'],
    ['Matrimonio', 'matrimonio esposo esposa casarse boda marido pareja novio novia', 'matrimonio marido* mujer* esposa* despos* bodas', 'matrimonio'],
    ['Hijos y crianza', 'hijos niños niño crianza criar educar padres', 'hijo* niño* muchach* instru* enseñ* castig*', 'familia'],
    ['Amistad', 'amistad amigo amigos compañero', 'amig* compañer* prójimo', ''],
    ['Trabajo', 'trabajo trabajar empleo oficio esfuerzo pereza perezoso flojo', 'trabaj* obra* labor* perez* negligente* diligen*', ''],
    ['Dinero y riqueza', 'dinero riqueza rico pobreza pobre deuda deudas ahorro prosperidad economia', 'rique* rico* pobre* plata oro dinero* deud* prest* tesor*', ''],
    ['Generosidad', 'generosidad dar donar ofrenda diezmo caridad ayudar', 'dar dad dádiva* ofrend* diezm* limosna* liberal*', ''],
    ['Justicia', 'justicia injusticia juicio juez ley derechos', 'justici* justo* juicio* juez* derecho* equidad', ''],
    ['Obediencia', 'obediencia obedecer mandamiento mandamientos rebeldia', 'obedec* obedien* mandamient* rebel*', ''],
    ['Humildad y servicio', 'servir servicio servidor ayudar humildad', 'serv* sierv* ministr*', ''],
    ['Guía y dirección', 'direccion guia camino rumbo proposito destino plan voluntad', 'camino* sendero* sendas guiar* encamin* voluntad', 'guia'],
    ['Protección', 'proteccion proteger refugio amparo cuidado seguridad peligro', 'ampar* refugio* escudo* guard* defens* libra* libró librar*', 'confianza'],
    ['Provisión', 'provision necesidad sustento comida pan hambre', 'pan sustent* proveer* hambre* necesidad*', 'confianza'],
    ['Consuelo', 'consuelo consolar animar alivio', 'consol* consuel* alivi* confort*', 'consuelo'],
    ['Juventud', 'juventud joven jovenes adolescente', 'joven* juventud mancebo* mozo*', ''],
    ['Vejez', 'vejez anciano ancianos abuelo abuela viejo', 'vejez anciano* viej* canas', ''],
    ['Palabras y lengua', 'chisme chismes hablar lengua palabras critica murmurar insulto', 'lengua* labio* murmur* palabra* chism* maldec*', ''],
    ['Fidelidad', 'fidelidad fiel lealtad leal infidelidad traicion', 'fiel* fidelidad leal* adulter* traici*', ''],
    ['Sexualidad y pureza', 'pureza sexo sexual castidad lujuria tentacion', 'pureza limpi* castid* fornicac* lascivia* concupiscen*', ''],
    ['Alcohol y vicios', 'alcohol borrachera borracho vino vicio adiccion drogas', 'vino embriag* borrach* sidra', ''],
    ['Gobierno y autoridades', 'gobierno autoridad autoridades rey politica presidente', 'autoridad* potestad* rey reyes gobern* príncipe*', ''],
    ['Naturaleza y creación', 'naturaleza creacion universo mundo animales planeta', 'creación crió tierra cielos mar mares animal* bestia*', ''],
    ['Espíritu Santo', 'espiritu santo dones carismas', 'espíritu', ''],
    ['Jesús', 'jesus cristo mesias salvador', 'jesús cristo* mesías salvador', 'salvacion'],
    ['Gracia y misericordia', 'gracia misericordia compasion bondad clemencia', 'gracia misericord* clemen* piedad compasi* benign*', ''],
    ['Iglesia y comunidad', 'iglesia comunidad congregacion hermanos fieles', 'iglesia* congregac* herman* santos', ''],
    ['Alabanza y adoración', 'alabanza adoracion adorar cantar musica', 'alab* adora* adoró cántico* cantad* salmo* gloria*', 'gratitud'],
    ['Ayuno', 'ayuno ayunar', 'ayun*', ''],
    ['Bautismo', 'bautismo bautizar', 'bautiz* bautism*', ''],
    ['Arrepentimiento', 'arrepentimiento conversion cambiar convertirse', 'arrepent* convert* convirt*', 'perdon'],
    ['Persecución y sufrimiento', 'sufrimiento sufrir persecucion problemas dificultades prueba pruebas crisis', 'tribulac* aflicc* persec* prueba* padec* angusti*', 'paciencia'],
    ['Victoria', 'victoria exito triunfo ganar vencer', 'victoria venc* triunf*', 'fortaleza'],
    ['Bendición', 'bendicion bendecir prosperidad', 'bendic* bendec* bendit* prosper*', ''],
    ['Diezmo y ofrenda', 'diezmo diezmos ofrenda ofrendas', 'diezm* ofrend* primicia*', ''],
    ['Ángeles', 'angel angeles', 'ángel*', ''],
    ['Fin de los tiempos', 'apocalipsis fin del mundo segunda venida juicio final', 'venida postrer* juicio fin', '']
  ];
  const norm = Bi.norm;
  let IDXC = null;
  function index() {
    if (IDXC) return IDXC;
    IDXC = new Map();
    C.forEach(([name, keys, terms, topic]) => {
      const c = { name, terms: terms.split(/\s+/).filter(Boolean), topic };
      norm(keys).split(/\s+/).forEach(k => { if (!IDXC.has(k)) IDXC.set(k, []); IDXC.get(k).push(c); });
    });
    return IDXC;
  }
  // Raíz sencilla para comparar plurales y femeninos: enojada → enoj
  const stem = w => w.replace(/(amente|aciones|acion|mente|ados|adas|ado|ada|idos|idas|ido|ida|es|os|as|a|o|e|s)$/, '') || w;

  /** Conceptos que coinciden con la consulta (palabra exacta o misma raíz) */
  function concepts(q) {
    const I = index(), out = [];
    const ws = MB.Search.terms(q);
    const keys = [ws.join(' '), ...ws];
    for (const w of keys) {
      for (const [k, cs] of I) if (k === w || (w.length >= 4 && stem(k) === stem(w) && stem(w).length >= 3)) cs.forEach(c => { if (!out.includes(c)) out.push(c); });
    }
    return out;
  }

  // Vocabulario real del texto (para palabras parecidas)
  let VOC = null;
  function vocab() {
    if (VOC) return VOC;
    const m = new Map();
    for (const t of MB.Search.index()) for (const w of t.split(' ')) if (w.length > 2) m.set(w, (m.get(w) || 0) + 1);
    VOC = m; return VOC;
  }
  // Forma con acentos de cada palabra (para mostrarla tal como aparece en la Biblia)
  let ORIG = null;
  function pretty(w) {
    if (!ORIG) {
      ORIG = new Map();
      const F = Bi.flatIndex();
      for (let p = 0; p < F.size; p++) for (const t of (Bi.text(F.B[p], F.C[p], F.V[p]) || '').toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
        const k = norm(t); if (k && (!ORIG.has(k) || t === k)) ORIG.set(k, t);
      }
    }
    return ORIG.get(w) || w;
  }
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  /** Palabras de la Biblia parecidas a una palabra que no aparece */
  function similar(word, n = 6) {
    const w = norm(word), V = vocab();
    if (V.has(w) || w.length < 3) return [];
    const max = w.length <= 5 ? 1 : 2, out = [];
    for (const [v, f] of V) {
      if (v[0] !== w[0] && max < 2) continue;
      const d = lev(w, v, max);
      if (d <= max) out.push([v, d, f]);
      else if (w.length >= 5 && v.startsWith(stem(w)) && stem(w).length >= 4) out.push([v, max, f]);
    }
    return out.sort((a, b) => a[1] - b[1] || b[2] - a[2]).slice(0, n).map(x => x[0]);
  }

  /** Busca versículos con cualquiera de los términos («*» = empieza por) */
  function searchTerms(terms, opt = {}) {
    const I = MB.Search.index(), F = Bi.flatIndex();
    const needles = terms.map(t => { const n = norm(t); return n.endsWith('*') ? ' ' + n.slice(0, -1) : ' ' + n + ' '; });
    const lo = opt.testament === 'NT' ? F.bookStart[39] : 0, hi = opt.testament === 'AT' ? F.bookStart[39] : F.size;
    const res = [], hits = new Map();
    for (let p = lo; p < hi; p++) {
      let s = 0;
      for (const n of needles) if (I[p].includes(n)) s++;
      if (s) { res.push(p); hits.set(p, s); }
    }
    // Primero los versículos que reúnen más términos relacionados
    res.sort((a, b) => hits.get(b) - hits.get(a) || a - b);
    return res;
  }
  /** Palabras que hay que resaltar para una lista de términos */
  /** Resalta en el texto original solo palabras completas o inicios de palabra */
  function highlight(text, terms, escHtml) {
    const n = norm(text);
    if (n.length !== text.length) return escHtml(text);
    const marks = new Uint8Array(text.length), isL = ch => /[a-z0-9ñ]/.test(ch || '');
    for (const t of terms) {
      const nt = norm(t), pre = nt.endsWith('*'), w = pre ? nt.slice(0, -1) : nt;
      let i = -1;
      while ((i = n.indexOf(w, i + 1)) >= 0) {
        if (isL(n[i - 1])) continue;
        let e = i + w.length;
        if (pre) { while (isL(n[e])) e++; } else if (isL(n[e])) continue;
        marks.fill(1, i, e);
      }
    }
    let out = '', open = false;
    for (let i = 0; i < text.length; i++) {
      if (marks[i] && !open) { out += '<mark>'; open = true; }
      if (!marks[i] && open) { out += '</mark>'; open = false; }
      out += escHtml(text[i]);
    }
    return out + (open ? '</mark>' : '');
  }
  /** Palabra más frecuente del texto que corresponde a un término (para mostrarla en un botón) */
  function label(t) {
    const nt = norm(t), V = vocab();
    if (!nt.endsWith('*')) return V.has(nt) ? pretty(nt) : null;
    const pre = nt.slice(0, -1); let best = null, bf = 0;
    for (const [v, f] of V) if (v.startsWith(pre) && f > bf) { best = v; bf = f; }
    return best && pretty(best);
  }
  /** Todo lo relacionado con una consulta: conceptos, términos, temas y palabras parecidas */
  function expand(q) {
    const cs = concepts(q);
    const terms = [...new Set(cs.flatMap(c => c.terms))];
    const topics = [...new Set(cs.map(c => c.topic).filter(Boolean))];
    const ws = MB.Search.terms(q);
    const sim = ws.length === 1 ? similar(ws[0]).map(pretty) : [];
    const words = [...new Set(terms.map(label).filter(Boolean))].filter(w => !ws.includes(norm(w)));
    return { concepts: cs.map(c => c.name), terms, topics, similar: sim, words };
  }

  MB.Concepts = { concepts, similar, searchTerms, highlight, label, expand, list: () => C.map(c => c[0]) };
})(globalThis.MB);
