'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPet, actions } = require('../pet-engine.js');

const extras = [
  { id: 'ladder_up', label: 'Escalera hacia arriba', description: 'Subo al cuadrado de arriba.', command: 'sube al cuadrado de arriba', keywords: ['subir al cuadrado de arriba', 'cuadrado de arriba'], duration: 1, energy: 'active', travel: { dx: 0, dy: -1 } },
  { id: 'ladder_down', label: 'Escalera hacia abajo', description: 'Bajo al cuadrado vecino.', command: 'baja al cuadrado de abajo', keywords: ['cuadrado de abajo'], duration: 1, energy: 'active', travel: { dx: 0, dy: 1 } },
  { id: 'walk_left', label: 'Vecino izquierdo', description: 'Voy al cuadrado izquierdo.', command: 've al cuadrado izquierdo', keywords: ['cuadrado izquierdo'], duration: 1, energy: 'active', travel: { dx: -1, dy: 0 } },
  { id: 'walk_right', label: 'Vecino derecho', description: 'Voy al cuadrado derecho.', command: 've al cuadrado derecho', keywords: ['cuadrado derecho'], duration: 1, energy: 'active', travel: { dx: 1, dy: 0 } },
  { id: 'clean_glass', label: 'Limpiar cristales', description: 'Dejo el cristal brillante.', command: 'limpia cristales', keywords: ['limpiar cristales', 'limpies cristales'], duration: 2, energy: 'active' },
  { id: 'bounce_ball', label: 'Pelota que rebota', description: 'Lanzo y atrapo una pelota.', command: 'rebota la pelota', keywords: ['pelota rebotando', 'rebotar la pelota'], duration: 3, energy: 'active' },
  { id: 'read_book', label: 'Leer un libro', description: 'Me siento con un libro.', command: 'lee un libro', keywords: ['leer un libro'], duration: 2, energy: 'calm' },
  ...Array.from({ length: 93 }, (_, index) => ({ id: `scene_${index + 1}`, label: `Escena ${index + 1}`, description: `Pruebo la escena ${index + 1}.`, command: `prueba escena ${index + 1}`, keywords: [], duration: 1 + index % 3, energy: index % 3 === 0 ? 'calm' : 'active' }))
];

function advance(pet, seconds, step = 0.05) {
  for (let elapsed = 0; elapsed < seconds - 1e-8; elapsed += step) pet.update(Math.min(step, seconds - elapsed));
}
function manualPet(options = {}) {
  const pet = createPet({ extraAnimations: extras, ...options });
  pet.setAutonomous(false);
  return pet;
}

test('el catálogo admite 100 acciones por instancia sin modificar el contrato antiguo', () => {
  assert.equal(extras.length, 100);
  for (const extra of extras) {
    const pet = manualPet();
    if (extra.id === 'ladder_down') pet.state.world.row = 1;
    assert.equal(pet.perform(extra.id).action, extra.id, extra.id);
    assert.equal(pet.state.actionDuration, extra.duration);
  }
  assert.equal(actions.length, 18);
  assert.equal(actions.includes('clean_glass'), false);
  assert.equal(createPet().perform('clean_glass').recognized, false);
});

test('reconoce las 100 frases y prioriza frases específicas sobre verbos genéricos', () => {
  for (const extra of extras) {
    const pet = manualPet();
    if (extra.id === 'ladder_down') pet.state.world.row = 1;
    const result = pet.receive(`Por favor, ${extra.command.toUpperCase()}.`);
    assert.equal(result.action, extra.id, extra.command);
    assert.equal(result.recognized, true);
  }
  assert.equal(manualPet().receive('¡Limpia cristáles!').action, 'clean_glass');
  assert.equal(manualPet().receive('rebota la pelotaza').recognized, false);
  assert.equal(manualPet().receive('prueba escena 1000').recognized, false);
});

