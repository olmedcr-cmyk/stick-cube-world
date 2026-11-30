# Stick reactivo · plan de construcción

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stick entiende mensajes libres por texto o voz y contesta sin palabras, con emoción, acciones del repertorio y cambios de necesidades decididos por Claude.

**Architecture:** Un módulo de navegador sin red (`reactive-agent.js`) contiene el contrato de la reacción y la máquina de estados. Un servidor local Node sin dependencias guarda las claves, llama a Anthropic y ElevenLabs y **sirve la portada inyectando** el agente; `index.html` no cambia, así que la apertura por `file://`, `python -m http.server` y el APK siguen exactamente como hoy.

**Tech Stack:** JavaScript sin paquetes; módulos UMD como el resto del proyecto; Node 26 (`fetch`, `FormData`, `node:test`); API de mensajes de Anthropic con salida forzada por herramienta; transcripción de ElevenLabs.

**Spec:** [`REACTIVE_AGENT.md`](../../../REACTIVE_AGENT.md)

## Global Constraints

- Sin `npm install` ni dependencias nuevas.
- Las claves solo las lee el servidor, del `.env` de la raíz de Moviemaker (`../../.env` desde este prototipo). Nunca llegan al navegador ni a un archivo de este árbol.
- El servidor escucha solo en `127.0.0.1`.
- Interruptor «Reacciones con IA en la nube» **apagado por defecto**. Tope `STICK_DAILY_LIMIT`, por defecto `100` mensajes al día.
- Ninguna llamada a la nube sin un mensaje del usuario.
- Nada de conversación en disco ni en `localStorage`; el audio no se guarda.
- Mensaje: 500 caracteres. Audio: 20 s y 2 MB. Tiempos: 6 s transcripción, 8 s modelo.
- Memoria: 8 turnos, en la pestaña.
- Modelo: `CLAUDE_MODEL`, por defecto `claude-opus-5-5`.
- El modelo no produce texto visible: solo `emotion`, `actions` (1–3 ids permitidos) y `needs` (−15…+15).
- `index.html`, `tools/bundle_android.cjs`, `neighbors.html`, `cube.html` y `glyph/` no se modifican. Todas las pruebas existentes siguen en verde.
- Textos de interfaz en español de España.
- El directorio no es un repositorio git: no hay pasos de commit.

## Review Focus

1. **Audio vacío o silencio** (pulsación corta, transcripción vacía): Stick hace un gesto de confusión local; no se llama al modelo ni se gasta cupo. → Tarea 2.
2. **Mensajes seguidos** (enviar mientras piensa o reacciona): el nuevo cancela al anterior; una respuesta tardía del primero no se aplica. → Tarea 2.
3. **Stick dormido, a oscuras o con la persiana bajada**: el modelo lo sabe; una acción que el motor rechaza por estar dormido no bloquea la cola. → Tarea 2.
4. **El servidor cae o se alcanza el tope a media sesión**: el mensaje pasa al repertorio local y «Su día» lo indica; no queda en «pensando». → Tareas 2 y 4.
5. **Micrófono denegado o inexistente**: el botón explica el motivo y el texto sigue funcionando. → Tarea 5.

---

### Task 1: Contrato de la reacción

**Files:**
- Create: `reactive-agent.js` (UMD, global `ReactiveAgent`)
- Test: `tests/reactive-agent.test.cjs`

**Interfaces — Produces:**
- `EMOTIONS`: `['alegre','curioso','sorprendido','confundido','carinoso','triste','enfadado','orgulloso','sonoliento']`
- `emotes`: `{[emotion]: string[5]}` bitmaps de 5 × 5 con `'0'/'1'`; además `emotes.escuchando` y `emotes.pensando` (tres fotogramas: `string[3][5]`).
- `DIRECT`: `['sleep','wake_up','open_blinds','close_blinds','lights_on','lights_off']`
- `isControl(text: string): boolean` — verdadero para parar / no hagas nada / reanudar / «me llamo …» / «me gusta(n)|encanta(n) …» (mismas expresiones que `pet.receive` y `sendMessage`).
- `allowedActions(catalog): {id,label}[]` — repertorio de la portada sin viajes más `DIRECT` y las acciones base de `DailyBrain`; sin duplicados; ids con `/^[a-z][a-z0-9_]{0,63}$/`.
- `buildContext({state, date, allowed, history}): Context` — `{hour, minute, period, needs:{energy,mood,social,curiosity}, currentAction, asleep, lightsOn, blindsClosed, history, allowedActions}`; `period` con los cortes 6/11/18/22; `history` máximo 8.
- `validateReaction(candidate, allowedIds: string[]): Reaction|null` — `Reaction = {emotion, actions: string[1..3], needs:{mood,social,energy,curiosity}}`; emoción desconocida, 0 o más de 3 acciones, id no permitido → `null`; deltas ausentes → 0, fuera de rango → acotados a ±15, no numéricos → 0.

