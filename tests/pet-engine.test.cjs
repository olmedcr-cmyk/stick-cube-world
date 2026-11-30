'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPet, actions } = require('../pet-engine.js');

function advance(pet, seconds, step = 0.05) {
  for (let elapsed = 0; elapsed < seconds - 1e-8; elapsed += step) pet.update(Math.min(step, seconds - elapsed));
}
function manualPet(options = {}) { const pet = createPet(options); pet.setAutonomous(false); return pet; }

test('contrato inicial y personalidad fija, sin estado compartido', () => {
  const pet = createPet();
  assert.equal(pet.state.personality, 'Curiosa y juguetona');
  assert.equal(pet.state.name, 'Stick');
  assert.equal(pet.state.action, 'idle');
  assert.equal(pet.state.autonomous, true);
  pet.state.memory.recentActions.push('bike');
  assert.deepEqual(createPet().state.memory.recentActions, []);
});

test('decisión inicial entre 8 y 12 segundos; semilla reproducible', () => {
  for (const seed of [1, 2005, 12345, 987654321]) {
    const a = createPet({ seed }), b = createPet({ seed });
    advance(a, 7.99); advance(b, 7.99);
    assert.equal(a.takeEvents().length, 0);
    advance(a, 4.01); advance(b, 4.01);
    assert.equal(a.state.memory.decisions, 1);
    assert.deepEqual(a.snapshot(), b.snapshot());
    assert.equal(a.takeEvents()[0].type, 'decision');
  }
});

test('decisiones completas, espaciadas y variadas en diez minutos simulados', () => {
  const pet = createPet({ seed: 2005 });
  const decisions = [];
  for (let time = 0; time < 600; time += 0.1) {
    pet.update(0.1);
    decisions.push(...pet.takeEvents().filter(event => event.type === 'decision').map(event => ({ ...event, at: pet.state.time })));
  }
  assert.ok(decisions.length >= 15 && decisions.length <= 60);
  assert.ok(new Set(decisions.map(event => event.action)).size >= 5);
  for (let index = 1; index < decisions.length; index++) assert.ok(decisions[index].at - decisions[index - 1].at >= 8);
});

test('reconoce acentos y las seis actividades solicitadas', () => {
  const cases = [
    ['¡Monta en BICICLETA!', 'bike'], ['pedalea', 'bike'], ['haz malabares', 'juggle'],
    ['salta en la cama', 'bed_jump'], ['sube las escaleras', 'stairs'],
    ['cierra la persiana', 'close_blinds'], ['apaga la luz', 'lights_off'],
    ['estírate', 'stretch'], ['siéntate', 'sit'], ['salúdame', 'idle2'],
    ['saluda', 'idle2'], ['baila', 'idle2'], ['camina', 'motion']
  ];
  for (const [text, expected] of cases) {
    const pet = manualPet();
    const result = pet.receive(text);
    if (expected) { assert.equal(result.action, expected, text); assert.equal(result.recognized, true); }
    else assert.equal(result.recognized, false);
  }
});

test('negar una actividad en marcha la detiene sin sustituirla por otra', () => {
  const pet = manualPet();
  pet.receive('monta en bici');
  pet.receive('no montes en bici');
  assert.equal(pet.state.action, 'idle');
  pet.receive('apaga la luz');
  pet.receive('no quiero apagar la luz');
  advance(pet, 20);
  assert.equal(pet.state.room.lightsOn, true);
});

test('negaciones nunca ejecutan la actividad mencionada', () => {
  for (const text of ['no montes en bici', 'no quiero que apagues la luz', 'nunca cierres la persiana', 'no hagas malabares', 'deja de saltar en la cama']) {
    const pet = manualPet();
    const result = pet.receive(text);
    assert.equal(result.recognized, true, text);
    assert.equal(result.action, 'idle', text);
    assert.deepEqual(pet.state.room, { blindsClosed: false, lightsOn: true });
  }
});

test('no hagas nada detiene la actividad y desactiva decisiones hasta continuar', () => {
  const pet = createPet();
  pet.receive('haz malabares');
  pet.receive('no hagas nada');
  assert.equal(pet.state.action, 'idle');
  assert.equal(pet.state.autonomous, false);
  advance(pet, 60);
  assert.equal(pet.state.memory.decisions, 0);
  pet.receive('sigue jugando');
  advance(pet, 2);
  assert.equal(pet.state.memory.decisions, 1);
});

