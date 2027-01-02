// Los omnibus de la Terminal Guyunusa: pasan por la calle y hay que saltarlos (pedido del usuario; cubrirse no sirve).
// Los dibujos salen de las fotos que dejo el usuario, con los nombres cambiados.
const AVISA_BUS = 66, VEL_BUS = 7.5, MEDIO_BUS = 46, ALTO_BUS = 27;   // cuanto avisa antes de entrar, pixeles por cuadro, y la caja que choca: medio largo y alto (el salto llega a 62)
const LINEAS = [
  { nombre: 'KOPAY', texto: '#e8392c', borde: '#fff6e6', ejes: [19, 32, 83], x: 61, color(x, y) {
    if (y < 7 || (x > 87 && y < 21 + (107 - x) * .3)) return y < 4 ? '#4a4458' : '#2a2634';
    const o = ((x - 36) / 8) ** 2 + ((y - 24) / 7.5) ** 2; if (o < 1) return y % 3 ? '#a8c23a' : '#e0b92e'; if (o < 1.35) return '#4d3a2c';
    const k = x + y * 1.1; if ((k > 26 && k < 41) || (k > 96 && k < 110)) return k > 106 || k < 30 ? '#8f1b2a' : '#c4262f'; if (k > 44 && k < 47) return '#b9b4c4'; if (y > 30) return '#a81f2c'; return y > 28 ? '#cfc9d4' : '#f4f1f0'; } },
  { nombre: 'NOSAR', texto: '#1c7a41', borde: '#ffffff', ejes: [23, 82], x: 55, color(x, y) {
    if (x > 99 && y > 21) return y > 28 ? '#9a98a8' : '#c8c6d2'; const k = x + y * .75; if (y < 18 && k > 26) return y < 3 ? '#ffffff' : '#eceaf0';
    if (k < 28) return '#1f6b3c'; if (k < 34) return '#4fa83f'; if (k < 40) return '#f0c62e'; if (k < 43) return '#ec8f2c'; return y > 30 ? '#1f6b3c' : y > 28 ? '#4fa83f' : y > 26 ? '#f0c62e' : '#f6f4f4'; } },
  { nombre: 'AGENCIA', texto: '#1d7a46', borde: '#ffffff', ejes: [20, 33, 82], x: 47, color(x, y) {
    const k = x - y * .35; if (k > 75 && (y < 7 || x > 91)) return y < 4 || k > 91 ? '#2c9a5c' : '#1d7a46'; if (k > 73 && k < 76 && y > 5) return '#c8c6d2';
    if (y > 29 && y < 33 && x > 40 && x < 74) return x < 50 ? '#2f5fa8' : x > 51 && x < 62 ? '#2f8f4f' : x > 63 ? '#cf3a34' : '#f6f4f4'; return y > 32 ? '#b9b4c4' : y < 4 ? '#ffffff' : '#f2f0f2'; } },
];
const Omnibus = {
  c: new Map(), L: 114, H: 46,
  x(q) { const k = (q.t - AVISA_BUS) * VEL_BUS; return q.s > 0 ? -70 + k : W + 70 - k; },
  cuadro(n, s, rueda) {                                   // el dibujo mira a la derecha; para el otro lado se da vuelta, menos las letras
    const k = n + ',' + s + ',' + rueda; if (this.c.has(k)) return this.c.get(k); const c = document.createElement('canvas'), B = LINEAS[n], L = this.L; c.width = L; c.height = this.H; const g = c.getContext('2d');
    g.save(); if (s < 0) { g.translate(L, 0); g.scale(-1, 1); } const r = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(x, y, w, h); };
    const punta = y => 108 - (y < 16 ? Math.round((16 - y) ** 1.35 * .28) : y > 32 ? 1 : 0), cola = y => y < 2 ? 4 : y < 5 ? 3 : 2;
    for (let y = -1; y <= 35; y++) { const z = Math.max(0, Math.min(34, y)); r(cola(z) - 1, y + 2, punta(z) - cola(z) + 2, 1, '#16101e'); }
    for (let y = 0; y < 35; y++) for (let x = cola(y); x < punta(y); x++) r(x, y + 2, 1, 1, B.color(x, y));
    for (let x = 7; x < 92; x++) for (let y = 7; y < 17; y++) { const junta = (x - 7) % 14 === 13; r(x, y + 2, 1, 1, junta ? '#16101e' : y < 9 ? '#1e1a2c' : (x + y) % 14 < 3 ? '#5b7690' : (x + y) % 14 < 5 ? '#46587a' : '#2c3048'); }   // ventanillas con reflejo
    for (let y = 6; y < 22; y++) for (let x = 95; x < punta(y) - 1; x++) r(x, y + 2, 1, 1, x === 95 ? '#16101e' : x + y > 120 ? '#8fc0da' : x + y > 113 ? '#5f8fb4' : '#34456a');   // parabrisas
    r(91, 20, 4, 16, '#16101e'); r(92, 21, 2, 14, '#3a4666');                                                                              // puerta
    r(103, 27, 5, 4, '#16101e'); r(104, 28, 4, 2, '#fff2b0'); r(2, 25, 2, 5, '#ff4a3a'); r(4, 36, 103, 1, '#3a3446'); r(97, 8, 9, 2, '#16101e'); r(98, 8, 7, 1, '#ffb84a');   // luces y el cartel del destino
    r(106, 5, 4, 2, '#16101e'); r(109, 6, 3, 9, '#16101e'); r(110, 8, 1, 6, '#b9b4c4');                                                                            // espejo
    for (const x of B.ejes) { bola(g, x, 37, 6, '#16101e'); bola(g, x, 37, 4, '#8d8a9a'); bola(g, x, 37, 2, '#d8d4de'); for (let i = 0; i < 4; i++) { const a = i * 1.571 + rueda * .52; r(Math.round(x + Math.cos(a) * 3), Math.round(37 + Math.sin(a) * 3), 1, 1, '#3a3446'); } }
    g.restore(); letra(g, B.nombre, s > 0 ? B.x : L - B.x, 23, { f: 'g', al: .5, c: B.texto, b: B.borde }); this.c.set(k, c); return c;
  },
  pon(g, q, piso, luces) {
    const x = Math.round(q.x), s = q.s, y = piso - 42 + (q.t % 10 < 5 ? 0 : 1), punta = x + s * 52;
    if (luces) for (let i = 0; i < 70; i += 2) { const w = 3 + i * .17; g.fillStyle = `rgba(255,236,160,${(.3 * (1 - i / 70)).toFixed(3)})`; g.fillRect(s > 0 ? punta + i : punta - i - 2, Math.round(y + 29 - w * .6 + i * .07), 2, Math.round(w)); }
    g.fillStyle = 'rgba(22,16,30,.45)'; g.fillRect(x - 54, piso - 1, 108, 4);
    for (let i = 0; i < 5; i++) { const k = (q.t * 2 + i * 9) % 45; g.fillStyle = `rgba(150,140,160,${(.5 - k / 90).toFixed(2)})`; const r = 2 + (k >> 3); g.fillRect(Math.round(x - s * (56 + k)) - r, Math.round(piso - 7 - k * .25) - r, r * 2, r * 2); }   // el humo del caño
    g.drawImage(this.cuadro(q.n, s, (q.t >> 1) % 3), x - 57, y);
  },
  avisa(g, q, piso) {                                     // de que lado viene
    if (q.t < 0 || q.t >= AVISA_BUS + 6) return; const s = q.s, x = s > 0 ? 24 : W - 24, on = q.t % 12 < 7, y = piso - 74;
    g.fillStyle = `rgba(255,240,170,${(.10 + q.t / AVISA_BUS * .3).toFixed(2)})`; for (let i = 0; i < 4; i++) { const w = 46 - i * 10; g.fillRect(s > 0 ? 0 : W - w, piso - 30 + i * 3, w, 24 - i * 6); }
    for (let j = 0; j < 19; j++) { const w = j + 1; g.fillStyle = '#16101e'; g.fillRect(x - w - 1, y + j - 1, w * 2 + 2, 3); } for (let j = 2; j < 18; j++) { g.fillStyle = on ? '#ffd23f' : '#ff6a3a'; g.fillRect(x - j + 1, y + j, j * 2 - 2, 1); }
    g.fillStyle = '#16101e'; g.fillRect(x - 1, y + 6, 2, 6); g.fillRect(x - 1, y + 14, 2, 2);
    letra(g, '¡SALTÁ!', s > 0 ? 6 : W - 6, y + 24, { f: 'g', al: s > 0 ? 0 : 1, c: on ? '#ffd23f' : '#ffffff' });
  }
};
ATAQUES.omnibus = { ini: 0, act: 0, poder: 1, sincubre: 1, dano: 11, emp: 4.2, tumba: 5, caja: [0, -50, 0, -40] };
Object.assign(Pelea.prototype, {
  mandaBus() { const s = elige([1, -1]), n = entero(azar(0, 3)); this.peligros.push({ k: 'omnibus', x: -999, t: 0, s, n }); if (dado() < .3) this.peligros.push({ k: 'omnibus', x: -999, t: -100, s: -s, n: (n + 1) % 3 }); this.proxP = entero(azar(340, 540)); },
  pasoBus(q, vivo) {
    if (q.t === 2) Sonido.suena('bocina'); if (q.t === AVISA_BUS - 6) Sonido.suena('motor'); if (q.t < AVISA_BUS) return; q.x = Omnibus.x(q); this.sacude = Math.max(this.sacude, 1.5);
    if (vivo) this.P.forEach((p, i) => { const c = p.cuerpo(); if (!q['dio' + i] && c && choca([q.x - MEDIO_BUS, -ALTO_BUS, q.x + MEDIO_BUS, 0], c)) { q['dio' + i] = 1; this.pega(q, p, p.x - q.s * 10, Math.min(-20, p.y - 20)); } });
    if (q.s > 0 ? q.x > W + 140 : q.x < -140) q.fin = 1;
  },
});
// La maquina: lo ve venir y salta. Devuelve los botones, o nada si no hay ninguno cerca
function saltaBus(yo, J, D) {
  const I = yo.ia, B = J.peligros.find(q => { if (q.k !== 'omnibus' || q.t < AVISA_BUS) return false; const f = (yo.x - q.x) * q.s - MEDIO_BUS - 11; return f < 170 && f > -126; }); if (!B) { I.vioB = 0; return null; }
  if (!I.vioB) { I.vioB = 1; I.brinca = dado() < [.62, .84, .96][D]; } if (!I.brinca) return null;
  const f = (yo.x - B.x) * B.s - MEDIO_BUS - 11; return f < 120 ? { ...VACIO, arr: +(f < 84 && f > 24) } : null;
}
