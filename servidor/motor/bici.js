// La vecina que cruza en bicicleta entre round y round. Basada en el dibujo del usuario (herramientas/origen/bici.png)
const Bici = {                                            // se llama Naty; va sin voz, solo el globo
  DURA: 200, FRASE: '¡SE ME SE CUIDAN!', c: new Map(),
  cuadro(q, grita) {                                     // q: de 0 a 7, una vuelta de pedal
    const k = q + (grita ? 'g' : ''); if (this.c.has(k)) return this.c.get(k);
    const L = new Lienzo(), S = OY, a = q / 8 * 6.283, piel = tonos('#e0a273'), lila = tonos('#7f3b92'), azul = tonos('#6f8fc6'), gris = tonos('#b4b2be'), negro = tonos('#3a3644'), pelo = '#a5a3ae';
    const caño = (p, r, w = 1.4, t = azul) => tramo(p, r, w, w, () => t), R1 = [46, S - 16], R2 = [96, S - 16], caja = [70, S - 14], asiento = [55, S - 43], cad = [56, S - 47], cue = [64, S - 70];
    const pie = s => [caja[0] + Math.cos(a) * 6 * s, caja[1] + Math.sin(a) * 6 * s - 2];
    const pierna = s => { const [ro, to] = articula([cad[0] + 1, cad[1] + 2], pie(s), 20, 20, 1); L.grupo([tramo([cad[0] + 1, cad[1] + 2], ro, 4.2, 3.2, () => piel), tramo(ro, to, 3.2, 2.2, () => piel), tramo([to[0] - 1, to[1] + 1], [to[0] + 6, to[1] + 2], 2.6, 1.9, () => negro)]); return ro; };
    const rueda = ([x, y]) => {
      for (let i = 0; i < 10; i++) { const b = a * .8 + i * .628; for (let r = 2; r < 13; r++) L.punto(Math.round(x + Math.cos(b) * r), Math.round(y + Math.sin(b) * r), gris[r & 1]); }
      L.grupo([{ caja: [x - 16, y - 16, x + 16, y + 16], color(i, j) { const d = Math.hypot(i - x, j - y); return d < 2 ? gris[2] : d > 12 && d < 13.3 ? gris[1] : d >= 13.3 && d < 15.6 ? negro[j < y - 6 ? 2 : 1] : null; } }]);
    };
    pierna(-1); rueda(R1); rueda(R2);
    L.grupo([caño([88, S - 42], R2, 1.5), caño([87, S - 38], caja, 1.8), caño([57, S - 38], caja, 1.6), caño([58, S - 34], R1, 1.1), caño(R1, caja, 2.2, gris), caño([asiento[0] + 1, asiento[1] + 3], [57, S - 37], 1.2, gris)]);
    L.grupo([caño([88, S - 42], [86, S - 53], 1.2, gris), caño([86, S - 53], [79, S - 53], 1.3, negro)]);
    L.grupo([{ caja: [92, S - 50, 110, S - 34], color(x, y) { const m = (y - S + 50) * .2; return x < 93 + m || x > 109 - m || y < S - 50 || y > S - 35 ? null : y < S - 48 ? gris[1] : (x & 1) && (y & 1) ? [90, 86, 104] : negro[1]; } }]);   // canasto
    L.grupo([tramo([asiento[0] - 4, asiento[1]], [asiento[0] + 6, asiento[1]], 3, 2, () => negro)]);
    const mano = [80, S - 55], brazo = o => { const [co, ma] = articula([cue[0] + o, cue[1] + 5], mano, 13, 13, -1); L.grupo([tramo([cue[0] + o, cue[1] + 5], co, 3.4, 2.4, (u, v) => v < .55 ? lila : piel), tramo(co, ma, 2.4, 2, (u, v) => v > .75 && v < .88 ? [240, 238, 246] : piel), tramo(ma, [ma[0] + 1, ma[1]], 2.6, 2.6, () => piel)]); };
    brazo(2);
    L.grupo([tramo([cue[0] + .5, cue[1] - 3], [cue[0], cue[1] + 3], 2.6, 3.4, () => piel), tramo([cue[0], cue[1] + 5], [cad[0], cad[1] - 1], 6.4, 5.4, (u, v) => v > .82 && v < .92 ? lila[0] : lila)]);
    const ro = pierna(1), f = [cad[0] + (ro[0] - cad[0]) * .8, cad[1] + (ro[1] - cad[1]) * .8], vuelo = Math.sin(a) * 1.5;
    L.grupo([tramo(cad, f, 6.4, 6, (u, v) => (Math.floor(v * 9) & 3) === 3 ? lila[0] : lila), tramo(cad, [cad[0] - 5, cad[1] + 13 + vuelo], 6, 6.4, (u, v) => (Math.floor((u + 1) * 4) & 1) && v > .2 ? lila[0] : lila)]);   // pollera
    const t = [cue[0] + 3, cue[1] - 13], color = colorCabeza({ piel: '#e0a273', pelo: 'largo', peloColor: pelo, barba: 'nada', gorro: 'nada', gorroColor: pelo, lentes: 1 }, grita ? 'dolor' : 'risa');
    L.grupo([{ caja: [t[0] - 17, t[1] - 17, t[0] + 17, t[1] + 15], color: (x, y) => color(x - t[0], y - t[1]) }]);
    brazo(-1);
    const c = document.createElement('canvas'); c.width = SW; c.height = SH; c.getContext('2d').putImageData(new ImageData(L.px, SW, SH), 0, 0); this.c.set(k, c); return c;
  },
  x: (ft, d) => { const v = -80 + ft / Bici.DURA * (W + 160); return d > 0 ? v : W - v; },
  dibuja(g, piso, ft, d) {
    const x = Math.round(this.x(ft, d)), grita = ft > 55 && ft < 150, y = piso + 6;
    g.fillStyle = 'rgba(22,16,30,.38)'; g.fillRect(x - 38, y - 1, 78, 3);
    g.save(); g.translate(x, y); if (d < 0) g.scale(-1, 1); g.drawImage(this.cuadro(Math.floor(ft / 4) % 8, grita), -OX, -OY); g.restore();
    const cx = x - d * 3, cy = y - 63, m = ancho('NATY') + 5, iz = cx - (m >> 1);      // cartelito colgado del cuello; aparte del dibujo para que nunca salga al reves
    g.fillStyle = '#16101e'; for (let i = 0; i < 6; i++) { g.fillRect(cx - 4 - i, cy - 6 + i, 1, 2); g.fillRect(cx + 3 + i, cy - 6 + i, 1, 2); }
    g.fillRect(iz - 1, cy - 1, m + 2, 12); g.fillStyle = '#ffffff'; g.fillRect(iz, cy, m, 10); g.fillStyle = '#ffd23f'; g.fillRect(iz, cy, m, 1); g.fillRect(iz, cy + 9, m, 1); letra(g, 'NATY', iz + m / 2 + .5, cy - 1, { al: .5, b: null, c: '#7f3b92' });
    if (grita) {                                          // globo de historieta
      const an = ancho(this.FRASE, 'g') + 14, gx = Math.round(Math.max(4, Math.min(W - an - 4, x - an / 2))), gy = y - 124 - (ft < 62 ? 62 - ft : 0);
      g.fillStyle = '#16101e'; g.fillRect(gx - 1, gy, an + 2, 18); g.fillRect(gx, gy - 1, an, 20); for (let i = 0; i < 8; i++) g.fillRect(x - 6 + i, gy + 18, 9 - i, i + 2);
      g.fillStyle = '#ffffff'; g.fillRect(gx, gy, an, 18); for (let i = 0; i < 6; i++) g.fillRect(x - 5 + i, gy + 17, 7 - i, i + 1); letra(g, this.FRASE, gx + an / 2, gy + 5, { f: 'g', al: .5, b: null, c: '#7f3b92' });
    }
  }
};