test('orden manual tiene prioridad y no la interrumpe el automático', () => {
  const pet = createPet({ animationDurations: { bike: 30 } });
  advance(pet, 10);
  pet.receive('monta en bici');
  advance(pet, 29.99);
  assert.equal(pet.state.action, 'bike');
  assert.equal(pet.state.actionOrigin, 'message');
  advance(pet, 0.01);
  assert.equal(pet.state.action, 'idle');
  advance(pet, 7.9);
  assert.equal(pet.state.action, 'idle');
});

test('usa duraciones reales y conserva sobrante al acabar la escena', () => {
  const pet = manualPet({ animationDurations: { stretch: 0.18 } });
  pet.receive('estira');
  pet.update(0.25);
  assert.equal(pet.state.action, 'idle');
  assert.ok(Math.abs(pet.state.actionTime - 0.07) < 1e-9);
  assert.ok(Math.abs(pet.state.time - 0.25) < 1e-9);
});

test('sueño manual sostenido, transiciones completas y despertar explícito', () => {
  const pet = createPet({ animationDurations: { ready_sleep: 0.2, wake_up: 0.3 } });
  pet.receive('duerme');
  assert.equal(pet.state.action, 'ready_sleep');
  pet.update(0.25);
  assert.equal(pet.state.action, 'sleep');
  assert.ok(Math.abs(pet.state.actionTime - 0.05) < 1e-9);
  assert.equal(pet.state.actionDuration, 0);
  advance(pet, 300);
  assert.equal(pet.state.action, 'sleep');
  assert.equal(pet.state.memory.decisions, 0);
  for (const text of ['hola', 'haz malabares', 'estoy aburrido', 'te quiero', 'cómo estás']) {
    pet.receive(text);
    assert.equal(pet.state.action, 'sleep', text);
  }
  pet.touch();
  assert.equal(pet.state.action, 'sleep');
  pet.receive('despierta');
  advance(pet, 0.29);
  assert.equal(pet.state.action, 'wake_up');
  advance(pet, 0.01);
  assert.equal(pet.state.action, 'idle');
});

test('poca energía elige reposo o sueño y una siesta autónoma termina', () => {
  const pet = createPet({ seed: 1 });
  pet.state.energy = 1;
  advance(pet, 12);
  assert.ok(['ready_sleep', 'sleep', 'sit'].includes(pet.state.action));
  if (pet.state.action === 'sleep' || pet.state.action === 'ready_sleep') {
    pet.setAutonomous(false);
    advance(pet, 30);
    assert.equal(pet.state.action, 'idle');
    assert.ok(pet.state.energy > 5);
  }
});

test('persiana y luz cambian solo al completar la escena y bloquean autonomía', () => {
  for (const [command, durationKey, roomKey, expected, inverse] of [
    ['cierra la persiana', 'close_blinds', 'blindsClosed', true, 'abre la persiana'],
    ['apaga la luz', 'lights_off', 'lightsOn', false, 'enciende la luz']
  ]) {
    const pet = createPet({ animationDurations: { [durationKey]: 1 } });
    pet.receive(command);
    advance(pet, 0.99);
    assert.equal(pet.state.room[roomKey], !expected);
    advance(pet, 0.01);
    assert.equal(pet.state.room[roomKey], expected);
    advance(pet, 120);
    assert.equal(pet.state.memory.decisions, 0);
    assert.equal(pet.receive('cómo estás').recognized, true);
    pet.receive(inverse);
    assert.equal(pet.state.room[roomKey], !expected);
    advance(pet, 16);
    assert.ok(pet.state.memory.decisions > 0);
  }
});

test('despertar abre la persiana y enciende la luz', () => {
  const pet = manualPet();
  pet.state.room.blindsClosed = true;
  pet.state.room.lightsOn = false;
  pet.receive('despiértate');
  assert.deepEqual(pet.state.room, { blindsClosed: false, lightsOn: true });
  assert.equal(pet.state.action, 'wake_up');
});

test('mensajes de entorno no despiertan un sueño solicitado', () => {
  const pet = manualPet();
  pet.receive('duerme');
  advance(pet, 2);
  for (const command of ['apaga la luz', 'enciende la luz', 'cierra la persiana', 'abre la persiana']) {
    pet.receive(command);
    assert.equal(pet.state.action, 'sleep');
  }
});

