/* Interpretación propia del xilófono: seis láminas y golpes discretos a 8 fps.
   Brazos articulados y mazas rígidas; la base lógica y=63 es el borde visible. */
(function (root) {
  'use strict';
  const bars = [
    {x: 18, y: 53, height: 7},
    {x: 22, y: 53, height: 6},
    {x: 26, y: 54, height: 5},
    {x: 35, y: 54, height: 4},
    {x: 39, y: 55, height: 3},
    {x: 43, y: 55, height: 2}
  ];
  const melody = [[0, 5], [1, 4], [2, 3], [1, 5], [0, 4], [2, 5], [1, 3], [0, 5]];
  // El golpe ocupa una pose (125 ms). Se eleva la mano tres píxeles como
  // máximo: la maza se traslada entera, nunca se estira para alcanzar la nota.
  const lifts = [2, 3, 0, 3, 2, 2, 2, 2];
  const armLength = 3.5, malletLength = 6;
  function mallet(bar, phase, side) {
    const target = [bar.x + 1, bar.y];
    const anchor = [31 + side * 6, 49];
    const dx = anchor[0] - target[0], dy = anchor[1] - target[1];
    const distance = Math.hypot(dx, dy);
    const hand = [target[0] + dx / distance * malletLength,
      target[1] + dy / distance * malletLength - lifts[phase]];
    const head = [target[0], target[1] - lifts[phase]];
    return {head, hand};
  }
  function arm(hand, side) {
    const shoulder = [31 + side * 2, 49];
    const dx = hand[0] - shoulder[0], dy = hand[1] - shoulder[1];
    const distance = Math.hypot(dx, dy);
    // Dos segmentos de igual longitud. El codo queda hacia fuera/abajo;
    // sólo cambian los ángulos. Estas notas caben en su alcance sin extenderlo.
    const bend = Math.sqrt(Math.max(0, armLength * armLength - distance * distance / 4));
    const elbow = [(shoulder[0] + hand[0]) / 2 - side * dy / distance * bend,
      (shoulder[1] + hand[1]) / 2 + side * dx / distance * bend];
    return [elbow, hand];
  }
  const entry = {
    id: 'xylophone', label: 'Tocar el xilófono', category: 'musica',
    description: 'Alterna dos mazas sobre seis láminas separadas de distintos tamaños.',
    command: 'Toca el xilófono',
    keywords: ['xilofono', 'xilófono', 'toca xilofono', 'toca el xilofono', 'toca el xilófono', 'tocar el xilófono'],
    duration: 8, energy: 'active', space: 'room', provenance: 'authored-room',
    draw(p, time) {
      const tick = Math.min(63, Math.max(0, Math.floor(time * 8)));
      const beat = tick % 8, notes = melody[Math.floor(tick / 8)];
      const left = mallet(bars[notes[0]], beat, -1);
      const right = mallet(bars[notes[1]], (beat + 4) % 8, 1);
      p.person(31, 43, {
        leftArm: arm(left.hand, -1), rightArm: arm(right.hand, 1),
        leftLeg: [[30, 59], [30, 63]], rightLeg: [[33, 59], [33, 63]]
      });
      // El hueco central conserva la silueta. El instrumento cabe dentro del
      // alcance normal del personaje, con apoyos en el borde del cuadrado.
      p.line(18, 60, 46, 57);
      p.line(19, 60, 19, 63); p.line(45, 57, 45, 63);
      for (const bar of bars) p.fill(bar.x, bar.y, 3, bar.height);
      for (const {head, hand} of [left, right]) {
        p.line(...hand, head[0], head[1] - 1);
        p.fill(head[0] - 1, head[1] - 1, 2, 2);
      }
    }
  };
  root.StickRoomPacks = root.StickRoomPacks || [];
  root.StickRoomPacks.push([entry]);
})(globalThis);
