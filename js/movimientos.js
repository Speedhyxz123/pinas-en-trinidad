// Lista de movimientos, con un muñeco que hace el que esta elegido. Los combos salen de COMBOS (js/pelea.js)
const MOVS = [
  { t: 'GOLPES', L: [['Piña', ['pina']], ['Patada', ['patada']], ['Codazo', ['>pina']], ['Revés', ['<pina']], ['Rodillazo', ['>patada']], ['Patada con giro', ['<patada']], ['Gancho', ['vpina']], ['Barrida', ['vpatada']], ['Patada doble', ['patada', 'patada']]] },
  { t: 'EN EL AIRE', L: [['Piña de salto', ['^', 'pina']], ['Patada de salto', ['^', 'patada']], ['Martillazo', ['^', 'vpina']], ['Picada', ['^', 'vpatada']], ['Voladora', ['^', '>patada']], ['Chilena', ['^', '<patada']], ['Mortal', ['^', '^']], ['Mortal para atrás', ['^', '<^']]] },
  { t: 'COMBOS', L: COMBOS.map(c => [c.nombre, c.B]) },
];
const DICHO = { '>': 'Adelante', '<': 'Atrás', v: 'Abajo', '': '' }, BOTON = { pina: 'piña', patada: 'patada', '^': 'saltar' };
const flecha = (g, d, x, y, c) => { g.fillStyle = c; for (let i = 0; i < 4; i++) { const a = [i, 7 - i * 2]; if (d === '>') g.fillRect(x + 3 + i, y + i, 1, a[1]); else if (d === '<') g.fillRect(x + 3 - i, y + i, 1, a[1]); else g.fillRect(x + i, y + (d === 'v' ? 3 + i : 3 - i), a[1], 1); } if (d === '>') g.fillRect(x, y + 2, 3, 3); else if (d === '<') g.fillRect(x + 4, y + 2, 3, 3); else g.fillRect(x + 2, y + (d === 'v' ? 0 : 4), 3, 3); };
function fichas(g, B, x, y, hecho = -1) {                 // los botones de un movimiento: flecha y golpe
  B.forEach((b, i) => {
    const k = b.replace(/^[<>v](?=.)/, ''), d = b.slice(0, b.length - k.length), on = i === hecho, salto = k === '^'; if (d) { flecha(g, d, x, y + 1, on ? '#ffffff' : '#ffd23f'); x += 9; }
    const w = salto ? 11 : 14; g.fillStyle = on ? '#ffffff' : '#16101e'; g.fillRect(x - 1, y - 1, w + 2, 11); g.fillStyle = salto ? '#2f8f5b' : k === 'pina' ? '#c9343a' : '#3f68b8'; g.fillRect(x, y, w, 9); if (salto) flecha(g, '^', x + 2, y + 1, '#ffffff'); else letra(g, k === 'pina' ? 'PI' : 'PA', x + w / 2, y - 2, { al: .5, b: null }); x += w + 4;
  });
}
// La demostracion es una pelea de verdad contra un muñeco, con los botones apretados solos
class Demo {
  constructor(B) { this.B = B; const a = PERSONAJES[elegidos[0]] || PERSONAJES[0], m = { piso: 172, paso() { } }, nadie = PERSONAJES.find(p => p.libre); this.j = new Pelea(m, new Peleador(a, aspectoDe(a), 0, false), new Peleador(nadie, nadie.a, 1, false)); this.j.fase = 'pelea'; this.arma(); }
  arma() { const j = this.j; j.P.forEach(p => p.nuevo()); Object.assign(j, { chispas: [], textos: [], sacude: 0, pausa: 0, prox: 1e9, proxA: 1e9, reloj: 1e9 }); const [a, b] = j.P, salta = this.B[0] === '^'; a.x = 170; b.x = salta ? 214 : 206; if (this.B[1]?.endsWith('^')) b.x = 250; if (salta && this.B[1] === '<patada') b.x = 200; a.b.alfajor = 1; this.i = 0; this.t = 0; this.fin = 0; this.suelta = 0; this.de = null; }
  paso() {
    const j = this.j, a = j.P[0], c = { ...VACIO }; this.t++; b: {
      if (this.t < 30 || this.suelta-- > 0) break b; if (this.i >= this.B.length) { if (a.e === 'libre' && a.y === 0 && ++this.fin > 45) this.arma(); break b; }
      const s = this.B[this.i], k = s.replace(/^[<>v](?=.)/, ''), d = s.slice(0, s.length - k.length);
      if (this.i && !(a.y < 0 ? this.t - this.ult > (k === '^' ? 17 : d === 'v' ? 20 : 13) : a.atq && a.atq !== this.de && a.t > 2 && a.t < 30)) { if (a.e === 'libre' && a.y === 0 && this.t - this.ult > 40) this.arma(); break b; }
      if (d === 'v') c.aba = 1; if (d === '>') c.der = 1; if (d === '<') c.izq = 1; c[k === '^' ? 'arr' : k] = 1; if (k === '^' && !this.i && this.B[1][0] !== '<') c.der = 1; this.ult = this.t; this.de = a.atq; this.i++; this.suelta = 2;
    }
    const S = Sonido.suena, V = memoria.tactil.vibra; Sonido.suena = () => { }; memoria.tactil.vibra = 0; try { j.paso([c, VACIO]); } finally { Sonido.suena = S; memoria.tactil.vibra = V; }
    j.P[1].vida = j.P[1].max; if (j.fase !== 'pelea') j.fase = 'pelea';
  }
  dibuja(g, x0, y0, w, h) {
    const j = this.j, [a, b] = j.P, cam = Math.round((a.x + b.x) / 2); g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.fillStyle = '#4b3a72'; g.fillRect(x0, y0, w, h); g.fillStyle = '#3b2c5c'; for (let i = -1; i < 9; i++) g.fillRect(x0 + ((i * 24 - cam) % 192 + 192) % 192 - 20, y0, 10, h); g.fillStyle = '#2a1e44'; g.fillRect(x0, 172, w, h);
    g.translate(x0 + (w >> 1) - cam, 0); for (const p of [b, a]) { g.fillStyle = 'rgba(22,16,30,.5)'; g.fillRect(Math.round(p.x) - 15, 171, 30, 3); p.dibuja(g, 172); } j.dibujaChispas(g, 172); g.restore();
  }
}
const pMovs = {
  entra(enPausa) { this.enPausa = !!enPausa; this.p = 0; this.i = 0; this.arma(); },
  arma() { this.demo = new Demo(MOVS[this.p].L[this.i][1]); },
  sale() { Sonido.suena('vuelve'); if (this.enPausa) { P = pPelea; zonas = []; raton = []; } else va(pTitulo); },
  get mapa() { return this.enPausa ? pPelea.j.m : MAPAS[pTitulo.m]; },
  pone(p, i) { this.p = p; this.i = i; this.arma(); Sonido.suena('mueve'); },
  paso(n) {
    this.mapa.paso(); this.demo.paso(); const L = MOVS[this.p].L; if (n.no) return this.sale();
    if (n.arr || n.aba) this.pone(this.p, vuelta(this.i, n.aba ? 1 : -1, L.length)); else if (n.izq || n.der) this.pone(vuelta(this.p, n.der ? 1 : -1, MOVS.length), 0);
  },
  dibuja() {
    this.mapa.dibuja(G, this.enPausa ? pPelea.j : undefined); G.fillStyle = 'rgba(30,18,52,.55)'; G.fillRect(0, 0, W, H); volver(() => this.sale()); letra(G, 'MOVIMIENTOS', W / 2, 8, { f: 'g', al: .5, c: '#ffd23f' });
    MOVS.forEach((m, p) => { const x = 8 + p * 77, on = p === this.p; panel(x, 24, 72, 12, on ? '#c9343a' : '#33234a', on ? '#ffd23f' : '#8a7a98'); letra(G, m.t, x + 36, 24, { al: .5, b: null }); zona(x - 2, 20, 77, 18, () => this.pone(p, 0)); });
    panel(8, 41, 226, 156); const L = MOVS[this.p].L, al = 15;
    L.forEach(([s, B], i) => { const y = 43 + i * al, on = i === this.i; if (on) { G.fillStyle = '#5a4a78'; G.fillRect(8, y, 226, al); } letra(G, s, 13, y + 2, { b: null, c: on ? '#ffd23f' : '#ffffff' }); fichas(G, B, this.p === 2 ? 88 : 104, y + 3, on ? this.demo.i - 1 : -1); zona(8, y, 226, al, () => this.pone(this.p, i)); });
    panel(242, 24, 134, 173); this.demo.dibuja(G, 242, 24, 134, 155); const [s, B] = L[this.i], q = B[Math.max(0, this.demo.i - 1)], k = q.replace(/^[<>v](?=.)/, ''), d = q.slice(0, q.length - k.length); letra(G, s.toUpperCase(), 309, 28, { al: .5, c: '#ffd23f' });
    letra(G, d ? DICHO[d] + ' + ' + BOTON[k] : BOTON[k][0].toUpperCase() + BOTON[k].slice(1), 309, 181, { al: .5, b: null, c: '#8fe6ff' });
    pie(this.p === 1 && this.i > 5 ? 'La mortal es el segundo salto: hace falta el ALFAJOR' : 'PI piña · PA patada · flecha: para dónde apuntás, mirando al rival', this.p === 1 && this.i > 5 ? 'La mortal es el segundo salto: hace falta el ALFAJOR' : 'PI piña · PA patada · flecha: para dónde apuntás, mirando al rival');
  }
};
