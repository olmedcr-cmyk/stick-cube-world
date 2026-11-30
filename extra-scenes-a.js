/* Cincuenta escenas propias. El pintor conserva la cabeza y el torso del original. */
(function (root) {
  'use strict';
  const pack = [], TAU = Math.PI * 2;
  const wave = (t, speed = 1) => Math.sin(t * TAU * speed);
  const bounce = (t, speed = 1) => Math.abs(wave(t, speed));
  const loop = (t, period) => (t / period) % 1;
  const mix = (a, b, q) => a + (b - a) * q;
  function add(id, label, category, description, command, keywords, duration, energy, draw, travel) {
    pack.push({ id, label, category, description, command, keywords, duration, energy, draw, ...(travel ? { travel } : {}) });
  }
  function ball(p, x, y, radius = 2) { p.circle(x, y, radius); if (radius > 2) p.line(x - radius + 1, y, x + radius - 1, y); }
  function arms(cx, top, lx, ly, rx, ry) { return { leftArm: [[cx - 4, top + 8], [lx, ly]], rightArm: [[cx + 4, top + 8], [rx, ry]] }; }
  function walking(p, cx, top, distance, extra = {}, facing = 1) {
    p.walk(cx,top,distance,facing,extra);
  }
  function ladder(p, x, y1, y2) { p.line(x, y1, x, y2); p.line(x + 10, y1, x + 10, y2); for (let y = y1; y <= y2; y += 5) p.line(x, y, x + 10, y); }
  function note(p, x, y) { p.fill(x, y, 2, 2); p.line(x + 1, y - 4, x + 1, y); p.line(x + 1, y - 4, x + 3, y - 3); }
  function pot(p, x, y) { p.line(x - 4, y, x + 4, y); p.line(x - 3, y + 1, x - 2, y + 5); p.line(x + 3, y + 1, x + 2, y + 5); p.line(x - 2, y + 5, x + 2, y + 5); }
  function flower(p, x, y) { p.line(x, y + 2, x, y + 9); p.circle(x, y, 2); p.pixel(x, y); p.line(x, y + 6, x - 3, y + 4); p.line(x, y + 7, x + 3, y + 5); }
  function bird(p, x, y, flap) { p.line(x - 3, y - flap, x, y); p.line(x, y, x + 3, y - flap); p.pixel(x + 1, y + 1); }

  add('ladder_up', 'Escalera al piso de arriba', 'viajes', 'Sube peldaño a peldaño y entra en el cuadrado superior.', 'Sube al cuadrado de arriba por la escalera', ['sube por la escalera', 'escalera arriba', 'sube al cuadrado de arriba', 'subir por la escalera'], 5.8, 'active', (p, t, q) => {
    ladder(p, 10, -32, 31); const y = 10 - 32 * q, step = wave(t, 1.4) * 3;
    p.person(15, y, { leftArm: [[11, y + 6], [10, y + 3 + step]], rightArm: [[19, y + 6], [20, y + 3 - step]], leftLeg: [[11, y + 15], [11, y + 19 - step]], rightLeg: [[19, y + 15], [19, y + 19 + step]] });
  }, { dx: 0, dy: -1 });
  add('ladder_down', 'Escalera al piso de abajo', 'viajes', 'Busca los peldaños con los pies y baja al cuadrado inferior.', 'Baja al cuadrado de abajo por la escalera', ['baja por la escalera', 'escalera abajo', 'baja al cuadrado', 'bajar escalera'], 5.8, 'active', (p, t, q) => {
    ladder(p, 10, 0, 63); const y = 10 + 32 * q, step = wave(t, 1.4) * 3;
    p.person(15, y, { leftArm: [[11, y + 6], [10, y + 2 - step]], rightArm: [[19, y + 6], [20, y + 2 + step]], leftLeg: [[11, y + 15], [11, y + 19 + step]], rightLeg: [[19, y + 15], [19, y + 19 - step]] });
  }, { dx: 0, dy: 1 });
  add('door_right', 'Puerta de la derecha', 'viajes', 'Abre una puerta fina en el borde y visita la habitación derecha.', 'Entra por la puerta de la derecha', ['puerta derecha', 've al cuadrado derecho'], 4.6, 'active', (p, t, q) => {
    const opening = Math.min(1, q * 5); p.line(31, 7, 31, 31); p.line(27, 7, 31, 7); p.line(31, 7, 31 - 5 * opening, 9); p.line(31 - 5 * opening, 9, 31 - 5 * opening, 30); p.pixel(29 - 4 * opening, 20); walking(p, 15 + 32 * q, 10, 32*q);
  }, { dx: 1, dy: 0 });
  add('door_left', 'Puerta de la izquierda', 'viajes', 'Empuja la puerta izquierda y atraviesa el marco.', 'Entra por la puerta de la izquierda', ['puerta izquierda', 've al cuadrado izquierdo'], 4.6, 'active', (p, t, q) => {
    const opening = Math.min(1, q * 5); p.line(0, 7, 0, 31); p.line(0, 7, 4, 7); p.line(0, 7, 5 * opening, 9); p.line(5 * opening, 9, 5 * opening, 30); p.pixel(2 + 4 * opening, 20); walking(p, 15 - 32 * q, 10, 32*q,{},-1);
  }, { dx: -1, dy: 0 });
  add('rope_up', 'Trepar por una cuerda', 'viajes', 'Alterna las manos para trepar hasta el vecino de arriba.', 'Trepa por la cuerda', ['trepar cuerda', 'subir cuerda'], 6.4, 'active', (p, t, q) => {
    p.line(17, -32, 17, 31); const y = 10 - 32 * q, step = wave(t, 1.3) * 3;
    p.person(15, y, { leftArm: [[12, y + 5], [17, y - 1 + step]], rightArm: [[19, y + 5], [17, y - 1 - step]], leftLeg: [[12, y + 15], [16, y + 18]], rightLeg: [[20, y + 14], [17, y + 17]] });
  }, { dx: 0, dy: -1 });
  add('slide_down', 'Tobogán al piso inferior', 'viajes', 'Se desliza sentado por una curva hasta el cuadrado de abajo.', 'Baja por el tobogán', ['tobogan', 'deslizarse abajo'], 4.2, 'active', (p, t, q) => {
    for (let y = 0; y < 64; y += 2) { const x = 18 + 5 * Math.sin(y * Math.PI / 64); p.line(x, y, x + 1, y + 2); p.pixel(x + 3, y); }
    const x = 15, y = 10 + 32 * q;
    p.person(x, y, { leftArm: [[x - 5, y + 7], [x - 6, y + 3]], rightArm: [[x + 5, y + 7], [x + 6, y + 3]], leftLeg: [[x + 3, y + 15], [x + 8, y + 16]], rightLeg: [[x + 4, y + 14], [x + 9, y + 15]] });
  }, { dx: 0, dy: 1 });
  add('bridge_right', 'Puente entre cuadrados', 'viajes', 'Cruza una pasarela de tablas con los brazos en equilibrio.', 'Cruza el puente hacia la derecha', ['cruza el puente', 'puente derecho'], 5.6, 'active', (p, t, q) => {
    p.line(0, 31, 63, 31); p.line(0, 24, 63, 24); for (let x = 1; x < 64; x += 6) { p.line(x, 24, x, 31); p.line(x, 30, x + 3, 30); }
    const x = 15 + 32 * q; walking(p, x, 10, 32*q, arms(x, 10, x - 8, 15 + wave(t), x + 8, 15 - wave(t)));
  }, { dx: 1, dy: 0 });
  add('crawl_left', 'Pasadizo a la izquierda', 'viajes', 'Se agacha para atravesar un pasadizo bajo entre habitaciones.', 'Gatea por el pasadizo izquierdo', ['gatea a la izquierda', 'pasadizo izquierdo'], 6, 'active', (p, t, q) => {
    p.line(-32, 16, 4, 16); p.line(4, 9, 4, 16); const x = 15 - 32 * q, crouch = Math.sin(q * Math.PI), y = 10 + 7 * crouch, step = wave(t, 1.5) * 2;
    p.person(x, y, { leftArm: [[x - 5, y + 7], [x - 7 + step, 30]], rightArm: [[x + 3, y + 8], [x + 3 - step, 30]], leftLeg: [[x - 5, 26 + crouch], [x - 6 - step, 30]], rightLeg: [[x + 6, 25 + crouch], [x + 7 + step, 30]] });
  }, { dx: -1, dy: 0 });
  add('elevator_up', 'Ascensor de plataforma', 'viajes', 'Pulsa el botón y asciende sobre una pequeña plataforma.', 'Sube en el ascensor', ['ascensor', 'plataforma arriba'], 5, 'calm', (p, t, q) => {
    const y = 10 - 32 * q; p.line(6, -32, 6, 31); p.line(26, -32, 26, 31); p.line(7, y + 21, 25, y + 21, 2); p.rect(24, y + 7, 3, 5);
    p.person(15, y, arms(15, y, 10, y + 11, q < 0.2 ? 24 : 20, y + 9)); p.pixel(25, y + 9);
  }, { dx: 0, dy: -1 });
  add('pole_down', 'Barra de bombero', 'viajes', 'Abraza una barra y se deja caer al piso inferior.', 'Baja por la barra de bombero', ['barra de bombero', 'baja por la barra'], 4.4, 'active', (p, t, q) => {
    p.line(19, 0, 19, 63, 2); const y = 10 + 32 * q;
    p.person(15, y, { leftArm: [[12, y + 8], [20, y + 7]], rightArm: [[21, y + 6], [20, y + 3]], leftLeg: [[13, y + 16], [20, y + 17]], rightLeg: [[22, y + 15], [20, y + 19]] });
  }, { dx: 0, dy: 1 });

  add('ball_bounce', 'Botar una pelota', 'deportes', 'Bota una pelota junto al suelo y la sigue con la mano.', 'Bota la pelota', ['botar pelota', 'pelota rebotando', 'rebota una pelota', 'rebotar la pelota', 'juega a la pelota', 'jugar a la pelota'], 4.8, 'active', (p, t) => {
    const h = bounce(t, 1.15), y = 28 - h * 12; p.person(10, 10, arms(10, 10, 5, 21, 21, 17 + (1 - h) * 5)); ball(p, 23, y);
  });
  add('wall_ball', 'Pelota contra la pared', 'deportes', 'Lanza contra el borde derecho y recoge el rebote.', 'Lanza la pelota contra la pared', ['pelota contra la pared', 'rebote en la pared'], 5.4, 'active', (p, t) => {
    const v = loop(t, 1.8), x = v < .5 ? 17 + v * 22 : 39 - v * 22; p.line(31, 4, 31, 31); p.person(9, 10, arms(9, 10, 4, 21, 17 - 3 * Math.cos(v * TAU), 16)); ball(p, x, 16 - Math.sin(v * Math.PI) * 5); if (v > .43 && v < .56) p.line(29, 9, 27, 7);
  });
  add('basketball', 'Encestar', 'deportes', 'Flexiona, lanza en parábola y encesta en una canasta mínima.', 'Encesta una pelota', ['baloncesto', 'basket', 'encestar'], 5.5, 'active', (p, t) => {
    const v = loop(t, 2.75), throwing = v < .7; p.line(30, 4, 30, 15); p.line(23, 11, 30, 11); p.line(24, 12, 25, 16); p.line(28, 12, 27, 16); p.line(25, 16, 27, 16); p.person(9, 10, arms(9, 10, 11, throwing ? 8 : 19, 15, throwing ? 7 : 17)); ball(p, v < .75 ? 13 + v * 17 : 26, v < .75 ? 9 - Math.sin(v / .75 * Math.PI) * 7 + v * 3 : 12 + (v - .75) * 60, 2);
  });
  add('football', 'Tirar a portería', 'deportes', 'Chuta una pelota al arco y vuelve a colocar el pie.', 'Chuta a la portería', ['futbol', 'porteria', 'chuta'], 5.6, 'active', (p, t) => {
    const v = loop(t, 2.8), kick = Math.sin(Math.min(v * 5, 1) * Math.PI); p.rect(25, 21, 7, 11); p.line(27, 22, 27, 30); p.line(29, 22, 29, 30); p.line(26, 25, 31, 25); p.person(9, 10, { rightLeg: [[13, 26], [14 + kick * 5, 30 - kick * 5]] }); ball(p, v < .2 ? 17 : 17 + Math.min((v - .2) * 22, 11), 28 - Math.sin(Math.min(v * 1.3, 1) * Math.PI) * 6);
  });
  add('tennis', 'Tenis contra el borde', 'deportes', 'Golpea una pelota con una raqueta de aro y prepara el siguiente golpe.', 'Juega al tenis', ['tenis', 'raqueta de tenis'], 5.2, 'active', (p, t) => {
    const s = wave(t, .9), x = 20 + s * 3; p.person(9, 10, arms(9, 10, 4, 20, x - 3, 19)); p.line(x - 3, 19, x, 15); p.ellipse(x + 1, 12, 3, 4); p.line(x - 1, 12, x + 3, 12); p.line(x + 1, 9, x + 1, 15); ball(p, 23 + bounce(t, .9) * 6, 8 + bounce(t + .2, .9) * 12, 1);
  });
  add('table_tennis', 'Ping pong', 'deportes', 'Devuelve una pelota pequeña que rebota sobre una mesa.', 'Juega al ping pong', ['ping pong', 'tenis de mesa'], 5.4, 'active', (p, t) => {
    const s = wave(t, 1.4); p.line(15, 24, 31, 24); p.line(17, 24, 17, 31); p.line(29, 24, 29, 31); p.line(24, 19, 24, 24); p.line(22, 20, 26, 20); p.person(7, 10, arms(7, 10, 3, 20, 14, 18 + s * 2)); p.line(14, 18 + s * 2, 17, 17 + s * 2); p.circle(18, 16 + s * 2, 2); p.pixel(20 + bounce(t, 1.4) * 10, 18 + bounce(t + .2, 1.4) * 4);
  });
  add('bowling', 'Tirar los bolos', 'deportes', 'Rueda una bola y derriba tres bolos.', 'Juega a los bolos', ['bolos', 'bowling'], 6.2, 'active', (p, t) => {
    const v = loop(t, 3.1), knocked = v > .68; p.person(8, 10, arms(8, 10, 3, 21, 14, 24 + Math.sin(v * TAU) * 4)); ball(p, 13 + Math.min(v * 22, 15), 28, 2); for (const [x,y] of [[25,26],[29,28],[29,23]]) { if (knocked) { p.line(x - 2, y + 2, x + 1, y + 3); p.pixel(x - 3,y + 2); } else { p.circle(x,y - 3,1); p.line(x,y - 1,x,y + 2,2); } }
  });
  add('golf', 'Golpe de golf', 'deportes', 'Balancea un palo y manda la bola hacia una banderita.', 'Juega al golf', ['golf', 'palo de golf'], 6, 'active', (p, t) => {
    const v = loop(t, 3), angle = v < .3 ? -1.5 + v * 8 : .9; const hx = 15 + Math.cos(angle) * 8, hy = 20 + Math.sin(angle) * 8; p.person(10,10,arms(10,10,14,20,15,20)); p.line(15,20,hx,hy); p.line(hx,hy,hx+3,hy); p.line(28,19,28,30); p.line(28,19,31,20); p.line(31,20,28,21); p.pixel(v < .3 ? 19 : 19 + Math.min((v-.3)*15,9), v < .3 ? 29 : 29 - Math.sin(Math.min((v-.3)*2,1)*Math.PI)*9); p.line(26,31,30,31);
  });
  add('volleyball', 'Voleibol', 'deportes', 'Salta con las manos arriba para pasar el balón sobre una red.', 'Juega al voleibol', ['voleibol', 'volleyball'], 5.2, 'active', (p,t) => {
    const v=loop(t,2.6), lift=Math.max(0,Math.sin(v*TAU))*4, top=10-lift; p.line(25,11,25,31); p.line(25,13,31,13); p.line(25,17,31,17); p.line(28,13,28,17); p.person(13,top,arms(13,top,10,top-1,18,top-1)); ball(p,18+Math.sin(v*Math.PI)*11,8-Math.sin(v*Math.PI)*5,2);
  });
  add('keepy_uppy', 'Toques con el pie', 'deportes', 'Mantiene la pelota en el aire alternando los pies.', 'Da toques a la pelota', ['toques con el pie', 'domina la pelota'], 5.6, 'active', (p,t) => {
    const s=wave(t,1), h=bounce(t,1); p.person(15,10,{ leftLeg:[[12,26],[10,30-Math.max(0,s)*5]],rightLeg:[[19,26],[22,30-Math.max(0,-s)*5]] }); ball(p,16+s*6,25-h*8,2);
  });

  add('jump_rope', 'Saltar a la comba', 'juegos', 'La cuerda gira por encima de la cabeza y pasa bajo los pies.', 'Salta a la comba', ['comba', 'saltar cuerda'], 5, 'active', (p,t) => {
    const s=wave(t,1.5), top=10-bounce(t,1.5)*3; p.person(15,top,arms(15,top,7,top+9,24,top+9)); const cy=top+9+s*4, ry=2+Math.abs(s)*10; p.ellipse(15,cy,10,ry);
  });
  add('hula_hoop', 'Aro en la cintura', 'juegos', 'Hace girar un aro que cambia de inclinación alrededor de la cintura.', 'Gira el hula hoop', ['hula hoop', 'aro en la cintura'], 5.6, 'active', (p,t) => {
    const s=wave(t,1.6),x=15+s; p.person(x,10,arms(x,10,8,15,24,15)); p.ellipse(15,23+s,12,3); p.line(4,22+s,7,20+s);
  });
  add('hopscotch', 'Rayuela', 'juegos', 'Salta a la pata coja siguiendo cuatro casillas en el suelo.', 'Juega a la rayuela', ['rayuela', 'pata coja'], 6, 'active', (p,t) => {
    for(let i=0;i<4;i++)p.rect(3+i*7,29,7,3); const x=6+loop(t,3)*20, top=9-bounce(t,1.3)*4; p.person(x,top,{leftLeg:[[x-2,top+16],[x-2,top+20]],rightLeg:[[x+5,top+14],[x+2,top+16]],...arms(x,top,x-7,top+8,x+7,top+8)});
  });
  add('pogo_stick', 'Saltador de muelle', 'juegos', 'Comprime un muelle y da pequeños saltos sobre un pogo.', 'Salta con el pogo', ['pogo', 'saltador de muelle'], 5.4, 'active', (p,t) => {
    const lift=bounce(t,1.2)*5,top=5-lift; p.person(15,top,{...arms(15,top,12,top+12,19,top+12),leftLeg:[[12,top+17],[13,top+21]],rightLeg:[[19,top+17],[18,top+21]]}); p.line(16,top+12,16,top+25);p.line(11,top+12,21,top+12);p.line(11,top+21,21,top+21);for(let y=top+24;y<31-lift;y+=2)p.line(14,y,18,y+1);p.line(14,31-lift,18,31-lift);
  });
  add('skateboard', 'Monopatín', 'juegos', 'Empuja el suelo con un pie y rueda sobre cuatro ruedas mínimas.', 'Monta en monopatín', ['monopatin', 'skateboard', 'skate'], 6.2, 'active', (p,t) => {
    const x=15+wave(t,.2)*5,s=wave(t,1);p.line(x-8,28,x+8,28);p.line(x-10,26,x-8,28);p.line(x+8,28,x+10,26);p.circle(x-5,30,1);p.circle(x+5,30,1);p.person(x,7,{leftLeg:[[x-3,23],[x-4,27]],rightLeg:[[x+4,23],[x+5+s*3,27+Math.max(0,s)*3]],...arms(x,7,x-7,15,x+7,17)});
  });
  add('scooter', 'Patinete', 'juegos', 'Sujeta el manillar y toma impulso con el pie trasero.', 'Monta en patinete', ['patinete', 'scooter'], 5.8, 'active', (p,t) => {
    const x=15+wave(t,.23)*4,s=wave(t,1);p.line(x-7,28,x+8,28);p.circle(x-7,30,1);p.circle(x+9,30,1);p.line(x+8,28,x+6,15);p.line(x+3,15,x+9,15);p.person(x-2,7,{...arms(x-2,7,x+4,15,x+6,15),leftLeg:[[x-4,23],[x-5,27]],rightLeg:[[x+1,23],[x+2+s*4,27+Math.max(0,s)*3]]});
  });
  add('roller_skates', 'Patines', 'juegos', 'Desliza los pies hacia fuera y vuelve a juntarlos sobre sus ruedas.', 'Ponte los patines', ['patines', 'patinar'], 5.8, 'active', (p,t) => {
    const s=bounce(t,.7)*4; p.person(15,8,{leftLeg:[[11,24],[10-s,27]],rightLeg:[[20,24],[21+s,27]],...arms(15,8,6,15,25,15)}); for(const x of [10-s,21+s]){p.line(x-3,28,x+3,28);p.circle(x-2,30,1);p.circle(x+2,30,1);}
  });
  add('yo_yo', 'Yoyó', 'juegos', 'El yoyó baja, gira y regresa a su mano.', 'Juega con el yoyó', ['yoyo', 'yo yo'], 5.4, 'calm', (p,t) => {
    const y=18+bounce(t,.8)*10;p.person(12,10,arms(12,10,7,21,23,17));p.line(23,17,23,y);p.circle(23,y,2);p.pixel(23,y);
  });
  add('spinning_top', 'Peonza', 'juegos', 'Suelta una peonza, se agacha y observa cómo cabecea al girar.', 'Haz girar la peonza', ['peonza', 'trompo'], 6.2, 'calm', (p,t) => {
    const s=wave(t,3),x=24+s;p.person(10,10,arms(10,10,6,22,19,23));p.line(x,22,x,24);p.line(x,24,x-3,27);p.line(x-3,27,x,30);p.line(x,30,x+3,27);p.line(x+3,27,x,24);p.line(x-2,27,x+2,27);if(s>0)p.line(28,25,29,27);else p.line(19,27,20,25);
  });
  add('kite', 'Volar una cometa', 'juegos', 'Sujeta el hilo de una cometa que se balancea en una esquina.', 'Vuela una cometa', ['cometa', 'volantin'], 6.6, 'calm', (p,t) => {
    const x=24+wave(t,.35)*3,y=5+wave(t,.6)*2;p.person(10,10,arms(10,10,5,20,18,17));p.line(18,17,x,y+4);p.line(x,y-4,x+4,y);p.line(x+4,y,x,y+4);p.line(x,y+4,x-4,y);p.line(x-4,y,x,y-4);p.line(x,y-4,x,y+4);p.line(x-4,y,x+4,y);p.line(x,y+4,x+2,y+7);p.line(x+2,y+7,x,y+9);
  });

  add('drum', 'Tocar el tambor', 'musica', 'Alterna dos baquetas sobre un tambor con patas.', 'Toca el tambor', ['tambor', 'bateria'], 5.4, 'active', (p,t) => {
    const s=wave(t,2.5);p.person(15,8,arms(15,8,9,16+s*2,22,16-s*2));p.rect(7,23,18,6);p.ellipse(16,23,9,2);p.line(9,29,8,31);p.line(23,29,24,31);p.line(9,16+s*2,13,22);p.line(22,16-s*2,18,22);note(p,27,8+bounce(t)*3);
  });
  add('guitar', 'Tocar la guitarra', 'musica', 'Rasguea una guitarra de caja redonda y mástil diagonal.', 'Toca la guitarra', ['guitarra'], 6, 'calm', (p,t) => {
    const s=wave(t,3);p.person(12,10,arms(12,10,17,22+s,24,15));p.ellipse(17,23,5,5);p.circle(17,22,1);p.line(19,20,27,12,2);p.line(26,12,28,14);p.line(15,25,20,20);note(p,4,8+bounce(t,.5)*3);
  });
  add('trumpet', 'Tocar la trompeta', 'musica', 'Levanta la trompeta y mueve los dedos mientras salen notas.', 'Toca la trompeta', ['trompeta'], 5.2, 'active', (p,t) => {
    p.person(10,10,arms(10,10,17,17,21,17-wave(t,3)));p.line(13,14,24,14);p.line(24,14,30,11);p.line(30,11,30,18);p.line(30,18,24,15);p.line(17,15,17,19);p.line(17,19,23,19);p.line(23,19,23,15);p.line(20,12,20,16);note(p,26,5+bounce(t)*2);
  });
  add('flute', 'Tocar la flauta', 'musica', 'Sostiene una flauta horizontal y levanta los dedos uno a uno.', 'Toca la flauta', ['flauta'], 5.8, 'calm', (p,t) => {
    const s=wave(t,2);p.person(11,10,arms(11,10,17,16,23,15));p.line(13,14,29,14);for(let x=17;x<28;x+=3)p.pixel(x,13+(s>0?0:-1));note(p,25,6+bounce(t,.7)*3);
  });
  add('piano', 'Tocar el piano', 'musica', 'Se sienta ante un piano vertical y recorre las teclas.', 'Toca el piano', ['piano', 'teclado musical'], 6.6, 'calm', (p,t) => {
    const s=wave(t,3);p.rect(17,9,14,16);p.line(17,20,31,20);for(let x=19;x<31;x+=3)p.line(x,21,x,23);p.line(18,25,18,31);p.line(30,25,30,31);p.line(5,26,13,26);p.line(6,26,6,31);p.person(9,7,{...arms(9,7,18+s,21,23-s,21),leftLeg:[[12,22],[13,30]],rightLeg:[[15,22],[16,30]]});note(p,5,5+bounce(t,.6)*2);
  });
  add('violin', 'Tocar el violín', 'musica', 'Apoya el violín bajo la barbilla y desliza un arco fino.', 'Toca el violín', ['violin'], 6, 'calm', (p,t) => {
    const s=wave(t,1.5)*3;p.person(12,10,arms(12,10,24,14,19+s,22));p.ellipse(18,16,4,3);p.line(20,14,27,10,2);p.line(13+s,12,24+s,23);note(p,5,7+bounce(t,.7)*2);
  });
  add('accordion', 'Tocar el acordeón', 'musica', 'Abre y cierra el fuelle entre sus manos.', 'Toca el acordeón', ['acordeon'], 6.2, 'calm', (p,t) => {
    const w=6+bounce(t,.55)*9,left=16-w/2,right=16+w/2;p.person(15,10,arms(15,10,left-1,22,right+1,22));p.rect(left-3,17,3,10);p.rect(right,17,3,10);for(let x=left;x<right;x+=2){p.line(x,18,x+1,19);p.line(x+1,19,x+1,25);p.line(x+1,25,x,26);}for(let y=19;y<26;y+=3)p.pixel(right+1,y);
  });
  add('maracas', 'Agitar las maracas', 'musica', 'Agita dos maracas a ritmos alternados.', 'Agita las maracas', ['maracas'], 5.2, 'active', (p,t) => {
    const s=wave(t,2.4)*3;p.person(15,10,arms(15,10,7,17+s,25,17-s));for(const [x,y]of[[7,17+s],[25,17-s]]){p.line(x,y,x,y-3);p.ellipse(x,y-5,2,3);}if(s>1){p.pixel(3,9);p.pixel(29,15);}else{p.pixel(3,15);p.pixel(29,9);}
  });
  add('xylophone', 'Tocar el xilófono', 'musica', 'Golpea láminas de distintos tamaños con dos mazas.', 'Toca el xilófono', ['xilofono'], 5.8, 'active', (p,t) => {
    const s=wave(t,2.1);p.person(15,7,arms(15,7,9,18+s*2,23,18-s*2));for(let i=0;i<6;i++)p.rect(5+i*4,24-i*.4,3,7-i*.6);p.line(9,18+s*2,10,23);p.circle(10,23,1);p.line(23,18-s*2,22,22);p.circle(22,22,1);
  });
  add('conduct', 'Dirigir una orquesta', 'musica', 'Marca compases amplios con una batuta desde un pequeño podio.', 'Dirige la orquesta', ['dirige la orquesta', 'director de orquesta', 'batuta'], 6, 'active', (p,t) => {
    const s=wave(t,1),x=23+s*3,y=12+wave(t,2)*4;p.rect(8,29,16,3);p.person(15,8,arms(15,8,6,15-s*3,x,y));p.line(x,y,x+2,y-5);p.line(4,19,4,25);p.line(4,19,8,17);p.line(8,17,8,22);p.line(4,25,2,27);p.line(4,25,6,27);
  });

  add('water_plant', 'Regar una planta', 'naturaleza', 'Inclina una regadera y deja caer tres gotas sobre la maceta.', 'Riega la planta', ['regar planta', 'riega la planta', 'regadera'], 6, 'calm', (p,t) => {
    const s=bounce(t,.6);p.person(8,10,arms(8,10,13,20,17,19));p.rect(14,17,6,6);p.line(20,18,23,15+s*2);p.line(14,18,12,18);p.line(12,18,12,21);pot(p,26,26);p.line(26,25,26,18);p.line(26,21,23,19);p.line(26,23,29,21);for(let i=0;i<3;i++)p.pixel(23+i,17+loop(t+i*.2,.8)*7);
  });
  add('plant_seed', 'Sembrar una semilla', 'naturaleza', 'Deja una semilla, cubre la tierra y ve salir dos hojas.', 'Siembra una semilla', ['sembrar', 'siembra', 'semilla'], 7, 'calm', (p,t,q) => {
    p.person(9,10,arms(9,10,5,21,19,22+Math.sin(q*Math.PI)*4));p.line(19,30,30,30);if(q<.45)p.pixel(23,22+q*16);else{const h=Math.min((q-.45)*17,8);p.line(24,29,24,29-h);if(h>3){p.line(24,28-h,21,26-h);p.line(24,28-h,27,26-h);}}p.line(18,25,18,30);p.line(16,29,20,29);
  });
  add('smell_flower', 'Oler una flor', 'naturaleza', 'Acerca una flor a la cara y se queda quieto para olerla.', 'Huele una flor', ['oler una flor', 'huele la flor', 'huele una flor'], 5.4, 'calm', (p,t) => {
    const lift=bounce(t,.3)*6;p.person(12,10,arms(12,10,7,21,22-lift*.5,24-lift));flower(p,22-lift*.5,16-lift);if(lift>4){p.pixel(22,9);p.pixel(24,7);}
  });
  add('catch_butterfly', 'Seguir una mariposa', 'naturaleza', 'Persigue una mariposa con una red, sin llegar a atraparla.', 'Sigue a la mariposa', ['mariposa', 'cazar mariposas'], 6.8, 'active', (p,t) => {
    const route=root.StickDrawing.patrol(t,6.8,13,6),x=route.x,bx=22+wave(t,.7)*5,by=5+wave(t,1)*3;const pose=arms(x,10,x-5,21,x+7,16);if(route.walking)walking(p,x,10,route.distance,pose,route.facing);else p.person(x,10,pose);p.line(x+7,16,x+10,10);p.ellipse(x+11,7,4,4);p.pixel(bx,by);p.line(bx-1,by-1,bx-3,by+(wave(t,5)>0?-2:1));p.line(bx+1,by-1,bx+3,by+(wave(t,5)>0?-2:1));
  });
  add('feed_bird', 'Dar de comer a un pájaro', 'naturaleza', 'Extiende la mano con migas y un pajarito se posa a picotear.', 'Da de comer al pájaro', ['alimentar pajaro', 'dar de comer al pajaro', 'pajarito'], 6.6, 'calm', (p,t,q) => {
    p.person(10,10,arms(10,10,5,21,22,18));const arrive=Math.min(1,q*3),x=mix(31,23,arrive),y=mix(3,16,arrive);bird(p,x,y,arrive<1?2+wave(t,4)*2:1);p.pixel(23,18);if(q>.4){p.line(24,16,25,17+wave(t,2));p.pixel(27,29);}
  });
  add('fish', 'Pescar con una caña', 'naturaleza', 'Espera junto al agua y levanta un pez pequeño al final.', 'Ve a pescar', ['pescar', 'pesca un pez', 'cana de pescar'], 7.6, 'calm', (p,t,q) => {
    p.person(8,10,arms(8,10,13,20,15,18));p.line(15,18,21,7);const lift=q>.65?(q-.65)*30:0;p.line(21,7,27,27-lift);for(let x=18;x<31;x+=4)p.line(x,30+wave(t+x,.5)*.5,x+2,30);if(q>.65){p.ellipse(27,28-lift,3,1);p.line(24,28-lift,22,26-lift);p.line(24,28-lift,22,30-lift);p.pixel(29,27-lift);}else p.circle(27,28,1);
  });
  add('umbrella', 'Abrir el paraguas', 'naturaleza', 'Despliega un paraguas y se protege de gotas de lluvia.', 'Abre el paraguas', ['paraguas', 'protegerse de la lluvia'], 6, 'calm', (p,t,q) => {
    const w=Math.min(1,q*5)*12;p.person(15,10,arms(15,10,10,21,18,19));p.line(18,7,18,23);p.line(18,23,16,24);for(let i=-w;i<=w;i++){const y=8-Math.sqrt(Math.max(0,w*w-i*i))*.45;p.pixel(18+i,y);}p.line(18-w,8,18+w,8);p.line(18,3,18,8);for(let i=0;i<6;i++){const x=2+i*6,y=loop(t+i*.17,1.2)*30;if(x<5||x>30||y<3)p.line(x,y,x-1,y+2);}
  });
  add('rake_leaves', 'Rastrillar las hojas', 'naturaleza', 'Arrastra un rastrillo y reúne hojas en un pequeño montón.', 'Rastrilla las hojas', ['rastrillo', 'rastrillar', 'recoge hojas'], 6.4, 'active', (p,t) => {
    const s=wave(t,.6),x=22+s*4;p.person(10,10,arms(10,10,15,19,18,22));p.line(16,19,x,28);p.line(x-4,28,x+4,28);for(let i=-4;i<=4;i+=2)p.line(x+i,28,x+i,30);for(let i=0;i<6;i++){const lx=20+i+(s+1)*i*.3;p.line(lx,30-i%2,lx+1,29-i%2);}
  });
  add('build_snowman', 'Hacer un muñeco de nieve', 'naturaleza', 'Acomoda la cabeza del muñeco y le coloca una nariz y dos brazos.', 'Haz un muñeco de nieve', ['muneco de nieve', 'hacer un muneco'], 7, 'active', (p,t,q) => {
    p.person(8,10,arms(8,10,4,21,18,21-Math.sin(q*Math.PI)*5));p.circle(25,27,4);if(q>.2)p.circle(25,20,3);if(q>.45)p.circle(25,14,2);if(q>.6){p.pixel(25,13);p.line(27,14,30,15);p.line(22,20,18,17);p.line(28,20,31,17);p.pixel(25,20);p.pixel(25,23);}if(q<.45)p.circle(17,23-q*20,2);
  });
  add('watch_stars', 'Mirar las estrellas', 'naturaleza', 'Mira hacia arriba mientras titilan estrellas y cruza una fugaz.', 'Mira las estrellas', ['estrellas', 'estrella fugaz'], 7.2, 'calm', (p,t) => {
    p.person(15,10,arms(15,10,10,21,23,8));for(const [x,y,n]of[[3,4,0],[12,2,1],[26,3,2],[30,10,3]]){if(wave(t+n,.5)>0)p.star(x,y,2);else p.pixel(x,y);}const v=loop(t,3.6);if(v<.6){const x=2+v*42,y=4+v*8;p.line(x,y,x-3,y-1);p.pixel(x+1,y);}
  });

  if (pack.length !== 50) throw new Error('El primer lote debe contener exactamente cincuenta escenas.');
  (root.StickExtraPacks ||= []).push(...pack);
})(globalThis);
