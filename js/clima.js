// El clima: se elige antes de pelear y solo cambia como se ve y como suena. No toca las reglas ni usa dado(): todo sale del reloj del mapa.
// Viaja como texto, por ejemplo "noche lluvia". Vacio = el mapa tal cual, como en los menus.
const HORAS = [['dia', 'Día'], ['noche', 'Noche']], CIELOS = [['despejado', 'Despejado'], ['nublado', 'Nublado'], ['ventoso', 'Ventoso'], ['lluvia', 'Lluvia'], ['tormenta', 'Tormenta']];
if (!memoria.clima || !HORAS[memoria.clima.hora] || !CIELOS[memoria.clima.cielo]) memoria.clima = { hora: 0, cielo: 0 };
const RELAMPAGO = 430;                                    // cada cuanto cae uno, en la tormenta
// Lo que se prende de noche. luces: [x, y, radio, color]; prendido: pedazos del dibujo que no se oscurecen [x, y, ancho, alto]; ventanas: se tiñen de amarillo
const CALIDA = '255,196,92', LUCES = {
  plaza: { luces: [[168, 124, 20, CALIDA], [288, 112, 20, CALIDA], [86, 134, 12, CALIDA], [132, 70, 12, '255,240,190'], [232, 70, 12, '255,240,190']], prendido: [[126, 64, 13, 13], [226, 64, 13, 13]] },
  estacion: { luces: [[15, 107, 22, CALIDA], [353, 107, 22, CALIDA]], prendido: [[22, 141, 31, 19]], vidrios: [[104, 76, 17, 25, 4], [273, 76, 18, 25, 4], [103, 131, 19, 37, 5, 1], [273, 131, 19, 32, 5, 1]], abanico: [194, 111, 20, 12] },
  rotonda: { luces: [[180, 42, 26, CALIDA], [33, 97, 12, CALIDA], [372, 88, 12, CALIDA], [240, 126, 46, '200,210,255']], prendido: [[161, 24, 38, 88], [268, 92, 54, 11]] },
  talice: { luces: [[50, 108, 20, '255,90,70'], [72, 116, 20, '230,230,60'], [106, 108, 20, '150,90,240'], [136, 110, 18, '120,210,60'], [172, 92, 32, '255,80,180'], [244, 84, 40, '60,220,240']] },
  placita: { luces: [[108, 92, 24, CALIDA], [221, 86, 12, CALIDA], [65, 128, 16, CALIDA], [100, 126, 18, CALIDA], [136, 124, 20, CALIDA]], prendido: [[54, 118, 26, 24], [88, 108, 64, 34]] },
  centenario: { luces: [[30, 85, 14, CALIDA], [237, 75, 14, CALIDA], [42, 56, 14, CALIDA], [183, 92, 20, CALIDA], [295, 38, 14, CALIDA]] },
  cuartel: { luces: [[130, 122, 16, CALIDA], [252, 122, 16, CALIDA], [190, 92, 14, CALIDA], [330, 132, 18, CALIDA]], ventanas: [[144, 125, 108, 10], [322, 130, 20, 11]] },
  hotel: { luces: [], prendido: [[46, 66, 292, 32], [46, 100, 292, 92], [96, 10, 32, 11], [144, 10, 32, 11], [242, 32, 32, 11], [290, 54, 32, 11], [350, 100, 32, 36]] },
};
const capaDe = () => { const q = document.createElement('canvas'); q.width = W; q.height = H; const g = q.getContext('2d'); g.imageSmoothingEnabled = false; return [q, g]; };
const TONO_DIA = { nublado: [206, 210, 224], lluvia: [170, 178, 204], tormenta: [126, 132, 168] }, VELO = { nublado: 'rgba(150,156,176,.72)', lluvia: 'rgba(112,120,144,.84)', tormenta: 'rgba(70,74,100,.9)' };
const NUBARRON = { nublado: ['#8e94aa', '#aeb4c6', '#cdd2de'], lluvia: ['#666d86', '#7e86a0', '#99a1b6'], tormenta: ['#3c3f5a', '#50546f', '#676c88'], noche: ['#1d2140', '#272c50', '#333a62'] };
const Clima = {
  capa: null, copia: null,
  texto: () => HORAS[memoria.clima.hora][0] + ' ' + CIELOS[memoria.clima.cielo][0],
  nombre: () => HORAS[memoria.clima.hora][1] + ', ' + CIELOS[memoria.clima.cielo][1].toLowerCase(),
  limpia(s) { const [h, c] = String(s || '').split(' '); return HORAS.some(q => q[0] === h) && CIELOS.some(q => q[0] === c) ? h + ' ' + c : ''; },   // lo que manda el otro se revisa
  lee(s) { const [h, c] = s.split(' '); return { noche: h === 'noche', c, agua: c === 'lluvia' || c === 'tormenta', gris: c === 'nublado' || c === 'lluvia' || c === 'tormenta' }; },
  destello(t) { const k = t % RELAMPAGO; return k < 5 ? 1 - k / 8 : k > 9 && k < 18 ? .75 - (k - 9) / 13 : 0; },
  paso(m) { if (m.clima.endsWith('tormenta') && m.t % RELAMPAGO === 26) Sonido.suena('truenolejos'); },
  suena(s) { const { c } = this.lee(s); Sonido.lluvia(...({ lluvia: [.09], tormenta: [.15, 2100], ventoso: [.05, 480] }[c] || [0])); },

  /* nubarrones, dibujados una sola vez */
  nubes: new Map(),
  nube(n, tipo) {
    const k = n + tipo, c = NUBARRON[tipo]; if (this.nubes.has(k)) return this.nubes.get(k); const q = document.createElement('canvas'); q.width = 150; q.height = 54; const g = q.getContext('2d');
    const B = [[[30, 32, 15], [52, 24, 20], [80, 26, 21], [104, 31, 16], [124, 36, 10]], [[24, 35, 11], [44, 29, 17], [70, 22, 20], [96, 30, 17], [118, 34, 12]], [[26, 31, 14], [50, 30, 18], [76, 24, 18], [100, 25, 19], [126, 34, 12]]][n];
    for (const [d, col] of [[0, c[0]], [-3, c[1]], [-7, c[2]]]) for (const [x, y, r] of B) bola(g, x, y + d, r + (d < -3 ? -4 : 0), col);
    g.clearRect(0, 45, 150, 9); this.nubes.set(k, q); return q;
  },
  cielo(g, q, t, pintado) {                                       // atras de los edificios
    if (q.gris) {
      g.fillStyle = VELO[q.c]; g.fillRect(0, 0, W, H); const v = { nublado: .12, lluvia: .2, tormenta: .5 }[q.c];
      for (let i = 0; i < 11; i++) { const fila = i % 3, x = (i * 97 + t * v * (1 + fila * .35)) % (W + 160) - 155; g.drawImage(this.nube(fila, q.c), Math.round(x), [-20, 8, 36][fila] + i % 4 * 4); }
    }
    if (q.noche && !(pintado && !q.gris)) {               // pintado: el mapa ya trae su cielo de noche
      g.globalCompositeOperation = 'multiply'; g.fillStyle = q.gris ? '#3c4470' : '#28306c'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      if (!q.gris) {
        for (let i = 0; i < 90; i++) { const x = (i * 149 + 31) % W, y = (i * 67 + i * i * 3) % 132, b = (t + i * 29) % 190 < 14; g.fillStyle = b ? '#ffffff' : i % 5 ? 'rgba(214,222,255,.62)' : '#fff3c8'; g.fillRect(x, y, 1, 1); if (i % 17 === 0) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
        this.luna(g, 340, 60);
      }
    }
    if (q.c === 'tormenta') this.rayo(g, t);
  },
  rayo(g, t) {
    const f = this.destello(t); if (!f) return; g.fillStyle = `rgba(214,222,255,${(f * .5).toFixed(2)})`; g.fillRect(0, 0, W, H);
    const s = entero(t / RELAMPAGO) * 61 + 17, x = 40 + s * 37 % (W - 80);
    for (const [w, col] of [[2, '#a9b8ff'], [0, '#ffffff']]) { let a = x, r = s; g.fillStyle = col; for (let y = 12; y < 150; y += 12) { r = (r * 73 + 41) % 997; const b = a + r % 21 - 10; for (let j = 0; j < 12; j++) g.fillRect(Math.round(a + (b - a) * j / 12) - (w >> 1), y + j, w + 1, 1); a = b; } }
  },
  luna(g, x, y) { bola(g, x, y, 17, 'rgba(200,214,255,.10)'); bola(g, x, y, 14, 'rgba(200,214,255,.14)'); bola(g, x, y, 10, '#f4efd6'); bola(g, x - 1, y + 1, 9, '#e2dcc4'); bola(g, x + 1, y - 1, 8, '#f8f4e0'); for (const [a, b, r] of [[-3, -3, 2], [4, 2, 2], [-1, 5, 1], [3, -5, 1]]) bola(g, x + a, y + b, r, '#d3ccb4'); },
  // pinta: dibuja lo de adelante del mapa (edificios y lo que se mueve) en una capa aparte, que se oscurece sin tocar el cielo
  frente(g, m, q, t, fila, pinta) {
    if (!this.capa) { this.capa = capaDe(); this.copia = capaDe(); } const [c, k] = this.capa, [c2, k2] = this.copia, id = m.arte || m.id; k.clearRect(0, 0, W, H); pinta(k);
    const f = q.c === 'tormenta' ? this.destello(t) : 0, tono = q.noche ? (q.gris ? [70, 78, 128] : [86, 96, 158]) : TONO_DIA[q.c];
    if (tono) {
      k2.clearRect(0, 0, W, H); k2.drawImage(c, 0, 0); k.globalCompositeOperation = 'multiply'; k.fillStyle = `rgb(${tono.map(v => Math.round(v + (235 - v) * f * .6))})`; k.fillRect(0, 0, W, H);
      k.globalCompositeOperation = 'destination-in'; k.drawImage(c2, 0, 0); k.globalCompositeOperation = 'source-over';
    }
    g.drawImage(c, 0, 0);
    if (id === 'talice') { if (q.gris) g.drawImage(this.nube(0, q.noche ? 'noche' : q.c), -14, -14); else if (q.noche) this.luna(g, 60, 14); }   // ese mapa tiene el sol pintado: se tapa
    const L = LUCES[id]; if (!q.noche || !L) return;
    for (const [x, y, w, h] of L.prendido || []) g.drawImage(m.img.frente, x, y + fila, w, h, x, y, w, h); if (id === 'plaza') relojes(g);
    for (const v of L.vidrios || []) this.ventana(g, ...v); if (L.abanico) this.abanico(g, ...L.abanico);
    for (const [modo2, col] of [['overlay', 'rgba(255,206,96,.95)'], ['lighter', 'rgba(255,170,60,.3)']]) { g.globalCompositeOperation = modo2; g.fillStyle = col; for (const v of L.ventanas || []) g.fillRect(...v); }
    for (const [x, y, r, col] of L.luces) for (const [z, a] of [[1, .035], [.84, .04], [.68, .045], [.52, .05], [.36, .07], [.2, .1]]) bola(g, x, y, r * z, `rgba(${col},${a})`);
    g.globalCompositeOperation = 'source-over';
  },
  // ventanas con la luz prendida: el marco oscuro y cada vidrio con su brillo
  ventana(g, x, y, w, h, filas, arco) {
    g.fillStyle = '#2b1c24'; g.fillRect(x, y + (arco ? 2 : 0), w, h - (arco ? 2 : 0)); if (arco) g.fillRect(x + 3, y, w - 6, 2); const a = w - 3 >> 1, al = (h - 1) / filas;
    for (let f = 0; f < filas; f++) for (const c of [0, 1]) {
      const x0 = c ? x + w - 1 - a : x + 1, y0 = Math.round(y + 1 + f * al), b = Math.round(y + 1 + (f + 1) * al) - y0 - 1, corte = arco && !f ? 2 : 0; g.fillStyle = ['#ffe2a0', '#ffd584', '#fac66e', '#f0b25a', '#e39c4a'][f]; g.fillRect(x0 + (c ? 0 : corte), y0 + corte, a - corte, b - corte);
      g.fillStyle = 'rgba(255,248,220,.6)'; g.fillRect(x0 + (c ? 1 : corte + 1), y0 + corte + 1, 2, Math.max(1, b - corte - 2));
    }
  },
  abanico(g, x, y, rx, ry) { for (let j = 0; j < ry; j++) { const w = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2)); for (let i = -w; i <= w; i++) { const a = Math.atan2(j + 1, i) * 6 / 3.1416, borde = Math.abs(i) > w - 1 || j > ry - 2 || !j, rayo = Math.abs(a - Math.round(a)) * Math.hypot(i, j + 1) * .52 < .55, aro = Math.abs(Math.hypot(i / rx, j / ry) - .5) < .04; g.fillStyle = borde || rayo || aro ? '#2b1c24' : j > ry * .5 ? '#ffe2a0' : '#fac66e'; g.fillRect(x + i, y - 1 - j, 1, 1); } } },
  suerte(i, v) { let h = Math.imul(i + 1, 374761393) ^ Math.imul(v + 7, 668265263); h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); return ((h ^ h >>> 16) >>> 0) / 4294967296; },   // un numero al azar de 0 a 1, siempre el mismo para la misma gota y vuelta
  adelante(g, s, t, piso = 206) {                         // lo que cae o vuela por delante, finito para que no tape la pelea. t es el reloj de la pantalla (tic): no se frena con los golpes ni en la pausa
    if (!s) return; const q = this.lee(s), fu = q.c === 'tormenta', viento = q.c === 'ventoso';
    if (q.agua) {
      const n = fu ? 175 : 125, vy = fu ? 8.5 : 6.5, vx = fu ? 3.2 : 1.1, al = H + 20, an = W + al * vx / vy + 10; g.fillStyle = q.noche ? 'rgba(170,190,240,.42)' : 'rgba(224,234,255,.5)';
      for (let i = 0; i < n; i++) {                         // siempre la misma cantidad, pero en cada vuelta cada gota cae en otro lado: no se repite ni hace dibujo
        const d = this.suerte(i, -1) * al + t * vy * (.85 + this.suerte(i, -2) * .4), v = Math.floor(d / al), y = d - v * al - 10, x = this.suerte(i, v) * an - (al - y) * vx / vy, l = 4 + i % 3 * 2;
        for (let j = 0; j < l; j += 2) g.fillRect(Math.round(x - j * vx / vy), Math.round(y - j), 1, 2);
      }
      for (let i = 0; i < (fu ? 28 : 18); i++) {            // gotas que revientan en el piso
        const z = t + entero(this.suerte(i, -3) * 16), k = z % 16, v = entero(z / 16), x = entero(this.suerte(i + 500, v) * W), y = piso - 3 + entero(this.suerte(i + 900, v) * Math.max(6, H - piso + 2)), r = 1 + (k >> 1); if (k > 8) continue;
        g.fillRect(x - r, y, 2, 1); g.fillRect(x + r - 1, y, 2, 1); if (k < 4) g.fillRect(x, y - 2 - k, 1, 1);
      }
    }
    if (viento) { g.fillStyle = 'rgba(255,255,255,.34)'; for (let i = 0; i < 9; i++) { const x = (i * 97 + t * (5 + i % 3)) % (W + 120) - 60, y = 30 + i * 47 % 150; for (let j = 0; j < 34; j += 2) g.fillRect(Math.round(x - j), Math.round(y + Math.sin((x - j) * .05 + i) * 3), 2, 1); } }
    if (viento || fu) {
      const C = q.noche ? ['#6d7a3c', '#8a6a34', '#566a30'] : ['#b5cc2e', '#d9a441', '#8fb52a', '#c98a1e'];
      for (let i = 0; i < (viento ? 18 : 7); i++) { const x = (i * 71 + t * (3.4 + i % 4 * .7)) % (W + 40) - 20, y = 24 + i * 53 % (piso - 34) + Math.sin(t * .07 + i * 2) * 11, a = (t + i * 5) % 12 < 6; g.fillStyle = C[i % C.length]; g.fillRect(Math.round(x), Math.round(y), a ? 3 : 2, a ? 1 : 2); }
    }
  },

  /* los botones para elegirlo. foco: 0 momento, 1 cielo, otro = ninguno */
  cambia(f, d) { const k = f ? 'cielo' : 'hora'; memoria.clima[k] = vuelta(memoria.clima[k], d, f ? CIELOS.length : HORAS.length); guarda(); Sonido.suena('mueve'); },
  filas(y, foco) {
    [['Momento', HORAS, 'hora'], ['Clima', CIELOS, 'cielo']].forEach(([s, L, k], f) => {
      const b = y + f * 17; letra(G, s, 12, b, { b: null, c: foco === f ? '#ffd23f' : '#d9cbe6' });
      L.forEach(([, n], i) => {
        const x = 66 + i * 62, on = memoria.clima[k] === i; panel(x, b, 57, 11, on ? '#c9343a' : '#33234a', foco === f && on ? (tic & 16 ? '#ffffff' : '#ffd23f') : on ? '#ffd23f' : '#8a7a98'); letra(G, n, x + 29, b, { al: .5, b: null });
        zona(x - 2, b - 3, 62, 17, () => { memoria.clima[k] = i; guarda(); Sonido.suena('mueve'); });
      });
    });
  },
};
// Pantalla aparte para los modos que no pasan por la de elegir mapa (torres e infinito)
const pClima = {
  entra(mapa, sigue, atras) { Object.assign(this, { mapa, sigue, atras, f: 0 }); },
  listo() { Sonido.suena('acepta'); this.sigue(); },
  paso(n) { MAPAS[this.mapa].paso(); if (n.arr || n.aba) { this.f = 1 - this.f; Sonido.suena('mueve'); } if (n.izq || n.der) Clima.cambia(this.f, n.der ? 1 : -1); if (n.ok) this.listo(); else if (n.no) { Sonido.suena('vuelve'); this.atras(); } },
  dibuja() {
    const m = MAPAS[this.mapa]; m.dibuja(G, undefined, Clima.texto()); Clima.adelante(G, Clima.texto(), tic, m.piso); letra(G, 'ELEGÍ EL CLIMA', W / 2, 8, { f: 'g', al: .5 }); G.fillStyle = 'rgba(30,18,52,.78)'; G.fillRect(0, 128, W, 88);
    Clima.filas(136, this.f); boton('LISTO', W / 2 - 50, 178, 100, true, () => this.listo(), 16); volver(() => this.atras()); pie('Arriba y abajo: fila · Costados: cambiar · Enter: listo', 'Solo cambia cómo se ve, no la pelea');
  }
};
