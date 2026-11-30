# Guía de uso detallada

Esta guía reúne el funcionamiento completo de la portada, el archivo de vecinos, los sprites y la validación histórica. La presentación del proyecto está en el [README](../README.md).

La portada `index.html` muestra **un solo cuadrado plano de 48 × 48 píxeles** dentro de una carcasa de juguete: bisel negro, tres botones redondos (cuadrícula, pausa y «Su día») y una barra corta para escribirle o hablarle. «Su día» muestra necesidades, actividades y modo de decisión. No hay catálogo ni vecinos a la vista de entrada.

> Hasta el 26 de noviembre de 2026 la portada tenía título, hora, una frase de pensamiento y un botón «Háblale» que abría el campo de mensajes. Algunos apartados históricos de esta guía y de [VALIDATION.md](../VALIDATION.md) los mencionan; la interfaz actual se describe en «Aspecto de juguete».

**Cuadrícula** activa una retícula tenue de una celda por píxel, con guías cada ocho y el recuento **48 × 48 = 2.304 píxeles**. La preferencia se guarda; la capa de medida no modifica el bitmap ni las animaciones. Se adapta también al fondo oscuro. La [ruta hacia una pantalla física](../HARDWARE.md) describe opciones y trabajo pendiente; todavía no existe una versión probada en hardware.

La versión de dos personajes y las cien animaciones siguen disponibles en [Vecinos y animaciones](../neighbors.html). La portada ofrece **103 extras que no necesitan viajar a otro cuadrado**: los 90 anteriores, con seis refinados, y 13 actividades añadidas; también conserva las secuencias previas. Su contrato está en [STICK_DAILY_SURFACE.md](contratos/STICK_DAILY_SURFACE.md).

## Habitar todo el cuadrado

La base está en el límite inferior **y = 47**, sin una línea de suelo separada. La figura y los objetos se relacionan con los límites reales de la habitación de 48 × 48: la pelota rebota en la base o la pared, el saco cuelga del techo y la caja llega hasta el borde. Las fuentes de 32 × 32 permanecen intactas.

Las [19 escenas del cuarto](../ROOM_ANIMATIONS.md) reúnen 13 nuevas y seis refinadas: cuerda, pelota al suelo y a la pared, caja, limpieza del cristal y xilófono. Añaden boxeo, DJ, batería, bocata, yoga, ejercicio, estiramiento contra la pared, curiosidad por los bordes y visitas. Las fotografías orientan poses y accesorios; los daños del LCD no se reproducen. Las articulaciones, objetos y tiempos son propios del prototipo.

En **Su día → Probar una actividad**, elige una escena y pulsa **Vamos**. También puedes pedirla en «Háblale»; las frases y duraciones están en el listado. La autonomía puede elegirlas según el estado del personaje.

Las visitas de esta portada son breves animaciones, sin un segundo cerebro independiente. El vecino de arriba se asoma por el techo; no se muestra otro cuadrado. La convivencia con necesidades y decisiones separadas de Stick y Pip permanece en el archivo de vecinos.

## Abrir la mascota

Desde la raíz del repositorio:

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory prototypes/cube-world
```

Abre `http://127.0.0.1:8765/`. La rutina no necesita paquetes ni red. La apertura `file://` también permite las rutinas; para conectar Ollama usa la dirección HTTP local, cuyo origen está permitido por el proveedor instalado. El guardado pertenece al navegador y al origen: el archivo y la dirección HTTP no comparten necesariamente estado.

## Rutinas según la hora

La hora es la del navegador. Stick tiene una personalidad curiosa y juguetona; la energía, el ánimo, la compañía, la curiosidad, la actividad preferida y las últimas acciones orientan sus elecciones.

| Hora local | Rutina |
| --- | --- |
| 06:00–10:59 | Mañana: favorece estirarse y explorar. |
| 11:00–17:59 | Día: más juegos y actividades. |
| 18:00–21:59 | Tarde: lectura y acciones tranquilas. |
| 22:00–05:59 | Noche: favorece dormir y conserva el sueño autónomo. |

