// Construye dist/mi-biblia.html (un único archivo autónomo)
const fs = require('fs'), path = require('path');
const S = p => path.join(__dirname, 'src', p);
const data = JSON.parse(fs.readFileSync(S('rv1909.json'), 'utf8'));
const dataJs = 'window.MB_DATA_RV1909=' + JSON.stringify(data).replace(/<\//g, '<\\/') + ';';
const files = fs.readdirSync(S('js')).filter(f => f.endsWith('.js')).sort();
const scripts = files.map(f => `<script>/* ===== ${f} ===== */\n${fs.readFileSync(S('js/' + f), 'utf8')}</script>`).join('\n');
let html = fs.readFileSync(S('index.html'), 'utf8');
html = html.replace('/*STYLES*/', () => fs.readFileSync(S('styles.css'), 'utf8'))
           .replace('/*DATA*/', () => dataJs)
           .replace('/*SCRIPTS*/', () => scripts);
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'mi-biblia.html'), html);
console.log('dist/mi-biblia.html', (html.length / 1e6).toFixed(2), 'MB,', files.length, 'módulos');
// Versión instalable (PWA): index.html + manifiesto + service worker + iconos
const pw = path.join(__dirname, 'dist', 'pwa');
fs.mkdirSync(pw, { recursive: true });
fs.writeFileSync(path.join(pw, 'index.html'), html);
for (const f of fs.readdirSync(path.join(__dirname, 'pwa'))) fs.copyFileSync(path.join(__dirname, 'pwa', f), path.join(pw, f));
console.log('dist/pwa/ lista para publicar');
