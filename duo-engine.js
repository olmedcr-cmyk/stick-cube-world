/* Dos vecinos, dos estados propios y una sola escena compartida cada vez.
   Motor local determinista: sin DOM, red, reloj real ni mensajes persistidos. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DuoEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFINITIONS = {
    greet: { label: 'Saludarse', play: 3.2, goals: [46, 82], text: '¡Hola, vecino! Nos acercamos a saludarnos.' },
    visit: { label: 'Visitar al vecino', play: 5.6, text: 'Voy a visitar a mi vecino y después vuelvo a casa.' },
    ball: { label: 'Pasarse la pelota', play: 7.2, goals: [46, 82], text: '¡Pásamela! Vamos a jugar con la misma pelota.' },
    high_five: { label: 'Chocar las manos', play: 2.4, goals: [56, 72], text: '¡Choca esos cinco!' },
    tug: { label: 'Tirar de la cuerda', play: 6.4, goals: [46, 82], text: 'Una cuerda, dos extremos… ¡a tirar!' },
    help: { label: 'Ayudarse', play: 5.6, goals: [53, 75], text: 'Entre los dos es más fácil. Vamos a levantar esta caja.' },
    gift: { label: 'Compartir un regalo', play: 4.8, goals: [53, 75], text: 'Tengo un pequeño regalo para mi vecino.' },
    dance: { label: 'Bailar juntos', play: 6.4, goals: [46, 82], text: 'Tú das un paso y yo te sigo. ¡Baile de vecinos!' }
  };
  const HOMES = [24, 104];
  const IDS = ['stick', 'pip'];
  const NAMES = ['Stick', 'Pip'];
  const PERSONALITIES = ['Curiosa y juguetona', 'Tranquilo e ingenioso'];
  const LIMITS = { delta: 0.25, input: 500, events: 48 };
  const finite = (value, fallback) => Number.isFinite(value) ? value : fallback;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const metric = (value, fallback) => clamp(finite(value, fallback), 0, 100);
  const copy = value => JSON.parse(JSON.stringify(value));
  const normalize = value => value.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const validKind = value => typeof value === 'string' && Object.prototype.hasOwnProperty.call(DEFINITIONS, value);

  function initialState(saved) {
    const state = {
      time: 0, paused: false, autonomous: true, connected: true, selected: 0,
      actors: IDS.map((id, index) => ({ id, name: NAMES[index], home: index, room: index, x: HOMES[index] })),
      interaction: null, relationship: { affinity: 20, sharedCount: 0, lastInteraction: null }
    };
    if (!saved || typeof saved !== 'object' || saved.version !== 1 || !saved.state || typeof saved.state !== 'object') return state;
    const source = saved.state;
    state.time = clamp(finite(source.time, 0), 0, 1e7);
    if (typeof source.connected === 'boolean') state.connected = source.connected;
    if (typeof source.autonomous === 'boolean') state.autonomous = source.autonomous;
    if (source.selected === 0 || source.selected === 1) state.selected = source.selected;
    if (source.relationship && typeof source.relationship === 'object') {
      state.relationship.affinity = metric(source.relationship.affinity, 20);
      state.relationship.sharedCount = Math.floor(clamp(finite(source.relationship.sharedCount, 0), 0, 1e6));
      if (validKind(source.relationship.lastInteraction)) state.relationship.lastInteraction = source.relationship.lastInteraction;
    }
    // Nunca restauramos un objeto compartido o un personaje a mitad de un cruce.
    return state;
  }

  function jointIntent(text) {
    if (/\b(choca|choquen|chocad|chocar)\b.*\b(manos|cinco|cincoo)\b|\bchoca esos cinco\b|\bhigh five\b/.test(text)) return 'high_five';
    if (/\b(visita|visitar|visiten|visitalo|visitala|vecino|vecina)\b/.test(text) && !/\b(saluda|saluden)\b/.test(text)) return 'visit';
    if (/\b(pasense|pasad|pasen|pasale|pasa|pasar|compartan|compartir|jueguen|jugad|jugar)\b.*\b(pelota|balon)\b|\bpelota (juntos|entre)\b/.test(text)) return 'ball';
    if (/\b(saludense|saludarse|saludaos|saluden|saludad)\b|\bsaluda (a )?(pip|stick|tu vecino|al vecino)\b/.test(text)) return 'greet';
    if (/\b(tira|tiren|tirad|tirar|tiren)\b.*\bcuerda\b|\btira y afloja\b/.test(text)) return 'tug';
    if (/\b(ayudalo|ayudala|ayudense|ayudaros|ayudarse|ayudaos|ayuden)\b|\bayuda (a )?(pip|stick|tu vecino|al vecino)\b|\b(levanten|muevan)\b.*\bcaja\b/.test(text)) return 'help';
    if (/\b(regalale|regalen|regalaos|regalar|regalo)\b|\bcomparte algo\b/.test(text)) return 'gift';
    if (/\b(bailen|bailad|bailar|baila)\b.*\b(juntos|ambos|pip|stick|dos)\b|\bbaile (de vecinos|juntos)\b/.test(text)) return 'dance';
    return null;
  }

  function createDuo(options = {}) {
    if (!Array.isArray(options.pets) || options.pets.length !== 2 || options.pets[0] === options.pets[1] || options.pets[0]?.state === options.pets[1]?.state || options.pets.some(pet => !pet || !pet.state || ['update', 'receive', 'perform', 'takeEvents', 'setPaused', 'setAutonomous', 'touch', 'reset', 'snapshot'].some(method => typeof pet[method] !== 'function'))) {
      throw new TypeError('createDuo necesita dos instancias diferentes de PetEngine.');
    }
    const pets = options.pets.slice();
    const initialSeed = (finite(options.seed, 2026) >>> 0) || 2026;
    let randomState = initialSeed;
    const state = initialState(options.savedState);
    let events = [];
    let eventId = 0;
    let nextJointAt = state.time + 12 + random() * 8;
    setIdentities();
    pets.forEach(pet => pet.setAutonomous(state.autonomous));

    function random() {
      randomState ^= randomState << 13;
      randomState ^= randomState >>> 17;
      randomState ^= randomState << 5;
      return (randomState >>> 0) / 4294967296;
    }
    function setIdentities() {
      pets.forEach((pet, index) => {
        pet.state.name = NAMES[index];
        pet.state.personality = PERSONALITIES[index];
      });
    }
    function actorIndex(value, fallback = state.selected) {
      if (value === 0 || value === 1) return value;
      if (typeof value === 'string') {
        const index = IDS.indexOf(value.toLowerCase());
        if (index !== -1) return index;
      }
      return fallback;
    }
    function emit(type, text, speaker = 'Ambos', origin = 'message') {
      const event = { id: ++eventId, type, text, speaker, origin };
      events.push(event);
      if (events.length > LIMITS.events) events.splice(0, events.length - LIMITS.events);
      return event;
    }
    function reply(text, recognized = true, speaker = 'Ambos') {
      emit('reply', text, speaker);
      return { reply: text, recognized, speaker, action: state.interaction?.kind || null };
    }
    function collectPetEvents() {
      pets.forEach((pet, index) => {
        for (const event of pet.takeEvents()) {
          emit(event.type, petReplyText(event.text, index), NAMES[index], event.origin);
        }
      });
    }
    function petReplyText(text, index) {
      return index === 1 ? text.replace('Yo soy Stick. Me gusta curiosear y jugar.', 'Yo soy Pip. Me gusta pensar y hacer cosas con calma.') : text;
    }
    function resumeAfterAction(indices) {
      if (state.paused && indices.some(index => !pets[index].state.paused)) setPaused(false);
    }
    function schedule() { nextJointAt = state.time + 12 + random() * 8; }
    function home() {
      state.actors.forEach((actor, index) => { actor.x = HOMES[index]; actor.room = index; });
    }
    function settle(pet, origin) {
      // Estado público; no usamos una orden que altere autonomía, memoria o sueño.
      Object.assign(pet.state, { action: 'idle', actionTime: 0, actionDuration: 0, actionOrigin: origin, intent: 'Mirando a mi vecino', journey: null });
    }
    function cancelInteraction() {
      const cancelled = state.interaction !== null;
      state.interaction = null;
      home();
      schedule();
      return cancelled;
    }
    function blockedReason(automatic) {
      if (!state.connected) return 'Los cuadrados están separados. Júntalos para que podamos jugar entre nosotros.';
      for (let index = 0; index < pets.length; index++) {
        const pet = pets[index].state;
        if (pet.action === 'sleep' || pet.action === 'ready_sleep') return `${NAMES[index]} está durmiendo. Primero dile «${NAMES[index]}, despierta».`;
        if (pet.room.blindsClosed || !pet.room.lightsOn) return `${NAMES[index]} tiene su habitación cerrada u oscura. Abre su persiana y enciende la luz para jugar juntos.`;
        if (automatic && (pet.action !== 'idle' || pet.paused || !pet.autonomous || pet.energy < 25)) return 'Ahora cada uno está ocupado con sus cosas.';
      }
      return null;
    }
    function interact(kind, initiator = state.selected, origin = 'message') {
      if (!validKind(kind)) return reply('Todavía no conocemos ese juego. Prueba pasarnos la pelota o saludarnos.', false);
      const automatic = origin === 'self';
      const blocked = blockedReason(automatic);
      if (blocked) return automatic ? { recognized: true, reply: '', blocked: true } : reply(blocked);
      cancelInteraction();
      const index = actorIndex(initiator);
      const definition = DEFINITIONS[kind];
      const travelDuration = kind === 'visit' ? 3 : 2.4;
      const goals = kind === 'visit' ? (index === 0 ? [90, 112] : [16, 38]) : definition.goals.slice();
      if (!automatic) setPaused(false);
      pets.forEach(pet => settle(pet, origin));
      state.interaction = {
        kind, phase: 'approach', time: 0, duration: travelDuration,
        elapsed: 0, progress: 0, initiator: index, origin,
        playDuration: definition.play, travelDuration,
        totalDuration: travelDuration * 2 + definition.play,
        startPositions: HOMES.slice(), goalPositions: goals
      };
      emit(automatic ? 'decision' : 'reply', definition.text, NAMES[index], origin);
      return { reply: definition.text, recognized: true, speaker: NAMES[index], action: kind };
    }
    function completeInteraction() {
      const interaction = state.interaction;
      if (!interaction) return;
      const energetic = ['ball', 'tug', 'dance'].includes(interaction.kind);
      pets.forEach(pet => {
        pet.state.energy = metric(pet.state.energy - (energetic ? 2 : 0.5), 82);
        pet.state.social = metric(pet.state.social + 12, 72);
        pet.state.mood = metric(pet.state.mood + 5, 84);
        pet.state.curiosity = metric(pet.state.curiosity - 5, 78);
      });
      state.relationship.affinity = metric(state.relationship.affinity + 4, 20);
      state.relationship.sharedCount = Math.min(1e6, state.relationship.sharedCount + 1);
      state.relationship.lastInteraction = interaction.kind;
      const origin = interaction.origin;
      cancelInteraction();
      emit('state', '¡Buen equipo! Cada uno vuelve a su rincón.', 'Ambos', origin);
    }
    function positionActors() {
      const interaction = state.interaction;
      if (!interaction) return;
      const fraction = clamp(interaction.time / interaction.duration, 0, 1);
      interaction.progress = fraction;
      const longest = Math.max(...interaction.goalPositions.map((goal,index)=>Math.abs(goal-HOMES[index])),1);
      state.actors.forEach((actor, index) => {
        const goal = interaction.goalPositions[index];
        // Comparten velocidad, no duración de marcha: quien recorre menos
        // distancia apoya los pies y espera a que llegue el otro.
        const distance=Math.abs(goal-HOMES[index]);
        const progress=distance>0?Math.min(1,fraction*longest/distance):1;
        actor.x = interaction.phase === 'approach' ? HOMES[index] + (goal - HOMES[index]) * progress : interaction.phase === 'return' ? goal + (HOMES[index] - goal) * progress : goal;
        actor.room = actor.x >= 64 ? 1 : 0;
      });
    }
    function advanceInteraction(dt) {
      let remaining = dt;
      while (state.interaction && remaining > 1e-9) {
        const interaction = state.interaction;
        const step = Math.min(remaining, Math.max(0, interaction.duration - interaction.time));
        interaction.time += step;
        interaction.elapsed += step;
        remaining -= step;
        positionActors();
        if (interaction.time + 1e-9 < interaction.duration) break;
        if (interaction.phase === 'return') completeInteraction();
        else {
          interaction.phase = interaction.phase === 'approach' ? 'play' : 'return';
          interaction.duration = interaction.phase === 'play' ? interaction.playDuration : interaction.travelDuration;
          interaction.time = 0;
          interaction.progress = 0;
          positionActors();
        }
      }
    }
    function update(delta, updateOptions = {}) {
      if (state.paused || !Number.isFinite(delta) || delta <= 0) return state;
      const dt = Math.min(delta, LIMITS.delta);
      state.time = Math.min(1e7, state.time + dt);
      if (state.interaction) advanceInteraction(dt);
      else {
        pets.forEach(pet => pet.update(dt));
        if (updateOptions.allowSocial !== false && state.autonomous && state.connected && state.time >= nextJointAt) {
          if (blockedReason(true)) nextJointAt = state.time + 2;
          else {
            const social = pets.reduce((sum, pet) => sum + pet.state.social, 0) / 2;
            const chance = clamp(0.45 + state.relationship.affinity * 0.003 + (100 - social) * 0.003, 0.3, 0.95);
            if (random() < chance) {
              const choices = Object.keys(DEFINITIONS).filter(kind => kind !== state.relationship.lastInteraction);
              interact(choices[Math.floor(random() * choices.length)], Math.floor(random() * 2), 'self');
            } else schedule();
          }
        }
      }
      collectPetEvents();
      return state;
    }
    function receive(input, target = 'both') {
      if (typeof input !== 'string' || !input.trim()) return reply('Escríbenos algo, por ejemplo «pásense la pelota».', false);
      if (input.length > LIMITS.input) return reply('Prueba con una frase de hasta 500 caracteres.', false);
      let message = input.trim();
      const prefix = message.match(/^(stick|pip)\b\s*[:,]?\s*/i);
      if (prefix) { target = prefix[1].toLowerCase(); message = message.slice(prefix[0].length); }
      const text = normalize(message);
      const initiator = target === 'both' ? state.selected : actorIndex(target);
      const kind = jointIntent(text);
      if (target === 'both' && /^(no hagas nada|no hagan nada|no te muevas|no se muevan|no os movais|dejen de jugar|no sigan)( por favor)?$/.test(text)) {
        cancelInteraction();
        setAutonomous(false);
        return reply('Nos quedamos tranquilos. Dinos «continúen» cuando quieras seguir.');
      }
      if (/\bno\b|\bnunca\b|\bdeja de\b|\bdejen de\b/.test(text) && (kind || /\b(juntos|entre ustedes|entre vosotros)\b/.test(text))) {
        if (state.interaction && (!kind || state.interaction.kind === kind)) cancelInteraction();
        return reply('Entendido. Dejamos ese juego y puedes pedirnos otra cosa.');
      }
      if (target === 'both' && /^(para|paren|quietos|detenganse|pausa|stop)( por favor)?$/.test(text)) {
        setPaused(true);
        return reply('Nos quedamos quietos. Dinos «continúen» para seguir.');
      }
      if (target === 'both' && /^(continua|continuen|reanuda|reanuden|seguid|sigan|sigue jugando|sigan jugando)( por favor)?$/.test(text)) {
        setPaused(false);
        setAutonomous(true);
        return reply('¡Seguimos!');
      }
      if (/^(separa|separar|desconecta|desconectar)( los)? (cubos|cuadrados)$/.test(text)) { setConnected(false); return reply('Cada uno se queda en su cuadrado.'); }
      if (/^(junta|juntar|conecta|conectar|une|unir)( los)? (cubos|cuadrados)$/.test(text)) { setConnected(true); return reply('¡Vecinos otra vez! Ya podemos compartir juegos.'); }
      if (/^(vuelvan|volved|regresen|vuelve|volver|regresa)( a)?( sus| tu)?( casas| casa| rincones| rincon)$/.test(text)) { goHome(); return reply('Cada uno vuelve a su casa.'); }
      if (kind) return interact(kind, initiator);
      cancelInteraction();
      const indices = target === 'both' ? [0, 1] : [actorIndex(target)];
      const results = indices.map(index => {
        const result = pets[index].receive(message);
        return { ...result, reply: petReplyText(result.reply, index), speaker: NAMES[index] };
      });
      resumeAfterAction(indices);
      collectPetEvents();
      return { recognized: results.some(result => result.recognized), replies: results, reply: results.map(result => result.reply).join('\n'), speaker: indices.length === 2 ? 'Ambos' : NAMES[indices[0]], action: null };
    }
    function perform(action, target = state.selected) {
      cancelInteraction();
      const indices = target === 'both' ? [0, 1] : [actorIndex(target)];
      const results = indices.map(index => ({ ...pets[index].perform(action), speaker: NAMES[index] }));
      resumeAfterAction(indices);
      collectPetEvents();
      return { recognized: results.some(result => result.recognized), replies: results, reply: results.map(result => result.reply).join('\n'), speaker: indices.length === 2 ? 'Ambos' : NAMES[indices[0]], action: action };
    }
    function select(value) {
      const index = actorIndex(value, -1);
      if (index === -1) return false;
      state.selected = index;
      return true;
    }
    function setConnected(value) {
      state.connected = !!value;
      cancelInteraction();
    }
    function setPaused(value) {
      state.paused = !!value;
      pets.forEach(pet => pet.setPaused(state.paused));
    }
    function setAutonomous(value) {
      state.autonomous = !!value;
      pets.forEach(pet => pet.setAutonomous(state.autonomous));
      schedule();
    }
    function touch(value = state.selected) {
      const index = actorIndex(value);
      cancelInteraction();
      const result = pets[index].touch();
      resumeAfterAction([index]);
      collectPetEvents();
      return { ...result, speaker: NAMES[index] };
    }
    function goHome() { cancelInteraction(); }
    function takeEvents() {
      collectPetEvents();
      const pending = events;
      events = [];
      return pending;
    }
    function serialize() {
      // Los estados propios se guardan por separado con PetEngine.serialize().
      return { version: 1, state: copy(initialState({ version: 1, state })) };
    }
    function snapshot() { return { ...copy(state), petStates: pets.map(pet => pet.snapshot()) }; }
    function reset() {
      randomState = initialSeed;
      Object.keys(state).forEach(key => delete state[key]);
      Object.assign(state, initialState());
      pets.forEach(pet => { pet.reset(); pet.takeEvents(); });
      setIdentities();
      events = [];
      eventId = 0;
      schedule();
      emit('state', 'Stick y Pip están listos para conocerse.', 'Ambos', 'self');
    }
    return { state, pets, update, receive, perform, interact, select, setConnected, setPaused, setAutonomous, touch, goHome, takeEvents, serialize, snapshot, reset };
  }

  return { createDuo, interactions: copy(DEFINITIONS), limits: { ...LIMITS } };
});