test('pausa congela necesidades, reloj, fotograma y decisiones; una orden reanuda', () => {
  const pet = createPet();
  pet.receive('monta en bici');
  advance(pet, 0.2);
  pet.setPaused(true);
  const before = pet.snapshot();
  advance(pet, 30);
  assert.deepEqual(pet.snapshot(), before);
  pet.receive('haz malabares');
  assert.equal(pet.state.paused, false);
  assert.equal(pet.state.action, 'juggle');
  pet.receive('para');
  assert.equal(pet.state.paused, true);
  pet.receive('continúa');
  assert.equal(pet.state.paused, false);
});

test('desactivar autonomía no interrumpe una escena ni impide mensajes', () => {
  const pet = createPet();
  pet.receive('haz malabares');
  pet.setAutonomous(false);
  advance(pet, 1);
  assert.equal(pet.state.action, 'juggle');
  advance(pet, 100);
  assert.equal(pet.state.action, 'idle');
  assert.equal(pet.state.memory.decisions, 0);
  pet.receive('saluda');
  assert.equal(pet.state.action, 'idle2');
});

test('desconocido no lanza una actividad al azar y admite sus límites', () => {
  const pet = manualPet();
  const before = pet.state.action;
  const result = pet.receive('resuelve una integral cuántica');
  assert.equal(result.recognized, false);
  assert.equal(result.action, before);
  assert.match(result.reply, /Todavía no sé hacer eso/);
});

test('saludos, afecto, tristeza y aburrimiento tienen reacciones concretas', () => {
  const pet = manualPet();
  assert.equal(pet.receive('hola').action, 'idle2');
  assert.equal(pet.receive('estoy triste').action, 'sit');
  assert.equal(pet.receive('te quiero').action, 'idle2');
  assert.equal(pet.receive('me aburro').action, 'juggle');
  assert.equal(pet.touch().action, 'idle2');
  assert.equal(pet.state.actionOrigin, 'touch');
});

test('respuesta de estado usa necesidades actuales', () => {
  const pet = manualPet();
  pet.state.energy = 18.4;
  pet.state.mood = 61.8;
  const result = pet.receive('¿Cómo estás?');
  assert.match(result.reply, /energía 18\/100/);
  assert.match(result.reply, /ánimo 64\/100/); // El mensaje alegra el ánimo en dos puntos.
  assert.match(result.reply, /Tengo sueño/);
});

test('memoria limitada de nombre y preferencia; no ejecuta la preferencia', () => {
  const pet = manualPet();
  pet.receive('Me llamo María-José');
  assert.equal(pet.state.memory.userName, 'María-José');
  assert.match(pet.receive('¿Cómo me llamo?').reply, /María-José/);
  pet.receive('me gusta la bici');
  assert.equal(pet.state.memory.favoriteAction, 'bike');
  assert.equal(pet.state.action, 'idle');
  assert.equal(pet.receive('me llamo <img onerror=alert(1)>').recognized, false);
  assert.equal(pet.state.memory.userName, 'María-José');
  assert.equal(pet.receive('me llamo ' + 'x'.repeat(25)).recognized, false);
});

test('límites de entrada, deltas no finitos y salto de pestaña', () => {
  const pet = manualPet();
  for (const input of [null, undefined, {}, '', ' ', 'x'.repeat(501)]) assert.equal(pet.receive(input).recognized, false);
  for (const delta of [NaN, Infinity, -Infinity, -1, 0, undefined, '1']) pet.update(delta);
  assert.equal(pet.state.time, 0);
  pet.update(3600);
  assert.equal(pet.state.time, 0.25);
  assert.ok(pet.state.energy > 81);
});

test('necesidades permanecen acotadas después de mucho tiempo', () => {
  const pet = manualPet();
  pet.state.energy = 0;
  pet.state.mood = 0;
  pet.state.social = 0;
  pet.state.curiosity = 100;
  advance(pet, 300);
  for (const key of ['energy', 'mood', 'social', 'curiosity']) assert.ok(pet.state[key] >= 0 && pet.state[key] <= 100, key);
  pet.receive('duerme');
  advance(pet, 1200);
  assert.equal(pet.state.energy, 100);
});

test('serialización saneada, sin conversación y sin referencias compartidas', () => {
  const pet = manualPet();
  pet.receive('me llamo Ada');
  pet.receive('me gusta la bici');
  pet.receive('un mensaje privado que no se guarda');
  pet.state.extraSecret = 'private';
  pet.state.memory.extra = 'private';
  const data = pet.serialize();
  const serialized = JSON.stringify(data);
  assert.ok(!serialized.includes('private') && !serialized.includes('mensaje privado'));
  assert.equal(data.version, 1);
  data.state.memory.userName = 'Otro';
  assert.equal(pet.state.memory.userName, 'Ada');
  const restored = createPet({ savedState: pet.serialize() });
  assert.equal(restored.state.memory.userName, 'Ada');
  assert.equal(restored.state.memory.favoriteAction, 'bike');
  assert.equal(restored.state.autonomous, false);
});

