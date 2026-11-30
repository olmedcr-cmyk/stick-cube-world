# 19 escenas para habitar el cuadrado

Repertorio implementado en la portada de Stick: **13 actividades nuevas y 6 refinadas**. Las seis refinadas reemplazan allí sus versiones anteriores; el total de extras disponibles pasa de 90 a **103**, además de las secuencias fuente y actividades previas. El archivo `neighbors.html` conserva sus cien escenas originales.

19 escenas propias basadas en las referencias aportadas: 13 actividades nuevas y 6 refinadas para el cuadrado completo. Cabeza y torso fuente conservados. Poses, objetos y tiempos propios; no se extraen animaciones del hardware ni se reproducen daños del LCD.

## Espacio y procedencia

La habitación mide **48 × 48 píxeles**. Su base es el límite inferior **y = 47**, sin una línea de suelo separada. Los contactos con paredes y techo usan los límites del cuadrado. Las fuentes de 32 × 32 y sus matrices permanecen intactas; el pintor copia cabeza y torso y dibuja articulaciones y accesorios propios.

Las fotografías aportadas sirven como referencia para gestos y objetos. No se interpretan defectos del LCD como rasgos del personaje. Estas escenas responden a la ampliación solicitada; no son secuencias extraídas del juguete ni una reproducción de su firmware. Se dibujan a ocho poses por segundo, sin suavizado.

## Probar las escenas

Abre **Su día → Probar una actividad**, elige una opción y pulsa **Vamos**. También puedes escribir su frase en «Háblale». La autonomía y el modelo local pueden elegir estas acciones cuando el estado de Stick lo permite. El modelo selecciona escenas ya implementadas; no genera nuevos fotogramas.

## Juegos

| Animación | Qué sucede | Frase | Duración | Cambio |
| --- | --- | --- | --- | --- |
| Saltar a la cuerda | La cuerda pasa sobre la cabeza y bajo los pies; aterriza en el borde del cuadrado. | Salta a la cuerda | 9,6 s | Refinada |

## Deporte

| Animación | Qué sucede | Frase | Duración | Cambio |
| --- | --- | --- | --- | --- |
| Botar una pelota | La pelota toca el límite inferior, rebota y vuelve a la mano. | Bota la pelota | 9,6 s | Refinada |
| Pelota contra el borde | Lanza contra la pared derecha del cuadrado y atrapa el rebote. | Lanza la pelota contra la pared | 10,8 s | Refinada |
| Boxear con un saco | Alterna los guantes; el saco cuelga del techo y se balancea tras cada golpe. | Ponte a boxear | 10,8 s | Nueva |
| Hacer ejercicio | Salta abriendo brazos y piernas, y vuelve a apoyar los pies en el borde inferior. | Haz ejercicio | 9,6 s | Nueva |

## Música

| Animación | Qué sucede | Frase | Duración | Cambio |
| --- | --- | --- | --- | --- |
| Hacer de DJ | Se lleva una mano al auricular y mueve un disco mientras cambia el ritmo. | Haz de DJ | 10,4 s | Nueva |
| Tocar la batería | Alterna las baquetas entre caja, bombo y platillo, apoyados en la base del cuadrado. | Toca la batería | 10,4 s | Nueva |
| Tocar el xilófono | Alterna dos mazas sobre seis láminas separadas de distintos tamaños. | Toca el xilófono | 8,0 s | Refinada |

## Pequeñas rutinas

| Animación | Qué sucede | Frase | Duración | Cambio |
| --- | --- | --- | --- | --- |
| Comer un bocata | Acerca el bocata a la boca, da tres bocados y termina las migas. | Come un bocata | 9,6 s | Nueva |
| Hacer yoga | Se sienta con las piernas cruzadas y las palmas abiertas; respira y vuelve a levantarse. | Haz yoga | 10,4 s | Nueva |

## Ejercicio

| Animación | Qué sucede | Frase | Duración | Cambio |
| --- | --- | --- | --- | --- |
| Estirarse contra la pared | Apoya las manos en el borde derecho y estira una pierna sin separar el otro pie de la base. | Estírate contra la pared | 12,0 s | Nueva |

## Su espacio

| Animación | Qué sucede | Frase | Duración | Cambio |
| --- | --- | --- | --- | --- |
| Llevar una caja hasta la pared | Empuja una caja sobre la base hasta que toca el borde derecho, comprueba que ya no avanza y vuelve. | Empuja la caja hasta la pared | 12,0 s | Refinada |
| Limpiar todo el cristal | Recorre el frente del cuadrado con una escobilla larga, limpiando arriba, en medio y junto a la base. | Limpia los cristales | 13,0 s | Refinada |
| Curiosear por el borde | Se acerca a la pared izquierda, apoya una mano, mira al otro lado y regresa a su sitio. | Mira por el borde | 10,0 s | Nueva |
| Tocar el techo | Sube una escalera apoyada en la base, toca el límite superior con la mano y vuelve a bajar. | Toca el techo | 14,0 s | Nueva |
| Descansar en la esquina | Se sienta junto al borde izquierdo, apoya la espalda y estira las piernas sobre la base del cuadrado. | Descansa en la esquina | 12,0 s | Nueva |

## Con un vecino

| Animación | Qué sucede | Frase | Duración | Cambio |
| --- | --- | --- | --- | --- |
| Saludar al vecino de arriba | Un vecino se asoma boca abajo desde el borde superior; se miran y se saludan antes de despedirse. | Saluda al vecino de arriba | 12,0 s | Nueva |
| Una visita en su cuadrado | Pip entra por el borde derecho, ambos se saludan y chocan una mano antes de que vuelva a su casa. | Saluda a Pip en tu cuadrado | 12,0 s | Nueva |
| Pasarse la pelota en casa | Un vecino entra en su cuadrado y ambos se pasan una sola pelota de mano a mano; después se despiden. | Pasa la pelota a Pip | 14,0 s | Nueva |

## Visitas y límites

Las escenas de visita muestran temporalmente a otro personaje en el cuadrado. Su entrada, saludo, intercambio de pelota y salida pertenecen a la animación: este visitante no tiene un segundo cerebro, necesidades o memoria independientes. El vecino de arriba se asoma por el borde superior; la portada mantiene un único cuadrado.

Para la convivencia con dos motores independientes y el mapa de varios cuadrados se conserva «Vecinos y animaciones». Las escenas de esta ampliación no se añaden al archivo ni cambian sus exportaciones anteriores.

## Regenerar documentación y metadatos

Desde la raíz del repositorio:

```bash
node tools/export_room_catalog.cjs
```

El comando carga únicamente los tres packs de escenas y su catálogo, sin dibujar ni abrir archivos fuente. Escribe este documento y `assets/generated/room-animations.json`, que contiene frases, categorías, duraciones y límites sin funciones de dibujo.
