---
name: "Stick y Pip · Dos pequeños vecinos"
description: "Dos personajes planos de píxeles, con espacio propio y juegos compartidos, en crema y salvia."
colors:
  paper: "#f3f1e8"
  ink: "#303b32"
  muted: "#656c5e"
  line: "#d6d9ca"
  sage: "#cbd7b8"
  sage-deep: "#5b7350"
  sage-soft: "#e4e8d9"
  focus: "#28577a"
  field-surface: "#faf9f3"
  field-border: "#adb8a0"
  send-hover: "#4d6344"
  need-track: "#dce0d1"
  need-fill: "#7d916d"
  autonomy-off: "#929887"
  floor: "#9bad88"
  active-cell: "#dce4cc"
typography:
  display:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-.035em"
  title:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    letterSpacing: "-.035em"
  body:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "13px"
    lineHeight: 1.6
  message:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "13px"
    lineHeight: 1.65
  label:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "12px"
  input:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "14px"
  thought:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "13px"
    lineHeight: 1.6
  character:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.3
rounded:
  flat: "0"
  input: "2px"
  send: "4px"
  control: "5px"
  field: "7px"
  reply: "0 9px 9px 9px"
  user-message: "9px 0 9px 9px"
  circle: "50%"
spacing:
  small: "4px"
  control-gap: "8px"
  compact: "12px"
  message-inline: "14px"
  inline: "16px"
  section: "18px"
  block: "20px"
  header-gap: "24px"
  library-column-gap: "22px"
  world-gap: "60px"
components:
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 13px"
  button-quiet-hover:
    backgroundColor: "{colors.sage-soft}"
  button-send:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.send}"
    padding: "0"
    width: "42px"
    height: "42px"
  button-send-hover:
    backgroundColor: "{colors.send-hover}"
  message-field:
    backgroundColor: "{colors.field-surface}"
    rounded: "{rounded.field}"
    padding: "5px"
  message-input:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.input}"
    rounded: "{rounded.input}"
    padding: "10px 8px"
  message-reply:
    backgroundColor: "{colors.sage-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.message}"
    rounded: "{rounded.reply}"
    padding: "12px 14px"
  message-user:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.message}"
    rounded: "{rounded.user-message}"
    padding: "12px 14px"
  message-autonomous:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    padding: "0"
  suggestion:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    padding: "6px 0"
  need-progress:
    backgroundColor: "{colors.need-track}"
    rounded: "{rounded.flat}"
    height: "4px"
    width: "100%"
  habitat:
    backgroundColor: "{colors.sage}"
    rounded: "{rounded.flat}"
  about-disclosure:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
  library-filter:
    backgroundColor: "{colors.field-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  animation-choice:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.flat}"
    padding: "0 0 13px"
  view-control:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    padding: "8px 10px"
  view-control-selected:
    textColor: "{colors.ink}"
  character-selector:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.flat}"
    padding: "9px 12px"
  character-selector-selected:
    backgroundColor: "{colors.sage-soft}"
    textColor: "{colors.ink}"
  duo-habitat:
    backgroundColor: "{colors.sage}"
    rounded: "{rounded.flat}"
  interaction-choice:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.send}"
    padding: "8px 10px"
  interaction-choice-selected:
    backgroundColor: "{colors.sage-soft}"
  message-recipient:
    backgroundColor: "{colors.field-surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "8px 10px"
---

# Design System: Stick y Pip · Dos pequeños vecinos

## Overview

**Creative North Star: "Un pequeño compañero en calma"**

Stick habita una superficie plana y cotidiana. La personalidad curiosa y juguetona se expresa mediante sus gestos de píxeles, sus intenciones escritas y las respuestas al usuario. La crema deja descansar la página; el salvia delimita el espacio del personaje y la tinta mantiene nítidos los sprites y la lectura.

Este documento describe el mundo ya implementado en `index.html`, `pet.css` y `pet-app.js`. La petición explícita de una mascota plana sustituye la autoridad visual de las carcasas 3D. El contrato de esta superficie está en [PET_SURFACE.md](../docs/contratos/PET_SURFACE.md); los compromisos de producto están en [PRODUCT.md](../PRODUCT.md). La versión de cubos permanece en `cube.html` y `styles.css`; su documentación anterior se conserva sin cambios en [legacy/LEGACY-DESIGN.md](../legacy/LEGACY-DESIGN.md) y [legacy/design.json](../legacy/design.json).

