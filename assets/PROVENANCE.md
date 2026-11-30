# Procedencia de los sprites

Revisión: 26 de octubre de 2026.

## Archivos aportados

El usuario proporcionó un sheet PNG de **400 × 450 píxeles** y cuatro GIF de **32 × 32 píxeles**. Se conservan copias byte a byte en `reference/`; [reference/manifest.json](reference/manifest.json) registra el nombre de cada original, tamaño y SHA-256. Los originales no se modifican.

| Copia local | Contenido utilizado | Fotogramas |
| --- | --- | ---: |
| `reference/sheet.png` | Quieto, Reposo 2, Sentarse, Enfadarse, Gesto alterno, Girar el cubo, Marearse, Prepararse para dormir | 100 |
| `reference/scratch-head.gif` | Rascarse la cabeza | 19 |
| `reference/wake-up.gif` | Despertar | 33 |
| `reference/stretch.gif` | Estirarse | 13 |
| `reference/sleep.gif` | Dormir | 37 |

Las fotografías previas se conservan como referencia de las carcasas. Los dibujos aproximados iniciales fueron sustituidos por estos archivos.

## Transformaciones documentadas

**GIF.** `tools/import_gifs.py` compone los fotogramas y rectángulos parciales en su lienzo de 32 × 32. Conserva orden, posiciones, duraciones y polaridad. No recorta ni desplaza el personaje. `Sleep` conserva tinta clara sobre fondo oscuro. La máscara binaria distingue tinta y fondo; los blancos 250–255 del GIF se representan como blanco. El archivo fuente conserva sus bytes y paleta originales.

**PNG.** `tools/import_sheet.py` aplica las regiones de `imported/sheet-regions.json`. Extrae 100 celdas sin bordes ni etiquetas de color y conserva los píxeles negros del personaje. Las sitúa sin escalar en un lienzo de 32 × 32, centradas horizontalmente y apoyadas abajo. Estos offsets son elegidos: el sheet no documenta el anclaje. Tampoco contiene tiempos; se asignan 110 ms por celda y 440 ms cuando marca STILL. La fila sin etiqueta recibe el nombre descriptivo «Gesto alterno», sin atribuirle una acción oficial.

Los importadores usan Python y Pillow offline y generan `sheet-data.js`, `imported/sheet.json`, `imported/gif-data.js` e `imported/gifs.json`. La aplicación usa esos datos sin dependencias de ejecución ni suavizado. Las doce secuencias y 202 fotogramas importados permanecen intactos.

## Actividades propias

`activities.js` añade seis escenas solicitadas por el usuario. Copia la cabeza y el torso del primer fotograma de Scratch Head; las articulaciones, accesorios y duraciones se construyen mediante código para este prototipo. No son animaciones originales de Radica ni fotogramas extraídos de los archivos aportados.

| Identificador | Actividad | Fotogramas |
| --- | --- | ---: |
| `bike` | Andar en bici | 24 |
| `juggle` | Malabares | 30 |
| `bed_jump` | Saltar en la cama | 32 |
| `stairs` | Subir escaleras | 28 |
| `close_blinds` | Cerrar persianas | 24 |
| `lights_off` | Apagar la luz | 18 |

Son 156 fotogramas nuevos. Cada secuencia declara `kind: "authored"` y `scene: true`, fuente `activities.js` y el GIF de referencia. Sus lienzos completos de 32 × 32 se dibujan en (0,0), sin espejo ni desplazamiento. La interfaz las identifica como «ANIMACIÓN NUEVA». Las persianas cerradas y la habitación oscura persistentes también son gráficos propios.

## Exportaciones

El atlas Canvas reúne **dieciocho secuencias y 358 fotogramas**, en ocho columnas de 32 × 32: **256 × 1440 píxeles**. Las celdas claras exportan tinta negra sobre transparencia; las oscuras conservan fondo negro y tinta blanca. Las últimas dos celdas no usadas quedan transparentes.

El JSON v2 registra dimensiones, orden, coordenadas del atlas, `kind`, `scene`, `bitmap`, `durationMs`, `background` y fuente. Las fuentes importadas incluyen SHA-256; las escenas propias identifican su código y referencia, sin atribuirse el hash de un original. Los fotogramas del PNG incluyen además `sourceRect`, `offset` y `markers`. El anclaje GIF está incorporado en el lienzo compuesto, sin inventar offsets adicionales. Los derivados están en `generated/`; no sustituyen los originales.

La pantalla del juguete aplica una paleta LCD verdosa. El visor y el atlas presentan la polaridad blanco/negro. Las visitas, los desplazamientos y la vida autónoma son comportamiento propio del prototipo, no firmware recuperado.

## Contexto y límites

El catálogo [Cube World en Spriters Resource](https://www.spriters-resource.com/lcd_handhelds/cubeworld/) y la ficha [Stickman (Normal)](https://www.spriters-resource.com/lcd_handhelds/cubeworld/asset/505284/) fueron las referencias públicas. El acceso inicial a la ficha respondió 403; el usuario resolvió la falta de material adjuntando el PNG y los GIF aquí conservados. [radica-cube-world-hack](https://github.com/npjg/radica-cube-world-hack) aporta contexto de investigación del hardware, no datos ejecutables usados por el prototipo.

La fidelidad a los archivos aportados no demuestra que todos sus gráficos procedan de la ROM. No se atribuye autoría nueva a los personajes ni se afirma una licencia de reutilización verificada. La licencia del repositorio de investigación no se extiende a estos gráficos.