test('los datos del catálogo se copian y las instancias no comparten registros', () => {
  const input = JSON.parse(JSON.stringify(extras));
  const a = manualPet({ extraAnimations: input });
  input[0].travel.dy = 1;
  input[4].duration = 20;
  input[4].keywords.push('borrar todo');
  assert.equal(a.perform('clean_glass').action, 'clean_glass');
  assert.equal(a.state.actionDuration, 2);
  assert.equal(a.receive('borrar todo').recognized, false);
  a.perform('ladder_up');
  assert.deepEqual(a.state.journey.to, { column: 1, row: 1 });
  const b = createPet({ extraAnimations: [extras[5]] });
  assert.equal(b.perform('clean_glass').recognized, false);
  assert.equal(b.perform('bounce_ball').recognized, true);
});

test('metadatos inválidos, duplicados y funciones no crean acciones ejecutables', () => {
  const good = extras[4];
  const invalid = [
    null, {}, { ...good, id: 'Bad-id' }, { ...good, id: '__proto__' }, { ...good, id: 'bike' },
    { ...good, id: 'infinite', duration: Infinity }, { ...good, id: 'negative', duration: -1 },
    { ...good, id: 'huge', duration: 31 }, { ...good, id: 'empty_label', label: '' },
    { ...good, id: 'empty_command', command: '' }, { ...good, id: 'diagonal', travel: { dx: 1, dy: 1 } },
    { ...good, id: 'teleport', travel: { dx: 2, dy: 0 } }, { ...good, id: 'zero', travel: { dx: 0, dy: 0 } },
    { ...good, id: 'fraction', travel: { dx: 0.5, dy: 0.5 } }, { ...good, id: 'bad_travel', travel: null }
  ];
  const pet = manualPet({ extraAnimations: [...invalid, { ...good, draw() { throw Error('No ejecutar datos'); } }, { ...good, duration: 20 }] });
  for (const entry of invalid) if (entry && entry.id && entry.id !== 'bike') assert.equal(pet.perform(entry.id).recognized, false, entry.id);
  pet.perform('clean_glass');
  assert.equal(pet.state.actionDuration, 2);
  assert.equal({}.polluted, undefined);
  assert.equal(manualPet({ extraAnimations: {} }).perform('clean_glass').recognized, false);
});

test('negar una escena la cancela y las preferencias la recuerdan sin ejecutarla', () => {
  const pet = manualPet();
  pet.receive('me gusta limpiar cristales');
  assert.equal(pet.state.memory.favoriteAction, 'clean_glass');
  assert.equal(pet.state.action, 'idle');
  pet.receive('limpia cristales');
  pet.receive('no limpies cristales');
  assert.equal(pet.state.action, 'idle');
  pet.receive('nunca rebota la pelota');
  assert.equal(pet.state.action, 'idle');
  assert.equal(pet.receive('me gusta rebotar la pelota').recognized, true);
  assert.equal(pet.state.memory.favoriteAction, 'bounce_ball');
});

test('perform respeta prioridad, necesidades, pausa, sueño y eventos', () => {
  const pet = manualPet();
  pet.state.energy = 39;
  pet.state.mood = 42;
  pet.setPaused(true);
  const result = pet.perform('clean_glass');
  assert.equal(result.recognized, true);
  assert.equal(pet.state.paused, false);
  assert.equal(pet.state.energy, 39);
  assert.equal(pet.state.mood, 44);
  assert.equal(pet.state.actionOrigin, 'message');
  assert.equal(pet.takeEvents().at(-1).text, result.reply);
  pet.receive('duerme'); advance(pet, 2);
  assert.match(pet.perform('bounce_ball').reply, /despierta/);
  assert.equal(pet.state.action, 'sleep');
  pet.perform('wake_up'); advance(pet, 4);
  assert.equal(pet.perform('bounce_ball').action, 'bounce_ball');
});

