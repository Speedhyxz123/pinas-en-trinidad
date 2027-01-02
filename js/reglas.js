// Las opciones de antes de pelear, en filas: momento, clima, armas, consumibles y, donde el mapa sale al azar, de que clase.
// Las del clima solo cambian como se ve. Armas y consumibles si cambian la pelea: online viajan como texto ("ac", "a", "c" o "-") y mandan las del que creo la sala.
// Todo puede ir "Al azar" (se sortea en cada pelea) menos cuantos juegan. En el texto, al azar va en mayuscula: "Ac" es armas al azar y consumibles si.
const AZAR = 'Al azar', SINO = ['Sí', 'No', AZAR], CUPOS = [3, 4, 5, 6, 7, 8];
memoria.reglas = Object.assign({ armas: 0, cosas: 0, mapas: 0, cupo: 1, gente: 7 }, memoria.reglas);
const Reglas = {
  F: { hora: ['Momento', [...HORAS.map(h => h[1]), AZAR], 'clima'], cielo: ['Clima', [...CIELOS.map(c => c[1]), AZAR], 'clima'], armas: ['Armas', SINO, 'reglas'], cosas: ['Consumibles', SINO, 'reglas'], mapas: ['Mapas', ['Los dos', 'Interactivos', 'Normales', AZAR], 'reglas'], cupo: ['Jugadores', CUPOS.map(String), 'reglas'], gente: ['Personas', null, 'reglas'], cruces: ['Peleas', ['Sorteo', 'A mano'], 'reglas'] },   // cruces: quien va con quien en la primera vuelta del torneo
  TORNEO: ['cupo', 'gente', 'cruces', 'mapas', 'hora', 'cielo', 'armas', 'cosas'],   // gente: cuantos de los jugadores son personas; el resto los maneja la maquina
  PELEA: ['hora', 'cielo', 'armas', 'cosas'],
  opciones(k) { return this.F[k][1] || Array.from({ length: this.cupo }, (_, i) => String(i + 1)); },
  get(k) { const v = memoria[this.F[k][2]][k]; return k === 'gente' ? Math.min(v ?? 7, this.cupo - 1) : v ?? 0; },
  pone(k, v) { memoria[this.F[k][2]][k] = v; guarda(); Sonido.suena('mueve'); },
  cambia(k, d) { this.pone(k, vuelta(this.get(k), d, this.opciones(k).length)); },
  get cupo() { return CUPOS[this.get('cupo')]; }, get gente() { return this.get('gente') + 1; },
  mapas() {
    const q = this.get('mapas'); if (q === 3) { const [I, N] = [1, 0].map(e => MAPAS.map((m, i) => i).filter(i => +!!MAPAS[i].escena === e)), mcd = (a, b) => b ? mcd(b, a % b) : a, d = mcd(I.length, N.length); return [...Array(N.length / d).fill(I).flat(), ...Array(I.length / d).fill(N).flat()]; }   // al azar: mitad y mitad, aunque haya mas de unos que de otros
    return MAPAS.map((m, i) => i).filter(i => !q || !!MAPAS[i].escena === (q === 1));   // interactivos: los que tienen escena
  },
  texto() { return ['a', '', 'A'][this.get('armas')] + ['c', '', 'C'][this.get('cosas')] || '-'; },
  lee(s, r = Math.random) { s = typeof s === 'string' ? s : 'ac'; const va = k => s.includes(k) || (s.includes(k.toUpperCase()) && r() < .5); return { conArmas: va('a'), conCosas: va('c') }; },
  filas(y, foco, L, alto = 15) {                          // foco: que fila tiene el cursor
    L.forEach((k, f) => {
      const s = this.F[k][0], N = this.opciones(k), b = y + f * alto, paso = N.length > 6 ? 38 : N.length > 5 ? 51 : 62; letra(G, s, 8, b, { b: null, c: foco === f ? '#ffd23f' : '#d9cbe6' });
      N.forEach((n, i) => { const x = 68 + i * paso, w = paso - 5, on = this.get(k) === i; panel(x, b, w, 11, on ? '#c9343a' : '#33234a', foco === f && on ? (tic & 16 ? '#ffffff' : '#ffd23f') : on ? '#ffd23f' : '#8a7a98'); letra(G, n, x + w / 2, b, { al: .5, b: null }); zona(x - 2, b - 2, paso, alto, () => this.pone(k, i)); });
    });
  },
};
// Pantalla de opciones para los modos que no pasan por la de elegir mapa (torres, infinito y torneo)
const pClima = {
  entra(mapa, sigue, atras, { filas = ['mapas', ...Reglas.PELEA], titulo = 'OPCIONES DE LA PELEA', listo = 'LISTO' } = {}) { Object.assign(this, { mapa, sigue, atras, L: filas, titulo, dice: listo, f: 0 }); },
  listo() { Sonido.suena('acepta'); this.sigue(); },
  paso(n) { MAPAS[this.mapa].paso(); if (n.arr || n.aba) { this.f = vuelta(this.f, n.aba ? 1 : -1, this.L.length); Sonido.suena('mueve'); } if (n.izq || n.der) Reglas.cambia(this.L[this.f], n.der ? 1 : -1); if (n.ok) this.listo(); else if (n.no) { Sonido.suena('vuelve'); this.atras(); } },
  dibuja() {
    if (this.L.includes('mapas') && !Reglas.mapas().includes(this.mapa)) this.mapa = Reto.mapa(-1);   // el fondo muestra uno de la clase elegida
    const m = MAPAS[this.mapa], n = this.L.length, y = 176 - n * 16, cl = Clima.muestra(true); m.dibuja(G, undefined, cl); Clima.adelante(G, cl, tic, m.piso); letra(G, this.titulo, W / 2 + 10, 8, { f: 'g', al: .5 }); G.fillStyle = 'rgba(30,18,52,.8)'; G.fillRect(0, y - 8, W, H);
    Reglas.filas(y, this.f, this.L, 16); boton(this.dice, W / 2 - 60, 181, 120, true, () => this.listo(), 15); volver(() => this.atras()); pie('Arriba y abajo: fila · Costados: cambiar · Enter: listo', 'Tocá para cambiar y después ' + this.dice);
  }
};