Con poca energía elige descanso y la recupera mientras duerme. Fuera de la noche, dormir sólo se ofrece a la rutina y al modelo con energía inferior a 26; una petición explícita de dormir sigue disponible. Al amanecer despierta del sueño autónomo cuando tiene energía suficiente; un sueño pedido por mensaje espera a «despierta». Una orden manual tiene prioridad; al despertarlo de noche deja al menos sesenta segundos antes de volver a decidir por su cuenta. El caminar alterna apoyo y pie elevado según la distancia, con braceo y un balanceo mínimo.

«Pausar» congela animaciones, necesidades y decisiones. Con movimiento reducido empieza en pausa. Una pestaña oculta no avanza la vida de la mascota ni acumula penalizaciones al volver. Puedes pedir «haz malabares», «monta en bici», «limpia los cristales», «duerme» o «despierta». Los mensajes siguen un repertorio local de frases: no son una conversación generativa.

## Un LLM pequeño y local

En esta máquina está instalado **Ollama con `qwen3:0.6b`**, de aproximadamente **523 MB**. El navegador comprueba su disponibilidad al abrir y puede usarlo desde «Su día → Usar IA local». No emplea una API en la nube, claves ni llamadas de pago; la inferencia usa los recursos del ordenador. En otra máquina hace falta tener Ollama y un modelo pequeño compatible instalados para usar esta opción.

El modelo elige únicamente un identificador de acción mediante un JSON con enum cerrado. Recibe hora, necesidades, acción actual, las últimas acciones y un máximo de 24 opciones permitidas que van rotando; no recibe el nombre del usuario ni sus mensajes. **El pensamiento mostrado es una frase revisada vinculada a esa acción**, no texto libre generado por el modelo. El LLM no inventa animaciones ni modifica código.

Se realiza como máximo una consulta por minuto de tiempo activo. Las rutinas locales cubren las decisiones intermedias. Un timeout de cuatro segundos, una respuesta inválida o la ausencia de Ollama mantiene la mascota funcionando con rutinas; una respuesta tardía no reemplaza una orden manual. «Su día» distingue IA preparada, decisión real recibida y funcionamiento mediante rutinas. Puedes desactivar la IA sin detener la mascota o volver a conectarla desde ese panel.

## Reacciones con IA en la nube (opcional)

Stick puede entender mensajes libres, escritos o hablados, y contestar **sin palabras**: un símbolo de emoción junto a la cabeza, de una a tres actividades de su repertorio y un cambio en cómo se encuentra. Lo decide Claude; la voz la transcribe ElevenLabs. El diseño está en [REACTIVE_AGENT.md](../REACTIVE_AGENT.md).

Necesita el servidor local, que guarda las claves y sirve la portada con el agente añadido. Desde la raíz del repositorio:

```bash
node server/stick-server.mjs
```

Abre `http://127.0.0.1:8770/`. El servidor lee `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`, `CLAUDE_MODEL`, `STICK_DAILY_LIMIT` y `STICK_PORT` del archivo `.env` de la raíz de Moviemaker. Sin clave de Anthropic el modo no aparece activo; sin clave de ElevenLabs funciona el texto y no hay micrófono. No instala paquetes.

