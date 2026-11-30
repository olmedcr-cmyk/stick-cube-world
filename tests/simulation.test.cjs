"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const simulation = require("../simulation.js");

function advance(world, seconds) {
  const steps = Math.round(seconds * 60);
  for (let index = 0; index < steps; index += 1) world.update(1 / 60);
}

function manualWorld(options) {
  const world = simulation.createWorld(options);
  world.setAuto(false);
  return world;
}

function assertBounded(world) {
  assert.equal(world.actors.length, 2);
  assert.equal(new Set(world.actors.map((actor) => actor.id)).size, 2);
  for (const actor of world.actors) {
    assert.ok(Number.isFinite(actor.x));
    assert.ok(Number.isFinite(actor.actionTime));
    assert.ok(actor.x >= (world.connected ? 16 : actor.home * 64 + 16));
    assert.ok(actor.x <= (world.connected ? 112 : actor.home * 64 + 48));
    if (actor.action !== "walk") {
      assert.ok(actor.x % 64 >= 16);
      assert.ok(actor.x % 64 <= 48);
    }
    assert.ok([-1, 1].includes(actor.facing));
  }
}

test("visita cruza la unión y saluda junto al anfitrión", () => {
  const world = manualWorld();
  assert.equal(world.action("visit"), true);
  advance(world, 3.2);
  assert.ok(world.actors[0].x > 64);
  assert.equal(world.actors[0].action, "walk");
  advance(world, 1.8);
  assert.equal(world.actors[0].x, 80);
  assert.equal(world.actors[0].action, "wave");
  assert.equal(world.actors[1].action, "wave");
  assert.ok(Math.abs(world.actors[0].x - world.actors[1].x) >= 24);
  assertBounded(world);
});

test("visitar después de intercambiar pantallas sigue al anfitrión", () => {
  const world = manualWorld();
  world.action("walk");
  advance(world, 6);
  assert.deepEqual(world.actors.map((actor) => Math.floor(actor.x / 64)), [1, 0]);
  world.action("visit");
  advance(world, 4);
  assert.deepEqual(world.actors.map((actor) => Math.floor(actor.x / 64)), [0, 0]);
  assert.ok(world.actors.every((actor) => actor.action === "wave"));
  assertBounded(world);
});

test("si ya están juntos, visitar saluda sin abandonar la pantalla", () => {
  const world = manualWorld();
  world.action("visit");
  advance(world, 5);
  const before = world.actors.map((actor) => actor.x);
  assert.equal(world.action("visit"), true);
  assert.deepEqual(world.actors.map((actor) => actor.x), before);
  assert.ok(world.actors.every((actor) => actor.action === "wave"));
  assertBounded(world);
});

test("visita y separación no expulsan al anfitrión situado en los bordes", () => {
  for (const [guestX, hostX] of [[24, 112], [24, 80], [104, 48], [104, 16]]) {
    const world = manualWorld();
    world.actors[0].x = guestX;
    world.actors[1].x = hostX;
    const hostRoom = Math.floor(hostX / 64);
    world.action("visit");
    advance(world, 6);
    assert.equal(Math.floor(world.actors[0].x / 64), hostRoom);
    assert.equal(Math.floor(world.actors[1].x / 64), hostRoom);
    assert.ok(Math.abs(world.actors[0].x - world.actors[1].x) >= 24);
    if (hostX === 112 || hostX === 16) assert.equal(world.actors[1].x, hostX);
    assertBounded(world);
  }
});

test("interrumpir un cruce recupera el margen visual y separa en la misma pantalla", () => {
  const world = manualWorld();
  world.action("walk");
  advance(world, 3.1);
  world.action("dance");
  assertBounded(world);
  assert.ok(Math.abs(world.actors[0].x - world.actors[1].x) >= 24);
  for (const [guestX, hostX] of [[100, 112], [88, 90], [104, 80], [38, 48]]) {
    world.actors[0].x = guestX;
    world.actors[1].x = hostX;
    const hostRoom = Math.floor(hostX / 64);
    world.action("wave");
    assertBounded(world);
    assert.ok(Math.abs(world.actors[0].x - world.actors[1].x) >= 24);
    assert.equal(Math.floor(world.actors[0].x / 64), hostRoom);
    assert.equal(Math.floor(world.actors[1].x / 64), hostRoom);
  }
});

