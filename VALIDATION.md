# Validación de Stick

## Juguete, despertar y Cloudflare: 26–27 de noviembre de 2026

`node --test tests/*.test.cjs tests/*.test.mjs android/tests/bundle.test.cjs` → **233 de 233**. Nuevas respecto al apartado siguiente: margen de un minuto al despertarlo de noche por mensaje (antes volvía a dormirse a los 18 s), transcripción con tope propio, «Entendí» que no se arrastra a mensajes escritos, y cinco del manejador del Worker (`tests/stick-worker.test.mjs`).

Rediseño comprobado en el navegador integrado a 800 px y 375 px: carcasa, bisel, tres botones operativos, barra corta, «Su día» desde el tercer botón, sin desbordamiento, lienzo a 288 px. Los scripts Playwright anteriores (`tests/daily-browser.cjs` y similares) esperan el botón «Háblale» y el panel oculto: **no se han actualizado ni ejecutado** (no hay Playwright en esta máquina).

Publicación: `https://stick.olmedcr.workers.dev` responde la portada con el agente; `/api/status` devuelve `text:false` porque no hay secretos; otro origen recibe 403; `.env`, servidor, pruebas y documentación devuelven 404. Con las claves ya puestas como secretos, `/api/status` devuelve `text:true`, `voice:true` y el contador real pasó a 1 tras el primer mensaje. El usuario confirmó el 27/11/2026 que un mensaje escrito produjo una reacción con gesto de `claude-opus-5-5` en la web publicada. **Sigue sin comprobarse la voz real** (transcripción de ElevenLabs y micrófono) y no se ha medido la latencia.

## Stick reactivo: 26 de noviembre de 2026

```bash
cd prototypes/cube-world
node --test tests/*.test.cjs tests/*.test.mjs android/tests/bundle.test.cjs
```

**225 pruebas, 225 aprobadas.** De ellas, 41 son nuevas: 23 del contrato, `enact` y la máquina de estados (`tests/reactive-agent.test.cjs`), 3 del símbolo en el dibujo (`tests/reactive-renderer.test.cjs`), 5 de los proveedores (`tests/stick-providers.test.mjs`) y 10 del servidor (`tests/stick-server.test.mjs`). Todas usan dobles de red: **no se hizo ninguna llamada real a Anthropic ni a ElevenLabs**. Las 184 pruebas anteriores, incluidas las ocho del empaquetado Android, siguen en verde; `index.html` y `tools/bundle_android.cjs` no cambian.

Recorrido en el navegador integrado contra `tests/reactive-demo-server.mjs` (portada real, proveedores simulados): interruptor apagado al abrir y mensaje resuelto en local sin petición a `/api/react`; al encenderlo, pensando → reaccionando → a su aire con símbolo y cola de acciones; `#talk-reply` vacío durante la reacción; contador «n de N mensajes hoy»; fallo del proveedor y tope diario con caída al repertorio local y aviso; Stick dormido que solo responde a despertar; símbolo legible con luz y a oscuras; 375 px sin desbordamiento. La voz se ejercitó con un flujo de audio sintético en lugar del micrófono: grabación al mantener pulsado, «Entendí: …», pulsación corta sin llamada y permiso denegado con el botón desactivado y el texto operativo.

**No comprobado:** una reacción real de Claude y su latencia, la transcripción real en español, el micrófono con voz real y el permiso del navegador real, por no haber claves en este entorno. No hay Playwright en esta máquina, así que el recorrido de navegador no queda como script repetible.

## Cuadrícula de inspección: 6 de noviembre de 2026

El control «Cuadrícula» añade una capa CSS tenue, con 48 columnas, 48 filas, guías cada ocho y el recuento de 2.304 píxeles. Se guarda como `settings.showGrid` en el estado existente y cambia a líneas claras con fondo oscuro. Las matrices, el renderer y las animaciones permanecen intactos.

```bash
node --check single-app.js
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tools/review_grid.cjs
```