- **Empieza apagado.** Se enciende en «Su día → Reacciones con IA en la nube». La preferencia se guarda en `stick-reactive-v1`.
- **Qué sale del ordenador:** el texto del mensaje, la hora, las necesidades, el estado del cuarto, los últimos ocho turnos de la sesión y la lista de actividades van a Anthropic; el audio grabado va a ElevenLabs. No se guarda la conversación ni el audio.
- **Qué no sale:** parar, no hacer nada, reanudar, «me llamo…» y «me gusta…» se resuelven en el motor local.
- **Tope:** 100 mensajes al día por defecto. Al llegar, Stick contesta con su repertorio local y «Su día» lo indica. Solo se llama a la nube cuando envías un mensaje; la autonomía sigue con rutinas y Ollama.
- **Voz:** un toque en el micrófono lo enciende y se queda escuchando; otro toque lo apaga. Un detector en el navegador reconoce cuándo empiezas y terminas de hablar (0,9 s de silencio) y solo entonces envía esa frase a transcribir; ruidos cortos se descartan y una frase se corta a los 20 segundos. Mientras Stick piensa o reacciona no abre otra frase. Se apaga solo tras cinco minutos de silencio o al ocultar la pestaña.
- **Estados:** a su aire → escuchando → pensando → reaccionando. Un mensaje nuevo cancela el anterior; «Pausar» cancela todo; si la nube falla o tarda más de 8 segundos, contesta el repertorio local.

Abierta con `python3 -m http.server` o por `file://`, la portada es idéntica a la de antes: `index.html` no cambia y el agente solo lo añade este servidor. Para revisar la interfaz sin claves hay un ensayo con respuestas simuladas: `node tests/reactive-demo-server.mjs 8791`.

## Publicado en Cloudflare

La portada y el agente están publicados como Worker `stick` en `https://stick.olmedcr.workers.dev`. `worker/index.mjs` sirve los archivos de `dist-site/` y las rutas `/api/*`; el tope diario se cuenta en un Durable Object con el día de Madrid. Para volver a publicar, desde `prototypes/cube-world`:

```bash
node tools/build_worker_site.mjs
```

```bash
npx wrangler deploy
```

`dist-site/` contiene solo la portada, sus sprites y el agente: no incluye servidor, pruebas, documentación, referencias fotográficas ni el archivo de vecinos; Ollama no se sondea. Las claves se guardan como secretos del Worker con `npx wrangler secret put ANTHROPIC_API_KEY` y `npx wrangler secret put ELEVENLABS_API_KEY`. La dirección es pública: cualquiera que la conozca puede usarla y, con claves puestas, gastar hasta el tope diario.

## Aspecto de juguete

Desde el 26 de noviembre la portada es una carcasa naranja con bisel negro alrededor del cuadrado, tres botones redondos (cuadrícula, pausa y «Su día») y una barra corta de mensaje con micrófono. Se retiraron de la vista el título, la hora, la frase de pensamiento, la etiqueta de actividad y el recuento de píxeles; siguen disponibles para lectores de pantalla. El cuadrado conserva 288 px (seis por píxel lógico).

## Guardado de la portada

`stick-daily-v1` guarda el estado validado de Stick, la preferencia de autonomía y la opción de IA local. En el primer arranque recupera a Stick desde `stick-pair-v1` o, si no hay pareja disponible, desde `stick-pet-v1`, **sin modificar esas claves anteriores**. No reinicia sus necesidades ni conserva el texto de los mensajes. El estado previo de Pip y la pareja queda en el archivo de vecinos.

La primera entrada a esta portada activa la autonomía solicitada. Las preferencias propias guardadas después se respetan. Un guardado inválido no impide abrir la mascota; si el navegador bloquea el almacenamiento, la interfaz indica que el estado durará la sesión.

## Archivo de vecinos: `neighbors.html`

Los apartados de convivencia, catálogo y estado de pareja que siguen describen la vista anterior conservada en `neighbors.html`. La portada de un solo personaje funciona de forma independiente.

### Dos cubos y actividades compartidas

«Dos cubos» presenta dos cuadrados planos de **64 × 64** en un lienzo de **128 × 64**. Una puerta central los conecta. Stick y Pip tienen identidades estables: durante una visita el visitante cruza al otro cuadrado y después vuelve a su casa. No se crea una copia del personaje.

