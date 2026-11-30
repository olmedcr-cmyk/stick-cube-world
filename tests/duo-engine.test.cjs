const test = require('node:test');
const assert = require('node:assert/strict');
const PetEngine = require('../pet-engine.js');
const DuoEngine = require('../duo-engine.js');

const make = (options = {}) => DuoEngine.createDuo({ pets: [PetEngine.createPet({ seed: 11 }), PetEngine.createPet({ seed: 37 })], seed: 42, ...options });
const advance = (duo, seconds) => { for (let elapsed = 0; elapsed < seconds - 1e-8; elapsed += 0.1) duo.update(Math.min(0.1, seconds - elapsed)); };
const manual = () => { const duo = make(); duo.setAutonomous(false); return duo; };
const homes = duo => assert.deepEqual(duo.state.actors.map(actor => [actor.x, actor.room, actor.home]), [[24, 0, 0], [104, 1, 1]]);

test('requires two independent engines and gives them distinct identities', () => {
  const pet = PetEngine.createPet();
  assert.throws(() => DuoEngine.createDuo({ pets: [pet, pet] }), TypeError);
  assert.throws(() => DuoEngine.createDuo(), TypeError);
  const duo = make();
  assert.equal(duo.pets[0].state.name, 'Stick');
  assert.equal(duo.pets[1].state.name, 'Pip');
  assert.notEqual(duo.pets[0].state.personality, duo.pets[1].state.personality);
  duo.pets[0].state.energy = 12;
  assert.equal(duo.pets[1].state.energy, 82);
  homes(duo);
});

test('all eight scenes traverse three phases, share one object state, then reward once', () => {
  for (const kind of Object.keys(DuoEngine.interactions)) {
    const duo = manual();
    assert.equal(duo.interact(kind).recognized, true);
    assert.equal(duo.state.interaction.phase, 'approach');
    const { travelDuration, playDuration, totalDuration } = duo.state.interaction;
    advance(duo, travelDuration);
    assert.equal(duo.state.interaction.phase, 'play', kind);
    assert.equal(duo.state.interaction.kind, kind);
    assert.deepEqual(duo.state.actors.map(actor => actor.x), duo.state.interaction.goalPositions);
    advance(duo, playDuration);
    assert.equal(duo.state.interaction.phase, 'return', kind);
    advance(duo, travelDuration);
    assert.equal(duo.state.interaction, null, kind);
    assert.equal(duo.state.relationship.sharedCount, 1, kind);
    assert.equal(duo.state.relationship.affinity, 24, kind);
    assert.equal(duo.state.relationship.lastInteraction, kind);
    assert.ok(Math.abs(duo.state.time - totalDuration) < 1e-7);
    homes(duo);
    advance(duo, 5);
    assert.equal(duo.state.relationship.sharedCount, 1);
    assert.equal(duo.takeEvents().filter(event => event.type === 'state').length, 1);
  }
});

test('visit crosses the seam in either direction without duplicating either actor', () => {
  for (const initiator of [0, 1]) {
    const duo = manual();
    duo.interact('visit', initiator);
    advance(duo, 3);
    assert.equal(duo.state.actors.length, 2);
    assert.equal(new Set(duo.state.actors.map(actor => actor.id)).size, 2);
    assert.deepEqual(duo.state.actors.map(actor => actor.room), initiator === 0 ? [1, 1] : [0, 0]);
    advance(duo, 8.6);
    homes(duo);
  }
});

test('global pause freezes time, actors, interaction and both pet states', () => {
  const duo = manual();
  duo.interact('ball');
  advance(duo, 3);
  duo.setPaused(true);
  const before = duo.snapshot();
  advance(duo, 10);
  assert.deepEqual(duo.snapshot(), before);
  duo.setPaused(false);
  advance(duo, 0.2);
  assert.ok(duo.state.interaction.elapsed > before.interaction.elapsed);
});

test('disconnect cancels each phase, removes shared object and preserves needs and identities', () => {
  for (const elapsed of [1, 4, 10.5]) {
    const duo = manual();
    duo.interact('ball');
    advance(duo, elapsed);
    const needs = duo.pets.map(pet => pet.state.energy);
    duo.setConnected(false);
    assert.equal(duo.state.interaction, null);
    assert.equal(duo.state.relationship.sharedCount, 0);
    assert.deepEqual(duo.pets.map(pet => pet.state.energy), needs);
    homes(duo);
    assert.match(duo.interact('ball').reply, /separados/);
    assert.equal(duo.state.interaction, null);
    duo.setConnected(true);
    duo.interact('greet');
    assert.equal(duo.state.interaction.kind, 'greet');
  }
});

