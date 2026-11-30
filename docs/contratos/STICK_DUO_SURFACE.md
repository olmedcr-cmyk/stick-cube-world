# Dos vecinos: contrato de interacción

La superficie amplía el mundo plano existente: Stick y Pip viven en dos cuadrados contiguos. El movimiento debe explicar quién invita, cómo se acercan, qué objeto comparten y cuándo vuelven a casa. Una interacción tiene acercamiento, juego y regreso; nunca se duplican personajes u objetos para simular un intercambio.

- Lienzo nativo 128×64, dos habitaciones de 64×64, puerta central y píxeles enteros. Sin cámara, perspectiva ni suavizado. Stick conserva las matrices originales; Pip añade una gorra mínima a las poses compatibles.
- Ocho escenas: saludo, visita, pelota, choque de manos, cuerda, caja, regalo y baile. Una escena compartida a la vez. La visita cruza realmente la puerta.
- Cada personaje conserva energía, ánimo, compañía, memoria y mapa individual. La selección cambia el destinatario del catálogo y los indicadores. El formulario puede dirigirse al seleccionado, a uno por nombre o a ambos.
- Separar cuadrados, volver a casa o pedir una acción individual cancela el juego sin duplicar el objeto ni premiar una actividad incompleta. El sueño, la oscuridad o una persiana cerrada impiden iniciar juegos compartidos.
- Pausa global y preferencia de movimiento reducido; detener tiempo también detiene objetos y poses. Las miniaturas siguen estáticas. Fuera de pantalla no transcurre tiempo.
- «Su mundo» conserva el mapa 3×3 y las 100 animaciones. No se inician encuentros ocultos en esa vista. Los viajes del catálogo se abren allí para mostrar el recorrido completo.
- Guardado local separado de ambos personajes y de la amistad. Migración desde `stick-pet-v1`, conservando la copia original. No se guardan mensajes. Motor de reglas local, sin servicios de IA ni comunicación entre dispositivos.

La revisión comprende estados vacío, independiente, juego, pausa, desconexión, sueño, persiana, selección y restauración; además de anchos 320, 390, 793, 1280 y 1440. Evidencias en `prototypes/cube-world/.impeccable/review/`.

## Caminar

El paso explica el desplazamiento entre vecinos: un pie queda apoyado en un punto del suelo mientras el otro se levanta y adelanta. La fase depende de los píxeles recorridos, con zancada de 12 píxeles, arco de 3 y elevación del cuerpo de como máximo 1. Brazos y piernas se alternan; la dirección procede del trayecto. Al llegar deja de caminar, aunque su vecino siga acercándose. La pausa congela tanto posición como paso. El coste se limita a dibujar los dos personajes sobre el lienzo existente; no se añaden efectos, bibliotecas ni temporizadores.
