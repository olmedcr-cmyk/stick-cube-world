'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const PetEngine = require('../pet-engine.js');
const DuoEngine = require('../duo-engine.js');

const root = path.resolve(__dirname, '..');
const context = vm.createContext({});
for (const file of ['sheet-data.js', 'assets/imported/gif-data.js', 'activities.js', 'sprites.js', 'stick-drawing.js', 'extra-scenes-a.js', 'extra-scenes-b.js', 'extra-animations.js', 'duo-renderer.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}
const originals = JSON.stringify([context.CubeSheetData, context.CubeGifData, context.CubeActivityData]);
const { walkPose, patrol } = context.StickDrawing;
const plain = value => JSON.parse(JSON.stringify(value));
const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-7, `${message}: ${actual} ≠ ${expected}`);

class Pixels {
  constructor() { this.calls = []; this.fillStyle = ''; this.imageSmoothingEnabled = true; this.stack = []; }
  save() { this.stack.push(this.fillStyle); }
  restore() { this.fillStyle = this.stack.pop(); }
  beginPath() {}
  rect() {}
  clip() {}
  fillRect(x, y, width, height) {
    assert.ok([x, y, width, height].every(Number.isFinite), 'coordenadas finitas');
    assert.ok([x, y, width, height].every(Number.isInteger), 'píxeles enteros sin suavizado');
    this.calls.push([x, y, width, height, this.fillStyle]);
  }
}

function makeDuo() {
  const duo = DuoEngine.createDuo({ pets: [PetEngine.createPet({ seed: 11 }), PetEngine.createPet({ seed: 37 })], seed: 42 });
  duo.setAutonomous(false);
  return duo;
}
function advance(duo, seconds) {
  for (let elapsed = 0; elapsed < seconds - 1e-8; elapsed += 1 / 60) duo.update(Math.min(1 / 60, seconds - elapsed));
}
function render(duo) {
  const pixels = new Pixels();
  const report = context.DuoRenderer.draw(pixels, duo.state, duo.pets);
  return { pixels, report };
}

test('el apoyo queda anclado al suelo durante cuatro zancadas en ambos sentidos', () => {
  for (const facing of [-1, 1]) {
    const contacts = new Map();
    const supportCounts = [0, 0];
    for (let distance = 0; distance < 48; distance += 0.125) {
      const gait = walkPose(64 + facing * distance, 38, distance, facing);
      assert.equal(gait.feet.filter(foot => foot.planted).length, 1, 'siempre hay un pie apoyado');
      gait.feet.forEach((foot, index) => {
        assert.ok(foot.y <= 58 && foot.y >= 55, 'los pies no atraviesan el suelo');
        if (!foot.planted) return;
        supportCounts[index]++;
        close(foot.y, 58, 'altura del apoyo');
        const key = `${index}:${foot.cycle}`;
        if (contacts.has(key)) close(foot.x, contacts.get(key), 'el apoyo no patina en coordenadas del mundo');
        else contacts.set(key, foot.x);
      });
    }
    assert.equal(supportCounts[0], supportCounts[1], 'ambos pies sostienen el mismo recorrido');
    assert.ok(contacts.size >= 8);
  }
});

test('cada pie despega tres píxeles y el torso sólo sube un píxel', () => {
  const minima = [Infinity, Infinity];
  const tops = new Set();
  for (let distance = 0; distance < 24; distance += 0.25) {
    const gait = walkPose(40 + distance, 38, distance);
    tops.add(gait.top);
    assert.ok(gait.top === 37 || gait.top === 38);
    gait.feet.forEach((foot, index) => { if (!foot.planted) minima[index] = Math.min(minima[index], foot.y); });
  }
  assert.deepEqual([...tops].sort(), [37, 38]);
  for (const height of minima) close(height, 55, 'altura del pie durante el vuelo');
});

test('los pies se reflejan al cambiar de dirección y los brazos oscilan contra sus piernas', () => {
  for (let distance = 0; distance < 12; distance += 0.5) {
    const right = walkPose(40, 38, distance, 1);
    const left = walkPose(40, 38, distance, -1);
    assert.equal(right.top, left.top);
    right.feet.forEach((foot, index) => {
      close(foot.x + left.feet[index].x, 80, 'reflejo horizontal');
      close(foot.y, left.feet[index].y, 'el reflejo conserva la altura');
      assert.equal(foot.planted, left.feet[index].planted);
    });
    const armOffsets = [right.pose.leftArm[1][0] - 38, right.pose.rightArm[1][0] - 42];
    right.feet.forEach((foot, index) => {
      assert.ok(armOffsets[index] * (foot.x - 40) <= 1e-8, 'brazo opuesto al avance de la pierna');
    });
  }
});

test('el paseo usa distancia acumulada, pausa para girar y termina quieto en casa', () => {
  let previousDistance = 0;
  for (let time = 0; time <= 10; time += 0.125) {
    const route = patrol(time, 10, 24, 10);
    assert.ok(route.x >= 24 && route.x <= 34);
    assert.ok(route.distance >= previousDistance - 1e-8);
    previousDistance = route.distance;
    if (time > 5.5 && time < 10) assert.equal(route.facing, -1);
  }
  for (const time of [4.5, 5, 5.5]) {
    const route = patrol(time, 10, 24, 10);
    assert.equal(route.x, 34);
    assert.equal(route.walking, false);
  }
  for (const time of [10, 11, 100]) {
    const route = patrol(time, 10, 24, 10);
    assert.equal(route.x, 24);
    assert.equal(route.distance, 20);
    assert.equal(route.walking, false);
  }
  const fast = patrol(0.9, 4, 24, 10);
  const slow = patrol(2.25, 10, 24, 10);
  assert.deepEqual(plain(fast), plain(slow));
  assert.deepEqual(plain(walkPose(fast.x, 38, fast.distance, fast.facing)), plain(walkPose(slow.x, 38, slow.distance, slow.facing)), 'igual recorrido produce igual paso aunque cambie la duración');
});

test('el anfitrión llega pronto y deja de caminar mientras el visitante sigue, en ambos sentidos', () => {
  for (const initiator of [0, 1]) {
    const duo = makeDuo();
    duo.interact('visit', initiator);
    advance(duo, 0.1);
    let result = render(duo).report;
    const homes = [24, 104];
    const goals = duo.state.interaction.goalPositions;
    result.actors.forEach((actor, index) => {
      assert.equal(actor.walking, true);
      assert.equal(actor.facing, Math.sign(goals[index] - homes[index]), 'orientación desde el recorrido, incluido el anfitrión');
    });
    const distances = duo.state.actors.map((actor, index) => Math.abs(actor.x - homes[index]));
    close(distances[0], distances[1], 'misma velocidad al comenzar');
    advance(duo, 0.5);
    result = render(duo).report;
    const host = 1 - initiator;
    assert.equal(duo.state.actors[host].x, goals[host]);
    assert.equal(result.actors[host].walking, false);
    assert.equal(result.actors[host].gait, null);
    assert.equal(result.actors[initiator].walking, true);
    advance(duo, 8.1);
    assert.equal(duo.state.interaction.phase, 'return');
    result = render(duo).report;
    result.actors.forEach((actor, index) => assert.equal(actor.facing, Math.sign(homes[index] - goals[index]), 'regreso orientado hacia casa'));
    advance(duo, 3);
    assert.equal(duo.state.interaction, null);
    assert.deepEqual(duo.state.actors.map(actor => actor.x), homes);
    assert.ok(render(duo).report.actors.every(actor => !actor.walking));
  }
});

test('el apoyo no patina con posiciones fraccionarias reales del motor, en la ida y la vuelta', () => {
  for (const initiator of [0, 1]) {
    const duo = makeDuo();
    duo.interact('visit', initiator);
    const contacts = new Map();
    const seenPhases = new Set();
    for (let frame = 0; frame < 700 && duo.state.interaction; frame++) {
      const phase = duo.state.interaction.phase;
      const { report } = render(duo);
      report.actors.forEach((actor, index) => {
        if (!actor.walking) return;
        seenPhases.add(phase);
        actor.gait.feet.forEach((foot, leg) => {
          if (!foot.planted) return;
          const key = `${phase}:${index}:${leg}:${foot.cycle}`;
          if (contacts.has(key)) assert.ok(Math.abs(Math.round(foot.x) - contacts.get(key)) <= 1, 'apoyo estable después de redondear a píxeles');
          else contacts.set(key, Math.round(foot.x));
          close(foot.y, 58, 'suelo fijo durante el paso');
        });
      });
      duo.update(1 / 60);
    }
    assert.deepEqual([...seenPhases].sort(), ['approach', 'return']);
    assert.ok(contacts.size > 20);
  }
});

test('alcanzar el destino elimina el ciclo de marcha aunque siga la fase de aproximación', () => {
  const duo = makeDuo();
  duo.interact('visit', 0);
  advance(duo, 0.5);
  const host = render(duo).report.actors[1];
  for (const delay of [0.2, 0.4, 0.6]) {
    advance(duo, delay);
    const next = render(duo).report.actors[1];
    assert.equal(duo.state.interaction.phase, 'approach');
    assert.deepEqual(plain(next), plain(host));
  }
});

test('la pausa conserva la fase, los contactos y los píxeles sin que dibujar altere el motor', () => {
  const duo = makeDuo();
  duo.interact('visit', 1);
  advance(duo, 0.23);
  duo.setPaused(true);
  const state = JSON.stringify(duo.snapshot());
  const first = render(duo);
  advance(duo, 5);
  const second = render(duo);
  assert.equal(JSON.stringify(duo.snapshot()), state);
  assert.deepEqual(plain(first.report), plain(second.report));
  assert.deepEqual(first.pixels.calls, second.pixels.calls);
  assert.equal(first.pixels.imageSmoothingEnabled, false);
});

test('caminar conserva cabeza y torso originales, la gorra y todas las fuentes', () => {
  const reference = context.CubeGifData.animations.scratch_head.frames[0].bitmap;
  for (const variant of ['stick', 'pip']) for (const facing of [-1, 1]) for (const distance of [0, 1.5, 3, 4.5, 6, 7.5, 9, 10.5]) {
    const canvas = new Pixels();
    const gait = context.StickDrawing.painter(canvas, 0, 0, '#303b32', { variant }).walk(40, 38, distance, facing);
    const ink = new Set();
    for (const [x, y, width, height] of canvas.calls) for (let py = y; py < y + height; py++) for (let px = x; px < x + width; px++) ink.add(`${px},${py}`);
    for (const [sx, sy, width, height, dx, dy] of [[14, 11, 4, 5, 39, gait.top], [15, 16, 2, 7, 40, gait.top + 5]]) {
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (reference[sy + y][sx + x] === '1') assert.ok(ink.has(`${dx + x},${dy + y}`), 'píxel original conservado');
    }
    if (variant === 'pip') assert.ok(ink.has(`40,${gait.top - 2}`), 'Pip conserva su gorra');
  }
  assert.equal(context.StickExtras.entries.length, 100);
  assert.equal(JSON.stringify([context.CubeSheetData, context.CubeGifData, context.CubeActivityData]), originals);
});
