const MB = require('./load.js'); const assert = require('assert');
const st = MB.Bible.stats(); assert.equal(st.books, 66); assert.equal(st.chapters, 1189); assert.equal(st.verses, 31102);
for (const t of Object.keys(MB.Plan.TYPES)) { const v = MB.Plan.validate(MB.Plan.get(t)); assert.ok(v.ok, t); assert.equal(v.duplicates, 0); assert.equal(v.omissions, 0); }
const P = MB.Refs.parse;
assert.equal(MB.Refs.format(P('Jn 3,16')), 'Juan 3:16'); assert.equal(MB.Refs.count(P('Romanos 8:28-39')), 12);
assert.equal(MB.Refs.count(P('Génesis 1-3')), 80); assert.ok(P('Juan 22').err); assert.equal(P('amor'), null);
assert.equal(MB.Content.load().bad.length, 0);
console.log('Pruebas unitarias: OK (datos, citas, plan, contenido)');
