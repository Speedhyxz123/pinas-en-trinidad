// Como se ven los poderes del Churrero (aceite) y de Cotorrita (la cotorra). Las reglas estan en js/pelea.js
function dibujaAceite(g, q, piso) {
  const x = Math.round(q.x), y = Math.round(piso + q.y), t = q.t;
  if (q.charco) {                                         // charco hirviendo, con burbujas y llamitas
    if (q.charco < 40 && q.charco & 4) return; const w = Math.min(25, 8 + (CHARCO - q.charco) * 2);
    for (const [k, h, c] of [[2, 6, '#16101e'], [0, 4, '#b0701e'], [-2, 2, '#f0b030']]) { g.fillStyle = c; g.fillRect(x - w - k, piso - (h >> 1), (w + k) * 2, h); } g.fillStyle = '#fff0a0'; g.fillRect(x - (w >> 1), piso - 1, 7, 1);
    for (let i = 0; i < 4; i++) { const k = (t + i * 13) % 40, a = x + Math.round(((i * 37 % 20) - 10) / 10 * w * .8); g.fillStyle = '#ffe07a'; if (k < 24) g.fillRect(a, piso - 2 - (k >> 3), 2, 2); } llamas(g, x - (w >> 1), piso - 2, 4, t); llamas(g, x + (w >> 1), piso - 2, 5, t + 9); return;
  }
  const P = [[0, 0, 8], [-9, -2, 6], [-17, 1, 4], [7, 4, 5], [-4, 8, 4], [-24, -2, 2], [3, -9, 2]];
  for (const [k, c] of [[1, '#16101e'], [0, '#c98418'], [-2, '#f5b733'], [-4, '#ffe58a']]) for (const [i, [a, b, r]] of P.entries()) if (r + k > 0) bola(g, x + q.d * a, y + b + Math.sin(t * .5 + i * 2) * 2, r + k, c);
  g.fillStyle = 'rgba(240,233,218,.55)'; for (let i = 0; i < 4; i++) g.fillRect(x - q.d * (8 + i * 8), y - 12 - (t * 2 + i * 7) % 14, 2, 3);
}
function llamas(g, x, y, w, t) { for (const [k, c] of [[1, '#d8341e'], [.66, '#f5821f'], [.34, '#ffd84a']]) { g.fillStyle = c; for (let q = -w; q <= w; q++) { const h = (1 - Math.abs(q) / (w + 1)) * w * 2.2 * k * (.75 + .35 * Math.sin(q * 1.7 + (t >> 2) * 1.9)); if (Math.abs(q) < w * k + 1 && h > 1) g.fillRect(Math.round(x + q), Math.round(y - h), 1, Math.round(h)); } } }
function fuegos(g, x, y, t) { for (const [i, [a, b, w]] of [[-9, -18, 5], [8, -34, 5], [-4, -54, 4], [7, -10, 4]].entries()) if (t > 30 || i & 1) llamas(g, x + a, y + b, w, t + i * 7); g.fillStyle = 'rgba(70,58,92,.5)'; for (let i = 0; i < 3; i++) { const k = (200 - t + i * 15) % 45; g.fillRect(Math.round(x - 8 + i * 8 + Math.sin(k * .2) * 3), Math.round(y - 66 - k * .7), 4, 4); } }
const Loro = {                                            // la cotorra, con la gorra para atras de Cotorrita
  c: new Map(),
  cuadro(k) {
    if (this.c.has(k)) return this.c.get(k); const V = tonos('#4fb83a'), O = tonos('#2f8a3a'), A = tonos('#f2c230'), N = tonos('#f0a040'), R = tonos('#c9343a'), a = [-1.15, -.35, .6, -.35][k];
    const el = (cx, cy, rx, ry, f) => ({ caja: [cx - rx, cy - ry, cx + rx, cy + ry], color: (x, y) => { const i = (x - cx) / rx, j = (y - cy) / ry; return i * i + j * j < 1 ? f(i, j) : null; } }), luz = T => (i, j) => T[j < -.35 ? 2 : j > .45 ? 0 : 1];
    const ala = (x, y, l, T) => { const e = (r, d) => { const q = giro(-l * r, d, -a); return [x + q[0], y + q[1]]; }; return [0, 1, 2].map(i => tramo([x, y], e(1 - i * .17, i * 5), 4.5, 1.8, (u, v) => v > .72 ? tonos('#3f7fd0') : T)); };
    const c = lienzoDe(L => {
      L.grupo(ala(68, 58, 25, O)); L.grupo([tramo([52, 66], [31, 74], 4, 1.6, (u, v) => v > .6 ? tonos('#3f7fd0') : O), tramo([52, 68], [35, 79], 3, 1.2, () => V)]);
      L.grupo([el(66, 64, 17, 11, (i, j) => j > .2 && i > -.3 ? V[2] : luz(V)(i, j))]); L.grupo([tramo([62, 75], [59, 79], 1.4, 1.4, () => N), tramo([68, 75], [66, 80], 1.4, 1.4, () => N)]);
      L.grupo([el(84, 53, 10, 9.5, (i, j) => j > .1 && i > .1 ? A[1] : luz(V)(i, j))]); L.grupo([tramo([93, 53], [99, 56], 4, 2, () => N), tramo([99, 56], [98, 61], 2, .8, () => N[0])]); L.grupo([tramo([92, 59], [95, 60], 1.6, 1, () => N[0])]);
      L.grupo([el(83, 46, 9.5, 5.5, (i, j) => j < .5 ? R[j < -.4 ? 2 : 1] : null), tramo([75, 48], [67, 49], 1.5, 1.2, () => R[0])]);
      for (const [x, y, q] of [[87, 51, [250, 246, 238]], [88, 51, [250, 246, 238]], [87, 52, [250, 246, 238]], [89, 51, [16, 12, 22]], [89, 52, [16, 12, 22]], [88, 52, [16, 12, 22]], [86, 49, [16, 12, 22]], [87, 49, [16, 12, 22]], [88, 50, [16, 12, 22]], [89, 50, [16, 12, 22]]]) L.punto(x, y, q);
      L.grupo(ala(63, 60, 30, V));
    }); this.c.set(k, c); return c;
  },
  pon(g, x, y, d, t) { g.save(); g.translate(x, y); if (d < 0) g.scale(-1, 1); g.drawImage(this.cuadro((t >> 2) % 4), -70, -62); g.restore(); for (let i = 1; i < 4; i++) { g.fillStyle = ['#7fd03a', '#3f8a3a', '#f2c230'][i - 1]; g.fillRect(Math.round(x - d * (16 + i * 9)), Math.round(y + Math.sin(t * .4 + i * 2) * 8 + i * 3), 3, 1); } }
};

