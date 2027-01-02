// Escenarios que participan de la pelea: el sable de Artigas (plaza), los cañones (cuartel) y el derrumbe (hotel).
// Lo que pega vive en la pelea (peligros, castigo, etapa, caeT) y sale de dado(): online a los dos les pasa lo mismo.
// Artigas, Canon y Hotel solo dibujan, mirando esos datos.
const AZARES = { d: 1, p: { fuerza: 1 }, b: { vino: 0 }, combo: 0, comboT: 0, racha: '', x: 0, suma() { } };   // el que pega cuando pega el escenario
const MANO = [248, 99], SUELTA = 46, VUELO = 42;         // sable: donde lo suelta la estatua, cuando y cuanto vuela
const DISPARO = 44, BALA = 52;                            // cañon: cuando dispara y cuanto vuela la bala
const AVISO = 34, CAIDA = 26;                             // cascote: cuanto avisa la sombra y cuanto tarda en caer
const TRAMO = 42;                                         // cada cuantos puntos de vida perdidos se cae otra parte del hotel
Object.assign(Pelea.prototype, {
  pasoEscena(vivo) {
    const e = this.m.escena; if (!e) return; if (this.caeT < 999) this.caeT++;
    if (e === 'escombro' && this.etapa < 5 && this.castigo >= TRAMO * (this.etapa + 1) && this.caeT > 120) {
      this.etapa++; this.caeT = 0; this.sacude = 10; Sonido.suena('derrumbe');
      if (vivo) for (let i = 0; i < 1 + (this.etapa >> 1); i++) this.peligros.push({ k: 'escombro', x: azar(30, W - 30), t: -i * 22, n: entero(azar(0, 3)) });
    }
    if (!vivo || --this.proxP > 0) return;
    if (e === 'sable') { this.peligros.push({ k: 'sable', x: azar(26, W - 26), t: 0 }); this.proxP = entero(azar(400, 620)); }
    if (e === 'bala') { const s = elige([0, 1]), dos = dado() < .35; this.peligros.push({ k: 'bala', x: azar(26, W - 26), t: 0, s }); if (dos) this.peligros.push({ k: 'bala', x: azar(26, W - 26), t: -16, s: 1 - s }); this.proxP = entero(azar(360, 560)); }
    if (e === 'omnibus') this.mandaBus();
    if (e === 'escombro') { if (this.etapa) this.peligros.push({ k: 'escombro', x: azar(30, W - 30), t: 0, n: entero(azar(0, 3)) }); this.proxP = entero(azar(420, 600)) - this.etapa * 45; }
  },
  donde(q) {                                              // lugar de lo que vuela, con y = 0 en el piso; nada si todavia no salio o ya cayo
    const P = this.m.piso; let f;
    if (q.k === 'sable') { f = (q.t - SUELTA) / VUELO; if (f < 0 || f > 1) return null; return [MANO[0] + (q.x - MANO[0]) * f, (MANO[1] - P) * (1 - f) - 260 * f * (1 - f) * .5 - 10 * f, f]; }
    if (q.k === 'bala') { f = (q.t - DISPARO) / BALA; if (f < 0 || f > 1) return null; const b = Canon.boca(q.s); return [b[0] + (q.x - b[0]) * f, (b[1] - P) * (1 - f) - 520 * f * (1 - f) - 4 * f, f]; }
    f = (q.t - AVISO) / CAIDA; if (f < 0 || f > 1) return null; return [q.x, -230 * (1 - f * f) - 8, f];
  },
  pasoPeligros() {
    const vivo = this.fase === 'pelea';
    for (const q of this.peligros) {
      q.t++; const toca = (x, y, an, al) => { if (vivo) for (const p of this.P) { const c = p.cuerpo(); if (c && choca([x - an, y - al, x + an, y + al], c)) this.pega(q, p, x, y); } };
      if (q.k === 'omnibus') this.pasoBus(q, vivo);
      else if (q.k === 'sable') {
        if (q.t === 6) Sonido.suena('desenvaina'); if (q.t === SUELTA) Sonido.suena('tirasable'); q.cerca = q.t > SUELTA && q.t < SUELTA + VUELO ? 1 : 0;
        const l = this.donde(q); if (l && l[2] > .74 && !q.dio) toca(l[0], l[1], 13, 13);
        if (q.t === SUELTA + VUELO) { Sonido.suena('clava'); this.polvo(q.x, 6); this.chispa(q.x, -4, '#cfe4ff', 8); } if (q.t > SUELTA + VUELO + 110) q.fin = 1;
      } else if (q.k === 'bala') {
        if (q.t === 4) Sonido.suena('mecha'); q.cerca = q.t > DISPARO + 10 && q.t < DISPARO + BALA ? 1 : 0;
        if (q.t === DISPARO) { const b = Canon.boca(q.s); Sonido.suena('canon'); Sonido.suena('silba'); this.sacude = Math.max(this.sacude, 4); this.polvo(b[0], 10, b[1] - this.m.piso); this.chispa(b[0], b[1] - this.m.piso, '#ffb347', 12, 1); }
        if (q.t === DISPARO + BALA) { Sonido.suena('explota'); this.sacude = 9; this.polvo(q.x, 16); this.chispa(q.x, -10, '#ff8a2e', 24, 1); toca(q.x, -16, 20, 22); } if (q.t > DISPARO + BALA + 20) q.fin = 1;
      } else {
        q.cerca = q.t > 6 && q.t < AVISO + CAIDA ? 1 : 0; const l = this.donde(q); if (l && !q.dio) toca(l[0], l[1], 10, 10);
        if (q.t === AVISO + CAIDA) { Sonido.suena('cascote'); this.sacude = Math.max(this.sacude, 4); this.polvo(q.x, 12); this.chispa(q.x, -6, '#a894bc', 10); q.fin = 1; }
      }
    }
    this.peligros = this.peligros.filter(q => !q.fin);
  },
  pega(q, p, x, y) {                                      // cubrirse sirve mire para donde mire
    q.dio = 1; AZARES.combo = AZARES.comboT = 0; AZARES.racha = ''; const cubre = p.prev.cubre || p.e === 'bloqueo'; p.recibe(q.k, AZARES, this, x, y, q.k === 'omnibus' ? q.s : cubre ? -p.d : q.k === 'bala' && p.x !== q.x ? Math.sign(p.x - q.x) : -p.d);
  },
  dibujaPeligros(g, piso) {
    for (const q of this.peligros) {
      if (q.k === 'omnibus') { Omnibus.avisa(g, q, piso); if (q.t >= AVISA_BUS) Omnibus.pon(g, q, piso, /^noche|lluvia|tormenta/.test(this.clima)); continue; }
      const fin = { sable: SUELTA + VUELO, bala: DISPARO + BALA, escombro: AVISO + CAIDA }[q.k], x = Math.round(q.x), l = this.donde(q), desde = { sable: SUELTA, bala: DISPARO, escombro: 0 }[q.k];
      if (q.t >= desde && q.t < fin) {                    // la marca en el piso: ahi cae
        const w = q.k === 'bala' ? 22 : 14, c = q.t & 4 ? '#ff5a3a' : '#ffe85a', k = entero((fin - q.t) / 6); g.fillStyle = 'rgba(22,16,30,.45)'; g.fillRect(x - w, piso - 2, w * 2, 5); g.fillStyle = c; g.fillRect(x - w, piso - 2, 5, 1); g.fillRect(x + w - 5, piso - 2, 5, 1); g.fillRect(x - w, piso + 2, 5, 1); g.fillRect(x + w - 5, piso + 2, 5, 1); g.fillRect(x - w, piso - 2, 1, 5); g.fillRect(x + w - 1, piso - 2, 1, 5);
        for (let i = 0; i < 3; i++) g.fillRect(x - 2 + i, piso - 12 - k + i, 5 - i * 2, 1);
      }
      if (q.k === 'sable') {
        if (l) { for (let i = 3; i > 0; i--) { const z = this.donde({ ...q, t: q.t - i * 2 }); if (z) { g.globalAlpha = .28 - i * .07; Sable.pon(g, z[0], piso + z[1], (q.t - i * 2) * .5); g.globalAlpha = 1; } } Sable.pon(g, l[0], piso + l[1], q.t * .5); }
        else if (q.t > fin && !(q.t > fin + 80 && q.t & 4)) { g.save(); g.beginPath(); g.rect(0, 0, W, piso + 1); g.clip(); Sable.pon(g, x, piso - 15 , 2.1 + Math.sin(q.t * 1.3) * Math.max(0, .12 - (q.t - fin) * .006)); g.restore(); }   // queda clavado y vibra
      } else if (q.k === 'bala') {
        if (l) { for (let i = 7; i > 0; i--) { const z = this.donde({ ...q, t: q.t - i * 2 }); if (z) { const r = 1 + (i >> 1); g.fillStyle = i < 3 ? '#ffb347' : i & 1 ? '#8d8a9a' : '#b9b4c4'; g.fillRect(Math.round(z[0]) - (r >> 1), Math.round(piso + z[1]) - (r >> 1), r, r); } } bola(g, l[0], piso + l[1], 5, '#16101e'); bola(g, l[0], piso + l[1], 4, '#3a3648'); g.fillStyle = '#b9b4c4'; g.fillRect(Math.round(l[0]) - 2, Math.round(piso + l[1]) - 3, 2, 2); }
        else if (q.t >= fin) { const k = q.t - fin, r = 10 + k * 1.3; for (const [i, c] of [[1, '#d8341e'], [.78, '#f5821f'], [.52, '#ffd84a'], [.26, '#fffbe0']]) { const a = r * i * (k > 10 ? 1 - (k - 10) / 11 : 1); if (k > 12 && i > .9) continue; for (const [dx, dy] of [[0, -14], [-11, -6], [11, -7]]) bola(g, x + dx, piso + dy - k * .5, a * (dx ? .7 : 1), c); } }
      } else if (l) cascote(g, l[0], piso + l[1], q.n);
    }
  }
});
function bola(g, x, y, r, c) { x = Math.round(x); y = Math.round(y); r = Math.round(r); g.fillStyle = c; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j + r * .6)); g.fillRect(x - w, y + j, w * 2 + 1, 1); } }
function cascote(g, x, y, n) {
  x = Math.round(x); y = Math.round(y); const [a, b, c] = [['#9088a4', '#6a6280', '#b8b0c8'], ['#a8684e', '#7c4640', '#cf8f6c'], ['#9088a4', '#584f70', '#b8b0c8']][n], F = [[[-10, -6, 18, 13], [-7, -9, 11, 16]], [[-9, -5, 19, 11], [-5, -8, 9, 15]], [[-8, -8, 15, 16], [-11, -3, 21, 8]]][n];
  g.fillStyle = '#16101e'; for (const [i, j, w, h] of F) g.fillRect(x + i - 1, y + j - 1, w + 2, h + 2); g.fillStyle = a; for (const [i, j, w, h] of F) g.fillRect(x + i, y + j, w, h);
  g.fillStyle = b; for (const [i, j, w, h] of F) { g.fillRect(x + i, y + j + h - 3, w, 3); g.fillRect(x + i + w - 2, y + j, 2, h); } g.fillStyle = c; for (const [i, j, w] of F) g.fillRect(x + i, y + j, w - 2, 1); g.fillStyle = '#96523c'; g.fillRect(x - 3, y - 14, 1, 6); g.fillRect(x + 3, y - 12, 1, 4);   // con los hierros asomando
}
const lienzoDe = f => { const L = new Lienzo(), c = document.createElement('canvas'); f(L); c.width = SW; c.height = SH; c.getContext('2d').putImageData(new ImageData(L.px, SW, SH), 0, 0); return c; };

