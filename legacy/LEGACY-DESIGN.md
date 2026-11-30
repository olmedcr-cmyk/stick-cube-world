---
name: Cube World · Stickman
description: Recreación local del juguete, con plástico de color, sprites extraídos y seis actividades propias.
colors:
  paper: "#e8ebdf"
  ink: "#303a31"
  muted: "#5e685b"
  line: "#c6cdbc"
  lcd: "#aab69b"
  red: "#cd4b48"
  orange: "#e58b30"
  focus: "#194e69"
  control-border: "#aeb8a4"
  selected-sprite: "#d2d9c6"
  preview-surface: "#cbd3bd"
  inverse-label: "#f0f3e8"
  sprite-ink: "#303b32"
typography:
  display:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "clamp(28px, 4vw, 40px)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-.035em"
  headline:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "29px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-.03em"
  wordmark:
    fontFamily: "'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif"
    fontSize: "30px"
    fontWeight: 900
    lineHeight: 0.8
    letterSpacing: "-1px"
  body:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "12px"
    lineHeight: 1.7
  label:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "12px"
  button:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 600
rounded:
  lcd: "3px"
  control: "4px"
  button: "6px"
  switch: "10px"
  circle: "50%"
spacing:
  tight: "4px"
  control-gap: "10px"
  label-gap: "12px"
  viewer-mobile: "16px"
  viewer-tablet: "20px"
  viewer-desktop: "30px"
components:
  button-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.inverse-label}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    padding: "12px 18px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    padding: "12px 18px"
  button-icon:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    width: "44px"
    height: "44px"
  button-text:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    padding: "10px 0"
  sprite-choice:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "9px 12px"
  sprite-choice-selected:
    backgroundColor: "{colors.selected-sprite}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "9px 12px"
  speed-select:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "7px 24px 7px 9px"
  switch-auto:
    backgroundColor: "{colors.control-border}"
    rounded: "{rounded.switch}"
    width: "32px"
    height: "18px"
  nav-atlas:
    textColor: "{colors.ink}"
  lcd-screen:
    backgroundColor: "{colors.lcd}"
    rounded: "{rounded.lcd}"
  sprite-preview:
    backgroundColor: "{colors.preview-surface}"
    width: "96px"
    height: "96px"
---

# Design System: Cube World · Stickman

## Overview

**Creative North Star: "El juguete sobre la mesa"**

Esta frase describe el sistema observado; no registra una aprobación adicional de identidad. Las fotografías de Cube World de Radica fijan el objeto de referencia: plástico rojo y naranja, bisel negro, LCD gris verdoso y pequeños pulsadores plateados. La interfaz usa letra sencilla y un fondo claro para que el objeto conserve el protagonismo.

El sistema se extrae del prototipo local. [PRODUCT.md](../PRODUCT.md) recoge el producto y [CUBE_WORLD_SURFACE.md](../docs/contratos/CUBE_WORLD_SURFACE.md) su superficie Experience. Estas decisiones no se extienden a todo Moviemaker ni describen el firmware.

**Key Characteristics:**

- Dos carcasas de plástico cálido sobre un fondo gris verdoso claro.
- Profundidad concentrada en el juguete; controles y catálogo visualmente discretos.
- Personajes de píxeles definidos, sin interpolación al ampliar el Canvas.
- Procedencia visible y exportaciones que distinguen los píxeles aportados de las seis actividades propias.

## Colors

Los cálidos pertenecen a las carcasas; lectura y controles usan neutros verdosos. El frontmatter conserva los valores finales de la hoja de estilos.

Las rampas OKLCH del sidecar son ayudas sintetizadas de previsualización, no colores aplicados a la interfaz.

### Primary

- **Rojo de carcasa** (`red`): frente del primer cubo y pequeño acento del logotipo tipográfico. Su cara superior y lateral usan tonos propios para expresar volumen.

### Secondary

- **Naranja de carcasa** (`orange`): segundo cubo. Tiene el mismo peso de objeto que el rojo; no indica éxito, aviso ni una categoría de acción.

### Neutral