**7 de 7 comprobaciones aprobadas en Chrome real**: guardados anteriores sin la preferencia nueva; bitmap y memoria idénticos al alternar en pausa; manejo con Espacio; persistencia tras recarga; lienzo centrado en 320, 390 y 1440px sin desbordamiento y con controles de 44px; retícula clara durante el sueño; carga sin errores JavaScript, HTTP ni conexiones fallidas. Se inspeccionaron juntas las capturas de escritorio, móvil y fondo oscuro. [Informe](.impeccable/review/grid-review.json), [detalle de la retícula](.impeccable/review/grid-closeup.png), [móvil](.impeccable/review/grid-390.png).

Las primeras cargas de prueba tuvieron conexiones reiniciadas y scripts incompletos. Se reinició el servidor estático local en el mismo puerto, con HTTP/1.1 y cola de conexiones ampliada; el pase final y la pestaña de la aplicación cargaron correctamente. No se repitieron las pruebas completas de escenas ni las del LLM para este cambio visual. La propuesta de [hardware](HARDWARE.md) se apoya en documentación de fabricantes; no se ha programado ni probado una placa física.

## Xilófono: 6 de noviembre de 2026

La portada usa una escena de ocho segundos con seis láminas graduadas, dos mazas alternadas y soporte hasta el borde inferior. El hueco central separa las láminas de la figura. El pintor conserva la cabeza y el torso fuente. Son **19 escenas del cuarto: 13 nuevas y 6 refinadas**; el total sigue siendo 103 extras. El xilófono anterior permanece en el archivo de cien escenas.

```bash
node --test tests/room-scenes.test.cjs
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tools/review_xylophone.cjs
```

**10 de 10 pruebas focales Node aprobadas** (406 ms), incluidas todas las escenas del cuarto y una comprobación del contacto del xilófono: ambas manos alternan, recorren las seis láminas y levantan la maza después de cada golpe. Se verifican las coordenadas sin depender del recorte. **4 comprobaciones en Chrome real aprobadas**: orden y selector en 390 y 1440 px, un cuadrado centrado, ningún desbordamiento ni error JavaScript, y 64 poses dentro de 48×48, de las que 42 son distintas. [Informe de la revisión](.impeccable/review/xylophone-review.json).

Se inspeccionaron las [seis fases de contacto](.impeccable/review/xylophone-contact.png), la comparación y la escena en el navegador de la aplicación. La [comparación animada](.impeccable/review/xylophone-comparison.gif) dura ocho segundos a ocho fotogramas por segundo; cada versión repite su duración propia (5,8 s antes y 8 s después). Los derivados se generan con Chrome y FFmpeg existente, sin instalar dependencias. El archivo completo `room-scenes-play.js`, que contiene la batería aprobada, conserva su SHA-256 `cc7a2a8109949acdb9f1ac43411c9c28bd96ab30f44f37595629f2a37ee8a7bd`; `extra-scenes-a.js` también conserva el suyo.

Las fotografías orientan la separación de la silueta, el apoyo en el borde y la proporción. La foto del músico no identifica inequívocamente un xilófono: este instrumento y sus tiempos son una interpretación propia. No se ha cambiado de nuevo el tamaño del hábitat ni se ha contrastado el ritmo con una grabación del juguete. `room-browser.cjs` se ha adaptado al catálogo de 19 escenas y su sintaxis está comprobada, pero esta ronda usa la prueba focal; no se repitió la prueba completa de Chrome ni la del proveedor LLM. Las evidencias anteriores se conservan debajo.

## Cuadrado compacto: comprobación final del 5 de noviembre de 2026

La superficie actual es de **48×48 píxeles nativos** y se muestra a **288×288 px**, o 240×240 px en un viewport de 320 px. Se ha reducido el espacio alrededor del personaje: su figura conserva los píxeles y la escala previa, sin encogerla. Los pies apoyan en la última fila, `y=47`, y las paredes y el techo se han ajustado a los límites nuevos. Las dieciocho escenas, los objetos y las visitas se mantienen dentro del cuadro.

```bash
node --test tests/room-scenes.test.cjs
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/room-browser.cjs
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tools/render_room_preview.cjs
```