La [ampliación de animaciones](../docs/contratos/STICK_ANIMATION_SURFACE.md) extiende este mismo mundo a nueve cuadrados y un catálogo de cien escenas propias. La [convivencia de dos personajes](../docs/contratos/STICK_DUO_SURFACE.md) añade a Pip y una vista de dos cuadrados conectados. Conserva la paleta, la tipografía y las matrices originales; la pequeña gorra de Pip identifica al segundo personaje sin redibujar la fuente.

**Key Characteristics:**

- Dos cuadrados conectados y un mapa individual de nueve celdas, sin perspectiva, bisel, carcasa ni sombras.
- Píxeles definidos y texto de interfaz en Trebuchet MS.
- Conversación inmediata y controles discretos de pausa y autonomía.
- Tres indicadores finos del personaje seleccionado, acompañados de etiquetas y cifras; la relación se expresa con texto.

## Colors

La paleta mantiene baja saturación y contraste claro entre el personaje y su espacio. El frontmatter contiene los valores normativos; los colores de interfaz se extraen de `pet.css`. Los tokens `floor` y `active-cell` proceden del dibujo Canvas en `pet-app.js`; allí `paper` es el nombre local del salvia del hábitat, no del fondo crema de la página. `duo-renderer.js` reutiliza `sage` y `active-cell` para distinguir suavemente los dos cuadrados.

### Primary

- **Salvia del hábitat** (`sage`): superficie del personaje, texto sobre su estado oscuro y selección de texto.
- **Salvia profundo** (`sage-deep`): indicador de autonomía, foco interno del campo y acento definido en CSS.
- **Salvia suave** (`sage-soft`): respuestas de Stick y fondo de los controles al pasar el puntero.
- **Celda activa** (`active-cell`): salvia claro que sitúa al personaje dentro de la cuadrícula.

### Neutral

- **Crema de página** (`paper`): fondo general y flecha inversa del botón de envío.
- **Tinta** (`ink`): lectura, sprites, botón de envío y fondo del hábitat a oscuras.
- **Texto secundario** (`muted`): ayudas, interlocutor, estado y cifras.
- **Separador** (`line`): límites de sección, mensaje del usuario y contorno del control pulsado.
- **Campo claro** (`field-surface`) y **contorno del campo** (`field-border`): distinguen el lugar de escritura sin elevarlo.
- **Envío señalado** (`send-hover`): respuesta visual al puntero sobre enviar.
- **Pista de necesidad** (`need-track`) y **nivel de necesidad** (`need-fill`): barras discretas con un valor numérico al lado.
- **Autonomía detenida** (`autonomy-off`): punto apagado; el control también cambia de estado accesible.
- **Suelo y cuadrícula** (`floor`): líneas de un píxel que delimitan las nueve celdas, sin sombra.
- **Foco** (`focus`): contorno de teclado independiente de la paleta de estado.

Las rampas OKLCH del sidecar son muestras sintetizadas para el panel de diseño; no amplían la paleta aplicada.

**The Estado legible Rule.** El color acompaña la información; el estado conserva una etiqueta, un valor o una intención escrita.

## Typography

**Display Font / Body Font:** Trebuchet MS, con Arial y sans-serif como alternativas locales. No hay descarga de fuentes. La letra humanista y compacta mantiene una voz cotidiana; el carácter pixelado pertenece a Stick.

- **Display:** nombre del personaje, con ajuste a (25px) hasta (720px).
- **Title:** encabezados de conversación y biblioteca, con ajuste a (18px) hasta (720px).
- **Body:** ayuda del chat y texto de apoyo; la ayuda limita su longitud a (31ch) en escritorio.
- **Message:** respuestas y mensajes del usuario; los pensamientos autónomos usan la escala de etiqueta y cursiva.
- **Label:** controles discretos, interlocutor, necesidades y pie. Las cifras de necesidades son tabulares.
- **Input:** campo de conversación; sube a (16px) en móvil.
- **Thought:** intención en un bloque normal antes del hábitat, alineada a la izquierda. Pasa a (12px) hasta (720px); hasta (360px) el interlineado es (1.45).
- **Character:** nombres de los dos botones de selección, con la personalidad debajo en escala de etiqueta.

