const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await page.goto('file://' + process.cwd() + '/dist/mi-biblia.html');
  await page.waitForFunction(() => window.__MB_READY, null, { timeout: 30000 });
  const shot = async n => page.screenshot({ path: '/home/user/work/shots/' + n + '.png' });
  await shot('01-home');
  for (const [h, n] of [['#/leer/Juan 3', '02-reader'], ['#/plan', '03-plan'], ['#/buscar?tab=palabras&q=misericordia', '04-search'], ['#/temas/paz', '05-topic'], ['#/favoritos', '06-favs'], ['#/historial', '07-hist'], ['#/ajustes', '08-settings']]) {
    await page.evaluate(h => location.hash = h, h); await page.waitForTimeout(500); await shot(n);
  }
  console.log('ERRORS:', errs.length ? errs.join('\n') : 'none');
  await browser.close();
})();
