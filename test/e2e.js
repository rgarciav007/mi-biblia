// Pruebas de extremo a extremo en Chrome real (Playwright). Uso: node test/e2e.js
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const FILE = 'file://' + path.join(__dirname, '..', 'dist', 'mi-biblia.html');
const results = [];
const ok = (name, cond, detail = '') => { results.push({ name, ok: !!cond, detail }); console.log((cond ? '✓' : '✗') + ' ' + name + (detail ? ' — ' + detail : '')); };

// Voz simulada: registra lo que se "dice" y avanza con temporizadores
const FAKE_TTS = () => {
  window.__spoken = [];
  class U { constructor(t) { this.text = t; this.onend = null; this.onerror = null; this.onstart = null; } }
  window.SpeechSynthesisUtterance = U;
  const synth = {
    speaking: false, paused: false, pending: false, _cur: null, _t: null,
    getVoices: () => [{ name: 'Prueba Español', lang: 'es-ES', localService: true }],
    speak(u) { this._cur = u; this.speaking = true; window.__spoken.push(u.text); this._t = setTimeout(() => { if (this._cur === u) { this.speaking = false; this._cur = null; u.onend && u.onend({}); } }, window.__ttsDelay || 60); },
    cancel() { clearTimeout(this._t); const u = this._cur; this._cur = null; this.speaking = false; if (u && u.onerror) u.onerror({ error: 'interrupted' }); },
    pause() {}, resume() {}, addEventListener() {}, onvoiceschanged: null
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
};

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
  await ctx.addInitScript(FAKE_TTS);
  await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errors.push(m.text()); });
  const ready = () => page.waitForFunction(() => window.__MB_READY, null, { timeout: 30000 });
  const nav = async h => { await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(120); };
  await page.goto(FILE); await ready();

  // 1. Libros
  const nb = await page.evaluate(() => MB.Bible.bookCount() === 66 && [...Array(66).keys()].every(b => MB.Bible.name(b) && MB.Bible.chapters(b) > 0));
  ok('1. Están disponibles los 66 libros', nb);
  // 2. Todos los capítulos accesibles desde el lector (se abre cada uno de los 1.189)
  const chk = await page.evaluate(async () => {
    let bad = [], n = 0;
    for (let b = 0; b < 66; b++) for (let c = 1; c <= MB.Bible.chapters(b); c++) {
      history.replaceState(null, '', '#/leer/' + MB.Bible.name(b) + ' ' + c); MB.UI.dispatch();
      const shown = document.querySelectorAll('#view .v').length;
      if (shown !== MB.Bible.verses(b, c)) bad.push(MB.Bible.name(b) + ' ' + c);
      n++;
    }
    return { n, bad };
  });
  ok('2. Se puede acceder a todos los capítulos', chk.n === 1189 && !chk.bad.length, `${chk.n} capítulos abiertos en el lector, ${chk.bad.length} con error`);
  // 3. Correspondencia versículo/cita
  const corr = await page.evaluate(() => {
    const t = [['Juan 3:16', 'Porque de tal manera amó Dios al mundo'], ['Génesis 1:1', 'EN el principio crió Dios'], ['Salmos 23:1', 'JEHOVA es mi pastor'], ['Romanos 8:28', 'Y sabemos que á los que á Dios aman'], ['Apocalipsis 22:21', 'La gracia de nuestro Señor Jesucristo'], ['Mateo 5:3', 'Bienaventurados los pobres en espíritu']];
    return t.map(([r, s]) => { history.replaceState(null, '', '#/leer/' + r.split(':')[0] + '?v=' + r.split(':')[1]); MB.UI.dispatch(); const el = document.querySelector('#view .v.sel'); return el && MB.Bible.norm(el.textContent).includes(MB.Bible.norm(s)) ? null : r; }).filter(Boolean);
  });
  ok('3. Los versículos corresponden a su referencia', !corr.length, corr.length ? 'fallan: ' + corr.join(', ') : '6 citas de control');

  // 4. Búsqueda por libro, capítulo y versículo (filtros dinámicos)
  await nav('#/buscar?tab=filtros');
  await page.selectOption('[data-f=t]', 'NT');
  const ntBooks = await page.$$eval('[data-f=b] option', o => o.length - 1);
  await page.selectOption('[data-f=b]', '42');
  const chs = await page.$$eval('[data-f=c] option', o => o.length - 1);
  await page.selectOption('[data-f=c]', '3');
  const vs = await page.$$eval('[data-f=v1] option', o => o.length - 1);
  await page.selectOption('[data-f=v1]', '16');
  await page.selectOption('[data-f=v2]', '18');
  const sum = await page.textContent('[data-sum]');
  await page.click('[data-open]'); await page.waitForTimeout(150);
  const opened = await page.evaluate(() => [location.hash, document.querySelectorAll('#view .v').length]);
  ok('4a. Filtros dinámicos (testamento → libro → capítulo → versículos)', ntBooks === 27 && chs === 21 && vs === 36 && /Juan 3:16-18/.test(sum), `NT=${ntBooks} libros, Juan=${chs} caps, Juan 3=${vs} vv; «${sum}»`);
  ok('4b. Abrir pasaje desde filtros', decodeURIComponent(opened[0]).includes('Juan 3:16-18') && opened[1] === 3, decodeURIComponent(opened[0]));
  // Búsqueda por cita escrita
  await nav('#/buscar?tab=ref');
  for (const [q, n] of [['Juan 3:16', 1], ['Salmos 23', 6], ['Génesis 1:1-10', 10], ['Romanos 8:28-39', 12], ['Mateo 5:1-12', 12]]) {
    await page.fill('[data-in]', q); await page.press('[data-in]', 'Enter'); await page.waitForTimeout(120);
    const c = await page.evaluate(() => document.querySelectorAll('#view .v').length);
    ok(`4c. Cita «${q}»`, c === n, c + ' versículos');
    await nav('#/buscar?tab=ref');
  }
  // Barra global
  await page.fill('#gq', 'jn 14:6'); await page.press('#gq', 'Enter'); await page.waitForTimeout(150);
  ok('4d. Búsqueda global por abreviatura', (await page.evaluate(() => decodeURIComponent(location.hash))).includes('Juan 14:6'));
  // Por palabras
  await nav('#/buscar?tab=palabras&q=misericordia');
  await page.waitForTimeout(300);
  const wres = await page.evaluate(() => [document.querySelectorAll('#view [data-res] .item').length, document.querySelector('#view [data-res] b').textContent, document.querySelectorAll('#view mark').length]);
  ok('4e. Búsqueda por palabras con resaltado', wres[0] > 0 && wres[2] > 0, `${wres[1]}, ${wres[0]} mostrados`);
  await page.selectOption('[data-o=mode]', 'phrase'); await page.fill('[data-in]', 'Jehová es mi pastor'); await page.press('[data-in]', 'Enter'); await page.waitForTimeout(200);
  const ph = await page.evaluate(() => [...document.querySelectorAll('#view [data-res] .ref')].map(e => e.firstChild.textContent));
  ok('4f. Frase exacta', ph.includes('Salmos 23:1'), ph.join(', '));
  await page.selectOption('[data-o=mode]', 'all');
  await page.fill('[data-in]', 'fe'); await page.check('[data-o=whole]'); await page.press('[data-in]', 'Enter'); await page.waitForTimeout(250);
  const whole = await page.evaluate(() => [...document.querySelectorAll('#view mark')].every(m => MB.Bible.norm(m.textContent) === 'fe'));
  ok('4g. Palabra completa («fe» no coincide con «fiel»)', whole);
  await page.uncheck('[data-o=whole]');

  // 5. Rangos
  await nav('#/leer/Romanos 8:28-39');
  const rng = await page.evaluate(() => [...document.querySelectorAll('#view .v')].map(v => MB.Bible.dec(+v.dataset.k)[2]));
  ok('5a. Rango de versículos Romanos 8:28-39', rng.length === 12 && rng[0] === 28 && rng[11] === 39);
  await nav('#/leer/Génesis 1-3');
  ok('5b. Varios capítulos Génesis 1-3', await page.evaluate(() => document.querySelectorAll('#view .chap').length === 3 && document.querySelectorAll('#view .v').length === 80));
  await nav('#/leer/Juan 3:16-4:2');
  ok('5c. Rango entre capítulos Juan 3:16-4:2', await page.evaluate(() => document.querySelectorAll('#view .v').length === 23));
  await nav('#/leer/Juan 3');
  await page.click('[data-act=next]'); await page.waitForTimeout(120);
  const nx = await page.evaluate(() => decodeURIComponent(location.hash));
  await page.click('.rtool [data-act=prev]'); await page.waitForTimeout(120);
  const pv = await page.evaluate(() => decodeURIComponent(location.hash));
  ok('5d. Capítulo siguiente / anterior', nx.includes('Juan 4') && pv.includes('Juan 3'), nx + ' → ' + pv);
  await nav('#/leer/Malaquías 4'); await page.click('.rtool [data-act=next]'); await page.waitForTimeout(120);
  ok('5e. Paso entre libros (Malaquías 4 → Mateo 1)', (await page.evaluate(() => decodeURIComponent(location.hash))).includes('Mateo 1'));

  // 6. Referencias relacionadas
  await nav('#/leer/Juan 3');
  await page.click('#view .v[data-k="42003016"]');
  await page.waitForTimeout(150);
  const rel = await page.evaluate(() => ({ items: document.querySelectorAll('[data-aside] .xr').length, bar: !document.querySelector('#selbar').hidden, label: document.querySelector('#selbar .lbl').textContent, first: (document.querySelector('[data-aside] .xr[data-go]') || {}).dataset }));
  const expect = await page.evaluate(() => MB.Xref.direct(42, 3, 16).length);
  ok('6a. Panel de referencias al seleccionar versículo', rel.items > 0 && rel.bar && rel.label === 'Juan 3:16', `${rel.items} tarjetas; base de datos: ${expect} referencias directas`);
  const tk = +rel.first.go;
  await page.click(`[data-aside] .xr[data-go="${tk}"]`); await page.waitForTimeout(200);
  const landed = await page.evaluate(k => { const v = document.querySelector(`#view .v[data-k="${k}"]`); return !!v && v.classList.contains('sel'); }, tk);
  ok('6b. Al tocar una referencia se abre ese pasaje', landed, String(tk));
  const relAll = await page.evaluate(() => { const own = MB.Xref.related([42003016]); return [...own.sameBook, ...own.otherBooks].every(k => MB.Xref.direct(42, 3, 16).includes(k)); });
  ok('6c. Las referencias cruzadas provienen de la base (sin inventar)', relAll);

  // 7-8. Voz: pausa conserva posición; reinicio desde el principio
  await nav('#/leer/Juan 3');
  await page.evaluate(() => { window.__spoken.length = 0; });
  await page.click('.rtool [data-act=listen]');
  await page.waitForFunction(() => MB.TTS.get().idx >= 4, null, { timeout: 5000 });
  await page.click('#player [data-p=toggle]');
  const p1 = await page.evaluate(() => MB.TTS.get());
  const spokenBefore = await page.evaluate(() => window.__spoken.length);
  await page.waitForTimeout(400);
  const p2 = await page.evaluate(() => [MB.TTS.get(), window.__spoken.length]);
  const hl = await page.evaluate(() => { const s = document.querySelector('#view .v.speaking'); return s && +s.dataset.k; });
  ok('7a. Pausa: se detiene y conserva el versículo', p1.state === 'paused' && p2[0].idx === p1.idx && p2[1] === spokenBefore && hl === p1.key, `pausado en versículo ${p1.idx + 1}`);
  await page.evaluate(() => { window.__spoken.length = 0; });
  await page.click('#player [data-p=toggle]');
  await page.waitForTimeout(30);
  const resumed = await page.evaluate(i => ({ first: window.__spoken[0], expected: MB.Bible.text(42, 3, i + 1), st: MB.TTS.get().state }), p1.idx);
  ok('7b. Continuar retoma el mismo versículo (no el principio)', resumed.st === 'playing' && resumed.first && resumed.expected.startsWith(resumed.first.slice(0, 30)), `reanudó en Juan 3:${p1.idx + 1}`);
  await page.evaluate(() => { window.__ttsDelay = 700; }); await page.waitForTimeout(150);
  await page.click('#player [data-p=next]'); await page.waitForTimeout(20);
  const afterNext = await page.evaluate(() => MB.TTS.get().idx);
  await page.click('#player [data-p=prev]'); await page.waitForTimeout(20);
  const afterPrev = await page.evaluate(() => MB.TTS.get().idx);
  ok('7c. Siguiente / anterior versículo', afterPrev === afterNext - 1, `${afterNext + 1} → ${afterPrev + 1}`);
  await page.evaluate(() => { window.__spoken.length = 0; });
  await page.click('#player [data-p=restart]'); await page.waitForTimeout(30);
  const rs = await page.evaluate(() => [MB.TTS.get().idx, window.__spoken.find(t => /^Juan, capítulo 3\./.test(t))]);
  ok('8. Reiniciar comienza desde el primer versículo', rs[0] === 0 && rs[1] && rs[1].includes('Nicodemo'), rs[1] && rs[1].slice(0, 70));
  await page.evaluate(() => { window.__ttsDelay = 60; });
  await page.click('#player [data-p=stop2]');
  ok('7d. Detener', await page.evaluate(() => MB.TTS.get().state === 'idle' && document.querySelector('#player').hidden));
  // Capítulo largo: Salmos 119 completo con la voz simulada (176 versículos)
  await nav('#/leer/Salmos 119');
  await page.click('.rtool [data-act=listen]');
  const t0 = Date.now();
  await page.waitForFunction(() => MB.TTS.get().state === 'idle', null, { timeout: 60000 });
  const long = await page.evaluate(() => window.__spoken.filter(s => s).length);
  ok('7e. Reproducción estable en capítulo largo (Salmos 119)', long >= 176, `${long} fragmentos en ${((Date.now() - t0) / 1000).toFixed(1)} s`);

  // Favoritos, notas y carpetas
  await nav('#/leer/Filipenses 4');
  await page.click('#view .v[data-k="49004013"]');
  await page.click('#selbar [data-s=fav]');
  await page.click('.sheet [data-fold] [data-id="promesas"]');
  await page.fill('.sheet [data-note]', 'Mi versículo de fortaleza');
  await page.click('.sheet [data-ok]');
  await page.click('#selbar [data-s=note]');
  await page.fill('.sheet [data-note]', 'Nota de prueba sobre Filipenses 4:13');
  await page.click('.sheet [data-ok]');
  await nav('#/leer/Juan 3'); await page.click('.rtool [data-act=favch]'); await page.click('.sheet [data-ok]');
  await nav('#/favoritos');
  const favs = await page.evaluate(() => [...document.querySelectorAll('#view .item .ref')].map(r => r.textContent));
  ok('Favoritos con carpeta y nota (versículo y capítulo)', favs.some(f => f.includes('Filipenses 4:13') && f.includes('Promesas')) && favs.some(f => f.includes('Juan 3') && f.includes('Capítulo')), favs.join(' | '));
  await nav('#/notas');
  ok('Notas personales por versículo', await page.evaluate(() => document.querySelector('#view').textContent.includes('Nota de prueba sobre Filipenses 4:13')));

  // 9. Progreso anual persistente
  await nav('#/');
  await page.click('[data-today] [data-day="1"][data-part="0"] [data-r=toggle]');
  await page.click('[data-today] [data-day="1"][data-part="1"] [data-r=toggle]');
  await page.waitForTimeout(300);
  await page.reload(); await ready();
  const persisted = await page.evaluate(() => [MB.Lib.PlanState.isDone(1, 0), MB.Lib.PlanState.isDone(1, 1), MB.Lib.PlanState.isDone(1, 2), MB.Store.mode(), MB.Lib.Favs.all().length, MB.Lib.Notes.all().length]);
  ok('9. El progreso anual se conserva al recargar', persisted[0] && persisted[1] && !persisted[2], `almacenamiento: ${persisted[3]}; favoritos ${persisted[4]}, notas ${persisted[5]} tras recargar`);
  await page.click('[data-app=continue] >> nth=0'); await page.waitForTimeout(200);
  ok('9b. «Continuar mi lectura» lleva al siguiente pasaje pendiente', (await page.evaluate(() => decodeURIComponent(location.hash))).includes('Mateo 1') && (await page.evaluate(() => location.hash.includes('plan=1.2'))));
  await page.click('[data-donebox] [data-act=done]'); await page.waitForTimeout(100);
  await nav('#/plan');
  const pst = await page.evaluate(() => [document.querySelector('.day[data-d="1"]').className, document.querySelector('.stat b').textContent]);
  ok('9c. Calendario muestra el día completado', pst[0].includes('done') && pst[1] === '1', pst[0]);

  // 10. Plan: sin duplicados ni omisiones
  const pv2 = await page.evaluate(() => Object.keys(MB.Plan.TYPES).map(t => MB.Plan.validate(MB.Plan.get(t))));
  ok('10. Plan anual sin duplicaciones ni omisiones', pv2.every(v => v.ok && v.books === 66 && v.chapters === 1189 && v.verses === 31102 && !v.duplicates && !v.omissions), pv2.map(v => `${v.days} días/${v.books} libros/${v.chapters} caps/${v.verses} vv/${v.duplicates} dup/${v.omissions} omis`).join(' · '));

  // Historial y última posición
  await nav('#/leer/Isaías 40'); await page.waitForTimeout(100);
  await page.evaluate(() => { const v = document.querySelector('#view .v[data-k="22040028"]'); v.scrollIntoView({ block: 'start', behavior: 'instant' }); });
  await page.waitForTimeout(150);
  await nav('#/historial');
  const lp = await page.evaluate(() => MB.Lib.LastPos.get());
  await page.click('#view [data-a=resume]'); await page.waitForTimeout(250);
  ok('Historial: continuar exactamente donde se dejó', lp.label === 'Isaías 40' && lp.key >= 22040026 && (await page.evaluate(() => location.hash.includes('at='))), `última posición: Isaías 40:${lp.key % 1000}`);

  // Tarjeta para compartir
  await nav('#/leer/Juan 3'); await page.click('#view .v[data-k="42003016"]'); await page.click('#selbar [data-s=img]');
  await page.waitForFunction(() => { const i = document.querySelector('.sheet [data-img]'); return i && i.naturalWidth > 0; }, null, { timeout: 8000 });
  await page.click('.sheet [data-bg=noche]'); await page.click('.sheet [data-fm=cuadrado]');
  await page.waitForTimeout(400);
  const dims = await page.evaluate(() => [document.querySelector('.sheet [data-img]').naturalWidth, document.querySelector('.sheet [data-img]').naturalHeight]);
  await page.screenshot({ path: '/home/user/work/shots/10-card.png' });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('.sheet [data-a=dl]')]);
  ok('Tarjetas: fondos, formatos y descarga PNG', dims[0] === 1080 && dims[1] === 1080 && /\.png$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  await page.keyboard.press('Escape');

  // Exportar / importar
  await nav('#/ajustes');
  const [ex] = await Promise.all([page.waitForEvent('download'), page.click('[data-a=export]')]);
  const exPath = '/home/user/work/backup.json'; await ex.saveAs(exPath);
  const bk = JSON.parse(require('fs').readFileSync(exPath, 'utf8'));
  await page.evaluate(() => { MB.Store.clear('favorites'); MB.Store.clear('notes'); });
  await page.setInputFiles('[data-a=import]', exPath);
  await page.click('.sheet [data-ok]'); await page.waitForTimeout(200);
  const restored = await page.evaluate(() => [MB.Lib.Favs.all().length, MB.Lib.Notes.all().length, MB.Lib.PlanState.isDone(1, 0)]);
  ok('Exportar e importar datos personales', bk.app === 'Mi Biblia' && restored[0] === 2 && restored[1] === 1 && restored[2], `respaldo con ${bk.data.favorites.length} favoritos, ${bk.data.notes.length} notas`);
  await page.click('[data-a=diag]');
  const dg = await page.evaluate(() => MB.Settings.diagnostics().map(d => d.ok));
  ok('Diagnóstico interno', dg.every(Boolean), `${dg.filter(Boolean).length}/${dg.length}`);
  // Reiniciar plan con confirmación
  await page.click('[data-a=reset]'); await page.click('.sheet [data-close] >> nth=-1'); await page.waitForTimeout(100);
  const stillDone = await page.evaluate(() => MB.Lib.PlanState.isDone(1, 0));
  await page.click('[data-a=reset]'); await page.click('.sheet [data-ok]'); await page.waitForTimeout(100);
  ok('Reiniciar plan pide confirmación', stillDone && !(await page.evaluate(() => MB.Lib.PlanState.isDone(1, 0))));

  // Temas oscuro y sepia
  for (const th of ['dark', 'sepia']) { await page.evaluate(t => MB.UI.setPref('theme', t), th); await nav('#/leer/Salmos 23'); await page.screenshot({ path: `/home/user/work/shots/11-${th}.png` }); }
  await page.evaluate(() => MB.UI.setPref('theme', 'light'));

  // 11. Teléfono
  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await mob.addInitScript(FAKE_TTS); await mob.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const mp = await mob.newPage();
  mp.on('pageerror', e => errors.push('móvil: ' + e.message));
  await mp.goto(FILE); await mp.waitForFunction(() => window.__MB_READY);
  const over = [];
  for (const [h, n] of [['#/', 'm1-home'], ['#/leer/Juan 3', 'm2-reader'], ['#/plan', 'm3-plan'], ['#/buscar?tab=palabras&q=amor', 'm4-search'], ['#/favoritos', 'm5-favs'], ['#/ajustes', 'm6-settings'], ['#/temas', 'm7-topics']]) {
    await mp.evaluate(h => location.hash = h, h); await mp.waitForTimeout(250);
    const w = await mp.evaluate(() => [document.documentElement.scrollWidth, document.querySelector('#view').scrollWidth, innerWidth]);
    if (w[0] > w[2] + 1 || w[1] > w[2] + 1) over.push(h + ' ' + w.join('/'));
    await mp.screenshot({ path: `/home/user/work/shots/${n}.png` });
  }
  await mp.evaluate(() => location.hash = '#/leer/Juan 3'); await mp.waitForTimeout(200);
  await mp.tap('#view .v[data-k="42003016"]'); await mp.waitForTimeout(150);
  await mp.tap('#selbar [data-s=from]'); await mp.waitForTimeout(80);
  await mp.tap('#player [data-p=toggle]'); await mp.waitForTimeout(50);
  await mp.screenshot({ path: '/home/user/work/shots/m8-reader-actions.png' });
  await mp.tap('#selbar [data-s=rel]'); await mp.waitForTimeout(200);
  const sheetRel = await mp.evaluate(() => document.querySelectorAll('.sheet .xr').length);
  await mp.screenshot({ path: '/home/user/work/shots/m9-related.png' });
  ok('11. Interfaz en teléfono (390 px): sin desbordes, barra inferior, acciones y referencias', !over.length && sheetRel > 0 && await mp.evaluate(() => getComputedStyle(document.querySelector('.tabbar')).display === 'flex'), over.join('; ') || `${sheetRel} referencias en hoja inferior`);
  const tab = await browser.newContext({ viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true });
  await tab.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const tp = await tab.newPage(); tp.on('pageerror', e => errors.push('tableta: ' + e.message));
  await tp.goto(FILE + '#/leer/Salmos 1'); await tp.waitForFunction(() => window.__MB_READY); await tp.waitForTimeout(200);
  await tp.screenshot({ path: '/home/user/work/shots/t1-tablet.png' });
  ok('11b. Tableta (820 px)', await tp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

  // 4i. Búsqueda por significado (palabras relacionadas)
  await nav('#/buscar?tab=palabras&q=coraje'); await page.waitForTimeout(300);
  await page.selectOption('[data-o=mode]', 'all'); await page.waitForTimeout(300);
  const relq = await page.evaluate(() => ({ n: document.querySelectorAll('#view [data-list] .item').length, note: (document.querySelector('#view [data-note]') || {}).textContent || '', marks: [...document.querySelectorAll('#view [data-list] mark')].slice(0, 30).map(m => m.textContent.toLowerCase()), chips: [...document.querySelectorAll('#view [data-relbox] [data-s]')].map(c => c.textContent), topic: !!document.querySelector('#view [data-relbox] a[href="#/temas/paciencia"]') }));
  ok('4i. «coraje» (no está en la RV 1909) muestra versículos de ira/enojo', relq.n > 0 && /no aparece/.test(relq.note) && relq.marks.some(m => /^(ira|enojo|furor|cólera)$/.test(m)) && relq.chips.includes("ira") && relq.topic, `${relq.n} mostrados; palabras: ${relq.chips.slice(0, 6).join(', ')}`);
  await page.fill('[data-in]', 'enojo'); await page.press('[data-in]', 'Enter'); await page.waitForTimeout(250);
  const r1 = await page.evaluate(() => [document.querySelectorAll('#view [data-list] .item').length, !!document.querySelector('#view [data-rel="1"]')]);
  await page.click('#view [data-rel="1"]'); await page.waitForTimeout(250);
  const r2 = await page.evaluate(() => [document.querySelectorAll('#view [data-list] mark').length, document.querySelector('#view [data-res] > .row b').textContent, [...document.querySelectorAll('#view [data-list] mark')].map(m => m.textContent.toLowerCase())]);
  ok('4j. «enojo» ofrece ver versículos relacionados (ira, furor…)', r1[0] > 0 && r1[1] && /relacionados/.test(r2[1]) && r2[2].includes('ira'), r2[1]);
  await page.fill('[data-in]', 'misericordai'); await page.press('[data-in]', 'Enter'); await page.waitForTimeout(250);
  const r3 = await page.evaluate(() => [document.querySelectorAll('#view [data-list] .item').length, (document.querySelector('#view [data-note]') || {}).textContent || '']);
  ok('4k. Palabra mal escrita sugiere la correcta', r3[0] > 0 && /misericordia/.test(r3[1]), r3[1].trim());
  await page.fill('[data-in]', 'xqzwv'); await page.press('[data-in]', 'Enter'); await page.waitForTimeout(250);
  ok('4l. Sin coincidencias, se ofrecen temas', await page.evaluate(() => document.querySelectorAll('#view [data-res] .topic-card').length >= 18));

  // 12. Errores
  ok('12. Sin errores de JavaScript', !errors.length, errors.slice(0, 5).join(' | ') || 'ninguno en escritorio, tableta ni teléfono');
  await browser.close();
  const f = results.filter(r => !r.ok);
  console.log(`\n${results.length - f.length}/${results.length} pruebas correctas`);
  require('fs').writeFileSync('/home/user/work/e2e-results.json', JSON.stringify(results, null, 1));
  process.exit(f.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
