// Armas: caen del cielo, quedan quietas en el piso y se agarran con el boton ARMA (pedido del usuario: que no salten como los boosters y que no saquen mucho).
// Las de cerca duran hasta que termina el round; las de lejos desaparecen al usarlas una vez.
// Tres botones (pedido del usuario): uno agarra y tira, otro usa y otro cambia la que tenes por la que hay en el piso.
// porta: donde van las manos mientras se la lleva, para que el arma se vea
const ARMAS = {
  palo: { nombre: 'PALO', dato: 'Llega más lejos', usa: 'palazo', cerca: 1, idle: -1, largo: 10, porta: { n: [16, 8], f: [5, 15] } },
  cuchillo: { nombre: 'CUCHILLO', dato: 'Pega más fuerte', usa: 'cuchillada', cerca: 1, idle: -.3, largo: 8, porta: { n: [20, 8], f: [6, 11] } },
  botella: { nombre: 'BOTELLA', dato: 'Se tira y revienta', usa: 'botellazo', idle: -1.25, largo: 9, porta: { n: [18, 7], f: [5, 13] } },
  honda: { nombre: 'HONDA', dato: 'Una piedra, de lejos', usa: 'hondazo', idle: .12, largo: 0, porta: { n: [21, 5], f: [7, 12] } },
  glock: { nombre: 'GLOCK', dato: 'Tres tiros seguidos', usa: 'glockazo', idle: -.12, largo: 6, punta: [18, -4], porta: { n: [23, 5], f: [7, 12] } },
  escopeta: { nombre: 'ESCOPETA', dato: 'Tres tiros a la vez', usa: 'escopetazo', idle: -.28, largo: 7, punta: [33, -2], porta: { n: [10, 11], f: [22, 7] } },
};
// tiro: no pega con el cuerpo, sale algo volando. queda: el arma que se sigue viendo en la mano mientras termina el movimiento
Object.assign(ATAQUES, {
  palazo: { ini: 8, act: 5, dano: 6, emp: 2.3, atur: 19, caja: [8, -74, 64, -36], suena: 'palo' },
  cuchillada: { ini: 7, act: 4, dano: 9, emp: 1.7, atur: 19, caja: [8, -66, 46, -40], suena: 'corta' },
  botellazo: { ini: 10, act: 1, tiro: 1, hace: 'arroja', dano: 8, emp: 2, atur: 22, caja: [0, -60, 0, -40] },
  hondazo: { ini: 14, act: 1, tiro: 1, hace: 'hondea', queda: 'honda', dano: 7, emp: 2, atur: 20, caja: [0, -60, 0, -40] },
  glockazo: { ini: 9, act: 1, tiro: 1, hace: 'gatilla', queda: 'glock', dano: 3, emp: 1.1, atur: 17, caja: [0, -60, 0, -40] },
  escopetazo: { ini: 12, act: 1, tiro: 1, hace: 'escopetea', queda: 'escopeta', dano: 4, emp: 3, atur: 20, caja: [0, -60, 0, -40] },
});
const ALCANZA = 26, EN_PISO_MAX = 2;                      // a cuanto se agarra y cuantas puede haber tiradas antes de que deje de caer otra

