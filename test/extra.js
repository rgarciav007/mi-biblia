const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const FILE = 'file://' + path.join(__dirname, '..', 'dist', 'mi-biblia.html');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(FILE); await p.waitForFunction(() => window.__MB_READY);
  const r = [];
  // Selector de pasaje: libro → capítulo → rango de versículos
  await p.evaluate(() => location.hash = '#/leer/Juan 1'); await p.waitForTimeout(150);
  await p.click('[data-act=pick]'); await p.click('.sheet [data-back=b]'); await p.click('.sheet [data-t=AT]'); await p.click('.sheet [data-b="18"]'); await p.click('.sheet [data-c="91"]');
  await p.click('.sheet [data-v="1"]'); await p.click('.sheet [data-v="4"]'); await p.click('.sheet [data-open=range]'); await p.waitForTimeout(150);
  r.push(['Selector Salmos 91:1-4', decodeURIComponent(await p.evaluate(() => location.hash)), await p.evaluate(() => document.querySelectorAll('#view .v').length) === 4]);
  // Presentación: párrafo + letra grande + modo lectura
  await p.click('[data-act=display]'); await p.click('.sheet [data-k=layout][data-v=para]'); await p.click('.sheet [data-size="1"]'); await p.click('.sheet [data-size="1"]');
  await p.keyboard.press('Escape');
  r.push(['Párrafo + tamaño', await p.evaluate(() => [document.querySelector('.verses').className, getComputedStyle(document.querySelector('.verses')).fontSize].join(' ')), await p.evaluate(() => document.querySelector('.verses.para') && getComputedStyle(document.querySelector('.verses')).fontSize === '24px')]);
  await p.click('[data-act=focus]'); await p.waitForTimeout(100);
  r.push(['Modo lectura', '', await p.evaluate(() => document.body.classList.contains('focus') && getComputedStyle(document.querySelector('.sidebar')).display === 'none')]);
  await p.screenshot({ path: '/home/user/work/shots/12-focus.png' });
  await p.keyboard.press('Escape');
  r.push(['Salir con Esc', '', await p.evaluate(() => !document.body.classList.contains('focus'))]);
  await p.evaluate(() => MB.UI.setPref('layout', 'lines'));
  // Plan con atrasos: inicio hace 10 días, día 1-3 completos
  await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 9); MB.UI.setPref('planStart', MB.Plan.iso(d)); [1,2,3].forEach(n => [0,1,2].forEach(i => MB.Lib.PlanState.set(n, i, true))); MB.Lib.PlanState.set(4, 0, true); });
  await p.evaluate(() => location.hash = '#/plan'); await p.waitForTimeout(200);
  const st = await p.evaluate(() => ({ today: MB.Lib.PlanState.today(), late: MB.Lib.PlanState.late(), d4: MB.Lib.PlanState.dayStatus(4), d10: MB.Lib.PlanState.dayStatus(10), d11: MB.Lib.PlanState.dayStatus(11), next: MB.Lib.PlanState.nextPending() }));
  r.push(['Estados del calendario', JSON.stringify({ today: st.today, late: st.late, d4: st.d4, d10: st.d10, d11: st.d11, next: st.next.n + '.' + st.next.p }), st.today === 10 && st.late === 6 && st.d4 === 'part late' && st.d10 === 'today' && st.d11 === 'pending' && st.next.n === 4 && st.next.p === 1]);
  await p.screenshot({ path: '/home/user/work/shots/13-plan-late.png', fullPage: false });
  await p.evaluate(() => document.querySelector('[data-cal]').scrollIntoView());
  await p.screenshot({ path: '/home/user/work/shots/14-cal.png' });
  r.forEach(x => console.log(x[2] ? '✓' : '✗', x[0], x[1]));
  console.log('errores:', errs.length ? errs : 'ninguno');
  await b.close();
})();