Selecciona a Stick o a Pip para consultar sus necesidades y dirigirle las animaciones del catálogo. El selector «A quién» permite escribir al seleccionado, a uno concreto o a los dos. Un nombre al principio de la frase también dirige la petición: `Pip, haz malabares` o `Stick, despierta`.

Estas ocho actividades tienen botones propios y frases reconocidas:

| Actividad | Mensaje de ejemplo | Acción compartida |
| --- | --- | --- |
| Saludar | `salúdense` | Se acercan a la puerta y se saludan. |
| Ir de visita | `Pip, visita a Stick` | Pip cruza al cuadrado de Stick, lo saluda y regresa. |
| Pasar la pelota | `pásense la pelota` | Se lanzan una única pelota de un lado al otro. |
| Chocar las manos | `choquen las manos` | Acercan las manos hasta encontrarse. |
| Tirar de la cuerda | `tira de la cuerda` | Tiran de los extremos de una misma cuerda. |
| Mover una caja | `ayúdalo` | Sujetan y desplazan una caja entre ambos. |
| Hacer un regalo | `regálale algo` | El seleccionado entrega un único regalo a su vecino. |
| Bailar juntos | `bailen juntos` | Coordinan pasos y brazos frente a frente. |

Cada escena tiene tres fases: acercarse, realizar la actividad y volver a casa. Al caminar alternan un pie apoyado y otro elevado; la zancada sigue la distancia recorrida, con braceo y un balanceo de un píxel. Quien llega antes espera quieto. Al completarla aumenta la compañía de ambos y la afinidad compartida, con una recompensa única de cuatro puntos de afinidad. Interrumpirla no concede esa recompensa. Con «A su aire» activo pueden proponer encuentros cuando ambos están libres; sus decisiones individuales siguen teniendo en cuenta sus propias necesidades.

«Separar cubos» cancela el encuentro y devuelve a cada uno a su casa, conservando sus estados. «Cada uno a casa» hace lo mismo sin cerrar la conexión. Una orden individual también cancela el encuentro y actúa sobre su destinatario. No empiezan actividades compartidas si alguno está durmiendo, con la luz apagada o con la persiana cerrada: primero hay que despertarlo o abrir su entorno. Las negaciones no inician la actividad mencionada.

«Su mundo» muestra el mapa individual del personaje seleccionado. Al entrar termina el encuentro y no empiezan encuentros autónomos ocultos. Ambos motores individuales siguen avanzando mientras la pestaña está visible y no está pausada.

### Hablar y convivir en el archivo

Elige destinatario, escribe una frase y pulsa Enter. Estos ejemplos individuales están implementados:

| Mensaje | Reacción |
| --- | --- |
| `hola` | Saluda con un gesto. |
| `haz malabares`, `andar en bici` | Hace la actividad solicitada. |
| `salta en la cama`, `sube escaleras` | Reproduce la escena correspondiente. |
| `cierra la persiana`, `abre la persiana` | Cubre o descubre el cuadrado entero del destinatario; en «Su mundo», todo su mapa. |
| `apaga la luz`, `enciende la luz` | Cambia la iluminación y conserva ese estado. |
| `dormir`, `despierta` | Se prepara para dormir y espera a que lo despiertes. |
| `estoy triste`, `me aburro`, `te quiero` | Se sienta contigo, propone un juego o responde con afecto. |
| `¿cómo estás?` | Responde usando su estado actual. |
| `me llamo Ana`, `¿cómo me llamo?` | Recuerda y consulta tu nombre. |
| `me gusta la bici` | Da más peso a la bici en sus próximas decisiones. |
| `para`, `continúa` | Pausa o reanuda. |
| `no hagas nada`, `sigue jugando` | Desactiva o reactiva sus decisiones propias. |

Una petición de actividad tiene prioridad sobre su rutina. Si está durmiendo, pide primero `despierta`; un saludo o una caricia no interrumpen el sueño solicitado. Las negaciones no ejecutan la actividad mencionada. Ante una frase que no reconoce, explica su límite y propone ejemplos.

