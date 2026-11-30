/* Exporta metadatos de las escenas de habitación. No carga ni modifica sprites. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const context = vm.createContext({StickRoomPacks: []});
for (const filename of ['room-scenes-play.js', 'room-scenes-space.js','room-scene-xylophone.js', 'room-animations.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, filename), 'utf8'), context, {filename, timeout: 1000});
}
const catalog = context.StickRoomScenes;
const refinedIds = ['jump_rope', 'ball_bounce', 'wall_ball', 'push_box', 'clean_window', 'xylophone'];
const animations = catalog.entries.map(({draw, ...entry}) => ({...entry, revision: refinedIds.includes(entry.id) ? 'refined' : 'new'}));
const artifact = {
  schemaVersion: 1,
  surface: 'index.html',
  count: animations.length,
  added: animations.filter(entry => entry.revision === 'new').length,
  refined: refinedIds.length,
  refinedIds,
  combinedExtraCount: 103,
  world: {width: 48, height: 48, floorY: 47, separateFloorLine: false, sourceFrameSize: 32, posesPerSecond: 8},
  provenance: catalog.provenance,
  categories: catalog.categories,
  limits: ['Sólo la portada de un cuadrado; el archivo de cien escenas permanece intacto.', 'El visitante es una animación temporal, sin necesidades ni decisiones independientes.', 'El saludo superior muestra a un vecino asomado por el techo; no crea otro cuadrado.'],
  animations
};
const output = path.join(root, 'assets/generated/room-animations.json');
fs.writeFileSync(output, JSON.stringify(artifact, null, 2) + '\n');
const cell = value => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
const lines = [
  '# 19 escenas para habitar el cuadrado', '',
  'Repertorio implementado en la portada de Stick: **13 actividades nuevas y 6 refinadas**. Las seis refinadas reemplazan allí sus versiones anteriores; el total de extras disponibles pasa de 90 a **103**, además de las secuencias fuente y actividades previas. El archivo `neighbors.html` conserva sus cien escenas originales.', '',
  catalog.provenance, '',
  '## Espacio y procedencia', '',
  'La habitación mide **48 × 48 píxeles**. Su base es el límite inferior **y = 47**, sin una línea de suelo separada. Los contactos con paredes y techo usan los límites del cuadrado. Las fuentes de 32 × 32 y sus matrices permanecen intactas; el pintor copia cabeza y torso y dibuja articulaciones y accesorios propios.', '',
  'Las fotografías aportadas sirven como referencia para gestos y objetos. No se interpretan defectos del LCD como rasgos del personaje. Estas escenas responden a la ampliación solicitada; no son secuencias extraídas del juguete ni una reproducción de su firmware. Se dibujan a ocho poses por segundo, sin suavizado.', '',
  '## Probar las escenas', '',
  'Abre **Su día → Probar una actividad**, elige una opción y pulsa **Vamos**. También puedes escribir su frase en «Háblale». La autonomía y el modelo local pueden elegir estas acciones cuando el estado de Stick lo permite. El modelo selecciona escenas ya implementadas; no genera nuevos fotogramas.', ''
];
for (const [category, label] of Object.entries(catalog.categories)) {
  const entries = animations.filter(entry => entry.category === category);
  if (!entries.length) continue;
  lines.push('## ' + label, '', '| Animación | Qué sucede | Frase | Duración | Cambio |', '| --- | --- | --- | --- | --- |');
  for (const entry of entries) {
    lines.push(`| ${cell(entry.label)} | ${cell(entry.description)} | ${cell(entry.command)} | ${entry.duration.toFixed(1).replace('.', ',')} s | ${entry.revision === 'refined' ? 'Refinada' : 'Nueva'} |`);
  }
  lines.push('');
}
lines.push('## Visitas y límites', '',
  'Las escenas de visita muestran temporalmente a otro personaje en el cuadrado. Su entrada, saludo, intercambio de pelota y salida pertenecen a la animación: este visitante no tiene un segundo cerebro, necesidades o memoria independientes. El vecino de arriba se asoma por el borde superior; la portada mantiene un único cuadrado.', '',
  'Para la convivencia con dos motores independientes y el mapa de varios cuadrados se conserva «Vecinos y animaciones». Las escenas de esta ampliación no se añaden al archivo ni cambian sus exportaciones anteriores.', '',
  '## Regenerar documentación y metadatos', '',
  'Desde la raíz del repositorio:', '', '```bash', 'node tools/export_room_catalog.cjs', '```', '',
  'El comando carga únicamente los tres packs de escenas y su catálogo, sin dibujar ni abrir archivos fuente. Escribe este documento y `assets/generated/room-animations.json`, que contiene frases, categorías, duraciones y límites sin funciones de dibujo.', '');
fs.writeFileSync(path.join(root, 'ROOM_ANIMATIONS.md'), lines.join('\n'));
console.log(JSON.stringify({count: artifact.count, added: artifact.added, refined: artifact.refined, output}));
