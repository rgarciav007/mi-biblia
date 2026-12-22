/* ============================================================
   MÓDULO: REPRODUCTOR DE VOZ (Web Speech API)
   - Cola de versículos (claves); estado idle | playing | paused
   - Pausa conservando la posición (se cancela la voz y se recuerda
     el versículo; al continuar se retoma ese mismo versículo).
     No se usa speechSynthesis.pause() porque es inestable en
     Chrome/Android.
   - Reinicio desde el primer versículo del pasaje.
   - Siguiente / anterior versículo.
   - Textos largos se dividen en fragmentos para evitar el corte
     de ~15 s de algunos navegadores; vigilancia por si no llega
     el evento "end".
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible;
  const synth = () => globalThis.speechSynthesis;
  const ev = new Set();
  const S = { state: 'idle', queue: [], idx: 0, label: '', meta: null, token: 0, rate: 1, voiceName: '', preferSpanish: true };
  let watchdog = null;

  const supported = () => !!synth() && typeof globalThis.SpeechSynthesisUtterance === 'function';
  const emit = (type) => ev.forEach(f => { try { f(type, snapshot()); } catch (e) { console.error(e); } });
  const snapshot = () => ({ state: S.state, idx: S.idx, total: S.queue.length, key: S.queue[S.idx], label: S.label, meta: S.meta });

  function voices() {
    if (!supported()) return [];
    const all = synth().getVoices() || [];
    const es = all.filter(v => /^es/i.test(v.lang));
    const score = v => (/^es[-_](ES|MX|US|419|CO|AR)/i.test(v.lang) ? 20 : 0) + (/natural|neural|online|premium|enhanced/i.test(v.name) ? 30 : 0) + (/google|microsoft|apple|monica|paulina|jorge/i.test(v.name) ? 8 : 0) + (v.localService ? 2 : 0);
    es.sort((a, b) => score(b) - score(a));
    return S.preferSpanish ? (es.length ? es : all) : [...es, ...all.filter(v => !/^es/i.test(v.lang))];
  }
  function pickVoice() {
    const vs = voices();
    return vs.find(v => v.name === S.voiceName) || vs[0] || null;
  }

  /** Divide un texto en fragmentos ≤ max caracteres respetando la puntuación */
  function chunks(text, max = 200) {
    const out = [];
    let rest = text.trim();
    while (rest.length > max) {
      let cut = -1;
      for (const re of [/[.;:!?]\s/g, /,\s/g, /\s/g]) {
        let m; re.lastIndex = 0;
        while ((m = re.exec(rest)) && m.index < max) cut = m.index + 1;
        if (cut > max * 0.4) break;
      }
      if (cut <= 0) cut = max;
      out.push(rest.slice(0, cut).trim()); rest = rest.slice(cut).trim();
    }
    if (rest) out.push(rest);
    return out;
  }

  /** Prepara el texto para la voz sin alterar el texto mostrado:
      - la RV 1909 escribe la preposición y conjunciones con tilde («á», «é», «ó», «ú»);
        algunas voces las leen como «a con acento»: se envían sin tilde.
      - palabras en MAYÚSCULAS al inicio de capítulo («JEHOVÁ», «EN») se pasan a
        minúsculas para que no se deletreen. */
  const LONE = { 'á': 'a', 'Á': 'A', 'é': 'e', 'É': 'E', 'ó': 'o', 'Ó': 'O', 'ú': 'u', 'Ú': 'U' };
  function speechText(t) {
    return String(t)
      .replace(/(^|[^\p{L}])([áÁéÉóÓúÚ])(?=[^\p{L}]|$)/gu, (m, a, v) => a + LONE[v])
      .replace(/\p{Lu}{2,}/gu, w => w.charAt(0) + w.slice(1).toLowerCase())
      .replace(/\bJehova\b/g, 'Jehová'); // en mayúsculas la RV 1909 omite la tilde
  }

  function verseText(i) {
    const [b, c, v] = Bi.dec(S.queue[i]);
    const prev = i > 0 ? Bi.dec(S.queue[i - 1]) : null;
    const t = Bi.text(b, c, v) || '';
    const intro = (!prev || prev[0] !== b || prev[1] !== c) ? `${Bi.name(b)}, capítulo ${c}. ` : '';
    return speechText(intro + t);
  }

  function speakIndex(i) {
    clearTimeout(watchdog);
    if (i >= S.queue.length) { finish(); return; }
    if (i < 0) i = 0;
    S.idx = i;
    const tok = ++S.token;
    const [b, c, v] = Bi.dec(S.queue[i]);
    if (Bi.isEmpty(b, c, v)) { emit('verse'); return speakIndex(i + 1); } // posición sin texto: se salta
    emit('verse');
    const parts = chunks(verseText(i));
    const vo = pickVoice();
    let n = 0;
    const next = () => {
      clearTimeout(watchdog);
      if (tok !== S.token || S.state !== 'playing') return;
      if (n >= parts.length) return speakIndex(i + 1);
      const text = parts[n++];
      const u = new SpeechSynthesisUtterance(text);
      u.lang = vo ? vo.lang : 'es-ES';
      if (vo) u.voice = vo;
      u.rate = S.rate;
      let done = false;
      const end = () => { if (done) return; done = true; next(); };
      u.onend = end;
      u.onerror = e => { if (e && (e.error === 'interrupted' || e.error === 'canceled')) return; console.warn('Voz:', e && e.error); end(); };
      // Vigilancia: si el navegador nunca avisa del final, avanzar igualmente
      const est = Math.max(6000, (text.length * 95) / S.rate) * 2.2;
      const guard = () => {
        if (tok !== S.token || S.state !== 'playing' || done) return;
        const sy = synth();
        if (sy.speaking && !sy.paused) { watchdog = setTimeout(guard, 4000); return; }
        end();
      };
      watchdog = setTimeout(guard, est);
      synth().speak(u);
    };
    next();
  }

  function finish() {
    S.token++;
    clearTimeout(watchdog);
    const meta = S.meta;
    S.state = 'idle'; S.queue = []; S.idx = 0;
    emit('end');
    if (meta && meta.onFinish) try { meta.onFinish(); } catch (e) {}
  }

  const TTS = {
    supported, voices, chunks, speechText,
    on(f) { ev.add(f); return () => ev.delete(f); },
    get: snapshot,
    configure({ rate, voiceName, preferSpanish } = {}) {
      if (rate) S.rate = +rate;
      if (voiceName !== undefined) S.voiceName = voiceName;
      if (preferSpanish !== undefined) S.preferSpanish = !!preferSpanish;
    },
    /** Inicia la lectura de una lista de claves de versículo */
    play(keys, label, meta, startAt = 0) {
      if (!supported()) return false;
      TTS.stop(true);
      S.queue = keys.slice(); S.label = label || ''; S.meta = meta || null;
      if (!S.queue.length) return false;
      S.state = 'playing';
      emit('state');
      setTimeout(() => { if (S.state === 'playing') speakIndex(Math.min(startAt, S.queue.length - 1)); }, 30);
      return true;
    },
    pause() {
      if (S.state !== 'playing') return;
      S.state = 'paused'; S.token++; clearTimeout(watchdog);
      synth().cancel();
      emit('state');
    },
    resume() {
      if (S.state !== 'paused') return;
      S.state = 'playing'; emit('state');
      speakIndex(S.idx); // continúa desde el mismo versículo
    },
    toggle() { S.state === 'playing' ? TTS.pause() : S.state === 'paused' ? TTS.resume() : null; },
    restart() {
      if (!S.queue.length) return;
      S.token++; synth().cancel();
      S.state = 'playing'; emit('state');
      speakIndex(0);
    },
    stop(silent) {
      const was = S.state !== 'idle';
      S.token++; clearTimeout(watchdog);
      if (supported()) synth().cancel();
      S.state = 'idle'; S.queue = []; S.idx = 0; S.meta = null;
      if (was && !silent) emit('end');
    },
    seek(i) {
      if (!S.queue.length) return;
      i = Math.max(0, Math.min(S.queue.length - 1, i));
      if (S.state === 'playing') { S.token++; synth().cancel(); speakIndex(i); }
      else { S.idx = i; emit('verse'); }
    },
    next() { TTS.seek(S.idx + 1); },
    prev() { TTS.seek(S.idx - 1); },
    test(text) {
      if (!supported()) return false;
      TTS.stop();
      const u = new SpeechSynthesisUtterance(speechText(text || 'JEHOVÁ es mi pastor; nada me faltará. Y dijo á Moisés: Vé á Faraón.'));
      const vo = pickVoice(); u.lang = vo ? vo.lang : 'es-ES'; if (vo) u.voice = vo; u.rate = S.rate;
      synth().speak(u); return true;
    }
  };
  MB.TTS = TTS;
})(globalThis.MB);