Con «A su aire» activo, la primera decisión individual llega entre 8 y 12 segundos de tiempo activo. Alternan juego, exploración y descanso; las necesidades, la actividad preferida y sus últimas cuatro acciones influyen en la elección. El motor de convivencia evalúa encuentros cada 12 a 20 segundos activos cuando están libres. Las decisiones son reproducibles con la misma semilla y entradas. Una siesta autónoma termina por sí sola; el sueño pedido por mensaje espera a `despierta`.

La persiana baja sobre el cuadrado completo y queda cerrada; la del vecino conserva su propio estado. En «Su mundo» cubre todo el mapa de 96 × 96. La oscuridad también persiste. La autonomía individual espera mientras su persiana está cerrada o su luz apagada. `Despierta` abre la persiana y enciende la luz del destinatario. «Pausar» congela a ambos, incluidas animaciones, necesidades y decisiones; una orden de actividad vuelve a ponerlos en marcha. «A su aire» controla la autonomía de los dos. Con movimiento reducido, la página empieza en pausa. Ocultar o cerrar la pestaña no acumula deterioro ni penaliza el tiempo fuera.

### 100 animaciones y nueve cuadrados del archivo

El catálogo «100 pequeñas aventuras» añade **100 escenas**, organizadas en diez familias de diez: Entre cuadrados, Deportes, Juegos, Música, Naturaleza, Casa, Taller, Rutina, Curiosidad y Fantasía. Consulta el [listado completo con frases y duraciones](../ANIMATIONS.md). Incluye, por ejemplo, `Limpia los cristales`, `Bota la pelota`, `Toca la guitarra` y `Riega la planta`.

Busca por nombre, objeto o frase, filtra por familia o recorre páginas de doce miniaturas estáticas. Al elegir una, la realiza el personaje seleccionado y aparece su petición en el chat. «Sorpréndeme» elige una escena disponible; la autonomía también incorpora las cien. Las miniaturas permanecen estáticas. Las nuevas escenas usan ocho poses por segundo y duran entre **4,2 y 7,6 segundos**.

Diez escenas permiten viajar; las otras noventa suceden dentro de la celda actual. Cada personaje conserva su propio mundo de tres plantas y tres columnas, visible en «Su mundo». Empieza en el cuadrado central de la planta inferior: pide `Sube al cuadrado de arriba por la escalera`, `Entra por la puerta de la derecha` o `Trepa por la cuerda`. La posición cambia al terminar el recorrido y permanece allí. Los bordes rechazan viajes fuera del mapa; cancelar, sustituir o recargar durante un viaje conserva la celda de origen. Pausar congela el recorrido y permite continuarlo. En «Dos cubos» estas escenas de viaje se representan con movimiento local; para ver la escalera, las celdas y el recorrido completo, usa «Su mundo».

Las órdenes del catálogo respetan el sueño y las negaciones. Al solicitar una escena nueva mientras está despierto, abre la persiana y enciende la luz para mostrarla. En «Su mundo», la persiana sigue cubriendo el mapa entero de 96 × 96.

### Estado y recuerdos de la pareja

`localStorage`, bajo la clave `stick-pair-v1`, guarda por separado el estado de cada mascota —necesidades, entorno, posición alcanzada y recuerdos limitados— junto con conexión, selección, autonomía, afinidad y vista elegida. Los recuerdos individuales incluyen nombre del usuario, una actividad preferida, cuatro acciones recientes y contadores acotados. No guarda la conversación. El historial visible conserva como máximo 40 mensajes en memoria y desaparece al recargar. «Empezar de nuevo» reinicia a los dos, su relación y ese historial.

Al abrir por primera vez esta versión, si no existe un estado de pareja válido, recupera el estado anterior de Stick desde `stick-pet-v1` y crea a Pip. La clave anterior se conserva como respaldo de migración y deja de recibir actualizaciones de la pareja.