test("caminar permite a los dos habitantes intercambiar pantallas", () => {
  const world = manualWorld();
  world.action("walk");
  advance(world, 6);
  assert.equal(world.actors[0].x, 88);
  assert.equal(world.actors[1].x, 40);
  assertBounded(world);
});

test("desconectar durante y después del cruce devuelve cada habitante a casa", () => {
  for (const elapsed of [2.8, 3.08, 3.2, 5]) {
    const world = manualWorld();
    world.action("visit");
    advance(world, elapsed);
    world.setConnected(false);
    assertBounded(world);
    assert.equal(world.actors[0].action, "idle");
    assert.equal(world.action("visit"), false);
    world.action("walk");
    advance(world, 8);
    assertBounded(world);
  }
});

test("conexiones repetidas no pierden, duplican ni sacan habitantes de límites", () => {
  const world = manualWorld();
  const ids = world.actors.map((actor) => actor.id);
  for (let cycle = 0; cycle < 100; cycle += 1) {
    world.setConnected(true);
    world.action("visit");
    advance(world, cycle % 2 ? 5 : 3.2);
    world.setConnected(false);
    world.setConnected(false);
    assertBounded(world);
    assert.deepEqual(world.actors.map((actor) => actor.id), ids);
  }
});

test("dt inválido no modifica el estado y dt enorme se limita a 250 ms", () => {
  const world = manualWorld();
  world.action("walk");
  const before = world.snapshot();
  for (const dt of [-1, -Infinity, Infinity, NaN, undefined, "1", 0]) world.update(dt);
  assert.deepEqual(world.snapshot(), before);
  world.update(1000000);
  assert.ok(Math.abs(world.time - 0.25) < 1e-9);
  assert.ok(Math.abs(world.actors[0].x - (32 + 13 * 0.25)) < 1e-9);
  assertBounded(world);
});

test("pausa congela el reloj y todos los estados de animación", () => {
  const world = manualWorld();
  world.action("jump");
  advance(world, 0.3);
  assert.ok(world.actors[0].jumpOffset > 0);
  world.setPaused(true);
  const before = world.snapshot();
  advance(world, 20);
  assert.deepEqual(world.snapshot(), before);
  world.setPaused(false);
  advance(world, 1);
  assert.equal(world.actors[0].action, "idle");
  assert.equal(world.actors[0].jumpOffset, 0);
});

test("reset conserva pausa, automático y velocidad; restaura el resto", () => {
  const world = manualWorld();
  world.action("walk");
  advance(world, 5);
  world.setConnected(false);
  world.setSpeed(1.5);
  world.setPaused(true);
  world.reset();
  assert.equal(world.time, 0);
  assert.equal(world.connected, true);
  assert.equal(world.paused, true);
  assert.equal(world.auto, false);
  assert.equal(world.speed, 1.5);
  assert.deepEqual(world.actors.map((actor) => actor.x), [32, 96]);
  assert.ok(world.actors.every((actor) => actor.action === "idle" && actor.actionTime === 0));
});

test("las acciones desconocidas no alteran el estado; shake activa tumble", () => {
  const world = manualWorld();
  const before = world.snapshot();
  for (const action of ["unknown", "__proto__", "constructor", "tumble", null, undefined, {}, 1]) {
    assert.equal(world.action(action), false);
    assert.deepEqual(world.snapshot(), before);
  }
  assert.equal(world.action("shake"), true);
  assert.ok(world.actors.every((actor) => actor.action === "tumble"));
});

test("la velocidad se valida y escala el tiempo simulado", () => {
  const world = manualWorld();
  assert.equal(world.setSpeed(-99), 0.5);
  assert.equal(world.setSpeed(99), 2);
  assert.equal(world.setSpeed(NaN), 2);
  assert.equal(world.setSpeed("1"), 2);
  world.update(0.2);
  assert.ok(Math.abs(world.time - 0.4) < 1e-9);
});

