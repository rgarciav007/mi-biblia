// Carga los módulos puros en Node para pruebas
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..','src');
const data=JSON.parse(fs.readFileSync(path.join(root,'rv1909.json'),'utf8'));
globalThis.MB={};
for(const f of ['01-bible.js','02-refs.js','04-search.js','04b-concepts.js','05-content.js','06-plan.js','07-xref.js'])
  if(fs.existsSync(path.join(root,'js',f))) vm.runInThisContext(fs.readFileSync(path.join(root,'js',f),'utf8'),{filename:f});
globalThis.MB.Bible.registerVersion('rv1909',{name:'Reina-Valera 1909',books:data.B,text:data.T,xr:data.XR});
module.exports=globalThis.MB;