const BRONCE = [[22, 28, 42], [40, 48, 64], [74, 82, 98]];   // los grises de la estatua
const Sable = {                                           // centro en el medio de la hoja; a = 0 apunta a la derecha
  c: new Map(), N: 24,
  cuadro(k) {
    if (this.c.has(k)) return this.c.get(k); const a = k / this.N * 6.283, P = (x, y) => { const q = giro(x, y, a); return [70 + q[0], 60 + q[1]]; }, ac = [BRONCE[1], BRONCE[2], [104, 112, 128]], oro = BRONCE, cu = BRONCE;   // del mismo material que la estatua
    const c = lienzoDe(L => { L.grupo([tramo(P(-10, 0), P(0, 1), 1.9, 1.9, (u) => u > .1 ? ac[0] : ac[2]), tramo(P(0, 1), P(11, -1), 1.9, 1.6, (u) => u > .1 ? ac[0] : ac[2]), tramo(P(11, -1), P(21, -5), 1.6, .6, (u) => u > .1 ? ac[0] : ac[2])]); L.grupo([tramo(P(-19, 0), P(-12, 0), 1.6, 1.6, () => cu), tramo(P(-11, -4), P(-11, 4), 1.1, 1.1, () => oro), tramo(P(-11, 4), P(-18, 4), .9, .9, () => oro), tramo(P(-20, 0), P(-19, 2), 1.3, 1.3, () => oro)]); });
    this.c.set(k, c); return c;
  },
  pon(g, x, y, a) { const k = (Math.round(a / 6.283 * this.N) % this.N + this.N) % this.N; g.drawImage(this.cuadro(k), Math.round(x) - 70, Math.round(y) - 60); }
};
const Artigas = {                                         // la estatua de la plaza levanta el brazo y revolea el sable
  c: new Map(),
  brazo(x, y) {
    const k = x + ',' + y; if (this.c.has(k)) return this.c.get(k); const H0 = [238, 120], D = [60 - 240, 60 - 110], br = BRONCE, p = (a, b) => [a + D[0], b + D[1]];
    const [co, ma] = articula(H0, [x, y], 11, 11, -1), c = lienzoDe(L => L.grupo([tramo(p(...H0), p(...co), 3.2, 2.8, () => br), tramo(p(...co), p(...ma), 2.8, 2.2, () => br), tramo(p(...ma), p(ma[0], ma[1] - 1), 2.6, 2.4, () => br)])); this.c.set(k, c); return c;
  },
  dibuja(g, m, j) {
    const q = j?.peligros.find(q => q.k === 'sable' && q.t < SUELTA + 44); if (!q || q.t < 0) return; const t = q.t, fila = (entero(m.t / 9) % 8) * H, im = m.img.frente;
    for (let y = 119; y < 137; y++) g.drawImage(im, 245, y + fila, 1, 1, 240, y, 5, 1); g.fillStyle = '#16101e'; g.fillRect(240, 121, 1, 16);   // tapa el brazo que cuelga con la pared de atras; el del gorro no se toca
    const A = [242, 133], B = [246, 99], C = [258, 113], mez2 = (a, b, k) => [Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k)], s = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
    const z = t < SUELTA - 8 ? mez2(A, B, s(t / 20)) : t < SUELTA + 4 ? mez2(B, C, s((t - SUELTA + 8) / 10)) : mez2(C, A, s((t - SUELTA - 14) / 26));
    if (t > 8 && t < SUELTA) Sable.pon(g, z[0] + (t < SUELTA - 8 ? -3 : 6), z[1] - 13, t < SUELTA - 8 ? -1.8 + Math.sin(t * .6) * .12 : -1.24 + (t - SUELTA + 8) * .09);
    g.drawImage(this.brazo(...z), 180, 50); if (t > 4 && t < SUELTA + 12) { g.fillStyle = t & 4 ? '#ffe85a' : '#ff5a3a'; g.fillRect(232, 110, 1, 1); g.fillRect(235, 110, 1, 1); }   // se le prenden los ojos
  }
};
const Canon = {                                           // dos cañones de campaña, uno a cada lado del porton
  c: new Map(), X: [48, 336], Y: 180,
  boca(s) { return [this.X[s] + (s ? -19 : 19), this.Y - 27]; },
  cuadro(a) {                                             // a: cuanto levanta el caño, en pasos
    if (this.c.has(a)) return this.c.get(a); const an = -(.25 + a * .12), P = (x, y) => { const q = giro(x, y, an); return [60 + q[0], 76 + q[1]]; }, fe = tonos('#5c6480'), oro = tonos('#d9a441'), ma = tonos('#4f7a4a'), ru = tonos('#8a5a3a');
    const c = lienzoDe(L => {
      L.grupo([tramo([60, 79], [36, 90], 2.4, 2, () => ma)]);
      L.grupo([tramo(P(-11, 0), P(26, 0), 6, 3.9, (u, v) => (v > .3 && v < .35) || (v > .66 && v < .7) ? oro : fe), tramo(P(26, 0), P(29, 0), 4.8, 4.8, () => oro), tramo(P(-17, 0), P(-15, 0), 2.2, 2.2, () => oro)]);
      L.grupo([{ caja: [47, 67, 73, 93], color(x, y) { const i = x - 60, j = y - 80, d = Math.hypot(i, j); if (d > 12.4) return null; if (d > 9) return ru[i + j < -6 ? 2 : i + j > 7 ? 0 : 1]; if (d < 3) return oro[i + j < 0 ? 2 : 1]; const q = Math.atan2(j, i) * 4 / Math.PI, e = Math.abs(q - Math.round(q)) * d * .785; return e < 1 ? ru[1] : null; } }]);
    }); this.c.set(a, c); return c;
  },
  dibuja(g, m, j) {
    for (const s of [0, 1]) {
      const q = j?.peligros.find(q => q.k === 'bala' && q.s === s && q.t >= 0), t = q ? q.t : -1, a = !q ? 0 : t < DISPARO ? Math.min(4, t >> 3) : Math.max(0, 4 - (t - DISPARO >> 4)), atras = t >= DISPARO && t < DISPARO + 14 ? Math.round(7 * (1 - (t - DISPARO) / 14)) : 0, x = this.X[s], d = s ? -1 : 1;
      g.fillStyle = 'rgba(22,16,30,.4)'; g.fillRect(x - 22, this.Y + 12, 44, 3); g.save(); g.translate(x - d * atras, this.Y); g.scale(d, 1); g.drawImage(this.cuadro(a), -60, -80); g.restore();
      if (t > 2 && t < DISPARO) { const k = 1 - t / DISPARO, mx = x - d * 11, my = this.Y - 9 - a; g.fillStyle = '#e6d3c4'; g.fillRect(Math.round(mx - (d > 0 ? 8 * k : 0)), my, Math.round(8 * k), 1); const fx = Math.round(mx - d * 8 * k); g.fillStyle = t & 2 ? '#ffe85a' : '#ff7a2e'; g.fillRect(fx - 1, my - 2, 3, 4); g.fillStyle = '#ffffff'; g.fillRect(fx, my - 1, 1, 2); if (t & 4) { g.fillStyle = '#ffd84a'; g.fillRect(fx - 3, my - 4, 1, 1); g.fillRect(fx + 3, my - 3, 1, 1); } }   // la mecha se va quemando
    }
  }
};
const Hotel = {                                           // cada etapa es un dibujo; al pasar de una a otra los pedazos de la anterior se vienen abajo
  FUEGO: [[], [], [], [[66, 92], [306, 124]], [[74, 104], [180, 96], [300, 138]], [[62, 138], [152, 116], [236, 150], [312, 148]]],
  dibuja(g, m, t, j) {
    const e = j ? j.etapa : 0, c = j ? j.caeT : 999, im = m.img.frente;
    if (!e && t % 420 > 396 && t & 4) { g.fillStyle = 'rgba(44,36,62,.75)'; g.fillRect(124, 102, 32, 10); }   // el cartel titila
    for (const [i, [x, y]] of this.FUEGO[e].entries()) { const w = 6 + i % 2 * 2; for (const [k, col] of [[1, '#d8341e'], [.66, '#f5821f'], [.34, '#ffd84a']]) { g.fillStyle = col; for (let q = -w; q <= w; q++) { const h = (1 - Math.abs(q) / (w + 1)) * 15 * k * (.75 + .35 * Math.sin(q * 1.7 + entero(t / 4) * 1.9 + i)); if (Math.abs(q) < w * k + 1 && h > 1) g.fillRect(x + q, Math.round(y - h), 1, Math.round(h)); } }
      for (let k = 0; k < 4; k++) { const z = (t + k * 31 + i * 13) % 124, r = 2 + (z >> 5); g.fillStyle = `rgba(70,58,92,${(.55 * (1 - z / 124)).toFixed(2)})`; g.fillRect(Math.round(x + Math.sin(z * .05 + k) * 5 + z * .12) - r, Math.round(y - 14 - z * .6) - r, r * 2, r * 2); } }
    if (!e || c > 190) return; const R = RUINAS[e - 1], fila = (e - 1) * H;
    for (let i = 0; i < R.length; i += 2) {
      const x = R[i], y = R[i + 1], n = i >> 1, k = c - (n * 37 % 19) - (186 - y) * .16; if (k <= 0) { g.drawImage(im, x, y + fila, 13, 9, x + (c & 2 ? 1 : 0), y, 13, 9); continue; }
      const z = y + .13 * k * k; if (z < 184) g.drawImage(im, x, y + fila, 13, 9, Math.round(x + (n % 5 - 2) * k * .09), Math.round(z), 13, 9);
    }
    const f = c < 30 ? c / 30 : Math.max(0, 1 - (c - 30) / 160);   // la polvareda
    for (let i = 0; i < 34; i++) { const x = 40 + i * 53 % 310, r = Math.round((5 + i % 5 * 2) * f + 2), y = 190 - (i * 29 % 46) * Math.min(1, c / 60) - c * .08; if (f < .04) continue; g.globalAlpha = f * .62; bola(g, x + Math.sin(i + c * .03) * 4, y, r, i % 3 ? '#8d7f9a' : '#b3a4b4'); } g.globalAlpha = 1;
  }
};
