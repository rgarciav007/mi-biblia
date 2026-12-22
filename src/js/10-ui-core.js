/* ============================================================
   INTERFAZ: NÚCLEO
   Iconos, utilidades DOM, avisos, hojas modales, confirmaciones,
   preferencias, historial y enrutador por hash.
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible, R = MB.Refs, St = MB.Store;

  // ---------- Iconos (trazos propios, estilo lineal) ----------
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 5.5v15M20 18v3H6.5"/>',
    'book-open': '<path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.5-4.5"/>',
    heart: '<path d="M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.9c0 5.9-8 10.6-8 10.6z"/>',
    'heart-f': '<path d="M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.9c0 5.9-8 10.6-8 10.6z" fill="currentColor"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
    bookmark: '<path d="M6 3.5h12V21l-6-4-6 4z"/>',
    'bookmark-f': '<path d="M6 3.5h12V21l-6-4-6 4z" fill="currentColor"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="3.2"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor" stroke="none"/>',
    'skip-n': '<path d="M5 5v14l10-7z" fill="currentColor" stroke="none"/><path d="M18.5 5v14" stroke-width="2.4"/>',
    'skip-p': '<path d="M19 5v14L9 12z" fill="currentColor" stroke="none"/><path d="M5.5 5v14" stroke-width="2.4"/>',
    restart: '<path d="M3.5 4v5.5H9"/><path d="M4.2 15a8 8 0 1 0 1.7-8.6L3.5 9.5"/>',
    speaker: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    copy: '<rect x="9" y="9" width="11.5" height="11.5" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-8.5 9"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    'chev-l': '<path d="m15 5-7 7 7 7"/>', 'chev-r': '<path d="m9 5 7 7-7 7"/>', 'chev-d': '<path d="m6 9 6 6 6-6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    edit: '<path d="M4 20h4L19.5 8.5a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m14 6 4 4"/>',
    note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14.5 3v4.5H19M9 12h7M9 16h5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 16V5M7 9.5l5-5 5 5M4 20h16"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    type: '<path d="M4 19 9 5h1l5 14M6 14h7"/><path d="M15.5 12.5c.6-1 1.6-1.5 2.8-1.5 1.6 0 2.7 1 2.7 2.6V19M21 15.5c-3.5-.2-5.5.6-5.5 2 0 1 .8 1.7 2 1.7 1.7 0 3.5-1.2 3.5-3"/>',
    focus: '<path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/>',
    'focus-x': '<path d="M9 4v4H5M15 4v4h4M9 20v-4H5M15 20v-4h4"/>',
    more: '<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    filter: '<path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',
    flame: '<path d="M12 21c4 0 7-2.8 7-6.8 0-4.2-3.3-6.3-4.5-10.2-2.2 1.6-3 3.8-2.8 6-1.4-.8-2.2-2-2.4-3.4C7.2 8.4 5 10.9 5 14.2 5 18.2 8 21 12 21z"/>',
    spark: '<path d="M12 3c.5 4.5 2 6.5 6.5 7.5C14 11.5 12.5 13.5 12 18c-.5-4.5-2-6.5-6.5-7.5C10 9.5 11.5 7.5 12 3z"/><path d="M19 16.5c.2 1.6.8 2.3 2.4 2.6-1.6.3-2.2 1-2.4 2.6-.2-1.6-.8-2.3-2.4-2.6 1.6-.3 2.2-1 2.4-2.6z"/>',
    rings: '<circle cx="9" cy="14" r="5.5"/><circle cx="15" cy="14" r="5.5"/><path d="m10.5 5 1.5-2 1.5 2-1.5 1.5z"/>',
    hands: '<path d="M12 21V11.5L9.5 5a1.4 1.4 0 0 0-2.6 1l1.2 5.5-3.5 4V21"/><path d="M12 21V11.5L14.5 5a1.4 1.4 0 0 1 2.6 1l-1.2 5.5 3.5 4V21"/>',
    dove: '<path d="M3 13c3 0 5.5-1.5 7-4.5L12 4l1.5 4.5c3.5.5 6 2.5 7.5 5.5-2.5-.5-4 0-5.5 1.5-2 2-4.5 3-7.5 3l-3 2.5.5-3.5C4 16.5 3 15 3 13z"/>',
    lamp: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2v.5h5V16c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
    mountain: '<path d="m3 20 6.5-11 4 6.5 2.5-3.5L21 20z"/><path d="m8 11.5 1.5 1.5 1.5-1.5"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
    cross: '<path d="M12 3v18M7 8.5h10"/>',
    sunrise: '<path d="M4 18h16M7 14.5a5 5 0 0 1 10 0M12 4v4M5 9l1.6 1.4M19 9l-1.6 1.4M2.5 14.5h2M19.5 14.5h2"/>',
    leaf: '<path d="M5 19c0-8 5-13.5 15-14.5-.5 10-6 15-14 15"/><path d="M5 19c2.5-4 5.5-7 9-9"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    'hand-heart': '<path d="M3 14h3l4 3h5a2 2 0 0 0 0-4h-3.5"/><path d="M6 14v6M15 13l5.2-2.5a1.7 1.7 0 0 1 1.6 3L15 18H10"/><path d="M14.5 9.5S11 7.4 11 5.2A2 2 0 0 1 14.5 4a2 2 0 0 1 3.5 1.2c0 2.2-3.5 4.3-3.5 4.3z"/>',
    wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14.5c1 1.4 2.4 2 4 2s3-.6 4-2M9 9.5h.01M15 9.5h.01"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    scroll: '<path d="M7 4h11a2 2 0 0 1 2 2v1h-4M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8M7 4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2"/><path d="M11 9h5M11 13h5"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    shieldok: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    database: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>'
  };
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.info}</svg>`;

  // ---------- Utilidades ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tint = (ic, color, sm) => `<span class="tint t-${color || 'blue'} ${sm ? 'sm' : ''}">${icon(ic)}</span>`;
  const fmtDate = (d, o) => d.toLocaleDateString('es', o || { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const ago = t => {
    const s = (Date.now() - t) / 1000;
    if (s < 60) return 'hace un momento';
    if (s < 3600) return `hace ${Math.round(s / 60)} min`;
    if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
    if (s < 86400 * 7) return `hace ${Math.round(s / 86400)} d`;
    return new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short' });
  };

  function toast(msg, ic = 'check') {
    const box = $('#toasts'); if (!box) return;
    const t = document.createElement('div');
    t.className = 'toast'; t.innerHTML = icon(ic) + '<span></span>'; t.lastChild.textContent = msg;
    box.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, 2400);
  }

  // ---------- Hojas modales ----------
  const sheets = [];
  function sheet({ title, body, foot, cls = '', onClose }) {
    const scrim = document.createElement('div');
    scrim.className = 'scrim';
    scrim.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="grip"></div>
      <div class="sheet-h"><h3>${esc(title)}</h3><button class="iconbtn" data-close aria-label="Cerrar">${icon('x')}</button></div>
      <div class="sheet-b"></div>${foot !== undefined ? '<div class="sheet-f"></div>' : ''}</div>`;
    const el = scrim.firstElementChild;
    const b = $('.sheet-b', el);
    if (typeof body === 'string') b.innerHTML = body; else if (body) b.appendChild(body);
    if (foot !== undefined) { const f = $('.sheet-f', el); if (typeof foot === 'string') f.innerHTML = foot; else f.appendChild(foot); }
    const api = {
      el, body: b,
      close() { if (!scrim.isConnected) return; scrim.remove(); sheets.splice(sheets.indexOf(api), 1); document.removeEventListener('keydown', key); onClose && onClose(); }
    };
    const key = e => { if (e.key === 'Escape' && sheets[sheets.length - 1] === api) api.close(); };
    scrim.addEventListener('click', e => { if (e.target === scrim || e.target.closest('[data-close]')) api.close(); });
    document.addEventListener('keydown', key);
    document.body.appendChild(scrim);
    sheets.push(api);
    setTimeout(() => { const f = el.querySelector('[autofocus]'); if (f) f.focus(); }, 50);
    return api;
  }
  const closeSheets = () => sheets.slice().forEach(s => s.close());

  function confirmBox(title, msg, okText = 'Confirmar', danger = false) {
    return new Promise(res => {
      let r = false;
      const s = sheet({
        title, cls: 'small', body: `<p style="margin:0;color:var(--ink-2)">${esc(msg)}</p>`,
        foot: `<button class="btn" data-close>Cancelar</button><button class="btn ${danger ? 'danger' : 'pri'}" data-ok>${esc(okText)}</button>`,
        onClose: () => res(r)
      });
      $('[data-ok]', s.el).onclick = () => { r = true; s.close(); };
    });
  }
  function promptBox(title, label, value = '', okText = 'Guardar', multiline = false) {
    return new Promise(res => {
      let r = null;
      const s = sheet({
        title, cls: 'small',
        body: `<label class="field">${esc(label)}${multiline ? `<textarea class="input" autofocus>${esc(value)}</textarea>` : `<input class="input" autofocus value="${esc(value)}">`}</label>`,
        foot: `<button class="btn" data-close>Cancelar</button><button class="btn pri" data-ok>${esc(okText)}</button>`,
        onClose: () => res(r)
      });
      const inp = $('.input', s.el);
      const ok = () => { r = inp.value.trim(); s.close(); };
      $('[data-ok]', s.el).onclick = ok;
      if (!multiline) inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
    });
  }

  // ---------- Preferencias ----------
  const DEFAULTS = {
    theme: 'auto', fontSize: 20, lineHeight: 1.8, font: 'serif', layout: 'lines', numbers: true,
    version: 'rv1909', voice: '', rate: 1, preferSpanish: true, autoscroll: true, name: '',
    planType: '3t', planStart: null, reminder: false
  };
  const prefs = () => Object.assign({}, DEFAULTS, St.kv('prefs', {}));
  function setPref(k, v) { const p = prefs(); p[k] = v; St.setKv('prefs', p); applyPrefs(); }
  function applyPrefs() {
    const p = prefs(), root = document.documentElement;
    let th = p.theme;
    if (th === 'auto') th = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    root.dataset.theme = th;
    root.style.setProperty('--read-size', p.fontSize + 'px');
    root.style.setProperty('--read-lh', p.lineHeight);
    root.style.setProperty('--read-font', p.font === 'sans' ? 'var(--sans)' : 'var(--serif)');
    const meta = $('meta[name=theme-color]'); if (meta) meta.content = th === 'dark' ? '#0E131D' : th === 'sepia' ? '#F1E7D2' : '#F8F5EE';
    MB.TTS.configure({ rate: p.rate, voiceName: p.voice, preferSpanish: p.preferSpanish });
  }

  // ---------- Historial ----------
  const HMAX = { chapter: 300, verse: 200, plan: 400, search: 60 };
  function addHistory(type, data) {
    const all = St.all('history').filter(h => h.type === type).sort((a, b) => b.t - a.t);
    const last = all[0];
    if (last && last.label === data.label && Date.now() - last.t < 6 * 3600e3) { last.t = Date.now(); Object.assign(last, data); St.put('history', last); return; }
    St.put('history', Object.assign({ id: St.uid(), type, t: Date.now() }, data));
    all.slice(HMAX[type] - 1).forEach(h => St.del('history', h.id));
  }

  // ---------- Copiar / compartir ----------
  const versionTag = () => Bi.version().short || 'RV 1909';
  function passageText(keys) {
    const ks = keys.slice().sort((a, b) => a - b);
    const body = ks.map(k => { const [b, c, v] = Bi.dec(k); return (ks.length > 1 ? v + ' ' : '') + (Bi.text(b, c, v) || ''); }).filter(s => s.trim()).join(' ');
    return { body, ref: R.formatList(ks) };
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
      ta.remove(); return ok;
    }
  }
  async function copyKeys(keys) {
    const { body, ref } = passageText(keys);
    toast(await copyText(`«${body}» — ${ref} (${versionTag()})`) ? 'Texto copiado' : 'No se pudo copiar', 'copy');
  }
  async function shareKeys(keys) {
    const { body, ref } = passageText(keys);
    const text = `«${body}» — ${ref} (${versionTag()})`;
    if (navigator.share) { try { await navigator.share({ title: ref, text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    toast(await copyText(text) ? 'Copiado para compartir' : 'No se pudo compartir', 'share');
  }

  /** Guarda un archivo: dentro de claude.ai usa la capacidad «downloads»; fuera, un enlace de descarga */
  async function saveFile(filename, blob) {
    try {
      const dl = globalThis.claude && globalThis.claude.use ? await globalThis.claude.use('downloads') : null;
      if (dl) { await dl.save({ filename, data: blob }); return true; }
    } catch (e) { if (e && e.code === 'declined') return false; if (e && e.code === 'host_unavailable') { toast('Abre Mi Biblia en un navegador para guardar archivos', 'info'); return false; } }
    const url = URL.createObjectURL(blob), l = document.createElement('a');
    l.href = url; l.download = filename; document.body.appendChild(l); l.click(); l.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  }

  // ---------- Enrutador ----------
  const routes = [];
  let current = null;
  function route(pattern, handler, nav) { routes.push({ pattern, handler, nav }); }
  function parseHash() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const [path, qs] = h.split('?');
    const q = {}; (qs || '').split('&').filter(Boolean).forEach(kv => { const [k, v] = kv.split('='); q[k] = decodeURIComponent((v || '').replace(/\+/g, ' ')); });
    return { path: path || '', q };
  }
  function go(path, q) {
    const qs = q ? '?' + Object.entries(q).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&') : '';
    const h = '#/' + path + (qs.length > 1 ? qs : '');
    if (location.hash === h) dispatch(); else location.hash = h;
  }
  function dispatch() {
    const { path, q } = parseHash();
    closeSheets();
    const view = $('#view');
    for (const r of routes) {
      const m = path.match(r.pattern);
      if (m) {
        if (current && current.leave) try { current.leave(); } catch (e) { console.error(e); }
        current = { name: r.nav };
        $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === r.nav));
        view.style.scrollBehavior = 'auto'; view.scrollTop = 0; view.style.scrollBehavior = '';
        // Contenedor nuevo en cada vista: los manejadores de eventos no se acumulan
        view.innerHTML = '';
        const host = document.createElement('div');
        view.appendChild(host);
        try { const res = r.handler(host, m, q); if (res && res.leave) current.leave = res.leave; }
        catch (e) { console.error(e); host.innerHTML = `<div class="wrap narrow"><div class="empty">${tint('info', 'rose')}<p>Ocurrió un error al mostrar esta sección.</p><p class="tiny">${esc(e.message)}</p><a class="btn" href="#/">Volver al inicio</a></div></div>`; }
        return;
      }
    }
    go('');
  }

  /** Vuelve a dibujar la vista actual conservando el desplazamiento */
  function refresh() { const v = $('#view'), y = v.scrollTop; dispatch(); v.style.scrollBehavior = 'auto'; v.scrollTop = y; v.style.scrollBehavior = ''; }

  MB.UI = {
    icon, $, $$, esc, tint, fmtDate, cap, ago, toast, sheet, closeSheets, confirmBox, promptBox,
    prefs, setPref, applyPrefs, addHistory, passageText, copyText, copyKeys, shareKeys, versionTag,
    route, go, dispatch, refresh, parseHash, saveFile
  };
})(globalThis.MB);
