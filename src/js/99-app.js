/* ============================================================
   APLICACIÓN: arranque, navegación principal y rutas
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible, R = MB.Refs, UI = MB.UI, L = MB.Lib;
  const { icon, $, $$ } = UI;

  const NAV = [
    ['', 'home', 'Inicio', 'inicio'], ['leer', 'book-open', 'Leer', 'leer'], ['plan', 'calendar', 'Plan anual', 'plan'],
    ['buscar', 'search', 'Buscar', 'buscar'], ['temas', 'grid', 'Temas', 'temas'],
    ['favoritos', 'heart', 'Favoritos', 'favoritos'], ['historial', 'clock', 'Historial', 'historial'], ['ajustes', 'settings', 'Ajustes', 'ajustes']
  ];

  function shell() {
    $('#app').innerHTML = `
      <aside class="sidebar" aria-label="Navegación principal">
        <a class="brand" href="#/" style="text-decoration:none;color:inherit"><span class="mark">${icon('book-open', 'l')}</span><div><b>MI BIBLIA</b><small>Lectura y estudio</small></div></a>
        <nav class="nav">${NAV.map(([r, i, l, k], ix) => (ix === 5 ? '<div class="sep"></div>' : '') + `<a href="#/${r}" data-nav="${k}">${icon(i)}<span>${l}</span></a>`).join('')}</nav>
        <div class="side-foot">
          <button class="side-cta" data-app="continue">${icon('play')}<div style="text-align:left">Continuar mi lectura<small data-next></small></div></button>
          <div class="side-mini"><button data-app="theme" title="Cambiar tema" aria-label="Cambiar tema">${icon('moon')}</button><button data-app="focus" title="Modo lectura" aria-label="Modo lectura">${icon('focus')}</button><button data-app="picker" title="Elegir libro" aria-label="Elegir libro">${icon('book')}</button></div>
        </div>
      </aside>
      <div class="main">
        <header class="topbar">
          <a class="m-brand" href="#/" style="text-decoration:none;color:inherit"><span class="mark">${icon('book-open')}</span><b>MI BIBLIA</b></a>
          <label class="gsearch">${icon('search')}<input id="gq" placeholder="Busca una cita (Juan 3:16) o palabras (amor, fe…)" aria-label="Buscar"><span class="badge" style="margin-right:6px">/</span></label>
          <div class="top-actions">
            <button class="iconbtn" data-app="continue" title="Continuar mi lectura" aria-label="Continuar mi lectura">${icon('play')}</button>
            <a class="iconbtn" href="#/buscar" title="Buscar" aria-label="Buscar">${icon('search')}</a>
            <button class="iconbtn" data-app="theme" title="Cambiar tema" aria-label="Cambiar tema">${icon('moon')}</button>
            <a class="iconbtn" href="#/ajustes" title="Ajustes" aria-label="Ajustes">${icon('settings')}</a>
          </div>
        </header>
        <main id="view" tabindex="-1"></main>
      </div>
      <nav class="tabbar" aria-label="Navegación">
        ${[['', 'home', 'Inicio', 'inicio'], ['leer', 'book-open', 'Leer', 'leer'], ['plan', 'calendar', 'Plan', 'plan'], ['buscar', 'search', 'Buscar', 'buscar'], ['favoritos', 'heart', 'Mi espacio', 'favoritos']].map(([r, i, l, k]) => `<a href="#/${r}" data-nav="${k}">${icon(i)}<span>${l}</span></a>`).join('')}
      </nav>
      <div id="selbar" hidden></div>
      <div id="player" hidden></div>
      <div id="toasts" aria-live="polite"></div>`;
  }

  function updateNext() {
    const np = L.PlanState.nextPending(), el = $('[data-next]');
    if (el) el.textContent = np ? `Día ${np.n} · ${MB.Plan.partInfo(np.part).label}` : 'Plan completado';
  }

  const App = {
    continueReading() {
      const np = L.PlanState.nextPending();
      if (!np) { UI.toast('¡Completaste el plan anual!', 'check'); return UI.go('plan'); }
      const h = L.PlanState.href(np.n, np.p);
      UI.go(h.path, h.q);
    }
  };
  MB.App = App;

  function cycleTheme() {
    const order = ['light', 'sepia', 'dark'];
    const cur = document.documentElement.dataset.theme;
    const nx = order[(order.indexOf(cur) + 1) % order.length];
    UI.setPref('theme', nx);
    UI.toast('Tema ' + ({ light: 'claro', sepia: 'sepia', dark: 'oscuro' })[nx], nx === 'dark' ? 'moon' : 'sun');
  }

  // Migra los datos del prototipo anterior (localStorage) la primera vez
  function migrateLegacy() {
    if (MB.Store.kv('legacyMigrated')) return;
    try {
      const old = JSON.parse(localStorage.getItem('rv') || 'null');
      if (old && old.b >= 0 && old.b < 66 && old.c >= 1 && old.c <= Bi.chapters(old.b) && !L.LastPos.get()) {
        const p = old.ce ? R.make(old.b, old.c, 1, old.ce) : old.v1 ? R.make(old.b, old.c, old.v1, old.c, old.v2 || old.v1) : R.chapter(old.b, old.c);
        L.LastPos.set({ path: 'leer/' + R.format(p), label: R.format(p), key: null });
      }
      const voz = localStorage.getItem('rvvoz');
      if (voz && !UI.prefs().voice) UI.setPref('voice', voz);
    } catch (e) {}
    MB.Store.setKv('legacyMigrated', true);
  }

  async function start() {
    // 1. Datos bíblicos
    const D = globalThis.MB_DATA_RV1909;
    Bi.registerVersion('rv1909', { name: 'Reina-Valera 1909', short: 'RV 1909', lang: 'es', license: 'Dominio público', books: D.B, text: D.T, xr: D.XR });
    // 2. Almacenamiento
    await MB.Store.init();
    const pv = UI.prefs().version; if (pv && !Bi.use(pv)) UI.setPref('version', 'rv1909');
    migrateLegacy();
    L.Folders.ensure();
    L.PlanState.start();
    // 3. Interfaz
    shell();
    UI.applyPrefs();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => UI.applyPrefs());
    MB.Player.bind();
    if (MB.TTS.supported()) speechSynthesis.onvoiceschanged = () => MB.Player.render();

    UI.route(/^$/, MB.Home.view, 'inicio');
    UI.route(/^inicio$/, MB.Home.view, 'inicio');
    UI.route(/^leer\/?(.*)$/, MB.Reader.view, 'leer');
    UI.route(/^plan$/, MB.PlanView.view, 'plan');
    UI.route(/^buscar$/, MB.SearchView.view, 'buscar');
    UI.route(/^temas\/?(.*)$/, MB.SearchView.topicView, 'temas');
    UI.route(/^favoritos$/, MB.LibraryView.favorites, 'favoritos');
    UI.route(/^notas$/, MB.LibraryView.notes, 'favoritos');
    UI.route(/^historial$/, MB.LibraryView.history, 'historial');
    UI.route(/^ajustes$/, MB.Settings.view, 'ajustes');
    window.addEventListener('hashchange', () => { UI.dispatch(); updateNext(); MB.Notify.refresh(); });
    MB.Store.onChange(s => { if (s === 'kv') updateNext(); });

    document.addEventListener('click', e => {
      const a = e.target.closest('[data-app]'); if (!a) return;
      if (a.dataset.app === 'continue') App.continueReading();
      if (a.dataset.app === 'theme') cycleTheme();
      if (a.dataset.app === 'focus') { if (!/^#\/leer/.test(location.hash)) UI.go('leer/'); setTimeout(() => MB.Reader.toggleFocus(true), 50); }
      if (a.dataset.app === 'picker') MB.Reader.openPicker({});
    });
    const gq = $('#gq');
    gq.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      const s = gq.value.trim(); if (!s) return;
      const p = R.parse(s);
      if (p && !p.err) UI.go('leer/' + R.format(p));
      else if (p && p.err) UI.toast(p.err, 'info');
      else UI.go('buscar', { tab: 'palabras', q: s });
      gq.value = ''; gq.blur();
    });
    document.addEventListener('keydown', e => {
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); gq.focus(); }
    });
    $('#view').addEventListener('scroll', () => $('.topbar').classList.toggle('scrolled', $('#view').scrollTop > 4), { passive: true });

    UI.dispatch();
    updateNext();
    MB.Notify.start();
    document.documentElement.classList.add('ready');
    window.__MB_READY = true;
  }

  document.addEventListener('DOMContentLoaded', () => start().catch(e => {
    console.error(e);
    document.body.innerHTML = '<p style="padding:2rem;font-family:sans-serif">No se pudo iniciar Mi Biblia: ' + String(e.message).replace(/</g, '&lt;') + '</p>';
  }));
})(globalThis.MB);
