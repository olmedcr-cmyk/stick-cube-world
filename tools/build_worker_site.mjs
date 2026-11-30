/* Prepara dist-site/ para Cloudflare: solo la portada y el agente.
   No copia servidor, pruebas, documentación, referencias ni el archivo de vecinos.
   Uso: node tools/build_worker_site.mjs */
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {injectAgent} from '../server/context.mjs';

const require=createRequire(import.meta.url);
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'dist-site');
const {sources}=require('./bundle_android.cjs');
const files=[...sources,'reactive-agent.js','reactive-ui.js','reactive.css'];

fs.rmSync(out,{recursive:true,force:true});
for(const file of files){
  const target=path.join(out,file);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(path.join(root,file),target);
}
// Ollama solo existe en el ordenador de casa: en la web publicada no se sondea.
fs.writeFileSync(path.join(out,'local-mind.js'),"globalThis.LocalMind={probe:async()=>({available:false,model:null,reason:'hosted'}),createProvider(){throw new Error('La IA local no forma parte de la web publicada.');}};\n");
let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const nav=/\s*<nav class="archive-links"[^>]*>[\s\S]*?<\/nav>/;
if(!nav.test(html)||!html.includes('</head>'))throw new Error('La portada cambió: revisar tools/build_worker_site.mjs.');
html=injectAgent(html.replace(nav,'')).replace('</head>','  <style>.mind-settings{display:none}</style>\n</head>');
fs.writeFileSync(path.join(out,'index.html'),html);
for(const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)){
  const local=match[1].split('?')[0];
  if(/^(https?:|\/\/)/.test(local)||!fs.existsSync(path.join(out,local)))throw new Error('Recurso sin empaquetar: '+match[1]);
}
const bytes=fs.readdirSync(out,{recursive:true}).map(name=>path.join(out,name)).filter(file=>fs.statSync(file).isFile()).reduce((sum,file)=>sum+fs.statSync(file).size,0);
console.log(`dist-site: ${files.length+2} archivos, ${(bytes/1024).toFixed(0)} KB`);
