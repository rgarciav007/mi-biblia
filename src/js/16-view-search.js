/* ============================================================
   INTERFAZ: BUSCADOR (referencia, filtros, palabras) Y TEMAS
   Ruta: #/buscar?tab=ref|filtros|palabras|temas&q=…
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible, R = MB.Refs, UI = MB.UI, S = MB.Search, C = MB.Content, L = MB.Lib;
  const { icon, esc, $, $$, tint } = UI;
  const PAGE = 40;

  function openRef(p) { UI.go('leer/' + R.format(p)); }

  function view(el, m, q) {
    let tab = q.tab || (q.q ? (R.parse(q.q) ? 'ref' : 'palabras') : 'ref');
    el.innerHTML = `<div class="wrap narrow" style="max-width:900px">
      <div class="greet" style="margin-bottom:8px"><div><div class="kicker">Buscador bíblico</div><h1 class="h1">Encuentra cualquier pasaje</h1></div></div>
      <div class="tabs" role="tablist">
        <button data-tab="ref">${icon('book-open', 's')} Por cita</button>
        <button data-tab="filtros">${icon('filter', 's')} Por filtros</button>
        <button data-tab="palabras">${icon('search', 's')} Por palabras</button>
        <button data-tab="temas">${icon('grid', 's')} Por temas</button>
      </div><div data-body></div></div>`;
    const body = $('[data-body]', el);
    function setTab(t) {
      tab = t;
      $$('[data-tab]', el).forEach(b => b.classList.toggle('on', b.dataset.tab === t));
      ({ ref: tabRef, filtros: tabFilters, palabras: tabWords, temas: tabTopics })[t](body, q);
      history.replaceState(null, '', '#/buscar?tab=' + t + (q.q && t !== 'filtros' && t !== 'temas' ? '&q=' + encodeURIComponent(q.q) : ''));
    }
    $$('[data-tab]', el).forEach(b => b.onclick = () => { q = {}; setTab(b.dataset.tab); });
    setTab(tab);
  }

  // ---------- A. Por cita ----------
  function tabRef(body, q) {
    const ex = ['Juan 3:16', 'Salmos 23', 'Génesis 1:1-10', 'Romanos 8:28-39', 'Mateo 5:1-12', '1 Corintios 13', 'Isaías 53', 'Juan 14:1-6'];
    body.innerHTML = `<div class="card">
      <label class="field">Escribe una cita bíblica<div class="gsearch" style="display:flex;max-width:none;box-shadow:none">${icon('book-open')}<input data-in autofocus placeholder="Ej.: Juan 3:16, Sal 23, Gn 1:1-10, Ro 8:28-39" value="${esc(q.q || '')}"><button class="btn pri sm" data-go>Abrir</button></div></label>
      <div class="chips" style="margin-top:12px">${ex.map(e => `<button class="chip" data-ex="${esc(e)}">${esc(e)}</button>`).join('')}</div>
      <p class="tiny muted" style="margin:12px 0 0">Acepta nombres completos o abreviaturas (Gn, Éx, Sal, Mt, Jn, Ro, 1 Co, Ap…), rangos de versículos (Juan 3:16-21), varios capítulos (Génesis 1-3) e incluso rangos entre capítulos (Juan 3:16-4:2).</p>
    </div><div data-prev style="margin-top:16px"></div>`;
    const inp = $('[data-in]', body), prev = $('[data-prev]', body);
    function preview() {
      const s = inp.value.trim();
      if (!s) { prev.innerHTML = ''; return null; }
      const p = R.parse(s);
      if (!p) { prev.innerHTML = `<div class="item">${tint('info', 'amber', true)}<div class="body"><b>No parece una cita</b><div class="tiny muted">¿Quieres buscar la palabra «${esc(s)}»? <a href="#/buscar?tab=palabras&q=${encodeURIComponent(s)}">Buscar por palabras</a></div></div></div>`; return null; }
      if (p.err) { prev.innerHTML = `<div class="item">${tint('info', 'rose', true)}<div class="body"><b>${esc(p.err)}</b></div></div>`; return null; }
      const vs = Bi.passageVerses(p).filter(x => !Bi.isEmpty(...x));
      prev.innerHTML = `<div class="item clickable" data-open>${tint('book-open', 'blue', true)}<div class="body"><div class="ref">${esc(R.format(p))} <span class="badge">${vs.length} versículo${vs.length === 1 ? '' : 's'}</span></div>
        <div class="txt">${vs.slice(0, 3).map(([b, c, v]) => `<sup style="color:var(--gold);font:700 .65em var(--sans)">${v}</sup> ${esc(Bi.text(b, c, v))}`).join(' ')}${vs.length > 3 ? ' …' : ''}</div></div>${icon('chev-r')}</div>`;
      return p;
    }
    const open = () => { const p = preview(); if (p) openRef(p); };
    inp.oninput = preview;
    inp.onkeydown = e => { if (e.key === 'Enter') open(); };
    body.addEventListener('click', e => {
      if (e.target.closest('[data-go]') || e.target.closest('[data-open]')) open();
      const x = e.target.closest('[data-ex]'); if (x) { inp.value = x.dataset.ex; preview(); }
    });
    preview();
  }

  // ---------- B. Por filtros ----------
  function tabFilters(body) {
    const st = MB.Store.kv('filterSel', { t: '', b: '', c: '', v1: '', v2: '' });
    body.innerHTML = `<div class="card"><div class="grid frow">
      <label class="field">1. Testamento<select class="select" data-f="t"></select></label>
      <label class="field">2. Libro<select class="select" data-f="b"></select></label>
      <label class="field">3. Capítulo<select class="select" data-f="c"></select></label>
      <label class="field">4. Versículo inicial<select class="select" data-f="v1"></select></label>
      <label class="field">5. Versículo final<select class="select" data-f="v2"></select></label>
    </div><div class="row" style="margin-top:16px"><span class="muted tiny" data-sum style="flex:1"></span><button class="btn pri" data-open disabled>${icon('book-open', 's')} Abrir pasaje</button></div></div>
    <div data-prev style="margin-top:16px"></div>`;
    const sel = k => $(`[data-f=${k}]`, body);
    const opt = (v, l, cur) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`;
    function fill() {
      sel('t').innerHTML = opt('', 'Ambos', st.t) + opt('AT', 'Antiguo Testamento', st.t) + opt('NT', 'Nuevo Testamento', st.t);
      const [a, z] = st.t === 'AT' ? [0, 39] : st.t === 'NT' ? [39, 66] : [0, 66];
      if (st.b !== '' && (+st.b < a || +st.b >= z)) st.b = '';
      let bo = opt('', 'Elige un libro', st.b);
      for (let b = a; b < z; b++) bo += opt(b, Bi.name(b), st.b);
      sel('b').innerHTML = bo;
      const hasB = st.b !== '';
      sel('c').disabled = !hasB;
      if (!hasB) st.c = '';
      if (hasB && st.c !== '' && +st.c > Bi.chapters(+st.b)) st.c = '';
      sel('c').innerHTML = opt('', hasB ? 'Elige capítulo' : '—', st.c) + (hasB ? Array.from({ length: Bi.chapters(+st.b) }, (_, i) => opt(i + 1, 'Capítulo ' + (i + 1), st.c)).join('') : '');
      const hasC = hasB && st.c !== '';
      const nv = hasC ? Bi.verses(+st.b, +st.c) : 0;
      if (st.v1 !== '' && (!hasC || +st.v1 > nv)) st.v1 = '';
      if (st.v2 !== '' && (!hasC || +st.v2 > nv || (st.v1 !== '' && +st.v2 < +st.v1))) st.v2 = '';
      sel('v1').disabled = !hasC; sel('v2').disabled = !hasC || st.v1 === '';
      sel('v1').innerHTML = opt('', hasC ? 'Todo el capítulo' : '—', st.v1) + (hasC ? Array.from({ length: nv }, (_, i) => opt(i + 1, 'Versículo ' + (i + 1), st.v1)).join('') : '');
      const from = st.v1 === '' ? 1 : +st.v1;
      sel('v2').innerHTML = opt('', st.v1 === '' ? '—' : 'Solo el versículo ' + st.v1, st.v2) + (hasC && st.v1 !== '' ? Array.from({ length: nv - from }, (_, i) => opt(from + i + 1, 'Hasta el ' + (from + i + 1), st.v2)).join('') : '');
      MB.Store.setKv('filterSel', st);
      const p = current();
      $('[data-open]', body).disabled = !p;
      $('[data-sum]', body).textContent = p ? R.format(p) + ' · ' + R.count(p) + ' versículos' : hasB ? 'Elige un capítulo' : 'Elige testamento y libro';
      const pv = $('[data-prev]', body);
      if (p) {
        const vs = Bi.passageVerses(p).filter(x => !Bi.isEmpty(...x));
        pv.innerHTML = `<div class="card"><div class="kicker" style="margin-bottom:8px">${esc(R.format(p))}</div><div class="verses lines" style="font-size:1.05rem;line-height:1.7">${vs.slice(0, 12).map(([b, c, v]) => `<span class="v" style="cursor:default"><sup class="n">${v}</sup>${esc(Bi.text(b, c, v))}</span>`).join('')}</div>${vs.length > 12 ? `<p class="tiny muted">… y ${vs.length - 12} versículos más.</p>` : ''}</div>`;
      } else pv.innerHTML = '';
    }
    const current = () => {
      if (st.b === '' || st.c === '') return null;
      const b = +st.b, c = +st.c;
      if (st.v1 === '') return R.chapter(b, c);
      return R.make(b, c, +st.v1, c, st.v2 === '' ? +st.v1 : +st.v2);
    };
    body.addEventListener('change', e => {
      const k = e.target.dataset.f; if (!k) return;
      st[k] = e.target.value;
      if (k === 't') { st.c = st.v1 = st.v2 = ''; }
      if (k === 'b') { st.c = st.v1 = st.v2 = ''; }
      if (k === 'c') { st.v1 = st.v2 = ''; }
      if (k === 'v1') { st.v2 = ''; }
      fill();
    });
    body.addEventListener('click', e => { if (e.target.closest('[data-open]')) { const p = current(); if (p) openRef(p); } });
    fill();
  }

  // ---------- C. Por palabras ----------
  function tabWords(body, q) {
    const st = Object.assign({ q: '', mode: 'all', whole: false, testament: '', book: '', sort: 'canon' }, MB.Store.kv('wordSearch', {}));
    if (q.q) st.q = q.q;
    const sugg = ['amor', 'fe', 'esperanza', 'perdón', 'misericordia', 'sabiduría', 'paz', 'gozo', 'gracia', 'verdad'];
    body.innerHTML = `<div class="card">
      <div class="gsearch" style="display:flex;max-width:none;box-shadow:none">${icon('search')}<input data-in autofocus placeholder="Palabra o frase: amor, fe, «Jehová es mi pastor»…" value="${esc(st.q)}"><button class="btn pri sm" data-go>Buscar</button></div>
      <div class="chips" style="margin-top:12px">${sugg.map(s => `<button class="chip" data-s="${s}">${s}</button>`).join('')}</div>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-top:14px">
        <label class="field">Coincidencia<select class="select" data-o="mode"><option value="all">Todas las palabras</option><option value="phrase">Frase exacta</option><option value="any">Cualquier palabra</option></select></label>
        <label class="field">Testamento<select class="select" data-o="testament"><option value="">Toda la Biblia</option><option value="AT">Antiguo Testamento</option><option value="NT">Nuevo Testamento</option></select></label>
        <label class="field">Libro<select class="select" data-o="book"></select></label>
        <label class="field">Ordenar<select class="select" data-o="sort"><option value="canon">Orden bíblico</option><option value="relevance">Relevancia</option></select></label>
      </div>
      <label class="row tiny" style="margin-top:12px;font-weight:600;color:var(--ink-2)"><input type="checkbox" data-o="whole" ${st.whole ? 'checked' : ''}> Solo palabras completas (por ejemplo, «fe» no encontrará «fiel» ni «feo»)</label>
    </div><div data-res style="margin-top:16px"></div>`;
    ['mode', 'testament', 'sort'].forEach(k => { $(`[data-o=${k}]`, body).value = st[k]; });
    const inp = $('[data-in]', body), res = $('[data-res]', body);
    let shown = PAGE, last = null, X = null, relAll = null, relOn = false;

    function bookOptions(perBook) {
      const s = $('[data-o=book]', body);
      const ids = Object.keys(perBook || {}).map(Number).sort((a, b) => a - b);
      s.innerHTML = `<option value="">Todos los libros</option>` + ids.map(b => `<option value="${b}" ${String(b) === String(st.book) ? 'selected' : ''}>${esc(Bi.name(b))} (${perBook[b]})</option>`).join('');
    }
    function relatedBox(X, n, active) {
      const T = C.load().topics;
      const tops = X.topics.map(id => T.find(t => t.id === id)).filter(Boolean);
      if (!X.words.length && !tops.length) return '';
      return `<div class="card relbox" data-relbox style="margin-bottom:14px">
        <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><b>${icon('spark', 's')} Relacionado con «${esc(st.q)}»: ${esc(X.concepts.join(', '))}</b>
        ${n ? `<button class="btn sm ${active ? '' : 'pri'}" data-rel="${active ? 0 : 1}">${active ? 'Ver solo «' + esc(st.q) + '»' : `Ver ${n.toLocaleString('es')} versículos relacionados`}</button>` : ''}</div>
        ${X.words.length ? `<div class="chips" style="margin-top:10px">${X.words.slice(0, 14).map(w => `<button class="chip" data-s="${esc(w)}">${esc(w)}</button>`).join('')}</div>` : ''}
        ${tops.length ? `<div class="chips" style="margin-top:10px">${tops.map(t => `<a class="chip" style="text-decoration:none" href="#/temas/${t.id}">${icon(t.icon, 's')} Tema: ${esc(t.name)}</a>`).join('')}</div>` : ''}
        <p class="tiny muted" style="margin:10px 0 0">Palabras con significado parecido en el lenguaje de la RV 1909. Es una ayuda de búsqueda de Mi Biblia, no parte del texto bíblico.</p></div>`;
    }
    function run(reset) {
      st.q = inp.value.trim();
      MB.Store.setKv('wordSearch', st);
      if (reset) shown = PAGE;
      if (!st.q) { res.innerHTML = ''; bookOptions({}); return; }
      if (S.terms(st.q).join('').length < 2) { res.innerHTML = '<p class="muted">Escribe al menos 2 letras.</p>'; return; }
      const t0 = performance.now();
      if (!X || X.q !== st.q) {
        X = Object.assign(MB.Concepts.expand(st.q), { q: st.q }); relAll = null;
        // Si la palabra no aparece como palabra completa (solo dentro de otras), mostrar primero lo relacionado
        relOn = !!X.terms.length && !S.search(st.q, { mode: st.mode, whole: true }).total;
      }
      const opts = { mode: st.mode, whole: st.whole, testament: st.testament, book: '', sort: st.sort };
      let r = S.search(st.q, opts), note = '', hl = (t) => S.highlight(t, r.phrase ? [r.phrase] : r.terms, esc);
      // Frase o todas las palabras sin resultados: probar con cualquiera de las palabras
      if (!r.total && st.mode !== 'any' && S.terms(st.q).length > 1) {
        const r2 = S.search(st.q, Object.assign({}, opts, { mode: 'any' }));
        if (r2.total) { r = r2; note = `No hay versículos con todas esas palabras juntas; se muestran los que tienen alguna de ellas.`; hl = t => S.highlight(t, r.terms, esc); }
      }
      const relKey = st.testament;
      if (X.terms.length && (!relAll || relAll.k !== relKey)) relAll = { k: relKey, list: MB.Concepts.searchTerms(X.terms, { testament: st.testament }) };
      const relN = relAll && X.terms.length ? relAll.list.length : 0;
      let list = r.results, perBook = r.perBook, related = false;
      if (relN && (relOn || !r.total)) {
        related = true; list = relAll.list; perBook = {};
        list.forEach(p => { const b = Bi.at(p)[0]; perBook[b] = (perBook[b] || 0) + 1; });
        hl = t => MB.Concepts.highlight(t, X.terms.concat(S.terms(st.q)), esc);
        if (!S.search(st.q, { mode: st.mode, whole: true }).total) note = `«${esc(st.q)}» no aparece como tal en la RV 1909. Te mostramos versículos con palabras de significado parecido.`;
      } else if (!r.total && X.similar.length) {
        const r3 = S.search(X.similar[0], Object.assign({}, opts, { mode: 'any', whole: false }));
        if (r3.total) { r = r3; note = `No encontramos «${esc(st.q)}». Mostramos resultados de «${esc(X.similar[0])}».`; hl = t => S.highlight(t, r3.terms, esc); }
        list = r.results; perBook = r.perBook;
      }
      if (st.book !== '' && !perBook[st.book]) st.book = '';
      if (st.book !== '') list = list.filter(p => Bi.at(p)[0] === +st.book);
      last = r;
      bookOptions(perBook);
      const total = list.length;
      const ms = Math.round(performance.now() - t0);
      const totalAll = Object.values(perBook).reduce((a, b) => a + b, 0);
      const top = Object.entries(perBook).sort((a, b) => b[1] - a[1]).slice(0, 8);
      const T = C.load().topics;
      const simChips = X.similar.length && !related ? `<div class="chips" style="margin-bottom:14px"><span class="tiny muted" style="align-self:center">¿Quisiste decir?</span>${X.similar.map(w => `<button class="chip" data-s="${esc(w)}">${esc(w)}</button>`).join('')}</div>` : '';
      res.innerHTML = `${note ? `<div class="notice" data-note style="margin-bottom:12px">${icon('info', 's')} <span>${note}</span></div>` : ''}
        ${relatedBox(X, relN, related && r.total > 0)}
        ${!r.total || !relN ? simChips : ''}
        <div class="row" style="margin-bottom:10px"><b>${total.toLocaleString('es')} versículo${total === 1 ? '' : 's'}${related ? ' relacionados' : ''}</b><span class="muted tiny">${st.book !== '' ? `en ${esc(Bi.name(+st.book))} (de ${totalAll.toLocaleString('es')} en total)` : ''} · ${ms} ms</span></div>
        ${top.length > 1 && st.book === '' ? `<div class="chips" style="margin-bottom:14px">${top.map(([b, n]) => `<button class="chip" data-book="${b}">${esc(Bi.name(+b))} <small>${n}</small></button>`).join('')}</div>` : ''}
        ${st.book !== '' ? `<div class="chips" style="margin-bottom:14px"><button class="chip on" data-book="">${esc(Bi.name(+st.book))} ${icon('x', 's')}</button></div>` : ''}
        <div class="list" data-list>${list.slice(0, shown).map(p => {
          const [b, c, v] = Bi.at(p), k = Bi.key(b, c, v);
          return `<div class="item"><div class="body clickable" data-k="${k}"><div class="ref">${esc(R.fmtVerse(b, c, v))}<span class="badge">${esc(Bi.name(b))} · cap. ${c} · v. ${v}</span></div><div class="txt">${hl(Bi.text(b, c, v))}</div></div>
            <div class="acts"><button class="iconbtn" data-say="${k}" aria-label="Escuchar" title="Escuchar">${icon('speaker', 's')}</button><button class="iconbtn" data-copy="${k}" aria-label="Copiar" title="Copiar">${icon('copy', 's')}</button></div></div>`;
        }).join('')}</div>
        ${total > shown ? `<div style="text-align:center;margin-top:14px"><button class="btn" data-more>Mostrar más (${(total - shown).toLocaleString('es')} restantes)</button></div>` : ''}
        ${!total ? `<div class="empty">${tint('search', 'amber')}<p>No encontramos «${esc(st.q)}» ni palabras parecidas en la RV 1909. Prueba con otra palabra o explora un tema:</p></div>
          <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(190px,1fr))">${T.map(t => `<a class="topic-card" style="text-decoration:none;color:inherit" href="#/temas/${t.id}">${tint(t.icon, t.color, true)}<div><b>${esc(t.name)}</b><small>${t.passages.length} pasajes</small></div></a>`).join('')}</div>` : ''}`;
      if (reset) UI.addHistory('search', { label: st.q });
    }
    inp.onkeydown = e => { if (e.key === 'Enter') run(true); };
    body.addEventListener('change', e => {
      const k = e.target.dataset.o; if (!k) return;
      st[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      if (k === 'testament') st.book = '';
      run(true);
    });
    body.addEventListener('click', e => {
      if (e.target.closest('[data-go]')) return run(true);
      const s = e.target.closest('[data-s]'); if (s) { inp.value = s.dataset.s; return run(true); }
      const bk = e.target.closest('[data-book]'); if (bk) { st.book = bk.dataset.book; return run(true); }
      if (e.target.closest('[data-more]')) { shown += PAGE; return run(false); }
      const rl = e.target.closest('[data-rel]'); if (rl) { relOn = rl.dataset.rel === '1'; st.book = ''; shown = PAGE; return run(false); }
      const k = e.target.closest('[data-k]');
      if (k) { const [b, c, v] = Bi.dec(+k.dataset.k); return UI.go('leer/' + Bi.name(b) + ' ' + c, { v, at: +k.dataset.k }); }
      const say = e.target.closest('[data-say]'); if (say) { const kk = +say.dataset.say; const [b, c] = Bi.dec(kk); MB.Player.play([kk], R.fmtVerse(...Bi.dec(kk)), { path: 'leer/' + Bi.name(b) + ' ' + c }); }
      const cp = e.target.closest('[data-copy]'); if (cp) UI.copyKeys([+cp.dataset.copy]);
    });
    run(true);
    void last;
  }

  // ---------- D. Por temas ----------
  function tabTopics(body) {
    const topics = C.load().topics;
    body.innerHTML = `<p class="muted" style="margin-top:0">Selección temática de Mi Biblia: cada tema reúne pasajes conocidos sobre ese asunto. Puedes abrir su contexto, escucharlos o guardarlos.</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${topics.map(t => `<a class="topic-card" style="text-decoration:none;color:inherit" href="#/temas/${t.id}">${tint(t.icon, t.color, true)}<div><b>${esc(t.name)}</b><small>${t.passages.length} pasajes</small></div></a>`).join('')}</div>`;
  }

  function topicView(el, m) {
    const topics = C.load().topics;
    const t = topics.find(x => x.id === m[1]);
    if (!t) { el.innerHTML = '<div class="wrap narrow"></div>'; tabTopics(el.firstChild); el.firstChild.insertAdjacentHTML('afterbegin', '<div class="greet"><div><div class="kicker">Temas</div><h1 class="h1">Explorar por temas</h1></div></div>'); return; }
    el.innerHTML = `<div class="wrap narrow">
      <div class="row" style="margin:6px 0 2px"><a class="btn sm ghost" href="#/temas">${icon('chev-l', 's')} Todos los temas</a></div>
      <div class="greet"><div class="row">${tint(t.icon, t.color)}<div><div class="kicker">Tema</div><h1 class="h1" style="margin:0">${esc(t.name)}</h1></div></div>
        <button class="btn pri" data-all>${icon('speaker', 's')} Escuchar todos</button></div>
      <div class="list">${t.passages.map((p, i) => {
        const vs = Bi.passageVerses(p).filter(x => !Bi.isEmpty(...x));
        return `<div class="item"><div class="body"><div class="ref">${esc(R.format(p))}</div><div class="txt">${vs.map(([b, c, v]) => (vs.length > 1 ? `<sup style="color:var(--gold);font:700 .62em var(--sans)">${v}</sup> ` : '') + esc(Bi.text(b, c, v))).join(' ')}</div>
          <div class="row" style="margin-top:10px"><button class="btn sm" data-ctx="${i}">${icon('book-open', 's')} Ver contexto</button><button class="btn sm ghost" data-say="${i}">${icon('speaker', 's')} Escuchar</button><button class="btn sm ghost" data-fav="${i}">${icon(L.Favs.has(p) ? 'heart-f' : 'heart', 's')} Guardar</button><button class="btn sm ghost" data-img="${i}">${icon('image', 's')} Imagen</button></div></div></div>`;
      }).join('')}</div>
      <p class="tiny muted" style="margin-top:16px">Las citas de los temas son una selección editorial de Mi Biblia y se verifican contra el texto de la RV 1909 al cargar la aplicación.</p></div>`;
    const keys = p => Bi.passageVerses(p).map(x => Bi.key(...x));
    el.addEventListener('click', e => {
      const g = a => { const b = e.target.closest(`[data-${a}]`); return b ? t.passages[+b.dataset[a]] : null; };
      let p;
      if ((p = g('ctx'))) UI.go('leer/' + Bi.name(p.s[0]) + ' ' + p.s[1], { v: p.s[2] + (R.count(p) > 1 ? '-' + p.e[2] : ''), at: Bi.key(...p.s) });
      if ((p = g('say'))) MB.Player.play(keys(p), R.format(p), { path: 'leer/' + Bi.name(p.s[0]) + ' ' + p.s[1] });
      if ((p = g('fav'))) MB.Reader.favDialog(p, () => UI.refresh());
      if ((p = g('img'))) MB.CardsUI.open(keys(p));
      if (e.target.closest('[data-all]')) { const all = []; t.passages.forEach(x => all.push(...keys(x))); MB.Player.play(all, 'Tema: ' + t.name, { path: 'temas/' + t.id }); }
    });
  }

  MB.SearchView = { view, topicView };
})(globalThis.MB);
