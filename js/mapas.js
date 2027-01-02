// Los mapas: capas de arte/mapas (salen de herramientas/mapas.py) mas lo que se mueve solo.
// Para sumar uno: imagen en herramientas/origen, un bloque en mapas.py y un bloque aca.
const W = 384, H = 216;
let dado = Math.random;                                   // online se cambia por uno con semilla, para que a los dos les salga lo mismo
const azar = (a, b) => a + dado() * (b - a), entero = Math.floor, elige = L => L[entero(dado() * L.length)];
const imagen = f => { const i = new Image(); i.src = 'arte/' + f; return i; };

/* cosas vivas */
class Paloma {
  constructor(m) { this.m = m; this.posa(); this.x = azar(20, W - 20); this.y = this.suelo; this.e = 'piso'; }
  posa() { this.suelo = azar(...this.m.palomas); this.d = Math.random() < .5 ? 1 : -1; this.t = entero(azar(0, 90)); }
  paso(susto) {
    this.t++;
    if (this.e === 'piso') {
      if (this.t % 90 < 30) this.x += this.d * .25; if (this.t % 90 === 0) this.d = elige([-1, 1]);
      if (susto.some(s => Math.abs(s - this.x) < 34)) { this.e = 'vuelo'; this.t = 0; this.d = Math.random() < .5 ? 1 : -1; this.vy = -azar(1.4, 2.2); }
    } else if (this.e === 'vuelo') { this.x += this.d * 1.7; this.y += this.vy; if (this.y < -20 || this.x < -20 || this.x > W + 20) { this.e = 'lejos'; this.t = -entero(azar(200, 600)); } }
    else if (this.t > 0) { this.posa(); this.e = 'baja'; this.x = this.d > 0 ? -12 : W + 12; this.y = this.suelo - 110; }
    else if (this.e === 'lejos') return;
    if (this.e === 'baja') { this.x += this.d * 1.2; this.y += 1; if (this.y >= this.suelo) { this.y = this.suelo; this.e = 'piso'; this.t = 1; } }
  }
  dibuja(g) {
    if (this.e === 'lejos') return; const x = entero(this.x), y = entero(this.y), d = this.d, p = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(d > 0 ? x + a : x - a - w, y + b, w, h); };
    if (this.e === 'piso') { const c = this.t % 90 > 45 && this.t % 14 < 7 ? 2 : 0; p(-4, -5, 7, 4, '#16101e'); p(-3, -5, 5, 3, '#8d8fa6'); p(-3, -4, 3, 1, '#5d5f7a'); p(2, -7 + c, 3, 3, '#16101e'); p(2, -7 + c, 2, 2, '#4f7d78'); p(5, -6 + c, 1, 1, '#e0a040'); p(-1, -1, 1, 1, '#d2544a'); p(1, -1, 1, 1, '#d2544a'); }
    else { const a = this.t % 8 < 4; p(-4, -3, 8, 3, '#16101e'); p(-3, -3, 6, 2, '#8d8fa6'); p(4, -3, 1, 1, '#e0a040'); p(-1, a ? -8 : -1, 3, 5, '#16101e'); p(0, a ? -7 : 0, 1, 4, '#c9cad8'); }
  }
}
class Hojita {
  constructor(m) { this.m = m; this.nace(); this.y = azar(0, H); }
  nace() { this.x = azar(...this.m.hojas); this.y = azar(20, 60); this.f = azar(0, 6); this.c = elige(this.m.colorHoja); }
  paso() { this.y += .42; this.f += .06; this.x += Math.sin(this.f) * .5 + .15; if (this.y > H) this.nace(); }
  dibuja(g) { g.fillStyle = this.c; const a = Math.sin(this.f) > 0; g.fillRect(entero(this.x), entero(this.y), a ? 2 : 1, a ? 1 : 2); }
}
class Auto {
  constructor(m, i) { this.m = m; this.x = -80; this.esp = 60 + i * 260; this.arma(); }
  arma() { this.d = Math.random() < .5 ? 1 : -1; this.v = azar(.9, 1.7); this.c = elige(['#c9343a', '#e9e6e0', '#3f7fd0', '#e08a2e', '#2f8f5b', '#6a6878']); this.camioneta = Math.random() < .4; this.x = this.d > 0 ? -44 : W + 44; }
  paso() { if (this.esp > 0) { this.esp--; return; } this.x += this.d * this.v; if (this.x < -50 || this.x > W + 50) { this.arma(); this.esp = entero(azar(90, 420)); } }
  dibuja(g) {
    if (this.esp > 0) return; const [a0, y, a1] = this.m.autos, x = entero(this.x), T = tonos(this.c), css = c => `rgb(${c.map(entero)})`;
    g.save(); g.beginPath(); g.rect(0, 0, a0, H); g.rect(a1, 0, W - a1, H); g.clip(); g.translate(x, y + (entero(x / 9) & 1 ? 0 : 0)); if (this.d < 0) g.scale(-1, 1);
    const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(a, b, w, h); };
    r(-17, -10, 34, 8, '#16101e'); r(this.camioneta ? -3 : -11, -16, this.camioneta ? 14 : 20, 7, '#16101e');
    r(-16, -9, 32, 6, css(T[1])); r(-16, -9, 32, 1, css(T[2])); r(-16, -5, 32, 2, css(T[0]));
    if (this.camioneta) { r(-2, -15, 12, 6, css(T[1])); r(3, -14, 6, 4, '#9fd0e6'); } else { r(-10, -15, 18, 6, css(T[1])); r(-8, -14, 7, 4, '#9fd0e6'); r(1, -14, 6, 4, '#9fd0e6'); }
    r(14, -8, 2, 2, '#ffe9a0'); r(-16, -8, 1, 2, '#ff5a4a');
    for (const q of [-10, 10]) { r(q - 3, -5, 6, 5, '#16101e'); r(q - 1, -4, 2, 2, (x & 2) ? '#b9b4c4' : '#8d8a9a'); }
    g.restore();
  }
}
class Bicho {                                            // los animales pintados en el muro de Talice cobran vida
  constructor(m, c) { this.m = m; this.c = c; this.t = -entero(azar(60, 500)); }
  paso() { if (++this.t > 60) this.t = -entero(azar(160, 700)); }
  dibuja(g) { const [x, y, w, h] = this.c, corte = Math.round(h * .45), s = this.t > 0 ? entero(Math.abs(Math.sin(this.t / 60 * Math.PI * 3)) * 5) : 0, cab = s === 0 && (this.t & 63) < 12 ? 1 : 0; g.drawImage(this.m.img.bichos, x, y, w, corte, x, y - s + cab, w, corte); g.drawImage(this.m.img.bichos, x, y + corte, w, h - corte, x, y + corte - s, w, h - corte); }
}
class Pato {                                              // nadan en el estanque y cada tanto meten la cabeza en el agua
  constructor(m, y, i) { this.y = y; this.x = azar(30, W - 30); this.d = i & 1 ? 1 : -1; this.t = entero(azar(0, 400)); this.c = i % 3 === 1 ? ['#e8e4dc', '#b9b4c4', '#e8e4dc'] : ['#8a6a4a', '#5c4636', i % 3 ? '#8a6a4a' : '#2f7a4f']; }
  paso() { this.t++; const come = this.t % 420 > 350; if (!come) this.x += this.d * .16; if (this.x < 12) this.d = 1; else if (this.x > W - 12) this.d = -1; else if (this.t % 700 === 0 && Math.random() < .5) this.d *= -1; }
  dibuja(g) {
    const x = entero(this.x), y = this.y + (this.t % 80 < 40 ? 0 : 1), d = this.d, [a, b, c] = this.c, p = (i, j, w, h, q) => { g.fillStyle = q; g.fillRect(d > 0 ? x + i : x - i - w, y + j, w, h); };
    p(-12 - (this.t >> 3) % 4, 1, 5, 1, 'rgba(214,200,220,.5)'); p(-9, 3, 16, 1, 'rgba(214,200,220,.35)');
    p(-7, -5, 13, 6, '#16101e'); p(-8, -6, 3, 3, '#16101e'); p(-6, -4, 11, 4, a); p(-7, -5, 2, 1, a); p(-4, -3, 6, 2, b);
    if (this.t % 420 > 350) { p(4, -4, 5, 5, '#16101e'); p(5, -3, 3, 4, c); } else { p(3, -11, 6, 8, '#16101e'); p(4, -10, 4, 7, c); p(8, -8, 4, 3, '#16101e'); p(8, -8, 3, 2, '#e8a23a'); p(6, -9, 1, 1, '#16101e'); }
  }
}