test("automático es variado, reproducible y conserva límites en una sesión larga", () => {
  const first = simulation.createWorld({ seed: 12345 });
  const second = simulation.createWorld({ seed: 12345 });
  const actions = new Set();
  for (let step = 0; step < 1200; step += 1) {
    first.update(0.25);
    second.update(0.25);
    if (step === 600) {
      first.setConnected(false);
      second.setConnected(false);
    }
    first.actors.forEach((actor) => actions.add(actor.action));
    assertBounded(first);
    const [left, right] = first.actors;
    if (left.action !== "walk" && right.action !== "walk") assert.ok(Math.abs(left.x - right.x) >= 24 - 1e-9);
  }
  assert.deepEqual(first.snapshot(), second.snapshot());
  assert.ok(actions.size >= 7);
  for (const legacyAction of ["wave", "jump", "dance", "tumble"]) assert.equal(actions.has(legacyAction), false);
  first.reset();
  second.reset();
  advance(first, 60);
  advance(second, 60);
  assert.deepEqual(first.snapshot(), second.snapshot());
  const fresh = simulation.createWorld({ seed: 12345 });
  advance(fresh, 60);
  assert.deepEqual(first.snapshot(), fresh.snapshot());
});

test("snapshot no comparte referencias con los actores", () => {
  const world = manualWorld();
  const snapshot = world.snapshot();
  snapshot.actors[0].x = 999;
  snapshot.actors.push({ id: "extra" });
  assert.equal(world.actors[0].x, 32);
  assert.equal(world.actors.length, 2);
});

test("las secuencias nuevas usan la duración configurada sin desplazamiento vertical", () => {
  for (const action of ["idle2", "stretch", "mad", "scratch_head", "cube_turn", "dizzy", "sit"]) {
    const world = manualWorld({ animationDurations: { [action]: 0.8 } });
    assert.equal(world.action(action), true);
    advance(world, 0.75);
    for (const actor of world.actors) {
      assert.equal(actor.action, action);
      assert.ok(Math.abs(actor.actionTime - 0.75) < 1e-9);
      assert.equal(actor.jumpOffset, 0);
    }
    advance(world, 0.1);
    assert.ok(world.actors.every((actor) => actor.action === "idle"));
  }
});

test("la visita conserva wave interno y toma el tiempo de idle2", () => {
  const world = manualWorld({ animationDurations: { idle2: 12 } });
  world.action("visit");
  advance(world, 10);
  assert.ok(world.actors.every((actor) => actor.action === "wave"));
  advance(world, 6);
  assert.ok(world.actors.every((actor) => actor.action === "idle"));
});

test("automático no corta stretch aunque se reactive durante la secuencia", () => {
  const world = simulation.createWorld({ animationDurations: { stretch: 12 } });
  world.action("stretch");
  advance(world, 8);
  assert.ok(world.actors.every((actor) => actor.action === "stretch"));
  world.setAuto(false);
  world.setAuto(true);
  advance(world, 3.9);
  assert.ok(world.actors.every((actor) => actor.action === "stretch"));
  advance(world, 0.2);
  assert.ok(world.actors.every((actor) => actor.action === "idle"));
});

test("duraciones inválidas se ignoran y la configuración queda copiada", () => {
  const animationDurations = { stretch: 0, mad: NaN, cube_turn: Infinity, dizzy: -1, scratch_head: "2", idle2: 0.5 };
  const world = manualWorld({ animationDurations });
  animationDurations.idle2 = 30;
  world.action("idle2");
  advance(world, 0.6);
  assert.ok(world.actors.every((actor) => actor.action === "idle"));
  for (const action of ["stretch", "mad", "cube_turn", "dizzy", "scratch_head"]) {
    world.action(action);
    advance(world, 0.5);
    assert.ok(world.actors.every((actor) => actor.action === action));
    advance(world, 4);
    assert.ok(world.actors.every((actor) => actor.action === "idle"));
  }
});

test("las escenas globales se centran en casa sin cambiar la conexión", () => {
  for (const connected of [true, false]) {
    for (const action of ["sleep", "ready_sleep", "wake_up"]) {
      const world = manualWorld({ animationDurations: { wake_up: 1 } });
      world.setConnected(connected);
      world.actors[0].x = connected ? 88 : 18;
      world.actors[1].x = connected ? 40 : 110;
      assert.equal(world.action(action), true);
      assert.equal(world.connected, connected);
      assert.deepEqual(world.actors.map((actor) => actor.x), [32, 96]);
      assert.ok(world.actors.every((actor) => actor.action === action && actor.jumpOffset === 0));
    }
  }
});