test('una orden de catálogo abre el entorno para mostrar su animación', () => {
  const pet = manualPet();
  pet.state.room = { lightsOn: false, blindsClosed: true };
  pet.perform('clean_glass');
  assert.deepEqual(pet.state.room, { lightsOn: true, blindsClosed: false });
});

test('viajar conserva origen durante la animación y llega solo al terminar', () => {
  const pet = manualPet();
  assert.deepEqual(pet.state.world, { column: 1, row: 2, columns: 3, rows: 3 });
  assert.equal(pet.state.journey, null);
  pet.perform('ladder_up');
  assert.deepEqual(pet.state.journey, { from: { column: 1, row: 2 }, to: { column: 1, row: 1 } });
  advance(pet, 0.99);
  assert.equal(pet.state.world.row, 2);
  advance(pet, 0.01);
  assert.equal(pet.state.world.row, 1);
  assert.equal(pet.state.action, 'idle');
  assert.equal(pet.state.journey, null);
  assert.ok(pet.takeEvents().some(event => event.type === 'state' && /cuadrado 2, 2/.test(event.text)));
});

test('pausar congela viaje y reanudar conserva el recorrido pendiente', () => {
  const pet = manualPet();
  pet.perform('ladder_up'); advance(pet, 0.4);
  pet.setPaused(true);
  const before = pet.snapshot(); advance(pet, 10);
  assert.deepEqual(pet.snapshot(), before);
  pet.setPaused(false); advance(pet, 0.6);
  assert.equal(pet.state.world.row, 1);
});

test('cancelar o reemplazar un viaje no mueve al personaje a otra celda', () => {
  for (const cancel of [pet => pet.receive('deja de subir al cuadrado de arriba'), pet => pet.perform('clean_glass'), pet => pet.touch(), pet => pet.receive('no hagas nada')]) {
    const pet = manualPet();
    pet.perform('ladder_up'); advance(pet, 0.4); cancel(pet);
    assert.equal(pet.state.journey, null);
    advance(pet, 10);
    assert.equal(pet.state.world.row, 2);
    assert.equal(pet.state.world.column, 1);
  }
});

test('los bordes superiores e inferiores rechazan viajes sin envolver el mapa', () => {
  const pet = manualPet();
  assert.match(pet.perform('ladder_down').reply, /borde del mundo/);
  for (let row = 1; row >= 0; row--) { pet.perform('ladder_up'); advance(pet, 1); assert.equal(pet.state.world.row, row); }
  assert.match(pet.perform('ladder_up').reply, /borde del mundo/);
  assert.equal(pet.state.action, 'idle');
  assert.equal(pet.state.journey, null);
  assert.equal(pet.state.world.row, 0);
  for (let row = 1; row <= 2; row++) { pet.perform('ladder_down'); advance(pet, 1); assert.equal(pet.state.world.row, row); }
  assert.match(pet.perform('ladder_down').reply, /borde del mundo/);
  assert.equal(pet.state.world.row, 2);
});

test('puede recorrer vecinos laterales y los dos bordes impiden salidas', () => {
  const pet = manualPet();
  pet.perform('walk_right'); advance(pet, 1);
  assert.equal(pet.state.world.column, 2);
  assert.match(pet.perform('walk_right').reply, /borde del mundo/);
  for (let column = 1; column >= 0; column--) { pet.perform('walk_left'); advance(pet, 1); assert.equal(pet.state.world.column, column); }
  assert.match(pet.perform('walk_left').reply, /borde del mundo/);
  pet.perform('bounce_ball'); advance(pet, 3);
  assert.deepEqual(pet.state.world, { column: 0, row: 2, columns: 3, rows: 3 });
});