**158 de 158 pruebas Node aprobadas** en el pase conjunto final (604 ms), además del pase focal de **9 de 9 comprobaciones** después de compactar. El barrido del pintor comprueba coordenadas crudas de todas las poses sin depender del recorte: los límites lógicos de las escenas se trasladan al mundo visible y deben quedar entre 0 y 47. Los contactos de pelota, los apoyos y la persiana usan el borde nuevo. También se verifica que el reposo conserve exactamente el número de píxeles de su fotograma fuente, además de las órdenes, interrupciones y fuentes intactas cubiertas por la batería existente.

**8 de 8 comprobaciones en Chrome real aprobadas**, con **1.640 fotogramas**, dos colores y ningún error JavaScript. Se inspeccionaron juntos el escritorio, móvil y cuatro fases de cada escena. El [informe actual](.impeccable/review/room-browser-results.json) registra el cuadrado centrado sin desbordamiento a 320, 390, 793 y 1440 px de ancho; los lados visibles fueron 240, 288, 288 y 288 px respectivamente. Las capturas [de escritorio](.impeccable/review/room-desktop.png), [de móvil](.impeccable/review/room-mobile.png) y los [contactos de juegos](.impeccable/review/room-contact-1.png) y [del espacio](.impeccable/review/room-contact-2.png) corresponden ya al cuadrado de 48×48.

La [vista previa GIF](.impeccable/review/room-preview.gif) también está actualizada: 312×334 px de archivo, cuadrado visible de 288 px, 96 fotogramas, 12 segundos y 54.634 bytes. No se instalaron dependencias. El comprobador `daily-browser.cjs` se adaptó a las dimensiones nuevas, pero **no se volvió a ejecutar esa batería ni se consultó de nuevo al LLM en este ajuste visual**; la evidencia del proveedor real descrita debajo pertenece al pase anterior. Safari, Firefox y BFCache no se declaran probados.

Los apartados siguientes conservan el historial de las dimensiones y comprobaciones anteriores. Los archivos `room-*` enlazados en ellos se han actualizado con esta última comprobación.

## Animaciones del cuadrado: 5 de noviembre de 2026, tarde

La base del personaje llega a la última fila del lienzo, `y=63`; ya no se dibuja una plataforma interior. La portada añade **18 escenas para el cuadrado completo: 13 nuevas y 5 refinadas**, con 103 actividades adicionales disponibles en total. El archivo previo conserva sus cien escenas y sus fuentes. Las poses y los tiempos nuevos son creaciones del prototipo basadas en las fotos aportadas; no se presentan como animaciones extraídas del hardware ni reproducen el daño del LCD de referencia.

```bash
node --test tests/*.test.cjs
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/room-browser.cjs
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/daily-browser.cjs
```

**158 de 158 pruebas Node aprobadas**, incluidas las nueve nuevas de `room-scenes.test.cjs`. Comprueban las dieciocho órdenes y su finalización, límites de todos los fotogramas sin ocultar coordenadas por el recorte Canvas, secuencias distintas, contacto y retorno de las pelotas en el borde inferior y lateral, pies en la base, ausencia de línea de suelo, oscuridad y persiana completas, pausa e interrupción de visitantes, fuentes intactas y disponibilidad de las escenas para el controlador diario y su proveedor. Los dobles del proveedor usados aquí no acreditan por sí solos Ollama real.

**8 de 8 comprobaciones de escenas aprobadas en Chrome real**, sin errores JavaScript. El informe [room-browser-results.json](.impeccable/review/room-browser-results.json) registra **1.640 fotogramas** dibujados a ocho poses por segundo, con coordenadas enteras dentro de 64×64 y sólo dos colores. Verifica las dieciocho frases mediante el campo de texto, el selector de «Su día», pausa e interrupción de visitas, retorno a la autonomía y cuatro tamaños sin desbordamiento: 320×844, 390×844, 793×1000 y 1440×1000. Se inspeccionaron conjuntamente [escritorio](.impeccable/review/room-desktop.png), [móvil](.impeccable/review/room-mobile.png) y cuatro fases de cada escena en [contactos de juegos](.impeccable/review/room-contact-1.png) y [contactos del espacio](.impeccable/review/room-contact-2.png).

