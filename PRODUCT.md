# Stick · mascota autónoma en un cuadrado

<!-- impeccable:product-schema 1 -->

## Platform

web

## Propósito confirmado

El 9 de noviembre el usuario descartó adaptar el personaje a Glyph: Stick permanece normal en su cuadrado, app y widget. Glyph pasa a un experimento separado de guía conversacional, representada primero por un punto/sonda móvil y, tras probarlo, por una onda musical de siete barras. La prueba web está en `/glyph/`; todavía no controla hardware. Véase [GLYPH_GUIDE_SURFACE.md](docs/contratos/GLYPH_GUIDE_SURFACE.md).

Dar vida al stickman de Cube World: una mascota que tome decisiones y reaccione a lo que el usuario escriba, en una vista plana. El usuario eligió una personalidad **curiosa y juguetona** y reemplazó expresamente la portada anterior de cubos 3D por esta experiencia. Después pidió cien animaciones e interacción entre dos personajes. El 5 de noviembre de 2026 pidió recuperar y simplificar la portada a un único cuadrado centrado, con vida autónoma según la hora y un LLM muy básico, preferiblemente gratuito. Después precisó que el suelo debía ser el límite del cuadrado, sin línea separada, y aportó nuevas fotografías y ejemplos de actividades ligadas al espacio. La convivencia anterior se conserva como archivo.

Los sprites deben conservar el aspecto de los archivos aportados: un sheet PNG de 400 × 450 y cuatro GIF de 32 × 32 —Scratch Head, Wake up, Stretch y Sleep—. Las actividades solicitadas después fueron bici, malabares, saltar en cama, escaleras, persiana y luz. Cerrar la persiana significa cubrir el espacio completo.

## Alcance implementado

La portada `index.html` presenta a Stick en un único lienzo plano de 48 × 48, centrado y con los controles secundarios desplegables. El personaje es el foco; se conservan paleta, tipografía, sprites y personalidad curiosa y juguetona. La base es el borde inferior y = 47, sin una línea de suelo separada; los límites del cuadrado delimitan movimiento y contactos. El catálogo ofrece 103 extras sin desplazamiento a otra habitación: 90 anteriores —con seis refinados— y 13 añadidos, además de las secuencias previas. Las diez rutas entre cuadrados permanecen en el archivo.

La ampliación [ROOM_ANIMATIONS.md](ROOM_ANIMATIONS.md) documenta dieciocho escenas para este espacio. Refina cuerda, pelota al suelo, pelota a la pared, empujar una caja y limpiar el cristal. Añade yoga, boxeo con saco suspendido, DJ, batería, bocata, ejercicio, estiramiento contra la pared, curiosidad por los bordes, contacto con el techo, descanso en una esquina y tres encuentros breves. Se usan ocho poses por segundo, límites enteros y cabeza y torso de la referencia. Las fotografías orientan gestos y accesorios; no se reproducen daños del LCD. Las animaciones y sus tiempos son propios, no extraídos del hardware.

«Su día → Probar una actividad» permite elegir una de estas escenas y ejecutarla con «Vamos». También se pueden pedir mediante mensajes o elegir por autonomía. Los visitantes de la portada son parte de una escena temporal, sin necesidades, memoria ni decisiones independientes. El vecino superior se asoma por el techo y la portada sigue mostrando un único cuadrado. El archivo conserva la convivencia de Stick y Pip con motores separados y sus cien escenas.

El controlador diario usa la hora local del navegador: mañana de 06:00 a 10:59, día de 11:00 a 17:59, tarde de 18:00 a 21:59 y noche de 22:00 a 05:59. Favorece actividad por el día, calma por la tarde y sueño por la noche. Con poca energía prioriza recuperación. Respeta el sueño pedido y las órdenes manuales; despertar de noche concede al menos sesenta segundos antes de otra decisión autónoma. Pausa y movimiento reducido congelan la actividad; no hay deterioro por tiempo fuera de la pestaña.

