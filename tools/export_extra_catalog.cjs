/* Exporta sólo metadatos de escenas propias, sin leer ni reescribir fuentes. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const context=vm.createContext({StickExtraPacks:[]});
for(const name of ['extra-scenes-a.js','extra-scenes-b.js','extra-animations.js'])vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context,{filename:name});
const catalog=context.StickExtras;
const entries=catalog.entries.map(({draw,...entry})=>entry);
const artifact={schemaVersion:1,count:entries.length,world:{columns:3,rows:3,cellSize:32},provenance:catalog.provenance,categories:catalog.categories,animations:entries};
const out=path.join(root,'assets/generated/extra-animations.json');
fs.writeFileSync(out,JSON.stringify(artifact,null,2)+'\n');
const lines=['# 100 animaciones nuevas para Stick','','Repertorio implementado en el catálogo de la mascota. Cada escena se puede elegir o pedir con su frase. Los diez viajes cambian de cuadrado al llegar; el mundo tiene tres plantas y tres columnas. Las otras noventa escenas se desarrollan dentro del cuadrado actual.','',''+catalog.provenance,'','Las poses nativas son de 32 × 32 y se muestran sin suavizado. Los viajes ocupan también la celda vecina. Las duraciones son propias, no recuperadas del juguete.',''];
for(const [category,label] of Object.entries(catalog.categories)){
  lines.push('## '+label,'','| N.º | Animación | Qué sucede | Frase para pedirla | Duración |','| --- | --- | --- | --- | --- |');
  for(const entry of entries.filter(entry=>entry.category===category))lines.push(`| ${entry.number} | ${entry.label} | ${entry.description} | ${entry.command} | ${entry.duration.toFixed(1)} s |`);
  lines.push('');
}
lines.push('## Usar el catálogo','','En la portada, «100 pequeñas aventuras» permite buscar por nombre, objeto o frase y filtrar por diez familias. Las miniaturas permanecen quietas; al elegir una, se reproduce en el mundo principal. «Sorpréndeme» elige una escena disponible. La autonomía también incorpora este repertorio.','','El catálogo JSON está en `assets/generated/extra-animations.json`. Para regenerar este documento y sus metadatos desde el código, ejecutar desde la raíz:','','```bash','node prototypes/cube-world/tools/export_extra_catalog.cjs','```','');
fs.writeFileSync(path.join(root,'ANIMATIONS.md'),lines.join('\n'));
console.log(JSON.stringify({count:entries.length,categories:Object.keys(catalog.categories).length,output:out}));