Object.assign(Peleador.prototype, {
  manejaArma(que, J) {                                    // que: usa, agarra o cambia. true si hizo algo
    const q = J.armaCerca(this), mia = this.arma;
    if (que === 'usa') { if (!mia) return false; this.corre = 0; const A = ATAQUES[ARMAS[mia].usa]; this.ataca(ARMAS[mia].usa); if (A.suena) Sonido.suena(A.suena); return true; }
    const toma = que === 'cambia' ? mia && q : !mia && q; if (!toma && !(que === 'agarra' && mia)) return false;
    if (toma) { J.armas = J.armas.filter(o => o !== q); this.arma = q.k; J.textos.push({ x: this.x, y: -92, t: 50, s: ARMAS[q.k].nombre, c: '#ffd23f' }); J.chispa(q.x, -4, '#ffe98a', 6); Sonido.suena('agarraarma'); } else { this.arma = null; Sonido.suena('vuelve'); }
    if (mia) J.armas.push({ k: mia, x: this.x, y: -24, vy: -1.5, t: 0 });
    return true;
  },
});
// va con defineProperty: Object.assign copiaria el valor de ahora (vacio) y el arma no se veria nunca en la pelea
Object.defineProperty(Peleador.prototype, 'enMano', { get() { return this.arma || (this.atq && ATAQUES[this.atq].queda) || ''; } });
Object.assign(Pelea.prototype, {
  armaCerca(p) { let m = null, d = ALCANZA; for (const q of this.armas) { const z = Math.abs(q.x - p.x); if (q.y === 0 && z < d) { d = z; m = q; } } return m; },
  pasoArmas(vivo) {
    if (vivo && this.conArmas && --this.proxA <= 0) { if (this.armas.length < EN_PISO_MAX) { this.armas.push({ k: elige(Object.keys(ARMAS)), x: entero(azar(40, W - 40)), y: -225, vy: 1, t: 0, cae: 1 }); Sonido.suena('aparece'); } this.proxA = entero(azar(400, 640)); }
    for (const q of this.armas) { q.t++; if (q.y < 0) { q.vy = Math.min(3.4, q.vy + .12); q.y += q.vy; if (q.y >= 0) { q.y = 0; q.cae = 0; Sonido.suena('caearma'); this.polvo(q.x, 4); } } }
  },
  /* lo que sale volando */
  alto(p) { const h = p.p.alto; return h ? Math.min(-46, Math.round(-59 + (80 - h) * .9)) : -59; },               // los enanos tiran de mas abajo
  dispara(p, n, lejos, o) {                               // lejos: a cuanto del cuerpo esta la punta; si el rival esta pegado, sale antes para no aparecer atras de el
    const el = this.P[0] === p ? this.P[1] : this.P[0], hay = (el.x - p.x) * p.d; this.tiros.push({ de: p, n, arma: 1, x: p.x + p.d * (hay > 0 ? Math.min(lejos, Math.max(0, hay - 14)) : lejos), y: this.alto(p), vy: 0, g: 0, d: p.d, v: 9, espera: 0, t: 0, ...o });
  },
  arroja(p) { p.arma = null; Sonido.suena('tirasable'); this.dispara(p, 'botellazo', 24, { y: this.alto(p) - 4, v: 4.7, vy: -2, g: .15 }); },
  hondea(p) { p.arma = null; Sonido.suena('honda'); this.dispara(p, 'hondazo', 32, { v: 7, vy: -.35, g: .02 }); },
  gatilla(p) { p.arma = null; for (let i = 0; i < 3; i++) this.dispara(p, 'glockazo', 40, { espera: i * 8 }); Sonido.suena('tiro'); this.sacude = 2; },
  escopetea(p) { p.arma = null; p.vx = -p.d * 1.8; for (const k of [-1, 0, 1]) this.dispara(p, 'escopetazo', 46, { vy: k * .7, v: 8.5 }); Sonido.suena('escopetazo'); this.sacude = 7; },
  pasoProyectil(q) {
    const el = this.P[0] === q.de ? this.P[1] : this.P[0], bot = q.n === 'botellazo';
    if (q.espera > 0) { if (q.de.atq !== q.n) { q.fin = 1; return; } if (--q.espera > 0) return; Sonido.suena('tiro'); this.sacude = Math.max(this.sacude, 2); }   // si le pegan, no salen los tiros que faltaban
    q.t++; q.x += q.d * q.v; q.vy += q.g; q.y += q.vy; const c = el.cuerpo(), r = bot ? 7 : 3;
    if (c && choca([q.x - r - 2, q.y - r, q.x + r + 2, q.y + r], c)) { el.recibe(q.n, q.de, this, el.x - q.d * 8, q.y, q.d); q.fin = 1; if (bot) this.rompe(q); return; }
    if (q.y > -3) { q.fin = 1; if (bot) { q.y = -4; this.rompe(q); } else this.polvo(q.x, 2); } else if (q.x < -30 || q.x > W + 30) q.fin = 1;
  },
  rompe(q) { Sonido.suena('vidrio'); this.chispa(q.x, q.y, '#6fcf7a', 18, 1); },
  dibujaArmas(g, piso) {
    for (const q of this.armas) {
      const x = Math.round(q.x), y = Math.round(piso + q.y); g.fillStyle = 'rgba(22,16,30,.4)'; g.fillRect(x - 12, piso, 24, 2);
      if (q.cae) { g.fillStyle = q.t & 4 ? '#ffffff' : '#ffd23f'; for (let i = 0; i < 3; i++) g.fillRect(x - 2 + i, piso - 10 + i, 5 - i * 2, 1); g.fillStyle = 'rgba(255,255,255,.35)'; for (const i of [-6, 0, 6]) g.fillRect(x + i, y - 22, 1, 10); }   // la flechita marca donde cae
      ponArma(g, q.k, x, y - 4); if (!q.y && q.t % 80 < 12) { const a = x - 8 + (q.t % 80); g.fillStyle = '#ffffff'; g.fillRect(a - 2, y - 7, 5, 1); g.fillRect(a, y - 9, 1, 5); }
    }
    if (this.fase !== 'pelea' || P !== pPelea) return;
    for (const p of this.P) {                             // con que tecla se agarra o se cambia, arriba del arma
      if (p.maq || (pPelea.red && p.lado !== pPelea.red.yo)) continue; const q = this.armaCerca(p); if (!q) continue;
      const i = modo === 2 ? p.lado : 0, J = joysticks(), k = p.arma ? 'cambia' : 'agarra', s = tactil ? (p.arma ? 'CAMBIAR' : 'AGARRAR') : (J.length && modo === 1 ? nomBoton(J[0], memoria.botones[0][k]) : nomTecla(memoria.teclas[i][k])) + (p.arma ? ' cambiar' : ' agarrar');
      letra(g, s, q.x, piso - 24 + (this.m.t & 16 ? 1 : 0), { al: .5, c: '#ffd23f' });
    }
  },
  dibujaFogonazos(g, piso) {                              // el fuego en la punta del caño, el humo y las vainas
    for (const p of this.P) {
      const gl = p.atq === 'glockazo', es = p.atq === 'escopetazo'; if (!gl && !es) continue; const A = ATAQUES[p.atq], k = p.t - A.ini, n = gl ? Math.min(2, Math.floor(k / 8)) : 0, f = k - n * 8; if (k < 0) continue;
      const d = p.d, [px, py] = p.hoja.cuadro(p.anim, p.t, p.gesto, p.enMano).punta || [45, this.alto(p) - p.y - 3]; let x = Math.round(p.x + d * px), y = Math.round(piso + p.y + py); const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(d > 0 ? x + a : x - a - w, y + b, w, h); };
      if (f < 5) { const z = (es ? 1.7 : 1) * (1 - f * .13); for (const [q, c] of [[1, '#f5821f'], [.7, '#ffd84a'], [.38, '#fffbe0']]) { for (let i = 0; i < 20 * z * q; i++) { const h = Math.max(1, Math.round(Math.sin((i + 2) / (20 * z * q + 3) * 3.14) * 6 * z * q)); r(i, -h, 1, h * 2, c); } for (const s of [-1, 1]) for (let i = 0; i < 9 * z * q; i++) r(Math.round(i * .8), Math.round(s * i * .9) - 1, 2, 2, c); } }
      if (k < (gl ? 30 : 34)) for (let i = 0; i < (es ? 7 : 3); i++) { const z = k * .5 + i * 3, w = 2 + (k >> 3) + i % 2; g.globalAlpha = Math.max(0, .5 - k * .014); r(Math.round(4 + i * 5 + k * .3), Math.round(-z - i), w, w, '#d8d4e0'); g.globalAlpha = 1; }
      x = Math.round(p.x + d * 45); y = Math.round(piso + this.alto(p) - 3); const vaina = (v, c, w) => { if (v >= 0 && v < 22) r(Math.round(-16 - v * 1.5), Math.round(-6 - v * 2.6 + v * v * .19), w, 2, c); }; if (gl) for (let i = 0; i < 3; i++) vaina(k - i * 8, '#ffd23f', 3); else vaina(k - 14, '#e0524a', 5);
    }
  },
  dibujaProyectil(g, q, piso) {
    if (q.espera > 0) return; const x = Math.round(q.x), y = Math.round(piso + q.y), r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(q.d > 0 ? x + a : x - a - w, y + b, w, h); };
    if (q.n === 'botellazo') ponArma(g, 'botella', x, y, q.d * q.t * .42);
    else if (q.n === 'hondazo') { for (let i = 1; i < 4; i++) r(-i * 7, 0, 4, 1, 'rgba(255,255,255,' + (.6 - i * .15) + ')'); bola(g, x, y, 3, '#16101e'); bola(g, x, y, 2, '#a8a2b4'); r(-1, -1, 1, 1, '#ffffff'); }
    else { r(-16, 0, 12, 1, 'rgba(255,216,74,.5)'); r(-5, -2, 9, 4, '#16101e'); r(-4, -1, 7, 2, '#ffb347'); r(0, -1, 3, 2, '#fffbe0'); }
  },
});