Ollama local con `qwen3:0.6b` está instalado y probado en esta máquina. El proveedor opcional elige una acción entre un máximo de 24 opciones válidas, en una respuesta JSON de enum cerrado, como máximo una vez por minuto activo. El texto mostrado se deriva de esa acción mediante frases revisadas. No es un chat generativo ni produce nuevas animaciones. Recibe hora y estado mínimo, sin mensajes ni nombre del usuario. Las rutinas gratuitas del navegador siguen funcionando si no hay modelo, falla o tarda más de cuatro segundos; la interfaz distingue su disponibilidad de una decisión recibida. La autonomía no usa proveedor en la nube ni llamadas de pago; las reacciones a mensajes pueden usarlo de forma opcional (véase «Reacciones con IA en la nube»).

La portada guarda `stick-daily-v1`, migra a Stick desde los guardados anteriores sin modificarlos y conserva necesidades y recuerdos limitados. No guarda mensajes. «Háblale» permite solicitudes del repertorio local y «Su día» reúne necesidades, selector de actividades, explicación del motor y acceso a los archivos. El contrato actual es [STICK_DAILY_SURFACE.md](docs/contratos/STICK_DAILY_SURFACE.md).

### Reacciones con IA en la nube

El 26 de noviembre de 2026 el usuario pidió un agente conversacional que no hable y solo reaccione, conectado a Anthropic y ElevenLabs, con voz y texto, y aprobó un tope de 100 mensajes al día con el interruptor apagado por defecto. Con el servidor local `server/stick-server.mjs` y claves en el `.env` de Moviemaker, «Háblale» envía el mensaje a Claude, que devuelve una emoción entre nueve, de una a tres acciones de una lista cerrada y cambios de necesidades entre −15 y +15. El navegador valida la respuesta, dibuja un símbolo de 5 × 5 y ejecuta la cola. La voz se graba al mantener pulsado y la transcribe ElevenLabs. Sin servidor, sin claves, con el interruptor apagado, al superar el tope o ante un fallo, responde el repertorio local de siempre. No se muestra texto generado por el modelo ni se guarda la conversación. Detalle en [REACTIVE_AGENT.md](REACTIVE_AGENT.md).

### Archivo de vecinos preservado

`neighbors.html` presenta a Stick y Pip en dos cuadrados planos de 64 × 64, juntos en un lienzo de 128 × 64. Stick conserva su personalidad curiosa y juguetona. Pip tiene una pequeña gorra y una personalidad tranquila e ingeniosa: son decisiones propias del prototipo, no personajes o personalidades oficiales recuperados de Radica. Cada uno tiene necesidades, entorno, preferencias y memoria independientes.

Ocho escenas coordinan a ambos: saludarse, visitarse, pasarse una pelota, chocar las manos, tirar de una cuerda, mover una caja, entregar un regalo y bailar juntos. Cada una recorre acercamiento, actividad y regreso. La visita cruza la puerta conservando la identidad del visitante; pelota, cuerda, caja y regalo son objetos únicos manipulados por ambos. Completar una escena aumenta compañía y afinidad una sola vez. Separar los cubos, volver a casa o recibir una orden individual cancela el encuentro sin recompensa residual ni duplicar personajes.

La selección de personaje determina las necesidades visibles y el destinatario del catálogo. El selector del mensaje y los nombres al principio de una frase permiten hablar con Stick, Pip o los dos. El motor local reconoce frases en español y elige actividades según energía, ánimo, compañía, curiosidad y recuerdos limitados. La primera decisión individual llega entre 8 y 12 segundos activos; los encuentros autónomos se evalúan cada 12 a 20 segundos si ambos están libres. Dormir, oscuridad y persiana tienen estados individuales persistentes e impiden iniciar encuentros.

La vista ofrece pausa y autonomía globales, conexión entre cuadrados, regreso a casa, reinicio y tres indicadores del personaje seleccionado. Se adapta a móvil y empieza pausada con movimiento reducido. Conserva estados separados y relación bajo `stick-pair-v1`; migra la anterior mascota desde `stick-pet-v1` sin borrar ese respaldo. No guarda el chat ni penaliza ausencias. No requiere cuentas, servicios, claves o llamadas de pago. Los dos vecinos se ejecutan en el mismo navegador, sin conexión entre dispositivos.

