/* Escenas propias para una habitación de 48×48. El renderer traslada (-8,-16):
   el área lógica x=8…55, y=16…63 conserva el cuerpo y los objetos sin escalarlos.
   La base lógica y=63 coincide con la última fila visible y=47.
   Cabeza y torso se leen del sprite fuente mediante StickDrawing.person;
   articulaciones, objetos, ciclos y tiempos son de este prototipo. */
(function (root) {
  'use strict';
  const pack = [], TAU = Math.PI * 2, BASE = 63, TOP = 43;
  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (a, b, amount) => a + (b - a) * amount;
  const phase = (time, duration) => ((Math.max(0, time) / duration) % 1);
  const ramp = (time, duration, edge = .8) => Math.min(clamp(time / edge), clamp((duration - time) / edge));
  function add(id, label, category, description, command, keywords, duration, energy, draw) {
    pack.push({id, label, category, description, command,
      keywords: [...new Set([...keywords, label.toLowerCase(), command.toLowerCase()])],
      duration, energy, draw, space: 'room', provenance: 'authored-room'});
  }
  function hands(cx, top, left, right) {
    return {leftArm: [[cx - 5, top + 8], left], rightArm: [[cx + 5, top + 8], right]};
  }
  function anchoredLegs(cx, top, spread = 4) {
    return {leftLeg: [[cx - 3, top + 16], [cx - spread, BASE]],
      rightLeg: [[cx + 3, top + 16], [cx + spread, BASE]]};
  }
  function approach(p, time, duration, target) {
    const edge = 1.2;
    if (time < edge) {
      const distance = Math.abs(target - 31) * clamp(time / edge);
      if (distance > 0) p.walk(mix(31, target, clamp(time / edge)), TOP, distance, target < 31 ? -1 : 1);
      else p.person(31, TOP);
      return false;
    }
    if (time > duration - edge) {
      const amount = clamp((time - duration + edge) / edge), distance = Math.abs(target - 31) * amount;
      if (amount < 1) p.walk(mix(target, 31, amount), TOP, distance, target < 31 ? 1 : -1);
      else p.person(31, TOP);
      return false;
    }
    return true;
  }
  function arc(p, left, right, depth) {
    let previous = left;
    for (let index = 1; index <= 20; index++) {
      const amount = index / 20;
      const point = [mix(left[0], right[0], amount), mix(left[1], right[1], amount) + depth * 4 * amount * (1 - amount)];
      p.line(...previous, ...point); previous = point;
    }
  }
  function note(p, x, y) { p.fill(x, y, 2, 2); p.line(x + 1, y - 4, x + 1, y); p.line(x + 1, y - 4, x + 3, y - 3); }

  add('jump_rope', 'Saltar a la cuerda', 'juegos',
    'La cuerda pasa sobre la cabeza y bajo los pies; aterriza en el borde del cuadrado.',
    'Salta a la cuerda', ['saltar la cuerda', 'saltando la cuerda', 'saltar cuerda', 'comba', 'salta a la comba'], 9.6, 'active', (p, time) => {
      const intensity = ramp(time, 9.6), angle = phase(time, 1.2) * TAU;
      const down = Math.max(0, -Math.cos(angle)), lift = Math.round(down * 4 * intensity);
      const top = TOP - lift, handY = top + 9;
      const depth = mix(11, Math.cos(angle) > 0 ? -Math.cos(angle) * 18 : down * 13, intensity);
      const left = [23, handY], right = [40, handY];
      // Las dos mitades se ordenan para distinguir el paso detrás y delante.
      if (depth < 0) arc(p, left, right, depth);
      p.person(31, top, hands(31, top, left, right));
      if (depth >= 0) arc(p, left, right, depth);
      p.fill(22, handY - 1, 2, 3); p.fill(40, handY - 1, 2, 3);
    });

  add('ball_bounce', 'Botar una pelota', 'deportes',
    'La pelota toca el límite inferior, rebota y vuelve a la mano.',
    'Bota la pelota', ['rebotando una pelota', 'rebotar pelota', 'rebota una pelota', 'rebota la pelota', 'pelota rebotando', 'botar pelota', 'bota una pelota', 'juega a la pelota', 'juega con una pelota', 'juega con la pelota', 'jugar con una pelota'], 9.6, 'active', (p, time) => {
      const amount = phase(time, 1.2), intensity = ramp(time, 9.6, .6);
      const flight = clamp((amount - .08) / .84);
      const rise = 14 * 4 * flight * (1 - flight) * intensity;
      const ballY = 60 - rise;
      const handY = mix(54, ballY - 3, clamp((rise - 7) / 7));
      p.person(31, TOP, hands(31, TOP, [25, 54], [41, handY]));
      p.circle(41, ballY, 3); p.pixel(40, ballY - 1);
      // No plataforma ni línea: el extremo de la pelota llega exactamente a 63.
    });

  add('wall_ball', 'Pelota contra el borde', 'deportes',
    'Lanza contra la pared derecha del cuadrado y atrapa el rebote.',
    'Lanza la pelota contra la pared', ['pelota contra el borde', 'pelota contra la pared', 'rebote en la pared', 'juega con la pared'], 10.8, 'active', (p, time) => {
      if (!approach(p, time, 10.8, 19)) { p.circle(28, 60, 3); return; }
      const cycle = phase(time - 1.2, 1.2);
      // Un fotograma de contacto conserva el choque al dibujar a ocho poses/s.
      const progress = cycle < .44 ? clamp((cycle - .12) / .32) : cycle <= .56 ? 1 : clamp((.88 - cycle) / .32);
      const ballX = 28 + 24 * progress, ballY = 50 - 6 * progress;
      const handX = cycle < .18 || cycle > .84 ? 27 : 24;
      p.person(19, TOP, hands(19, TOP, [14, 54], [handX, 50]));
      p.circle(ballX, ballY, 3); p.pixel(ballX - 1, ballY - 1);
      if (progress > .94) { p.pixel(54, 38); p.pixel(54, 50); }
    });

  add('boxing', 'Boxear con un saco', 'deportes',
    'Alterna los guantes; el saco cuelga del techo y se balancea tras cada golpe.',
    'Ponte a boxear', ['boxea', 'boxear', 'boxeando', 'haz boxeo', 'saco de boxeo', 'entrena boxeo'], 10.8, 'active', (p, time) => {
      const cycle = phase(Math.max(0, time - 1.2), 1.2);
      const active = time >= 1.2 && time <= 9.6;
      const recoil = active && cycle > .35 && cycle < .85 ? Math.sin((cycle - .35) / .5 * Math.PI) * 3 : 0;
      const bagX = 48 + Math.round(recoil);
      p.line(48, 16, bagX, 31); p.rect(bagX - 4, 32, 9, 20);
      p.line(bagX - 3, 35, bagX + 3, 35); p.line(bagX - 3, 49, bagX + 3, 49);
      if (!approach(p, time, 10.8, 31)) return;
      const punch = cycle < .35 ? clamp((cycle - .08) / .27) : clamp((.58 - cycle) / .23);
      const alternate = Math.floor(Math.max(0, time - 1.2) / 1.2) % 2;
      const leading = [37 + punch * 7, 49], guard = [35, 53];
      const top = TOP - Math.round(Math.sin(cycle * Math.PI));
      p.person(31, top, {...hands(31, top, alternate ? leading : guard, alternate ? guard : leading), ...anchoredLegs(31, top)});
      for (const hand of [leading, guard]) { p.circle(...hand, 2); p.fill(hand[0] - 1, hand[1], 3, 2); }
    });

  add('dj_set', 'Hacer de DJ', 'musica',
    'Se lleva una mano al auricular y mueve un disco mientras cambia el ritmo.',
    'Haz de DJ', ['dj', 'disc jockey', 'pincha musica', 'pincha música', 'mezcla musica', 'haciendo de dj'], 10.4, 'active', (p, time) => {
      const cycle = phase(time, 2.6), amount = ramp(time, 10.4), scratch = Math.sin(time * TAU * 1.5) * 2 * amount;
      const left = [23 + scratch, 52], right = cycle < .5 ? [36, 46] : [41 - scratch, 52];
      p.person(31, TOP, hands(31, TOP, left, right));
      p.line(29, 43, 34, 43); p.fill(28, 45, 2, 3); p.fill(35, 45, 2, 3);
      p.line(15, 55, 49, 55); p.line(17, 55, 17, BASE); p.line(47, 55, 47, BASE);
      p.ellipse(23, 53, 5, 2); p.ellipse(41, 53, 5, 2);
      p.pixel(23 + scratch, 53); p.pixel(41 - scratch, 53);
      p.line(30, 51, 30, 54); p.line(33, 51, 33, 54); p.line(29, 52, 31, 52); p.line(32, 53, 34, 53);
      if (time > 1 && time < 9.4) note(p, 48, 42 - Math.round(phase(time, 2.6) * 4));
    });

  add('drum_kit', 'Tocar la batería', 'musica',
    'Alterna las baquetas entre caja, bombo y platillo, apoyados en la base del cuadrado.',
    'Toca la batería', ['bateria', 'batería', 'tocando la bateria', 'toca una bateria', 'bombo', 'toca la bateria'], 10.4, 'active', (p, time) => {
      const beat = phase(time, .8), amount = ramp(time, 10.4), leftHit = Math.max(0, Math.sin(beat * TAU)) * amount;
      const rightHit = Math.max(0, -Math.sin(beat * TAU)) * amount;
      const leftHand = [24, 46 + leftHit * 5], rightHand = [39, 45 + rightHit * 4];
      p.person(31, TOP, hands(31, TOP, leftHand, rightHand));
      p.line(...leftHand, 19, leftHit > .75 ? 54 : 43 + leftHit * 11);
      p.line(...rightHand, 48, rightHit > .75 ? 47 : 39 + rightHit * 8);
      p.circle(32, 58, 5); p.circle(32, 58, 2); p.line(28, 62, 27, BASE); p.line(36, 62, 37, BASE);
      p.rect(14, 54, 10, 5); p.ellipse(19, 54, 5, 1); p.line(16, 59, 16, BASE); p.line(22, 59, 22, BASE);
      p.rect(38, 52, 8, 4); p.line(42, 56, 42, BASE);
      p.line(43, 47, 54, 47); p.pixel(48, 46); p.line(48, 48, 48, BASE);
      if (rightHit > .7) { p.pixel(44, 46); p.pixel(53, 48); }
    });

  add('eat_sandwich', 'Comer un bocata', 'rutina',
    'Acerca el bocata a la boca, da tres bocados y termina las migas.',
    'Come un bocata', ['bocata', 'bocadillo', 'sandwich', 'sándwich', 'comiendo algo', 'come algo', 'comer algo'], 9.6, 'calm', (p, time) => {
      const cycle = phase(time, 2.4), bite = clamp((cycle - .15) / .2) * clamp((.8 - cycle) / .25);
      const width = Math.max(2, 8 - Math.floor(time / 2.4) * 2);
      const foodX = mix(38, 34, bite), foodY = mix(53, 47, bite);
      p.person(31, TOP, hands(31, TOP, [26, 54], [foodX + 1, foodY + 1]));
      p.rect(foodX - width / 2, foodY - 1, width, 4); p.line(foodX - width / 2 + 1, foodY + 1, foodX + width / 2 - 1, foodY + 1);
      if (bite > .9) p.pixel(35, 47);
      if (cycle > .55 && cycle < .8) { const fall = (cycle - .55) / .25; p.pixel(36, 50 + fall * 13); }
    });

  add('yoga', 'Hacer yoga', 'rutina',
    'Se sienta con las piernas cruzadas y las palmas abiertas; respira y vuelve a levantarse.',
    'Haz yoga', ['yoga', 'hacer yoga', 'pose de loto', 'posicion de loto', 'medita', 'meditar'], 10.4, 'calm', (p, time) => {
      const amount = ramp(time, 10.4, 1.2), top = TOP + Math.round(5 * amount);
      const breath = amount > .95 ? Math.round(Math.sin(time * TAU / 3.2)) : 0;
      const pose = {
        leftLeg: [[mix(28, 22, amount), mix(59, 61, amount)], [mix(27, 37, amount), BASE]],
        rightLeg: [[mix(34, 40, amount), mix(59, 61, amount)], [mix(35, 25, amount), BASE]],
        ...hands(31, top, [mix(26, 21, amount), mix(54, 56 + breath, amount)], [mix(36, 42, amount), mix(54, 56 + breath, amount)])
      };
      p.person(31, top, pose);
      if (amount > .8) { p.line(19, 55 + breath, 23, 55 + breath); p.line(40, 55 + breath, 44, 55 + breath); }
    });

  add('exercise_jacks', 'Hacer ejercicio', 'deportes',
    'Salta abriendo brazos y piernas, y vuelve a apoyar los pies en el borde inferior.',
    'Haz ejercicio', ['ejercicio', 'haciendo ejercicio', 'jumping jacks', 'saltos de tijera', 'ejercitate', 'entrena'], 9.6, 'active', (p, time) => {
      const cycle = phase(time, 1.6), amount = ramp(time, 9.6), open = Math.sin(cycle * Math.PI) ** 2 * amount;
      const lift = Math.round(Math.sin(cycle * TAU) ** 2 * 3 * amount), top = TOP - lift, footY = BASE - lift;
      p.person(31, top, {
        leftLeg: [[28 - open * 3, top + 16], [27 - open * 5, footY]],
        rightLeg: [[34 + open * 3, top + 16], [35 + open * 5, footY]],
        leftArm: [[26 - open * 2, top + 8 - open * 8], [26 - open * 3, top + 11 - open * 14]],
        rightArm: [[36 + open * 2, top + 8 - open * 8], [36 + open * 3, top + 11 - open * 14]]
      });
    });

  root.StickRoomPacks = root.StickRoomPacks || [];
  root.StickRoomPacks.push(pack);
})(globalThis);