function relojes(g) { const h = new Date(), m = h.getMinutes() / 60, H12 = (h.getHours() % 12 + m) / 12;  // los relojes dan la hora de verdad
      for (const [x, y] of [[132, 70], [232, 70]]) { g.fillStyle = '#e4ecf4'; g.fillRect(x - 3, y - 3, 7, 7); g.fillStyle = '#16101e'; for (const [a, l] of [[m, 3], [H12, 2]]) for (let i = 0; i <= l; i++) g.fillRect(Math.round(x + Math.sin(a * 6.283) * i), Math.round(y - Math.cos(a * 6.283) * i), 1, 1); } }
const MAPAS = [
  { id: 'plaza', nombre: 'LA PLAZA', dato: 'Frente a la iglesia', piso: 206, nubes: [[2, 8, 102, 30], [54, 68, 52, 14], [274, 28, 110, 36], [302, 82, 72, 16]], palomas: [203, 212], cuantas: 6,
    encima: relojes },
  { id: 'estacion', nombre: 'EL MUSEO', dato: 'Museo de Trinidad', piso: 196, nubes: [[8, 2, 102, 26], [8, 46, 58, 19], [272, 2, 88, 24], [338, 26, 42, 14]], palomas: [184, 197], cuantas: 5, hojas: [-20, W], nHojas: 5, colorHoja: ['#8fb52a', '#5f8f2c', '#c7d048'],
    encima(g, t) { if (t % 100 > 78) { g.fillStyle = '#123c3a'; g.fillRect(182 + (entero(t / 100) % 3) * 9, 135, 8, 4); } g.fillStyle = '#3fe0a0'; if (t % 60 < 30) { g.fillRect(187, 157, 6, 1); g.fillRect(203, 157, 6, 1); } } },
  { id: 'rotonda', nombre: 'LA ENTRADA', dato: 'Cuna de la amistad', piso: 205, nubes: [[11, 2, 97, 24], [280, 8, 100, 30], [270, 53, 40, 13]], autos: [130, 152, 357], nAutos: 2, hojas: [-20, W], nHojas: 3, colorHoja: ['#4f8f2c', '#8fb52a'],
    encima(g, t) { const f = entero(t / 24) % 8; g.fillStyle = '#fff3b0'; if (f < 3) g.fillRect(164 + f * 11, 70, 6, 1); } },
  { id: 'talice', nombre: 'TALICE', dato: 'El ecoparque', piso: 207, nubes: [[80, 1, 80, 24], [110, 26, 82, 26]], hojas: [-20, W], nHojas: 9, colorHoja: ['#b5cc2e', '#6f9f2a', '#d9a441'], bichos: [[20, 143, 25, 31], [71, 142, 17, 30], [88, 150, 20, 28], [231, 162, 37, 26], [275, 164, 31, 26], [311, 131, 49, 61]],
    encima(g, t) { // rayos del sol y un brillo que recorre las letras
      const k = entero(t / 10), sol = !this.clima || /^dia (despejado|ventoso)/.test(this.clima); if (sol) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * .004, r = 15 + ((i * 5 + k) % 6); g.fillStyle = i & 1 ? '#ffd873' : '#ffb347'; g.fillRect(Math.round(60 + Math.cos(a) * r), Math.round(14 + Math.sin(a) * r), 2, 2); }
      const q = t % 260; if (q < 60) { const L = [[45, 95], [73, 108], [103, 98], [135, 106], [168, 60], [240, 44]], [x, y] = L[entero(q / 10)]; g.fillStyle = '#ffffff'; g.fillRect(x - 3, y, 7, 1); g.fillRect(x, y - 3, 1, 7); } } },
  { id: 'placita', nombre: 'PLACITA', dato: 'Las gradas rojas', piso: 205, nubes: [], palomas: [190, 211], cuantas: 5, hojas: [60, W], nHojas: 8, colorHoja: ['#5f8f2c', '#2f6a2a', '#8fb52a'] },
  { id: 'centenario', nombre: 'PARQUE CENTENARIO', dato: 'El puente sobre el estanque', piso: 206, nubes: [[203, 6, 79, 18], [285, 0, 79, 19]], hojas: [-20, W], nHojas: 9, colorHoja: ['#e8a92a', '#c98a1e', '#8f8f2a'], patos: [150, 159, 169] },
  { id: 'artigas', arte: 'plaza', nombre: 'LA PLAZA DE ARTIGAS', dato: 'Ojo: Artigas tira el sable', escena: 'sable', piso: 206, nubes: [[2, 8, 102, 30], [54, 68, 52, 14], [274, 28, 110, 36], [302, 82, 72, 16]], palomas: [203, 212], cuantas: 6,
    encima(g, t, j) { Artigas.dibuja(g, this, j); relojes(g); } },
  { id: 'cuartel', nombre: 'EL CUARTEL', dato: 'Ojo: los cañones tiran', escena: 'bala', piso: 207, nubes: [[8, 2, 102, 26], [8, 46, 58, 19], [272, 2, 88, 24], [338, 26, 42, 14]], palomas: [200, 212], cuantas: 3, hojas: [-20, W], nHojas: 4, colorHoja: ['#8fb52a', '#5f8f2c', '#c7d048'],
    encima(g, t, j) { Canon.dibuja(g, this, j); } },
  { id: 'hotel', nombre: 'GRAN HOTEL FLORES', dato: 'Ojo: se derrumba con los golpes', escena: 'escombro', etapas: 6, piso: 207, nubes: [[8, 2, 102, 26], [8, 46, 58, 19], [272, 2, 88, 24], [338, 26, 42, 14]],
    encima(g, t, j) { Hotel.dibuja(g, this, t, j); } },
  { id: 'terminal', nombre: 'TERMINAL GUYUNUSA', dato: 'Ojo: pasan ómnibus, ¡saltalos!', escena: 'omnibus', piso: 205, nubes: [[8, 2, 102, 26], [8, 46, 58, 19], [272, 2, 88, 24], [338, 26, 42, 14]], palomas: [174, 181], cuantas: 4,
    encima(g, t) { const v = t % 900 < 520, c = v ? [[126, '#3fe08a']] : t % 900 < 600 ? [[120, '#ffd23f']] : [[107, '#ff4a3a']]; g.fillStyle = '#2a2434'; for (const y of [106, 112, 118]) g.fillRect(364, y, 5, 4); g.fillStyle = c[0][1]; g.fillRect(364, v ? 118 : t % 900 < 600 ? 112 : 106, 5, 4); } },   // el semaforo de la esquina
];
for (const m of MAPAS) {
  m.img = { fondo: imagen(`mapas/${m.arte || m.id}_fondo.png`), nubes: imagen(`mapas/${m.arte || m.id}_nubes.png`), frente: imagen(`mapas/${m.arte || m.id}_frente.png`) };
  if (m.bichos) m.img.bichos = imagen(`mapas/${m.id}_bichos.png`);
  if (m.id === 'hotel') { m.imgN = m.img; m.img = m.imgD = { fondo: imagen('mapas/hotel_dia_fondo.png'), nubes: imagen('mapas/estacion_nubes.png'), frente: imagen('mapas/hotel_dia_frente.png') }; }   // tiene un dibujo de dia y otro de noche
  m.t = 0; m.nub = m.nubes.map((c, i) => ({ c, x: c[0], v: .05 + (i % 3) * .025 }));
  m.vivos = [...(m.bichos || []).map(c => new Bicho(m, c)), ...(m.patos || []).map((y, i) => new Pato(m, y, i)), ...Array.from({ length: m.nAutos || 0 }, (_, i) => new Auto(m, i)), ...Array.from({ length: m.cuantas || 0 }, () => new Paloma(m)), ...Array.from({ length: m.nHojas || 0 }, () => new Hojita(m))];
  m.clima = ''; m.paso = (susto = []) => { m.t++; if (m.clima) Clima.paso(m); const rafaga = m.clima.endsWith('ventoso') ? 7 : 1; for (const n of m.nub) { n.x += n.v * rafaga; if (n.x > W + 4) n.x = -n.c[2] - 4; } for (const v of m.vivos) v.paso(susto); };
  m.dibuja = function (g, j, clima = j?.clima || '') {    // j: la pelea, si hay una; los escenarios que se mueven la miran
    m.clima = clima; if (m.imgN) m.img = clima.startsWith('noche') ? m.imgN : m.imgD; const q = clima && Clima.lee(clima), fila = (m.etapas ? (j ? j.etapa : 0) : entero(m.t / 9) % 8) * H;
    g.drawImage(m.img.fondo, 0, 0); for (const n of m.nub) g.drawImage(m.img.nubes, ...n.c, entero(n.x), n.c[1], n.c[2], n.c[3]);
    const pinta = g => { g.drawImage(m.img.frente, 0, fila, W, H, 0, 0, W, H); if (m.encima) m.encima(g, m.t, j); for (const v of m.vivos) v.dibuja(g); };
    if (q) { Clima.cielo(g, q, m.t, !!m.imgN); Clima.frente(g, m, q, m.t, fila, pinta); } else pinta(g);
  };
}