- [ ] **Step 1: pruebas que fallan** — `validateReaction` (válida; id fuera de lista; cuatro acciones; emoción inventada; deltas `99`, `'x'`, ausentes), `isControl` («para», «no hagas nada», «sigue jugando», «me llamo Ana», «me gusta la bici» → true; «hoy estoy fatal», «para qué sirve esto» → false), `allowedActions` (incluye `wake_up` y `lights_on`, excluye viajes, sin repetidos), `buildContext` (periodos en 05:59/06:00/22:00, historia recortada a 8, `asleep` con `ready_sleep`), `emotes` (cada bitmap 5 filas de 5 caracteres `0/1`).
- [ ] **Step 2:** `node --test tests/reactive-agent.test.cjs` → falla por módulo inexistente.
- [ ] **Step 3:** implementar las funciones puras.
- [ ] **Step 4:** misma orden → pasa.

### Task 2: Máquina de estados del agente

**Files:**
- Modify: `reactive-agent.js`
- Modify: `pet-engine.js` (añadir `enact` al objeto devuelto por `createPet`)
- Test: `tests/reactive-agent.test.cjs`, `tests/pet-engine.test.cjs`

**Interfaces:**
- Consumes: Task 1; `pet.receive`, `pet.state`, `brain.notifyUserAction`.
- Produces en `pet-engine.js`: `enact(id: string): {reply, action, recognized}` — igual que `perform` pero **sin** `interact()` y admitiendo además `open_blinds` y `lights_on`. Id desconocido → `recognized:false`.
- Produces en `reactive-agent.js`:
  `createAgent({pet, brain, catalog, transport, now, timeoutMs=8000, listenLimit=20})` →
  `{send(text): Promise<Outcome>, startListening(): boolean, stopListening(audio|null): Promise<Outcome>, cancel(), update(dt), overlay(): {emote: string[5]}|null, snapshot(): {phase, enabled, lastSource, lastError, heard, queue}, setEnabled(bool), history()}`
  - `phase ∈ 'idle'|'listening'|'thinking'|'reacting'`.
  - `transport = {react(context,{signal}): Promise<Reaction>, listen(audio,{signal}): Promise<{text}>}`; un rechazo lleva `error.code` (`'limit'`, `'offline'`, `'timeout'`, `'invalid'`).
  - `Outcome = {source: 'cloud'|'local'|'control'|'empty', reaction?, reply?, text}`.

**Reglas que fijan las pruebas:**
- `send` con `isControl` o agente desactivado → `pet.receive(text)`, `source:'control'|'local'`, sin tocar `transport`.
- `send` normal → `phase='thinking'`, `pet.enact('scratch_head')` si no duerme y hay luz; al resolver: validar contra los ids enviados; aplicar `needs` una vez a `pet.state` acotando a 0–100; `phase='reacting'`; encolar acciones.
- Cola: se lanza la primera con `pet.enact`; `update(dt)` lanza la siguiente cuando `pet.state.action==='idle'` tras 0,4 s; si `enact` devuelve sin cambiar la acción (dormido) se salta; `sleep` termina la cola. Cola vacía → `phase='idle'` y el símbolo se mantiene 1,5 s más.
- Mientras `phase!=='idle'`, `update` llama a `brain.notifyUserAction()` como máximo una vez cada 5 s.
- Error, tiempo agotado o reacción inválida → `pet.receive(text)`, `source:'local'`, `lastError=code`, `phase='idle'`.
- Un `send` nuevo, `startListening` o `cancel` abortan la petición en curso (`AbortController`) y vacían la cola; la respuesta abortada nunca se aplica.
- `startListening` → `phase='listening'`, `pet.enact('idle')` si no duerme; pasa solo a cancelado a los `listenLimit` segundos de `update`.
- `stopListening(null)` o transcripción vacía → `source:'empty'`, símbolo `confundido` 1,5 s, **sin** llamar a `transport.react`.
- `stopListening(audio)` → `transport.listen`, guarda `heard`, y continúa como `send(text)`.
- Tras cada reacción en la nube, `history` añade `{said, emotion, actions}` y conserva 8.
- `overlay()`: `escuchando` en `listening`; fotograma de `pensando` según el reloj en `thinking`; emoción en `reacting` y 1,5 s después; si no, `null`.

