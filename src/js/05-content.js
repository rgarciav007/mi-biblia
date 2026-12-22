/* ============================================================
   MÓDULO: CONTENIDO EDITORIAL
   - Temas: selección curada de citas (relación temática, NO forma
     parte de la base de referencias cruzadas).
   - Versículo del día: pasajes de uno o varios versículos.
   - Reflexiones breves para el saludo.
   Todas las citas se validan contra la base de datos al cargar.
   ============================================================ */
(function (MB) {
  'use strict';
  const TOPICS = [
    { id: 'amor', name: 'Amor', icon: 'heart', color: 'rose',
      refs: '1 Corintios 13:4-7; Juan 3:16; 1 Juan 4:7-8; 1 Juan 4:18-19; Romanos 5:8; Romanos 8:38-39; Juan 15:12-13; Mateo 22:37-39; Colosenses 3:14; 1 Pedro 4:8; Jeremías 31:3' },
    { id: 'fe', name: 'Fe', icon: 'spark', color: 'blue',
      refs: 'Hebreos 11:1; Hebreos 11:6; Romanos 10:17; Efesios 2:8-9; Marcos 11:22-24; Santiago 2:17; 2 Corintios 5:7; Mateo 17:20; Gálatas 2:20; Romanos 1:17; 1 Juan 5:4' },
    { id: 'familia', name: 'Familia', icon: 'home', color: 'amber',
      refs: 'Josué 24:15; Efesios 6:1-4; Proverbios 22:6; Salmos 127:3-5; Colosenses 3:20-21; Deuteronomio 6:6-7; Éxodo 20:12; Salmos 128:1-4; Hechos 16:31; 1 Timoteo 5:8' },
    { id: 'matrimonio', name: 'Matrimonio', icon: 'rings', color: 'violet',
      refs: 'Génesis 2:24; Efesios 5:25; Efesios 5:33; Proverbios 18:22; Eclesiastés 4:9-12; Hebreos 13:4; Mateo 19:5-6; Colosenses 3:18-19; 1 Pedro 3:7; Proverbios 31:10-12; Cantares 8:7' },
    { id: 'oracion', name: 'Oración', icon: 'hands', color: 'teal',
      refs: 'Filipenses 4:6-7; Mateo 6:6; Mateo 6:9-13; 1 Tesalonicenses 5:17; Jeremías 33:3; Mateo 7:7-8; Santiago 5:16; 1 Juan 5:14; Romanos 8:26; Marcos 11:24; Salmos 145:18' },
    { id: 'perdon', name: 'Perdón', icon: 'dove', color: 'green',
      refs: '1 Juan 1:9; Efesios 4:32; Colosenses 3:13; Mateo 6:14-15; Salmos 103:12; Isaías 1:18; Miqueas 7:18-19; Lucas 6:37; Mateo 18:21-22; Salmos 32:1-2; Hechos 3:19' },
    { id: 'sabiduria', name: 'Sabiduría', icon: 'lamp', color: 'amber',
      refs: 'Santiago 1:5; Proverbios 1:7; Proverbios 3:5-6; Proverbios 9:10; Proverbios 2:6; Salmos 90:12; Colosenses 3:16; Proverbios 4:7; Santiago 3:17; Eclesiastés 12:13' },
    { id: 'fortaleza', name: 'Fortaleza', icon: 'mountain', color: 'blue',
      refs: 'Isaías 40:29-31; Filipenses 4:13; Josué 1:9; Salmos 46:1; Isaías 41:10; 2 Corintios 12:9-10; Salmos 18:1-2; Nehemías 8:10; Efesios 6:10; Salmos 73:26; Habacuc 3:19' },
    { id: 'paciencia', name: 'Paciencia', icon: 'hourglass', color: 'teal',
      refs: 'Santiago 1:2-4; Romanos 12:12; Gálatas 6:9; Salmos 37:7; Eclesiastés 7:8; Romanos 5:3-4; Hebreos 10:36; Santiago 5:7-8; Lamentaciones 3:25-26; Salmos 40:1; Colosenses 1:11' },
    { id: 'gratitud', name: 'Gratitud', icon: 'sun', color: 'amber',
      refs: '1 Tesalonicenses 5:18; Salmos 100:4-5; Salmos 107:1; Colosenses 3:17; Salmos 103:1-2; Efesios 5:20; Salmos 136:1; 2 Corintios 9:15; Colosenses 2:6-7; Salmos 118:24' },
    { id: 'salvacion', name: 'Salvación', icon: 'cross', color: 'rose',
      refs: 'Juan 3:16; Romanos 10:9-10; Efesios 2:8-9; Hechos 4:12; Juan 14:6; Romanos 6:23; Tito 3:5; Juan 1:12; 2 Corintios 5:17; Romanos 5:1; Juan 5:24; 1 Timoteo 2:5' },
    { id: 'esperanza', name: 'Esperanza', icon: 'sunrise', color: 'violet',
      refs: 'Romanos 15:13; Jeremías 29:11; Lamentaciones 3:21-23; Hebreos 6:19; Romanos 8:24-25; Salmos 42:11; 1 Pedro 1:3; Romanos 5:5; Salmos 62:5; Proverbios 23:18' },
    { id: 'paz', name: 'Paz', icon: 'leaf', color: 'green',
      refs: 'Juan 14:27; Filipenses 4:7; Isaías 26:3; Juan 16:33; Números 6:24-26; Salmos 4:8; Colosenses 3:15; Mateo 5:9; Romanos 12:18; 2 Tesalonicenses 3:16; Salmos 29:11' },
    { id: 'confianza', name: 'Confianza en Dios', icon: 'shield', color: 'blue',
      refs: 'Proverbios 3:5-6; Salmos 37:5; Salmos 56:3-4; Isaías 26:4; Salmos 9:10; Jeremías 17:7-8; Salmos 20:7; Salmos 91:1-2; Nahúm 1:7; Salmos 125:1; Romanos 8:28; Mateo 6:33-34' },
    { id: 'consuelo', name: 'Consuelo', icon: 'hand-heart', color: 'rose',
      refs: 'Mateo 11:28-30; 2 Corintios 1:3-4; Salmos 34:18; Salmos 23:4; Apocalipsis 21:4; Isaías 66:13; Salmos 147:3; Juan 14:1-3; Mateo 5:4; Salmos 30:5' },
    { id: 'ansiedad', name: 'Ansiedad y preocupación', icon: 'wind', color: 'teal',
      refs: '1 Pedro 5:7; Filipenses 4:6-7; Mateo 6:25-34; Salmos 55:22; Isaías 41:13; Salmos 94:19; Juan 14:1; Salmos 61:2' },
    { id: 'gozo', name: 'Gozo', icon: 'smile', color: 'amber',
      refs: 'Nehemías 8:10; Salmos 16:11; Filipenses 4:4; Juan 15:11; Salmos 126:3; Salmos 30:11; Gálatas 5:22-23; 1 Pedro 1:8; Romanos 14:17; Habacuc 3:17-18' },
    { id: 'guia', name: 'Dirección de Dios', icon: 'compass', color: 'violet',
      refs: 'Salmos 32:8; Proverbios 16:9; Salmos 119:105; Isaías 30:21; Proverbios 3:6; Salmos 37:23; Jeremías 10:23; Salmos 25:4-5; Isaías 58:11; Juan 16:13' }
  ];

  // Versículos del día: pasajes completos (algunos de varios versículos para conservar el sentido)
  const VOTD = (
    'Salmos 23:1-3; Juan 3:16-17; Filipenses 4:6-7; Isaías 40:31; Jeremías 29:11-13; Romanos 8:28; Proverbios 3:5-6; Josué 1:9; ' +
    'Mateo 11:28-30; Salmos 46:1-3; 1 Corintios 13:4-7; Romanos 12:1-2; Salmos 121:1-3; Lamentaciones 3:22-23; Isaías 41:10; ' +
    'Juan 14:1-3; Salmos 27:1; Hebreos 11:1; Mateo 6:33-34; Salmos 91:1-2; 2 Corintios 5:17; Gálatas 5:22-23; Efesios 2:8-10; ' +
    'Salmos 37:4-5; Juan 15:5; Romanos 15:13; Miqueas 6:8; Salmos 139:13-14; Filipenses 4:13; 1 Pedro 5:6-7; Salmos 103:1-5; ' +
    'Mateo 5:3-9; Juan 14:27; Romanos 5:1-5; Isaías 26:3-4; Salmos 51:10-12; Hebreos 12:1-2; Santiago 1:2-5; Salmos 19:1; ' +
    'Colosenses 3:12-15; 2 Timoteo 1:7; Salmos 62:5-8; Juan 8:12; Proverbios 4:23; Romanos 8:38-39; Salmos 34:4-8; Isaías 43:1-2; ' +
    '1 Juan 4:18-19; Deuteronomio 31:8; Salmos 16:8-11; Juan 10:10-11; Efesios 3:20-21; Salmos 145:18-19; Mateo 7:7-8; ' +
    'Hebreos 4:15-16; Salmos 1:1-3; Isaías 55:8-9; Juan 11:25-26; Salmos 118:24; Romanos 10:9-10; 1 Tesalonicenses 5:16-18; ' +
    'Proverbios 16:3; Salmos 32:8; Hebreos 13:5-6; Isaías 9:6; Salmos 4:8; Lucas 1:37; Juan 1:1-5; Salmos 100:1-5; Gálatas 6:9; ' +
    '2 Corintios 4:16-18; Salmos 55:22; Efesios 4:32; Mateo 28:19-20; Salmos 84:11; Romanos 6:23; Juan 13:34-35; Salmos 73:25-26; ' +
    'Isaías 53:5-6; Filipenses 1:6; Salmos 145:8-9; Colosenses 3:23-24; Josué 24:15; Salmos 119:105; Nahúm 1:7; Juan 16:33; ' +
    'Sofonías 3:17; Salmos 40:1-3; 1 Juan 1:9; Hechos 1:8; Salmos 30:5; Romanos 12:9-12; Proverbios 18:10; Salmos 90:12; ' +
    'Efesios 6:10-11; Isaías 12:2; Mateo 22:37-39; Salmos 46:10; 2 Corintios 12:9; Salmos 147:3; Hebreos 10:23-25; Juan 6:35; ' +
    'Salmos 18:2; Filipenses 2:3-5; Deuteronomio 6:4-7; Salmos 63:1-3; 1 Pedro 2:9; Salmos 86:5; Juan 15:12-13; Eclesiastés 3:1-8; ' +
    'Salmos 27:13-14; Romanos 8:1-2; Isaías 58:11; Salmos 37:23-24; Santiago 4:8; Apocalipsis 21:3-4; Salmos 40:8; Colosenses 1:16-17; ' +
    'Salmos 103:11-13; Gálatas 2:20; Mateo 5:14-16; Salmos 31:24; Habacuc 3:17-19; Juan 4:13-14; Salmos 9:9-10; 1 Corintios 10:13; ' +
    'Proverbios 17:17; Salmos 136:1; Isaías 61:1-3; 2 Tesalonicenses 3:3; Salmos 25:4-5; Romanos 5:8; Salmos 56:3-4; Lucas 6:31; ' +
    'Efesios 5:1-2; Salmos 3:3-5; Mateo 6:9-13; Juan 3:30; Salmos 112:7; 2 Pedro 3:9; Salmos 125:1-2; Isaías 30:15; Filipenses 4:8; ' +
    'Salmos 34:18; Proverbios 22:6; Juan 20:29; Salmos 42:11; Romanos 1:16; Salmos 116:1-2; Tito 3:4-5; Salmos 143:8; Marcos 10:27; ' +
    'Salmos 8:3-5; Lucas 12:22-24; Salmos 61:1-3; Hebreos 4:12; Salmos 29:11; Mateo 18:20; Salmos 5:3; Romanos 8:31-32; Isaías 54:10'
  );

  const REFLECTIONS = [
    'Comienza el día en silencio: unos minutos con la Palabra ordenan el resto de las horas.',
    'La constancia pequeña de cada día recorre distancias grandes.',
    'Lee despacio. Una frase comprendida vale más que un capítulo apresurado.',
    'Dios no se cansa de hablar; aprendamos nosotros a escuchar.',
    'Lo que siembras hoy en tu corazón será tu fortaleza mañana.',
    'Antes de pedir respuestas, deja que la Palabra te haga las preguntas correctas.',
    'La gratitud cambia la manera de mirar lo que ya tienes.',
    'No necesitas entenderlo todo hoy; solo dar el siguiente paso con fe.',
    'Cada página leída es una conversación que continúa.',
    'La paz no es ausencia de problemas, sino presencia de Dios en medio de ellos.',
    'Guarda una sola frase de tu lectura y llévala contigo durante el día.',
    'Orar es respirar el alma; leer la Palabra es alimentarla.',
    'Detente, respira y deja que el texto te encuentre donde estás.',
    'La esperanza crece cuando recordamos lo que Dios ya ha hecho.',
    'El amor que recibes en la lectura es el que puedes compartir hoy.',
    'Una lectura fiel cada día construye una fe firme cada año.',
    'Haz de tu lectura un encuentro, no una tarea.',
    'Cuando el camino parezca largo, mira solo la luz para el próximo paso.',
    'Lo sencillo y lo constante transforman más que lo extraordinario y ocasional.',
    'Escucha la Palabra con el corazón abierto y la mente atenta.',
    'Tu historia también se escribe en las pequeñas decisiones de hoy.',
    'Perdonar es soltar un peso que nunca estuvo hecho para ti.',
    'La sabiduría empieza por reconocer cuánto nos falta aprender.',
    'El descanso también es un acto de confianza.',
    'Hoy es una buena oportunidad para empezar de nuevo.',
    'Las promesas de Dios no caducan con el paso de los días.',
    'Lee, medita, ora y vive: ese es el ciclo de la Palabra en ti.',
    'La fe se fortalece cuando se ejercita en lo cotidiano.',
    'Busca primero lo eterno y verás lo temporal con otros ojos.',
    'Comparte un versículo con alguien que lo necesite hoy.'
  ];

  const splitRefs = s => s.split(';').map(x => x.trim()).filter(Boolean);
  let parsed = null;
  /** Convierte las cadenas en pasajes validados. Las citas inválidas se reportan (no se inventan). */
  function load() {
    if (parsed) return parsed;
    const bad = [];
    const P = s => { const p = MB.Refs.parse(s); if (!p || p.err || !p.s) { bad.push(s); return null; } return p; };
    const topics = TOPICS.map(t => Object.assign({}, t, { passages: splitRefs(t.refs).map(P).filter(Boolean) }));
    const votd = splitRefs(VOTD).map(P).filter(Boolean);
    parsed = { topics, votd, bad };
    if (bad.length) console.warn('Citas no válidas en el contenido editorial:', bad);
    return parsed;
  }

  // Permutación determinista por año: evita repeticiones hasta agotar la lista.
  function seededShuffle(n, seed) {
    const a = Array.from({ length: n }, (_, i) => i);
    let x = seed >>> 0 || 1;
    const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const dayOfYear = d => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5);
  function verseOfDay(date) {
    const { votd } = load();
    const d = date || new Date(), y = d.getFullYear(), doy = dayOfYear(d);
    const cycle = Math.floor(doy / votd.length);
    const order = seededShuffle(votd.length, y * 31 + cycle * 7 + 11);
    return votd[order[doy % votd.length]];
  }
  function reflection(date) {
    const d = date || new Date();
    const order = seededShuffle(REFLECTIONS.length, d.getFullYear() * 17 + 3);
    return REFLECTIONS[order[dayOfYear(d) % REFLECTIONS.length]];
  }
  /** Temas que contienen un versículo dado (para relaciones temáticas en el lector) */
  function topicsFor(b, c, v) {
    return load().topics.filter(t => t.passages.some(p => MB.Refs.contains(p, b, c, v)));
  }

  MB.Content = { load, verseOfDay, reflection, topicsFor, dayOfYear, seededShuffle };
})(globalThis.MB);
