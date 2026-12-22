/* ============================================================
   INTERFAZ: REPRODUCTOR FLOTANTE Y TARJETAS PARA COMPARTIR
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible, R = MB.Refs, UI = MB.UI, T = MB.TTS;
  const { icon, esc, $, tint } = UI;
  let showSettings = false;

  function voiceOptions() {
    const vs = T.voices(), cur = UI.prefs().voice;
    if (!vs.length) return '<option value="">Voz del dispositivo</option>';
    return vs.map(v => `<option value="${esc(v.name)}" ${v.name === cur ? 'selected' : ''}>${esc(v.name.replace(/^(Microsoft|Google)\s*/, ''))} (${esc(v.lang)})</option>`).join('');
  }
  const RATES = [[0.75, '0.75×'], [0.9, '0.9×'], [1, '1×'], [1.15, '1.15×'], [1.3, '1.3×'], [1.5, '1.5×']];

  // La estructura se crea una sola vez; en cada versículo solo se actualizan textos y estados,
  // así los botones no se reemplazan mientras el usuario los pulsa.
  let built = false;
  function build(el) {
    el.innerHTML = `<div class="ptop">
        <span data-p="goto" title="Ir al pasaje">${tint('speaker', 'blue', true)}</span>
        <div class="pinfo" data-p="goto"><b data-pl></b><small data-ps></small></div>
        <button class="iconbtn" data-p="set" aria-label="Ajustes de voz" title="Voz y velocidad">${icon('settings')}</button>
        <button class="iconbtn" data-p="stop" aria-label="Cerrar reproductor" title="Detener y cerrar">${icon('x')}</button>
      </div>
      <div class="progress"><i data-pp></i></div>
      <div class="pctl">
        <button class="iconbtn" data-p="restart" aria-label="Reiniciar desde el principio" title="Desde el principio">${icon('restart')}</button>
        <button class="iconbtn" data-p="prev" aria-label="Versículo anterior" title="Versículo anterior">${icon('skip-p')}</button>
        <button class="play" data-p="toggle"></button>
        <button class="iconbtn" data-p="next" aria-label="Versículo siguiente" title="Versículo siguiente">${icon('skip-n')}</button>
        <button class="iconbtn" data-p="stop2" aria-label="Detener" title="Detener">${icon('stop')}</button>
      </div>
      <div class="pset" data-pset hidden><select class="select" data-p="voice" aria-label="Voz" style="flex:1;min-width:0"></select>
        <select class="select" data-p="rate" aria-label="Velocidad" style="width:92px"></select></div>`;
    built = true;
  }
  let lastToggle = '';
  function render() {
    const el = $('#player'), s = T.get();
    if (s.state === 'idle') { el.hidden = true; document.documentElement.style.setProperty('--player-h', '0px'); return; }
    const wasHidden = el.hidden;
    el.hidden = false;
    if (!built) build(el);
    const [b, c, v] = s.key ? Bi.dec(s.key) : [0, 1, 1];
    const pct = s.total ? ((s.idx + (s.state === 'playing' ? 0.5 : 0)) / s.total) * 100 : 0;
    $('[data-pl]', el).textContent = s.label;
    $('[data-ps]', el).textContent = `${s.state === 'paused' ? 'En pausa' : 'Leyendo'} · ${R.fmtVerse(b, c, v)} · ${s.idx + 1} de ${s.total}`;
    $('[data-pp]', el).style.width = pct + '%';
    const tg = s.state === 'playing' ? 'pause' : 'play';
    if (tg !== lastToggle) {
      const btn = $('[data-p=toggle]', el), lbl = tg === 'pause' ? 'Pausar' : 'Continuar';
      btn.innerHTML = icon(tg); btn.setAttribute('aria-label', lbl); btn.title = lbl; lastToggle = tg;
    }
    $('[data-p=set]', el).classList.toggle('on', showSettings);
    const ps = $('[data-pset]', el);
    if (showSettings && ps.hidden) {
      $('[data-p=voice]', el).innerHTML = voiceOptions();
      $('[data-p=rate]', el).innerHTML = RATES.map(([r, l]) => `<option value="${r}" ${+UI.prefs().rate === r ? 'selected' : ''}>${l}</option>`).join('');
    }
    ps.hidden = !showSettings;
    if (wasHidden || showSettings !== el._set) { document.documentElement.style.setProperty('--player-h', el.offsetHeight + 12 + 'px'); el._set = showSettings; }
    if ('mediaSession' in navigator) try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: R.fmtVerse(b, c, v), artist: 'Mi Biblia', album: s.label });
      navigator.mediaSession.playbackState = s.state === 'playing' ? 'playing' : 'paused';
    } catch (e) {}
  }

  function bind() {
    const el = $('#player');
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-p]'); if (!t || t.tagName === 'SELECT') return;
      const a = t.dataset.p, s = T.get();
      if (a === 'toggle') T.toggle();
      if (a === 'restart') T.restart();
      if (a === 'prev') T.prev();
      if (a === 'next') T.next();
      if (a === 'stop' || a === 'stop2') T.stop();
      if (a === 'set') { showSettings = !showSettings; render(); }
      if (a === 'goto' && s.meta && s.meta.path) UI.go(s.meta.path, { at: s.key, plan: s.meta.plan });
    });
    el.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.p === 'voice') { UI.setPref('voice', t.value); restartCurrent(); }
      if (t.dataset.p === 'rate') { UI.setPref('rate', +t.value); restartCurrent(); }
    });
    T.on(() => render());
    if ('speechSynthesis' in window) speechSynthesis.addEventListener ? speechSynthesis.addEventListener('voiceschanged', () => { if (showSettings) { const sel = $('#player [data-p=voice]'); if (sel) sel.innerHTML = voiceOptions(); } }) : null;
    if ('mediaSession' in navigator) try {
      navigator.mediaSession.setActionHandler('play', () => T.resume());
      navigator.mediaSession.setActionHandler('pause', () => T.pause());
      navigator.mediaSession.setActionHandler('nexttrack', () => T.next());
      navigator.mediaSession.setActionHandler('previoustrack', () => T.prev());
      navigator.mediaSession.setActionHandler('stop', () => T.stop());
    } catch (e) {}
  }
  // Aplica voz/velocidad al versículo en curso sin perder la posición
  function restartCurrent() { const s = T.get(); if (s.state === 'playing') T.seek(s.idx); }

  const Player = {
    bind, render,
    play(keys, label, meta, startAt) {
      if (!T.supported()) { UI.toast(window.top !== window ? 'La voz no está disponible en esta vista: abre Mi Biblia desde su propia dirección' : 'Este navegador no tiene lectura por voz', 'info'); return false; }
      UI.applyPrefs();
      return T.play(keys, label, meta, startAt || 0);
    }
  };

  // ---------------- Tarjetas para compartir ----------------
  const CardsUI = {
    async open(keys) {
      const { body, ref } = UI.passageText(keys);
      const st = Object.assign({ bg: 'marfil', style: 'clasico', format: 'vertical' }, MB.Store.kv('cardPrefs', {}));
      const s = UI.sheet({
        title: 'Tarjeta para compartir', cls: 'wide',
        body: `<div class="card-prev"><div data-opts class="opt-list"></div><div><img data-img alt="Vista previa de la tarjeta de ${esc(ref)}"><p class="tiny muted" data-warn hidden style="margin-top:8px">El texto es largo: se recortó para que quepa. Prueba el formato «Historia».</p></div></div>`,
        foot: `<button class="btn" data-a="copy">${icon('copy', 's')} Copiar texto</button><button class="btn" data-a="dl">${icon('download', 's')} Descargar</button><button class="btn pri" data-a="share">${icon('share', 's')} Compartir</button>`
      });
      const optsEl = $('[data-opts]', s.el), img = $('[data-img]', s.el);
      let blob = null, drawing = 0;
      const B = MB.Cards.BGS;
      function renderOpts() {
        optsEl.innerHTML = `
          <div class="field">Fondo<div class="swatches">${Object.entries(B).map(([k, v]) => `<button class="swatch ${st.bg === k ? 'on' : ''}" data-bg="${k}" title="${v.name}" aria-label="${v.name}" style="background:linear-gradient(135deg,${v.g.join(',')})"></button>`).join('')}</div></div>
          <div class="field">Estilo<div class="seg">${Object.entries(MB.Cards.STYLES).map(([k, v]) => `<button data-st="${k}" class="${st.style === k ? 'on' : ''}">${v}</button>`).join('')}</div></div>
          <div class="field">Formato<div class="seg">${Object.entries(MB.Cards.FORMATS).map(([k, v]) => `<button data-fm="${k}" class="${st.format === k ? 'on' : ''}">${v[0]}</button>`).join('')}</div></div>
          <div class="item" style="padding:12px"><div class="body"><div class="ref">${esc(ref)}</div><div class="txt" style="font-size:.92rem">${esc(body.length > 260 ? body.slice(0, 260) + '…' : body)}</div></div></div>`;
      }
      async function draw() {
        const my = ++drawing;
        const { canvas, truncated } = await MB.Cards.draw({ text: body, ref, version: Bi.version().name, bg: st.bg, style: st.style, format: st.format });
        if (my !== drawing) return;
        img.src = canvas.toDataURL('image/png');
        $('[data-warn]', s.el).hidden = !truncated;
        blob = await MB.Cards.toBlob(canvas);
      }
      optsEl.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.bg) st.bg = t.dataset.bg;
        if (t.dataset.st) st.style = t.dataset.st;
        if (t.dataset.fm) st.format = t.dataset.fm;
        MB.Store.setKv('cardPrefs', st);
        renderOpts(); draw();
      });
      const fname = () => 'mi-biblia-' + ref.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() + '.png';
      s.el.addEventListener('click', async e => {
        const a = e.target.closest('[data-a]'); if (!a) return;
        if (!blob) return UI.toast('Generando imagen…', 'image');
        if (a.dataset.a === 'copy') UI.copyKeys(keys);
        if (a.dataset.a === 'dl') {
          if (await UI.saveFile(fname(), blob)) UI.toast('Imagen descargada', 'download');
        }
        if (a.dataset.a === 'share') {
          const f = new File([blob], fname(), { type: 'image/png' });
          try {
            if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: ref, text: `${ref} (${UI.versionTag()})` });
            else if (navigator.share) await navigator.share({ title: ref, text: `«${body}» — ${ref} (${UI.versionTag()})` });
            else { UI.toast('Tu navegador no permite compartir: se descargará la imagen', 'info'); $('[data-a=dl]', s.el).click(); }
          } catch (err) { if (err.name !== 'AbortError') UI.toast('No se pudo compartir', 'info'); }
        }
      });
      renderOpts(); draw();
    }
  };

  MB.Player = Player;
  MB.CardsUI = CardsUI;
})(globalThis.MB);