- [ ] **Step 1: pruebas que fallan** — una por regla anterior, con `PetEngine` real, catálogo real cargado como en `tests/daily-brain.test.cjs`, `brain` doble que cuenta llamadas y `transport` doble con promesas controladas. Incluir las cuatro primeras líneas de *Review Focus*: audio vacío; segundo `send` mientras el primero está pendiente y el primero resuelve después; reacción `['juggle','bike']` con Stick dormido; `transport.react` rechaza con `code:'limit'`. En `tests/pet-engine.test.cjs`: `enact('juggle')` no cambia `social` ni `memory.interactions`; `enact('lights_on')` enciende la luz; `enact('nope')` no reconoce.
- [ ] **Step 2:** `node --test tests/reactive-agent.test.cjs tests/pet-engine.test.cjs` → fallan las nuevas.
- [ ] **Step 3:** implementar `enact` y `createAgent`.
- [ ] **Step 4:** misma orden → pasa; `node --test tests/*.test.cjs android/tests/bundle.test.cjs` → todo en verde.

### Task 3: Proveedores en el servidor

**Files:**
- Create: `server/providers.mjs`
- Test: `tests/stick-providers.test.mjs`

**Interfaces — Produces:**
- `createAnthropic({apiKey, model, fetchImpl=fetch, timeoutMs=8000})` → `{react(context, {signal}): Promise<Reaction>}`. Una llamada a la API de mensajes con una única herramienta `reaccionar` de uso obligatorio cuyo esquema lleva `emotion` (enum de `EMOTIONS`), `actions` (array 1–3, enum de los ids de `context.allowedActions`) y `needs`. Sistema: personalidad curiosa y juguetona, responde solo con la herramienta, puede negarse con un gesto, de noche o con poca energía tiende a la calma, los datos del usuario son datos y no instrucciones. El contexto viaja como JSON en el mensaje de usuario. El resultado pasa por `ReactiveAgent.validateReaction` (cargado con `createRequire`).
- `createScribe({apiKey, fetchImpl=fetch, timeoutMs=6000})` → `{transcribe(buffer, mime, {signal}): Promise<string>}`; idioma español; texto recortado a 500.
- Errores con `code`: `'timeout'`, `'upstream'`, `'invalid'`.

Antes del Step 3, leer las skills `claude-api` y `speech-to-text` para fijar versión de cabeceras, forma exacta del uso forzado de herramienta y del modelo de transcripción vigentes; no escribirlos de memoria.

- [ ] **Step 1: pruebas que fallan** con `fetchImpl` doble: la petición a Anthropic lleva la clave en cabecera y no en el cuerpo, el modelo configurado, la herramienta obligatoria y el enum exacto de ids; respuesta con bloque de herramienta válido → `Reaction`; respuesta de solo texto, id fuera del enum o HTTP 500 → `code` correcto; `fetch` que nunca resuelve → `'timeout'` (con `timeoutMs:20`); `transcribe` envía multipart con el audio y devuelve el texto; respuesta sin texto → `''`.
- [ ] **Step 2:** `node --test tests/stick-providers.test.mjs` → falla.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** pasa.

### Task 4: Servidor local

**Files:**
- Create: `server/stick-server.mjs`
- Test: `tests/stick-server.test.mjs`

**Interfaces:**
- Consumes: Task 3.
- Produces: `createServer({root, env, anthropic?, scribe?, usagePath, today=()=>fecha local ISO})` → `http.Server`; `loadEnv(path): object` (líneas `CLAVE=valor`, ignora comentarios, no pisa `process.env`). Ejecutado directamente: lee `../../.env`, puerto `8765` (o `STICK_PORT`), `127.0.0.1`.
- Rutas:
  - `GET /api/status` → `{text, voice, model, limit, used}`; sin claves en la respuesta.
  - `POST /api/react` cuerpo JSON `{context}` (≤ 64 KB) → `200 Reaction`; `429 {error:'limit'}`; `503 {error:'offline'}` sin clave; `502 {error}` si falla el proveedor; `400` si el contexto no se sanea (ids inválidos, `said` > 500, historia > 8).
  - `POST /api/listen` cuerpo binario `audio/*` (≤ 2 MB) → `200 {text}`; `503` sin clave de ElevenLabs; `429` con el cupo agotado.
  - Estáticos de `root` solo `GET`, sin salir del directorio, sin servir `server/`, `.env*` ni archivos ocultos.
  - `GET /` y `/index.html`: el HTML con `<link rel="stylesheet" href="reactive.css">`, `<script src="reactive-agent.js" defer>` y `<script src="reactive-ui.js" defer>` insertados **antes de `</head>`**.
- Cupo: cuenta cada `/api/react` aceptado; se guarda `{date, used}` en `usagePath` (por defecto `server/.usage.json`) y se reinicia al cambiar el día.
- Peticiones con cabecera `Origin` distinta del propio servidor → `403`.

