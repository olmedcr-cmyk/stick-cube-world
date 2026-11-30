(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.CubeSimulation = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var SCREEN_SIZE = 64;
  var MARGIN = 16;
  var RESTING_DISTANCE = 24;
  var BASELINE = 52;
  var MAX_DELTA = 0.25;
  var STEP = 1 / 60;
  var WALK_SPEED = 13;
  var DEFAULT_SEED = 49331;
  var ACTIONS = ["idle", "idle2", "stretch", "mad", "scratch_head", "cube_turn", "dizzy", "ready_sleep", "wake_up", "walk", "wave", "jump", "dance", "sit", "sleep", "shake", "visit", "bike", "juggle", "bed_jump", "stairs", "close_blinds", "open_blinds", "lights_off", "lights_on"];
  var AUTO_ACTIONS = ["walk", "idle2", "stretch", "sit", "mad", "scratch_head", "cube_turn", "dizzy", "sleep", "bike", "juggle", "bed_jump", "stairs"];
  var SCENE_ACTIONS = ["sleep", "ready_sleep", "wake_up", "bike", "juggle", "bed_jump", "stairs", "close_blinds", "open_blinds", "lights_off", "lights_on"];
  var DURATIONS = { idle: Infinity, idle2: 3.2, stretch: 2.8, mad: 2.4, scratch_head: 2.6, cube_turn: 2, dizzy: 3, ready_sleep: 3, wake_up: 3.6, wave: 1.8, jump: 1.1, dance: 3.4, sit: 4.5, sleep: 6, tumble: 1.8, bike: 4, juggle: 4, bed_jump: 4, stairs: 4, close_blinds: 4, lights_off: 4 };

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  /**
   * Dos habitantes persistentes en una franja de 128 píxeles.
   * x es el centro global; y es el suelo y jumpOffset la elevación positiva.
   * El renderer divide las coordenadas entre dos. En reposo el centro conserva
   * 16 unidades de margen y 24 de separación entre habitantes de una pantalla.
   * El paso de tiempo se limita a 250 ms para no saltar tras ocultar la pestaña.
   * reset restaura conexión, posiciones, habitaciones, tiempo y semilla; conserva pausa,
   * modo automático y velocidad. La pausa congela update, no los controles.
   * animationDurations acepta duraciones positivas finitas en segundos por ID.
   * Las visitas usan wave (alias visual idle2). walk representa una traslación
   * simulada con la fila 8 sin etiqueta, no un paso extraído del hardware.
   * Las escenas completas centran a ambos habitantes en casa. El entorno de
   * cada habitación persiste tras la escena; solo cambia al completarla.
   * Un control de acción enciende las luces. El automático espera en oscuridad.
   */
  function createWorld(options) {
    options = options || {};
    var initialSeed = Number.isFinite(options.seed) ? options.seed >>> 0 : DEFAULT_SEED;
    initialSeed = initialSeed || DEFAULT_SEED;
    var randomState = initialSeed;
    var nextAutoAt = 3.5;
    var plans = [];
    var animationDurations = Object.create(null);
    if (options.animationDurations && typeof options.animationDurations === "object") {
      Object.keys(options.animationDurations).forEach(function (name) {
        var duration = options.animationDurations[name];
        if (Number.isFinite(duration) && duration > 0) animationDurations[name] = duration;
      });
    }
    var world = {
      time: 0,
      connected: true,
      paused: false,
      auto: true,
      speed: 1,
      actors: [],
      rooms: []
    };

    function random() {
      randomState ^= randomState << 13;
      randomState ^= randomState >>> 17;
      randomState ^= randomState << 5;
      return (randomState >>> 0) / 4294967296;
    }

    function bounds(actor) {
      return world.connected
        ? [MARGIN, SCREEN_SIZE * 2 - MARGIN]
        : [actor.home * SCREEN_SIZE + MARGIN, (actor.home + 1) * SCREEN_SIZE - MARGIN];
    }

    function roomBounds(actor) {
      var room = world.connected ? clamp(Math.floor(actor.x / SCREEN_SIZE), 0, 1) : actor.home;
      return [room * SCREEN_SIZE + MARGIN, (room + 1) * SCREEN_SIZE - MARGIN];
    }

    function durationFor(name) {
      if (animationDurations[name] !== undefined) return animationDurations[name];
      if (name === "wave" && animationDurations.idle2 !== undefined) return animationDurations.idle2;
      return DURATIONS[name];
    }

    function isSceneAction(name) {
      return SCENE_ACTIONS.indexOf(name) >= 0;
    }

    function startAction(actor, name, plan) {
      actor.action = name;
      actor.actionTime = 0;
      actor.jumpOffset = 0;
      plans[actor.home] = plan || { duration: durationFor(name) };
    }

    function startGlobalAction(name) {
      world.actors.forEach(function (actor) {
        if (isSceneAction(name)) actor.x = actor.home * SCREEN_SIZE + SCREEN_SIZE / 2;
        startAction(actor, name === "lights_on" || name === "open_blinds" ? "idle" : name);
      });
    }

    function pendingDuration(actor) {
      var plan = plans[actor.home];
      if (actor.action === "walk") {
        return Math.abs(plan.target - actor.x) / WALK_SPEED + (plan.greeting ? durationFor("wave") : 0);
      }
      if (actor.action === "idle") return 0;
      var remaining = Math.max(0, plan.duration - actor.actionTime);
      if (actor.action === "ready_sleep") remaining += durationFor("sleep");
      if ((actor.action === "ready_sleep" || actor.action === "sleep") && animationDurations.wake_up !== undefined) remaining += durationFor("wake_up");
      return remaining;
    }

    function scheduleAuto(minimumDelay) {
      var remaining = Math.max(pendingDuration(world.actors[0]), pendingDuration(world.actors[1]));
      nextAutoAt = world.time + Math.max(minimumDelay, remaining + 0.4);
    }

    function startWalk(actor, target, greeting) {
      var limits = bounds(actor);
      target = clamp(target, limits[0], limits[1]);
      actor.facing = target < actor.x ? -1 : 1;
      startAction(actor, "walk", { target: target, greeting: !!greeting });
    }

    // Al detenerse se recupera el margen completo de la pantalla actual.
    // La separación conserva esa pantalla, incluso si el anfitrión está al borde.
    function separateRestingActors() {
      var first = world.actors[0];
      var second = world.actors[1];
      world.actors.forEach(function (actor) {
        if (actor.action !== "walk") {
          var limits = roomBounds(actor);
          actor.x = clamp(actor.x, limits[0], limits[1]);
        }
      });
      if (first.action === "walk" || second.action === "walk" || Math.abs(first.x - second.x) >= RESTING_DISTANCE) return;
      var limits = roomBounds(second);
      if (first.x <= second.x) {
        second.x = clamp(second.x, limits[0] + RESTING_DISTANCE, limits[1]);
        first.x = clamp(first.x, limits[0], second.x - RESTING_DISTANCE);
      } else {
        second.x = clamp(second.x, limits[0], limits[1] - RESTING_DISTANCE);
        first.x = clamp(first.x, second.x + RESTING_DISTANCE, limits[1]);
      }
    }

    function walkTogether() {
      world.actors.forEach(function (actor) {
        var localX = actor.x % SCREEN_SIZE;
        var destination = world.connected ? (actor.x < SCREEN_SIZE ? 1 : 0) : actor.home;
        var localTarget = world.connected ? (actor.home === 0 ? 24 : 40) : (localX <= 32 ? 44 : 20);
        startWalk(actor, destination * SCREEN_SIZE + localTarget, false);
      });
    }

    function visit() {
      if (!world.connected) return false;
      var guest = world.actors[0];
      var host = world.actors[1];
      var destination = Math.floor(host.x / SCREEN_SIZE);
      if (Math.floor(guest.x / SCREEN_SIZE) === destination) {
        startAction(guest, "wave");
        startAction(host, "wave");
        separateRestingActors();
        guest.facing = host.x < guest.x ? -1 : 1;
        host.facing = -guest.facing;
        return true;
      }
      var limits = roomBounds(host);
      var approachingFromLeft = guest.x < host.x;
      host.x = approachingFromLeft
        ? clamp(host.x, limits[0] + RESTING_DISTANCE, limits[1])
        : clamp(host.x, limits[0], limits[1] - RESTING_DISTANCE);
      var target = host.x + (approachingFromLeft ? -RESTING_DISTANCE : RESTING_DISTANCE);
      startAction(host, "idle");
      host.facing = guest.x < host.x ? -1 : 1;
      startWalk(guest, target, true);
      return true;
    }

    function chooseAutoActions() {
      var choices = world.actors.map(function () { return AUTO_ACTIONS[Math.floor(random() * AUTO_ACTIONS.length)]; });
      // Las escenas con mobiliario o de descanso ocupan una pantalla por actor.
      var scene = choices.find(isSceneAction);
      if (scene) {
        startGlobalAction(scene);
      } else {
        world.actors.forEach(function (actor, index) {
          var choice = choices[index];
          if (choice === "walk") {
            var destination = world.connected && random() < 0.45 ? 1 - Math.floor(actor.x / SCREEN_SIZE) : Math.floor(actor.x / SCREEN_SIZE);
            if (!world.connected) destination = actor.home;
            var localTarget = actor.home === 0 ? 18 + random() * 10 : 38 + random() * 10;
            startWalk(actor, destination * SCREEN_SIZE + localTarget, false);
          } else {
            startAction(actor, choice);
          }
        });
      }
      scheduleAuto(4.5 + random() * 2.5);
      separateRestingActors();
    }

    function advanceActor(actor, dt) {
      var plan = plans[actor.home];
      if (actor.action === "walk") {
        actor.actionTime += dt;
        var distance = plan.target - actor.x;
        var amount = WALK_SPEED * dt;
        if (Math.abs(distance) <= amount) {
          actor.x = plan.target;
          startAction(actor, plan.greeting ? "wave" : "idle");
          if (plan.greeting) {
            var host = world.actors[1];
            actor.facing = host.x < actor.x ? -1 : 1;
            host.facing = actor.x < host.x ? -1 : 1;
            if (Math.floor(host.x / SCREEN_SIZE) === Math.floor(actor.x / SCREEN_SIZE)) startAction(host, "wave");
          }
        } else {
          actor.facing = distance < 0 ? -1 : 1;
          actor.x += actor.facing * amount;
        }
      } else {
        var remaining = dt;
        // Conserva la fracción sobrante al cambiar de escena: no se añade un
        // fotograma de espera entre prepararse, dormir y despertar.
        while (remaining > 1e-10) {
          plan = plans[actor.home];
          if (actor.action === "idle") {
            actor.actionTime += remaining;
            if (Number.isFinite(plan.duration)) actor.actionTime %= plan.duration;
            break;
          }
          var untilTransition = Math.max(0, plan.duration - actor.actionTime);
          if (remaining + 1e-10 < untilTransition) {
            actor.actionTime += remaining;
            break;
          }
          remaining = Math.max(0, remaining - untilTransition);
          if (actor.action === "close_blinds") world.rooms[actor.home].blindsClosed = true;
          if (actor.action === "lights_off") world.rooms[actor.home].lightsOn = false;
          var next = actor.action === "ready_sleep" ? "sleep"
            : actor.action === "sleep" && animationDurations.wake_up !== undefined ? "wake_up" : "idle";
          startAction(actor, next);
        }
        if (actor.action === "jump" || actor.action === "tumble") {
          actor.jumpOffset = Math.sin(Math.PI * actor.actionTime / plans[actor.home].duration) * (actor.action === "jump" ? 12 : 5);
        }
      }
      var limits = bounds(actor);
      actor.x = clamp(actor.x, limits[0], limits[1]);
    }

    world.update = function (dt) {
      if (world.paused || !Number.isFinite(dt) || dt <= 0) return world;
      var remaining = Math.min(dt, MAX_DELTA) * world.speed;
      while (remaining > 1e-10) {
        var step = Math.min(remaining, STEP);
        world.time += step;
        world.actors.forEach(function (actor) { advanceActor(actor, step); });
        if (world.auto && world.rooms.every(function (room) { return room.lightsOn && !room.blindsClosed; }) && world.time >= nextAutoAt && !world.actors.some(function (actor) { return isSceneAction(actor.action) || pendingDuration(actor) > 1e-10; })) chooseAutoActions();
        separateRestingActors();
        remaining -= step;
      }
      return world;
    };

    world.setConnected = function (value) {
      var connected = !!value;
      if (world.connected === connected) return world.connected;
      world.connected = connected;
      if (!connected) {
        world.actors.forEach(function (actor) {
          actor.x = actor.home * SCREEN_SIZE + clamp(actor.x % SCREEN_SIZE, MARGIN, SCREEN_SIZE - MARGIN);
          startAction(actor, "idle");
        });
      }
      scheduleAuto(3.5);
      return world.connected;
    };

    world.setPaused = function (value) {
      world.paused = !!value;
      return world.paused;
    };

    world.setAuto = function (value) {
      world.auto = !!value;
      scheduleAuto(3.5);
      return world.auto;
    };

    world.setSpeed = function (value) {
      if (!Number.isFinite(value)) return world.speed;
      world.speed = clamp(value, 0.5, 2);
      return world.speed;
    };

    world.action = function (name) {
      if (ACTIONS.indexOf(name) < 0 || (name === "visit" && !world.connected)) return false;
      world.rooms.forEach(function (room) { room.lightsOn = true; });
      if (name === "open_blinds") world.rooms.forEach(function (room) { room.blindsClosed = false; });
      if (name === "visit") visit();
      else if (name === "walk") walkTogether();
      else startGlobalAction(name === "shake" ? "tumble" : name);
      scheduleAuto(7.5);
      separateRestingActors();
      return true;
    };

    // Copia independiente para inspección o tests; no revela ni comparte planes.
    world.snapshot = function () {
      return {
        time: world.time,
        connected: world.connected,
        paused: world.paused,
        auto: world.auto,
        speed: world.speed,
        rooms: world.rooms.map(function (room) {
          return { blindsClosed: room.blindsClosed, lightsOn: room.lightsOn };
        }),
        actors: world.actors.map(function (actor) {
          return { id: actor.id, home: actor.home, x: actor.x, y: actor.y, jumpOffset: actor.jumpOffset, facing: actor.facing, action: actor.action, actionTime: actor.actionTime };
        })
      };
    };

    world.reset = function () {
      world.time = 0;
      world.connected = true;
      randomState = initialSeed;
      nextAutoAt = 3.5;
      plans = [];
      world.actors.length = 0;
      world.rooms.length = 0;
      [32, 96].forEach(function (x, home) {
        world.rooms.push({ blindsClosed: false, lightsOn: true });
        var actor = { id: "stick-" + (home + 1), home: home, x: x, y: BASELINE, jumpOffset: 0, facing: home === 0 ? 1 : -1, action: "idle", actionTime: 0 };
        world.actors.push(actor);
        startAction(actor, "idle");
      });
      return world;
    };

    return world.reset();
  }

  return { createWorld: createWorld, SCREEN_SIZE: SCREEN_SIZE, MAX_DELTA: MAX_DELTA, MARGIN: MARGIN, RESTING_DISTANCE: RESTING_DISTANCE, ACTIONS: ACTIONS.slice() };
});