/* El Grillo: el bicho, y la onda que va por el piso cuando cae */
const Grillo = {
  c: new Map(),
  cuadro(k) {                                             // 0: juntando las patas, 1: estirado en el salto, 2: por caer
    if (this.c.has(k)) return this.c.get(k); const V = tonos('#9a6636'), O = tonos('#6e4526'), T = tonos('#3fc1b9'), N = tonos('#2c2a38'), B = tonos('#f0ece4'), P = tonos('#241f28');
    const el = (cx, cy, rx, ry, f) => ({ caja: [cx - rx, cy - ry, cx + rx, cy + ry], color: (x, y) => { const i = (x - cx) / rx, j = (y - cy) / ry; return i * i + j * j < 1 ? f(i, j) : null; } }), luz = Q => (i, j) => Q[j < -.35 ? 2 : j > .45 ? 0 : 1];
    const R = [[[40, 42], [33, 74]], [[36, 58], [14, 70]], [[38, 46], [24, 68]]][k], pata = (dx, Q) => [tramo([58 + dx, 63], [R[0][0] + dx, R[0][1]], 5, 2.4, () => Q), tramo([R[0][0] + dx, R[0][1]], [R[1][0] + dx, R[1][1]], 2, 1.3, () => Q), tramo([R[1][0] + dx, R[1][1]], [R[1][0] + dx + 6, R[1][1] + (k === 1 ? 2 : 0)], 2.4, 1.8, () => B)];   // de botitas blancas
    const c = lienzoDe(L => {
      L.grupo(pata(7, O)); for (const x of [66, 74]) L.grupo([tramo([x, 68], [x + (k === 1 ? 8 : 3), 75], 1.4, 1, () => O)]);
      L.grupo([tramo([44, 64], [70, 62], 5.5, 8, (u, v) => (v * 7 | 0) % 2 ? V[1] : V[u > .3 ? 0 : 2])]);
      L.grupo([tramo([38, 58], [70, 56], 3, 5, (u, v) => Math.sin(v * 17 + u * 5) + Math.sin(v * 9 - u * 8) > .2 ? T : N)]);       // las alas, con los colores de la camiseta
      L.grupo([el(80, 57, 9.5, 9, luz(V))]); L.grupo([el(78, 50, 9, 4.5, (i, j) => j < .45 - Math.abs((i * 9 | 0) % 2) * .35 ? P[j < -.3 ? 2 : 1] : null)]);
      L.grupo([tramo([82, 48], [92, 34], .9, .7, () => O), tramo([92, 34], [101, 33], .7, .6, () => O)]); L.grupo([tramo([78, 48], [84, 31], .9, .7, () => O)]);
      for (let y = 54; y < 59; y++) for (let x = 82; x < 86; x++) if (!((x === 82 || x === 85) && (y === 54 || y === 58))) L.punto(x, y, x > 83 && y > 54 && y < 58 ? [16, 12, 22] : [250, 246, 238]);
      for (const [x, y] of [[82, 62], [83, 63], [84, 63], [85, 63], [86, 62]]) L.punto(x, y, [16, 12, 22]);
      L.grupo(pata(0, V));
    }); this.c.set(k, c); return c;
  },
  pon(g, x, y, d, t) { const k = t < 6 ? 0 : t < SALTA * .62 ? 1 : 2; g.save(); g.translate(x, y); if (d < 0) g.scale(-1, 1); g.drawImage(this.cuadro(k), -62, -62); g.restore(); if (k) for (let i = 1; i < 4; i++) { g.fillStyle = ['#ffffff', '#3fc1b9', '#b07a44'][i - 1]; g.fillRect(Math.round(x - d * (34 + i * 9)), Math.round(y + (k === 1 ? 6 : -10) + i * 4), 7, 1); } }
};
function dibujaTemblor(g, q, piso) {                      // pedazos de piso que se levantan y una grieta que corre
  const x = Math.round(q.x); for (let i = 0; i < 6; i++) { const a = x - q.d * i * 7, h = Math.round([15, 12, 9, 6, 4, 2][i] * (.8 + .2 * Math.sin(q.t * .9 + i * 2))), w = 7; g.fillStyle = '#16101e'; g.fillRect(a - 4, piso - h - 1, w + 2, h + 3); g.fillStyle = i & 1 ? '#a8896c' : '#c9a884'; g.fillRect(a - 3, piso - h, w, h); g.fillStyle = '#f0dcc0'; g.fillRect(a - 3, piso - h, w, 2); }
  g.fillStyle = '#16101e'; for (let i = 0; i < 9; i++) g.fillRect(x - q.d * i * 8 - 4, piso + 2 + (i * 5 + (q.t >> 2)) % 3, 8, 2); g.fillStyle = 'rgba(230,211,196,.7)'; for (let i = 0; i < 4; i++) g.fillRect(x - q.d * (i * 11 - 6), piso - 14 - (q.t * 2 + i * 9) % 16, 3, 3);
}