El estado guardado se valida al abrir. Los valores inválidos se descartan o vuelven a valores iniciales. Las actividades pendientes no se repiten al recargar, salvo el estado de sueño: ambos vecinos reaparecen en sus casas sin encuentros u objetos en tránsito. Un viaje individual interrumpido no cambia la celda guardada de origen. Si el navegador impide guardar, la aplicación sigue funcionando durante la sesión y lo indica en pantalla. Los mensajes se muestran como texto, sin ejecutar HTML, y admiten hasta 500 caracteres.

## Sprites y archivo de cubos

«Dos cubos» usa un lienzo de **128 × 64**; «Su mundo», uno de **96 × 96** dividido en nueve cuadrados de **32 × 32**. Los sprites conservan sus matrices nativas sin suavizado. Pip añade una pequeña gorra durante el dibujo, sin alterar los archivos o matrices fuente. La biblioteca previa contiene dieciocho secuencias y 358 fotogramas: 202 extraídos intactos del PNG y los cuatro GIF, y 156 de seis actividades propias. Los GIF conservan orden, posiciones, duraciones y polaridad; «Dormir» mantiene fondo oscuro. Los recortes PNG conservan los píxeles del personaje. Su centrado inferior y tiempos de 110 ms —440 ms en celdas STILL— son decisiones del prototipo porque el sheet no aporta esos metadatos.

Las seis actividades de `activities.js` son bici, malabares, cama, escaleras, persiana y luz. Copian cabeza y torso de Scratch Head; articulaciones, accesorios y tiempos son propios. No son secuencias recuperadas de Radica. El archivo de cubos usa `motion` («Gesto alterno»). En la mascota plana, el caminar tiene una articulación propia ligada a la distancia; conserva cabeza y torso de la referencia y no es un ciclo recuperado del hardware.

La versión anterior está en **`cube.html`**, accesible mediante «Archivo de sprites». Conserva dos cubos, conexión, visitas, controles de actividades, explorador de fotogramas y descarga PNG/JSON. Su lógica es independiente de la mascota. Allí cada LCD y su persiana miden 32 × 32. Sus exportaciones conservan las 18 secuencias anteriores; no incluyen las 100 escenas nuevas.

El atlas exportado desde ese archivo mide **256 × 1440 px**: ocho columnas, celdas de 32 × 32 y secuencias en el orden de `CubeSprites.names`. Las celdas claras usan tinta negra sobre transparencia; las oscuras conservan fondo negro y tinta blanca. El JSON v2 guarda `kind`, `scene`, `durationMs`, `background`, `bitmap`, fuente y coordenadas del atlas. Los recortes PNG añaden `sourceRect`, `offset` y `markers`; las actividades llevan `kind: "authored"` y `scene: true`.

## Estructura e importación

- `index.html`, `single.css`, `single-app.js`, `single-renderer.js`: un cuadrado central, controles desplegables y guardado diario.
- `daily-brain.js`: rutinas según la hora y coordinación del proveedor; `local-mind.js`: adaptador de Ollama local.
- `room-scenes-play.js`, `room-scenes-space.js`, `room-scene-xylophone.js` y `room-animations.js`: diecinueve escenas para los límites reales del cuadrado, usadas sólo en la portada; [ROOM_ANIMATIONS.md](../ROOM_ANIMATIONS.md) describe sus frases y duración.
- `neighbors.html`, `pet.css`, `pet-app.js`: archivo de los dos vecinos, conversación efímera, render y almacenamiento de pareja.
- `pet-engine.js`: necesidades, reconocimiento de frases, memoria y decisiones; sin DOM ni red.
- `duo-engine.js`: coordinación de dos motores individuales, destinatarios, conexión, encuentros y relación; `duo-renderer.js`: dos habitaciones, identidades y objetos compartidos.
- `stick-drawing.js`: pintor de píxeles que conserva cabeza y torso de la referencia; `extra-scenes-a.js` y `extra-scenes-b.js`: cien escenas propias; `extra-animations.js`: catálogo y render temporal.
- `cube.html`, `styles.css`, `app.js`, `simulation.js`: archivo de la versión de cubos y exportaciones.
- `assets/reference/`: copias sin modificar del PNG y los cuatro GIF; el manifiesto registra nombres, tamaños y SHA-256.
- `sheet-data.js`, `assets/imported/gif-data.js`, `activities.js`, `sprites.js`: datos y dibujo de píxeles compartidos por ambas vistas.
- `assets/imported/`: JSON y regiones de recorte; `assets/generated/`: atlas y metadatos derivados.
- [assets/PROVENANCE.md](../assets/PROVENANCE.md): procedencia y decisiones de importación.

