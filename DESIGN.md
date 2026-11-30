---
name: "Stick · A su aire"
description: "Un solo compañero autónomo en un cuadrado plano centrado, en crema y salvia."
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
  single-name:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-.035em"
  mobile-input:
    fontFamily: "'Trebuchet MS', Arial, sans-serif"
    fontSize: "16px"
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

# Design System: Stick · A su aire

## Superficie actual

Desde el 5 de noviembre de 2026, `index.html`, `single.css`, `single-renderer.js` y `single-app.js` muestran un único compañero en el centro. El contrato está en [STICK_DAILY_SURFACE.md](docs/contratos/STICK_DAILY_SURFACE.md). La composición de dos vecinos y sus componentes siguen disponibles en `neighbors.html`; su documentación se conserva en [legacy/DUO-DESIGN.md](legacy/DUO-DESIGN.md) y [legacy/duo-design.json](legacy/duo-design.json). Los tokens compartidos y de archivo permanecen en el frontmatter; las reglas siguientes describen la portada actual.

## Identidad y color

Se conservan la crema `paper`, el hábitat `sage`, la tinta `ink` y Trebuchet MS con alternativas Arial y sans-serif locales. El personaje de píxeles expresa la curiosidad y el juego; la interfaz acompaña sin perspectiva, carcasas, gradientes ni sombras. El hábitat es un cuadrado de esquinas rectas. No se descargan fuentes.

Nombre de 22px y peso 700; pensamientos y controles de 13px; reloj, estado y detalles de 12px. El campo usa 14px y pasa a 16px en móvil. Texto y cifras acompañan los estados, con foco de 3px en `focus`; el color no es la única señal.

## Composición

El contenedor ocupa como mínimo `100svh` y dispone filas flexibles equivalentes alrededor del cuadrado. Con los desplegables cerrados, el centro del lienzo coincide con el centro de la primera pantalla. La cabecera contiene nombre, hora local y un pensamiento con espacio reservado de 3.2em. Debajo quedan la acción, «Háblale», «Pausar», «Cuadrícula» y «Su día».

| Ancho de pantalla | Cuadrado visible | Margen mínimo |
| --- | --- | --- |
| Más de 600px | 288px | 24px |
| De 361px a 600px | 288px | 20px |
| Hasta 360px | 240px | 20px |

Los desplegables pueden ampliar la altura natural de la página. No se superponen a la escena. El lienzo nativo es de 48×48; los fotogramas fuente siguen siendo de 32×32. `imageSmoothingEnabled` permanece desactivado y CSS usa bordes de píxel nítidos.

## Interacción discreta

- El cuadrado completo permite saludar con un nombre accesible y foco interior.
- «Háblale» despliega el campo y lleva el foco al input. Escape lo cierra y devuelve el foco al botón. La respuesta es texto simple; no se conserva el chat.
- «Pausar» congela la animación y las decisiones; «Reanudar» las activa de nuevo. Los controles principales miden como mínimo 44px.
- «Cuadrícula» alterna una capa de medida sin capturar el puntero ni modificar el Canvas: una celda por píxel, guías cada ocho y contorno fino. Sus líneas de tinta usan alfa 0,11 y una capa de 0,14 para las guías; en escenas oscuras usan el color claro. El recuento 48 × 48 · 2.304 píxeles aparece sólo al activarla. El botón tiene estado `aria-pressed`, se maneja con teclado y guarda la preferencia. Los tres controles comparten una separación de 4px para caber en 240px de ancho.
- «Su día» es un `details` cerrado inicialmente: periodo del día, tres necesidades con etiqueta y valor, selector por familias de dieciocho actividades, selección de IA local y acceso al archivo anterior. No hay catálogo ni controles de vecinos en la portada.
- El estado del proveedor distingue comprobación, preparación, primera respuesta real y funcionamiento por rutinas. La interfaz sólo dice «IA local conectada» después de una decisión válida.

## Movimiento y comportamiento

La autonomía usa hora local, energía, ánimo y compañía. El modelo local sólo elige una acción permitida; el proveedor asocia una frase breve revisada. Las rutinas continúan si el modelo falta, tarda o devuelve una acción inválida. Las órdenes manuales tienen prioridad.

El paseo conserva una zancada de 12px, vuelo del pie de hasta 3px y elevación del cuerpo de hasta 1px; ahora recorre 16px hacia un lado y regresa al centro, alternando el lado entre decisiones. El pie de apoyo queda anclado al mundo y el braceo alterna. El personaje recorre espacio real y se detiene antes de cambiar de dirección. Las matrices fuente permanecen intactas.

El borde inferior es el apoyo y=47: no se dibuja línea de suelo ni plataforma dentro del cuadrado. Las paredes y el techo limitan los objetos y sus rebotes. Las diecinueve escenas del cuarto usan todo el lienzo y conservan la cabeza y el torso. La persiana cubre los 48×48 completos. Dormir invierte fondo y tinta. No se anima la interfaz de controles. Movimiento reducido pausa el motor al entrar o activar la preferencia; la persona puede reanudarlo explícitamente. Una pestaña oculta no acumula saltos temporales.

## Límites de esta superficie

Los cien extras y juegos compartidos se conservan en el archivo. La portada usa 103 extras: los noventa que no requieren viajar, con seis refinados, y trece nuevos; también conserva las secuencias fuente. El selector permite probar las diecinueve escenas del cuarto, sin desplegar una biblioteca en la portada. Las visitas superiores y laterales son escenas temporales y no añaden un segundo estado autónomo. El campo reconoce órdenes locales; no representa conversación generativa abierta. Este prototipo no emula el firmware original ni modifica el resto de Moviemaker.

El selector nativo y «Vamos» miden como mínimo 44px y reutilizan campo claro, contorno, foco y tinta. El selector usa 16px en móvil. El botón mantiene tinta también al pasar el puntero. Las hojas de contacto y las capturas de esta ampliación se conservan como room-* en .impeccable/review/.

El hábitat se compacta conservando el personaje de 21px: ocupa aproximadamente el 44% de la altura. Las escenas reajustan los anclajes a las paredes y el techo; el cambio no recorta ni escala la figura. Los tamaños visibles de 288 y 240px corresponden a ampliaciones enteras de 6× y 5×.