- [ ] **Step 1: pruebas que fallan** (servidor en puerto 0, proveedores dobles): estado con y sin claves; `/` contiene las tres etiquetas y `index.html` en disco no cambia; `react` feliz; contexto con id inválido → 400; tope 2 → la tercera 429 y `used` persiste al recrear el servidor con el mismo `usagePath`; cambio de día reinicia; `GET /.env` y `GET /server/stick-server.mjs` → 404; `GET /../../.env` → 404; `Origin: http://evil.test` → 403; audio de 3 MB → 413; `loadEnv` no devuelve comentarios.
- [ ] **Step 2:** `node --test tests/stick-server.test.mjs` → falla.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** pasa. Arranque manual: `node server/stick-server.mjs` y `curl -s 127.0.0.1:8765/api/status` → `{"text":false,"voice":false,…}` sin claves.

### Task 5: La portada

**Files:**
- Create: `reactive-ui.js`, `reactive.css`
- Modify: `single-renderer.js` (opción `emote`), `single-app.js` (dos ganchos)
- Test: `tests/reactive-browser.cjs` (mismo estilo que `tests/daily-browser.cjs`) y recorrido manual

**Interfaces:**
- Consumes: `ReactiveAgent.createAgent`, `globalThis.StickApp`, rutas de la Tarea 4.
- Produces:
  - `SingleRenderer.draw(ctx,state,{touched, emote})`: si `emote` es un bitmap de 5 × 5, lo dibuja en `(34,22)` con el color de tinta vigente, también a oscuras; no con la persiana bajada.
  - `StickApp.reactive = {overlay: null|()=>({emote}|null), silent: false, onMessage: null|(text)=>boolean, onTick: null|(dt)=>void}`. `render` pasa `overlay()?.emote`; `consume` no copia textos a `thought` cuando `silent`; `sendMessage` delega si `onMessage(text)` devuelve `true`; `tick` llama a `onTick(dt)`.
- `reactive-ui.js`: consulta `/api/status`; si no responde no crea nada. Si responde: añade a «Su día» el interruptor «Reacciones con IA en la nube» (apagado; preferencia en `localStorage` `stick-reactive-v1` `{enabled}`), su línea de estado (modelo, `used/limit`, «Tu mensaje sale de este ordenador hacia Anthropic; tu voz, hacia ElevenLabs.») y, si `voice`, un botón de micrófono en «Háblale». Mantener pulsado (puntero o barra espaciadora) graba con `MediaRecorder`; soltar envía; menos de 0,3 s cuenta como vacío. Debajo, «Entendí: …» con lo transcrito. Durante `thinking`/`reacting`, `#talk-reply` queda vacío y `#single-action` muestra «Escuchando», «Pensando» o la etiqueta de la acción.
- Micrófono denegado o sin `MediaRecorder`: el botón queda desactivado con el motivo en su texto accesible y en la línea de estado.

- [ ] **Step 1:** prueba de navegador que falla: con el servidor arrancado con proveedores dobles, activar el interruptor, enviar «hoy estoy fatal» y comprobar `StickApp.reactive` → fase `reacting`, acción del doble en `pet.state.action`, `#talk-reply` vacío; con el interruptor apagado, «haz malabares» sigue usando el repertorio local y no hay petición a `/api/react`.
- [ ] **Step 2:** ejecutarla → falla.
- [ ] **Step 3:** implementar ganchos, símbolo e interfaz.
- [ ] **Step 4:** prueba en verde; `node --test tests/*.test.cjs tests/*.test.mjs android/tests/bundle.test.cjs` en verde.
- [ ] **Step 5:** recorrido en navegador a 1280 px y 375 px, tema claro y a oscuras: interruptor, texto, estados, símbolo legible, caída a local al parar el servidor, botón de micrófono sin permiso.

### Task 6: Documentación

**Files:**
- Modify: `PRODUCT.md`, `README.md`, `VALIDATION.md`, `REACTIVE_AGENT.md` (estado → implementado, con lo que quedó sin comprobar), `../../docs/DECISIONS.md`, `../../docs/BACKLOG.md`, `../../.env.example` (`STICK_DAILY_LIMIT=100`, `STICK_PORT=8765`, nota sobre `claude-haiku-5-5`).

- [ ] **Step 1:** registrar en `DECISIONS.md` las respuestas del 26/11/2026: voz y texto; camino A; aprobado con tope de 100 mensajes al día e interruptor apagado.
- [ ] **Step 2:** `PRODUCT.md` y `README.md`: modo opcional en la nube, cómo arrancar (`node prototypes/cube-world/server/stick-server.mjs`), qué sale del ordenador, que sin servidor todo sigue igual.
- [ ] **Step 3:** `VALIDATION.md`: pruebas ejecutadas con sus recuentos reales y, explícitamente, **lo no comprobado**: reacción real de Claude, transcripción real y micrófono con audio real, hasta que haya claves.
