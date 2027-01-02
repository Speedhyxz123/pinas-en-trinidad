// Modos de un jugador: pelea suelta, torres (como las de los arcades) e infinito. Los rivales son siempre los peleadores ya hechos, nunca los pelados
const LISTOS = PERSONAJES.map((p, i) => i).filter(i => !PERSONAJES[i].libre), porId = id => PERSONAJES.findIndex(p => p.id === id);
const TORRES = [                                           // niveles: que tan brava es la maquina en cada piso (0 a 2); jefe: cuanto mas aguanta y pega el de arriba de todo
  { id: 'barrio', nombre: 'DEL BARRIO', dato: 'Para arrancar', niveles: [0, 0, 0, 1], jefe: [1.15, 1], c: '#4f8f6a' },
  { id: 'pueblo', nombre: 'DEL PUEBLO', dato: 'Se pone picante', niveles: [0, 1, 1, 1, 1, 2], jefe: [1.2, 1.05], c: '#4f74b8' },
  { id: 'leyenda', nombre: 'DE LA LEYENDA', dato: 'Solo para bravos', niveles: [1, 1, 1, 2, 2, 2, 2, 2], jefe: [1.3, 1.1], c: '#a8503a' },
];
const CURA = .4;                                          // infinito: cuanta vida se recupera entre un rival y otro
const nivelInfinito = n => n < 3 ? 0 : n < 7 ? 1 : 2, extraInfinito = n => Math.min(.5, Math.max(0, n - 9) * .04);   // desde el rival 11 cada uno pega y aguanta un poco mas
const sortea = (L, no) => { const q = L.filter(i => !no.includes(i)); return q[Math.random() * q.length | 0]; };
function rivales(n, yo) {                                 // salen todos antes de repetir y nunca dos veces seguidas
  const R = []; let bolsa = [];
  while (R.length < n) { if (!bolsa.length) bolsa = LISTOS.filter(i => i !== yo); const k = sortea(bolsa, bolsa.length > 1 ? [R[R.length - 1]] : []); bolsa = bolsa.filter(i => i !== k); R.push(k); }
  return R;
}

/* lo guardado: si vino roto, se descarta */
const torreDe = id => TORRES.find(t => t.id === id);
const avanceOk = a => { const t = a && torreDe(a.torre); return !!t && porId(a.yo) >= 0 && Array.isArray(a.rivales) && a.rivales.length === t.niveles.length && a.rivales.every(r => LISTOS.includes(porId(r))) && Array.isArray(a.mapas) && a.mapas.length === a.rivales.length && a.mapas.every(m => !!MAPAS[m]) && Number.isInteger(a.piso) && a.piso >= 0 && a.piso < a.rivales.length; };
if (!memoria.ganadas || typeof memoria.ganadas !== 'object') memoria.ganadas = {};
if (!avanceOk(memoria.avance)) memoria.avance = null;
if (!(memoria.record?.n > 0)) memoria.record = null;

