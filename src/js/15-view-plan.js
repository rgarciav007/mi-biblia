/* ============================================================
   INTERFAZ: PLAN ANUAL
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible, UI = MB.UI, L = MB.Lib, P = MB.Plan;
  const { icon, esc, $, $$, tint } = UI;
  const n0 = n => n.toLocaleString('es');

  function verifyHTML(v) {
    const st = Bi.stats();
    const li = (ok, t) => `<li>${ok ? '<span class="okt">✓</span>' : '<span style="color:var(--late);font-weight:700">✗</span>'} ${t}</li>`;
    return `<ul class="verify" style="padding-left:4px;list-style:none;margin:8px 0 0">
      ${li(v.days === P.DAYS, `${v.days} días de lectura`)}
      ${li(v.books === 66, `${v.books} de 66 libros incluidos`)}
      ${li(v.chapters === st.chapters, `${n0(v.chapters)} de ${n0(st.chapters)} capítulos incluidos`)}
      ${li(v.verses === v.totalVerses, `${n0(v.verses)} de ${n0(v.totalVerses)} posiciones de versículo incluidas`)}
      ${li(!v.duplicates, `${v.duplicates} versículos repetidos`)}
      ${li(!v.omissions, `${v.omissions} versículos omitidos`)}
      ${li(v.ok, 'Orden bíblico conservado dentro de cada recorrido')}
    </ul>
    <p class="tiny muted" style="margin:10px 0 0">La verificación se calcula en este dispositivo cada vez que abres esta sección: se recorre el plan día por día y se cuenta cuántas veces aparece cada versículo (debe ser exactamente una). ${st.empty ? `La numeración de la RV 1909 deja ${st.empty} posiciones sin texto (su contenido está en el versículo vecino, p. ej. Jonás 1:17 → 2:1); también están incluidas.` : ''}</p>`;
  }

  function view(el, m, q) {
    const PS = L.PlanState, pl = PS.plan(), start = PS.start(), today = PS.today();
    const prog = P.progress(pl, PS.doneSet()), late = PS.late();
    let selDay = Math.max(1, Math.min(P.DAYS, +q.dia || today));
    const v = P.validate(pl);

    el.innerHTML = `<div class="wrap">
      <div class="greet"><div><div class="kicker">Plan de lectura</div><h1 class="h1">Biblia en un año</h1>
        <p style="font-style:normal">${esc(pl.def.name)} · ${esc(pl.def.desc)} Inició el ${esc(UI.fmtDate(P.parseIso(start), { day: 'numeric', month: 'long', year: 'numeric' }))}.</p></div>
        <div class="row"><a class="btn" href="#/ajustes">${icon('settings', 's')} Configurar</a><button class="btn pri" data-a="continue">${icon('play', 's')} Continuar mi lectura</button></div></div>

      <div class="card plan-top">
        <div class="ring" style="--p:${(prog.pct * 100).toFixed(2)};width:150px;height:150px"><div style="width:122px;height:122px"><div><b style="font-size:1.9rem">${(prog.pct * 100).toFixed(1)}%</b><small>de la Biblia leída</small></div></div></div>
        <div>
          <div class="stats">
            <div class="stat"><b>${prog.daysDone}</b><span>días completados</span></div>
            <div class="stat"><b>${P.DAYS - prog.daysDone}</b><span>días pendientes</span></div>
            <div class="stat"><b style="color:${late ? 'var(--late)' : 'inherit'}">${late}</b><span>días atrasados</span></div>
            <div class="stat"><b>${prog.booksDone}<small class="muted" style="font-size:.9rem"> / 66</small></b><span>libros completados</span></div>
            <div class="stat"><b>${n0(prog.chaptersDone)}<small class="muted" style="font-size:.9rem"> / ${n0(Bi.stats().chapters)}</small></b><span>capítulos completados</span></div>
            <div class="stat"><b>${n0(prog.versesRead)}<small class="muted" style="font-size:.9rem"> / ${n0(prog.totalVerses)}</small></b><span>versículos leídos</span></div>
          </div>
          <div class="row tiny muted" style="margin-top:12px">${icon('flame', 's')} Racha actual: <b style="color:var(--ink)">${PS.streak()} días</b> · Hoy es el día <b style="color:var(--ink)">${today < 1 ? '—' : Math.min(today, P.DAYS)}</b> del plan</div>
        </div>
      </div>

      <div class="section"><h2 class="h2" data-dtitle></h2><div class="row"><button class="iconbtn" data-a="dprev" aria-label="Día anterior">${icon('chev-l')}</button><button class="btn sm" data-a="dtoday">Hoy</button><button class="iconbtn" data-a="dnext" aria-label="Día siguiente">${icon('chev-r')}</button></div></div>
      <div data-detail></div>

      <div class="section"><h2 class="h2">Calendario<small>Toca un día para ver sus lecturas</small></h2>
        <div class="legend"><span><i style="background:var(--ok)"></i>Completado</span><span><i style="outline:2px solid var(--gold)"></i>Hoy</span><span><i style="background:var(--surface-2)"></i>Pendiente</span><span><i style="background:var(--late-soft)"></i>Atrasado</span><span><i style="background:linear-gradient(135deg,var(--ok) 50%,var(--surface-2) 50%)"></i>Parcial</span></div></div>
      <div class="card"><div class="cal" data-cal></div></div>

      <div class="section"><h2 class="h2">Avance por libro</h2></div>
      <details class="card"><summary style="cursor:pointer;font-weight:600">Mostrar los 66 libros</summary><div class="bookbars" style="margin-top:14px">
        ${prog.bookPct.map((p, b) => `<div><span><a href="#/leer/${encodeURIComponent(Bi.name(b))} 1" style="color:inherit;text-decoration:none">${esc(Bi.name(b))}</a><span>${Math.round(p * 100)}%</span></span><div class="progress"><i style="width:${p * 100}%"></i></div></div>`).join('')}
      </div></details>

      <div class="section"><h2 class="h2">Verificación matemática del plan<small>${v.ok ? 'El plan está completo y sin repeticiones' : 'Se detectaron problemas'}</small></h2></div>
      <div class="card">${tint(v.ok ? 'shield' : 'info', v.ok ? 'green' : 'rose')}${verifyHTML(v)}${v.errors.length ? `<p style="color:var(--late)">${v.errors.map(esc).join('<br>')}</p>` : ''}</div>
    </div>`;

    function renderCal() {
      const s = P.parseIso(start);
      let h = '', d = new Date(s), n = 1;
      while (n <= P.DAYS) {
        const y = d.getFullYear(), mo = d.getMonth();
        const first = new Date(y, mo, 1), dim = new Date(y, mo + 1, 0).getDate();
        let cells = '', cnt = 0, tot = 0;
        const lead = (first.getDay() + 6) % 7;
        for (let i = 0; i < lead; i++) cells += '<span class="day out"></span>';
        for (let day = 1; day <= dim; day++) {
          const dt = new Date(y, mo, day), dn = P.dayNumber(start, dt);
          if (dn < 1 || dn > P.DAYS) { cells += `<span class="day out"></span>`; continue; }
          const stt = PS.dayStatus(dn);
          tot++; if (stt === 'done') cnt++;
          cells += `<button class="day ${stt} ${dn === today && stt !== 'done' ? 'today' : ''} ${dn === today ? 'is-today' : ''} ${dn === selDay ? 'sel' : ''}" data-d="${dn}" title="Día ${dn} · ${dt.toLocaleDateString('es', { day: 'numeric', month: 'long' })}" aria-label="Día ${dn}, ${stt}">${day}</button>`;
        }
        h += `<div class="month"><h4>${dt0(y, mo)}<small>${cnt}/${tot}</small></h4><div class="days">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span class="dow">${x}</span>`).join('')}${cells}</div></div>`;
        n = P.dayNumber(start, new Date(y, mo + 1, 1));
        d = new Date(y, mo + 1, 1);
      }
      $('[data-cal]', el).innerHTML = h;
    }
    const dt0 = (y, mo) => UI.cap(new Date(y, mo, 1).toLocaleDateString('es', { month: 'long', year: 'numeric' }));

    function renderDetail() {
      const date = P.dateOf(start, selDay);
      const stt = PS.dayStatus(selDay);
      $('[data-dtitle]', el).innerHTML = `Día ${selDay}<small>${esc(UI.cap(UI.fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })))} · ${stt.includes('done') ? 'Completado' : stt.includes('late') ? 'Atrasado' : selDay === today ? 'Hoy' : 'Pendiente'}</small>`;
      const parts = pl.days[selDay - 1].parts;
      $('[data-detail]', el).innerHTML = `<div class="grid ${parts.length > 1 ? 'g3' : ''}">${parts.map((_, i) => MB.Home.readingCard(selDay, i)).join('')}</div>`;
    }

    MB.Home.bindReadings($('[data-detail]', el), () => UI.refresh());
    el.addEventListener('click', e => {
      const dd = e.target.closest('[data-d]');
      if (dd) { selDay = +dd.dataset.d; $$('.day.sel', el).forEach(x => x.classList.remove('sel')); dd.classList.add('sel'); renderDetail(); history.replaceState(null, '', '#/plan?dia=' + selDay); $('[data-dtitle]', el).scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'continue') MB.App.continueReading();
      if (a.dataset.a === 'dprev' && selDay > 1) selDay--;
      if (a.dataset.a === 'dnext' && selDay < P.DAYS) selDay++;
      if (a.dataset.a === 'dtoday') selDay = Math.max(1, Math.min(P.DAYS, today));
      if (/^d/.test(a.dataset.a)) { renderCal(); renderDetail(); history.replaceState(null, '', '#/plan?dia=' + selDay); }
    });
    renderCal(); renderDetail();
  }

  MB.PlanView = { view, verifyHTML };
})(globalThis.MB);
