# Stick · mascota virtual de píxeles con IA que reacciona sin hablar

**Stick** es un monigote de 48 × 48 píxeles que vive dentro de un pequeño juguete digital. Hace su vida según la hora, se cansa, juega, se duerme y se despierta. Y, si le hablas o le escribes, **te entiende y te contesta sin una sola palabra**: con un gesto, una actividad y un cambio de ánimo, decididos por un modelo de lenguaje.

Es un prototipo de **mascota virtual con inteligencia artificial**, a medio camino entre un Tamagotchi, el juguete LCD *Cube World* de Radica (2005) y un agente conversacional moderno. Está hecho con **JavaScript sin dependencias**, usa **Claude** (Anthropic) para decidir cómo reacciona, **ElevenLabs** para transcribir tu voz y se publica como **Cloudflare Worker**.

**[Pruébalo en directo → stick.olmedcr.workers.dev](https://stick.olmedcr.workers.dev)**

![Stick dentro de su juguete: carcasa naranja, bisel negro, pantalla verde de 48 por 48 píxeles con un monigote de pie, tres botones redondos negros y una barra para escribirle debajo.](docs/img/stick-juguete.png)

[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-black)](LICENSE)
[![Demo en Cloudflare Workers](https://img.shields.io/badge/demo-Cloudflare%20Workers-f2562b)](https://stick.olmedcr.workers.dev)
[![Sin dependencias](https://img.shields.io/badge/dependencias-0-5b7350)](package.json)
[![Node 22+](https://img.shields.io/badge/node-22%2B-303b32)](package.json)
[![238 pruebas](https://img.shields.io/badge/pruebas-238-5b7350)](VALIDATION.md)

---

## Índice

1. [La idea](#la-idea)
2. [Qué hace Stick](#qué-hace-stick)
3. [Cómo funciona, de un vistazo](#cómo-funciona-de-un-vistazo)
4. [Un día en la vida de Stick](#un-día-en-la-vida-de-stick)
5. [Hablarle: el agente que no habla](#hablarle-el-agente-que-no-habla)
6. [Los estados del agente](#los-estados-del-agente)
7. [Un mensaje de voz, paso a paso](#un-mensaje-de-voz-paso-a-paso)
8. [Ponerlo en marcha](#ponerlo-en-marcha)
9. [Privacidad, costes y límites](#privacidad-costes-y-límites)
10. [Mapa del repositorio](#mapa-del-repositorio)
11. [Pruebas](#pruebas)
12. [Preguntas frecuentes](#preguntas-frecuentes)
13. [Créditos, procedencia y licencia](#créditos-procedencia-y-licencia)
14. [In English](#in-english)

---

## La idea

A mediados de los 2000, Radica vendió *Cube World*: unos cubos de plástico con una pantalla LCD diminuta en la que vivía un monigote. No hablaba. Hacía cosas: comía, dormía, jugaba, se aburría, visitaba al cubo de al lado. Te comunicabas con él agitando el cubo o pulsando un botón, y él respondía con el cuerpo.

Este proyecto parte de esa idea y le hace una pregunta actual: **¿qué pasa si ese monigote pudiera entender lo que le dices, pero siguiera sin hablar?**

La respuesta es Stick. Le cuentas que has tenido un día horrible y se sienta a tu lado con un corazón sobre la cabeza. Le preguntas si le apetece música y se pone a pinchar. Le pides que se duerma y apaga la luz. No hay respuestas de texto ni voz sintética: el modelo de lenguaje elige entre su repertorio de más de cien animaciones, y eso es todo lo que Stick tiene para expresarse.

Esa restricción es el diseño. Un agente que solo puede **reaccionar** se siente más como un ser vivo y menos como un chatbot.

## Qué hace Stick

- **Vive solo.** Tiene energía, ánimo, compañía y curiosidad. Por la mañana se estira, a mediodía juega, por la tarde se calma y de noche duerme. Con poca energía, descansa.
- **Tiene un repertorio amplio.** Bici, malabares, saltar en la cama, persiana, luz, boxeo, DJ, batería, yoga, bocata, limpiar el cristal, xilófono… Son 103 actividades en su cuadrado, 19 de ellas diseñadas para usar las paredes, el suelo y el techo.
- **Te entiende por texto o por voz.** Escribe en la barra o toca el micrófono. Con el micrófono encendido, detecta solo cuándo empiezas y terminas de hablar.
- **Contesta sin palabras.** Cada respuesta es una **emoción** (un símbolo de 5 × 5 píxeles junto a su cabeza), de **una a tres acciones** de su repertorio y pequeños **cambios de necesidades**.
- **Recuerda lo que hablasteis**, ocho turnos, mientras la pestaña esté abierta. No guarda la conversación.
- **Funciona sin IA.** Sin conexión, sin claves o al agotar el cupo diario, contesta con su repertorio local de frases reconocidas y sigue con su rutina.
- **Parece un juguete.** Carcasa de color, bisel negro, tres botones y una barra corta. Nada más en pantalla.

## Cómo funciona, de un vistazo

Todo lo que ves ocurre en tu navegador: el dibujo, la rutina diaria, las necesidades y la máquina de estados del agente. El servidor solo hace tres cosas: guardar las claves, contar el cupo diario y hablar con Claude y ElevenLabs.

```mermaid
flowchart LR
  subgraph Navegador["🖥️ Navegador · la portada"]
    direction TB
    UI["Juguete<br/>3 botones + barra de texto y voz"]
    Motor["Motor de la mascota<br/><code>pet-engine.js</code>"]
    Rutina["Rutina diaria<br/><code>daily-brain.js</code>"]
    Agente["Agente reactivo<br/><code>reactive-agent.js</code>"]
    Dibujo["Dibujo 48 × 48<br/><code>single-renderer.js</code>"]
    UI --> Agente
    Agente --> Motor
    Rutina --> Motor
    Motor --> Dibujo
  end

  subgraph Servidor["☁️ Cloudflare Worker · o servidor local"]
    direction TB
    API["Rutas <code>/api/*</code>"]
    Cupo[("Cupo diario<br/>Durable Object")]
    API --- Cupo
  end

  Claude["🧠 Claude<br/>Anthropic"]
  Scribe["🎙️ Scribe<br/>ElevenLabs"]
  Ollama["💻 Ollama local<br/>opcional"]

  Agente -- "texto + contexto" --> API
  UI -- "audio de una frase" --> API
  API -- "elige la reacción" --> Claude
  API -- "transcribe" --> Scribe
  Rutina -. "solo en local" .-> Ollama
```

Las piezas, de dentro afuera:

| Capa | Archivo | Qué hace |
| --- | --- | --- |
| Motor | [`pet-engine.js`](pet-engine.js) | Estado de Stick: acción en curso, necesidades, cuarto (luz y persiana), memoria corta. Ejecuta acciones validadas. |
| Rutina | [`daily-brain.js`](daily-brain.js) | Decide qué hace Stick por su cuenta según la hora y sus necesidades. Puede pedir consejo a un modelo local. |
| Agente | [`reactive-agent.js`](reactive-agent.js) | Contrato de la reacción, máquina de estados y detector de voz. No toca la red ni el DOM. |
| Interfaz | [`reactive-ui.js`](reactive-ui.js) | Interruptor, micrófono abierto, avisos. Se inyecta solo cuando hay servidor. |
| Dibujo | [`single-renderer.js`](single-renderer.js) | Pinta el cuadrado de 48 × 48 y el símbolo de emoción. |
| Servidor local | [`server/stick-server.mjs`](server/stick-server.mjs) | Node sin dependencias para desarrollo en tu ordenador. |
| Worker | [`worker/index.mjs`](worker/index.mjs) | La misma API sobre Cloudflare Workers, con el cupo en un Durable Object. |

La explicación pieza por pieza, con un diagrama para cada una, está en **[docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)**.

## Un día en la vida de Stick

Sin que nadie le hable, Stick sigue la hora local de tu navegador. Cada pocos segundos, si está libre, la rutina elige una actividad. Las probabilidades cambian según el momento del día y cómo se encuentra.

```mermaid
flowchart LR
  M["🌅 Mañana<br/>06:00–10:59<br/>estirarse, explorar,<br/>lavarse la cara"]
  D["☀️ Día<br/>11:00–17:59<br/>bici, malabares,<br/>juegos activos"]
  T["🌇 Tarde<br/>18:00–21:59<br/>leer, sentarse,<br/>actividades tranquilas"]
  N["🌙 Noche<br/>22:00–05:59<br/>dormir"]
  M --> D --> T --> N --> M
```

Dos reglas mandan sobre el reloj:

- **Si tiene poca energía** (menos de 26 sobre 100), solo descansa: dormir, sentarse, estirarse o leer.
- **Si se lo pides**, la orden manda. Si lo despiertas de noche, la rutina le da un minuto de margen antes de volver a acostarlo.

Pausar congela todo. Una pestaña oculta no envejece a Stick ni le gasta energía: al volver, sigue donde estaba.

## Hablarle: el agente que no habla

Cuando le escribes o le hablas con las reacciones encendidas, tu mensaje se convierte en una **pregunta cerrada** para Claude: *«esto es lo que te han dicho, esta es tu situación, estas son las cosas que puedes hacer; elige»*.

Claude no puede escribir texto libre. Su respuesta se fuerza a un esquema JSON con tres campos:

```json
{
  "emotion": "carinoso",
  "actions": ["sit"],
  "needs": { "mood": 6, "social": 10, "energy": 0, "curiosity": 0 }
}
```

| Campo | Valores posibles | Qué se ve |
| --- | --- | --- |
| `emotion` | alegre, curioso, sorprendido, confundido, cariñoso, triste, enfadado, orgulloso, soñoliento | Un símbolo de 5 × 5 píxeles junto a la cabeza: nota, interrogación, exclamación, corazón, gota, «z»… |
| `actions` | De 1 a 3 identificadores de la lista permitida en ese momento | Stick las ejecuta una tras otra. |
| `needs` | Cambios de −15 a +15 en ánimo, compañía, energía y curiosidad | Se aplican una vez y se acotan entre 0 y 100. |

La respuesta se valida **dos veces**: en el servidor, antes de devolverla, y en el navegador, antes de ejecutarla. Si algo no encaja (una acción inventada, una emoción que no existe, cuatro acciones), se descarta y Stick contesta con su repertorio local.

Hay mensajes que **nunca salen del ordenador**: parar, no hacer nada, reanudar y decirle tu nombre. Se resuelven en el motor local.

Lo que Claude recibe en cada mensaje:

```mermaid
flowchart TB
  subgraph Contexto["Lo que viaja a Claude"]
    direction LR
    A["said<br/>lo que dijiste<br/>(máx. 500 caracteres)"]
    B["hora y momento<br/>del día"]
    C["necesidades<br/>energía, ánimo,<br/>compañía, curiosidad"]
    D["cuarto<br/>dormido, luz,<br/>persiana"]
    E["historia<br/>últimos 8 turnos"]
    F["allowedActions<br/>id + descripción"]
  end
  Contexto --> Claude["Claude elige<br/>emoción + acciones + necesidades"]
  Claude --> V{"¿Cumple<br/>el contrato?"}
  V -- sí --> R["Stick reacciona"]
  V -- no --> L["Repertorio local"]
```

## Los estados del agente

El agente es una máquina de estados pequeña y explícita. En cada estado Stick hace algo visible, para que siempre sepas en qué anda.

```mermaid
stateDiagram-v2
  direction LR
  [*] --> ASuAire
  ASuAire: A su aire<br/>rutina diaria
  Escuchando: Escuchando<br/>quieto, símbolo de oído
  Pensando: Pensando<br/>se rasca la cabeza
  Reaccionando: Reaccionando<br/>símbolo + cola de acciones

  ASuAire --> Escuchando: detecta voz
  ASuAire --> Pensando: mensaje escrito
  Escuchando --> Pensando: calla 0,9 s
  Escuchando --> ASuAire: ruido corto o 20 s
  Pensando --> Reaccionando: reacción válida
  Pensando --> ASuAire: fallo, tope o 8 s<br/>→ repertorio local
  Reaccionando --> ASuAire: termina la última acción
  Reaccionando --> Pensando: llega otro mensaje
```

Tres garantías que cumplen las pruebas:

1. **Nunca se queda atascado.** Cada petición tiene su propio reloj (8 segundos para Claude, 6 para la transcripción). Si vence, contesta el repertorio local.
2. **El último mensaje manda.** Un mensaje nuevo cancela el anterior, y una respuesta tardía del primero se descarta sin tocar a Stick.
3. **Dormido, solo le mueven las órdenes directas.** Si le hablas dormido, Claude suele despertarlo primero; las acciones que el motor no acepta dormido se saltan en lugar de bloquear la cola.

## Un mensaje de voz, paso a paso

Un toque en el micrófono lo deja abierto. A partir de ahí, nada sale de tu navegador hasta que el detector reconoce una frase.

```mermaid
sequenceDiagram
  autonumber
  actor Tú
  participant N as Navegador
  participant W as Worker
  participant E as ElevenLabs
  participant C as Claude

  Tú->>N: Toque en el micrófono
  Note over N: Se calibra con el ruido de fondo (0,5 s)
  Tú->>N: «¿Te apetece montar en bici?»
  Note over N: Detecta voz y empieza a grabar
  Tú-->>N: … silencio de 0,9 s
  N->>W: POST /api/listen (audio de esa frase)
  W->>W: ¿Queda cupo de transcripción?
  W->>E: Transcribe en español (scribe_v3)
  E-->>W: «¿Te apetece montar en bici?»
  W-->>N: texto
  Note over N: «Entendí: …» · Stick se rasca la cabeza
  N->>W: POST /api/react (texto + contexto)
  W->>W: ¿Queda cupo de mensajes?
  W->>C: Elige la reacción (JSON con esquema)
  C-->>W: alegre · [bike] · ánimo +8
  W->>W: Valida contra el contrato
  W-->>N: reacción
  Note over N: Valida otra vez · símbolo de nota · Stick monta en bici
  Note over N: El micrófono sigue abierto para la siguiente frase
```

El detector de voz vive en el navegador ([`createVoiceGate`](reactive-agent.js)). Mide el volumen cincuenta veces por segundo, aprende cuál es el ruido de fondo y distingue una frase de un golpe en la mesa. El micrófono se apaga solo tras cinco minutos de silencio o al ocultar la pestaña.

## Ponerlo en marcha

Hay cuatro formas de abrir a Stick, de menos a más:

```mermaid
flowchart TB
  Q{"¿Qué quieres?"}
  Q -->|"Verlo vivir, sin IA"| A["Abrir <code>index.html</code><br/>o un servidor estático"]
  Q -->|"Probar la IA en tu ordenador"| B["Servidor local<br/><code>npm run dev</code>"]
  Q -->|"Ver los estados sin gastar"| C["Ensayo con respuestas simuladas<br/><code>npm run ensayo</code>"]
  Q -->|"Publicarlo en internet"| D["Cloudflare Worker<br/><code>npm run deploy</code>"]
```

**Requisitos:** Node 22 o superior. No hay que instalar paquetes: el proyecto no tiene dependencias. Para publicar se usa `wrangler` mediante `npx`.

### 1. Solo la mascota, sin IA

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Abre `http://127.0.0.1:8765/`. Stick vive con su rutina; si tienes [Ollama](https://ollama.com) con un modelo pequeño como `qwen3:0.6b`, lo usa de vez en cuando para elegir actividades.

### 2. Con el agente reactivo, en tu ordenador

Copia la plantilla de claves y rellénala:

```bash
cp .env.example .env
```

```bash
npm run dev
```

Abre `http://127.0.0.1:8770/`, pulsa el tercer botón (los tres puntos) y enciende **Reacciones con IA en la nube**. Las reacciones empiezan apagadas siempre: hay que encenderlas a propósito.

| Variable | Para qué | Por defecto |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Decidir las reacciones. Sin ella, el modo no se activa. | — |
| `ELEVENLABS_API_KEY` | Transcribir la voz. Sin ella, solo texto. | — |
| `CLAUDE_MODEL` | Modelo de Claude. `claude-haiku-5-5` responde más rápido y más barato. | `claude-opus-5-5` |
| `STICK_DAILY_LIMIT` | Tope de mensajes al día, y aparte el mismo tope de transcripciones. | `100` |
| `STICK_PORT` | Puerto del servidor local. | `8770` |

### 3. Ensayo sin claves

```bash
npm run ensayo
```

Abre `http://127.0.0.1:8791/`. Es la portada real con respuestas simuladas: sirve para ver los estados, los símbolos y los avisos sin gastar nada.

### 4. Publicado en Cloudflare Workers

```bash
npm run deploy
```

Construye `dist-site/` con solo lo que hace falta y lo publica con `wrangler`. Las claves se guardan como secretos del Worker:

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

```bash
npx wrangler secret put ELEVENLABS_API_KEY
```

Todo el detalle, incluida la app de Android con widget, está en **[docs/DESPLIEGUE.md](docs/DESPLIEGUE.md)**.

## Privacidad, costes y límites

**Qué sale de tu dispositivo** cuando las reacciones están encendidas:

- A **Anthropic**: lo que dijiste, la hora, las necesidades de Stick, el estado del cuarto, los últimos ocho turnos y la lista de actividades. Nada más: ni tu nombre, ni identificadores, ni la conversación entera.
- A **ElevenLabs**: el audio de cada frase que detecta el micrófono abierto. El silencio y los ruidos cortos no se envían.

**Qué no sale nunca:** las órdenes de parar y reanudar, tu nombre, el estado guardado de Stick. **Qué no se guarda:** la conversación y el audio, ni en el navegador ni en el servidor. Solo se guarda el estado de Stick (necesidades y preferencias) en el `localStorage` de tu navegador.

**Costes:** solo hay llamadas de pago cuando tú envías un mensaje o hablas. La rutina diaria nunca llama a la nube. El servidor corta al llegar al tope diario (100 mensajes y 100 transcripciones por defecto), contado con el día de Madrid en un Durable Object para que dos peticiones a la vez no se lo salten.

**Límites conocidos:**

- La demo pública es abierta: cualquiera que la use gasta del mismo cupo diario.
- El umbral del detector de voz es fijo y no está afinado con muchas voces ni habitaciones distintas.
- No hay voz sintetizada ni texto generado en pantalla, a propósito.
- Las animaciones son propias del prototipo: no reproducen el firmware original de Cube World.

## Mapa del repositorio

```text
.
├── index.html               Portada: el juguete
├── single.css               Estilo del juguete
├── single-app.js            Arranque de la portada y bucle de animación
├── single-renderer.js       Dibujo del cuadrado 48 × 48 y del símbolo
├── pet-engine.js            Motor de la mascota
├── daily-brain.js           Rutina según la hora
├── local-mind.js            Proveedor opcional: Ollama local
├── reactive-agent.js        Agente reactivo: contrato, estados, detector de voz
├── reactive-ui.js           Interfaz del agente (la inyecta el servidor)
├── reactive.css             Estilo del interruptor y el micrófono
├── sprites.js, sheet-data.js, activities.js, extra-*.js, room-*.js
│                            Sprites importados y escenas propias
├── server/                  Servidor local Node, proveedores y contrato compartido
├── worker/                  Cloudflare Worker y Durable Object del cupo
├── tools/                   Importadores de sprites, empaquetado web y Android
├── tests/                   238 pruebas con node:test, más recorridos de navegador
├── android/                 App Android con widget de pantalla de inicio
├── glyph/                   Experimento de guía conversacional en matriz de luces
├── neighbors.html, cube.html, legacy/
│                            Versiones anteriores conservadas: dos vecinos, cien escenas
├── assets/                  Referencias aportadas, datos importados y procedencia
└── docs/                    Arquitectura, despliegue, historia, decisiones y contratos
```

## Pruebas

```bash
npm test
```

Ejecuta las 238 pruebas con el ejecutor nativo de Node (`node:test`), sin dependencias. Cubren el motor, la rutina, las escenas, el empaquetado de Android, el contrato de la reacción, la máquina de estados, el detector de voz, los proveedores con dobles de red, el servidor local y el Worker. Ninguna prueba llama a Anthropic ni a ElevenLabs.

Los recorridos de navegador (`tests/*-browser.cjs`) usan Playwright y capturas reales; se describen en [VALIDATION.md](VALIDATION.md), con lo comprobado y lo pendiente en cada fecha.

## Preguntas frecuentes

**¿Stick habla?**
No, y es a propósito. Contesta con gestos, actividades y un símbolo de emoción. Bajo la barra solo aparecen avisos breves, como «Entendí: …» cuando le hablas o el motivo si la nube falla.

**¿Necesito claves de API para usarlo?**
No. Sin claves, Stick vive su rutina y entiende un repertorio de frases en español («haz malabares», «duerme», «despierta»). Las claves de Anthropic y ElevenLabs solo hacen falta para que entienda mensajes libres y voz.

**¿Por qué Claude y no otro modelo?**
Porque admite salida estructurada con un esquema JSON estricto, que es lo que garantiza que Stick solo haga cosas de su repertorio. El proveedor está aislado en [`server/providers.mjs`](server/providers.mjs): cambiarlo es cambiar un archivo.

**¿Por qué ElevenLabs para la voz?**
Porque el dictado del navegador en Chrome envía el audio a Google y falla a menudo en español. Scribe de ElevenLabs transcribe en español con buena precisión y en menos de un segundo.

**¿Es el juego *Cube World* de Picroma?**
No. Se inspira en el juguete LCD *Cube World* de Radica (2005), los cubitos con un monigote dentro.

**¿Se puede poner en una pantalla física?**
Está pensado para ello: 48 × 48 píxeles caben en una pantalla de 240 × 240 a cinco píxeles por celda. La ruta propuesta está en [HARDWARE.md](HARDWARE.md); todavía no se ha probado en una placa.

**¿Funciona en el móvil?**
Sí, en el navegador. Hay además una app Android con widget de pantalla de inicio, sin red, en [`android/`](android/).

## Documentación

| Documento | Para quién |
| --- | --- |
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Quien quiere entender o modificar el código. Un diagrama por pieza. |
| [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md) | Quien quiere ejecutarlo o publicarlo. |
| [docs/HISTORIA.md](docs/HISTORIA.md) | Cómo llegó a ser lo que es, de octubre a noviembre de 2026. |
| [REACTIVE_AGENT.md](REACTIVE_AGENT.md) | El diseño aprobado del agente reactivo y sus cambios. |
| [PRODUCT.md](PRODUCT.md) · [DESIGN.md](DESIGN.md) | Producto y sistema visual. |
| [VALIDATION.md](VALIDATION.md) | Qué se ha comprobado, cómo y qué no. |
| [docs/DECISIONES.md](docs/DECISIONES.md) | Decisiones del autor, con fecha. |
| [docs/GUIA-DE-USO.md](docs/GUIA-DE-USO.md) | Guía completa: rutina, vecinos, sprites, importación. |
| [ANIMATIONS.md](ANIMATIONS.md) · [ROOM_ANIMATIONS.md](ROOM_ANIMATIONS.md) | Catálogo de escenas con frases y duraciones. |
| [docs/contratos/](docs/contratos/) | Contratos de cada superficie: portada, vecinos, Glyph, Android. |

## Créditos, procedencia y licencia

- **Código:** [licencia MIT](LICENSE). Lo que queda fuera se detalla en [NOTICE.md](NOTICE.md).
- **Sprites:** el personaje, sus 202 fotogramas importados y las fotografías de referencia proceden del juguete *Cube World* de Radica Games, hoy de Mattel. Se conservan byte a byte en [`assets/reference/`](assets/reference/) y su procedencia y transformaciones están en [assets/PROVENANCE.md](assets/PROVENANCE.md). **No están cubiertos por la licencia MIT**, pertenecen a sus titulares y se incluyen con fines de documentación y homenaje. Este proyecto no está afiliado a Radica ni a Mattel.
- **Escenas propias:** las más de cien actividades añadidas reutilizan la cabeza y el torso del personaje y declaran sus propias articulaciones, accesorios y tiempos.
- Contexto público consultado: el catálogo de *Cube World* en The Spriters Resource y el repositorio `npjg/radica-cube-world-hack`.

## In English

**Stick** is an AI-powered pixel virtual pet that **reacts without talking**. A 48 × 48 stickman lives inside a toy-like device, follows a daily routine, and understands what you type or say. Each reply is a pixel emotion glyph, one to three actions from its 100+ animation repertoire, and small mood changes. No generated text, no synthetic voice.

- **Live demo:** [stick.olmedcr.workers.dev](https://stick.olmedcr.workers.dev)
- **Stack:** zero-dependency vanilla JavaScript, Claude (Anthropic) with strict JSON-schema structured output to choose reactions, ElevenLabs Scribe for Spanish speech-to-text, Cloudflare Workers with a Durable Object for the daily quota, optional local Ollama, Android home-screen widget.
- **Voice:** tap once and the mic stays open; an in-browser voice-activity detector sends only detected phrases.
- **Inspired by** the Radica *Cube World* LCD toy (2005). Unofficial, not affiliated.
- **Run it:** `npm run dev` with `ANTHROPIC_API_KEY` and `ELEVENLABS_API_KEY` in `.env`, or `npm run ensayo` for a mocked rehearsal. Tests: `npm test` (238, no network).
- Code under the MIT license; the original sprites belong to their owners.

---

<sub>Palabras clave: mascota virtual, mascota digital con IA, tamagotchi con inteligencia artificial, pixel art, monigote, stickman, Cube World, Radica, juguete LCD, agente conversacional, agente reactivo, máquina de estados, Claude, Anthropic API, salida estructurada, JSON Schema, ElevenLabs, speech to text, transcripción en español, detección de voz, Cloudflare Workers, Durable Objects, JavaScript sin dependencias, Ollama, widget Android.</sub>