test('an individual action interrupts a shared scene and affects only its recipient', () => {
  const duo = manual();
  duo.interact('ball'); advance(duo, 3);
  duo.receive('Pip, haz malabares');
  assert.equal(duo.state.interaction, null);
  assert.equal(duo.pets[1].state.action, 'juggle');
  assert.equal(duo.pets[0].state.action, 'idle');
  assert.equal(duo.state.relationship.sharedCount, 0);
  homes(duo);
  assert.equal(duo.takeEvents().at(-1).speaker, 'Pip');
});

test('directed extra performances use each pet catalogue', () => {
  const extraAnimations = [{ id: 'test_ball', command: 'bota la pelota', label: 'Bote', duration: 2, energy: 'active' }];
  const duo = make({ pets: [PetEngine.createPet({ extraAnimations }), PetEngine.createPet({ extraAnimations })] });
  duo.setAutonomous(false);
  duo.perform('test_ball', 'pip');
  assert.equal(duo.pets[1].state.action, 'test_ball');
  assert.equal(duo.pets[0].state.action, 'idle');
  assert.equal(duo.perform('missing', 'stick').recognized, false);
});

test('joint commands, prefixes and selected initiator route deliberately', () => {
  const duo = manual();
  const commands = { greet: 'salúdense', visit: 'visita a Pip', ball: 'pásense la pelota', high_five: 'choquen las manos', tug: 'tira de la cuerda', help: 'ayúdalo', gift: 'regálale algo', dance: 'bailen juntos' };
  for (const [kind, text] of Object.entries(commands)) {
    duo.receive(text);
    assert.equal(duo.state.interaction.kind, kind, text);
  }
  duo.receive('Pip: visita a Stick');
  assert.equal(duo.state.interaction.initiator, 1);
  assert.deepEqual(duo.state.interaction.goalPositions, [16, 38]);
  duo.select('Stick'); duo.interact('gift');
  assert.equal(duo.state.interaction.initiator, 0);
  assert.equal(duo.select('unknown'), false);
  assert.equal(duo.state.selected, 0);
});

test('sleep, closed blinds and darkness prevent shared play without forcing wake-up', () => {
  for (const blocking of ['sleep', 'ready_sleep', 'closed', 'dark']) {
    const duo = manual();
    if (blocking === 'closed') duo.pets[1].state.room.blindsClosed = true;
    else if (blocking === 'dark') duo.pets[1].state.room.lightsOn = false;
    else duo.pets[1].state.action = blocking;
    const before = duo.pets[1].snapshot();
    assert.equal(duo.interact('visit').recognized, true);
    assert.equal(duo.state.interaction, null);
    assert.deepEqual(duo.pets[1].snapshot(), before);
  }
});

test('sleep addressed to one pet stays there and a greeting never wakes it', () => {
  const duo = manual();
  duo.receive('Pip, duerme'); advance(duo, 2);
  assert.equal(duo.pets[1].state.action, 'sleep');
  assert.equal(duo.pets[0].state.action, 'idle');
  duo.receive('hola');
  assert.equal(duo.pets[1].state.action, 'sleep');
  duo.receive('Pip, despierta');
  assert.equal(duo.pets[1].state.action, 'wake_up');
});

test('negated shared commands never start play and cancel only the requested game', () => {
  const duo = manual();
  duo.receive('no se pasen la pelota');
  assert.equal(duo.state.interaction, null);
  duo.interact('ball');
  duo.receive('no bailen juntos');
  assert.equal(duo.state.interaction.kind, 'ball');
  duo.receive('no se pasen la pelota');
  assert.equal(duo.state.interaction, null);
  assert.equal(duo.state.relationship.sharedCount, 0);
});

test('bounded input, delta and event queue do not leak or advance unexpectedly', () => {
  const duo = manual();
  duo.interact('ball');
  for (const delta of [NaN, Infinity, -1, 0, '1']) duo.update(delta);
  assert.equal(duo.state.time, 0);
  duo.update(1000);
  assert.equal(duo.state.time, 0.25);
  assert.equal(duo.state.interaction.time, 0.25);
  assert.equal(duo.receive('a'.repeat(501)).recognized, false);
  assert.equal(duo.state.interaction.kind, 'ball');
  for (let i = 0; i < 100; i++) duo.receive('gracias', 'pip');
  const events = duo.takeEvents();
  assert.ok(events.length <= DuoEngine.limits.events);
  assert.equal(new Set(events.map(event => event.id)).size, events.length);
  assert.equal(duo.takeEvents().length, 0);
});

