/* Motor local de una mascota curiosa y juguetona. Sin DOM, red ni proveedores.
   El tiempo avanza solo con update; no se penaliza el tiempo fuera de la página. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PetEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ACTIONS = ['idle', 'idle2', 'scratch_head', 'stretch', 'sit', 'mad', 'motion', 'cube_turn', 'dizzy', 'ready_sleep', 'sleep', 'wake_up', 'bike', 'juggle', 'bed_jump', 'stairs', 'close_blinds', 'lights_off'];
  const DURATIONS = { idle: 0, idle2: 2.5, scratch_head: 2.09, stretch: 2.1, sit: 3.2, mad: 2, motion: 2.4, cube_turn: 2.4, dizzy: 3.3, ready_sleep: 0.8, sleep: 4.07, wake_up: 3.3, bike: 3.6, juggle: 3.6, bed_jump: 3.6, stairs: 3.6, close_blinds: 3.6, lights_off: 3.6 };
  const ACTIVE = ['motion', 'bike', 'juggle', 'bed_jump', 'stairs', 'dizzy', 'cube_turn'];
  const LIMITS = { input: 500, events: 24, name: 24, recent: 4, delta: 0.25 };
  const DEFAULT_SEED = 2005;
  const finite = (value, fallback) => Number.isFinite(value) ? value : fallback;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const metric = (value, fallback) => clamp(finite(value, fallback), 0, 100);
  const copy = value => JSON.parse(JSON.stringify(value));
  const normalize = value => value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

  function cleanName(value) {
    if (typeof value !== 'string') return undefined;
    const name = value.trim().replace(/\s+/g, ' ');
    return name.length > 0 && name.length <= LIMITS.name && /^[\p{L}][\p{L} '\-]*$/u.test(name) ? name : undefined;
  }

  function cleanWorld(source) {
    source = source && typeof source === 'object' ? source : {};
    return {
      column: Math.floor(clamp(finite(source.column, 1), 0, 2)),
      row: Math.floor(clamp(finite(source.row, 2), 0, 2)), columns: 3, rows: 3
    };
  }

  // Cada mascota recibe su catálogo. Las funciones y claves no conocidas se ignoran.
  function cleanExtras(input) {
    const extras = new Map();
    if (!Array.isArray(input)) return extras;
    for (const entry of input.slice(0, 1000)) {
      if (!entry || typeof entry !== 'object' || typeof entry.id !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(entry.id)) continue;
      if (ACTIONS.includes(entry.id) || extras.has(entry.id) || ['open_blinds', 'lights_on'].includes(entry.id)) continue;
      if (!Number.isFinite(entry.duration) || entry.duration <= 0 || entry.duration > 30) continue;
      const label = typeof entry.label === 'string' ? entry.label.trim().slice(0, 100) : '';
      const command = typeof entry.command === 'string' ? normalize(entry.command.slice(0, 200)) : '';
      if (!label || !command) continue;
      const keywords = Array.isArray(entry.keywords) ? entry.keywords.filter(value => typeof value === 'string').slice(0, 24).map(value => normalize(value.slice(0, 200))).filter(Boolean) : [];
      const extra = { id: entry.id, label, command, keywords, duration: entry.duration, energy: entry.energy === 'calm' ? 'calm' : 'active', description: typeof entry.description === 'string' ? entry.description.trim().slice(0, 200) : label };
      if (entry.travel !== undefined) {
        const travel = entry.travel;
        if (!travel || typeof travel !== 'object' || !Number.isInteger(travel.dx) || !Number.isInteger(travel.dy) || Math.abs(travel.dx) + Math.abs(travel.dy) !== 1) continue;
        extra.travel = { dx: travel.dx, dy: travel.dy };
      }
      extras.set(extra.id, extra);
    }
    return extras;
  }

  function defaultState() {
    return {
      name: 'Stick', personality: 'Curiosa y juguetona', time: 0,
      action: 'idle', actionTime: 0, actionDuration: 0, actionOrigin: 'self',
      intent: 'Mirando a mi alrededor', energy: 82, mood: 84, social: 72, curiosity: 78,
      paused: false, autonomous: true, room: { blindsClosed: false, lightsOn: true },
      world: cleanWorld(), journey: null,
      memory: { recentActions: [], decisions: 0, interactions: 0 }
    };
  }

  // Solo se leen claves conocidas; nunca se mezclan objetos externos con el motor.
  function restoreState(saved, validActions = ACTIONS) {
    const state = defaultState();
    if (!saved || typeof saved !== 'object' || saved.version !== 1 || !saved.state || typeof saved.state !== 'object') return state;
    const source = saved.state;
    for (const key of ['energy', 'mood', 'social', 'curiosity']) state[key] = metric(source[key], state[key]);
    state.time = clamp(finite(source.time, 0), 0, 1e7);
    if (typeof source.autonomous === 'boolean') state.autonomous = source.autonomous;
    state.world = cleanWorld(source.world);
    // La sesión nueva empieza en marcha, sin reproducir comandos pendientes.
    if (source.room && typeof source.room === 'object') {
      if (typeof source.room.blindsClosed === 'boolean') state.room.blindsClosed = source.room.blindsClosed;
      if (typeof source.room.lightsOn === 'boolean') state.room.lightsOn = source.room.lightsOn;
    }
    if (source.memory && typeof source.memory === 'object') {
      const memory = source.memory;
      const userName = cleanName(memory.userName);
      if (userName) state.memory.userName = userName;
      if (validActions.includes(memory.favoriteAction)) state.memory.favoriteAction = memory.favoriteAction;
      if (Array.isArray(memory.recentActions)) state.memory.recentActions = memory.recentActions.filter(action => validActions.includes(action)).slice(-LIMITS.recent);
      state.memory.decisions = Math.floor(clamp(finite(memory.decisions, 0), 0, 1e6));
      state.memory.interactions = Math.floor(clamp(finite(memory.interactions, 0), 0, 1e6));
    }
    if (source.action === 'sleep' || source.action === 'ready_sleep') {
      state.action = 'sleep';
      state.actionOrigin = source.actionOrigin === 'message' ? 'message' : 'self';
      state.intent = 'Durmiendo tranquilamente';
      state.actionDuration = source.actionOrigin === 'message' ? 0 : 20;
    } else if (!state.room.lightsOn) state.intent = 'Descansando con la luz apagada';
    else if (state.room.blindsClosed) state.intent = 'A gusto detrás de la persiana';
    return state;
  }

  function actionIntent(text) {
    // Abrir/encender se resuelven antes que los nombres genéricos de los objetos.
    if (/\b(abre|abrir|abramos|sube|subir|levanta|levantar)\b.*\b(persiana|persianas)\b/.test(text)) return 'open_blinds';
    if (/\b(cierra|cerrar|cerremos|baja|bajar)\b.*\b(persiana|persianas)\b/.test(text)) return 'close_blinds';
    if (/\b(enciende|encender|prende|prender)\b.*\b(luz|luces)\b/.test(text)) return 'lights_on';
    if (/\b(apaga|apagar)\b.*\b(luz|luces)\b/.test(text)) return 'lights_off';
    if (/\b(despierta|despertar|despiertate|levantate)\b/.test(text)) return 'wake_up';
    if (/\b(duerme|dormir|duermete|descansa|descansar|acuestate)\b|\ba la cama\b/.test(text)) return 'sleep';
    if (/\b(bici|bicicleta|bicicletas|pedalea|pedalear|ciclista)\b/.test(text)) return 'bike';
    if (/\b(malabares|malabar|malabarista|pelotas)\b/.test(text)) return 'juggle';
    if (/\b(salta|saltar|saltemos|brinca|brincar|cama|colchon)\b/.test(text)) return 'bed_jump';
    if (/\b(escalera|escaleras|escalones)\b/.test(text)) return 'stairs';
    if (/\b(estira|estirar|estirate|estiramiento|estiramientos)\b/.test(text)) return 'stretch';
    if (/\b(sientate|sentate|sentar|sentarse|trabaja|trabajar)\b/.test(text)) return 'sit';
    if (/\b(rascate|rasca|rascar|piensa|pensar)\b|\b(toca|tocate|tocar|tocarse)\b.*\bcabeza\b/.test(text)) return 'scratch_head';
    if (/\b(baila|bailar|baile|saluda|saludar|saludame)\b/.test(text)) return 'idle2';
    if (/\b(pasea|pasear|anda|andar|camina|caminar|explora|explorar)\b/.test(text)) return 'motion';
    if (/\b(gira|girar|voltereta|volteretas)\b/.test(text)) return 'cube_turn';
    if (/\b(enfadate|enfada|enojate)\b/.test(text)) return 'mad';
    return null;
  }

  function createPet(options) {
    options = options || {};
    const initialSeed = (finite(options.seed, DEFAULT_SEED) >>> 0) || DEFAULT_SEED;
    let randomState = initialSeed;
    const extras = cleanExtras(options.extraAnimations);
    const validActions = ACTIONS.concat([...extras.keys()]);
    const activeActions = new Set(ACTIVE.concat([...extras.values()].filter(extra => extra.energy === 'active').map(extra => extra.id)));
    const phrases = [...extras.values()].flatMap(extra => [extra.command, ...extra.keywords].map(phrase => ({ phrase, id: extra.id, command: phrase === extra.command }))).sort((a, b) => b.phrase.length - a.phrase.length || Number(b.command) - Number(a.command));
    const state = restoreState(options.savedState, validActions);
    const durations = { ...DURATIONS };
    for (const extra of extras.values()) durations[extra.id] = extra.duration;
    if (options.animationDurations && typeof options.animationDurations === 'object') {
      for (const action of ACTIONS) {
        const duration = options.animationDurations[action];
        if (action !== 'idle' && Number.isFinite(duration) && duration > 0 && duration <= 120) durations[action] = duration;
      }
    }
    let eventId = 0;
    let events = [];
    let sleepHold = state.action === 'sleep' && state.actionOrigin === 'message';
    let sleepOrigin = state.actionOrigin;
    let nextDecisionAt = state.time + 8 + random() * 4;

    function random() {
      randomState ^= randomState << 13;
      randomState ^= randomState >>> 17;
      randomState ^= randomState << 5;
      return (randomState >>> 0) / 4294967296;
    }

    function emit(type, text, origin = state.actionOrigin) {
      events.push({ id: ++eventId, type, text, action: state.action, origin });
      if (events.length > LIMITS.events) events.splice(0, events.length - LIMITS.events);
    }

    function schedule(delay) {
      nextDecisionAt = state.time + (delay === undefined ? 8 + random() * 7 : delay);
    }

    function remember(action) {
      if (action === 'idle' || action === 'ready_sleep' || action === 'wake_up') return;
      state.memory.recentActions.push(action);
      if (state.memory.recentActions.length > LIMITS.recent) state.memory.recentActions.shift();
    }

    function matchAction(text) {
      const padded = ` ${text} `;
      const match = phrases.find(entry => padded.includes(` ${entry.phrase} `));
      return match ? match.id : actionIntent(text);
    }

    function destination(action) {
      const extra = extras.get(action);
      if (!extra || !extra.travel) return null;
      const world = cleanWorld(state.world);
      const to = { column: world.column + extra.travel.dx, row: world.row + extra.travel.dy };
      if (to.column < 0 || to.column >= world.columns || to.row < 0 || to.row >= world.rows) return null;
      return { from: { column: world.column, row: world.row }, to };
    }

    function start(action, origin, intent, duration) {
      state.journey = destination(action);
      state.action = action;
      state.actionTime = 0;
      state.actionDuration = duration === undefined ? durations[action] : duration;
      state.actionOrigin = origin;
      state.intent = intent;
      remember(action);
      schedule(state.actionDuration + 8 + random() * 6);
    }

    function rest(origin) {
      const intent = !state.room.lightsOn ? 'Descansando con la luz apagada' : state.room.blindsClosed ? 'A gusto detrás de la persiana' : 'Mirando a mi alrededor';
      start('idle', origin || state.actionOrigin, intent, 0);
    }

    function beginSleep(origin) {
      sleepHold = origin !== 'self';
      sleepOrigin = origin;
      start('ready_sleep', origin, 'Buscando una postura cómoda');
    }

    function manual(action, intent) {
      state.paused = false;
      sleepHold = false;
      if (action === 'sleep') beginSleep('message');
      else if (action === 'open_blinds') {
        state.room.blindsClosed = false;
        rest('message');
      } else if (action === 'lights_on') {
        state.room.lightsOn = true;
        rest('message');
      } else {
        if (extras.has(action)) {
          state.room.lightsOn = true;
          state.room.blindsClosed = false;
        }
        if (action === 'wake_up') {
          state.room.lightsOn = true;
          state.room.blindsClosed = false;
        }
        start(action, 'message', intent);
      }
    }

    function finishAction() {
      const action = state.action;
      const origin = state.actionOrigin;
      if (extras.get(action)?.travel && state.journey) {
        const route = destination(action);
        if (route && route.from.column === state.journey.from?.column && route.from.row === state.journey.from?.row && route.to.column === state.journey.to?.column && route.to.row === state.journey.to?.row) {
          state.world = { ...cleanWorld(state.world), ...route.to };
          emit('state', `¡Ya estoy en el cuadrado ${route.to.column + 1}, ${route.to.row + 1}!`, origin);
        }
        state.journey = null;
      }
      if (action === 'ready_sleep') {
        start('sleep', sleepOrigin, 'Durmiendo tranquilamente', sleepHold ? 0 : Math.max(20, durations.sleep));
        return;
      }
      if (action === 'sleep') {
        start('wake_up', origin, 'Despertando después de una siesta');
        return;
      }
      if (action === 'close_blinds') {
        state.room.blindsClosed = true;
        emit('state', 'La persiana está cerrada. Puedes pedirme que la abra.', origin);
      } else if (action === 'lights_off') {
        state.room.lightsOn = false;
        emit('state', 'Luz apagada. Te sigo leyendo desde aquí.', origin);
      }
      if (activeActions.has(action)) {
        state.mood = metric(state.mood + 3, 80);
        state.curiosity = metric(state.curiosity - 8, 50);
      } else if (action === 'scratch_head' || action === 'idle2') state.curiosity = metric(state.curiosity - 5, 50);
      rest(origin);
    }

    function choose() {
      let choices;
      if (state.energy < 26) choices = [['sleep', 8, 'Me está entrando sueño. Voy a echar una siesta.'], ['sit', 2, 'Voy a sentarme un momento y recuperar energía.']];
      else choices = [
        ['motion', 2 + state.curiosity / 30, 'Voy a explorar un poquito por aquí.'],
        ['scratch_head', 1 + state.curiosity / 50, 'Mmm… se me está ocurriendo una travesura.'],
        ['cube_turn', 1.2, '¿Y si pruebo una vuelta?'],
        ['juggle', 3 + state.mood / 50, '¡A ver cuántas pelotas consigo mantener en el aire!'],
        ['bike', 2.5, 'Me apetece dar una vuelta en bici.'],
        ['bed_jump', state.energy > 55 ? 3 : 0.4, '¡La cama parece un trampolín! Voy a probar.'],
        ['stairs', 1.5 + state.curiosity / 70, 'Quiero ver qué hay arriba de esa escalera.'],
        ['idle2', state.social < 35 ? 6 : 1, '¡Eh, estoy aquí! Me apetecía saludarte.'],
        ['stretch', state.energy < 55 ? 3 : 1, 'Voy a estirarme un poco.'],
        ['sit', state.energy < 45 ? 5 : 0.6, 'Un descanso pequeño… luego sigo jugando.']
      ];
      if (state.energy >= 26) {
        for (const extra of extras.values()) {
          if (extra.travel && !destination(extra.id)) continue;
          const weight = extra.energy === 'calm' ? (state.energy < 45 ? 3 : 1.2) : (state.energy < 45 ? 0.4 : 1.8);
          choices.push([extra.id, weight, `¡Tengo una idea! ${extra.description}`]);
        }
      }
      const recent = state.memory.recentActions;
      choices = choices.map(([action, weight, text]) => {
        if (action === recent[recent.length - 1]) weight *= 0.02;
        else if (recent.includes(action)) weight *= 0.3;
        if (action === state.memory.favoriteAction) weight *= 1.5;
        return [action, weight, text];
      });
      let target = random() * choices.reduce((sum, entry) => sum + entry[1], 0);
      let choice = choices[choices.length - 1];
      for (const entry of choices) {
        target -= entry[1];
        if (target <= 0) { choice = entry; break; }
      }
      const [action, , text] = choice;
      state.memory.decisions = Math.min(1e6, state.memory.decisions + 1);
      if (action === 'sleep') beginSleep('self');
      else start(action, 'self', text);
      emit('decision', text, 'self');
    }

    function needs(dt) {
      const sleeping = state.action === 'sleep';
      const resting = state.action === 'sit' || !state.room.lightsOn || extras.get(state.action)?.energy === 'calm';
      const energyRate = sleeping ? 0.35 : resting ? 0.08 : activeActions.has(state.action) ? -0.11 : -0.035;
      state.energy = metric(state.energy + energyRate * dt, 82);
      state.social = metric(state.social - 0.035 * dt, 72);
      state.curiosity = metric(state.curiosity + (sleeping ? -0.025 : 0.035) * dt, 78);
      state.mood = metric(state.mood + (sleeping ? 0.015 : state.social < 20 ? -0.035 : -0.005) * dt, 84);
    }

    function update(delta) {
      if (state.paused || !Number.isFinite(delta) || delta <= 0) return state;
      let remaining = Math.min(delta, LIMITS.delta);
      // Un salto de pestaña nunca consume horas de vida ni una escena entera.
      while (remaining > 1e-9) {
        const toEnd = state.actionDuration > 0 ? Math.max(0, state.actionDuration - state.actionTime) : remaining;
        const step = Math.min(remaining, toEnd);
        state.time += step;
        state.actionTime += step;
        needs(step);
        remaining -= step;
        if (state.actionDuration > 0 && state.actionTime + 1e-9 >= state.actionDuration) finishAction();
        if (step === 0 && state.actionDuration === 0) break;
      }
      if (state.autonomous && state.action === 'idle' && !state.room.blindsClosed && state.room.lightsOn && state.time >= nextDecisionAt) choose();
      return state;
    }

    function reply(text, recognized, origin = 'message') {
      emit('reply', text, origin);
      return { reply: text, action: state.action, recognized };
    }

    function interact() {
      state.social = metric(state.social + 10, 72);
      state.mood = metric(state.mood + 2, 84);
      state.memory.interactions = Math.min(1e6, state.memory.interactions + 1);
    }

    function executeAction(action) {
      const asleep = state.action === 'sleep' || state.action === 'ready_sleep';
      if (asleep && !['sleep', 'wake_up', 'open_blinds', 'close_blinds', 'lights_on', 'lights_off'].includes(action)) {
        return reply('Ahora estoy durmiendo. Dime «despierta» y después jugamos.', true);
      }
      if (asleep && ['open_blinds', 'close_blinds', 'lights_on', 'lights_off'].includes(action)) {
        if (action === 'open_blinds') state.room.blindsClosed = false;
        if (action === 'close_blinds') state.room.blindsClosed = true;
        if (action === 'lights_on') state.room.lightsOn = true;
        if (action === 'lights_off') state.room.lightsOn = false;
        return reply('Hecho. Sigo durmiendo; dime «despierta» cuando quieras jugar.', true);
      }
      const extra = extras.get(action);
      if (extra) {
        if (extra.travel && !destination(action)) return reply('Ese lado llega al borde del mundo. Prueba otro cuadrado vecino.', true);
        manual(action, extra.label);
        return reply(`¡Vamos! ${extra.description}`, true);
      }
      const lines = {
        bike: ['¡Voy a pedalear!', 'Dando una vuelta en bici'],
        juggle: ['¡Mira, malabares! Espero que no se caiga ninguna.', 'Practicando malabares'],
        bed_jump: ['¡Arriba! Voy a saltar en la cama.', 'Saltando en la cama'],
        stairs: ['Voy a subir. ¡Quiero ver qué hay arriba!', 'Subiendo las escaleras'],
        close_blinds: ['Bajo la persiana entera. Puedes pedirme «abre la persiana».', 'Bajando la persiana'],
        open_blinds: ['¡Persiana abierta! Ya puedo ver todo otra vez.', 'Mirando a mi alrededor'],
        lights_off: ['Apago la luz. Cuando quieras, dime «enciende la luz».', 'Apagando la luz'],
        lights_on: ['¡Luz encendida!', 'Mirando a mi alrededor'],
        sleep: ['Me voy a dormir. Dime «despierta» cuando quieras verme en pie.', 'Preparándome para dormir'],
        wake_up: ['¡Ya estoy despierto! ¿Qué hacemos?', 'Despertando'],
        stretch: ['Uuuh… un buen estiramiento.', 'Estirándome'],
        sit: ['Me siento un momento.', 'Sentado tranquilamente'],
        scratch_head: ['Mmm… déjame pensar un momento.', 'Rascándome la cabeza'],
        idle2: ['¡Aquí va mi saludo con un pequeño baile!', 'Saludándote con alegría'],
        motion: ['Voy a curiosear un poco.', 'Explorando mi rincón'],
        cube_turn: ['¡Una vuelta y vuelvo!', 'Probando una vuelta'],
        mad: ['Grrr… ¡mi mejor cara de enfado!', 'Haciendo una pose de enfado']
      };
      const line = lines[action] || ['¡Voy a probar!', 'Probando un movimiento'];
      manual(action, line[1]);
      return reply(line[0], true);
    }

    function perform(id) {
      if (typeof id !== 'string' || !validActions.includes(id)) return reply('Esa animación no está en mi catálogo.', false);
      interact();
      return executeAction(id === 'ready_sleep' ? 'sleep' : id);
    }

    // Reacción a un mensaje ya contabilizado: ejecuta como perform, sin sumar
    // otra caricia por cada gesto de la misma respuesta.
    function enact(id) {
      if (typeof id !== 'string' || !(validActions.includes(id) || id === 'open_blinds' || id === 'lights_on')) return reply('Esa animación no está en mi catálogo.', false);
      return executeAction(id === 'ready_sleep' ? 'sleep' : id);
    }

    // Una decisión autónoma no cuenta como caricia o mensaje del usuario.
    // Conserva el cierre interno del sueño y no permite salir del cuadrado.
    function decide(id, thought, options = {}) {
      const blocked = ['ready_sleep', 'close_blinds', 'lights_off', 'open_blinds', 'lights_on'];
      if (typeof id !== 'string' || !validActions.includes(id) || blocked.includes(id) || extras.get(id)?.travel || state.paused) return false;
      const asleep = state.action === 'sleep' || state.action === 'ready_sleep';
      if (asleep && (state.actionOrigin !== 'self' || id !== 'wake_up')) return false;
      if (!asleep && state.action !== 'idle') return false;
      if (state.room.blindsClosed || !state.room.lightsOn) return false;
      const text = typeof thought === 'string' ? thought.trim().slice(0, 160) : 'Voy a probar algo.';
      state.memory.decisions = Math.min(1e6, state.memory.decisions + 1);
      if (id === 'sleep') beginSleep('self');
      else start(id, 'self', text);
      state.intent = text;
      emit('decision', text, 'self');
      return true;
    }

    function receive(input) {
      if (typeof input !== 'string' || !input.trim()) return reply('Escríbeme algo: por ejemplo, «hola» o «haz malabares».', false);
      if (input.length > LIMITS.input) return reply('Ese mensaje es un poco largo para mí. Prueba con una frase de hasta 500 caracteres.', false);
      const text = normalize(input);
      interact();
      // Una negación nunca termina ejecutando la acción que menciona.
      if (/\bno\b|\bnunca\b|\bdeja de\b|\bdejate de\b/.test(text)) {
        if (/^(no hagas nada|no te muevas|no hagas mas|deja de jugar|deja de moverte|no sigas)( por favor)?$/.test(text)) {
          state.autonomous = false;
          sleepHold = false;
          rest('message');
          return reply('Vale, me quedo tranquilo. Cuando quieras, dime «sigue jugando».', true);
        }
        const cancelled = matchAction(text);
        if (cancelled && (cancelled === state.action || (cancelled === 'sleep' && state.action === 'ready_sleep'))) {
          sleepHold = false;
          rest('message');
          return reply('Vale, lo dejo y me quedo tranquilo un momento.', true);
        }
        return reply('Entendido, no haré eso. Puedes pedirme otra cosa.', true);
      }
      if (/^(para|quieto|quieta|detente|pausa|parar|stop)( por favor)?$/.test(text)) {
        state.paused = true;
        return reply('Me quedo quieto. Dime «continúa» cuando quieras seguir.', true);
      }
      if (/\b(continua|continuar|reanuda|reanudar)\b|\bsigue jugando\b|\bjuega solo\b|\bdecide tu\b/.test(text)) {
        state.paused = false;
        state.autonomous = true;
        schedule(1.5);
        return reply('¡Sigo! Voy a buscar algo divertido que hacer.', true);
      }
      const nameMatch = input.trim().match(/^me llamo\s+(.+?)[.!]?$/iu);
      if (nameMatch) {
        const name = cleanName(nameMatch[1]);
        if (!name) return reply('¿Me dices tu nombre con letras y hasta 24 caracteres?', false);
        state.memory.userName = name;
        return reply(`¡Hola, ${name}! Yo soy Stick. Me gusta curiosear y jugar.`, true);
      }
      if (/\b(como me llamo|recuerdas mi nombre)\b/.test(text)) return reply(state.memory.userName ? `Te llamas ${state.memory.userName}.` : 'Todavía no me has dicho tu nombre. Puedes decirme «me llamo…».', true);
      if (/\b(como estas|que tal estas|como te sientes|estas bien)\b/.test(text)) {
        const energy = Math.round(state.energy), mood = Math.round(state.mood);
        const feeling = state.action === 'sleep' ? 'Estoy dormilón' : energy < 30 ? 'Tengo sueño' : mood > 65 ? 'Estoy de buen humor' : 'Estoy un poco tranquilo';
        return reply(`${feeling}: energía ${energy}/100 y ánimo ${mood}/100. ${state.curiosity > 60 ? '¡Todavía tengo ganas de explorar!' : 'Me apetece tomarme las cosas con calma.'}`, true);
      }
      const action = matchAction(text);
      if (/\bme (gusta|gustan|encanta|encantan)\b/.test(text) && action && validActions.includes(action)) {
        state.memory.favoriteAction = action;
        return reply('¡Lo recordaré! Cuando juegue por mi cuenta, lo probaré más a menudo.', true);
      }
      if (/\bestoy triste\b|\bme siento (triste|mal|solo|sola)\b/.test(text)) {
        if (state.action !== 'sleep' && state.action !== 'ready_sleep') manual('sit', 'Quedándome contigo un ratito');
        return reply('Me quedo contigo un ratito. Podemos estar tranquilos o jugar, como prefieras.', true);
      }
      if (/\b(te quiero|eres adorable|eres lindo|eres linda|que bonito|que bonita|buen chico|buen trabajo)\b/.test(text)) {
        state.mood = metric(state.mood + 8, 84);
        if (state.action !== 'sleep' && state.action !== 'ready_sleep') manual('idle2', 'Contento de estar contigo');
        return reply('¡Me has alegrado el día! Me gusta que vengas a verme.', true);
      }
      if (action) return executeAction(action);
      if (/\b(aburrido|aburrida|aburro|juguemos|jugar|divierteme)\b/.test(text)) {
        if (state.action === 'sleep' || state.action === 'ready_sleep') return reply('¡Podemos jugar cuando me despierte! Dime «despierta».', true);
        manual('juggle', 'Buscando un juego para compartir');
        return reply('¡Tengo una idea! Empiezo con unos malabares.', true);
      }
      if (/\b(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|holi)\b/.test(text)) {
        if (state.action === 'sleep' || state.action === 'ready_sleep') return reply('Zzz… Te escucho entre sueños. Si quieres jugar, dime «despierta».', true);
        manual('idle2', 'Saludándote con alegría');
        return reply(`¡Hola${state.memory.userName ? ', ' + state.memory.userName : ''}! Estaba buscando algo divertido que hacer.`, true);
      }
      if (/\b(gracias|genial|muy bien)\b/.test(text)) return reply('¡De nada! Me alegra que estés aquí.', true);
      return reply('Todavía no sé hacer eso. Prueba «haz malabares», «monta en bici», «duerme» o pregúntame «cómo estás».', false);
    }

    function touch() {
      interact();
      state.mood = metric(state.mood + 4, 84);
      if (state.action === 'sleep' || state.action === 'ready_sleep') return reply('Zzz… ¡Cosquillas! Si quieres despertarme, dímelo.', true, 'touch');
      state.paused = false;
      start('idle2', 'touch', '¡Me has hecho cosquillas!');
      return reply('¡Eh! Eso me hace cosquillas.', true, 'touch');
    }

    function setPaused(value) { state.paused = !!value; }
    function setAutonomous(value) {
      state.autonomous = !!value;
      if (state.autonomous) schedule(2);
    }
    function reset() {
      randomState = initialSeed;
      const fresh = defaultState();
      for (const key of Object.keys(state)) delete state[key];
      Object.assign(state, fresh);
      sleepHold = false;
      sleepOrigin = 'self';
      events = [];
      eventId = 0;
      nextDecisionAt = 8 + random() * 4;
      emit('state', '¡Todo listo para empezar otra vez!', 'self');
    }
    function serialize() {
      // Se sanea incluso si un consumidor alteró state directamente.
      const safe = restoreState({ version: 1, state }, validActions);
      return { version: 1, state: copy(safe) };
    }
    function snapshot() { return copy(state); }
    function takeEvents() { const pending = events; events = []; return pending; }
    return { state, update, receive, perform, enact, decide, touch, setPaused, setAutonomous, reset, serialize, snapshot, takeEvents };
  }

  return { createPet, actions: ACTIONS.slice(), limits: { ...LIMITS } };
});