**14 de 14 comprobaciones de regresión diaria aprobadas**. El informe [daily-browser-results.json](.impeccable/review/daily-browser-results.json) confirma una llamada HTTP real por CORS a `qwen3:0.6b`: recibió seis escenas del cuarto dentro del máximo de 24 opciones y eligió `motion` de día a los **2,40 s desde el inicio del controlador**. No se simularon respuestas del modelo. Las comprobaciones conservan la prioridad manual, los guardados, las fuentes y el movimiento reducido. La vuelta por historial dejó el controlador activo; Chrome no utilizó BFCache en ese recorrido y no se declara probado ese modo. Las capturas e informes `daily-*` se han actualizado con esta ampliación; los tiempos descritos en el apartado anterior de la primera portada son históricos.

La única corrección visual de esta ronda fue usar tinta en el botón «Vamos» también al pasar el puntero. Una confirmación focal en Chrome obtuvo texto `rgb(48, 59, 50)` sobre `rgb(228, 232, 217)`. No se repitió la batería después de ese cambio de color.

La revisión final de frases priorizó las escenas del cuarto cuando comparten una palabra con el archivo. Se comprobaron «batería», «haz ejercicio de stretching», «juega con una pelota» y «tócate la cabeza», conservando el GIF fuente de esta última. Después se aprobaron las 37 pruebas focales de escenas y del motor de mascota; las nueve de escenas incorporan también esas variantes. La recarga en el navegador de la aplicación confirmó «IA local conectada» y permitió elegir yoga desde «Su día».

```bash
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tools/render_room_preview.cjs
```

La [vista previa animada](.impeccable/review/room-preview.gif) contiene seis escenas reales: 96 fotogramas, 12 segundos y 57.738 bytes. Se generó con Chrome y FFmpeg ya instalado, mediante lista de argumentos y un límite de 30 segundos, sin añadir dependencias ni alterar las fuentes. Es una selección de fragmentos de las secuencias, no un render de todos sus ciclos completos.

Safari y Firefox siguen sin validar. Las visitas son escenas temporales dentro del único cuadrado, no conexión física ni sincronización con otro dispositivo. No se ha añadido conversación generativa, publicación remota ni llamadas de pago.

## Primera portada diaria: 5 de noviembre de 2026, evidencia anterior

La portada actual es `index.html`: un personaje en un lienzo central de 64 × 64. Los dos vecinos y el catálogo completo siguen en `neighbors.html`; la simulación anterior está en `cube.html`. El contrato actual es [STICK_DAILY_SURFACE.md](docs/contratos/STICK_DAILY_SURFACE.md). Los resultados de octubre se conservan como evidencia histórica más abajo.

```bash
node --test tests/*.test.cjs
```

**149 de 149 pruebas Node aprobadas** en el pase conjunto final de esta entrega: 115 anteriores, 9 del caminar, 18 del controlador diario y 7 del adaptador local; sin fallos, en 485 ms. Las 18 diarias cubren los límites horarios y medianoche, inicio autónomo sin simular caricias, acciones permitidas sin viajes, privacidad del contexto, recuperación con poca energía, sueño nocturno y amanecer, sueño solicitado, exclusión del sueño diurno con energía suficiente, prioridad manual de sesenta segundos al despertar, pausa, determinismo, validación de respuestas, consulta máxima por minuto, interrupciones, timeout y límites de tiempo y eventos. Los casos de proveedor de esas pruebas usan dobles controlados y no acreditan por sí solos un modelo real.

### Modelo local real

```bash
python3 tools/check_local_mind.py
```

El adaptador se ha probado contra **Ollama real con `qwen3:0.6b`**, sin API de pago. El informe [daily-local-mind-real.json](.impeccable/review/daily-local-mind-real.json) se conserva como derivado de la comprobación realizada a las `2026-11-05T12:24:10.098Z`. Usa datos sintéticos y registra estas respuestas reales:

| Hora de prueba | Periodo | Acción elegida | Latencia observada |
| --- | --- | --- | --- |
| 09:00 | `morning` | `stretch` | 289 ms |
| 15:00 | `day` | `motion` | 173 ms |
| 23:00 | `night` | `sleep` | 140 ms |