Los tamaños y pesos base están en el frontmatter. No hay fuente de logotipo ni tipografía de pantalla digital añadida.

## Layout

El contenedor base mide `min(1120px, calc(100% - 96px))` y permanece centrado. Desde (1001px), la composición usa dos columnas: hábitat de hasta (600px) a la izquierda y conversación flexible a la derecha, separadas por (60px). Las necesidades quedan bajo el hábitat; el chat abarca ambas filas. La biblioteca y el pie ocupan el ancho completo tras sus separadores.

| Viewport | Contenedor | Columna de chat / separación | Historial |
| --- | --- | --- | --- |
| Base | Máximo 1120px; margen exterior total 96px | Flexible / 60px | Mínimo 240px; máximo 360px |
| Desde 1400px | Igual que base | Flexible / 60px | Máximo 390px |
| Hasta 1000px | Ancho menos 64px | 300px / 32px | Mínimo 180px; máximo 300px |
| Hasta 720px | Máximo 520px; ancho menos 40px | Una columna | Máximo 190px; oculto si está vacío |
| Hasta 360px | Ancho menos 32px | Una columna | Igual que móvil |

La cabecera tiene una altura mínima de (132px), pasa a (150px) en pantallas amplias, (112px) hasta (1000px) y (96px) en móvil. Hasta (720px), el orden es hábitat, conversación y necesidades. Dentro de la conversación, el campo se sitúa antes de las sugerencias y del historial. El pie permite salto de línea y la explicación ocupa una fila completa.

El hábitat compartido conserva proporción (2:1), con dos cuadrados contiguos incluso en móvil; «Su mundo» conserva proporción (1:1). Ambos ocupan todo el ancho de su columna. Los selectores de vista y personaje permanecen disponibles en las dos vistas. El pensamiento queda fuera del lienzo, con altura mínima de (3.2em) y margen inferior de (14px); en móvil pasa a (2.8em) y (12px). La acción y su origen se leen debajo; planta y cuadrado aparecen sobre el mapa individual. Las tres necesidades usan etiqueta, barra flexible y cifra.

Los juegos compartidos forman una fila flexible con separación de (8px) y una base de cuatro columnas. Hasta (1000px) usan dos columnas; en móvil la separación pasa a (7px). A (360px) o menos, la cabecera permite dos filas y usa relleno vertical de (21px), manteniendo visibles nombre y controles sin comprimir los cuadrados.

La biblioteca separa sus cuatro columnas con (22px) y sus filas con (24px). Hasta (720px) pasa a dos columnas, con separaciones de (16px) y (20px). Los filtros permiten salto de línea y ocupan filas completas en móvil.

## Elevation & Depth

La superficie es plana: no usa `box-shadow`, gradientes, perspectiva ni caras simuladas. El hábitat se distingue por color; mensajes, campo y secciones se organizan mediante espacio y contornos. La línea de suelo es parte del dibujo de píxeles y no crea una plataforma tridimensional.

**The Superficie plana Rule.** La profundidad se expresa con separación, contornos y diferencias tonales; el mundo de Stick no recupera carcasas ni perspectiva.

## Shapes

El hábitat y las barras conservan esquinas rectas. Los controles usan radios pequeños; las burbujas dejan recta la esquina próxima al interlocutor. El campo de escritura envuelve el input y un botón cuadrado con flecha. Los radios exactos están en el frontmatter; el único círculo es el punto de autonomía (6 × 6px).

El Canvas compartido tiene resolución nativa de (128 × 64), con dos cuadrados de (64 × 64) unidos por una puerta central. El mapa individual conserva (96 × 96), dividido en (3 × 3) celdas de (32 × 32). Cada escena parte de coordenadas enteras; los viajes del mapa conectan celdas vecinas. Se desactiva el suavizado en Canvas y la hoja de estilos conserva el escalado de bordes nítidos. Las miniaturas normales miden (64 × 48); las de viajes, (96 × 72), muestran ambos espacios sin `ctx.scale`.