test("ready_sleep, sleep y wake_up enlazan sin perder tiempo entre fotogramas", () => {
  const world = manualWorld({ animationDurations: { ready_sleep: 0.03, sleep: 0.1, wake_up: 0.2 } });
  world.action("ready_sleep");
  world.update(0.08);
  for (const actor of world.actors) {
    assert.equal(actor.action, "sleep");
    assert.ok(Math.abs(actor.actionTime - 0.05) < 1e-9);
  }
  world.update(0.11);
  for (const actor of world.actors) {
    assert.equal(actor.action, "wake_up");
    assert.ok(Math.abs(actor.actionTime - 0.06) < 1e-9);
  }
  world.update(0.14);
  for (const actor of world.actors) {
    assert.equal(actor.action, "idle");
    assert.ok(Math.abs(actor.actionTime) < 1e-9);
    assert.equal(actor.jumpOffset, 0);
  }
});

test("sleep solo enlaza wake_up cuando existe una duración válida", () => {
  for (const wakeDuration of [undefined, 0, NaN]) {
    const world = manualWorld({ animationDurations: { sleep: 0.1, wake_up: wakeDuration } });
    world.action("sleep");
    world.update(0.1);
    assert.ok(world.actors.every((actor) => actor.action === "idle"));
  }
  const world = manualWorld({ animationDurations: { sleep: 0.1, wake_up: 0.2 } });
  world.action("sleep");
  world.update(0.1);
  assert.ok(world.actors.every((actor) => actor.action === "wake_up"));
  world.update(0.2);
  assert.ok(world.actors.every((actor) => actor.action === "idle"));
});

test("automático espera a completar las escenas y no interrumpe su despertar", () => {
  const world = simulation.createWorld({ animationDurations: { ready_sleep: 4, sleep: 9, wake_up: 8 } });
  world.action("ready_sleep");
  advance(world, 4);
  assert.ok(world.actors.every((actor) => actor.action === "sleep"));
  world.setAuto(false);
  world.setAuto(true);
  advance(world, 9);
  assert.ok(world.actors.every((actor) => actor.action === "wake_up"));
  advance(world, 7.9);
  assert.ok(world.actors.every((actor) => actor.action === "wake_up"));
  advance(world, 0.2);
  assert.ok(world.actors.every((actor) => actor.action === "idle"));
  assert.deepEqual(world.actors.map((actor) => actor.x), [32, 96]);
});

const activityScenes = ["bike", "juggle", "bed_jump", "stairs", "close_blinds", "lights_off"];

test("la persiana completa detiene el automático hasta abrirla explícitamente", () => {
  const world = simulation.createWorld({ animationDurations: { close_blinds: 0.1 } });
  world.action("close_blinds");
  advance(world, 60);
  assert.ok(world.rooms.every(room => room.blindsClosed));
  assert.ok(world.actors.every(actor => actor.action === "idle"));
  assert.equal(world.action("open_blinds"), true);
  assert.ok(world.rooms.every(room => !room.blindsClosed));
  assert.deepEqual(world.actors.map(actor => actor.x), [32, 96]);
  assert.ok(world.actors.every(actor => actor.action === "idle"));
});

test("las seis actividades vuelven a casa y consumen la duración completa configurada", () => {
  for (const connected of [true, false]) {
    for (const action of activityScenes) {
      const world = manualWorld({ animationDurations: { [action]: 0.8 } });
      world.setConnected(connected);
      world.actors[0].x = connected ? 88 : 18;
      world.actors[1].x = connected ? 40 : 110;
      assert.equal(world.action(action), true);
      assert.equal(world.connected, connected);
      assert.deepEqual(world.actors.map((actor) => actor.x), [32, 96]);
      advance(world, 0.75);
      for (const actor of world.actors) {
        assert.equal(actor.action, action);
        assert.ok(Math.abs(actor.actionTime - 0.75) < 1e-9);
        assert.equal(actor.jumpOffset, 0);
      }
      advance(world, 0.1);
      for (const actor of world.actors) {
        assert.equal(actor.action, "idle");
        assert.ok(Math.abs(actor.actionTime - 0.05) < 1e-9);
      }
      assertBounded(world);
    }
  }
});

