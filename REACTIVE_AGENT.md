# Stick reactivo · diseño

**Estado: implementado el 26/11/2026 y comprobado con proveedores simulados. Pendiente de comprobar con claves reales: la reacción de Claude, la transcripción de ElevenLabs y el micrófono con audio real.**

Cambios respecto a la propuesta, decididos durante la construcción:

- La respuesta del modelo se pide como salida estructurada (esquema JSON), no con una herramienta obligatoria: `claude-opus-5-5` rechaza el uso forzado de herramientas.
- `index.html` no se modifica: el servidor inyecta `reactive.css`, `reactive-agent.js` y `reactive-ui.js` al servir la portada.
- Puerto por defecto **8770** (`STICK_PORT`), porque el 8765 ya lo usa el servidor estático del README.
- `/api/listen` solo transcribe; el navegador envía después el texto a `/api/react`.
- El 27/11/2026 el usuario pidió que el micrófono «se active y ya está» en lugar de mantener pulsado. Ahora es un interruptor: queda abierto y un detector de voz local (`createVoiceGate`) decide qué frases se envían. Esto sustituye la restricción inicial de «micrófono abierto solo al pulsar».
- Con Stick dormido, las acciones que el motor no acepta se saltan; el modelo recibe `asleep` para elegir despertar si se le pide.

## Intención

Que Stick entienda lo que se le dice, por voz o por escrito, y conteste **sin palabras**: con un gesto, una o varias actividades de su repertorio y un cambio en cómo se encuentra. Hoy «Háblale» solo reconoce frases previstas y el modelo local nunca lee el mensaje. El usuario lo pidió el 26/11/2026: «un agente conversacional que no hable, sino que simplemente reaccione, responda y haga cosas», conectado a ElevenLabs, OpenAI o Anthropic, «con los states y todo».

## Objetivos

- Entender mensajes libres en español («hoy he tenido un día horrible», «¿te apetece música?», «mira qué hago») y reaccionar de forma coherente con la personalidad curiosa y juguetona.
- Dos entradas, un solo cerebro: texto escrito y voz con pulsar para hablar.
- Estados visibles del agente: a su aire → escuchando → pensando → reaccionando → a su aire.
- Seguir funcionando igual que hoy cuando no hay servidor, claves o red.

## Fuera de alcance

- Que Stick hable: no hay voz sintetizada ni texto generado por el modelo en pantalla.
- Animaciones nuevas generadas por el modelo: solo elige entre las existentes.
- Micrófono siempre abierto o sesión en vivo (camino B, posible más adelante).
- APK de Android, archivo de vecinos, `cube.html` y `/glyph/`: no se tocan.

## Lo que lo haría fracasar aunque funcione

- Que la portada deje de funcionar sin claves, o que una respuesta lenta bloquee a Stick.
- Que una clave llegue al navegador o a un archivo versionado.
- Que el modelo pueda disparar algo fuera del repertorio validado.
- Gasto sin control: llamadas automáticas en segundo plano.

## Restricciones

- `PRODUCT.md` prohíbe hoy nube y llamadas de pago. Este modo las introduce de forma **opcional y solo cuando el usuario envía un mensaje**. La autonomía por minuto sigue en rutinas y Ollama, sin coste.
- El proyecto no tiene dependencias de paquetes. Se mantiene: Node 26 con `fetch` nativo, sin `npm install`.
- No se guarda la conversación en disco ni en `localStorage`. El audio no se almacena.
- Cambio de privacidad que hay que documentar: el texto del mensaje va a Anthropic y el audio a ElevenLabs.
- No hay claves en este entorno; las aporta el usuario en `.env` (no versionado).

## Caminos considerados

| Camino | Qué da | Qué cuesta |
| --- | --- | --- |
| **A. Pulsar para hablar + Claude** (elegido por el usuario) | Comportamiento en el repo y comprobable con dobles; micrófono abierto solo al pulsar; coste por mensaje. | Dos claves; uno o dos segundos entre soltar y reaccionar. |
| B. Agente de ElevenLabs en solo texto, siempre escuchando | Manos libres, turnos automáticos. | Pago por minuto, micrófono permanente, personalidad fuera del repo. |
| C. Dictado del navegador | Gratis. | En Chrome envía el audio a Google y falla a menudo en español. Descartado. |

El formato de reacción de A sirve tal cual si más adelante se añade B.

## Cómo funciona

```
navegador (index.html)                 servidor local (Node)            nube
  texto ──────────────► POST /api/react ─────────────────────────► Anthropic
  voz (mantener) ─────► POST /api/listen ──► ElevenLabs (transcribe) ─┘
  ◄──────────── reacción validada {emotion, actions, needs} ◄────────
```

### Servidor local · `server/stick-server.mjs`

- Sirve los archivos estáticos de la portada y tres rutas: `GET /api/status`, `POST /api/react`, `POST /api/listen`.
- Lee `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`, `CLAUDE_MODEL` y `STICK_DAILY_LIMIT` del `.env` de la raíz de Moviemaker. Escucha solo en `127.0.0.1`.
- `/api/status` dice qué hay disponible (texto, voz) sin revelar claves.
- `/api/listen` recibe hasta 20 s de audio, lo transcribe y continúa por el mismo camino que `/api/react`. Devuelve también el texto entendido para mostrarlo al usuario.
- Sin clave de ElevenLabs funciona el texto y el botón de micrófono no aparece. Sin clave de Anthropic el modo entero se apaga y la portada queda como hoy.
- Límites: mensaje de 500 caracteres, 8 s de tiempo máximo, una petición a la vez por pestaña.

### Lo que decide el modelo