El modelo sólo generó la acción; las frases mostradas se construyeron a partir de textos revisados vinculados a cada acción. Estas tres observaciones no garantizan una latencia constante ni prueban conversación libre. La comprobación también verificó que la API acepta el origen local del prototipo. **La API y su cabecera CORS no sustituyen la integración de navegador.** No se volvieron a ejecutar consultas al preparar esta documentación.

### Navegador de la nueva portada

```bash
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/daily-browser.cjs
```

**14 de 14 comprobaciones aprobadas en Chrome real**, con apertura HTTP en `http://127.0.0.1:8765/`, sin fallos ni errores JavaScript en el pase final del 5 de noviembre. El informe [daily-browser-results.json](.impeccable/review/daily-browser-results.json) registra la primera decisión mediante una respuesta HTTP real de Ollama por CORS: `qwen3:0.6b`, origen `local-llm`, acción `motion` de día a los 2,30 s desde el inicio del controlador. No se simularon respuestas del modelo; esta observación no garantiza una latencia constante.

El pase confirma un único lienzo de 64 × 64, conversación y detalle cerrados al abrir, petición de malabares por el campo de texto, foco al abrir y al cerrar con Escape, caminar con alternancia de apoyos sin deslizamiento del pie plantado, pausa con píxeles inmóviles, continuación autónoma sin el modelo, prioridad manual de doce segundos, persiana que cubre las 64 filas, orden de parar y reanudación. Comprueba persistencia sin historial de mensajes, migración desde la pareja y recuperación del legado ante JSON dañado sin modificar los respaldos, preferencia de movimiento reducido, 202 fotogramas fuente intactos y disponibilidad de las cien escenas.

La navegación de ida y vuelta desde el archivo de vecinos mantuvo el controlador activo. Chrome no utilizó BFCache en ese recorrido, por lo que ese modo de restauración concreto no se declara probado. La portada no presenta desbordamiento y el centro del lienzo coincide con el del viewport en los cuatro tamaños comprobados: **320 × 844, 390 × 844, 793 × 1000 y 1440 × 1000 px**. Se inspeccionaron las capturas [escritorio](.impeccable/review/daily-desktop.png), [móvil](.impeccable/review/daily-mobile.png) y [fases del caminar](.impeccable/review/daily-walk.png). Safari y Firefox siguen sin validar.

Una ejecución previa tuvo una carga incompleta de scripts y falló antes de iniciar la aplicación (`StickExtras is not defined`). La comprobación de red posterior recibió todos los scripts con HTTP 200 y el pase completo siguiente aprobó los catorce bloques. No se alteró el producto para ocultar ese fallo aislado; el pase final no demuestra que el servidor de desarrollo sea inmune a fallos de carga.

La rutina del navegador permanece disponible sin Ollama. Se conservan los originales y las claves de guardado anteriores; la portada usa `stick-daily-v1`. No hay publicación remota, sincronización entre dispositivos ni llamadas de pago.

## Historial conservado

27 de octubre de 2026. Evidencia histórica de la ampliación de convivencia:  convivencia de dos personajes, con un lienzo de 128 × 64 en «Dos cubos» y el mapa individual de 96 × 96 conservado en «Su mundo». El archivo anterior queda en `cube.html`; los importadores y datos originales se conservan. Los resultados de las ampliaciones anteriores se identifican expresamente como históricos más abajo.

## Archivo de vecinos: ejecución del 27 de octubre

```bash
node --test tests/duo-engine.test.cjs tests/duo-renderer.test.cjs
```

**115 de 115 pruebas Node aprobadas**, sin fallos, en la suite conjunta. Incluye las 85 anteriores y **30 nuevas**: 21 del motor de convivencia y 9 del renderer. La ejecución focal de los dos módulos también aprobó las 30. Las pruebas Node no se presentan como sustituto de la integración de interfaz en un navegador real.