test('el estado v1 conserva celda y preferencias extras sin retomar viajes pendientes', () => {
  const pet = manualPet();
  pet.perform('ladder_up'); advance(pet, 1);
  pet.receive('me gusta limpiar cristales');
  pet.perform('walk_left'); advance(pet, 0.5);
  const saved = pet.serialize();
  assert.equal(saved.version, 1);
  assert.equal(saved.state.journey, null);
  assert.equal(saved.state.action, 'idle');
  const restored = manualPet({ savedState: saved });
  assert.deepEqual(restored.state.world, { column: 1, row: 1, columns: 3, rows: 3 });
  assert.equal(restored.state.memory.favoriteAction, 'clean_glass');
  assert.ok(restored.state.memory.recentActions.includes('walk_left'));
  advance(restored, 20);
  assert.equal(restored.state.world.column, 1);
  assert.equal(createPet({ savedState: saved }).state.memory.favoriteAction, undefined);
});

test('restauración valida mundo, trayecto y acciones contra el catálogo vigente', () => {
  const saved = { version: 1, state: { world: { column: -55, row: 400, columns: 1000, rows: 999 }, journey: { from: { column: 50, row: 50 }, to: { column: 99, row: 99 } }, action: 'ladder_up', memory: { recentActions: ['clean_glass', 'evil', 'walk_right'], favoriteAction: 'evil' } } };
  const pet = manualPet({ savedState: saved });
  assert.deepEqual(pet.state.world, { column: 0, row: 2, columns: 3, rows: 3 });
  assert.equal(pet.state.journey, null);
  assert.equal(pet.state.action, 'idle');
  assert.deepEqual(pet.state.memory.recentActions, ['clean_glass', 'walk_right']);
  assert.equal(pet.state.memory.favoriteAction, undefined);
  const other = manualPet({ savedState: { version: 1, state: { world: { column: Infinity, row: '2' } } } });
  assert.deepEqual(other.state.world, { column: 1, row: 2, columns: 3, rows: 3 });
});

test('autonomía explora muchas escenas, es reproducible y nunca sale del mapa', () => {
  const a = createPet({ seed: 2005, extraAnimations: extras });
  const b = createPet({ seed: 2005, extraAnimations: extras });
  const decisions = [];
  const valid = new Set(extras.map(extra => extra.id));
  for (let time = 0; time < 900; time += 0.1) {
    a.update(0.1); b.update(0.1);
    decisions.push(...a.takeEvents().filter(event => event.type === 'decision').map(event => event.action));
    const { column, row } = a.state.world;
    assert.ok(column >= 0 && column <= 2 && row >= 0 && row <= 2);
    if (a.state.journey) {
      const to = a.state.journey.to;
      assert.ok(to.column >= 0 && to.column <= 2 && to.row >= 0 && to.row <= 2);
      assert.equal(Math.abs(to.column - column) + Math.abs(to.row - row), 1);
    }
  }
  assert.deepEqual(a.snapshot(), b.snapshot());
  assert.ok(new Set(decisions.filter(id => valid.has(id))).size >= 20);
  assert.ok(decisions.filter(id => valid.has(id)).length > decisions.length / 2);
  for (const key of ['energy', 'mood', 'social', 'curiosity']) assert.ok(a.state[key] >= 0 && a.state[key] <= 100);
});

test('la autonomía prioriza descanso con poca energía aun con 100 escenas', () => {
  const pet = createPet({ seed: 1, extraAnimations: extras });
  pet.state.energy = 1; advance(pet, 12);
  assert.ok(['ready_sleep', 'sleep', 'sit'].includes(pet.state.action));
});

test('reset limpia mundo y viaje pero conserva el catálogo de esa instancia', () => {
  const pet = manualPet();
  pet.perform('ladder_up'); advance(pet, 1);
  pet.perform('walk_left'); advance(pet, 0.4);
  pet.reset();
  assert.deepEqual(pet.state.world, { column: 1, row: 2, columns: 3, rows: 3 });
  assert.equal(pet.state.journey, null);
  assert.equal(pet.perform('clean_glass').action, 'clean_glass');
});
