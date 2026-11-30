# Historia de Stick

Stick no se diseñó de una vez. Fue cambiando de forma a medida que el autor lo probaba y pedía otra cosa. Esta es la historia, en orden, con lo que se pidió y lo que se construyó en cada momento. Las versiones anteriores no se borraron: siguen en el repositorio y se pueden abrir.

```mermaid
timeline
  title De sprites sueltos a juguete con IA
  section Octubre 2026
    26 oct : Sprites del Cube World original importados byte a byte
           : Dos cubos con perspectiva y explorador de fotogramas
    27 oct : Mascota plana curiosa y juguetona
           : Dos vecinos, Stick y Pip, con ocho escenas compartidas
           : Cien animaciones propias
  section Noviembre 2026
    5 nov  : Un solo cuadrado con vida según la hora
           : LLM local pequeño con Ollama
           : 19 escenas que usan paredes, suelo y techo
    6 nov  : Cuadrícula de inspección y xilófono
           : Ruta hacia una pantalla física
    9 nov  : App Android con widget
           : Glyph pasa a experimento aparte
    26 nov : Agente reactivo con Claude y ElevenLabs
    27 nov : Aspecto de juguete y publicación en Cloudflare
           : Micrófono abierto con detección de voz
```

## 1. Los sprites (26 de octubre)

Todo empieza con cinco archivos: una hoja PNG de 400 × 450 píxeles y cuatro GIF de 32 × 32 del juguete *Cube World* de Radica (*Scratch Head*, *Wake up*, *Stretch* y *Sleep*). La primera regla fue no tocarlos: se copiaron byte a byte, se registró su huella SHA-256 y se escribieron importadores que extraen los 202 fotogramas conservando orden, posiciones, polaridad y tiempos. Las fotografías del juguete sirvieron de referencia para las carcasas.

La primera vista fue una recreación: dos cubos en perspectiva con su pantalla LCD de 32 × 32, que podían conectarse para que el personaje visitara al vecino. Se conserva en [`cube.html`](../cube.html).

## 2. Una mascota con carácter (27 de octubre)

El autor eligió una personalidad **curiosa y juguetona** y pidió dejar la perspectiva 3D por una vista plana donde la mascota tomara decisiones y reaccionara a lo que se le escribiera. Nació el motor de la mascota: necesidades, memoria corta, un repertorio de frases en español y decisiones ponderadas.

Ese mismo día llegaron las cien animaciones propias, en diez familias de diez, y un segundo personaje: **Pip**, tranquilo e ingenioso, con su gorra. Stick y Pip vivían en dos cuadrados contiguos y compartían ocho escenas: saludarse, visitarse, pasarse una pelota, chocar las manos, tirar de una cuerda, mover una caja, hacerse un regalo y bailar. Todo esto sigue en [`neighbors.html`](../neighbors.html).

## 3. Un solo cuadrado, un día entero (5 y 6 de noviembre)

El autor pidió volver a algo más simple: **un único cuadrado centrado, con vida autónoma según la hora y un modelo de lenguaje muy básico, preferiblemente gratuito**. La respuesta fue la rutina diaria (mañana, día, tarde y noche) y un proveedor opcional con Ollama y `qwen3:0.6b`, un modelo de medio gigabyte que elige una actividad de una lista cerrada como mucho una vez por minuto.

Después precisó que el suelo debía ser el borde del cuadrado, sin línea aparte, y aportó fotografías de actividades ligadas al espacio. Así nacieron diecinueve escenas que usan el cuarto: la pelota que rebota en la pared, el saco de boxeo colgado del techo, la caja que llega al borde, limpiar el cristal, el xilófono. Se añadieron la cuadrícula de inspección (48 × 48 = 2.304 píxeles) y un estudio de [cómo llevarlo a una pantalla física](../HARDWARE.md).

## 4. El móvil y Glyph (9 de noviembre)

Stick llegó a Android como app con un widget de pantalla de inicio que muestra su imagen actual, sin red. Hubo un intento de llevarlo a la matriz de luces Glyph de los teléfonos Nothing; el autor lo descartó para Stick y Glyph siguió como experimento aparte de guía conversacional, primero un punto móvil y luego una onda musical de siete barras ([`glyph/`](../glyph/)).

## 5. El agente que no habla (26 de noviembre)

La petición que define el proyecto actual: *«un agente conversacional que no hable, sino que simplemente reaccione, responda y haga cosas»*, conectado a un modelo de verdad, con voz y texto.

Se consideraron tres caminos:

| Camino | Qué daba | Por qué sí o no |
| --- | --- | --- |
| **Pulsar para hablar + Claude** | Comportamiento en el repositorio, comprobable; coste por mensaje | **Elegido** |
| Agente de ElevenLabs siempre escuchando | Manos libres | Pago por minuto, personalidad fuera del código |
| Dictado del navegador | Gratis | En Chrome envía el audio a Google y falla en español |

El diseño se aprobó con dos condiciones del autor: el interruptor empieza **apagado** y hay un **tope de 100 mensajes al día**. Se construyó con pruebas primero: el contrato de la reacción, la máquina de estados, los proveedores y el servidor. Una revisión independiente encontró cinco problemas importantes, cuatro de interfaz y uno de coste (la transcripción no contaba para el tope); se corrigieron todos.

## 6. Un juguete en internet (27 de noviembre)

Tres peticiones casi seguidas cambiaron la cara del proyecto:

- **«No se despierta.»** De noche, al despertarlo con un mensaje, la rutina lo volvía a acostar a los 18 segundos. Ahora recibe el mismo minuto de margen que con una orden directa, y si le hablan dormido, lo normal es que se despierte.
- **«Que sea casi como si fuese un juguete.»** Fuera el título, la hora, las frases y el recuento de píxeles. Quedan una carcasa de color, un bisel negro, tres botones y una barra corta.
- **«Publica en mi worker.»** El servidor se adaptó a Cloudflare Workers, con el cupo en un Durable Object, y Stick quedó publicado en [stick.olmedcr.workers.dev](https://stick.olmedcr.workers.dev). El autor decidió dejarlo público.

La primera reacción real de Claude llegó ese mismo día: un mensaje escrito y un gesto de vuelta. Después, la voz: el autor pidió un micrófono que *«se active y ya está»*, en lugar de mantener pulsado como una nota de audio. El micrófono pasó a ser un interruptor con un detector de voz en el navegador que decide qué frases se envían.

## Lo que queda abierto

- Afinar el detector de voz con más voces y habitaciones.
- Medir la latencia real y decidir entre `claude-opus-5-5` y `claude-haiku-5-5`.
- Probar a Stick en una pantalla física.
- Opcional: escucha continua con un agente de ElevenLabs, reutilizando el mismo contrato de reacción.

Las decisiones con fecha y las palabras exactas del autor están en [DECISIONES.md](DECISIONES.md).