test('estado persistido adversarial se valida y no contamina prototipos', () => {
  const hostile = JSON.parse('{"version":1,"state":{"name":"Hacked","personality":"evil","time":99999999999999,"energy":-100,"mood":200,"social":"3","curiosity":null,"action":"run-code","autonomous":"false","room":{"blindsClosed":true,"lightsOn":false,"__proto__":{"polluted":true}},"memory":{"userName":"<script>","favoriteAction":"run-code","recentActions":["bike","bad","juggle","stairs","sit","stretch","motion"],"decisions":-10,"interactions":10000000000},"__proto__":{"polluted":true}}}');
  const pet = createPet({ savedState: hostile });
  assert.equal(pet.state.name, 'Stick');
  assert.equal(pet.state.personality, 'Curiosa y juguetona');
  assert.equal(pet.state.action, 'idle');
  assert.equal(pet.state.energy, 0);
  assert.equal(pet.state.mood, 100);
  assert.equal(pet.state.social, 72);
  assert.equal(pet.state.autonomous, true);
  assert.equal(pet.state.memory.userName, undefined);
  assert.equal(pet.state.memory.favoriteAction, undefined);
  assert.equal(pet.state.memory.recentActions.length, 4);
  assert.equal(pet.state.memory.decisions, 0);
  assert.equal(pet.state.memory.interactions, 1e6);
  assert.equal({}.polluted, undefined);
  assert.ok(!JSON.stringify(pet.serialize()).includes('__proto__'));
  for (const invalid of [null, {}, { version: 5, state: hostile.state }, { version: 1, state: 'bad' }]) assert.equal(createPet({ savedState: invalid }).state.energy, 82);
});

test('recargar conserva sueño y entorno sin castigo por tiempo real ni escena pendiente', () => {
  const pet = manualPet();
  pet.receive('duerme');
  advance(pet, 2);
  pet.state.room.blindsClosed = true;
  pet.state.room.lightsOn = false;
  const data = pet.serialize();
  data.savedAt = 0;
  const restored = createPet({ savedState: data });
  assert.equal(restored.state.action, 'sleep');
  assert.equal(restored.state.actionDuration, 0);
  assert.equal(restored.state.energy, pet.state.energy);
  assert.deepEqual(restored.state.room, pet.state.room);
  advance(restored, 60);
  assert.equal(restored.state.action, 'sleep');
  const active = manualPet();
  active.receive('cierra la persiana');
  const reopened = createPet({ savedState: active.serialize() });
  assert.equal(reopened.state.action, 'idle');
  assert.equal(reopened.state.room.blindsClosed, false);
});

test('eventos drenables y acotados con IDs crecientes', () => {
  const pet = manualPet();
  for (let index = 0; index < 100; index++) pet.receive('gracias');
  const events = pet.takeEvents();
  assert.equal(events.length, 24);
  assert.equal(events[23].id, 100);
  assert.equal(events[0].type, 'reply');
  assert.equal(events[0].origin, 'message');
  assert.deepEqual(pet.takeEvents(), []);
});

test('snapshot independiente y reset reproduce una vida inicial limpia', () => {
  const pet = createPet({ seed: 9 });
  const identity = pet.state;
  pet.receive('me llamo Ada');
  pet.receive('cierra la persiana');
  advance(pet, 10);
  const snapshot = pet.snapshot();
  snapshot.room.lightsOn = false;
  assert.equal(pet.state.room.lightsOn, true);
  pet.reset();
  assert.equal(pet.state, identity);
  assert.deepEqual(pet.snapshot(), createPet({ seed: 9 }).snapshot());
  advance(pet, 12);
  const other = createPet({ seed: 9 }); advance(other, 12);
  assert.equal(pet.state.action, other.state.action);
});

test('solo utiliza animaciones pactadas y rechaza duraciones inválidas', () => {
  const pet = manualPet({ animationDurations: { bike: Infinity, juggle: -1, stairs: 500, idle: 3, bad: 100 } });
  pet.receive('monta en bici');
  assert.equal(pet.state.actionDuration, 3.6);
  pet.receive('haz malabares');
  assert.equal(pet.state.actionDuration, 3.6);
  assert.ok(actions.includes(pet.state.action));
});