- **Fondo de sobremesa** (`paper`): lienzo de toda la página.
- **Tinta de interfaz** (`ink`): títulos, controles y fondo del botón de visita.
- **Texto secundario** (`muted`): ayudas, estado, etiquetas y procedencia.
- **Separador** (`line`): límites de la barra de comportamiento, visor y pie.
- **LCD** (`lcd`): pantalla del juguete; **tinta de sprite** (`sprite-ink`): figura en las pantallas. El visor usa blanco/negro; el atlas conserva la polaridad oscura de Dormir.
- **Contorno de control** (`control-border`): botón de contorno, selector y pista del interruptor apagado.
- **Animación seleccionada** (`selected-sprite`) y **fondo de previsualización** (`preview-surface`): superficies suaves del catálogo.
- **Etiqueta inversa** (`inverse-label`): texto del botón oscuro.
- **Foco** (`focus`): anillo de navegación por teclado; no sustituye los estados textuales.

**The Color de objeto Rule.** El rojo y el naranja describen las carcasas; los estados de conexión se comunican con texto y un indicador separado.

## Typography

**Display Font / Body Font:** Trebuchet MS, con Arial y sans-serif como alternativas locales. No hay descargas de fuentes.

**Wordmark Font:** Arial Rounded MT Bold, con Trebuchet MS y sans-serif como alternativas. El nombre se compone en dos líneas; no es un archivo oficial de logotipo.

La jerarquía usa peso, tamaño y espacio; el lenguaje pixelado pertenece a los personajes.

- **Display:** título principal con tamaño fluido; en móvil se fija en (30px).
- **Headline:** título del catálogo; pasa a (26px) en móvil.
- **Wordmark:** nombre a dos líneas; pasa a (26px) en móvil.
- **Body:** notas de procedencia con interlineado amplio y longitud máxima de (75ch).
- **Label:** la última regla CSS mantiene en (12px) los textos de cabecera, conexión, ayuda, comportamiento, selector, opciones de animación, previsualización, pie y procedencia, también en móvil.
- **Button:** controles principales a (13px); los de conexión y visita pasan a (11px) en móvil y la descarga PNG usa (12px). La numeración de fotogramas usa (11px) y cifras tabulares.
- **Rotulación física:** las marcas del plástico son decorativas y menores. La etiqueta STICK queda fuera del bisel con posición absoluta; usa (6px), y (4px) en móvil.

## Layout

El escenario es una fila centrada de dos cubos que permanece horizontal al reducir la pantalla. La cabecera limita su anchura a (1240px), la barra de comportamiento a (820px), el catálogo a (1020px) y el pie a (1170px). Son contenedores distintos del prototipo, no una cuadrícula global única.

| Intervalo de viewport | Anchura de cada cubo | Separación conectado / separado | Relleno horizontal del bisel |
| --- | --- | --- | --- |
| Base | 260px | 4px / 65px | 21px |
| Desde 1450px | 282px | 4px / 65px | 21px |
| Hasta 800px | 230px | 4px / 40px | 20px |
| Hasta 580px | clamp(112px, 39vw, 196px) | 3px / 20px | 10px |

El alto frontal equivale a la anchura multiplicada por (1.02). La cara lateral arranca en `top: 0` en todos los intervalos: la última regla anula los desplazamientos anteriores. La cara superior sí sobresale por encima. El bisel conserva relleno vertical distinto por intervalo: (13px / 8px), (12px / 8px) y (7px / 4px), arriba y abajo respectivamente.

En móvil, el enlace al catálogo conserva su flecha y oculta visualmente el texto; los botones del catálogo se distribuyen en varias filas. La barra de comportamiento admite salto de línea, los controles de descarga bajan bajo el título y el pie se reorganiza. La tira de fotogramas tiene desplazamiento horizontal propio. La previsualización pasa de (96 × 96px) a (80 × 80px); la tira pasa de (96px) a (72px) de alto.

Las seis actividades se agrupan junto a los cubos en una cuadrícula de tres columnas, con anchura máxima de (620px). Hasta (580px), pasan a dos columnas y un máximo de (420px). Conservan la tipografía y los controles planos del prototipo; debajo se informa de la actividad o del estado de luz y persianas.