Las 21 del motor cubren identidades y necesidades independientes; las ocho escenas con acercamiento, actividad y regreso; visitas en ambas direcciones sin duplicados; recompensa de afinidad una sola vez; pausa de ambos motores; cancelación en las tres fases al desconectar; interrupción por orden individual; destinatarios y nombres; sueño, oscuridad y persiana; negaciones; límites de entrada, tiempo y eventos; validación de estado guardado; restauración en casa sin objetos en tránsito; copias independientes; autonomía reproducible; respeto a actividades manuales; reinicio e identidad de respuestas de Pip. También comprueban que «Su mundo» evita iniciar encuentros autónomos mientras las rutinas individuales avanzan, que una actividad reanuda ambos motores y que desactivar la autonomía también desactiva la social.

Las 9 del renderer comprueban el lienzo plano de 128 × 64, puerta conectada o cerrada, dos personajes por escena, un único objeto compartido, trayectoria y receptor de la pelota, transferencia del regalo, coincidencia de las manos y continuidad de la cuerda. Verifican la gorra de Pip sin alterar la salida anterior, límites de las cien actividades, representación local de viajes, persianas completas por habitación, oscuridad independiente y coordenadas finitas sin modificar las fuentes. Usan un contexto de píxeles de prueba; no sustituyen la inspección de Chrome ni demuestran por sí solas la integración visual.

**15 de 15 comprobaciones de pareja aprobadas en Chrome real**, sin fallos ni errores JavaScript, con apertura `file://`. El informe `.impeccable/review/duo-browser-results.json` confirma dos identidades, ocho juegos completos, visitas en ambas direcciones, objetos únicos, necesidades independientes, selección, nombres y destinatarios. Comprueba una respuesta por personaje cuando se habla a ambos, pausa conjunta, cancelación sin recompensas, órdenes individuales que interrumpen encuentros, bloqueo por sueño/oscuridad/negación y disponibilidad de las cien aventuras para Pip sin cambiar el estado de Stick.

También verifica el mapa individual sin encuentros ocultos, persistencia de estados y relación sin historial de mensajes, migración del estado anterior de Stick, recuperación de almacenamiento dañado y validación de valores. Ambos cuadrados conservan su proporción y no hay desbordamiento horizontal a **320, 390, 793, 1280 y 1440 px**; el movimiento reducido pausa a los dos. Las capturas actuales son `duo-desktop.png`, `duo-mobile.png`, `duo-user.png` y sus versiones `-full.png`. `duo-scenes.png` recoge las ocho escenas compartidas.

**Regresiones de Chrome ejecutadas de nuevo en esta entrega:** `extra-browser.cjs` aprueba **15 de 15 comprobaciones**, incluidas las cien órdenes, **4.730 muestras de render**, cinco archivos fuente conservados y 202 fotogramas originales intactos. Su informe actualizado es `.impeccable/review/extras-browser-results.json`. `pet-browser.cjs` también aprueba el recorrido completo de la mascota individual en «Su mundo», incluidas entradas, sueño, entorno, recuerdos, pausa, autonomía y movimiento reducido. Las capturas `extras-*` y `pet-*` generadas por estos dos scripts corresponden ahora a la regresión de la vista individual dentro de esta implementación.

El pase focal final también **aprobó la recuperación del respaldo `stick-pet-v1` cuando el JSON de `stick-pair-v1` está corrupto**, conservando memoria, necesidades, mapa, persiana, autonomía y la clave original. El informe reúne así **15 comprobaciones del pase completo y una focal adicional**. Registra además la confirmación visual a 390, 793 y 1440 px después del ajuste de contraste, con las tres capturas `duo-mobile.png`, `duo-user.png` y `duo-desktop.png` actualizadas.

Comandos de integración y regresión:

```bash
node --test tests/*.test.cjs
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/duo-browser.cjs
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/extra-browser.cjs
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/pet-browser.cjs
```

## Cien animaciones: resultados de la entrega anterior

```bash
node --test tests/*.test.cjs
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/extra-browser.cjs
```

**85 pruebas Node aprobadas en esa entrega**: las 68 previas más 17 de `extra-pet-engine.test.cjs`. Las nuevas pruebas cubren cien acciones por instancia, reconocimiento de las cien frases, prioridad de frases específicas, validación y aislamiento del catálogo, negación y preferencias, ejecución por ID, pausa/sueño, apertura del entorno, viajes que llegan sólo al terminar, interrupciones, bordes, posición persistente sin retomar recorridos, restauración validada, autonomía reproducible dentro del mapa, descanso y reinicio.

