/* ============================================================
   INTERFAZ: LECTOR BÍBLICO
   Ruta: #/leer/<cita[;cita…]>?v=<claves resaltadas>&plan=<día.parte>&at=<clave>
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible, R = MB.Refs, UI = MB.UI, X = MB.Xref, T = MB.TTS, L = MB.Lib, C = MB.Content;
  const { icon, esc, $, $$, tint } = UI;

  // ---------------- Selector de libro / capítulo / versículos ----------------
  function openPicker(opts = {}) {
    const st = { b: opts.b !== undefined ? opts.b : -1, c: 0, v1: 0, v2: 0, test: opts.b >= 39 ? 'NT' : 'AT', filter: '' };
    const s = UI.sheet({ title: 'Elegir pasaje', cls: 'wide', body: '<div></div>' });
    const root = s.body.firstChild;
    const readSet = new Set();
    for (const h of MB.Store.all('history')) if (h.type === 'chapter' && h.chapters) h.chapters.forEach(x => readSet.add(x));
    function render() {
      let h = '';
      if (st.b < 0) {
        h += `<div class="row" style="margin-bottom:12px"><div class="seg">${['AT', 'NT'].map(t => `<button data-t="${t}" class="${st.test === t ? 'on' : ''}">${t === 'AT' ? 'Antiguo Testamento' : 'Nuevo Testamento'}</button>`).join('')}</div>
          <input class="input" style="flex:1;min-width:160px" placeholder="Filtrar libros…" data-f value="${esc(st.filter)}" autofocus></div>`;
        const n = Bi.norm(st.filter);
        let grp = '';
        const [a, z] = st.filter ? [0, 66] : st.test === 'AT' ? [0, 39] : [39, 66];
        let body = '';
        for (let b = a; b < z; b++) {
          if (n && !Bi.norm(Bi.name(b)).includes(n)) continue;
          if (Bi.group(b) !== grp) { if (grp) body += '</div>'; grp = Bi.group(b); body += `<div class="grp">${grp}</div><div class="bookgrid">`; }
          body += `<button data-b="${b}" class="${opts.cur && opts.cur[0] === b ? 'on' : ''}">${esc(Bi.name(b))}</button>`;
        }
        h += body ? body + '</div>' : '<p class="muted">Ningún libro coincide.</p>';
      } else if (!st.c) {
        h += `<div class="row" style="margin-bottom:14px"><button class="btn sm ghost" data-back="b">${icon('chev-l', 's')} Libros</button><b style="font:600 1.2rem var(--serif)">${esc(Bi.name(st.b))}</b><span class="muted tiny">${Bi.chapters(st.b)} capítulos</span></div><div class="numgrid">`;
        for (let c = 1; c <= Bi.chapters(st.b); c++) h += `<button data-c="${c}" class="${opts.cur && opts.cur[0] === st.b && opts.cur[1] === c ? 'on' : ''} ${readSet.has(st.b * 1000 + c) ? 'read' : ''}">${c}</button>`;
        h += '</div><p class="tiny muted" style="margin-top:12px">Consejo: después de elegir el capítulo puedes leerlo completo o seleccionar un rango de versículos.</p>';
      } else {
        const n = Bi.verses(st.b, st.c);
        h += `<div class="row" style="margin-bottom:10px"><button class="btn sm ghost" data-back="c">${icon('chev-l', 's')} Capítulos</button><b style="font:600 1.2rem var(--serif)">${esc(Bi.name(st.b))} ${st.c}</b></div>
          <div class="row" style="margin-bottom:14px"><button class="btn pri" data-open="ch">${icon('book-open', 's')} Leer capítulo completo</button>
          ${st.c < Bi.chapters(st.b) ? `<button class="btn" data-open="multi">Leer varios capítulos…</button>` : ''}</div>
          <p class="tiny muted" style="margin:0 0 8px">O toca el versículo inicial y el final para abrir un rango:</p><div class="numgrid">`;
        for (let v = 1; v <= n; v++) {
          const on = v === st.v1 || v === st.v2, inn = st.v1 && st.v2 && v > st.v1 && v < st.v2;
          h += `<button data-v="${v}" class="${on ? 'on' : inn ? 'in' : ''}" ${Bi.isEmpty(st.b, st.c, v) ? 'disabled style="opacity:.3"' : ''}>${v}</button>`;
        }
        h += `</div><div class="row" style="margin-top:14px"><span class="muted tiny" style="flex:1">${st.v1 ? 'Seleccionado: ' + esc(R.format(R.make(st.b, st.c, st.v1, st.c, st.v2 || st.v1))) : ''}</span>
          <button class="btn pri" data-open="range" ${st.v1 ? '' : 'disabled'}>Abrir selección</button></div>`;
      }
      root.innerHTML = h;
      const f = $('[data-f]', root);
      if (f) { f.oninput = () => { st.filter = f.value; const pos = f.selectionStart; render(); const g = $('[data-f]', root); g.focus(); g.setSelectionRange(pos, pos); }; }
    }
    function pick(p, extra) {
      s.close();
      if (opts.onPick) return opts.onPick(p);
      UI.go('leer/' + R.format(p), extra);
    }
    root.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.t) { st.test = t.dataset.t; render(); }
      else if (t.dataset.b) { st.b = +t.dataset.b; st.c = 0; render(); s.body.scrollTop = 0; }
      else if (t.dataset.back === 'b') { st.b = -1; st.c = 0; render(); }
      else if (t.dataset.back === 'c') { st.c = 0; st.v1 = st.v2 = 0; render(); }
      else if (t.dataset.c) { st.c = +t.dataset.c; st.v1 = st.v2 = 0; render(); s.body.scrollTop = 0; }
      else if (t.dataset.v) {
        const v = +t.dataset.v;
        if (!st.v1 || st.v2) { st.v1 = v; st.v2 = 0; }
        else if (v < st.v1) { st.v2 = st.v1; st.v1 = v; }
        else st.v2 = v;
        render();
      } else if (t.dataset.open === 'ch') pick(R.chapter(st.b, st.c));
      else if (t.dataset.open === 'range') pick(R.make(st.b, st.c, st.v1, st.c, st.v2 || st.v1));
      else if (t.dataset.open === 'multi') {
        UI.promptBox('Leer varios capítulos', `¿Hasta qué capítulo de ${Bi.name(st.b)}? (${st.c + 1}–${Bi.chapters(st.b)})`, String(Math.min(st.c + 2, Bi.chapters(st.b))), 'Abrir').then(v => {
          const n = parseInt(v, 10);
          if (!n) return;
          if (n <= st.c || n > Bi.chapters(st.b)) return UI.toast('Capítulo final no válido', 'info');
          pick(R.make(st.b, st.c, 1, n));
        });
      }
    });
    if (opts.b !== undefined && opts.b >= 0 && opts.c) st.c = opts.c;
    render();
  }

  // ---------------- Referencias relacionadas (HTML) ----------------
  function xrItem(k, badge) {
    const [b, c, v] = Bi.dec(k);
    return `<button class="xr" data-go="${k}">${badge ? `<span class="badge ${badge[1] || ''}">${esc(badge[0])}</span>` : ''}<b>${esc(R.fmtVerse(b, c, v))}</b><span>${esc(Bi.text(b, c, v) || '')}</span></button>`;
  }
  function group(title, items, note, limit = 5) {
    if (!items.length) return '';
    const first = items.slice(0, limit).join(''), rest = items.slice(limit).join('');
    return `<div class="rgroup"><h4><span>${title}</span><span>${items.length}</span></h4>${note ? `<p class="tiny muted" style="margin:-4px 0 8px">${note}</p>` : ''}${first}${rest ? `<div hidden>${rest}</div><button class="more-btn" data-more>Ver ${items.length - limit} más</button>` : ''}</div>`;
  }
  function relatedHTML(keys) {
    const [b, c, v] = Bi.dec(keys[0]);
    const r = X.related(keys);
    const label = R.formatList(keys);
    let h = `<p class="sub">Toca una cita para abrir el pasaje.</p>`;
    h += group('Referencias cruzadas · mismo libro', r.sameBook.map(k => xrItem(k)));
    h += group('Referencias cruzadas · otros libros', r.otherBooks.map(k => xrItem(k)));
    h += group('Remiten a este versículo', r.inverse.map(k => xrItem(k)), 'Versículos cuya lista de referencias incluye este texto.', 3);
    h += group('Comparten referencias', r.shared.map(x => xrItem(x.k, [x.n + ' en común'])), 'Calculado: pasajes que remiten a varias de las mismas referencias.', 3);
    const topics = keys.length ? C.topicsFor(b, c, v) : [];
    if (topics.length) {
      const own = new Set(keys);
      const items = [];
      topics.forEach(t => t.passages.forEach(p => { const k = Bi.key(...p.s); if (!own.has(k) && !items.some(i => i.k === k)) items.push({ k, t, p }); }));
      h += `<div class="rgroup"><h4><span>Relación temática</span><span>${items.length}</span></h4><p class="tiny muted" style="margin:-4px 0 8px">Del catálogo temático de Mi Biblia (no forma parte de la base de referencias): ${topics.map(t => `<a href="#/temas/${t.id}">${esc(t.name)}</a>`).join(', ')}.</p>
        ${items.slice(0, 6).map(i => `<button class="xr" data-pass="${esc(R.format(i.p))}"><span class="badge gold">${esc(i.t.name)}</span><b>${esc(R.format(i.p))}</b><span>${esc(Bi.text(...i.p.s))}</span></button>`).join('')}</div>`;
    }
    if (!r.total && !r.inverse.length && !topics.length) h += `<div class="empty" style="padding:20px 0">${tint('link', 'teal')}<p class="tiny">La base de datos no registra referencias cruzadas para ${esc(label)}.</p></div>`;
    return h;
  }
  function chapterLinksHTML(passages) {
    const top = X.chapterLinks(passages);
    if (!top.length) return '<p class="tiny muted">Sin conexiones registradas.</p>';
    return `<div class="chips">${top.map(t => `<button class="chip" data-ch="${t.b}.${t.c}">${esc(Bi.name(t.b))} ${t.c} <small>${t.n}</small></button>`).join('')}</div>`;
  }
  function bindRelated(el) {
    el.addEventListener('click', e => {
      const m = e.target.closest('[data-more]');
      if (m) { m.previousElementSibling.hidden = false; m.remove(); return; }
      const g = e.target.closest('[data-go]');
      if (g) { const [b, c, v] = Bi.dec(+g.dataset.go); UI.go('leer/' + Bi.name(b) + ' ' + c, { v: v, at: +g.dataset.go }); return; }
      const p = e.target.closest('[data-pass]');
      if (p) { const ps = R.parse(p.dataset.pass); UI.go('leer/' + Bi.name(ps.s[0]) + ' ' + ps.s[1], { v: ps.s[2] + (R.count(ps) > 1 ? '-' + ps.e[2] : ''), at: Bi.key(...ps.s) }); return; }
      const ch = e.target.closest('[data-ch]');
      if (ch) { const [b, c] = ch.dataset.ch.split('.').map(Number); UI.go('leer/' + Bi.name(b) + ' ' + c); }
    });
  }
  function openRelated(keys) {
    const s = UI.sheet({ title: 'Relacionadas con ' + R.formatList(keys), body: relatedHTML(keys) });
    bindRelated(s.body);
  }

  // ---------------- Favoritos y notas (diálogos) ----------------
  function favDialog(p, onDone) {
    const existing = L.Favs.get(p);
    L.Folders.ensure();
    const folders = L.Folders.all();
    let folder = existing ? existing.folder : (folders[0] ? folders[0].id : '');
    const body = `<p style="margin:0 0 12px"><b>${esc(R.format(p))}</b></p>
      <div class="field">Carpeta<div class="chips" data-fold>${[{ id: '', name: 'Sin carpeta' }].concat(folders).map(f => `<button class="chip ${f.id === folder ? 'on' : ''}" data-id="${f.id}">${esc(f.name)}</button>`).join('')}<button class="chip" data-new>${icon('plus', 's')} Nueva</button></div></div>
      <label class="field" style="margin-top:14px">Nota del favorito (opcional)<textarea class="input" data-note placeholder="¿Por qué es importante este pasaje para ti?">${esc(existing ? existing.note : '')}</textarea></label>`;
    const s = UI.sheet({
      title: existing ? 'Editar favorito' : 'Agregar a favoritos', cls: 'small', body,
      foot: `${existing ? `<button class="btn danger" data-del>${icon('trash', 's')} Quitar</button><span class="spacer"></span>` : ''}<button class="btn" data-close>Cancelar</button><button class="btn pri" data-ok>Guardar</button>`
    });
    s.el.addEventListener('click', async e => {
      const c = e.target.closest('[data-fold] [data-id]');
      if (c) { folder = c.dataset.id; $$('[data-fold] [data-id]', s.el).forEach(x => x.classList.toggle('on', x === c)); }
      if (e.target.closest('[data-new]')) {
        const n = await UI.promptBox('Nueva carpeta', 'Nombre', '', 'Crear');
        if (n) { folder = L.Folders.add(n); s.close(); favDialog(p, onDone); const f = L.Favs.get(p); if (!f) { /* se guarda al pulsar Guardar */ } }
      }
      if (e.target.closest('[data-ok]')) { L.Favs.add(p, folder, $('[data-note]', s.el).value.trim()); UI.toast('Guardado en favoritos', 'heart'); s.close(); onDone && onDone(); }
      if (e.target.closest('[data-del]')) { L.Favs.remove(existing.id); UI.toast('Favorito eliminado', 'trash'); s.close(); onDone && onDone(); }
    });
  }
  function noteDialog(k, onDone) {
    const [b, c, v] = Bi.dec(k);
    const cur = L.Notes.get(k);
    const s = UI.sheet({
      title: 'Nota personal · ' + R.fmtVerse(b, c, v), cls: 'small',
      body: `<blockquote style="margin:0 0 14px;font:1rem/1.6 var(--serif);color:var(--ink-2);border-left:3px solid var(--gold);padding-left:12px">${esc(Bi.text(b, c, v))}</blockquote>
        <textarea class="input" data-note autofocus placeholder="Escribe tu reflexión, una oración o un apunte de estudio…">${esc(cur)}</textarea>`,
      foot: `${cur ? `<button class="btn danger" data-del>${icon('trash', 's')} Borrar</button><span class="spacer"></span>` : ''}<button class="btn" data-close>Cancelar</button><button class="btn pri" data-ok>Guardar nota</button>`
    });
    s.el.addEventListener('click', e => {
      if (e.target.closest('[data-ok]')) { L.Notes.set(k, $('[data-note]', s.el).value); UI.toast('Nota guardada', 'note'); s.close(); onDone && onDone(); }
      if (e.target.closest('[data-del]')) { L.Notes.set(k, ''); UI.toast('Nota borrada', 'trash'); s.close(); onDone && onDone(); }
    });
  }

  // ---------------- Opciones de presentación ----------------
  function displaySheet(onChange) {
    const s = UI.sheet({ title: 'Presentación del texto', cls: 'small', body: '<div class="opt-list"></div>' });
    const root = s.body.firstChild;
    const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-k="${k}" data-v="${v}" class="${String(UI.prefs()[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    function render() {
      const p = UI.prefs();
      root.innerHTML = `
        <div class="set-row"><div class="lbl"><b>Tamaño de letra</b><small>${p.fontSize}px</small></div><div class="row"><button class="iconbtn" data-size="-1" aria-label="Reducir">${icon('minus')}</button><button class="iconbtn" data-size="1" aria-label="Aumentar">${icon('plus')}</button></div></div>
        <div class="set-row"><div class="lbl"><b>Interlineado</b></div>${seg('lineHeight', [[1.55, 'Compacto'], [1.8, 'Normal'], [2.1, 'Amplio']])}</div>
        <div class="set-row"><div class="lbl"><b>Tipografía</b></div>${seg('font', [['serif', 'Clásica'], ['sans', 'Moderna']])}</div>
        <div class="set-row"><div class="lbl"><b>Disposición</b></div>${seg('layout', [['lines', 'Versículos'], ['para', 'Párrafo']])}</div>
        <div class="set-row"><div class="lbl"><b>Números de versículo</b></div><button class="switch ${p.numbers ? 'on' : ''}" data-tog="numbers" aria-label="Números de versículo"></button></div>
        <div class="set-row"><div class="lbl"><b>Tema</b></div>${seg('theme', [['light', 'Claro'], ['sepia', 'Sepia'], ['dark', 'Oscuro'], ['auto', 'Auto']])}</div>
        <div class="set-row"><div class="lbl"><b>Modo lectura</b><small>Oculta todo lo que no es el texto</small></div><button class="btn sm" data-focus>${icon('focus', 's')} ${document.body.classList.contains('focus') ? 'Salir' : 'Activar'}</button></div>`;
    }
    root.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      const p = UI.prefs();
      if (t.dataset.size) UI.setPref('fontSize', Math.max(14, Math.min(34, p.fontSize + 2 * +t.dataset.size)));
      else if (t.dataset.k) { const v = t.dataset.v; UI.setPref(t.dataset.k, isNaN(+v) ? v : +v); }
      else if (t.dataset.tog) UI.setPref(t.dataset.tog, !p[t.dataset.tog]);
      else if (t.dataset.focus !== undefined) { toggleFocus(); s.close(); return; }
      render(); onChange && onChange();
    });
    render();
  }
  function toggleFocus(force) {
    const on = force !== undefined ? force : !document.body.classList.contains('focus');
    document.body.classList.toggle('focus', on);
    const b = $('[data-act=focus]'); if (b) b.innerHTML = icon(on ? 'focus-x' : 'focus');
    if (on) UI.toast('Modo lectura activado · pulsa Esc para salir', 'focus');
  }

  // ---------------- Vista del lector ----------------
  function chapterStep(b, c, d) {
    c += d;
    if (c < 1) { if (b === 0) return null; b--; c = Bi.chapters(b); }
    else if (c > Bi.chapters(b)) { if (b === 65) return null; b++; c = 1; }
    return [b, c];
  }

  function view(el, m, q) {
    let passages = (m[1] || '').split(';').map(s => s.trim()).filter(Boolean).map(R.parse).filter(p => p && !p.err && p.s);
    if (!passages.length) {
      const lp = L.LastPos.get();
      if (lp && lp.path && m[1] === '') { UI.go(lp.path, lp.key ? { at: lp.key } : undefined); return; }
      if (m[1]) { UI.toast('No se reconoció la cita', 'info'); }
      passages = [R.chapter(0, 1)];
    }
    const pathStr = 'leer/' + passages.map(p => R.format(p)).join(';');
    const label = passages.map(p => R.format(p)).join('; ');
    const plan = q.plan ? q.plan.split('.').map(Number) : null;
    const sel = new Set();
    const highlight = new Set();
    if (q.v) {
      const p0 = passages[0], [hb, hc] = p0.s;
      const [a, z] = String(q.v).split('-').map(Number);
      for (let v = a; v <= (z || a); v++) if (Bi.exists(hb, hc, v)) highlight.add(Bi.key(hb, hc, v));
    }
    const allKeys = [];
    passages.forEach(p => { for (const [b, c, v] of Bi.walk(p)) allKeys.push(Bi.key(b, c, v)); });
    document.title = label + ' · Mi Biblia';

    function versesHTML() {
      const favs = L.Favs.verseKeys(), notes = L.Notes.keys(), p = UI.prefs();
      let h = '', lastCh = null, first = true;
      const multiCh = new Set(allKeys.map(k => Math.floor(k / 1000))).size > 1;
      for (const k of allKeys) {
        const [b, c, v] = Bi.dec(k), ch = b * 1000 + c;
        if (ch !== lastCh) {
          if (lastCh !== null) h += '</div></section>';
          const pp = passages.find(x => R.contains(x, b, c, v));
          const partial = pp && !(pp.s[0] === b && pp.s[1] === c && pp.s[2] > 1) && !(pp.e[0] === b && pp.e[1] === c && pp.e[2] < Bi.verses(b, c)) ? '' : 'partial';
          h += `<section class="chap" data-ch="${b}.${c}"><header class="chap-h">${first || multiCh ? `<span class="kicker">${esc(Bi.group(b))}</span>` : ''}<h2>${esc(Bi.name(b))}<span class="num">Capítulo ${c}</span></h2>
            ${partial ? `<p class="tiny muted" style="margin:10px 0 0">Mostrando una parte del capítulo · <a href="#/leer/${encodeURIComponent(Bi.name(b) + ' ' + c)}?at=${k}">Ver capítulo completo</a></p>` : ''}</header>
            <div class="verses ${p.layout === 'para' ? 'para' : 'lines'} ${p.numbers ? '' : 'nonum'}">`;
          lastCh = ch; first = false;
        }
        const t = Bi.text(b, c, v) || '';
        const cls = ['v'];
        if (!t.trim()) cls.push('empty');
        if (favs.has(k)) cls.push('fav');
        if (sel.has(k)) cls.push('sel');
        h += `<span class="${cls.join(' ')}" data-k="${k}"><sup class="n">${v}</sup>${esc(t)}${notes.has(k) ? `<button class="note-dot" data-note="${k}" aria-label="Ver nota">${icon('note')}</button>` : ''}</span>${p.layout === 'para' ? ' ' : ''}`;
      }
      return h + '</div></section>';
    }

    const first = passages[0], last = passages[passages.length - 1];
    const prev = chapterStep(first.s[0], first.s[1], -1), next = chapterStep(last.e[0], last.e[1], 1);
    const planInfo = plan && MB.Lib.PlanState.plan().days[plan[0] - 1] ? MB.Lib.PlanState.plan().def.tracks[plan[1]] : null;
    const chapFav = () => L.Favs.has(passages[0]);

    el.innerHTML = `<div class="reader">
      <div class="rmain">
        <div class="rtool">
          <button class="pick" data-act="pick" aria-label="Elegir libro y capítulo">${icon('book-open', 's')}<span>${esc(label)}</span>${icon('chev-d', 's')}</button>
          <button class="iconbtn" data-act="prev" ${prev ? '' : 'disabled'} aria-label="Capítulo anterior" title="Capítulo anterior">${icon('chev-l')}</button>
          <button class="iconbtn" data-act="next" ${next ? '' : 'disabled'} aria-label="Capítulo siguiente" title="Capítulo siguiente">${icon('chev-r')}</button>
          <span class="spacer"></span>
          <button class="listen-btn" data-act="listen" aria-label="Escuchar el pasaje" title="Escuchar el pasaje en voz alta">${icon('speaker')}<span>Escuchar</span></button>
          <button class="iconbtn" data-act="display" aria-label="Presentación del texto" title="Presentación">${icon('type')}</button>
          <button class="iconbtn hide-s ${chapFav() ? 'on' : ''}" data-act="favch" aria-label="Guardar pasaje en favoritos" title="Guardar pasaje">${icon(chapFav() ? 'bookmark-f' : 'bookmark')}</button>
          <button class="iconbtn hide-s" data-act="focus" aria-label="Modo lectura" title="Modo lectura">${icon(document.body.classList.contains('focus') ? 'focus-x' : 'focus')}</button>
        </div>
        <div class="qsel" data-qsel aria-label="Selección rápida">
          <label>Libro<select data-q="b">${[[0, 39, 'Antiguo Testamento'], [39, 66, 'Nuevo Testamento']].map(([a, z, t]) => `<optgroup label="${t}">${Array.from({ length: z - a }, (_, i) => `<option value="${a + i}" ${a + i === first.s[0] ? 'selected' : ''}>${esc(Bi.name(a + i))}</option>`).join('')}</optgroup>`).join('')}</select></label>
          <label>Capítulo<select data-q="c"></select></label>
          <label>Hasta cap.<select data-q="ce"></select></label>
          <label>Versículo<select data-q="v1"></select></label>
          <label>Hasta<select data-q="v2"></select></label>
        </div>
        <article class="page">
          ${planInfo ? `<div class="banner">${icon('calendar')}<div><b>Plan anual · Día ${plan[0]}</b> · ${esc(planInfo.name)}</div></div>` : ''}
          <div data-verses>${versesHTML()}</div>
          ${planInfo ? `<div class="done-box" data-donebox></div>` : ''}
          <nav class="chapnav">
            ${prev ? `<button class="btn prev" data-act="prev">${icon('chev-l')}<span><small>Anterior</small>${esc(Bi.name(prev[0]))} ${prev[1]}</span></button>` : '<span></span>'}
            ${next ? `<button class="btn next" data-act="next"><span><small>Siguiente</small>${esc(Bi.name(next[0]))} ${next[1]}</span>${icon('chev-r')}</button>` : '<span></span>'}
          </nav>
        </article>
      </div>
      <aside class="aside" data-aside></aside>
    </div>`;

    // --- Selección rápida en una sola fila (libro, capítulo, hasta capítulo, versículos) ---
    (function quickSelect() {
      const box = $('[data-qsel]', el), q2 = k => $(`[data-q=${k}]`, box);
      const single = passages.length === 1 && first.s[0] === first.e[0];
      const b = first.s[0], c = first.s[1], ce = single ? first.e[1] : c;
      const multi = ce > c, whole = single && first.s[2] === 1 && first.e[2] === Bi.verses(b, ce);
      const opt = (v, l, sel) => `<option value="${v}" ${sel ? 'selected' : ''}>${l}</option>`;
      const range = (a, z, cur) => Array.from({ length: z - a + 1 }, (_, i) => opt(a + i, a + i, a + i === cur)).join('');
      q2('c').innerHTML = range(1, Bi.chapters(b), c);
      q2('ce').innerHTML = opt('', 'Solo este', !multi) + (c < Bi.chapters(b) ? range(c + 1, Bi.chapters(b), multi ? ce : -1) : '');
      q2('v1').innerHTML = opt('', 'Todos', whole || multi) + (multi ? '' : range(1, Bi.verses(b, c), whole ? -1 : first.s[2]));
      q2('v2').innerHTML = opt('', 'Fin', whole || multi) + (multi || whole ? '' : range(first.s[2], Bi.verses(b, c), first.e[2]));
      q2('v1').disabled = q2('v2').disabled = multi;
      q2('v2').disabled = multi || whole;
      box.addEventListener('change', e => {
        const k = e.target.dataset.q, nb = +q2('b').value;
        if (k === 'b') return UI.go('leer/' + Bi.name(nb) + ' 1');
        const nc = +q2('c').value;
        if (k === 'c') return UI.go('leer/' + Bi.name(nb) + ' ' + nc);
        if (k === 'ce') return UI.go('leer/' + R.format(q2('ce').value ? R.make(nb, nc, 1, +q2('ce').value) : R.chapter(nb, nc)));
        const v1 = +q2('v1').value;
        if (!v1) return UI.go('leer/' + Bi.name(nb) + ' ' + nc);
        const v2 = k === 'v1' ? v1 : Math.max(v1, +q2('v2').value || Bi.verses(nb, nc));
        UI.go('leer/' + R.format(R.make(nb, nc, v1, nc, v2)));
      });
    })();

    const aside = $('[data-aside]', el), versesBox = $('[data-verses]', el);
    bindRelated(aside);

    function renderAside() {
      if (sel.size) {
        const keys = [...sel].sort((a, b) => a - b);
        aside.innerHTML = `<div class="panel"><h3>${icon('link', 's')} Relacionadas</h3><p class="sub" style="margin-bottom:0"><b>${esc(R.formatList(keys))}</b></p>${relatedHTML(keys.slice(0, 8))}</div>`;
      } else {
        aside.innerHTML = `<div class="panel"><h3>${icon('link', 's')} Referencias del pasaje</h3><p class="sub">Toca cualquier versículo para ver sus referencias cruzadas, pasajes relacionados y temas.</p>
          <div class="rgroup"><h4><span>Capítulos más conectados</span></h4>${chapterLinksHTML(passages)}</div></div>`;
      }
    }

    function renderDone() {
      const box = $('[data-donebox]', el); if (!box) return;
      const [n, p] = plan, done = L.PlanState.isDone(n, p);
      const np = L.PlanState.nextPending();
      box.innerHTML = done
        ? `${tint('check', 'green')}<div style="flex:1;min-width:180px"><b>¡Lectura completada!</b><div class="tiny muted">Día ${n} · ${esc(planInfo.name)}</div></div>
           <button class="btn sm ghost" data-act="undone">Desmarcar</button>${np ? `<button class="btn pri" data-act="nextplan">Siguiente lectura ${icon('arrow', 's')}</button>` : ''}`
        : `${tint('calendar', 'amber')}<div style="flex:1;min-width:180px"><b>¿Terminaste esta lectura?</b><div class="tiny muted">Márcala para guardar tu avance del plan anual.</div></div>
           <button class="btn gold" data-act="done">${icon('check', 's')} Marcar como leída</button>`;
    }

    // --- Selección y barra de acciones ---
    const selbar = $('#selbar');
    function renderSelbar() {
      if (!sel.size) { selbar.hidden = true; return; }
      const keys = [...sel].sort((a, b) => a - b);
      const contiguous = keys.every((k, i) => i === 0 || Bi.pos(...Bi.dec(k)) === Bi.pos(...Bi.dec(keys[i - 1])) + 1);
      const p = contiguous ? R.fromKeys(keys[0], keys[keys.length - 1]) : null;
      const fav = p && L.Favs.has(p);
      selbar.hidden = false;
      selbar.innerHTML = `<span class="lbl">${esc(R.formatList(keys))}</span><div class="acts">
        <button data-s="say">${icon('speaker')}Escuchar</button>
        <button data-s="from">${icon('play')}Desde aquí</button>
        <button data-s="copy">${icon('copy')}Copiar</button>
        <button data-s="share">${icon('share')}Compartir</button>
        <button data-s="rel">${icon('link')}Relacionadas</button>
        <button data-s="fav" class="${fav ? 'on' : ''}" ${p ? '' : 'disabled style="opacity:.4"'}>${icon(fav ? 'heart-f' : 'heart')}Favorito</button>
        <button data-s="note">${icon('note')}Nota</button>
        <button data-s="img">${icon('image')}Imagen</button>
      </div><button class="x" data-s="x" aria-label="Quitar selección">${icon('x')}</button>`;
    }
    selbar.onclick = e => {
      const b = e.target.closest('[data-s]'); if (!b) return;
      const keys = [...sel].sort((a, b2) => a - b2);
      const a = b.dataset.s;
      if (a === 'x') return clearSel();
      if (a === 'say') MB.Player.play(keys, R.formatList(keys), { path: pathStr });
      if (a === 'from') MB.Player.play(allKeys, label, { path: pathStr, plan: q.plan }, allKeys.indexOf(keys[0]));
      if (a === 'copy') UI.copyKeys(keys);
      if (a === 'share') UI.shareKeys(keys);
      if (a === 'rel') { if (matchMedia('(min-width:1181px)').matches && !document.body.classList.contains('focus')) aside.scrollTop = 0; else openRelated(keys.slice(0, 8)); }
      if (a === 'fav') favDialog(R.fromKeys(keys[0], keys[keys.length - 1]), () => { refreshVerses(); renderSelbar(); });
      if (a === 'note') noteDialog(keys[0], refreshVerses);
      if (a === 'img') MB.CardsUI.open(keys);
    };
    function clearSel() { sel.clear(); $$('.v.sel', el).forEach(x => x.classList.remove('sel')); renderSelbar(); renderAside(); }
    function refreshVerses() { versesBox.innerHTML = versesHTML(); markSpeaking(); }

    versesBox.addEventListener('click', e => {
      const nd = e.target.closest('[data-note]');
      if (nd) { e.stopPropagation(); return noteDialog(+nd.dataset.note, refreshVerses); }
      const v = e.target.closest('.v'); if (!v) return;
      if (window.getSelection && String(window.getSelection()).length > 2) return; // el usuario está seleccionando texto
      const k = +v.dataset.k;
      if (sel.has(k)) { sel.delete(k); v.classList.remove('sel'); }
      else {
        if (!(e.shiftKey || e.metaKey || e.ctrlKey) && sel.size && !isAdjacent(k)) { sel.clear(); $$('.v.sel', el).forEach(x => x.classList.remove('sel')); }
        sel.add(k); v.classList.add('sel');
        const [b, c, vv] = Bi.dec(k);
        UI.addHistory('verse', { label: R.fmtVerse(b, c, vv), key: k });
      }
      renderSelbar(); renderAside();
    });
    // Tocar un versículo contiguo amplía la selección; uno lejano la reemplaza (Ctrl/Shift para sumar)
    function isAdjacent(k) {
      const p = Bi.pos(...Bi.dec(k));
      return [...sel].some(s => Math.abs(Bi.pos(...Bi.dec(s)) - p) === 1);
    }

    function nav(to) { if (to) UI.go('leer/' + Bi.name(to[0]) + ' ' + to[1]); }
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const a = t.dataset.act;
      if (a === 'pick') openPicker({ b: first.s[0], cur: first.s });
      if (a === 'prev') nav(prev);
      if (a === 'next') nav(next);
      if (a === 'display') displaySheet(refreshVerses);
      if (a === 'focus') toggleFocus();
      if (a === 'listen') {
        const s = T.get();
        if (s.state !== 'idle' && s.meta && s.meta.path === pathStr) T.toggle();
        else MB.Player.play(allKeys, label, { path: pathStr, plan: q.plan });
      }
      if (a === 'favch') favDialog(passages[0], () => { const on = chapFav(); t.classList.toggle('on', on); t.innerHTML = icon(on ? 'bookmark-f' : 'bookmark'); });
      if (a === 'done' || a === 'undone') { L.PlanState.set(plan[0], plan[1], a === 'done'); renderDone(); if (a === 'done') UI.toast('Lectura marcada como completada', 'check'); }
      if (a === 'nextplan') { const np = L.PlanState.nextPending(); if (np) { const h = L.PlanState.href(np.n, np.p); UI.go(h.path, h.q); } }
    });

    // --- Voz: resaltar el versículo que se lee ---
    function markSpeaking() {
      const s = T.get();
      const lb = $('[data-act=listen]', el);
      if (lb) {
        const mine = s.state !== 'idle' && s.meta && s.meta.path === pathStr;
        const st = !mine ? ['speaker', 'Escuchar'] : s.state === 'playing' ? ['pause', 'Pausar'] : ['play', 'Continuar'];
        if (lb.dataset.st !== st[1]) { lb.innerHTML = icon(st[0]) + '<span>' + st[1] + '</span>'; lb.dataset.st = st[1]; lb.classList.toggle('on', mine); }
      }
      $$('.v.speaking', el).forEach(x => x.classList.remove('speaking'));
      if (s.state === 'idle' || !s.key) return;
      const v = $(`.v[data-k="${s.key}"]`, el);
      if (!v) return;
      v.classList.add('speaking');
      if (UI.prefs().autoscroll) {
        const sc = $('#view'), r = v.getBoundingClientRect(), sr = sc.getBoundingClientRect();
        if (r.top < sr.top + 70 || r.bottom > sr.bottom - 160) {
          sc.scrollTo({ top: sc.scrollTop + (r.top - sr.top) - sr.height * 0.35, behavior: 'smooth' });
        }
      }
    }
    const offTTS = T.on(type => { if (type === 'verse' || type === 'state' || type === 'end') markSpeaking(); });

    // --- Última posición e historial ---
    const sc = $('#view');
    let posTimer = null;
    function savePos() {
      const sr = sc.getBoundingClientRect();
      const vs = $$('.v:not(.empty)', versesBox);
      let k = null;
      const tb = $('.rtool', el), top = tb ? tb.getBoundingClientRect().bottom : sr.top;
      for (const v of vs) { const r = v.getBoundingClientRect(); if (r.top >= top - 4 || r.bottom > top + 40) { k = +v.dataset.k; break; } }
      L.LastPos.set({ path: pathStr, label, key: k, plan: q.plan || null });
    }
    const onScroll = () => { clearTimeout(posTimer); posTimer = setTimeout(() => { posTimer = null; savePos(); }, 400); };
    window.addEventListener('pagehide', savePos);
    sc.addEventListener('scroll', onScroll, { passive: true });
    const chs = [...new Set(allKeys.map(k => Math.floor(k / 1000)))];
    UI.addHistory('chapter', { label, path: pathStr, chapters: chs });
    L.LastPos.set({ path: pathStr, label, key: q.at ? +q.at : null, plan: q.plan || null });

    const onKey = e => {
      if (/input|textarea|select/i.test(document.activeElement.tagName) || document.querySelector('.scrim')) return;
      if (e.key === 'ArrowLeft' && prev) nav(prev);
      else if (e.key === 'ArrowRight' && next) nav(next);
      else if (e.key === 'Escape') { if (document.body.classList.contains('focus')) toggleFocus(false); else if (sel.size) clearSel(); }
    };
    document.addEventListener('keydown', onKey);

    renderAside(); renderDone(); markSpeaking();
    // Resaltado inicial y desplazamiento
    const target = q.at ? +q.at : highlight.size ? [...highlight][0] : null;
    if (highlight.size) highlight.forEach(k => { sel.add(k); const v = $(`.v[data-k="${k}"]`, el); if (v) v.classList.add('sel'); });
    if (highlight.size) { renderSelbar(); renderAside(); }
    if (target) requestAnimationFrame(() => {
      const v = $(`.v[data-k="${target}"]`, el);
      if (v) { sc.style.scrollBehavior = 'auto'; v.scrollIntoView({ block: highlight.size ? 'center' : 'start' }); if (!highlight.size) sc.scrollTop -= 70; sc.style.scrollBehavior = ''; v.classList.add('flash'); }
    });

    return {
      leave() {
        offTTS(); sc.removeEventListener('scroll', onScroll); document.removeEventListener('keydown', onKey);
        if (posTimer) { clearTimeout(posTimer); savePos(); }
        window.removeEventListener('pagehide', savePos); selbar.hidden = true; selbar.onclick = null;
        document.title = 'Mi Biblia';
      }
    };
  }

  MB.Reader = { view, openPicker, relatedHTML, bindRelated, openRelated, favDialog, noteDialog, toggleFocus };
})(globalThis.MB);