test("las actividades tienen duración finita de reserva y copian las duraciones válidas", () => {
  for (const action of activityScenes) {
    for (const invalid of [undefined, 0, -1, Infinity, NaN, "2"]) {
      const world = manualWorld({ animationDurations: { [action]: invalid } });
      world.action(action);
      advance(world, 3.9);
      assert.ok(world.actors.every((actor) => actor.action === action));
      advance(world, 0.2);
      assert.ok(world.actors.every((actor) => actor.action === "idle"));
    }
    const durations = { [action]: 0.1 };
    const world = manualWorld({ animationDurations: durations });
    durations[action] = 50;
    world.action(action);
    world.update(0.1);
    assert.ok(world.actors.every((actor) => actor.action === "idle"));
  }
});

test("persianas y luces cambian al completar la escena y persisten al separar los cubos", () => {
  const world = manualWorld({ animationDurations: { close_blinds: 0.1, lights_off: 0.1 } });
  assert.deepEqual(world.rooms, [{ blindsClosed: false, lightsOn: true }, { blindsClosed: false, lightsOn: true }]);
  world.action("close_blinds");
  world.update(0.09);
  assert.ok(world.rooms.every((room) => !room.blindsClosed && room.lightsOn));
  world.update(0.01);
  assert.ok(world.rooms.every((room) => room.blindsClosed && room.lightsOn));
  world.action("lights_off");
  world.update(0.09);
  assert.ok(world.rooms.every((room) => room.blindsClosed && room.lightsOn));
  world.update(0.01);
  assert.ok(world.rooms.every((room) => room.blindsClosed && !room.lightsOn));
  const rooms = world.snapshot().rooms;
  world.setConnected(false);
  world.setConnected(true);
  assert.deepEqual(world.rooms, rooms);
  advance(world, 15);
  assert.deepEqual(world.rooms, rooms);
});

test("cancelar una escena de entorno no aplica su cambio pendiente", () => {
  for (const action of ["close_blinds", "lights_off"]) {
    for (const interruption of ["idle", "visit", "lights_on", "disconnect"]) {
      const world = manualWorld({ animationDurations: { [action]: 0.2 } });
      world.action(action);
      world.update(0.1);
      if (interruption === "disconnect") world.setConnected(false);
      else world.action(interruption);
      advance(world, 7);
      assert.ok(world.rooms.every((room) => !room.blindsClosed && room.lightsOn));
      assertBounded(world);
    }
  }
});

test("lights_on enciende inmediatamente, conserva las persianas y cancela la escena previa", () => {
  const world = manualWorld({ animationDurations: { close_blinds: 0.1, lights_off: 0.2 } });
  world.action("close_blinds");
  world.update(0.1);
  world.action("lights_off");
  world.update(0.2);
  world.actors[0].x = 88;
  world.actors[1].x = 40;
  world.setPaused(true);
  assert.equal(world.action("lights_on"), true);
  assert.ok(world.rooms.every((room) => room.blindsClosed && room.lightsOn));
  assert.deepEqual(world.actors.map((actor) => actor.x), [32, 96]);
  assert.ok(world.actors.every((actor) => actor.action === "idle" && actor.actionTime === 0));
  assert.equal(world.paused, true);
  assert.equal(world.connected, true);
});

test("los controles válidos encienden las luces; los rechazados mantienen el entorno", () => {
  for (const action of ["stretch", "bike", "walk", "visit", "close_blinds"]) {
    const world = manualWorld({ animationDurations: { lights_off: 0.1 } });
    world.rooms[0].blindsClosed = true;
    world.action("lights_off");
    world.update(0.1);
    assert.equal(world.action(action), true);
    assert.ok(world.rooms.every((room) => room.lightsOn));
    assert.equal(world.rooms[0].blindsClosed, true);
    assert.equal(world.rooms[1].blindsClosed, false);
  }
  const world = manualWorld({ animationDurations: { lights_off: 0.1 } });
  world.setConnected(false);
  world.action("lights_off");
  world.update(0.1);
  const before = world.snapshot();
  assert.equal(world.action("visit"), false);
  assert.equal(world.action("not_an_action"), false);
  assert.deepEqual(world.snapshot(), before);
});