/* dibujo: cada arma apunta a la derecha y el origen es donde va la mano */
function formasArma(k, E, bomba = 0, tensa = false) {     // bomba: cuanto se corre la corredera de la escopeta; tensa: la honda estirada dibuja la goma aparte
  const z = k === 'palo' ? 1 : 1.25, P = (x, y) => E(x * z, y * z), tr = (a, b, ra, rb, c) => tramo(a, b, ra * z, rb * z, c), ma = tonos('#a9713c'), os = tonos('#5a3d33'), ac = tonos('#c6cedb'), fe = tonos('#68708c'), ve = tonos('#3f9a55'), pal = tonos('#f0e9da'), go = tonos('#e0524a');
  switch (k) {
    case 'palo': return [[tr(P(-8, 0), P(24, 0), 2, 3.1, (u, v) => (v * 9 | 0) % 4 === 3 ? ma[0] : ma)]];
    case 'cuchillo': return [[tr(P(4, 0), P(14, 0), 2.5, 2.4, u => u > .3 ? ac[0] : ac[2]), tr(P(14, 0), P(19, -1), 2.4, .6, u => u > .3 ? ac[0] : ac[2])], [tr(P(-4, 0), P(2, 0), 1.9, 1.9, () => os), tr(P(3, -3), P(3, 3), 1, 1, () => fe)]];
    case 'botella': return [[tr(P(-2, 0), P(4, 0), 1.6, 1.7, () => ve), tr(P(4, 0), P(7, 0), 1.7, 3.8, () => ve), tr(P(7, 0), P(17, 0), 3.8, 3.8, (u, v) => v > .25 && v < .75 ? pal : ve)]];
    case 'honda': return [[tr(P(0, 6), P(0, -5), 1.9, 1.8, () => ma), tr(P(0, -5), P(-6, -12), 1.7, 1.5, () => ma), tr(P(0, -5), P(6, -12), 1.7, 1.5, () => ma)], ...(tensa ? [] : [[tr(P(-6, -12), P(-1, -6), .8, .8, () => go), tr(P(6, -12), P(-1, -6), .8, .8, () => go)]])];
    case 'glock': return [[tr(P(0, 0), P(-2, 6), 2.1, 2.3, () => os), tr(P(-2, -3), P(13, -3), 2.5, 2.3, (u, v) => u < -.1 ? fe[2] : v > .93 ? [22, 16, 30] : fe[1])]];
    case 'escopeta': return [[tr(P(-4, 0), P(-13, 4), 1.9, 3, () => ma), tr(P(-4, -1), P(3, -1), 2.4, 2.2, () => fe), tr(P(3, -2), P(25, -2), 1.6, 1.6, u => u < 0 ? fe[2] : fe[1])], [tr(P(9 + bomba, 1), P(17 + bomba, 1), 1.9, 1.9, () => ma)]];
  }
  return [];
}
// el arma en chiquito para el tablero, recortada y centrada; sin usar va apagada, casi gris
const iconos = new Map();
function iconoArma(g, k, x, y, viva) {
  const c = k + viva; if (!iconos.has(c)) {
    const o = document.createElement('canvas'); o.width = 140; o.height = 120; const h = o.getContext('2d', { willReadFrequently: true }); ponArma(h, k, 70, 60, k === 'honda' ? 1.57 : 0); const I = h.getImageData(0, 0, 140, 120), d = I.data; let a = 140, b = 120, e = 0, f = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const u = i / 4 % 140, v = i / 560 | 0; a = Math.min(a, u); e = Math.max(e, u); b = Math.min(b, v); f = Math.max(f, v); const m = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; for (let j = 0; j < 3; j++) d[i + j] = viva ? m + (d[i + j] - m) * 1.5 + 8 : (m + (d[i + j] - m) * .25) * .72; }
    h.putImageData(I, 0, 0); iconos.set(c, [o, a, b, e - a + 1, f - b + 1]);
  }
  const [o, a, b, w, h] = iconos.get(c), z = Math.min(1, 36 / w, 13 / h); g.drawImage(o, a, b, w, h, x - w * z / 2, y - h * z / 2, w * z, h * z);
}
const armasListas = new Map();
function ponArma(g, k, x, y, a = 0) {                     // suelta, en el piso o volando; centrada
  const n = (Math.round(a / 6.283 * 16) % 16 + 16) % 16, c = k + n; if (!armasListas.has(c)) armasListas.set(c, lienzoDe(L => formasArma(k, (i, j) => { const q = giro(i - ARMAS[k].largo, j, n / 16 * 6.283); return [70 + q[0], 60 + q[1]]; }).forEach(f => L.grupo(f))));
  g.drawImage(armasListas.get(c), Math.round(x) - 70, Math.round(y) - 60);
}