«Su mundo» conserva el mapa individual de 96 × 96, dividido en nueve celdas de 32 × 32, para el personaje seleccionado. Entrar en esta vista cancela el encuentro actual e impide nuevos encuentros autónomos ocultos; las rutinas individuales siguen avanzando. Cada personaje conserva su propia posición en el mapa.

El catálogo conserva exactamente cien escenas propias para cualquiera de los personajes, con diez familias de diez, búsqueda y páginas de doce miniaturas estáticas. Diez escenas trasladan al personaje a una celda vecina; noventa suceden en la celda actual. Los viajes completados conservan su destino; los bordes impiden salir y una interrupción conserva el origen. En «Dos cubos» el viaje individual se dibuja como movimiento local; el recorrido completo se ve en «Su mundo». Las escenas nuevas usan ocho poses por segundo, duran entre 4,2 y 7,6 segundos y participan en las decisiones autónomas. El [listado completo](ANIMATIONS.md) documenta sus frases y duraciones; las ocho escenas compartidas se añaden a este catálogo sin reemplazarlo.

Las dieciocho secuencias previas compartidas suman 358 fotogramas: 202 extraídos y 156 de actividades propias. `cube.html` conserva la versión anterior de dos cubos, conexión, visitas, explorador de fotogramas y exportación PNG/JSON. La portada actual no muestra carcasas ni perspectiva. El exportador de `cube.html` conserva esas 18 secuencias; las cien nuevas tienen un catálogo JSON de metadatos separado.

## Compromisos

Preservar los píxeles de las doce secuencias importadas, así como orden, posiciones, polaridad y tiempos de los GIF. Distinguirlos del ritmo y anclaje elegidos para los recortes PNG. Las seis escenas previas, las cien del archivo, las ocho compartidas y las dieciocho de habitación reutilizan cabeza y torso y declaran sus articulaciones, accesorios y tiempos propios. La gorra de Pip se añade durante el dibujo, sin modificar matrices fuente. No se presentan como animaciones recuperadas de Radica. En «Dos cubos» cada persiana cubre su cuadrado completo de 64 × 64; en «Su mundo» cubre el mapa de 96 × 96; el archivo de cubos conserva sus LCD de 32 × 32.

Mantener fuentes sin modificar y registrar SHA-256. Las rutinas son reglas locales reproducibles y las solicitudes escritas usan un repertorio previsto. El LLM local sólo elige una acción validada; no afirmar comprensión abierta, conversación generativa o equivalencia con firmware. Guardar solo estado validado y recuerdos acotados; mostrar entradas como texto. No restaurar encuentros ni objetos en tránsito al recargar. La pausa de la portada congela a Stick; en el archivo debe congelar ambos personajes y una interrupción debe devolverlos a casa sin recompensa de finalización. Las únicas llamadas de pago son las reacciones opcionales a un mensaje del usuario, con interruptor apagado por defecto y tope diario; ninguna llamada en segundo plano.

## Pendiente

Reacción real de Claude, transcripción real y micrófono con audio real pendientes de comprobar con claves. Texto o voz generados por el modelo, escucha permanente, comportamientos nuevos más allá de las escenas implementadas, sincronización entre dispositivos o usuarios, sonido y exportación de vídeo. Los encuentros actuales coordinan dos personajes con ocho escenas previstas; no generan nuevas actividades ni transfieren objetos a un inventario persistente. Tampoco se implementan el firmware ni todas las reglas, personalidades o minijuegos originales. La distribución y la integración con hardware físico no están definidas.

## Evidencia

Fotografías del juguete, PNG y cuatro GIF aportados; copias byte a byte y manifiesto en `assets/reference/`. Contexto público: catálogo Cube World de Spriters Resource y repositorio `npjg/radica-cube-world-hack`. Detalles en [assets/PROVENANCE.md](assets/PROVENANCE.md), [VALIDATION.md](VALIDATION.md), [contrato de la vista plana](docs/contratos/PET_SURFACE.md), [ampliación de animaciones](docs/contratos/STICK_ANIMATION_SURFACE.md) y [convivencia de dos personajes](docs/contratos/STICK_DUO_SURFACE.md).