## Elevation & Depth

La profundidad representa el objeto físico. Las caras superior y lateral usan transformaciones oblicuas, el plástico combina brillo y sombra interior, el bisel añade un rebaje oscuro y la pantalla recibe una reflexión suave. El resto de la página usa separadores y superficies planas.

El sidecar conserva las sombras de carcasa, frente, bisel, LCD y pulsadores. `--soft-shadow` está declarada pero no se aplica. Bajo el conjunto hay una elipse desenfocada (14px).

**The Profundidad del juguete Rule.** El volumen pertenece a la carcasa y a sus piezas; las secciones de información se distinguen con espacio y separadores.

## Shapes

El frontal usa esquinas asimétricas (12px 9px 12px 12px); en móvil se simplifican a (8px). El bisel tiene una forma más redondeada (14px 12px 17px 16px), que pasa a (8px 8px 10px 10px). Las esquinas LCD, botones y selector siguen los tokens del frontmatter.

Los contactos son óvalos metálicos y la luz de estado es circular (6px). El interruptor tiene pista de (32 × 18px) y pomo de (12px). Los píxeles importados se dibujan en coordenadas enteras, sin suavizado ni cambios de pose. Las actividades propias usan la misma cuadrícula, con nuevas articulaciones y accesorios alrededor de la cabeza y el torso copiados del personaje.

## Components

### Cubos y pantallas LCD

Tres caras de plástico, bisel oscuro, LCD cuadrado y tres pulsadores. Pantallas y fotogramas usan **32 × 32 píxeles**. Los GIF conservan su lienzo nativo; los recortes PNG se colocan dentro de él sin escalar. `image-rendering: pixelated` mantiene bordes definidos. Las duraciones provienen de cada fotograma, multiplicadas por la velocidad seleccionada; no hay una frecuencia uniforme.

### Controles

El cubo rojo activa rascarse la cabeza, estirarse y enfadarse; el naranja, despertar, sentarse y dormir. La acción se aplica a ambos habitantes. «Agitar cubos» reproduce `cube_turn`. Los seis controles de actividad reproducen bici, malabares, cama, escaleras, persianas y luz. Los controles principales conectan, separan, visitan, pausan y reinician; vida autónoma y velocidad usan controles nativos. Una acción explícita reanuda la animación. Reiniciar conserva pausa, automático y velocidad, y restablece luces y persianas.

La persiana baja desde arriba y cubre el LCD completo de 32 × 32, ocultando progresivamente al personaje. Permanece por delante de todas las escenas y el botón pasa a «Abrir persiana». La luz también conserva su estado: «Apagar la luz» cambia a «Encender la luz»; una acción manual de los personajes enciende las luces. La vida autónoma puede seleccionar las cuatro actividades de movimiento, pero no cerrar persianas ni apagar la luz, y se detiene con la luz apagada o la persiana cerrada. Los botones de actividad reflejan su selección mediante `aria-pressed` y el estado se anuncia en una región `aria-live`.

Los botones tienen altura mínima de (44px), salvo los pulsadores físicos; en móvil estos amplían su zona de puntero. Hover atenúa el brillo (`brightness(.94)`), active baja (1px), disabled usa opacidad (.42) y el foco visible mide (3px), separado (5px). Conexión y pausa actualizan `aria-pressed`; visita se deshabilita al separar.

### Catálogo y exportaciones

Dieciocho botones agrupados con `aria-pressed` eligen la secuencia. La selección usa fondo suave y negrita. La previsualización acompaña la tira numerada y «Ver en los cubos». Las secuencias importadas ofrecen un enlace al archivo fuente; las actividades propias muestran «ANIMACIÓN NUEVA» y no enlazan un original inexistente.