let reto = null;                                          // null: pelea comun. Si no, { tipo: 'torre' o 'infinito', ... }
const Reto = {
  mapa: no => sortea(Reglas.mapas(), [no]),                // de la clase que se eligio: interactivos, normales o los dos
  reglas: () => ({ clima: Clima.sortea(Clima.texto()), ...Reglas.lee(Reglas.texto()) }),
  camino(n, desde = []) { const M = [...desde], ok = Reglas.mapas(); while (M.length < n) M.push(ok.length ? this.mapa(M[M.length - 1]) : 0); return M; },
  elegido(i) {                                            // ya eligio con quien juega
    if (reto.tipo === 'torneo') return Torneo.elegido(i);
    elegidos[0] = i; if (reto.tipo === 'infinito') { this.infinito(i); return va(pClima, reto.mapa, () => { reto.mapa = pClima.mapa; va(pPelea); }, () => { reto = { tipo: 'infinito' }; va(pElige); }); }
    const t = torreDe(reto.torre), R = rivales(t.niveles.length, i);
    va(pClima, this.mapa(-1), () => { memoria.avance = { torre: t.id, yo: PERSONAJES[i].id, rivales: R.map(r => PERSONAJES[r].id), mapas: this.camino(R.length), piso: 0 }; guarda(); this.sigue(); }, () => va(pElige));
  },
  sigue() { reto = { tipo: 'torre', ...memoria.avance }; elegidos[0] = porId(reto.yo); va(pTorre); },
  infinito(i) { reto = { tipo: 'infinito', yo: PERSONAJES[i].id, n: 0, rival: rivales(1, i)[0], mapa: this.mapa(-1), vida: 1, carga: 0, nuevo: 0 }; },
  pelea() {
    if (reto.tipo === 'torneo') return Torneo.pelea();
    const r = reto, to = r.tipo === 'torre', t = to && torreDe(r.torre), jefe = to && r.piso === r.rivales.length - 1, k = to ? porId(r.rivales[r.piso]) : r.rival, yo = porId(r.yo), x = to ? 0 : extraInfinito(r.n), [kv, kf] = jefe ? t.jefe : [1 + x, 1 + x];
    const a = PERSONAJES[yo], b = PERSONAJES[k], reglas = to ? { nivel: t.niveles[r.piso], rotulo: jefe ? 'EL JEFE' : 'PISO ' + (r.piso + 1) } : { nivel: nivelInfinito(r.n), meta: 1, rotulo: 'RIVAL ' + (r.n + 1), van: r.n };
    mapaN = to ? r.mapas[r.piso] : r.mapa; modo = 1; elegidos[1] = k;
    const j = new Pelea(MAPAS[mapaN], new Peleador(a, aspectoDe(a), 0, false), new Peleador({ ...b, vida: b.vida * kv, fuerza: b.fuerza * kf }, aspectoDe(b), 1, true), { ...reglas, ...this.reglas() });
    if (!to && r.n) { const p = j.P[0]; p.vida = p.fant = p.max * r.vida; p.carga = r.carga; j.textos.push({ x: p.x, y: -96, t: 80, s: '+ VIDA', c: '#8fe08a' }); }
    return j;
  },
  termina(j) {                                            // true: gano y ya paso a lo que sigue
    if (reto.tipo === 'torneo') return Torneo.termina(j); const r = reto, [a, b] = j.P; if (a.ganados <= b.ganados) return false;
    if (r.tipo === 'infinito') {
      r.n++; r.vida = Math.min(1, a.vida / a.max + CURA); r.carga = a.carga; if (r.n > (memoria.record?.n || 0)) { memoria.record = { n: r.n, id: r.yo }; r.nuevo = 1; guarda(); }
      r.rival = sortea(LISTOS, [porId(r.yo), r.rival]); if (r.n % 3 === 0) r.mapa = this.mapa(r.mapa); va(pPelea); return true;
    }
    if (++r.piso >= r.rivales.length) { memoria.ganadas[r.torre] = (memoria.ganadas[r.torre] || 0) + 1; memoria.avance = null; guarda(); va(pCampeon); }
    else { memoria.avance.piso = r.piso; guarda(); va(pTorre, true); }
    return true;
  }
};

/* dibujos */
const tinta = q => `rgb(${q.map(Math.round)})`;
const oscuro = k => { G.fillStyle = `rgba(30,18,52,${k})`; G.fillRect(0, 0, W, H); };
const boton = (s, x, y, w, on, f, h = 13) => { panel(x, y, w, h, on ? '#c9343a' : '#33234a', on ? '#ffd23f' : '#8a7a98'); letra(G, s, x + w / 2, y + 3 + (h - 13 >> 1), { f: 'g', al: .5, b: null }); zona(x - 2, y - 2, w + 4, h + 4, f); };
const petiso = a => 1 - (a.alto || 1);
const carita = (a, x, y, w, h) => { G.save(); G.beginPath(); G.rect(x, y, w, h); G.clip(); muneco(a, x + w / 2 - 2, y + 86 - Math.round(petiso(a) * 58), 1, 'posa', 0); G.restore(); };
function corona(x, y) {
  for (const [k, q] of [[1, '#16101e'], [0, '#ffd23f']]) { G.fillStyle = q; for (const [a, b, w, h] of [[-7, -3, 14, 4], [-7, -8, 3, 6], [-1, -10, 3, 8], [4, -8, 3, 6]]) G.fillRect(x + a - k, y + b - k, w + k * 2, h + k * 2); }
  G.fillStyle = '#fff0a0'; G.fillRect(x - 6, y - 2, 12, 1);
}
function techo(x, y, w, c) {
  const T = tonos(c); G.fillStyle = '#16101e'; G.fillRect(x - 5, y - 6, w + 10, 7); G.fillStyle = tinta(T[2]); G.fillRect(x - 4, y - 5, w + 8, 5);
  for (let i = 0; i < w + 8; i += 12) { G.fillStyle = '#16101e'; G.fillRect(x - 5 + i, y - 12, 8, 7); G.fillStyle = tinta(T[1]); G.fillRect(x - 4 + i, y - 11, 6, 6); }
}