**Chrome real aprobado en aquella entrega** con apertura `file://`: catorce comprobaciones, sin fallos ni errores JavaScript. Verificó exactamente cien IDs y órdenes, diez familias de diez, las cien órdenes ejecutables y **4.730 muestras de render a ocho poses por segundo**. Todas las secuencias tenían movimiento, firmas distintas y coordenadas finitas; esto no sustituye una comprobación visual de cada pose. Confirmó además cinco archivos fuente conservados mediante hashes y los 202 fotogramas originales intactos. El informe del mismo nombre se ha actualizado con la regresión de pareja descrita arriba.

El pase comprueba paginación, filtros, búsqueda con acentos, estado vacío, selección, escaleras y puertas, límites superior/inferior/laterales, cancelación sin traslado residual, «Sorpréndeme» dentro del mapa y posición conservada al recargar. También sueño/despertar, persiana de 96 × 96, pausa inicial con movimiento reducido y lienzo cuadrado sin desbordamiento a **320, 390, 793, 1280 y 1440 px**.

La revisión independiente detectó suavizado en las miniaturas de viajes. Se corrigió el dibujo a coordenadas enteras sobre lienzos nativos de 96 × 72 y se eligió una fase que separa las puertas del personaje. El 27 de octubre, el pase focal `PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/extra-browser.cjs --thumbnails-only` aprobó las diez miniaturas con exactamente dos colores y ambas puertas como componentes separados. Esa comprobación se incorporó al pase completo de quince comprobaciones que se ha repetido en la entrega actual.

Las capturas de interfaz `extras-desktop.png`, `extras-mobile.png`, `extras-user.png` y sus versiones `-full.png`, en `.impeccable/review/`, se regeneran con cada pase completo; ahora muestran la regresión individual de esta entrega. Diez hojas `extras-contact-<familia>.png` reúnen cuatro fases de cada escena. Los metadatos guardados en `assets/generated/extra-animations.json` y `ANIMATIONS.md` corresponden a las cien escenas propias; el atlas anterior de 358 fotogramas no las incluye.

## Cobertura previa incluida en la suite actual

```bash
node --test tests/*.test.cjs
```

**68 pruebas aprobadas entonces e incluidas en las 85 de la ampliación anterior**: 28 del motor de mascota, 35 de la simulación de cubos y 5 de las actividades. Los archivos se mantienen en la suite conjunta actual.

Las 28 de `pet-engine.test.cjs` cubren decisión inicial entre 8 y 12 segundos, determinismo, variedad y espaciado de acciones en diez minutos simulados, frases con acentos, seis actividades solicitadas, negaciones, prioridades, sueño solicitado y siesta autónoma, necesidades acotadas, entorno persistente, pausa, autonomía, reacciones sociales y respuesta a texto desconocido. También verifican límites de entrada y tiempo, nombre y preferencia, serialización sin conversación, estado guardado adversarial, ausencia de contaminación de prototipos, recarga sin penalización por tiempo real, memoria/eventos acotados, reinicio y copias independientes.

Las 35 de `simulation.test.cjs` verifican el motor anterior: visitas, interrupciones, pausa, tiempos inválidos, prepararse → dormir → despertar, actividades y duración, luces/persianas persistentes, cancelación, reinicio y copias del estado. Las 5 de `activities.test.cjs` comprueban los 156 fotogramas propios, límites de 32 × 32, tiempos finitos, copia de cabeza/torso, fondos y determinismo sin modificar fuentes. La persiana termina cubierta, coincide con su bitmap persistente y oculta las filas del personaje durante el descenso.

## Regresión de la mascota individual: entrega anterior

```bash
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/pet-browser.cjs
```

**Aprobado en Chrome real**, con contexto temporal y apertura directa `file://`, después de adaptar la comprobación al lienzo actual de **96 × 96**. Verifica ausencia de cubos en portada, entrada mediante Enter, saludo y actividades previas, fin de escenas, persiana y luz persistentes, dormir/despertar, negaciones y respuesta desconocida. Confirma que mensajes con HTML quedan como texto sin ejecutar código, el límite de 500 caracteres, nombre persistido sin historial del chat, pausa estable, decisiones autónomas, reacción al tocar, recuperación de almacenamiento corrupto y pausa inicial con movimiento reducido.