**The Píxel conservado Rule.** El lienzo del hábitat y el fotograma fuente tienen resoluciones diferentes. Ampliar la superficie visible no modifica la matriz del sprite.

## Components

### Hábitat y pensamiento

Dos cuadrados salvia reúnen a Stick y Pip en la vista compartida; «Su mundo» muestra las nueve celdas del personaje seleccionado. La intención escrita precede al lienzo. Toda la superficie actúa como saludo al seleccionado y tiene nombre accesible. En escritorio, el puntero o foco muestra la indicación de tocar; en móvil se oculta. El foco del hábitat entra (5px) para no perderse en su recorte.

El estado oscuro invierte fondo y tinta. En la vista compartida cada persiana cubre su cuadrado completo de (64 × 64), sin cerrar el del vecino; en el mapa cubre todo el lienzo de (96 × 96). Permanece por delante de las escenas. El pensamiento, el estado y el origen siguen disponibles fuera del hábitat. La documentación del panel no sustituye esta escena por un sprite aproximado: el componente vivo depende del motor y sus fuentes conservadas.

### Vista, personaje y juegos compartidos

«Dos cubos» y «Su mundo» son botones de texto con borde inferior en la vista activa y altura mínima de (40px). La selección de personaje usa dos botones contiguos de al menos (57px), nombre y personalidad; el seleccionado añade fondo salvia suave y una línea inferior de (2px). La personalidad seleccionada y los controles al pasar el puntero usan tinta para conservar contraste sobre el fondo suave. Ambos grupos comunican su estado con `aria-pressed`.

Las ocho actividades compartidas usan botones planos de al menos (44px), contorno fino y radio de envío. El juego activo o señalado cambia a fondo suave y contorno salvia profundo; el foco conserva el contorno general. Conexión y regreso a casa reutilizan controles discretos de texto. Debajo del lienzo, la actividad y la relación forman una fila flexible; la afinidad aparece como una frase, sin otra barra ni panel de cifras.

### Pausa y autonomía

Botones planos con contorno transparente, fondo suave al pasar el puntero y borde de separador cuando `aria-pressed` es verdadero. La autonomía añade un punto y un nombre accesible que describe activar o desactivar decisiones propias. Pausa alterna «Pausar» y «Reanudar».

La altura mínima es (44px) en escritorio y (40px) en móvil. El foco general usa contorno de (3px) separado (4px). Pulsar desplaza el botón (1px), salvo el hábitat; un control deshabilitado usa opacidad (.45).

### Campo de conversación y envío

Campo claro con contorno fino y radio contenido. El input tiene altura mínima de (44px), etiqueta accesible, máximo de (500) caracteres y tamaño móvil de (16px). El foco interno tiene grosor (2px) y desplazamiento (-1px); el contenedor cambia su borde a salvia profundo.

«A quién» acompaña un `select` nativo sobre el campo, con seleccionado, Stick, Pip y los dos como opciones. Reutiliza superficie clara, contorno y radio de control; mide al menos (40px) y su texto pasa de etiqueta a (16px) en móvil.

Enviar es un cuadrado de (42 × 42px) con flecha SVG de (20 × 20px). Se deshabilita con texto vacío y conserva la señal de foco. Las sugerencias son botones de texto que envían frases existentes; muestran subrayado al pasar el puntero, sin convertirse en chips ni tarjetas.

### Conversación

Los mensajes identifican al interlocutor en una línea separada. Stick, Pip o ambos usan fondo salvia suave; el usuario se alinea a la derecha con fondo transparente y contorno. Las decisiones autónomas son texto secundario en cursiva, sin relleno de burbuja. El texto largo admite salto en cualquier punto necesario.

El historial es una región de registro con anuncios corteses y desplazamiento propio. Se mantienen hasta (40) mensajes en la pestaña; la conversación no se conserva al recargar. El sidecar muestra los tres tratamientos reales y no añade estados de envío, carga ni error inexistentes.

### Necesidades y nota de memoria