const pModos = {
  i: 0, L: [['PELEA SUELTA', 'Elegís rival y mapa. Gana el que se lleva dos rounds.'], ['TORRES', 'Subí piso por piso, hasta llegar al jefe.'], ['INFINITO', 'Un round por rival: ganás y viene otro.'], ['MIRAR', 'Elegís dos peleadores y la máquina pelea con los dos.']],
  entra() { reto = null; Sonido.tema = 'menu'; },
  hace(i) { this.i = i; Sonido.suena('acepta'); modo = i === 3 ? 3 : 1; if (i === 1) va(pTorres); else { reto = i === 2 ? { tipo: 'infinito' } : null; va(pElige); } },
  paso(n) { MAPAS[pTitulo.m].paso(); if (n.arr || n.aba) { this.i = vuelta(this.i, n.aba ? 1 : -1, this.L.length); Sonido.suena('mueve'); } if (n.ok) this.hace(this.i); else if (n.no) { Sonido.suena('vuelve'); va(pTitulo); } },
  dibuja() {
    MAPAS[pTitulo.m].dibuja(G); oscuro(.5); letra(G, 'UN JUGADOR', W / 2, 12, { f: 'g', z: 2, al: .5, c: '#ffd23f' });
    const k = TORRES.filter(t => memoria.ganadas[t.id]).length, dato = ['', k ? `Torres ganadas: ${k} de ${TORRES.length}` : '', memoria.record ? 'Récord: ' + memoria.record.n : ''];
    this.L.forEach(([s, d], i) => {
      const y = 40 + i * 40, on = i === this.i; panel(52, y, W - 104, 33, on ? '#c9343a' : '#33234a', on ? '#ffd23f' : '#8a7a98'); letra(G, s, 62, y + 6, { f: 'g', c: on ? '#ffffff' : '#ffd23f' });
      if (dato[i]) letra(G, dato[i], W - 62, y + 3, { al: 1, b: null, c: '#8fe6ff' }); letra(G, d, 62, y + 18, { b: null }); zona(50, y - 3, W - 100, 39, () => this.hace(i));
    });
    volver(() => va(pTitulo)); pie('Flechas para moverte · Enter para elegir · Esc volver', 'Tocá para elegir');
  }
};

const pTorres = {
  i: 0, entra() { reto = null; Sonido.tema = 'menu'; if (memoria.avance) this.i = TORRES.findIndex(t => t.id === memoria.avance.torre); },
  empezada(i) { const a = memoria.avance; return a && a.torre === TORRES[i].id ? a : null; },
  hace(i, nueva) { this.i = i; Sonido.suena('acepta'); if (this.empezada(i) && !nueva) return Reto.sigue(); reto = { tipo: 'torre', torre: TORRES[i].id }; va(pElige); },
  paso(n) { MAPAS[pTitulo.m].paso(); if (n.izq || n.der) { this.i = vuelta(this.i, n.der ? 1 : -1, TORRES.length); Sonido.suena('mueve'); } if (n.ok) this.hace(this.i); else if (n.extra) this.hace(this.i, true); else if (n.no) { Sonido.suena('vuelve'); va(pModos); } },
  dibuja() {
    MAPAS[pTitulo.m].dibuja(G); oscuro(.5); letra(G, 'ELEGÍ UNA TORRE', W / 2, 8, { f: 'g', al: .5, c: '#ffd23f' });
    TORRES.forEach((t, i) => {
      const x = 12 + i * 122, on = i === this.i, a = this.empezada(i), n = t.niveles.length, T = tonos(t.c), w = 58, x0 = x + 29, b = 144; panel(x, 24, 116, 172, on ? '#5a2f4c' : '#2a1d3e', on ? (tic & 16 ? '#ffffff' : '#ffd23f') : '#8a7a98');
      for (let k = 0; k < n; k++) {
        const y = b - (k + 1) * 11; G.fillStyle = '#16101e'; G.fillRect(x0 - 1, y, w + 2, 12); G.fillStyle = tinta(T[k === n - 1 ? 2 : 1]); G.fillRect(x0, y + 1, w, 10);
        for (let v = 0; v < 4; v++) { G.fillStyle = '#16101e'; G.fillRect(x0 + 5 + v * 13, y + 2, 9, 8); G.fillStyle = (a ? k < a.piso : memoria.ganadas[t.id]) ? '#ffd23f' : '#3a3054'; G.fillRect(x0 + 6 + v * 13, y + 3, 7, 6); }
      }
      techo(x0, b - n * 11, w, t.c); if (memoria.ganadas[t.id]) corona(x + 58, b - n * 11 - 14); G.fillStyle = '#16101e'; G.fillRect(x + 8, b, 100, 2);
      letra(G, t.nombre, x + 58, 150, { f: 'g', al: .5 }); letra(G, n + ' rivales', x + 58, 160, { al: .5, b: null, c: '#ffd23f' }); letra(G, a ? 'Vas por el piso ' + (a.piso + 1) : t.dato, x + 58, 170, { al: .5, b: null, c: a ? '#8fe6ff' : '#d9cbe6' });
      zona(x, 22, 118, 160, () => { if (on) this.hace(i); else { this.i = i; Sonido.suena('mueve'); } });
      if (a) { panel(x + 12, 183, 92, 11, '#3f68b8'); letra(G, 'Empezar de nuevo', x + 58, 183, { al: .5, b: null }); zona(x, 181, 118, 17, () => this.hace(i, true)); }
    });
    volver(() => va(pModos)); pie('Costados para elegir · Enter ' + (this.empezada(this.i) ? `seguir · ${nomTecla(memoria.teclas[0].patada)} empezar de nuevo` : 'entrar') + ' · Esc volver', 'Tocá una torre para verla y otra vez para entrar');
  }
};

