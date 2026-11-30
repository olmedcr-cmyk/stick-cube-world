# Stick · mascota virtual plana

## Alcance y modo

Experience: una mascota de píxeles presente en un espacio plano, con conversación como entrada principal. Reemplaza la portada de cubos 3D por petición explícita del usuario. La personalidad elegida es curiosa y juguetona. La versión previa queda en `prototypes/cube-world/cube.html` y los originales se conservan.

## Trabajo y prueba

El usuario escribe, el personaje reacciona y luego retoma su propia rutina. Energía, ánimo, compañía y curiosidad influyen en las decisiones. La prueba visible es una acción animada con una intención en palabras, no una lista de botones ni un reclamo de IA abierta. La primera decisión autónoma llega en 8–12 segundos.

## Dirección

Compañero de sobremesa en 2D: paleta crema y salvia, personaje original, un lienzo ancho y una conversación inmediata. La indicación plana del usuario sustituye la anterior autoridad de carcasas. Se mantiene la tipografía y el vocabulario de píxeles. Semilla de dirección `81e71bdb`, candidato asignado 6: espacio cotidiano con diario conversacional. El formato y personalidad ya están fijados por el usuario; desarrollo mediante código, sin generación de imágenes ni llamadas de pago.

## Primer viewport

Stick y su estado encabezan una superficie sin perspectiva. Un hábitat de 96 × 64 contiene los sprites nativos de 32 × 32. La conversación está al lado en escritorio; en móvil, el campo de entrada sigue al personaje antes del historial. Pausa y autonomía permanecen accesibles. Tres indicadores discretos muestran estados reales, sin tarjetas de estadísticas.

## Momento e interacción

El personaje expresa una intención y actúa por su cuenta; una frase escrita interrumpe o modifica lo que hace. Tocar el lienzo provoca un saludo. Dormir, oscuridad y persiana tienen estados persistentes. La persiana sigue cubriendo el lienzo entero. La pausa y el movimiento reducido detienen la rutina; ocultar la página evita saltos de tiempo.

## Límites y validación

Motor local determinista con reconocimiento de frases, no conversación generativa. Estado y recuerdos limitados se guardan en el navegador; la conversación permanece solo en memoria de la pestaña. Sin cuentas, API ni despliegue externo. Verificar comandos, negación, texto desconocido, XSS, descanso, necesidades, pausa, estados cerrados, almacenamiento inválido, móvil y conservación de fuentes. No reclamar equivalencia con firmware.
