/* ============================================================
   INTERFAZ: AJUSTES, RESPALDO Y DIAGNÓSTICO
   ============================================================ */
(function (MB) {
  'use strict';
  const Bi = MB.Bible, UI = MB.UI, L = MB.Lib, P = MB.Plan, St = MB.Store, T = MB.TTS;
  const { icon, esc, $, tint } = UI;

  /** Pruebas internas de integridad (también se usan en las pruebas automáticas) */
  function diagnostics() {
    const out = [];
    const add = (ok, name, detail) => out.push({ ok, name, detail });
    const st = Bi.stats();
    add(st.books === 66, 'Libros disponibles', `${st.books} de 66`);
    let chOk = true;
    for (let b = 0; b < 66; b++) for (let c = 1; c <= Bi.chapters(b); c++) if (!Bi.verses(b, c)) chOk = false;
    add(chOk && st.chapters === 1189, 'Capítulos accesibles', `${st.chapters} capítulos con versículos`);
    add(st.verses === 31102, 'Posiciones de versículo', `${st.verses.toLocaleString('es')} (${st.withText.toLocaleString('es')} con texto; ${st.empty} vacías por versificación)`);
    const samples = [['Juan 3:16', 'de tal manera amó Dios al mundo'], ['Génesis 1:1', 'en el principio crió dios'], ['Salmos 23:1', 'jehová es mi pastor'], ['Apocalipsis 22:21', 'la gracia de nuestro señor jesucristo']];
    const refOk = samples.every(([r, t]) => { const p = MB.Refs.parse(r); return p && !p.err && Bi.norm(Bi.text(...p.s)).includes(Bi.norm(t)); });
    add(refOk, 'Correspondencia cita ↔ texto', samples.map(s => s[0]).join(', '));
    const rg = MB.Refs.parse('Romanos 8:28-39');
    add(rg && MB.Refs.count(rg) === 12, 'Rangos de versículos', 'Romanos 8:28-39 → 12 versículos');
    let xrBad = 0, xrN = 0;
    for (const [k, list] of Object.entries(Bi.version().xr || {})) { const [b, c, v] = Bi.dec(+k); if (!Bi.exists(b, c, v)) xrBad++; for (const t of list) { xrN++; const [b2, c2, v2] = Bi.dec(t); if (!Bi.exists(b2, c2, v2)) xrBad++; } }
    add(!xrBad, 'Referencias cruzadas válidas', `${xrN.toLocaleString('es')} enlaces, ${xrBad} rotos`);
    for (const t of Object.keys(P.TYPES)) { const v = P.validate(P.get(t)); add(v.ok, 'Plan «' + P.TYPES[t].name + '»', `${v.days} días · ${v.books} libros · ${v.chapters} capítulos · ${v.verses.toLocaleString('es')} versículos · ${v.duplicates} duplicados · ${v.omissions} omisiones`); }
    const cb = MB.Content.load().bad;
    add(!cb.length, 'Citas de temas y versículo del día', cb.length ? 'No válidas: ' + cb.join(', ') : 'Todas válidas');
    add(St.mode() === 'indexeddb', 'Almacenamiento', St.mode() === 'indexeddb' ? 'IndexedDB' : St.mode() === 'localstorage' ? 'localStorage (IndexedDB no disponible)' : 'Solo memoria: los datos no se conservarán');
    add(T.supported(), 'Lectura por voz', T.supported() ? `${T.voices().length} voces disponibles` : 'No disponible en este navegador');
    return out;
  }

  function view(el) {
    const render = () => {
      const p = UI.prefs();
      const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-k="${k}" data-v="${v}" class="${String(p[k]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
      const vs = T.voices();
      el.innerHTML = `<div class="wrap narrow">
        <div class="greet" style="margin-bottom:8px"><div><div class="kicker">Configuración</div><h1 class="h1">Ajustes</h1></div></div>

        <div class="section"><h2 class="h2">Versión bíblica</h2></div>
        <div class="card set-sec">
          <div class="set-row"><div class="lbl"><b>Traducción</b><small>${esc(Bi.version().license || '')}</small></div>
            <select class="select" data-pref="version" style="width:auto">${Bi.versions().map(v => `<option value="${v.id}" ${v.id === p.version ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>
          <p class="tiny muted" style="margin:8px 0 0">La aplicación está preparada para incorporar otras traducciones (cada una con sus propios textos, respetando su licencia). La Reina-Valera 1909 es de dominio público.</p>
        </div>

        <div class="section"><h2 class="h2">Lectura</h2></div>
        <div class="card set-sec">
          <div class="set-row"><div class="lbl"><b>Tamaño de letra</b><small>${p.fontSize}px</small></div><input type="range" min="14" max="34" step="1" value="${p.fontSize}" data-range="fontSize" aria-label="Tamaño de letra"></div>
          <div class="set-row"><div class="lbl"><b>Interlineado</b></div>${seg('lineHeight', [[1.55, 'Compacto'], [1.8, 'Normal'], [2.1, 'Amplio']])}</div>
          <div class="set-row"><div class="lbl"><b>Tipografía</b></div>${seg('font', [['serif', 'Clásica'], ['sans', 'Moderna']])}</div>
          <div class="set-row"><div class="lbl"><b>Disposición del texto</b></div>${seg('layout', [['lines', 'Un versículo por línea'], ['para', 'Párrafo continuo']])}</div>
          <div class="set-row"><div class="lbl"><b>Números de versículo</b></div><button class="switch ${p.numbers ? 'on' : ''}" data-tog="numbers" aria-label="Mostrar números"></button></div>
          <div class="set-row"><div class="lbl"><b>Tu nombre</b><small>Para el saludo de inicio (opcional)</small></div><input class="input" style="width:200px" data-pref="name" value="${esc(p.name)}" placeholder="Nombre"></div>
        </div>

        <div class="section"><h2 class="h2">Apariencia</h2></div>
        <div class="card set-sec"><div class="set-row"><div class="lbl"><b>Tema visual</b><small>Automático sigue la configuración del dispositivo</small></div>${seg('theme', [['light', 'Claro'], ['sepia', 'Sepia'], ['dark', 'Oscuro'], ['auto', 'Automático']])}</div></div>

        <div class="section"><h2 class="h2">Voz</h2></div>
        <div class="card set-sec">
          <div class="set-row"><div class="lbl"><b>Voz</b><small>${T.supported() ? vs.length + ' voces' + (p.preferSpanish ? ' en español' : '') : 'No disponible en este navegador'}</small></div>
            <select class="select" data-pref="voice" style="width:auto;max-width:280px" ${T.supported() ? '' : 'disabled'}><option value="">Automática (mejor voz en español)</option>${vs.map(v => `<option value="${esc(v.name)}" ${v.name === p.voice ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')}</select></div>
          <div class="set-row"><div class="lbl"><b>Velocidad</b><small>${(+p.rate).toFixed(2)}×</small></div><input type="range" min="0.6" max="1.6" step="0.05" value="${p.rate}" data-range="rate" aria-label="Velocidad"></div>
          <div class="set-row"><div class="lbl"><b>Preferir voces en español</b></div><button class="switch ${p.preferSpanish ? 'on' : ''}" data-tog="preferSpanish" aria-label="Preferir español"></button></div>
          <div class="set-row"><div class="lbl"><b>Seguir el versículo al escuchar</b><small>Desplaza la pantalla para mantener visible el versículo que se lee</small></div><button class="switch ${p.autoscroll ? 'on' : ''}" data-tog="autoscroll" aria-label="Desplazamiento automático"></button></div>
          <div class="set-row"><div class="lbl"><b>Probar</b></div><button class="btn sm" data-a="test" ${T.supported() ? '' : 'disabled'}>${icon('speaker', 's')} Escuchar ejemplo</button></div>
        </div>

        <div class="section"><h2 class="h2">Avisos</h2></div>
        <div class="card set-sec">
          <div class="set-row"><div class="lbl"><b>Punto rojo del versículo del día</b><small>Aparece en «Inicio» (y en el ícono de la app, si tu teléfono lo admite) hasta que abras o escuches el versículo del día</small></div><span class="badge ok">Activo</span></div>
          <div class="set-row"><div class="lbl"><b>Recordatorio diario</b><small>${MB.Notify.canRemind() ? 'Notificación del sistema con el versículo del día (requiere la app instalada y tu permiso)' : 'Disponible cuando abres la app instalada desde su dirección web'}</small></div><button class="switch ${p.reminder ? 'on' : ''}" data-a="remind" aria-label="Recordatorio diario" ${MB.Notify.canRemind() ? '' : 'disabled'}></button></div>
        </div>

        <div class="section"><h2 class="h2">Plan anual</h2></div>
        <div class="card set-sec">
          <div class="set-row"><div class="lbl"><b>Tipo de plan</b><small>${esc(P.TYPES[p.planType].desc)}</small></div>${seg('planType', Object.entries(P.TYPES).map(([k, v]) => [k, v.name]))}</div>
          <div class="set-row"><div class="lbl"><b>Fecha de inicio</b><small>El día 1 del plan corresponde a esta fecha</small></div><input type="date" class="input" style="width:auto" data-a="start" value="${esc(L.PlanState.start())}"></div>
          <div class="set-row"><div class="lbl"><b>Reiniciar progreso</b><small>Borra las lecturas marcadas del plan</small></div><button class="btn sm danger" data-a="reset">${icon('restart', 's')} Reiniciar</button></div>
        </div>

        <div class="section"><h2 class="h2">Mis datos</h2></div>
        <div class="card set-sec">
          <div class="set-row"><div class="lbl"><b>Exportar respaldo</b><small>Progreso, favoritos, carpetas, notas, historial y preferencias en un archivo JSON</small></div><button class="btn sm" data-a="export">${icon('download', 's')} Exportar</button></div>
          <div class="set-row"><div class="lbl"><b>Importar respaldo</b><small>Reemplaza los datos actuales por los del archivo</small></div><label class="btn sm" style="cursor:pointer">${icon('upload', 's')} Importar<input type="file" accept="application/json,.json" data-a="import" hidden></label></div>
          <div class="set-row"><div class="lbl"><b>Almacenamiento</b><small>${St.mode() === 'indexeddb' ? 'IndexedDB (en este navegador)' : St.mode() === 'localstorage' ? 'localStorage (IndexedDB no disponible)' : 'Memoria temporal: exporta tus datos para no perderlos'}</small></div><span class="badge ${St.mode() === 'memory' ? 'late' : 'ok'}">${St.mode() === 'memory' ? 'Temporal' : 'Activo'}</span></div>
          <div class="set-row"><div class="lbl"><b>Borrar todos mis datos</b><small>No afecta al texto bíblico</small></div><button class="btn sm danger" data-a="wipe">${icon('trash', 's')} Borrar</button></div>
        </div>

        <div class="section"><h2 class="h2">Diagnóstico</h2><button class="btn sm" data-a="diag">${icon('shield', 's')} Ejecutar verificaciones</button></div>
        <div class="card set-sec" data-diag><p class="tiny muted" style="margin:0">Comprueba los 66 libros, capítulos, citas, rangos, referencias cruzadas, el plan anual y el almacenamiento.</p></div>

        <div class="section"><h2 class="h2">Acerca de</h2></div>
        <div class="card set-sec tiny muted"><p style="margin-top:0"><b style="color:var(--ink)">Mi Biblia</b> · Plataforma de lectura y estudio bíblico que funciona sin servidor.</p>
          <p>Texto: Santa Biblia, Reina-Valera 1909 (dominio público). Referencias cruzadas: base de datos incluida con el texto (${Object.keys(Bi.version().xr || {}).length.toLocaleString('es')} versículos con referencias). Las relaciones temáticas son una selección editorial identificada como tal.</p>
          <p style="margin-bottom:0">La voz usa las voces instaladas en tu dispositivo (Web Speech API).</p></div>
      </div>`;
    };
    el.addEventListener('click', async e => {
      const t = e.target.closest('button,[data-a]'); if (!t) return;
      const p = UI.prefs();
      if (t.dataset.k) {
        const k = t.dataset.k, v = isNaN(+t.dataset.v) ? t.dataset.v : +t.dataset.v;
        if (k === 'planType' && v !== p.planType) {
          if (!(await UI.confirmBox('Cambiar el tipo de plan', 'Las lecturas se reparten de otra forma, así que se reiniciará el progreso marcado. ¿Continuar?', 'Cambiar y reiniciar', true))) return;
          L.PlanState.reset();
        }
        UI.setPref(k, v); render(); return;
      }
      if (t.dataset.tog) { UI.setPref(t.dataset.tog, !p[t.dataset.tog]); render(); return; }
      const a = t.dataset.a;
      if (a === 'remind') {
        if (p.reminder) { await MB.Notify.disableReminder(); UI.setPref('reminder', false); UI.toast('Recordatorio desactivado', 'info'); }
        else { const r = await MB.Notify.enableReminder(); UI.toast(r.msg, r.ok ? 'check' : 'info'); if (r.ok) UI.setPref('reminder', true); }
        render(); return;
      }
      if (a === 'test') { UI.applyPrefs(); T.test(); }
      if (a === 'reset' && await UI.confirmBox('Reiniciar el plan anual', 'Se borrarán todas las lecturas marcadas como completadas. Esta acción no se puede deshacer (salvo que tengas un respaldo).', 'Reiniciar progreso', true)) { L.PlanState.reset(); UI.toast('Progreso reiniciado', 'restart'); }
      if (a === 'export') {
        const data = JSON.stringify(St.exportAll(), null, 1);
        if (await UI.saveFile(`mi-biblia-respaldo-${P.iso(new Date())}.json`, new Blob([data], { type: 'application/json' }))) UI.toast('Respaldo exportado', 'download');
      }
      if (a === 'wipe' && await UI.confirmBox('Borrar todos mis datos', 'Se eliminarán progreso, favoritos, carpetas, notas, historial y preferencias de este dispositivo.', 'Borrar todo', true)) {
        ['kv', 'favorites', 'notes', 'folders', 'history'].forEach(s => St.clear(s));
        UI.applyPrefs(); UI.toast('Datos borrados', 'trash'); render();
      }
      if (a === 'diag') {
        const r = diagnostics();
        $('[data-diag]', el).innerHTML = `<ul class="verify" style="list-style:none;padding:0;margin:0">${r.map(x => `<li style="display:flex;gap:10px;padding:8px 0;border-bottom:1px solid var(--line)"><span class="${x.ok ? 'okt' : ''}" style="${x.ok ? '' : 'color:var(--late);font-weight:700'}">${x.ok ? '✓' : '✗'}</span><div><b>${esc(x.name)}</b><div class="tiny muted">${esc(x.detail)}</div></div></li>`).join('')}</ul>
          <p class="tiny" style="margin:10px 0 0"><b>${r.filter(x => x.ok).length} de ${r.length}</b> verificaciones correctas.</p>`;
      }
    });
    el.addEventListener('change', async e => {
      const t = e.target;
      if (t.dataset.pref) { UI.setPref(t.dataset.pref, t.value); if (t.dataset.pref === 'version') { Bi.use(t.value); } if (t.dataset.pref !== 'name') render(); }
      if (t.dataset.range) { UI.setPref(t.dataset.range, +t.value); render(); }
      if (t.dataset.a === 'start' && t.value) {
        UI.setPref('planStart', t.value); UI.toast('Fecha de inicio actualizada', 'calendar');
      }
      if (t.dataset.a === 'import' && t.files[0]) {
        try {
          const json = JSON.parse(await t.files[0].text());
          if (!(await UI.confirmBox('Importar respaldo', `Se reemplazarán tus datos actuales por los del archivo (${json.exported ? new Date(json.exported).toLocaleString('es') : 'fecha desconocida'}).`, 'Importar'))) return;
          St.importAll(json); UI.applyPrefs(); UI.toast('Respaldo importado', 'upload'); render();
        } catch (err) { UI.toast(err.message || 'Archivo no válido', 'info'); }
        t.value = '';
      }
    });
    el.addEventListener('input', e => { if (e.target.dataset.range === 'fontSize') document.documentElement.style.setProperty('--read-size', e.target.value + 'px'); });
    render();
  }

  MB.Settings = { view, diagnostics };
})(globalThis.MB);
