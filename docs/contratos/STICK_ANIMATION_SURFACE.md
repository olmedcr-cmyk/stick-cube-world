# Ampliación de animaciones de Stick

## Alcance y dirección

Extensión del mundo plano existente, modo Experience. El usuario pide unas 100 animaciones extra, siempre minimalistas, que aprovechen el cuadrado y permitan viajar hacia otro encima o a los lados. Se conservan crema, salvia, Trebuchet, tinta monocroma y las matrices originales de Cube World.

## Movimiento principal

El momento focal es la continuidad entre cuadrados: una escalera, puerta, cuerda o plataforma lleva al personaje a una celda vecina y la posición permanece allí al terminar. La superficie pasa a 96 × 96, una cuadrícula real de 3 × 3 celdas de 32 × 32. Las escenas internas emplean objetos de un píxel y cabeza/torso extraídos de la referencia; no se reinterpretan sus proporciones.

## Entrada y respuesta

El chat conserva prioridad. El catálogo añade 100 elecciones con búsqueda, diez familias y páginas de doce miniaturas estáticas. Elegir reproduce la animación principal y explica la acción en el chat. Los pensamientos quedan fuera del lienzo para aprovechar las nueve habitaciones. Los bordes del mundo rechazan viajes sin teletransportar; las interrupciones conservan la celda de origen.

## Presupuesto y controles

Sólo el personaje principal se anima. Los dibujos nuevos usan ocho poses por segundo, Canvas y coordenadas enteras, sin dependencias ni llamadas de pago. Pausa, movimiento reducido, pestaña oculta y sueño conservan los controles existentes. Las miniaturas no ejecutan 100 bucles en paralelo.

## Verificación

Confirmar 100 IDs, diez familias de diez, comandos válidos, escenas visualmente distintas y con movimiento, rutas y límites, cancelación, persistencia, pausa y originales intactos. Chrome real debe renderizar el repertorio, la búsqueda y los tamaños escritorio/móvil. Las hojas de contacto muestran varias fases de cada una; el listado documenta exactamente lo implementado.
