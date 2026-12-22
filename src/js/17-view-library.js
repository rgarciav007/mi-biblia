/* ============================================================
   INTERFAZ: FAVORITOS, NOTAS E HISTORIAL
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible, R = MB.Refs, UI = MB.UI, L = MB.Lib, St = MB.Store;
  const { icon, esc, $, tint } = UI;
  const KIND = { verse: 'Versículo', passage: 'Pasaje', chapter: 'Capítulo' };
  const keysOf = p => Bi.passageVerses(p).map(x => Bi.key(...x));
  const ctxGo = p => UI.go('leer/' + R.format(R.isChapter(p) ? p : R.chapter(p.s[0], p.s[1])), R.isChapter(p) ? undefined : { v: p.s[2] + (p.e[1] === p.s[1] && p.e[2] !== p.s[2] ? '-' + p.e[2] : ''), at: Bi.key(...p.s) });

  function libTabs(on) {
    return `<div class="tabs">${[['favoritos', 'heart', 'Favoritos'], ['notas', 'note', 'Notas'], ['historial', 'clock', 'Historial']].map(([r, i, l]) => `<a href="#/${r}" style="text-decoration:none"><button class="${on === r ? 'on' : ''}" tabindex="-1">${icon(i, 's')} ${l}</button></a>`).join('')}</div>`;
  }

  // ---------------- Favoritos ----------------
  function favorites(el, m, q) {
    L.Folders.ensure();
    let folder = q.carpeta !== undefined ? q.carpeta : 'all', kind = 'all';
    el.innerHTML = `<div class="wrap narrow" style="max-width:900px"><div class="greet" style="margin-bottom:8px"><div><div class="kicker">Mi espacio</div><h1 class="h1">Favoritos y marcadores</h1></div></div>${libTabs('favoritos')}<div data-b></div></div>`;
    const box = $('[data-b]', el);
    function render() {
      const favs = L.Favs.all(), folders = L.Folders.all();
      const cnt = id => favs.filter(f => (id === 'all' ? true : (f.folder || '') === id)).length;
      const list = favs.filter(f => (folder === 'all' || (f.folder || '') === folder) && (kind === 'all' || f.kind === kind));
      const curF = folders.find(f => f.id === folder);
      box.innerHTML = `<div class="chips" style="margin-bottom:10px">
          <button class="chip ${folder === 'all' ? 'on' : ''}" data-f="all">Todas <small>${cnt('all')}</small></button>
          ${folders.map(f => `<button class="chip ${folder === f.id ? 'on' : ''}" data-f="${f.id}">${icon('folder', 's')} ${esc(f.name)} <small>${cnt(f.id)}</small></button>`).join('')}
          <button class="chip ${folder === '' ? 'on' : ''}" data-f="">Sin carpeta <small>${cnt('')}</small></button>
          <button class="chip" data-a="newf">${icon('plus', 's')} Carpeta</button></div>
        <div class="row" style="margin-bottom:16px"><div class="seg">${[['all', 'Todo'], ['verse', 'Versículos'], ['passage', 'Pasajes'], ['chapter', 'Capítulos']].map(([k, l]) => `<button data-k="${k}" class="${kind === k ? 'on' : ''}">${l}</button>`).join('')}</div><span class="spacer"></span>
          ${curF ? `<button class="btn sm ghost" data-a="renf">${icon('edit', 's')} Renombrar</button><button class="btn sm ghost danger" data-a="delf">${icon('trash', 's')} Eliminar carpeta</button>` : ''}</div>
        ${list.length ? `<div class="list">${list.map(f => {
          const vs = Bi.passageVerses(f).filter(x => !Bi.isEmpty(...x));
          const fo = folders.find(x => x.id === f.folder);
          const prev = vs.slice(0, f.kind === 'chapter' ? 1 : 3).map(([b, c, v]) => esc(Bi.text(b, c, v))).join(' ') + (vs.length > 3 || f.kind === 'chapter' ? ' …' : '');
          return `<div class="item" data-id="${f.id}"><div class="body"><div class="ref">${esc(R.format(f))}<span class="badge">${KIND[f.kind]}</span>${fo ? `<span class="badge gold">${esc(fo.name)}</span>` : ''}</div>
            <div class="txt clickable" data-a="open">${prev}</div>
            ${f.note ? `<p class="tiny" style="margin:8px 0 0;padding:8px 10px;background:var(--surface-2);border-radius:10px;border-left:3px solid var(--gold)">${esc(f.note)}</p>` : ''}
            <div class="tiny muted" style="margin-top:6px">Guardado ${UI.ago(f.created)}</div></div>
            <div class="acts"><button class="iconbtn" data-a="say" title="Escuchar" aria-label="Escuchar">${icon('speaker', 's')}</button><button class="iconbtn" data-a="edit" title="Editar carpeta y nota" aria-label="Editar">${icon('edit', 's')}</button><button class="iconbtn" data-a="del" title="Eliminar" aria-label="Eliminar">${icon('trash', 's')}</button></div></div>`;
        }).join('')}</div>` : `<div class="empty">${tint('heart', 'rose')}<p><b>Aún no hay favoritos aquí</b></p><p class="tiny">En el lector, toca un versículo y pulsa «Favorito», o usa el marcador ${icon('bookmark', 's')} para guardar un capítulo completo.</p></div>`}`;
    }
    box.addEventListener('click', async e => {
      const f = e.target.closest('[data-f]'); if (f) { folder = f.dataset.f; return render(); }
      const k = e.target.closest('[data-k]'); if (k) { kind = k.dataset.k; return render(); }
      const a = e.target.closest('[data-a]'); if (!a) return;
      const it = a.closest('[data-id]'), fav = it ? St.get('favorites', it.dataset.id) : null;
      switch (a.dataset.a) {
        case 'newf': { const n = await UI.promptBox('Nueva carpeta', 'Nombre de la carpeta', '', 'Crear'); if (n) { folder = L.Folders.add(n); render(); } break; }
        case 'renf': { const cf = L.Folders.get(folder); const n = await UI.promptBox('Renombrar carpeta', 'Nombre', cf.name); if (n) { L.Folders.rename(folder, n); render(); } break; }
        case 'delf': { const cf = L.Folders.get(folder); if (await UI.confirmBox('Eliminar carpeta', `Se eliminará «${cf.name}». Sus favoritos se conservarán sin carpeta.`, 'Eliminar', true)) { L.Folders.remove(folder); folder = 'all'; render(); } break; }
        case 'open': ctxGo(fav); break;
        case 'say': MB.Player.play(keysOf(fav), R.format(fav), { path: 'leer/' + R.format(fav) }); break;
        case 'edit': MB.Reader.favDialog(fav, render); break;
        case 'del': if (await UI.confirmBox('Eliminar favorito', `¿Quitar ${R.format(fav)} de tus favoritos?`, 'Eliminar', true)) { L.Favs.remove(fav.id); render(); } break;
      }
    });
    render();
  }

  // ---------------- Notas ----------------
  function notes(el) {
    el.innerHTML = `<div class="wrap narrow" style="max-width:900px"><div class="greet" style="margin-bottom:8px"><div><div class="kicker">Mi espacio</div><h1 class="h1">Notas personales</h1></div></div>${libTabs('notas')}<div data-b></div></div>`;
    const box = $('[data-b]', el);
    function render() {
      const all = L.Notes.all();
      box.innerHTML = all.length ? `<div class="list">${all.map(n => {
        const [b, c, v] = Bi.dec(n.key);
        return `<div class="item" data-k="${n.key}"><div class="body"><div class="ref">${esc(R.fmtVerse(b, c, v))}<span class="tiny muted" style="font-weight:500">${UI.ago(n.updated)}</span></div>
          <div class="txt clickable muted" data-a="open" style="font-size:.95rem">${esc(Bi.text(b, c, v))}</div>
          <p style="margin:10px 0 0;white-space:pre-wrap;font:1rem/1.55 var(--serif);padding:10px 12px;background:var(--surface-2);border-radius:12px;border-left:3px solid var(--gold)">${esc(n.text)}</p></div>
          <div class="acts"><button class="iconbtn" data-a="edit" aria-label="Editar nota" title="Editar">${icon('edit', 's')}</button></div></div>`;
      }).join('')}</div>` : `<div class="empty">${tint('note', 'amber')}<p><b>Todavía no has escrito notas</b></p><p class="tiny">En el lector, toca un versículo y elige «Nota» para guardar tus reflexiones.</p></div>`;
    }
    box.addEventListener('click', e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      const k = +a.closest('[data-k]').dataset.k, [b, c, v] = Bi.dec(k);
      if (a.dataset.a === 'open') UI.go('leer/' + Bi.name(b) + ' ' + c, { v, at: k });
      if (a.dataset.a === 'edit') MB.Reader.noteDialog(k, render);
    });
    render();
  }

  // ---------------- Historial ----------------
  function historyView(el) {
    let tab = 'chapter';
    el.innerHTML = `<div class="wrap narrow" style="max-width:900px"><div class="greet" style="margin-bottom:8px"><div><div class="kicker">Mi espacio</div><h1 class="h1">Historial de lectura</h1></div></div>${libTabs('historial')}<div data-b></div></div>`;
    const box = $('[data-b]', el);
    function render() {
      const lp = L.LastPos.get();
      const all = St.all('history').sort((a, b) => b.t - a.t);
      const list = all.filter(h => h.type === tab);
      const n = t => all.filter(h => h.type === t).length;
      box.innerHTML = `${lp ? `<div class="card cont" style="margin-bottom:18px">${tint('bookmark', 'blue')}<div class="body"><div class="kicker" style="color:var(--ink-3)">Última posición de lectura</div><b style="font:600 1.1rem var(--serif)">${esc(lp.key ? R.fmtVerse(...Bi.dec(lp.key)) : lp.label)}</b><div class="tiny muted">${esc(lp.label)} · ${UI.ago(lp.t)}</div></div><button class="btn pri" data-a="resume">Continuar donde lo dejé</button></div>` : ''}
        <div class="row" style="margin-bottom:14px"><div class="seg">${[['chapter', 'Capítulos leídos'], ['verse', 'Versículos consultados'], ['plan', 'Lecturas completadas'], ['search', 'Búsquedas']].map(([k, l]) => `<button data-t="${k}" class="${tab === k ? 'on' : ''}">${l} <small style="opacity:.6">${n(k)}</small></button>`).join('')}</div><span class="spacer"></span>
          ${all.length ? `<button class="btn sm ghost danger" data-a="clear">${icon('trash', 's')} Borrar historial</button>` : ''}</div>
        ${list.length ? `<div class="list">${list.slice(0, 150).map(h => `<div class="item clickable" data-id="${h.id}" style="padding:12px 16px">${icon(tab === 'chapter' ? 'book' : tab === 'verse' ? 'target' : tab === 'plan' ? 'check' : 'search', 's')}<div class="body"><b>${esc(h.label)}</b>${tab === 'plan' ? `<div class="tiny muted">Día ${h.day} del plan</div>` : ''}</div><span class="tiny muted">${UI.ago(h.t)}</span></div>`).join('')}</div>`
          : `<div class="empty">${tint('clock', 'teal')}<p>Nada por aquí todavía.</p></div>`}`;
    }
    box.addEventListener('click', async e => {
      const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; return render(); }
      const a = e.target.closest('[data-a]');
      if (a && a.dataset.a === 'resume') { const lp = L.LastPos.get(); return UI.go(lp.path, lp.key ? { at: lp.key, plan: lp.plan } : { plan: lp.plan }); }
      if (a && a.dataset.a === 'clear') { if (await UI.confirmBox('Borrar historial', 'Se borrará el historial de capítulos, versículos, lecturas y búsquedas. Tu progreso del plan, favoritos y notas no se tocan.', 'Borrar', true)) { St.clear('history'); render(); } return; }
      const it = e.target.closest('[data-id]'); if (!it) return;
      const h = St.get('history', it.dataset.id);
      if (h.type === 'chapter') UI.go(h.path);
      if (h.type === 'verse') { const [b, c, v] = Bi.dec(h.key); UI.go('leer/' + Bi.name(b) + ' ' + c, { v, at: h.key }); }
      if (h.type === 'plan') { const r = L.PlanState.href(h.day, h.part); UI.go(r.path, r.q); }
      if (h.type === 'search') UI.go('buscar', { tab: 'palabras', q: h.label });
    });
    render();
  }

  MB.LibraryView = { favorites, notes, history: historyView };
})(globalThis.MB);
