/* ============================================================
   INTERFAZ: INICIO
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible, R = MB.Refs, UI = MB.UI, C = MB.Content, L = MB.Lib, P = MB.Plan;
  const { icon, esc, $, tint } = UI;

  function greeting(d) {
    const h = d.getHours();
    return h < 5 ? 'Buenas noches' : h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  }
  const keysOf = p => Bi.passageVerses(p).map(x => Bi.key(...x));

  /** Tarjeta de una lectura del plan (se reutiliza en Plan) */
  function readingCard(n, pi, opts = {}) {
    const PS = L.PlanState, pl = PS.plan(), part = pl.days[n - 1].parts[pi], tr = pl.def.tracks[part.track];
    const info = P.partInfo(part), done = PS.isDone(n, pi), late = !done && n < PS.today();
    return `<div class="card reading ${done ? 'done' : ''}" data-day="${n}" data-part="${pi}">
      <div class="top">${tint(tr.icon, tr.color)}<div style="flex:1;min-width:0"><div class="kicker" style="color:var(--ink-3)">${esc(tr.name)}</div><div class="ref">${esc(info.label)}</div></div>
        <button class="check ${done ? 'on' : ''}" data-r="toggle" aria-label="${done ? 'Desmarcar' : 'Marcar como leída'}" title="${done ? 'Desmarcar' : 'Marcar como leída'}">${icon('check', 's')}</button></div>
      <div class="meta"><span>${icon('list', 's')} ${info.verses} versículos</span><span>${icon('clock', 's')} ${info.minutes} min</span>
        ${done ? `<span class="badge ok">${icon('check', 's')} Completada</span>` : late ? '<span class="badge late">Atrasada</span>' : '<span class="badge">Pendiente</span>'}</div>
      <div class="row"><button class="btn sm pri" data-r="read">${icon('book-open', 's')} Leer</button><button class="btn sm" data-r="listen">${icon('speaker', 's')} Escuchar</button></div>
    </div>`;
  }
  function bindReadings(root, after) {
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-r]'); if (!b) return;
      const card = b.closest('[data-day]'), n = +card.dataset.day, pi = +card.dataset.part;
      const PS = L.PlanState, part = PS.plan().days[n - 1].parts[pi];
      if (b.dataset.r === 'toggle') { const v = PS.toggle(n, pi); UI.toast(v ? 'Lectura completada' : 'Lectura desmarcada', v ? 'check' : 'info'); after && after(); }
      if (b.dataset.r === 'read') { const h = PS.href(n, pi); UI.go(h.path, h.q); }
      if (b.dataset.r === 'listen') {
        const keys = []; P.partPassages(part).forEach(p => keys.push(...keysOf(p)));
        const h = PS.href(n, pi);
        MB.Player.play(keys, P.partInfo(part).label, { path: h.path, plan: h.q.plan });
      }
    });
  }

  function view(el) {
    const d = new Date(), p = UI.prefs(), PS = L.PlanState;
    const votd = C.verseOfDay(d), vkeys = keysOf(votd), vlabel = R.format(votd);
    const today = PS.today();
    const pl = PS.plan(), prog = P.progress(pl, PS.doneSet());
    const np = PS.nextPending();
    const lp = L.LastPos.get();
    const topics = C.load().topics;
    const recent = MB.Store.all('history').filter(h => h.type === 'chapter').sort((a, b) => b.t - a.t).slice(0, 4);

    const vhtml = vkeys.filter(k => !Bi.isEmpty(...Bi.dec(k))).map((k, i) => { const [b, c, v] = Bi.dec(k); return (vkeys.length > 1 ? `<sup>${v}</sup>` : '') + esc(Bi.text(b, c, v)); }).join(' ');
    let todayHTML;
    if (today < 1) todayHTML = `<div class="card">${tint('calendar', 'amber')}<p>Tu plan comienza el ${UI.fmtDate(P.parseIso(PS.start()), { day: 'numeric', month: 'long' })}.</p></div>`;
    else if (today > P.DAYS) todayHTML = `<div class="card cont">${tint('flame', 'amber')}<div class="body"><b>Se cumplió el año del plan.</b><div class="muted tiny">${np ? 'Aún tienes lecturas pendientes; puedes completarlas cuando quieras.' : '¡Felicidades! Completaste toda la Biblia.'}</div></div><a class="btn" href="#/plan">Ver plan</a></div>`;
    else todayHTML = `<div class="grid ${pl.days[today - 1].parts.length > 1 ? 'g3' : ''}">${pl.days[today - 1].parts.map((_, i) => readingCard(today, i)).join('')}</div>`;

    el.innerHTML = `<div class="wrap">
      <div class="greet"><div><div class="kicker">${esc(UI.cap(UI.fmtDate(d)))}</div><h1 class="h1">${greeting(d)}${p.name ? ', ' + esc(p.name) : ''}</h1><p>${esc(C.reflection(d))}</p></div>
        <a class="btn" href="#/buscar">${icon('search', 's')} Buscar en la Biblia</a></div>

      <section class="hero" aria-label="Versículo del día">
        <div class="kicker">Versículo del día <span class="newpill" data-votd-new ${MB.Notify.unread() ? '' : 'hidden'}>Nuevo</span></div>
        <blockquote>${vhtml}</blockquote>
        <div class="ref">${esc(vlabel)} · ${esc(UI.versionTag())}</div>
        <div class="row">
          <button class="btn gold" data-h="ctx">${icon('book-open', 's')} Leer el contexto</button>
          <button class="btn" data-h="listen">${icon('speaker', 's')} Escuchar</button>
          <button class="btn" data-h="copy">${icon('copy', 's')} Copiar</button>
          <button class="btn" data-h="share">${icon('share', 's')} Compartir</button>
          <button class="btn" data-h="img">${icon('image', 's')} Imagen</button>
        </div>
      </section>

      <div class="grid g2" style="margin-top:16px">
        <div class="card cont">${tint('target', 'amber')}<div class="body"><div class="kicker" style="color:var(--ink-3)">Plan anual</div>
          ${np ? `<b style="font:600 1.08rem var(--serif)">${esc(P.partInfo(np.part).label)}</b><div class="tiny muted">Día ${np.n} · ${esc(pl.def.tracks[np.part.track].name)}${np.n < today ? ' · atrasada' : ''}</div>` : '<b>¡Plan completado!</b>'}</div>
          ${np ? `<button class="btn pri" data-h="continue">Continuar mi lectura</button>` : ''}</div>
        <div class="card cont">${tint('bookmark', 'blue')}<div class="body"><div class="kicker" style="color:var(--ink-3)">Donde lo dejaste</div>
          ${lp ? `<b style="font:600 1.08rem var(--serif)">${esc(lp.key ? R.fmtVerse(...Bi.dec(lp.key)) : lp.label)}</b><div class="tiny muted">${esc(lp.label)} · ${UI.ago(lp.t)}</div>` : '<b>Aún no has abierto ningún capítulo</b><div class="tiny muted">Empieza por Génesis, Juan o los Salmos.</div>'}</div>
          <button class="btn" data-h="${lp ? 'resume' : 'pick'}">${lp ? 'Retomar' : 'Elegir libro'}</button></div>
      </div>

      <div class="section"><h2 class="h2">Lectura de hoy<small>${today >= 1 && today <= P.DAYS ? `Día ${today} de ${P.DAYS} · ${esc(pl.def.name)}` : esc(pl.def.name)}</small></h2><a class="btn sm ghost" href="#/plan">Ver calendario ${icon('arrow', 's')}</a></div>
      <div data-today>${todayHTML}</div>

      <div class="grid g2" style="margin-top:16px">
        <div class="card" style="display:flex;gap:20px;align-items:center;flex-wrap:wrap">
          <div class="ring" style="--p:${(prog.pct * 100).toFixed(1)}"><div><div><b>${(prog.pct * 100).toFixed(1)}%</b><small>de la Biblia</small></div></div></div>
          <div style="flex:1;min-width:180px"><div class="kicker" style="color:var(--ink-3)">Tu avance</div>
            <div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-top:8px">
              <div class="stat"><b>${prog.daysDone}</b><span>días completos</span></div>
              <div class="stat"><b>${PS.streak()}</b><span>días seguidos</span></div>
              <div class="stat"><b>${prog.chaptersDone}</b><span>capítulos</span></div>
              <div class="stat"><b>${prog.booksDone}</b><span>libros</span></div>
            </div></div>
        </div>
        <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:12px"><div><div class="kicker" style="color:var(--ink-3)">Leído recientemente</div></div><a class="btn sm ghost" href="#/historial">Historial</a></div>
          ${recent.length ? `<div class="list">${recent.map(h => `<a class="item clickable" style="text-decoration:none;color:inherit;padding:10px 14px" href="#/${encodeURI(h.path)}">${icon('book', 's')}<div class="body"><b>${esc(h.label)}</b></div><span class="tiny muted">${UI.ago(h.t)}</span></a>`).join('')}</div>` : '<p class="muted tiny">Tus lecturas aparecerán aquí.</p>'}
        </div>
      </div>

      <div class="section"><h2 class="h2">Explorar por temas<small>Versículos seleccionados para cada momento</small></h2><a class="btn sm ghost" href="#/temas">Ver todos ${icon('arrow', 's')}</a></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${topics.slice(0, 8).map(t => `<a class="topic-card" style="text-decoration:none;color:inherit" href="#/temas/${t.id}">${tint(t.icon, t.color, true)}<div><b>${esc(t.name)}</b><small>${t.passages.length} pasajes</small></div></a>`).join('')}</div>
    </div>`;

    el.querySelector('.hero').addEventListener('click', e => {
      const b = e.target.closest('[data-h]'); if (!b) return;
      const a = b.dataset.h;
      MB.Notify.markRead();
      if (a === 'ctx') UI.go('leer/' + Bi.name(votd.s[0]) + ' ' + votd.s[1], { v: votd.s[2] + (vkeys.length > 1 ? '-' + votd.e[2] : ''), at: vkeys[0] });
      if (a === 'listen') MB.Player.play(vkeys, vlabel, { path: 'leer/' + Bi.name(votd.s[0]) + ' ' + votd.s[1] });
      if (a === 'copy') UI.copyKeys(vkeys);
      if (a === 'share') UI.shareKeys(vkeys);
      if (a === 'img') MB.CardsUI.open(vkeys);
    });
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-h]'); if (!b || b.closest('.hero')) return;
      if (b.dataset.h === 'continue') MB.App.continueReading();
      if (b.dataset.h === 'resume') UI.go(lp.path, lp.key ? { at: lp.key, plan: lp.plan } : { plan: lp.plan });
      if (b.dataset.h === 'pick') MB.Reader.openPicker({});
    });
    bindReadings($('[data-today]', el), UI.refresh);
  }

  MB.Home = { view, readingCard, bindReadings };
})(globalThis.MB);