test('saved state is whitelisted, bounded, detached and never restores a transit object', () => {
  const duo = manual();
  duo.interact('visit'); advance(duo, 4);
  duo.state.relationship = { affinity: 900, sharedCount: -3, lastInteraction: 'invalid', extra: 'private' };
  duo.state.extra = 'private';
  const saved = duo.serialize();
  assert.equal(saved.state.relationship.affinity, 100);
  assert.equal(saved.state.relationship.sharedCount, 0);
  assert.equal(saved.state.relationship.lastInteraction, null);
  assert.equal(saved.state.extra, undefined);
  assert.equal(saved.state.relationship.extra, undefined);
  assert.equal(saved.state.interaction, null);
  const restored = make({ savedState: saved });
  homes(restored);
  saved.state.actors[0].x = 999;
  assert.equal(restored.state.actors[0].x, 24);
  for (const corrupt of [null, [], 'wrong', { version: 2 }, { version: 1, state: { connected: 'yes', selected: 99, time: Infinity, relationship: { affinity: NaN } } }]) {
    const clean = make({ savedState: corrupt });
    homes(clean); assert.equal(clean.state.relationship.affinity, 20); assert.equal(clean.state.selected, 0);
  }
});

test('snapshots cannot mutate actors, needs or interaction goals', () => {
  const duo = manual(); duo.interact('ball');
  const snapshot = duo.snapshot();
  snapshot.actors[0].x = 500;
  snapshot.petStates[0].energy = -100;
  snapshot.interaction.goalPositions[0] = 900;
  assert.equal(duo.state.actors[0].x, 24);
  assert.equal(duo.pets[0].state.energy, 82);
  assert.equal(duo.state.interaction.goalPositions[0], 46);
});

test('autonomy is reproducible, occasionally shared and leaves sleeping neighbours alone', () => {
  const first = make(), second = make();
  advance(first, 240); advance(second, 240);
  assert.deepEqual(first.snapshot(), second.snapshot());
  assert.deepEqual(first.takeEvents(), second.takeEvents());
  assert.ok(first.state.relationship.sharedCount > 0);
  const sleeping = make();
  sleeping.receive('Pip, duerme');
  advance(sleeping, 120);
  assert.equal(sleeping.pets[1].state.action, 'sleep');
  assert.equal(sleeping.state.relationship.sharedCount, 0);
});

test('autonomous play does not interrupt a manual action', () => {
  const duo = make();
  duo.pets[0].state.action = 'juggle';
  duo.pets[0].state.actionDuration = 200;
  duo.pets[0].state.actionOrigin = 'message';
  advance(duo, 60);
  assert.equal(duo.state.interaction, null);
  assert.equal(duo.pets[0].state.action, 'juggle');
  assert.equal(duo.state.relationship.sharedCount, 0);
});

test('reset clears relationships and shared state but keeps exactly two correct identities', () => {
  const duo = manual();
  duo.interact('greet'); advance(duo, 8);
  duo.select('pip'); duo.setConnected(false); duo.setPaused(true);
  duo.reset();
  assert.equal(duo.state.relationship.sharedCount, 0);
  assert.equal(duo.state.relationship.affinity, 20);
  assert.equal(duo.state.connected, true);
  assert.equal(duo.state.paused, false);
  assert.equal(duo.state.selected, 0);
  assert.deepEqual(duo.pets.map(pet => pet.state.name), ['Stick', 'Pip']);
  homes(duo);
  assert.equal(duo.takeEvents().length, 1);
});

test('Pip introduces himself honestly and messages keep their speaker identity', () => {
  const duo = manual();
  const response = duo.receive('me llamo Ana');
  const replies = duo.takeEvents();
  assert.equal(replies.length, 2);
  assert.match(replies[0].text, /Yo soy Stick/);
  assert.match(replies[1].text, /Yo soy Pip/);
  assert.equal(response.replies[1].reply, replies[1].text);
  assert.deepEqual(replies.map(event => event.speaker), ['Stick', 'Pip']);
  assert.equal(duo.pets[0].state.memory.userName, 'Ana');
  assert.equal(duo.pets[1].state.memory.userName, 'Ana');
});

test('solo view suppresses social initiation while individual engines keep advancing', () => {
  const duo = make();
  for (let index = 0; index < 2400; index++) duo.update(0.1, { allowSocial: false });
  assert.equal(duo.state.interaction, null);
  assert.equal(duo.state.relationship.sharedCount, 0);
  assert.equal(duo.state.autonomous, true);
  assert.ok(duo.pets.every(pet => pet.state.memory.decisions > 0));
});

test('a direct command resumes both engines after a global pause', () => {
  const duo = manual();
  duo.setPaused(true);
  duo.receive('Pip, haz malabares');
  assert.equal(duo.state.paused, false);
  assert.ok(duo.pets.every(pet => !pet.state.paused));
  advance(duo, 1);
  assert.ok(duo.pets.every(pet => pet.state.time > 0));
});

test('no movement commands also disable social autonomy', () => {
  const duo = make();
  duo.interact('ball');
  duo.receive('no se muevan');
  advance(duo, 120);
  assert.equal(duo.state.autonomous, false);
  assert.equal(duo.state.relationship.sharedCount, 0);
  assert.equal(duo.state.interaction, null);
  assert.ok(duo.pets.every(pet => pet.state.action === 'idle'));
  duo.receive('continúen');
  assert.equal(duo.state.autonomous, true);
});
