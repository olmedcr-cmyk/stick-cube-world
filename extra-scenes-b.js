/* Cincuenta escenas propias: casa, taller, rutinas, curiosidad y pequeños trucos.
   El pintor compartido conserva la cabeza y el torso del Stickman de referencia. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (a, b, q) => a + (b - a) * q;
  const phase = (t, period = 1) => (t / period) % 1;
  const swing = (t, period = 1) => Math.sin(t / period * TAU);
  const triangle = (t, period = 1) => 1 - Math.abs(phase(t, period) * 2 - 1);
  const packs = [];
  function scene(id, label, category, description, command, keywords, duration, energy, draw) {
    const phrases = [...new Set([...keywords, label.toLowerCase(), command.toLowerCase()])];
    packs.push({ id, label, category, description, command, keywords: phrases, duration, energy, draw });
  }
  function actor(p, cx = 13, top = 10, left, right, extra = {}) {
    const pose = { ...extra };
    if (left) pose.leftArm = [[(cx - 2 + left[0]) / 2, top + 8], left];
    if (right) pose.rightArm = [[(cx + 2 + right[0]) / 2, top + 8], right];
    p.person(cx, top, pose);
  }
  function table(p, x = 21, y = 24, width = 10) {
    p.line(x, y, x + width - 1, y); p.line(x + 1, y, x + 1, 30); p.line(x + width - 2, y, x + width - 2, 30);
  }
  function box(p, x, y, width = 6, height = 6) {
    p.rect(x, y, width, height); p.line(x + Math.floor(width / 2), y, x + Math.floor(width / 2), y + 2);
  }
  function cup(p, x, y) {
    p.rect(x, y, 5, 6); p.rect(x + 4, y + 1, 3, 3);
  }
  function steam(p, x, y, t) {
    for (let n = 0; n < 2; n++) {
      const rise = (t * 3 + n * 3) % 6;
      p.pixel(x + n * 3 + Math.round(swing(t + n) * .5), y - rise);
    }
  }
  function spark(p, x, y, t) { if (phase(t, .5) < .5) p.star(x, y, 2); }
  function seated(p, cx, top, left, right) {
    p.line(cx - 3, 25, cx + 4, 25); p.line(cx - 3, 25, cx - 3, 30);
    p.line(cx + 4, 25, cx + 4, 30);
    actor(p, cx, top, left, right, {
      leftLeg: [[cx + 3, 25], [cx + 3, 30]],
      rightLeg: [[cx + 6, 25], [cx + 6, 30]],
    });
  }

  // CASA: cada útil tiene una silueta y una trayectoria distintas.
  scene('clean_window', 'Limpiar los cristales', 'casa', 'Limpia el cristal con un paño; las manchas desaparecen y el marco brilla.', 'Limpia los cristales', ['limpia los cristales', 'limpiar los cristales', 'limpia cristales', 'limpiar cristales', 'limpia la ventana', 'limpiar la ventana', 'limpia ventanas', 'limpiar ventanas'], 6, 'active', (p, t, q) => {
    p.rect(20, 3, 11, 22); p.line(25, 3, 25, 24); p.line(20, 14, 30, 14);
    const spots = [[22, 7], [28, 10], [23, 19], [28, 22]];
    spots.forEach(([x, y], i) => { if (q < (i + 1) / 5) { p.pixel(x, y); p.pixel(x + 1, y + 1); } });
    const hand = [22 + triangle(t, 1.2) * 5, 8 + triangle(t + .3, 2.5) * 13];
    actor(p, 14, 10, undefined, hand); p.fill(hand[0] - 1, hand[1] - 1, 3, 2);
    if (q > .82) p.star(28, 7, 2);
  });
  scene('sweep', 'Barrer el suelo', 'casa', 'Junta pequeñas motas con una escoba de cerdas anchas.', 'Barre el suelo', ['barre el suelo', 'barrer el suelo', 'usa la escoba'], 5.5, 'active', (p, t, q) => {
    const x = 21 + swing(t, 1.2) * 4;
    actor(p, 12, 10, [17, 20], [19, 17]); p.line(19, 17, x, 27);
    p.line(x - 3, 28, x + 3, 28); for (let i = -3; i <= 3; i += 2) p.line(x + i, 28, x + i, 30);
    for (let i = 0; i < 6; i++) p.pixel(mix(17 + i * 2, 27 + i % 2, q), 30 - i % 2);
  });
  scene('mop', 'Pasar la fregona', 'casa', 'Moja la fregona en un cubo y la desliza por el suelo.', 'Pasa la fregona', ['pasa la fregona', 'pasar la fregona', 'friega con fregona'], 6, 'active', (p, t) => {
    p.line(2, 24, 3, 30); p.line(3, 30, 8, 30); p.line(8, 30, 9, 24); p.line(2, 24, 9, 24); p.ellipse(5, 23, 3, 2);
    const x = 21 + swing(t, 2) * 5;
    actor(p, 14, 10, undefined, [20, 19]); p.line(20, 17, x, 28);
    for (let i = -2; i <= 2; i++) p.line(x, 28, x + i * 2, 30);
    if (phase(t, 2) > .35) { p.line(19, 31, 23, 31); p.pixel(27, 30); }
  });
  scene('vacuum', 'Pasar la aspiradora', 'casa', 'Empuja una boquilla mientras la aspiradora rueda detrás.', 'Pasa la aspiradora', ['pasa la aspiradora', 'pasar la aspiradora', 'aspira el suelo'], 6, 'active', (p, t, q) => {
    p.ellipse(5, 27, 4, 3); p.circle(3, 30, 1); p.circle(7, 30, 1);
    const x = 24 + swing(t, 1.5) * 4;
    p.line(8, 26, 9, 20); p.line(9, 20, 13, 18); p.line(13, 18, 19, 20);
    actor(p, 14, 10, undefined, [20, 20]); p.line(20, 20, x, 29); p.fill(x - 3, 29, 7, 2);
    for (let i = 0; i < 4; i++) if (q < (i + 1) / 5) p.pixel(20 + i * 3, 30 - i % 2);
  });
  scene('dust', 'Quitar el polvo', 'casa', 'Pasa un plumero por una balda y levanta una nube de polvo.', 'Quita el polvo', ['quita el polvo', 'quitar el polvo', 'usa el plumero'], 5, 'active', (p, t, q) => {
    p.line(21, 15, 31, 15); p.line(22, 16, 22, 19); p.line(29, 16, 29, 19); p.rect(27, 8, 4, 7);
    const x = 23 + swing(t, 1.5) * 3;
    actor(p, 14, 10, undefined, [21, 17]); p.line(20, 17, x, 12); p.star(x, 11, 3);
    if (q < .8) for (let i = 0; i < 3; i++) p.pixel(x + i * 2 - 2, 8 - phase(t + i * .2) * 4);
  });
  scene('scrub_floor', 'Frotar el suelo', 'casa', 'Se arrodilla y frota una mancha con un cepillo corto.', 'Frota el suelo', ['frota el suelo', 'frotar el suelo', 'limpia la mancha del suelo'], 6, 'active', (p, t, q) => {
    const x = 23 + swing(t, .7) * 3;
    actor(p, 12, 15, [8, 26], [x, 28], { leftLeg: [[7, 28], [5, 30]], rightLeg: [[17, 30], [19, 30]] });
    p.fill(x - 2, 28, 5, 2); p.line(x - 2, 30, x + 2, 30);
    for (let i = 0; i < 7; i++) if (q < (i + 1) / 8) p.pixel(20 + i, 31 - i % 2);
  });
  scene('wash_dishes', 'Lavar los platos', 'casa', 'Gira un plato bajo el grifo y lo deja limpio en el escurridor.', 'Lava los platos', ['lava los platos', 'lavar los platos', 'friega los platos'], 6, 'active', (p, t, q) => {
    table(p, 20, 25, 12); p.line(21, 25, 23, 28); p.line(23, 28, 28, 28); p.line(28, 28, 30, 25);
    p.line(29, 24, 29, 17); p.line(26, 17, 29, 17); p.pixel(26, 18);
    if (q < .8) { p.pixel(26, 20 + phase(t, .4) * 3); p.ellipse(23, 22, 3, 3 - triangle(t, 1.2) * 2); }
    else { p.line(22, 24, 24, 19); p.line(25, 24, 27, 19); p.star(23, 17, 2); }
    actor(p, 13, 10, undefined, [22, 21 + swing(t, 1)]);
  });
  scene('hang_laundry', 'Tender la ropa', 'casa', 'Levanta una camiseta y la sujeta a un tendedero con dos pinzas.', 'Tiende la ropa', ['tiende la ropa', 'tender la ropa', 'cuelga la ropa'], 6, 'active', (p, t, q) => {
    p.line(2, 8, 30, 8); p.line(2, 6, 2, 30); p.line(30, 6, 30, 30);
    const y = mix(20, 10, clamp(q * 2));
    p.line(20, y, 26, y); p.line(20, y, 18, y + 3); p.line(18, y + 3, 21, y + 4); p.line(21, y + 4, 21, y + 9);
    p.line(21, y + 9, 26, y + 9); p.line(26, y + 9, 26, y + 4); p.line(26, y + 4, 29, y + 3); p.line(29, y + 3, 26, y);
    actor(p, 13, 10, undefined, q < .65 ? [20, y + 1] : [19, 21]);
    if (q > .45) { p.fill(21, 7, 2, 4); p.fill(25, 7, 2, 4); }
  });
  scene('fold_laundry', 'Doblar una camiseta', 'casa', 'Dobla mangas y cuerpo hasta dejar un pequeño rectángulo sobre la mesa.', 'Dobla la ropa', ['dobla la ropa', 'doblar la ropa', 'dobla una camiseta'], 5, 'calm', (p, t, q) => {
    table(p, 18, 26, 14);
    if (q < .35) { p.rect(22, 20, 6, 6); p.rect(19, 20, 4, 3); p.rect(27, 20, 4, 3); }
    else if (q < .7) { p.rect(22, 20, 6, 6); p.line(24, 20, 24, 25); }
    else { p.rect(22, 23, 6, 3); p.line(23, 24, 26, 24); }
    actor(p, 12, 10, [18, 22 + swing(t)], [23, 22 + swing(t + .3)]);
  });
  scene('paint_wall', 'Pintar una pared', 'casa', 'Sube y baja un rodillo dejando franjas de pintura en una pared.', 'Pinta la pared', ['pinta la pared', 'pintar la pared', 'usa el rodillo'], 6, 'active', (p, t, q) => {
    p.line(31, 2, 31, 31); p.rect(3, 25, 6, 6); p.ellipse(6, 25, 3, 1);
    for (let x = 23; x <= 29; x += 2) for (let y = 5; y < 5 + q * 20; y += 2) p.pixel(x, y);
    const y = 8 + triangle(t, 1.8) * 15;
    actor(p, 14, 10, undefined, [21, 20]); p.line(21, 20, 25, y + 3); p.line(25, y + 3, 27, y + 3);
    p.fill(24, y, 6, 3);
  });

  // TALLER: herramientas, material y una pequeña tarea terminada.
  scene('hammer', 'Clavar un clavo', 'taller', 'Golpea un clavo con un martillo hasta hundirlo en una tabla.', 'Clava un clavo', ['clava un clavo', 'clavar un clavo', 'usa el martillo'], 5, 'active', (p, t, q) => {
    table(p, 20, 25, 12); p.fill(20, 23, 12, 2); const nail = 19 + q * 4;
    p.line(25, nail, 25, 23); p.line(24, nail, 26, nail);
    const y = nail - 2 - triangle(t, .65) * 7;
    actor(p, 13, 10, undefined, [21, y + 3]); p.line(21, y + 3, 25, y); p.fill(23, y - 1, 5, 2);
    if (phase(t, .65) < .13) { p.pixel(28, 20); p.pixel(22, 20); }
  });
  scene('saw', 'Serrar una tabla', 'taller', 'Mueve una sierra dentada sobre una tabla y deja caer el extremo.', 'Sierra una tabla', ['sierra una tabla', 'serrar una tabla', 'usa la sierra'], 6, 'active', (p, t, q) => {
    table(p, 20, 25, 10); p.fill(19, 22, 12, 2);
    const offset = swing(t, .7) * 2;
    actor(p, 12, 10, [18, 22], [20 + offset, 18]); p.rect(18 + offset, 17, 4, 4);
    p.line(21 + offset, 18, 29 + offset, 22); p.line(21 + offset, 20, 29 + offset, 22);
    for (let i = 0; i < 4; i++) p.pixel(22 + offset + i * 2, 21 + i % 2);
    if (q > .75) { p.line(28, 24, 30, 27 + (q - .75) * 12); p.pixel(27, 27); }
  });
  scene('drill', 'Taladrar la pared', 'taller', 'Apoya un taladro en la pared; salen pequeñas virutas del agujero.', 'Taladra la pared', ['taladra la pared', 'taladrar la pared', 'usa el taladro'], 5, 'active', (p, t, q) => {
    p.line(30, 4, 30, 31); const dx = q > .2 && q < .8 ? Math.round(swing(t, .18)) : 0;
    actor(p, 14, 10, [21, 21], [22, 18]); p.fill(22 + dx, 16, 5, 4); p.fill(23 + dx, 20, 2, 3);
    p.line(27 + dx, 18, 30, 18); if (q > .2) p.fill(29, 17, 2, 3);
    if (q > .2 && q < .85) for (let i = 0; i < 3; i++) p.pixel(27 + i, 21 + phase(t + i * .2, .8) * 8);
  });
  scene('tighten_screw', 'Apretar un tornillo', 'taller', 'Gira un destornillador sobre el tornillo de una caja.', 'Aprieta un tornillo', ['aprieta un tornillo', 'apretar un tornillo', 'usa el destornillador'], 5, 'calm', (p, t, q) => {
    table(p, 20, 26, 12); box(p, 22, 21, 8, 5); const y = 20 + Math.min(q, .8) * 2;
    p.line(25, y - 6, 25, y); p.rect(24, y - 10, 3, 4);
    p.line(24 - triangle(t, .7), y - 8, 26 + triangle(t, .7), y - 8);
    actor(p, 14, 10, undefined, [25, y - 8]); p.line(24, y, 26, y);
    if (q > .85) p.star(29, 17, 2);
  });
  scene('stack_boxes', 'Apilar cajas', 'taller', 'Levanta una caja y la coloca encima de otras dos.', 'Apila las cajas', ['apila las cajas', 'apilar cajas', 'apila cajas'], 6, 'active', (p, t, q) => {
    box(p, 24, 25); box(p, 24, 19);
    const lift = clamp(q * 2), place = clamp((q - .5) * 2);
    const x = mix(16, 24, place), y = mix(25, 13, lift);
    box(p, x, y); actor(p, 12, 10, [x, y + 3], [x + 4, y + 3]);
    if (q > .9) p.line(22, 11, 24, 9);
  });
  scene('push_box', 'Empujar una caja', 'taller', 'Se inclina y empuja una caja pesada de un lado al otro.', 'Empuja la caja', ['empuja la caja', 'empujar una caja', 'empuja una caja'], 6, 'active', (p, t, q) => {
    const x = 13 + q * 10, cx = x - 8;
    box(p, x, 22, 8, 9);
    actor(p, cx, 10, [x, 24], [x, 23], { leftLeg: [[cx - 2, 27], [cx - 4, 30]], rightLeg: [[cx + 2, 27], [cx + 3, 30 - triangle(t, .8) * 2]] });
    if (phase(t, .8) < .4) p.pixel(x - 2, 30);
  });
  scene('pull_cart', 'Tirar de una carretilla', 'taller', 'Arrastra un pequeño carrito cargado con una caja.', 'Tira del carrito', ['tira del carrito', 'tirar del carrito', 'arrastra el carrito'], 6, 'active', (p, t, q) => {
    const shift = q * 9, cx = 17 + shift;
    box(p, 2 + shift, 21, 7, 7); p.line(1 + shift, 28, 11 + shift, 28);
    p.circle(3 + shift, 30, 1); p.circle(9 + shift, 30, 1); p.line(11 + shift, 28, 14 + shift, 23);
    actor(p, cx, 10, [14 + shift, 23], [cx + 4, 21], { leftLeg: [[cx - 3, 26], [cx - 4, 30 - triangle(t, .8) * 2]], rightLeg: [[cx + 2, 26], [cx + 3, 30]] });
  });
  scene('measure_wall', 'Medir la pared', 'taller', 'Extiende una cinta métrica, consulta las marcas y la recoge.', 'Mide la pared', ['mide la pared', 'medir la pared', 'usa la cinta metrica'], 5, 'calm', (p, t, q) => {
    p.line(30, 3, 30, 31); const extent = Math.sin(q * Math.PI), x = 22 - extent * 7;
    actor(p, 12, 10, undefined, [x, 19]); p.rect(x - 1, 18, 4, 4); p.line(x + 2, 19, 30, 19);
    for (let mark = Math.ceil(x + 3); mark < 30; mark += 3) p.line(mark, 19, mark, 20);
    p.line(29, 18, 30, 18);
  });
  scene('build_bricks', 'Construir con ladrillos', 'taller', 'Coloca ladrillos alternados hasta construir un pequeño muro.', 'Construye un muro', ['construye un muro', 'construir un muro', 'pon ladrillos'], 7, 'active', (p, t, q) => {
    const count = Math.min(5, Math.floor(q * 6));
    for (let i = 0; i < count; i++) { const row = Math.floor(i / 2), col = i % 2; p.rect(20 + col * 5 + row % 2, 28 - row * 4, 5, 4); }
    const piece = phase(t, 1.2), y = 20 + piece * 7;
    actor(p, 12, 10, [17, 20], [21, y]);
    if (count < 5) p.rect(20, y - 2, 5, 3); else p.line(18, 28, 19, 26);
  });
  scene('change_bulb', 'Cambiar una bombilla', 'taller', 'Se sube a un taburete y enrosca una bombilla que empieza a brillar.', 'Cambia la bombilla', ['cambia la bombilla', 'cambiar la bombilla', 'pon una bombilla'], 6, 'active', (p, t, q) => {
    p.line(17, 0, 17, 3); p.rect(15, 3, 5, 2);
    p.line(8, 25, 25, 25); p.line(10, 25, 10, 30); p.line(23, 25, 23, 30);
    actor(p, 16, 4, [13, 8], [20 + Math.round(swing(t, .7)), 6]);
    p.circle(17, 7, 2); p.line(16, 5, 18, 5);
    if (q > .65) { p.line(12, 5, 10, 4); p.line(22, 5, 24, 4); p.line(17, 11, 17, 12); }
  });

  // RUTINA: acciones pequeñas con objetos de uno o dos trazos.
  scene('brush_teeth', 'Cepillarse los dientes', 'rutina', 'Mueve el cepillo frente a la boca y aparecen dos burbujas de espuma.', 'Cepíllate los dientes', ['cepillate los dientes', 'cepillarse los dientes', 'lavate los dientes'], 5, 'calm', (p, t) => {
    const x = 19 + swing(t, .45) * 2;
    actor(p, 14, 10, [9, 22], [x + 2, 14]); p.line(15, 14, x + 3, 14); p.fill(15, 13, 3, 2);
    p.circle(20, 17 + phase(t, 1.6) * 4, 1); p.pixel(18, 18 + phase(t + .5, 1.6) * 4);
    cup(p, 4, 22);
  });
  scene('wash_face', 'Lavarse la cara', 'rutina', 'Recoge agua de un lavabo y se la lleva a la cara.', 'Lávate la cara', ['lavate la cara', 'lavarse la cara', 'lava tu cara'], 5.5, 'calm', (p, t) => {
    table(p, 19, 26, 13); p.line(20, 26, 23, 29); p.line(23, 29, 28, 29); p.line(28, 29, 31, 26);
    p.line(29, 25, 29, 20); p.line(26, 20, 29, 20); p.pixel(26, 22 + phase(t, .5) * 3);
    const lift = triangle(t, 2), x = mix(23, 15, lift), y = mix(25, 14, lift);
    actor(p, 13, 10, [x - 2, y], [x + 1, y]);
    if (lift > .65) { p.pixel(10, 16); p.pixel(17, 18); p.pixel(19, 15); }
  });
  scene('comb_hair', 'Peinarse', 'rutina', 'Pasa un pequeño peine sobre la cabeza y recoloca un mechón rebelde.', 'Péinate', ['peinate', 'peinarse', 'usa el peine'], 5, 'calm', (p, t, q) => {
    const x = 13 + swing(t, 1) * 4;
    actor(p, 15, 10, undefined, [x + 4, 8]); p.line(x, 7, x + 5, 7);
    for (let i = 0; i < 6; i += 2) p.line(x + i, 7, x + i, 9);
    if (q < .8) { p.line(14, 10, 13, 8); p.pixel(15, 8); } else p.line(14, 9, 16, 9);
    p.rect(26, 7, 5, 14); p.line(28, 21, 28, 25);
  });
  scene('drink_water', 'Beber agua', 'rutina', 'Levanta un vaso, bebe un sorbo y lo deja de nuevo en la mesa.', 'Bebe agua', ['bebe agua', 'beber agua', 'toma agua'], 4.5, 'calm', (p, t, q) => {
    table(p, 23, 25, 9); const lift = Math.sin(q * Math.PI), x = mix(25, 18, lift), y = mix(20, 12, lift);
    p.rect(x, y, 4, 5); p.line(x, y + 2 + q * 2, x + 3, y + 2 + q * 2);
    actor(p, 13, 10, undefined, [x, y + 3]);
  });
  scene('eat_apple', 'Comer una manzana', 'rutina', 'Acerca una manzana a la boca y la va convirtiendo en un corazón.', 'Come una manzana', ['come una manzana', 'comer una manzana', 'come manzana'], 5.5, 'calm', (p, t, q) => {
    const lift = triangle(t, 1.8), x = 20 - lift * 3, y = 20 - lift * 5;
    actor(p, 13, 10, undefined, [x - 1, y + 2]);
    if (q < .7) { p.circle(x, y, q < .35 ? 3 : 2); p.pixel(x, y - 3); p.pixel(x + 1, y - 4); }
    else { p.line(x, y - 2, x, y + 2); p.line(x - 1, y - 2, x + 1, y - 2); p.line(x - 1, y + 2, x + 1, y + 2); }
  });
  scene('cook_pan', 'Cocinar en una sartén', 'rutina', 'Sacude la sartén y voltea una tortita en una pequeña parábola.', 'Cocina en la sartén', ['cocina en la sarten', 'cocinar en una sarten', 'voltea una tortita'], 6, 'active', (p, t) => {
    table(p, 22, 26, 10); p.rect(24, 24, 5, 2); const cycle = phase(t, 2), y = 22 - Math.sin(cycle * Math.PI) * 10;
    p.line(20, 21, 24, 23); p.line(23, 23, 30, 23); p.line(23, 23, 25, 25); p.line(25, 25, 28, 25); p.line(28, 25, 30, 23);
    actor(p, 13, 10, undefined, [20, 21]); p.ellipse(27, y, 3, cycle > .3 && cycle < .7 ? 1 : 0);
  });
  scene('stir_soup', 'Remover una sopa', 'rutina', 'Remueve una olla humeante con una cuchara de madera.', 'Remueve la sopa', ['remueve la sopa', 'remover la sopa', 'cocina sopa'], 5.5, 'calm', (p, t) => {
    table(p, 20, 27, 12); p.rect(22, 21, 8, 6); p.ellipse(26, 21, 4, 1); p.line(20, 23, 22, 23); p.line(30, 23, 31, 23);
    const x = 25 + swing(t, 1.2) * 3;
    p.line(x, 15, 26 + swing(t + .3, 1.2) * 2, 23); actor(p, 13, 10, undefined, [x, 16]); steam(p, 24, 17, t);
  });
  scene('make_coffee', 'Preparar café', 'rutina', 'Inclina una cafetera y llena una taza con un hilo de café.', 'Prepara café', ['prepara cafe', 'preparar cafe', 'haz cafe'], 5.5, 'calm', (p, t, q) => {
    table(p, 20, 27, 12); cup(p, 24, 21); const tilt = Math.sin(q * Math.PI);
    p.rect(17, 16 - tilt, 6, 6); p.line(16, 16 - tilt, 23, 16 - tilt); p.line(23, 17, 26, 19);
    actor(p, 11, 10, undefined, [18, 20]);
    if (q > .2 && q < .8) p.line(26, 19, 26, 23); if (q > .6) { p.line(25, 23, 27, 23); steam(p, 25, 19, t); }
  });
  scene('read_book', 'Leer un libro', 'rutina', 'Se sienta con un libro abierto y pasa las páginas lentamente.', 'Lee un libro', ['lee un libro', 'leer un libro', 'ponte a leer'], 7, 'calm', (p, t) => {
    seated(p, 11, 10, [16, 22], [25, 22]); p.line(15, 17, 20, 19); p.line(20, 19, 27, 17);
    p.line(15, 17, 15, 24); p.line(15, 24, 20, 26); p.line(20, 26, 27, 24); p.line(27, 24, 27, 17); p.line(20, 19, 20, 26);
    const page = phase(t, 2.2); if (page > .65) p.line(20, 19, 27 - (page - .65) / .35 * 12, 16);
    p.line(16, 20, 18, 21); p.line(23, 21, 25, 20);
  });
  scene('write_letter', 'Escribir una carta', 'rutina', 'Escribe varias líneas sobre una hoja y firma al final.', 'Escribe una carta', ['escribe una carta', 'escribir una carta', 'escribe una nota'], 6, 'calm', (p, t, q) => {
    table(p, 18, 26, 14); p.rect(21, 18, 10, 8);
    const row = Math.min(2, Math.floor(q * 3)), x = 23 + phase(t, 1) * 5, y = 20 + row * 2;
    for (let i = 0; i <= row; i++) p.line(23, 20 + i * 2, i < row ? 28 : x, 20 + i * 2);
    actor(p, 12, 10, undefined, [x, y - 2]); p.line(x + 1, y - 4, x, y);
  });

  // CURIOSIDAD: descubrimientos pequeños y fáciles de leer a escala de píxel.
  scene('magnifying_glass', 'Explorar con una lupa', 'curiosidad', 'Sigue con una lupa a un pequeño insecto que recorre el suelo.', 'Explora con la lupa', ['explora con la lupa', 'usa una lupa', 'mira con la lupa'], 6, 'calm', (p, t) => {
    const x = 23 + swing(t, 3) * 4;
    p.fill(x, 29, 2, 1); p.pixel(x - 1, 28); p.pixel(x + 2, 30);
    p.circle(x, 24, 4); p.line(x - 3, 21, x - 6, 18);
    actor(p, 11, 10, undefined, [x - 6, 18]);
  });
  scene('telescope', 'Mirar por un telescopio', 'curiosidad', 'Inclina un telescopio sobre su trípode para observar una estrella.', 'Mira por el telescopio', ['mira por el telescopio', 'usa el telescopio', 'observa las estrellas'], 6.5, 'calm', (p, t) => {
    p.line(24, 20, 20, 30); p.line(24, 20, 28, 30); p.line(24, 20, 24, 30);
    const y = 11 + swing(t, 4) * 2;
    p.line(18, 17, 28, y, 2); p.line(27, y - 2, 30, y + 2);
    actor(p, 14, 10, undefined, [21, 19]); p.star(29, 3, 2); if (phase(t, 2) < .3) p.pixel(23, 4);
  });
  scene('binoculars', 'Mirar con prismáticos', 'curiosidad', 'Se lleva los prismáticos a los ojos y recorre el horizonte.', 'Mira con prismáticos', ['mira con prismaticos', 'usa los prismaticos', 'observa con prismaticos'], 5, 'calm', (p, t) => {
    const x = 16 + Math.round(swing(t, 3) * 2);
    actor(p, 15, 10, [x - 3, 13], [x + 4, 13]); p.rect(x - 4, 10, 3, 5); p.rect(x + 1, 10, 3, 5); p.line(x - 1, 12, x + 1, 12);
    p.line(3, 5, 6, 5); p.line(5, 4, 8, 4); p.line(24, 6, 27, 6);
  });
  scene('camera', 'Hacer una foto', 'curiosidad', 'Levanta una cámara, encuadra y dispara un destello de flash.', 'Haz una foto', ['haz una foto', 'hacer una foto', 'saca una foto'], 4.5, 'calm', (p, t, q) => {
    const y = 20 - Math.min(q * 3, 1) * 7;
    actor(p, 14, 10, [13, y + 2], [21, y + 2]); p.rect(13, y, 10, 6); p.circle(18, y + 3, 2); p.fill(14, y - 1, 3, 1);
    if (q > .52 && q < .66) p.star(24, 9, 4);
  });
  scene('open_gift', 'Abrir un regalo', 'curiosidad', 'Levanta la tapa de un regalo y descubre una estrella dentro.', 'Abre el regalo', ['abre el regalo', 'abrir un regalo', 'abre un regalo'], 6, 'calm', (p, t, q) => {
    box(p, 21, 24, 9, 7); p.line(25, 24, 25, 30);
    const lift = clamp((q - .15) * 2), lidY = 23 - lift * 11;
    p.rect(20, lidY, 11, 3); p.line(25, lidY - 1, 23, lidY - 3); p.line(25, lidY - 1, 28, lidY - 3);
    actor(p, 13, 10, undefined, [21, lidY + 1]);
    if (q > .5) p.star(25, 21 - (q - .5) * 9, 3);
  });
  scene('blow_bubbles', 'Soplar burbujas', 'curiosidad', 'Sopla por un aro y las pompas suben hasta estallar.', 'Sopla burbujas', ['sopla burbujas', 'soplar burbujas', 'haz pompas'], 6, 'calm', (p, t) => {
    actor(p, 12, 10, [7, 23], [19, 17]); p.line(19, 18, 19, 14); p.circle(19, 12, 2); p.rect(4, 22, 5, 7);
    for (let i = 0; i < 3; i++) {
      const f = phase(t + i * .8, 2.5), x = 22 + f * 7, y = 12 - f * 9;
      if (f < .86) p.circle(x, y, i % 2 + 1); else { p.pixel(x - 2, y); p.pixel(x + 2, y); }
    }
  });
  scene('paper_plane', 'Lanzar un avión de papel', 'curiosidad', 'Lanza un avión de papel que cruza el aire y aterriza en el otro extremo.', 'Lanza un avión de papel', ['lanza un avion de papel', 'lanzar un avion de papel', 'vuela un avion de papel'], 5.5, 'active', (p, t, q) => {
    const flight = clamp((q - .2) / .7), x = 17 + flight * 11, y = 17 - Math.sin(flight * Math.PI) * 10 + flight * 10;
    actor(p, 9, 10, undefined, q < .3 ? [17, 17] : [17, 12]);
    p.line(x - 3, y + 2, x + 3, y); p.line(x + 3, y, x - 3, y - 1); p.line(x - 3, y - 1, x - 1, y + 1);
    if (flight > .05 && flight < .9) p.pixel(x - 5, y + 1);
  });
  scene('fold_origami', 'Hacer una figura de papel', 'curiosidad', 'Dobla una hoja sobre la mesa hasta convertirla en un barquito.', 'Haz un barco de papel', ['haz un barco de papel', 'hacer origami', 'dobla un barco de papel'], 7, 'calm', (p, t, q) => {
    table(p, 18, 26, 14); actor(p, 11, 10, [18, 22], [25, 21 + swing(t, 1.2)]);
    if (q < .3) { p.rect(21, 20, 9, 6); p.line(21, 20, 29, 25); }
    else if (q < .65) { p.line(21, 25, 25, 18); p.line(25, 18, 29, 25); p.line(21, 25, 29, 25); }
    else { p.line(20, 23, 30, 23); p.line(20, 23, 23, 26); p.line(23, 26, 27, 26); p.line(27, 26, 30, 23); p.line(23, 23, 25, 19); p.line(25, 19, 27, 23); }
  });
  scene('dominoes', 'Derribar fichas de dominó', 'curiosidad', 'Empuja la primera ficha y la fila cae en cadena.', 'Derriba el dominó', ['derriba el domino', 'juega al domino', 'tira las fichas de domino'], 5.5, 'calm', (p, t, q) => {
    actor(p, 8, 10, undefined, [15, q < .2 ? 22 : 25]);
    for (let i = 0; i < 4; i++) {
      const fall = clamp((q - .18 - i * .13) * 5), x = 15 + i * 4;
      p.line(x, 30, x + fall * 3, 24 + fall * 6, 2);
      if (fall < .3) p.pixel(x + 1, 26);
    }
  });
  scene('solve_puzzle', 'Completar un rompecabezas', 'curiosidad', 'Prueba una pieza y la encaja en el único hueco del tablero.', 'Completa el rompecabezas', ['completa el rompecabezas', 'resuelve el puzle', 'resuelve el puzzle'], 6, 'calm', (p, t, q) => {
    table(p, 19, 27, 13); p.rect(21, 19, 10, 8); p.line(26, 19, 26, 26); p.line(21, 23, 30, 23);
    const join = clamp((q - .5) * 2), x = mix(20 + swing(t, 1.5) * 2, 27, join), y = mix(15, 24, join);
    p.rect(x, y, 3, 2); p.pixel(x + 1, y - 1); actor(p, 12, 10, undefined, [x, y + 1]);
    if (q > .9) p.star(29, 15, 2);
  });

  // FANTASÍA: humor físico, trucos y celebraciones de muy pocos píxeles.
  scene('magic_hat', 'Sacar una estrella del sombrero', 'fantasia', 'Mete la mano en un sombrero y extrae una estrella imposible.', 'Haz magia con el sombrero', ['haz magia con el sombrero', 'saca una estrella del sombrero', 'usa el sombrero magico'], 6, 'active', (p, t, q) => {
    table(p, 20, 28, 12); p.line(19, 21, 31, 21); p.line(22, 21, 23, 27); p.line(23, 27, 28, 27); p.line(28, 27, 29, 21);
    const lift = clamp((q - .35) * 2), y = 24 - lift * 16;
    actor(p, 13, 10, undefined, [23, y]); if (q > .4) p.star(25, y - 2, 3);
    if (q > .7) spark(p, 29, 5, t);
  });
  scene('float_ball', 'Hacer levitar una pelota', 'fantasia', 'Con las manos extendidas hace subir y bajar una pelota sin tocarla.', 'Haz levitar la pelota', ['haz levitar la pelota', 'levita una pelota', 'hace flotar una pelota'], 6, 'calm', (p, t) => {
    const y = 7 + swing(t, 3) * 3;
    actor(p, 15, 10, [7, 15], [24, 15]); p.circle(15, y, 3);
    p.pixel(8, 12 + swing(t, 1)); p.pixel(23, 11 - swing(t, 1));
  });
  scene('robot_dance', 'Bailar como un robot', 'fantasia', 'Encadena codos en ángulo recto y pasos rígidos como un pequeño robot.', 'Baila como un robot', ['baila como un robot', 'baile robot', 'haz el robot'], 6, 'active', (p, t) => {
    const step = Math.floor(t * 3) % 4, top = step % 2 ? 9 : 10;
    p.person(15, top, {
      leftArm: [[9, top + 6], [9, top + (step < 2 ? 2 : 11)]],
      rightArm: [[22, top + 6], [22, top + (step < 2 ? 11 : 2)]],
      leftLeg: [[11, 26], [step === 1 ? 8 : 11, 30]],
      rightLeg: [[20, 26], [step === 3 ? 23 : 20, 30]],
    });
  });
  scene('moonwalk', 'Deslizarse hacia atrás', 'fantasia', 'Avanza de espaldas con un pie plano y el otro apoyado en la punta.', 'Haz el moonwalk', ['haz el moonwalk', 'deslizate hacia atras', 'baila hacia atras'], 6, 'active', (p, t, q) => {
    const cx = 22 - q * 14, step = triangle(t, .9);
    actor(p, cx, 10, [cx - 4, 22], [cx + 6, 20], {
      leftLeg: [[cx - 2, 26], [cx - 5 + step * 4, 30]],
      rightLeg: [[cx + 2, 26], [cx + 5 - step * 4, 28 + step * 2]],
    });
    p.line(cx + 1, 10, cx + 5, 10); p.line(cx - 1, 9, cx + 2, 9);
  });
  scene('shadow_puppet', 'Hacer sombras con las manos', 'fantasia', 'Forma un conejo con las manos frente a una lámpara y una pantalla.', 'Haz sombras con las manos', ['haz sombras con las manos', 'haz una sombra de conejo', 'juega con las sombras'], 6, 'calm', (p, t) => {
    p.rect(23, 3, 9, 24); p.line(3, 24, 3, 30); p.line(1, 24, 6, 24); p.line(1, 24, 3, 20); p.line(3, 20, 6, 24);
    actor(p, 12, 10, [19, 17], [20, 15]);
    const ear = Math.round(swing(t, 1)); p.ellipse(27, 17, 3, 4); p.line(25, 14, 25 - ear, 8, 2); p.line(28, 14, 29, 8 + ear, 2);
    p.pixel(29, 16); p.line(24, 21, 30, 21);
  });
  scene('balance_plate', 'Equilibrar un plato', 'fantasia', 'Mantiene un plato girando en la punta de un palo y corrige su balanceo.', 'Equilibra un plato', ['equilibra un plato', 'gira un plato', 'haz girar un plato'], 6, 'active', (p, t) => {
    const sway = swing(t, 1.5) * 2, x = 23 + sway;
    actor(p, 13, 10, undefined, [22, 20]); p.line(22, 20, x, 7); p.ellipse(x, 6, 6, 1 + triangle(t, .7));
    if (phase(t, .7) < .3) p.line(x + 4, 3, x + 6, 4);
  });
  scene('balance_feather', 'Equilibrar una pluma', 'fantasia', 'Sopla suavemente para mantener una pluma flotando sobre su nariz.', 'Equilibra una pluma', ['equilibra una pluma', 'sopla una pluma', 'mantiene una pluma en el aire'], 6, 'calm', (p, t) => {
    const x = 19 + swing(t, 2.5) * 4, y = 5 + swing(t, 1.5) * 2;
    actor(p, 14, 10, [8, 22], [20, 22]); p.line(x - 2, y + 3, x + 2, y - 3);
    for (let i = -1; i <= 1; i++) { p.line(x + i, y - i, x + i + 2, y - i); p.line(x + i, y - i, x + i - 1, y - i - 2); }
    if (phase(t, .8) < .35) { p.pixel(18, 11); p.pixel(19, 9); }
  });
  scene('soap_slip', 'Resbalar con jabón', 'fantasia', 'Pisa una pastilla de jabón, abre los brazos y acaba sentado sin hacerse daño.', 'Resbala con jabón', ['resbala con jabon', 'resbalar con jabon', 'pisa el jabon'], 5, 'active', (p, t, q) => {
    const fall = clamp((q - .35) * 3), cx = 11 + fall * 8, top = 10 + fall * 7;
    p.rect(15 + fall * 12, 29, 4, 2);
    actor(p, cx, top, [cx - 7, top + 3], [cx + 7, top + 2], {
      leftLeg: [[cx - 4, 27], [cx - 8, 30]], rightLeg: [[cx + 5, 27], [cx + 9, 30]],
    });
    if (q > .35 && q < .6) { p.line(4, 25, 7, 24); p.line(5, 28, 8, 27); }
  });
  scene('hide_box', 'Esconderse en una caja', 'fantasia', 'Se agacha detrás de una caja; después asoman la cabeza y una mano.', 'Escóndete en la caja', ['escondete en la caja', 'esconderse en una caja', 'juega a esconderte'], 6, 'calm', (p, t, q) => {
    const duck = q < .4 ? q / .4 : q < .65 ? 1 : 1 - (q - .65) / .35;
    // La cabeza se oculta por completo antes de reaparecer por el borde.
    if (duck < .86) actor(p, 15, 8 + duck * 10, [9, 19 + duck * 3], [23, 16 + duck * 5], {
      leftLeg: [[11, 28], [11, 30]], rightLeg: [[19, 28], [19, 30]],
    });
    p.fill(7, 21, 19, 11); p.line(7, 21, 3, 17); p.line(26, 21, 30, 17);
  });
  scene('celebrate_confetti', 'Celebrar con confeti', 'fantasia', 'Salta con los brazos en alto mientras cae una pequeña lluvia de confeti.', 'Celebra con confeti', ['celebra con confeti', 'celebrar con confeti', 'lanza confeti'], 6, 'active', (p, t, q) => {
    const lift = Math.max(0, swing(t, 1.1)) * 4;
    actor(p, 15, 10 - lift, [8, 9 - lift], [23, 9 - lift]);
    for (let i = 0; i < 12; i++) {
      const x = 2 + (i * 7) % 28, y = ((t * 7 + i * 3) % 31);
      if (q < .85 || y > 15) { p.pixel(x, y); if (i % 3 === 0) p.pixel(x + 1, y); }
    }
  });

  if (packs.length !== 50) throw new Error('El paquete B debe contener exactamente 50 escenas.');
  root.StickExtraPacks = root.StickExtraPacks || [];
  root.StickExtraPacks.push(...packs);
})(globalThis);