const pTorre = {                                          // la torre por dentro: los rivales de abajo hacia arriba y tu cara subiendo
  entra(subio) { this.t = subio ? 0 : 99; Sonido.tema = 'menu'; if (subio) Sonido.suena('agarra'); }, pelea() { Sonido.suena('acepta'); va(pPelea); }, clima() {
    Sonido.suena('acepta'); const a = memoria.avance, antes = Reglas.get('mapas'), sale = () => { if (Reglas.get('mapas') !== antes) { a.mapas = reto.mapas = Reto.camino(a.mapas.length, a.mapas.slice(0, a.piso)); guarda(); } va(pTorre); }; va(pClima, reto.mapas[reto.piso], sale, sale);   // si cambia la clase, se sortean de nuevo los que faltan
  }, atras() { Sonido.suena('vuelve'); va(pTorres); },
  paso(n) { this.t++; MAPAS[reto.mapas[reto.piso]].paso(); if (n.ok && this.t > 20) this.pelea(); else if (n.extra) this.clima(); else if (n.no) this.atras(); },
  dibuja() {
    const r = reto, t = torreDe(r.torre), n = r.rivales.length, h = Math.min(30, 156 / n | 0), m = MAPAS[r.mapas[r.piso]], b = 198, x = 50, w = 128, T = tonos(t.c), sube = this.t < 50 ? 1 - this.t / 50 : 0; m.dibuja(G, undefined, Clima.muestra()); oscuro(.55);
    letra(G, 'TORRE ' + t.nombre, W / 2 + 20, 7, { f: 'g', al: .5, c: '#ffd23f' });
    r.rivales.forEach((id, k) => {
      const p = PERSONAJES[porId(id)], y = b - (k + 1) * h, ya = k < r.piso, on = k === r.piso, medio = y + (h >> 1); G.fillStyle = '#16101e'; G.fillRect(x - 1, y, w + 2, h + 1); G.fillStyle = on ? '#c9343a' : tinta(T[ya ? 0 : 1]); G.fillRect(x, y + 1, w, h - 1);
      G.fillStyle = '#8fb8d8'; G.fillRect(x + 3, y + 2, 26, h - 3); carita(aspectoDe(p), x + 3, y + 2, 26, h - 3);
      if (ya) { G.fillStyle = 'rgba(30,18,52,.6)'; G.fillRect(x, y + 1, w, h - 1); letra(G, 'X', x + 16, medio - 4, { f: 'g', al: .5, c: '#ff6a4a' }); }
      letra(G, p.nombre, x + 33, medio - 6, { b: ya ? null : '#16101e', c: ya ? '#a894bc' : '#ffffff' }); if (k === n - 1) corona(x + w - 10, medio + 5);
    });
    techo(x, b - n * h, w, t.c); const y = Math.round(b - (r.piso + 1 - sube) * h + (h - 24) / 2); panel(12, y, 26, 24, '#3f68b8', '#ffd23f'); carita(aspectoDe(PERSONAJES[porId(r.yo)]), 12, y, 26, 24); G.fillStyle = '#ffd23f'; for (let i = 0; i < 5; i++) G.fillRect(41 + i, y + 8 + i, 1, 9 - i * 2);
    const q = PERSONAJES[porId(r.rivales[r.piso])], jefe = r.piso === n - 1, v = t.niveles[r.piso]; panel(198, 30, 174, 136); letra(G, jefe ? 'EL JEFE' : `PISO ${r.piso + 1} DE ${n}`, 285, 35, { f: 'g', al: .5, c: jefe ? '#ff6a4a' : '#ffd23f' }); muneco(aspectoDe(q), 234, 150, -1, 'quieto');
    letra(G, q.nombre, 318, 56, { al: .5, b: null }); letra(G, NIVELES[v].nombre, 318, 70, { al: .5, b: null, c: ['#8fe08a', '#ffd23f', '#ff6a4a'][v] }); letra(G, 'Se pelea en', 318, 94, { al: .5, b: null, c: '#a894bc' }); letra(G, m.nombre, 318, 106, { al: .5, b: null }); if (jefe) letra(G, 'Aguanta más', 318, 130, { al: .5, b: null, c: '#ff9a7a' });
    panel(264, 147, 104, 12, '#3f68b8'); letra(G, 'Opciones', 316, 147, { al: .5, b: null }); zona(260, 141, 112, 22, () => this.clima());
    boton('¡A PELEAR!', 224, 177, 122, true, () => this.pelea(), 16); volver(() => this.atras()); pie(`Enter pelear · ${nomTecla(memoria.teclas[0].patada)} opciones · Esc volver · Tu avance queda guardado`, 'Tu avance queda guardado');
  }
};