| Identificador | Etiqueta | Fuente | Fotogramas |
| --- | --- | --- | ---: |
| idle | Quieto | PNG | 1 |
| idle2 | Reposo 2 | PNG | 6 |
| scratch_head | Rascarse la cabeza | GIF | 19 |
| stretch | Estirarse | GIF | 13 |
| sit | Sentarse | PNG | 14 |
| mad | Enfadarse | PNG | 18 |
| motion | Gesto alterno | PNG | 8 |
| cube_turn | Girar el cubo | PNG | 18 |
| dizzy | Marearse | PNG | 30 |
| ready_sleep | Prepararse para dormir | PNG | 5 |
| sleep | Dormir | GIF | 37 |
| wake_up | Despertar | GIF | 33 |
| bike | Andar en bici | Propia | 24 |
| juggle | Malabares | Propia | 30 |
| bed_jump | Saltar en la cama | Propia | 32 |
| stairs | Subir escaleras | Propia | 28 |
| close_blinds | Cerrar persianas | Propia | 24 |
| lights_off | Apagar la luz | Propia | 18 |

Son **dieciocho secuencias y 358 fotogramas**: 100 recortes PNG, 102 fotogramas GIF y 156 de actividades propias. Las doce secuencias importadas permanecen intactas. Los GIF conservan orden, posiciones, tiempos y polaridad; Dormir mantiene fondo oscuro. Para el PNG se eligieron centrado inferior, (110ms) por celda y (440ms) en STILL: el archivo no contiene tiempos ni anclajes.

El atlas mide (256 × 1440px), con ocho columnas de celdas (32 × 32px) consecutivas. Las celdas claras tienen tinta negra sobre transparencia; las oscuras, fondo negro y tinta blanca. El JSON v2 guarda `kind`, `scene`, `durationMs`, `background`, `bitmap`, fuente y coordenadas; para PNG añade `sourceRect`, `offset` y `markers`.

La importación conserva los píxeles de los archivos aportados, sin redibujar esas poses. `activities.js` copia la cabeza y el torso del primer fotograma de Scratch Head y construye articulaciones, accesorios y tiempos nuevos mediante código; no se usa generación de imágenes. Las seis actividades se exportan como `kind: "authored"`, `scene: true`: escenas completas de (32 × 32px) dibujadas en (0,0), sin espejo ni desplazamiento. No son animaciones originales de Radica. Los originales byte a byte y sus SHA-256 están en `assets/reference/`; [assets/PROVENANCE.md](../assets/PROVENANCE.md) documenta las transformaciones. La traslación entre cubos usa `motion` y las visitas `idle2`: son comportamiento propio, sin ROM.

### Movimiento y accesibilidad

Separar interpola la distancia durante (0.5s) con `cubic-bezier(.2,.8,.2,1)`; el pomo del interruptor se desplaza durante (0.2s). Agitar usa (0.45s) con `ease-out`. La información de conexión se comunica en texto, y las acciones y descargas emiten mensajes en una región `aria-live="polite"`.

Con `prefers-reduced-motion: reduce`, el arranque pausa personajes y previsualización, el desplazamiento de la página pasa a inmediato y se eliminan transición de separación, transición del interruptor y agitación CSS. Una acción explícita puede reanudar los sprites. La preferencia se consulta al cargar: no hay suscripción a cambios posteriores del sistema en esta versión. La pestaña oculta suspende la actualización y el dibujo de la escena.

## Do's and Don'ts

### Do:

- **Do** conservar las referencias físicas del juguete y comprobar los valores finales de la cascada CSS antes de ampliar el sistema.
- **Do** mantener separados la resolución LCD, el tamaño del fotograma y el tamaño visible escalado.
- **Do** acompañar los estados con etiquetas y conservar foco visible, pausa y adaptación a movimiento reducido.
- **Do** conservar píxeles y tiempos de los GIF, documentar las decisiones del PNG y mantener la procedencia junto a cada exportación.

### Don't:

- **Don't** atribuir al firmware los tiempos elegidos del PNG ni el comportamiento entre cubos.
- **Don't** suavizar los píxeles del personaje ni sustituir sus matrices por una imagen generada de aspecto similar.
- **Don't** convertir los colores de las carcasas en significados de estado ajenos a la implementación.
- **Don't** registrar esta extracción como una nueva identidad aprobada ni trasladarla a todo Moviemaker.
