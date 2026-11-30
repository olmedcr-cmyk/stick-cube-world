# Stick Glyph · experimento archivado

El 9 de noviembre de 2026 el usuario descartó esta adaptación. El APK 0.2.0 conserva solo Stick normal y widget. Esta nota registra la prueba anterior; la nueva dirección se documenta en [GLYPH_GUIDE_SURFACE.md](GLYPH_GUIDE_SURFACE.md).

Modo **Experience**. Extensión del mundo de Stick para el Nothing Phone (4a) Pro confirmado por el usuario. Conserva la tipografía y el fondo crema de la portada; el círculo oscuro y las luces claras corresponden al destino físico.

El resultado inmediato es verificar tres gestos reconocibles en 13×13: reposo, caminar y dormir. La preview ofrece una sola matriz centrada, tres botones de acción, pausa, cuadrícula opcional y una rutina horaria. Las instrucciones de activación quedan en un desplegable. No se altera la mascota original ni sus guardados.

Los 137 puntos visibles son la máscara del teléfono. Los fotogramas enteros son la única fuente para Canvas y Java; no se utiliza reducción automática del mundo de 48×48. El suelo visual es el límite útil de la matriz, sin línea de suelo dibujada.

En 0.1.2 se condensan las proporciones de la pose fuente de 12×21 píxeles: doce filas de altura, cabeza redondeada 2/4/2, torso de dos columnas, brazos descendentes, cadera abierta y espinillas verticales. El paso distingue apoyo, despegue, elevación y aterrizaje; mantiene las piernas separadas y enlaza las vueltas sin saltos de posición. La cabeza también se conserva al caminar y tumbarse. Los puntos apagados de la preview son más sutiles. La máscara, el tamaño y separación de las luces y la retícula permanecen iguales; no se finge mayor resolución.

El APK de desarrollo está compilado y firmado; añade un servicio AOD y selección desde la app. La revisión Android termina sin errores y los recursos incluidos coinciden con la preview. La vista web explica que no enciende hardware. La rutina horaria de Glyph es independiente de las necesidades del motor web y reproduce ráfagas acotadas. La experiencia nativa, consumo y persistencia de la imagen requieren prueba en el dispositivo real.

Estado y comandos en [android/README.md](../../android/README.md). Revisión web de 9 de noviembre de 2026 en `prototypes/cube-world/.impeccable/review/glyph-review.json`.