const pCampeon = {                                        // d: { a, titulo, sale } si no es de una torre
  entra(d) { this.d = d || null; this.t = 0; Sonido.tema = 'menu'; Sonido.suena('gana'); this.C = Array.from({ length: 70 }, () => [Math.random() * W, Math.random() * -H, .6 + Math.random() * 1.1, elige(['#ffd23f', '#ff6a4a', '#8fe6ff', '#8fe08a', '#ffffff'])]); }, sale() { Sonido.suena('acepta'); if (this.d) this.d.sale(); else va(pTorres); },
  paso(n) { this.t++; MAPAS[mapaN].paso(); for (const c of this.C) { c[1] += c[2]; c[0] += Math.sin((this.t + c[1]) * .05) * .5; if (c[1] > H) c[1] = -5; } if ((n.ok || n.no) && this.t > 60) this.sale(); },
  dibuja() {
    const d = this.d, p = d ? null : PERSONAJES[porId(reto.yo)], a = d ? d.a : aspectoDe(p), k = d ? 0 : TORRES.findIndex(t => t.id === reto.torre), s = d ? null : TORRES[k + 1]; MAPAS[mapaN].dibuja(G); oscuro(.5); for (const [x, y, , c] of this.C) { G.fillStyle = c; G.fillRect(x | 0, y | 0, 3, 2); }
    letra(G, '¡CAMPEÓN!', W / 2, 10, { f: 'g', z: 3, al: .5, c: '#ffd23f' }); letra(G, d ? d.titulo : p.nombre + ' ganó la torre ' + TORRES[k].nombre.toLowerCase(), W / 2, 46, { al: .5 });
    G.fillStyle = '#16101e'; G.fillRect(W / 2 - 38, 164, 76, 14); G.fillStyle = '#c98a1e'; G.fillRect(W / 2 - 37, 165, 74, 12); G.fillStyle = '#ffd23f'; G.fillRect(W / 2 - 37, 165, 74, 3); muneco(a, W / 2, 165, 1, 'gana', this.t); corona(W / 2, 72 + Math.round(Math.sin(this.t * .06) * 2 + petiso(a) * 58));
    if (this.t > 60) { if (s) { letra(G, 'Ahora probá', 310, 100, { al: .5, c: '#8fe6ff' }); letra(G, 'LA TORRE', 310, 114, { f: 'g', al: .5, c: '#8fe6ff' }); letra(G, s.nombre, 310, 126, { f: 'g', al: .5, c: '#8fe6ff' }); } boton('SEGUIR', W / 2 - 50, 184, 100, true, () => this.sale()); }
    pie('Enter para seguir', 'Tocá SEGUIR');
  }
};
