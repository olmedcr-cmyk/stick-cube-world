# Un compañero en el centro

Petición del 5 de noviembre de 2026: un solo cuadrado plano centrado, con un personaje autónomo tipo mascota virtual y decisiones según la hora. Modo Experience; el personaje es el foco. Se conservan la paleta crema/salvia, Trebuchet, los píxeles fuente y las animaciones. La vista previa de dos vecinos se conserva en `neighbors.html`.

La portada muestra un único lienzo cuadrado nativo de 48×48, un pensamiento corto y controles discretos. La conversación, necesidades y explicación del motor se despliegan sólo al pedirlas. No se muestran el catálogo de cien miniaturas ni controles de vecinos en la portada.

El botón «Cuadrícula» permite inspeccionar las 2.304 celdas, con una guía cada ocho píxeles. Es una capa CSS independiente, ajustada a las dimensiones nativas y a los fondos claro y oscuro. La preferencia se conserva en el guardado existente; no cambia el personaje, el reloj, la memoria ni las decisiones. La posibilidad de llevarlo a una pantalla pequeña se documenta como propuesta en [HARDWARE.md](../../HARDWARE.md), sin afirmar pruebas físicas.

Las rutinas usan la hora local del navegador: mañana, día, tarde y noche. El personaje toma decisiones propias, descansa con poca energía y conserva sus necesidades sin castigar el tiempo fuera de la página. Una orden manual tiene prioridad. Pausa y movimiento reducido congelan la actividad.

Un modelo local opcional de Ollama elige entre acciones permitidas; el proveedor asocia una frase corta revisada a la acción. No genera código, no dibuja fotogramas, no recibe el historial del chat ni se conecta a una API de pago. Sólo se considera conectado tras comprobarlo; los fallos, retrasos y respuestas inválidas dejan funcionar la rutina local. La interfaz distingue ambos modos dentro de «Su día».

El caminar conserva el apoyo de un pie mientras el otro se levanta. La persiana cubre todo el cuadrado. Las escenas que necesitan varias habitaciones quedan en el archivo de vecinos. El estado nuevo usa su propia clave y migra a Stick sin modificar los guardados anteriores.

Verificación: ciclo según hora, cruce de medianoche, sueño manual, interrupciones, proveedor lento/inválido/desconectado, preservación de fuentes y estados, render real en escritorio y móvil.


## El cuadrado como habitación · ampliación del 5 de noviembre

El borde inferior del lienzo es el suelo, sin línea interior ni plataforma. Los pies en reposo y el apoyo de la marcha llegan a y=47; paredes y techo son x=0, x=47 e y=0. El personaje y los objetos se dibujan con coordenadas enteras; las visitas sólo se revelan al atravesar el borde. Las matrices fuente y el tamaño del cuerpo aprobado se conservan.

Se añaden trece actividades y se refinan seis existentes: diecinueve escenas nativas de 48×48 que aprovechan el cuarto. Pelotas, cuerda, saco de boxeo, mesa de DJ, batería, xilófono, bocata, yoga, ejercicio y stretching; caja contra pared, limpieza de todo el cristal, curiosidad en el borde, escalera hasta el techo, vecino desde arriba, visita y pelota compartida, descanso en la esquina. «Rascarse la cabeza» conserva su GIF original y se sitúa también sobre la base real.

No se reproduce la apariencia dañada del LCD de la fotografía de yoga. Las fotografías aportan referencias de gesto, proporción y ocupación del espacio; las articulaciones y tiempos son de este prototipo. La vista conserva un solo cuadrado: el vecino superior se asoma desde el borde y los visitantes laterales entran y salen en escenas acotadas, sin crear otro estado persistente.

«Su día» incluye un selector por familias, «Probar una actividad», y el botón «Vamos». La orden manual tiene prioridad; pausa, sueño, persiana y oscuridad siguen funcionando. Las escenas se incorporan a las rutinas y al conjunto acotado de opciones del modelo. La animación permanece a 8 poses/s, sin animación adicional de la interfaz ni nuevas dependencias.

Verificación focal: límites crudos de todas las poses, apoyos y colisiones reales con los bordes, una pelota compartida, interrupción y retirada del visitante, fuentes intactas, selector y órdenes en Chrome, muestras de escritorio/móvil y hojas de contacto.

## Proporción compacta

El ajuste posterior solicitado reduce el hábitat visible de 384 a 288px y la habitación nativa de 64 a 48px por lado. La figura conserva sus 21px de altura: ocupa aproximadamente 44% del cuadrado en vez de 33%. En pantallas de 360px o menos, el cuadrado visible mide 240px. Los escalados son enteros (6× o 5×), sin modificar las matrices fuente. Las paredes, el techo, las trayectorias de pelota y las entradas de visitantes se adaptan al nuevo límite; no se limita a recortar la escena anterior.

### Contraste con las referencias: siguiente revisión propuesta

El xilófono ya tiene seis láminas separadas y contactos alternados. La batería aprobada permanece intacta. La fotografía del músico aporta una referencia de postura y huecos, pero no permite identificar con certeza un xilófono; el objeto nuevo es una interpretación propia.

Para seguir acercando la figura al original, queda propuesto comparar una pose de pie equivalente, alineada por los pies y ampliada en múltiplos enteros. En las fotos naranja y negra la figura parece ocupar una proporción mayor del LCD que el 44% actual, pero la perspectiva y el bisel impiden tomarlo como medida exacta. No se ha aplicado otro cambio de escala. La siguiente comparación de movimiento debe usar los GIF aportados para estudiar fases y pausas; las fotografías estáticas no acreditan esos tiempos ni una emulación del firmware.