Energía, ánimo y compañía son elementos `progress` nativos con etiqueta y cifra. «Cómo está Stick» o «Cómo está Pip» identifica a quién corresponden, con título de (14px), peso (600) e interlineado (1.4). La barra mide (4px) de alto, sin radio. La curiosidad interviene en el motor pero no añade un cuarto indicador visible. Debajo se explica si el estado puede guardarse en el navegador y, cuando existe, el recuerdo limitado del nombre del usuario.

### Información y archivo

«Cómo funciona» usa un `details` nativo con `summary`. El pie enlaza al archivo de sprites en `cube.html#sprites` y ofrece reinicio como acción de texto. La explicación abierta tiene longitud máxima de (63ch), interlineado (1.8) y la misma escala discreta del pie.

### Biblioteca de animaciones

Cien miniaturas estáticas se exploran mediante búsqueda, diez familias, páginas de doce y «Sorpréndeme». Buscar y seleccionar familia reutilizan el campo claro, su contorno y el radio de los controles; su altura mínima es (44px), con texto de (16px) en móvil. Paginación y sorpresa reutilizan el botón discreto.

Cada elección conserva fondo transparente, borde inferior y una miniatura salvia suave de proporción (4:3). El título mide (13px), con peso (600), y la descripción (12px). El puntero subraya el título; la selección oscurece el borde y añade «Ahora»; el foco se separa (6px). Una línea identifica al destinatario. Elegir reproduce la escena del personaje seleccionado y la acompaña con texto en el chat.

### Movimiento y accesibilidad

El caminar utiliza apoyos alternos ligados al recorrido: zancada de (12px), pie en vuelo hasta (3px) y elevación del cuerpo de como máximo (1px). El pie apoyado conserva su posición en el mundo. El braceo es opuesto a las piernas y la gorra indica la orientación de Pip. Ambos vecinos comparten velocidad durante el acercamiento; quien llega primero espera con los pies en el suelo. Los paseos individuales recorren un tramo de ida y vuelta. Las puertas laterales y el puente usan el mismo paso. Esta articulación propia conserva la cabeza y el torso fuente.

La transición CSS de la indicación de saludo dura (.15s) con `ease`. Los sprites previos conservan sus tiempos de secuencia; las cien escenas nuevas y los gestos compartidos usan ocho poses por segundo. Sólo se animan los hábitats visibles, nunca las miniaturas. Los encuentros siguen acercamiento, actividad y regreso; la identidad cruza la puerta y un solo objeto enlaza a ambos cuando la escena lo requiere. La pausa congela la coordinación completa. Los viajes terminados conservan la celda de destino; un borde rechaza el viaje y una interrupción conserva el origen.

`prefers-reduced-motion: reduce` pausa el motor al iniciar y cuando la preferencia se activa; también elimina la transición de la indicación y el desplazamiento de pulsación. Una orden explícita puede reanudar la animación. La pestaña oculta detiene las actualizaciones y evita acumular saltos de tiempo al volver. Las etiquetas, el Canvas y las regiones de estado exponen la acción en texto.

## Do's and Don'ts

### Do:

- **Do** conservar la paleta crema, salvia y tinta y comprobar los valores finales de `pet.css` antes de ampliar el sistema.
- **Do** mantener separados los fotogramas fuente de 32 × 32, el hábitat compartido de 128 × 64, el mapa de 96 × 96 y sus tamaños visibles adaptables.
- **Do** acompañar acciones y necesidades con texto, foco visible, controles de pausa y respeto al movimiento reducido.
- **Do** mantener accesible el campo de conversación antes del historial en móvil.
- **Do** conservar la polaridad, los píxeles y los tiempos de las fuentes y distinguir las actividades propias.

### Don't:

- **Don't** reintroducir carcasas 3D, biseles, perspectiva ni sombras en la superficie de la mascota.
- **Don't** suavizar o redibujar los sprites fuente al cambiar el tamaño del hábitat.
- **Don't** convertir los indicadores de necesidades en tarjetas de estadísticas ni inventar necesidades visibles adicionales.
- **Don't** presentar el reconocimiento local de frases como conversación generativa abierta.
- **Don't** trasladar este sistema a todo Moviemaker ni atribuir su comportamiento al firmware original.