Una única llamada con salida forzada a este esquema; nada de texto libre:

| Campo | Valores | Efecto |
| --- | --- | --- |
| `emotion` | alegre, curioso, sorprendido, confundido, cariñoso, triste, enfadado, orgulloso, soñoliento | Pequeño símbolo de 5 × 5 píxeles junto a la cabeza (corazón, «?», «!», nota, gota, «z»…). |
| `actions` | de 1 a 3 identificadores de la lista permitida en ese momento | Se ejecutan en orden. |
| `needs` | cambios de −15 a +15 en ánimo, compañía, energía y curiosidad | Se aplican una vez, acotados a 0–100. |

El modelo recibe: hora y periodo, necesidades, acción actual, estado del cuarto (luz, persiana, dormido), las últimas ocho intervenciones de esta sesión y las acciones permitidas. La lista permitida la calcula el cliente con las mismas reglas de hoy (de noche calma, con poca energía descanso) más las órdenes directas (dormir, despertar, luz, persiana). Stick puede negarse con un gesto: es parte del carácter.

### Estados del agente · `reactive-agent.js`

| Estado | Qué se ve | Sale cuando |
| --- | --- | --- |
| A su aire | Vida autónoma actual | Llega un mensaje o se pulsa el micrófono |
| Escuchando | Stick quieto de frente, símbolo de oído; la autonomía se detiene | Se suelta el botón, pasan 20 s o se cancela |
| Pensando | Se rasca la cabeza en bucle | Llega la reacción, falla o pasan 8 s |
| Reaccionando | Símbolo de emoción y cola de acciones | Termina la última acción |
| Sin conexión | Igual que hoy | — |

Reglas: un mensaje nuevo cancela la reacción en curso; «Pausar» cancela todo; una respuesta tardía se descarta; si falla la nube, el mensaje pasa al repertorio local de hoy (`pet.receive`) para que nunca se quede sin respuesta.

### Cambios en la portada

- «Háblale» conserva el campo de texto y gana un botón de micrófono (mantener pulsado; también con la barra espaciadora cuando el botón tiene el foco).
- Debajo, una línea discreta con lo que entendió de tu voz. La línea de pensamiento de arriba deja de mostrar frases durante una reacción: la respuesta es el gesto.
- «Su día» añade el interruptor «Reacciones con IA en la nube», con su estado y un aviso de que el mensaje sale del ordenador.

## Decisiones mías (corrígelas si no encajan)

- **Se integra en la portada**, no en una página aparte: el agente es Stick, no un segundo producto.
- **Modelo por defecto `claude-opus-5-5`**, configurable con `CLAUDE_MODEL`, siguiendo la instrucción del proyecto. Para esta tarea `claude-haiku-5-5` respondería más rápido y más barato; lo dejo anotado en el `.env.example`.
- **Sin SDK**: llamadas HTTP directas para no introducir `npm`.
- **Memoria solo de sesión**, ocho turnos, en la pestaña.
- **Transcripción con ElevenLabs** (ya tienes cuenta y voz allí).

## Precisiones tras la revisión

- **Consentimiento y gasto.** El interruptor «Reacciones con IA en la nube» empieza **apagado** aunque haya claves; solo lo enciende el usuario (`docs/DECISIONS.md`: no inferir consentimiento de una opción preseleccionada). El servidor cuenta los mensajes del día y corta en `STICK_DAILY_LIMIT` (propuesta: 100). Al llegar al tope, Stick vuelve al repertorio local y «Su día» lo dice. *Pendiente de confirmar por el usuario: el proyecto no tiene presupuesto fijado.*
- **Qué sale a la nube.** Las frases de control se resuelven en local y nunca salen: parar, no hacer nada, reanudar, «me llamo…», «me gusta…». Todo lo demás va al modelo. *Decisión mía.*
- **Peticiones explícitas.** Los filtros de noche y poca energía siguen valiendo solo para la autonomía. Ante un mensaje, el modelo recibe el repertorio completo de la portada más las órdenes directas, junto con la hora y la energía, y puede acceder o negarse con un gesto. Así el modo con IA nunca rechaza lo que hoy funciona sin ella. *Decisión mía.*
- **Tiempos.** Presupuestos separados: 6 s para transcribir y 8 s para el modelo. *Decisión mía.*
- **Claves y modelo.** Se usa el `.env` de la raíz de Moviemaker, cuya plantilla ya trae `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY` y `CLAUDE_MODEL=claude-opus-5-5`. No se crea un segundo archivo ni `STICK_MODEL`; la plantilla gana `STICK_DAILY_LIMIT` y la nota sobre Haiku.
- **Android.** El empaquetado copia `index.html` y `single-app.js` con `network:false`. El código nuevo va en archivos propios y la interfaz se crea solo si `/api/status` responde; el empaquetador los excluye y sus pruebas deben seguir en verde. *Decisión mía.*

## Qué queda para quien lo construya

Nombres internos, los dibujos de 5 × 5 de cada emoción, el texto exacto de las instrucciones del modelo y el reparto de pruebas.

## Comprobación

- Pruebas con `node --test` y dobles de red: validación de la reacción, máquina de estados, cancelaciones, tiempos límite, caída al repertorio local, y rutas del servidor sin llamadas reales.
- Las pruebas actuales siguen en verde.
- Recorrido en navegador de la portada, con y sin servidor.
- **No se puede comprobar una reacción real ni la voz hasta que haya claves.** Se dirá así en `VALIDATION.md`.

## Documentación a actualizar en el mismo cambio

`PRODUCT.md`, `README.md`, `VALIDATION.md`, `docs/DECISIONS.md`, `docs/BACKLOG.md` y un `.env.example`.