No hubo errores JavaScript ni desbordamiento horizontal a **320, 390, 768, 1280 y 1440 px**. El lienzo mantiene proporción cuadrada y suavizado desactivado. Los **202 fotogramas originales** siguen iguales a los datos importados.

Las capturas de regresión `pet-desktop.png`, `pet-mobile.png`, `pet-conversation.png` y `pet-blinds.png` se han vuelto a generar durante el pase actual de «Su mundo». `pet-ready.png`, `pet-user-793.png` y `pet-review.md` se conservan como evidencia histórica de la primera vista de 96 × 64. La nueva vista compartida está documentada por las capturas `duo-*`.

## Verificaciones anteriores conservadas

Los siguientes resultados corresponden a la entrega de sprites y cubos, previa a la mascota. No se presentan como una nueva ejecución de la mascota.

```bash
python3 -m unittest discover -s tests -p 'test_*.py'
PLAYWRIGHT_MODULE=/ruta/al/modulo/playwright node tests/browser.cjs
```

**20 pruebas Python aprobadas**, con Pillow, en la entrega de importación. Cubren cada píxel y duración de los 102 fotogramas GIF, duplicados, polaridad, límites, protección contra sobrescritura y preservación de fuentes; también los 100 recortes PNG, offsets, exclusión de bordes y transparencia, y correspondencia JSON/JavaScript. La pose quieta del PNG coincide con el primer fotograma de Scratch Head al situarla en un lienzo de 32 × 32. Los importadores y datos extraídos no han cambiado en la entrega de mascota.

La prueba anterior de **Chrome aprobó la versión de cubos**: comparó los 358 fotogramas píxel por píxel en exportación y render LCD, comprobó tiempos y metadatos, controles, conexión/visitas, escenas y descargas. Verificó la persiana completa de 32 × 32, su persistencia durante 60 segundos simulados y la reapertura; también oscuridad, pausa, movimiento reducido y los cinco anchos anteriores. El script `browser.cjs` ahora apunta a `cube.html`; no se ha vuelto a ejecutar aquí tras el cambio de portada.

El atlas PNG de **256 × 1440 px** y el JSON v2 de dieciocho secuencias y 358 fotogramas en `assets/generated/` se exportaron desde aquella aplicación ejecutada en Chrome. Conservan la distinción `kind: extracted` / `kind: authored` y la fuente. Las capturas anteriores permanecen en `.impeccable/review/`, entre ellas `desktop.png`, `mobile.png`, `activity-frames.png` y `blinds.png`.

## Límites de las verificaciones históricas

Las pruebas Node actuales confirman la lógica y el dibujo de los módulos de convivencia; el pase actual de Chrome confirma su integración, junto con las regresiones de la mascota individual y las cien escenas. Los resultados de importación y de `cube.html` permanecen históricos. No prueban conversación generativa: el motor reconoce un repertorio de frases en español y usa reglas deterministas. En aquellas entregas no había proveedor de IA conectado ni llamadas de pago; la validación local del 5 de noviembre se recoge al inicio.

Los GIF conservan píxeles, tiempos y posiciones. El PNG no aporta tiempos ni anclajes, por lo que su ritmo y alineación son decisiones del prototipo. Las seis actividades previas, las cien escenas del catálogo y las ocho compartidas tienen articulaciones, objetos y tiempos propios; no son animaciones oficiales recuperadas. Pip añade una gorra propia. La paleta de la vista modifica colores, sin cambiar las matrices originales.

La convivencia se ejecuta en una sola aplicación local, sin sincronización entre dispositivos. En «Dos cubos» los viajes individuales se representan como movimiento local; el recorrido completo del mapa se ve en «Su mundo». Los objetos compartidos existen durante su escena y no forman un inventario persistente.

No se han validado Safari o Firefox, audio, vídeo, firmware ni hardware físico. No se ha publicado el prototipo. Los originales se conservaron intactos; el manifiesto registra las copias y sus hashes.