test("pausa congela las nuevas escenas y reset limpia las habitaciones", () => {
  for (const action of activityScenes) {
    const world = manualWorld({ animationDurations: { [action]: 0.2 } });
    world.action(action);
    world.update(0.1);
    world.setPaused(true);
    const before = world.snapshot();
    advance(world, 10);
    assert.deepEqual(world.snapshot(), before);
    world.setPaused(false);
    world.update(0.1);
    assert.ok(world.actors.every((actor) => actor.action === "idle"));
    world.rooms[0].blindsClosed = true;
    world.rooms[1].lightsOn = false;
    world.setSpeed(1.5);
    world.setPaused(true);
    world.reset();
    assert.deepEqual(world.rooms, [{ blindsClosed: false, lightsOn: true }, { blindsClosed: false, lightsOn: true }]);
    assert.equal(world.paused, true);
    assert.equal(world.auto, false);
    assert.equal(world.speed, 1.5);
  }
});

test("snapshot copia las habitaciones y no comparte habitaciones entre sí", () => {
  const world = manualWorld();
  const snapshot = world.snapshot();
  snapshot.rooms[0].blindsClosed = true;
  snapshot.rooms[1].lightsOn = false;
  snapshot.rooms.push({ blindsClosed: true, lightsOn: false });
  assert.deepEqual(world.rooms, [{ blindsClosed: false, lightsOn: true }, { blindsClosed: false, lightsOn: true }]);
  world.rooms[0].blindsClosed = true;
  assert.equal(world.rooms[1].blindsClosed, false);
});

test("las visitas pendientes y el automático no recortan las seis nuevas escenas", () => {
  for (const action of activityScenes) {
    const world = simulation.createWorld({ animationDurations: { [action]: 12 } });
    world.action("visit");
    advance(world, 3);
    assert.equal(world.actors[0].action, "walk");
    world.action(action);
    advance(world, 8);
    world.setAuto(false);
    world.setAuto(true);
    advance(world, 3.9);
    assert.ok(world.actors.every((actor) => actor.action === action));
    assert.deepEqual(world.actors.map((actor) => actor.x), [32, 96]);
    advance(world, 0.2);
    assert.ok(world.actors.every((actor) => actor.action === "idle"));
  }
});

test("automático crea actividades completas y no cierra persianas ni apaga luces", () => {
  const world = simulation.createWorld({ seed: 12345 });
  const seen = new Set();
  for (let step = 0; step < 2400; step += 1) {
    world.update(0.25);
    for (const actor of world.actors) {
      assert.notEqual(actor.action, "close_blinds");
      assert.notEqual(actor.action, "lights_off");
      if (["bike", "juggle", "bed_jump", "stairs"].includes(actor.action)) {
        seen.add(actor.action);
        assert.ok(world.actors.every((other) => other.action === actor.action));
        assert.deepEqual(world.actors.map((other) => other.x), [32, 96]);
      }
    }
    assert.ok(world.rooms.every((room) => !room.blindsClosed && room.lightsOn));
    assertBounded(world);
  }
  assert.deepEqual([...seen].sort(), ["bed_jump", "bike", "juggle", "stairs"]);
});

test("automático permanece en oscuridad hasta una nueva acción manual", () => {
  const world = simulation.createWorld({ animationDurations: { lights_off: 0.1 } });
  world.action("lights_off");
  world.update(0.1);
  world.setAuto(false);
  world.setAuto(true);
  advance(world, 120);
  assert.ok(world.actors.every((actor) => actor.action === "idle"));
  assert.ok(world.rooms.every((room) => !room.lightsOn));
  assert.deepEqual(world.actors.map((actor) => actor.x), [32, 96]);
  world.action("lights_on");
  assert.ok(world.rooms.every((room) => room.lightsOn));
  const actions = new Set();
  for (let step = 0; step < 240; step += 1) {
    world.update(0.25);
    world.actors.forEach((actor) => actions.add(actor.action));
  }
  assert.ok(actions.size > 1);
});