La aplicación no necesita paquetes. Las herramientas Python de importación offline requieren **Pillow**. Desde `prototypes/cube-world`:

```bash
python3 tools/import_sheet.py assets/reference/sheet.png
python3 tools/import_gifs.py --help
```

El importador GIF acepta los nombres originales registrados en el manifiesto; sus opciones permiten elegir salidas JSON/JavaScript. Los importadores escriben derivados y comprueban la preservación de fuentes.

Las cien escenas nuevas se dibujan por código; cabeza y torso proceden de la referencia, y objetos, articulaciones y tiempos son propios. No modifican los 202 fotogramas originales. El catálogo de metadatos está en `assets/generated/extra-animations.json`. Para regenerarlo junto con `ANIMATIONS.md`, desde la raíz:

```bash
node tools/export_extra_catalog.cjs
```

El catálogo de esta ampliación vive aparte, en `assets/generated/room-animations.json`. Para regenerarlo junto con `ROOM_ANIMATIONS.md`, sin cargar ni modificar las fuentes:

```bash
node tools/export_room_catalog.cjs
```

## Validación

Desde la raíz del repositorio:

```bash
node --test tests/*.test.cjs
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/daily-browser.cjs
python3 tools/check_local_mind.py
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/duo-browser.cjs
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/extra-browser.cjs
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/pet-browser.cjs
python3 -m unittest discover -s tests -p 'test_*.py'
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/browser.cjs
```

La suite Node incluye rutinas diarias, validación del proveedor, caminar, motores individuales y de convivencia, renderer compartido, ampliación, simulación de cubos y actividades. `daily-browser.cjs` comprueba la portada; `check_local_mind.py` hace tres consultas sintéticas al modelo real de Ollama y comprueba CORS, sin usar mensajes personales. `duo-browser.cjs` comprueba la integración de los dos personajes; `extra-browser.cjs`, las cien escenas y el mundo individual; `pet-browser.cjs`, las interacciones básicas. Python verifica la importación; `browser.cjs` apunta al archivo `cube.html`. Las pruebas de navegador requieren Chrome y Playwright en desarrollo y guardan capturas en `.impeccable/review/`. Consulta [VALIDATION.md](../VALIDATION.md) para distinguir resultados de esta entrega y verificaciones anteriores; los comandos documentados no implican por sí solos una ejecución aprobada.

## Pendiente y límites

La portada y el archivo de vecinos se ejecutan localmente; no existe conexión entre dispositivos ni usuarios remotos. No están implementados conversación generativa, aprendizaje abierto, audio, exportación de vídeo, firmware original, todas las personalidades o minijuegos de Radica, ni compatibilidad con hardware físico. Safari y Firefox no se han validado. El texto en español se reconoce mediante frases y palabras previstas, sin comprensión general ni ejecución de nuevas acciones inventadas. Pip, las ocho escenas compartidas y sus tiempos son creaciones del prototipo.

Los originales permanecen intactos. No se han incorporado grabaciones, credenciales ni enlaces privados, y el prototipo no se ha publicado.
