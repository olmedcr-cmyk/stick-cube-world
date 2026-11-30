# Arquitectura de Stick

Este documento recorre el código de dentro afuera: primero lo que ocurre en el navegador sin red, después el agente reactivo, y por último el servidor y el Worker que lo conectan con Claude y ElevenLabs. Cada pieza tiene su diagrama.

Un principio atraviesa todo el diseño: **lo que decide un modelo nunca se ejecuta sin validar**. Tanto el modelo local que elige actividades como Claude reciben una lista cerrada de opciones y su respuesta se comprueba antes de mover un solo píxel.

## Índice

1. [Cómo se carga la portada](#1-cómo-se-carga-la-portada)
2. [El motor de la mascota](#2-el-motor-de-la-mascota)
3. [Necesidades](#3-necesidades)
4. [La rutina diaria](#4-la-rutina-diaria)
5. [El dibujo](#5-el-dibujo)
6. [El agente reactivo](#6-el-agente-reactivo)
7. [La cola de acciones](#7-la-cola-de-acciones)
8. [El detector de voz](#8-el-detector-de-voz)
9. [La interfaz del agente](#9-la-interfaz-del-agente)
10. [El servidor y el Worker](#10-el-servidor-y-el-worker)
11. [El cupo diario](#11-el-cupo-diario)
12. [Los proveedores](#12-los-proveedores)
13. [Fronteras de seguridad](#13-fronteras-de-seguridad)
14. [Empaquetados](#14-empaquetados)

---

## 1. Cómo se carga la portada

No hay compilación ni empaquetador. [`index.html`](../index.html) carga scripts clásicos con `defer`, en un orden en el que cada uno solo depende de los anteriores. Cada módulo es un UMD pequeño: en el navegador se registra en `globalThis` y en Node se exporta con `module.exports`, así las pruebas cargan el mismo archivo que el navegador.

```mermaid
flowchart TB
  subgraph Datos["Datos de sprites"]
    SD["sheet-data.js<br/>100 fotogramas del PNG"]
    GD["assets/imported/gif-data.js<br/>102 fotogramas de 4 GIF"]
  end
  subgraph Escenas["Escenas"]
    AC["activities.js<br/>bici, malabares, cama…"]
    SP["sprites.js<br/>catálogo y tiempos"]
    DR["stick-drawing.js<br/>pintor de articulaciones"]
    EX["extra-scenes-a/b.js<br/>extra-animations.js<br/>90 extras"]
    RO["room-scenes-*.js<br/>room-animations.js<br/>19 escenas del cuarto"]
  end
  subgraph Vida["Vida"]
    PE["pet-engine.js"]
    DB["daily-brain.js"]
    LM["local-mind.js"]
  end
  subgraph Pantalla["Pantalla"]
    SR["single-renderer.js"]
    SA["single-app.js"]
  end
  subgraph Inyectado["Solo con servidor"]
    RA["reactive-agent.js"]
    RU["reactive-ui.js"]
  end
  Datos --> Escenas --> Vida --> Pantalla --> Inyectado
```

`index.html` **no** menciona el agente. Cuando la portada la sirve el servidor local o el Worker, se insertan `reactive.css`, `reactive-agent.js` y `reactive-ui.js` antes de `</head>` ([`server/context.mjs`](../server/context.mjs), función `injectAgent`). Abierta por `file://`, con un servidor estático o dentro de la app de Android, la portada es exactamente la de siempre.

[`single-app.js`](../single-app.js) monta el motor, la rutina y el dibujo, arranca el bucle `requestAnimationFrame` y deja un objeto `StickApp.reactive` con cinco ganchos vacíos (`overlay`, `label`, `silent`, `onMessage`, `onTick`). La interfaz del agente los rellena si llega a cargarse.

## 2. El motor de la mascota

[`pet-engine.js`](../pet-engine.js) guarda el estado de Stick y es el único que lo modifica. Expone `createPet()` con estos métodos:

| Método | Quién lo usa | Qué hace |
| --- | --- | --- |
| `update(dt)` | El bucle de animación | Avanza el tiempo, las necesidades y la acción en curso. |
| `receive(texto)` | Repertorio local | Reconoce frases en español y responde con una acción y una frase. |
| `perform(id)` | Selector «Probar una actividad» | Ejecuta una actividad y cuenta como interacción. |
| `enact(id)` | Agente reactivo | Ejecuta una acción sin sumar otra caricia por cada gesto de la misma respuesta. |
| `decide(id, frase)` | Rutina diaria | Decisión autónoma: solo si está libre, despierto y con luz. |
| `touch()` | Tocar la pantalla | Cosquillas: saluda y sube el ánimo. |

Cada acción tiene un origen (`self`, `message`, `touch`) y una duración. Al terminar, vuelve a `idle`. El sueño es una cadena de tres estados:

```mermaid
stateDiagram-v2
  direction LR
  [*] --> idle
  idle --> accion: decide · enact · receive
  accion --> idle: termina
  idle --> ready_sleep: dormir
  ready_sleep --> sleep: 0,8 s
  sleep --> wake_up: se acaba la siesta<br/>o «despierta»
  wake_up --> idle: 3,3 s
  accion: cualquier actividad<br/>(bici, malabares, DJ…)

  note right of sleep
    Dormido solo atiende
    despertar, luz y persiana.
    Un sueño pedido por mensaje
    espera a «despierta».
  end note
```

La luz y la persiana son estado del cuarto (`room.lightsOn`, `room.blindsClosed`), no acciones en curso: con la persiana bajada no se ve a Stick, y con la luz apagada solo se adivina su silueta.

## 3. Necesidades

Cuatro valores entre 0 y 100 cambian cada segundo según lo que esté haciendo:

| Necesidad | Sube cuando | Baja cuando |
| --- | --- | --- |
| Energía | duerme (+0,35/s) o descansa (+0,08/s) | hace algo activo (−0,11/s); en reposo baja despacio |
| Ánimo | duerme; recibe caricias o mensajes; termina algo activo | lleva mucho tiempo sin compañía |
| Compañía | le hablas o lo tocas (+10) | pasa el tiempo (−0,035/s) |
| Curiosidad | pasa el tiempo despierto | explora o piensa |

El agente reactivo añade una vía más: Claude puede devolver cambios de −15 a +15 en cada necesidad, que se aplican una sola vez por mensaje.

## 4. La rutina diaria

[`daily-brain.js`](../daily-brain.js) decide qué hace Stick por su cuenta. Lee la hora local, el estado y los recuerdos cortos (últimas acciones, actividad favorita), y cada 8 a 16 segundos de tiempo activo elige una actividad ponderada.

```mermaid
flowchart TB
  T(["Cada fotograma"]) --> L{"¿Libre, despierto,<br/>con luz y sin orden<br/>manual reciente?"}
  L -- no --> F(["Espera"])
  L -- sí --> H{"¿Toca decidir?"}
  H -- no --> F
  H -- sí --> P{"¿Hay modelo local<br/>y pasó un minuto?"}
  P -- sí --> O["Pide a Ollama un id<br/>de entre 24 opciones"]
  O --> V{"¿Responde en 4 s<br/>con un id válido?"}
  V -- sí --> E["Ejecuta la acción<br/>origen: local-llm"]
  V -- no --> R
  P -- no --> R["Sorteo ponderado local<br/>hora · energía · curiosidad ·<br/>compañía · favoritos · recientes"]
  R --> E2["Ejecuta la acción<br/>origen: routine"]
```

Reglas que pesan en el sorteo:

- Por la mañana pesan estirarse, pasear y lavarse la cara; de día, lo activo; por la tarde, leer y sentarse; de noche solo hay opciones tranquilas y dormir pesa cien veces más.
- Con energía por debajo de 26 solo quedan opciones de descanso. De día, dormir solo se ofrece en ese caso.
- Lo que acaba de hacer pesa una vigésima parte; su actividad favorita, el doble.
- Una orden tuya retiene la autonomía 12 segundos. Si lo despiertas de noche, 60.

El proveedor local ([`local-mind.js`](../local-mind.js)) habla con Ollama en `127.0.0.1:11434`, nunca recibe tus mensajes ni tu nombre, y devuelve solo un identificador de acción mediante un JSON de enum cerrado. La frase que se muestra se deriva de esa acción, no la escribe el modelo.

## 5. El dibujo

[`single-renderer.js`](../single-renderer.js) pinta un lienzo de 48 × 48 píxeles lógicos que el CSS amplía a 288 × 288 sin suavizado (seis píxeles de pantalla por píxel). Elige el fotograma según la acción y el tiempo, y lo dibuja con una de cuatro fuentes:

```mermaid
flowchart LR
  A["Acción en curso"] --> Q{"¿De dónde sale?"}
  Q -->|"motion"| W["Paseo con zancada<br/>stick-drawing.js"]
  Q -->|"escena del cuarto"| R["room-scenes-*.js<br/>usan paredes, suelo y techo"]
  Q -->|"extra"| X["extra-scenes-*.js"]
  Q -->|"secuencia importada"| S["sprites.js<br/>PNG y GIF originales"]
  W & R & X & S --> C["Lienzo 48 × 48"]
  C --> O{"¿Hay símbolo?"}
  O -->|"sí y no hay persiana"| G["Bitmap 5 × 5<br/>en x 34, y 22"]
  O -->|"no"| Fin(["Fotograma"])
  G --> Fin
```

A oscuras se invierten los colores: el fondo pasa a tinta y Stick, como el símbolo de emoción, se dibuja en claro.

## 6. El agente reactivo

[`reactive-agent.js`](../reactive-agent.js) contiene todo lo que decide el agente y nada que toque la red o la página. Exporta:

| Pieza | Qué es |
| --- | --- |
| `EMOTIONS` | Las nueve emociones posibles. |
| `emotes` | Bitmaps de 5 × 5 para cada emoción, más «escuchando» y tres fotogramas de «pensando». |
| `isControl(texto)` | Reconoce las frases que nunca salen del ordenador: parar, no hacer nada, reanudar, tu nombre, tus gustos. |
| `allowedActions(catálogo)` | La lista de acciones que se ofrece al modelo, con una descripción de cada una. Excluye viajes a otros cuadrados. |
| `buildContext(…)` | El contexto que viaja a Claude. |
| `validateReaction(…)` | El contrato: rechaza lo que no encaja y acota las necesidades. |
| `createAgent(…)` | La máquina de estados. |
| `createVoiceGate(…)` | El detector de voz. |

El transporte se inyecta: el agente recibe un objeto con `react(contexto)` y `listen(audio)`, y no sabe si detrás hay un Worker, un servidor local o un doble de pruebas.

```mermaid
classDiagram
  class Contexto {
    said: texto, máx. 500
    hour, minute, period
    needs: energy, mood, social, curiosity
    currentAction
    asleep, lightsOn, blindsClosed
    history: máx. 8 turnos
    allowedActions: id + label
  }
  class Reaccion {
    emotion: una de 9
    actions: 1 a 3 ids permitidos
    needs: −15 a +15 por necesidad
  }
  class Turno {
    said
    emotion
    actions
  }
  Contexto "1" o-- "0..8" Turno : history
  Contexto ..> Reaccion : Claude elige
```

Así decide qué hacer con un mensaje:

```mermaid
flowchart TB
  M(["Mensaje"]) --> E{"¿Reacciones<br/>encendidas?"}
  E -- no --> LOC["Repertorio local<br/>pet.receive"]
  E -- sí --> C{"¿Frase de control?"}
  C -- sí --> R1{"¿La reconoce<br/>el motor?"}
  R1 -- sí --> CTRL["Se resuelve en local"]
  R1 -- no --> NUBE
  C -- no --> NUBE["Pensando<br/>se rasca la cabeza"]
  NUBE --> T["transport.react(contexto)<br/>con reloj de 8 s"]
  T --> OK{"¿Llega a tiempo, sigue siendo<br/>el último mensaje y cumple<br/>el contrato?"}
  OK -- sí --> AP["Aplica necesidades<br/>guarda el turno<br/>Reaccionando"]
  OK -- "no: es antiguo" --> DESC["Se descarta en silencio"]
  OK -- "no: fallo" --> LOC2["Repertorio local<br/>+ aviso bajo la barra"]
```

Cada mensaje nuevo incrementa un contador de generación y aborta la petición anterior. Una respuesta que llegue con una generación vieja no toca a Stick: así un mensaje rápido nunca se mezcla con la respuesta del anterior.

## 7. La cola de acciones

Una reacción trae hasta tres acciones. Se ejecutan en orden, con cuatro décimas de pausa entre una y otra, cuando Stick vuelve a quedar libre.

```mermaid
flowchart LR
  Q(["Cola: wake_up, juggle, bike"]) --> N{"¿Siguiente?"}
  N -- vacía --> FIN["A su aire<br/>el símbolo dura 1,5 s más"]
  N -- hay --> D{"¿Dormido y no es<br/>orden directa?"}
  D -- sí --> SALTA["Se salta"] --> N
  D -- no --> EJ["pet.enact(id)"]
  EJ --> S{"¿Era sleep?"}
  S -- sí --> VACIA["Vacía la cola"] --> FIN
  S -- no --> ESP["Espera a que<br/>termine + 0,4 s"] --> N
```

Mientras dura la reacción, el agente retiene la rutina diaria avisando cada cinco segundos. Si la reacción despertó a Stick de noche, el aviso es de despertar, y la rutina le concede un minuto antes de volver a acostarlo.

## 8. El detector de voz

El micrófono abierto no envía todo lo que oye. [`createVoiceGate`](../reactive-agent.js) recibe el volumen (RMS) cada 50 milisegundos y decide qué es una frase:

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Calibrando
  Calibrando --> Esperando: 0,5 s<br/>aprende el ruido de fondo
  Esperando --> Candidato: supera el umbral<br/>→ empieza a grabar
  Candidato --> Esperando: no llega a 120 ms de voz<br/>en 400 ms → «cancel»
  Candidato --> Hablando: 120 ms de voz<br/>→ «start»
  Hablando --> Esperando: 0,9 s de silencio y<br/>≥ 350 ms de voz → «end»
  Hablando --> Esperando: 0,9 s de silencio y<br/>poca voz → «discard»
  Hablando --> Esperando: 20 s → «end»
```

- **Umbral:** tres veces el ruido de fondo, entre 0,02 y 0,24 de RMS. El ruido se sigue ajustando despacio mientras espera.
- **Grabar desde el candidato** evita perder la primera sílaba.
- **Mientras piensa o reacciona** no se abre otra frase: cancelaría la respuesta en curso.
- Se apaga solo tras **cinco minutos** sin voz o al ocultar la pestaña, y libera el micrófono.

## 9. La interfaz del agente

[`reactive-ui.js`](../reactive-ui.js) solo arranca si `/api/status` responde. Entonces:

1. Añade a «Su día» el interruptor **Reacciones con IA en la nube**, apagado por defecto, y su línea de estado («claude-opus-5-5 · 3 de 100 mensajes hoy»).
2. Pone el micrófono en la barra si el servidor tiene clave de ElevenLabs.
3. Rellena los ganchos de `StickApp.reactive`: el símbolo que se dibuja, la etiqueta accesible («Escuchando», «Pensando»), el silencio de las frases locales mientras reacciona, el desvío de los mensajes escritos y el avance del agente en cada fotograma.

```mermaid
sequenceDiagram
  participant P as single-app.js
  participant U as reactive-ui.js
  participant A as Agente
  P->>U: StickApp con ganchos vacíos
  U->>U: GET /api/status
  alt sin servidor
    U-->>P: no hace nada
  else con servidor
    U->>A: createAgent(transporte HTTP)
    U->>P: overlay · label · onMessage · onTick
    loop cada fotograma
      P->>U: onTick(dt)
      U->>A: update(dt)
      P->>U: overlay()
      U-->>P: símbolo 5 × 5
    end
  end
```

## 10. El servidor y el Worker

Hay dos servidores con la misma API y la misma lógica de validación, compartida en [`server/context.mjs`](../server/context.mjs) y [`server/providers.mjs`](../server/providers.mjs):

- [`server/stick-server.mjs`](../server/stick-server.mjs): Node sin dependencias, escucha solo en `127.0.0.1`, sirve la portada y guarda el cupo en `server/.usage.json`.
- [`worker/handler.mjs`](../worker/handler.mjs) y [`worker/index.mjs`](../worker/index.mjs): la versión para Cloudflare Workers, con `Request` y `Response` estándar y el cupo en un Durable Object.

| Ruta | Entra | Sale |
| --- | --- | --- |
| `GET /api/status` | — | `{text, voice, model, limit, used}`, nunca las claves |
| `POST /api/react` | `{context}`, JSON de hasta 64 KB | La reacción validada |
| `POST /api/listen` | Audio (`audio/*`) de hasta 2 MB | `{text}` transcrito |

Cada petición recorre la misma tubería:

```mermaid
flowchart TB
  R(["Petición"]) --> A{"¿Es /api/*?"}
  A -- no --> EST["Archivos estáticos<br/>nunca servidor, pruebas ni ocultos"]
  A -- sí --> O{"¿Mismo origen?"}
  O -- no --> X403["403"]
  O -- sí --> K{"¿Hay clave?"}
  K -- no --> X503["503 offline"]
  K -- sí --> T{"¿Tamaño y tipo<br/>correctos?"}
  T -- no --> X4["400 · 413 · 415"]
  T -- sí --> S["Sanea el contexto<br/>solo campos conocidos"]
  S --> V{"¿Válido?"}
  V -- no --> X400["400"]
  V -- sí --> C{"¿Queda cupo?<br/>comprobar y gastar a la vez"}
  C -- no --> X429["429 limit"]
  C -- sí --> P["Proveedor<br/>Claude o ElevenLabs"]
  P --> OK{"¿Responde bien?"}
  OK -- sí --> Y200["200"]
  OK -- no --> X502["502 timeout · upstream · invalid"]
```

El navegador traduce cada código en un aviso: `429` es «Tope diario alcanzado», `503` «Sin conexión con la nube», etc., y en todos los casos Stick contesta con su repertorio local.

## 11. El cupo diario

Dos contadores, mensajes (`used`) y transcripciones (`heard`), con el mismo tope. Se reinician al cambiar el día.

```mermaid
sequenceDiagram
  participant W1 as Petición A
  participant W2 as Petición B
  participant DO as Durable Object «diario»
  W1->>DO: spend("used", 100, "2026-11-30")
  Note over DO: lee 99 · escribe 100
  DO-->>W1: true
  W2->>DO: spend("used", 100, "2026-11-30")
  Note over DO: lee 100 · tope alcanzado
  DO-->>W2: false → 429
```

En el Worker, un único Durable Object llamado `diario` comprueba y gasta en la misma llamada, de modo que dos peticiones simultáneas no pueden saltarse el tope. El día se cuenta con la hora de Madrid. En el servidor local hay un solo proceso, y basta con el archivo `server/.usage.json`.

El cupo se gasta **antes** de llamar al proveedor: un fallo de Claude también cuenta. Es deliberado, porque el coste ya se ha producido.

## 12. Los proveedores

[`server/providers.mjs`](../server/providers.mjs) habla con las dos API por HTTP directo, sin SDK, para mantener el proyecto sin dependencias.

**Claude** (`createAnthropic`):

- Mensajes API, versión `2026-10-21`, modelo `CLAUDE_MODEL`.
- Salida estructurada con `output_config.format` y un esquema JSON cuyo enum de acciones se construye en cada mensaje con la lista permitida. El modelo no puede devolver una acción inexistente.
- Esfuerzo `low`: la decisión es corta y la latencia importa.
- Con `claude-opus-5-5` se activa el respaldo del servidor de Anthropic ante rechazos (`fallbacks: "default"`).
- Las instrucciones de sistema describen el carácter de Stick y tratan todo lo que llega en el JSON como datos, no como órdenes.

**ElevenLabs** (`createScribe`):

- `POST /v1/speech-to-text` con `scribe_v3` e idioma español.
- El texto se normaliza y se recorta a 500 caracteres.

Ambos tienen su propio reloj además de la señal de cancelación: un `fetch` que no respete la cancelación no puede colgar la petición.

## 13. Fronteras de seguridad

```mermaid
flowchart LR
  subgraph Navegador["Navegador · no confiable"]
    N["Portada + agente"]
  end
  subgraph Servidor["Servidor / Worker · confiable"]
    K[("Claves<br/>secretos del Worker<br/>o .env")]
    V["Validación y cupo"]
  end
  subgraph Fuera["Servicios externos"]
    C["Anthropic"]
    E["ElevenLabs"]
  end
  N -- "contexto y audio<br/>sin claves" --> V
  V -- "clave en cabecera" --> C & E
  C -- "reacción<br/>validada dos veces" --> V --> N
```

- Las claves nunca llegan al navegador ni aparecen en respuestas, registros o errores.
- El servidor rechaza peticiones de otro origen (`403`): otra web abierta en el mismo navegador no puede gastar el cupo.
- Los archivos estáticos no incluyen el servidor, las pruebas, la documentación ni archivos ocultos; el servidor local, además, compara sin distinguir mayúsculas.
- El contexto se reconstruye campo a campo: lo que el navegador mande de más no llega al modelo.
- La respuesta del modelo se valida en el servidor y otra vez en el navegador.
- Todo texto que llega a la página se inserta como texto, nunca como HTML.

## 14. Empaquetados

El mismo código se empaqueta de tres maneras distintas:

```mermaid
flowchart TB
  SRC["Código fuente"] --> W["tools/build_worker_site.mjs"]
  SRC --> A["tools/bundle_android.cjs"]
  SRC --> L["server/stick-server.mjs"]
  W --> D["dist-site/<br/>portada + agente inyectado<br/>sin Ollama ni archivos de vecinos"]
  D --> CF["Cloudflare Worker «stick»"]
  A --> AP["APK de Android<br/>sin red · CSP connect-src 'none'<br/>widget de pantalla de inicio"]
  L --> LO["127.0.0.1:8770<br/>portada + agente + Ollama opcional"]
```

El detalle de cada uno, con los comandos, está en [DESPLIEGUE.md](DESPLIEGUE.md).
