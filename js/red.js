// Modo online. El servidor (carpeta servidor/) solo junta a los dos por un codigo y pasa los botones; la pelea corre igual en las dos pantallas.
// Cada uno ve lo suyo enseguida y adivina que el otro sigue apretando lo mismo. Cuando llega lo que apreto de verdad,
// se vuelve a ese cuadro y se rehace (rollback). Por eso Pelea.paso no puede usar Math.random ni nada que cambie de un aparato a otro.
const VERSION_RED = 4;                                   // subirlo cuando cambien golpes, poderes o reglas: los dos tienen que tener lo mismo
const EN_CASA = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
const SERVIDOR = EN_CASA ? `http://${location.hostname}:3000` : 'https://pinas-en-trinidad.onrender.com';
// Los botones de un cuadro van en un numero de 0 a 511, que es lo que acepta el servidor: 3 rumbos x 4 alturas x los golpes.
// Los tres botones de armas van aparte, de 384 en adelante, solos o con PIÑA o CUBRE. Si se aprieta PATADA o PODER, el del arma espera: asi nunca tapa un golpe
const LETRA = ['pina', 'patada', 'cubre', 'poder', 'corre'], DE_ARMA = ['usa', 'agarra', 'cambia'], ARMADO = 384;
const aNumero = c => { const m = (c.izq && !c.der ? 1 : c.der && !c.izq ? 2 : 0) + 3 * ((c.arr ? 1 : 0) + (c.aba ? 2 : 0)), w = c.patada || c.poder ? -1 : DE_ARMA.findIndex(k => c[k]); return w < 0 ? m + 12 * LETRA.reduce((a, k, i) => a | (c[k] ? 1 << i : 0), 0) : ARMADO + m + 12 * (w * 3 + (c.pina ? 1 : c.cubre ? 2 : 0)); };
const aBotones = n => { const c = { ...VACIO }, de = n >= ARMADO; if (de) n -= ARMADO; const m = n % 12, g = n / 12 | 0; c.izq = +(m % 3 === 1); c.der = +(m % 3 === 2); c.arr = (m / 3 | 0) & 1; c.aba = (m / 3 | 0) >> 1; if (de) { c[DE_ARMA[g / 3 | 0] || 'usa'] = 1; c.pina = +(g % 3 === 1); c.cubre = +(g % 3 === 2); } else LETRA.forEach((k, i) => { c[k] = g >> i & 1; }); return c; };
const ATRAS = 16, GUARDA = 32;                           // ATRAS: cuantos cuadros se puede adivinar antes de esperar al otro
const semillero = s => { const f = () => { f.s = f.s + 0x6D2B79F5 | 0; let t = Math.imul(f.s ^ f.s >>> 15, 1 | f.s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.s = s | 0; return f; };

/* foto de la pelea para poder volver atras */
const copiaDe = v => Array.isArray(v) ? v.map(q => ({ ...q })) : v && typeof v === 'object' && !(v instanceof Peleador) ? { ...v } : v;   // los peleadores se dejan como referencia
const FIJO = new Set(['m', 'P', 'p', 'hojas', 'ia']);
const sacaFoto = o => { const r = {}; for (const k in o) if (!FIJO.has(k)) r[k] = copiaDe(o[k]); return r; };
const poneFoto = (o, r) => { for (const k in o) if (!FIJO.has(k) && !(k in r)) delete o[k]; for (const k in r) o[k] = copiaDe(r[k]); };
function huella(f) {                                     // un numero que resume la pelea: si difiere, las pantallas dejaron de coincidir
  let h = 7; const u = v => { h = Math.imul(h ^ (Math.round((+v || 0) * 1000) | 0), 16777619) >>> 0; };
  u(f.s / 1000); for (const k of ['reloj', 'ft', 'pausa', 'prox', 'round']) u(f.j[k]); u(f.j.booster?.x); u(f.j.tiros.length); u(f.j.castigo); u(f.j.etapa); for (const q of f.j.armas) { u(q.x); u(q.y); u(q.k.length); } for (const q of f.j.peligros) { u(q.x); u(q.t); }
  for (const p of f.P) { for (const k of ['x', 'y', 'vx', 'vy', 'd', 'vida', 't', 'carga', 'forma', 'atur', 'ganados', 'quema', 'hasta']) u(p[k]); for (const c of p.e + (p.arma || '')) u(c.charCodeAt(0)); } return h;
}

class Partida {
  constructor(d, red) {
    this.n = d.n; this.yo = d.yo; this.red = red; const M = MAPAS[d.mapa] || MAPAS[0], [a, b] = d.J.map(limpia);
    if (JSON.stringify(a.aspecto) === JSON.stringify(b.aspecto)) b.aspecto = aspectoAlterno(a.aspecto);
    this.mapa = M; this.susto = []; this.dado = semillero(d.semilla);
    this.j = new Pelea(Object.assign(Object.create(M), { paso: s => { this.susto = s || []; } }), new Peleador(a.p, a.aspecto, 0, false), new Peleador(b.p, b.aspecto, 1, false), { clima: Clima.limpia(d.J[0].aspecto?.clima) });   // lo que se mueve en el mapa es adorno y va por su cuenta
    this.demora = Math.max(2, Math.min(5, Math.round((red.ms || 120) / 16.7 - 6)));   // cuadros que se atrasa lo propio para disimular la distancia
    this.f = 0; this.tope = 0; this.mio = Array(this.demora).fill(0); this.suyo = []; this.usado = []; this.fotos = []; this.malo = Infinity; this.mandado = 0; this.junta = VACIO; this.rehechos = 0;
    this.ventaja = 0; this.suVentaja = 0; this.freno = 0; this.trabado = 0; this.sonado = []; this.prueba = 60; this.mias = {}; this.suyas = {};
  }
  simula() {
    const f = this.f, j = this.j, otra = f < this.tope, yo = this.mio[f], el = f < this.suyo.length ? this.suyo[f] : this.suyo[this.suyo.length - 1] || 0;
    this.fotos[f % GUARDA] = { f, s: this.dado.s, j: sacaFoto(j), P: j.P.map(sacaFoto) }; this.usado[f] = el;
    // al rehacer no se repite un sonido ni una vibracion que ya salio
    const nuevo = q => { if (otra && this.sonado.some(s => s[0] === q && Math.abs(s[1] - f) < 9)) return false; this.sonado.push([q, f]); if (this.sonado.length > 60) this.sonado.shift(); return true; };
    const S = Sonido.suena, D = dado; Sonido.suena = n => { if (nuevo(n)) S.call(Sonido, n); }; dado = this.dado; antesDeVibrar = l => nuevo('v' + l);
    try { const A = aBotones(yo), B = aBotones(el); j.paso(this.yo ? [B, A] : [A, B]); } finally { Sonido.suena = S; dado = D; antesDeVibrar = null; }
    this.f++; this.tope = Math.max(this.tope, this.f);
  }
  rehace() {
    if (this.malo >= this.f) { this.malo = Infinity; return; } const F = this.fotos[this.malo % GUARDA], hasta = this.f; this.malo = Infinity; if (!F) return;
    this.rehechos++; this.dado.s = F.s; poneFoto(this.j, F.j); this.j.P.forEach((p, i) => poneFoto(p, F.P[i])); this.f = F.f; while (this.f < hasta && !this.j.termino) this.simula();
  }
  paso(C) {
    if (this.j.termino) return; this.junta = suma(this.junta, C); this.rehace(); this.mapa.paso(this.susto); this.susto = [];
    if (!this.j.termino) {
      if (this.f - this.suyo.length >= ATRAS) {          // no llega nada del otro: se espera
        this.trabado++; if (this.trabado === 8) this.red.mide?.(); this.despacha(); if (this.trabado % 60 === 0) this.red.emite('pide', [this.n, this.suyo.length]); if (this.trabado > 60 * 25) this.red.corta(this.red.floja ? 'Se cortó la pelea: revisá tu conexión' : 'Tu rival dejó de responder'); return;
      }
      this.trabado = 0;
      const de = (this.ventaja - this.suVentaja) / 2; if (--this.freno <= 0 && de > .8) { this.ventaja--; this.suVentaja++; this.freno = this.f < 110 ? 3 : 20; this.despacha(); return; }   // el que va adelantado afloja un cuadro
      this.mio.push(aNumero(this.junta)); this.junta = VACIO; this.simula();
    }
    while (this.prueba < this.f && this.prueba <= this.suyo.length) { const F = this.fotos[this.prueba % GUARDA], c = this.prueba; this.prueba += 60; if (F?.f === c) { const h = huella(F); this.mias[c] = h; this.red.emite('ve', [this.n, c, h]); this.compara(c); } }
    this.despacha(!!this.j.termino); if (this.j.termino) { pPelea.quieto = false; pPelea.i = 0; }
  }
  despacha(ya) {                                         // enseguida si cambio algo; si no, cada cuatro cuadros alcanza
    const L = this.mio, m = this.mandado, pend = L.length - m; if (!pend || !this.red.viva) return;
    if (ya || pend >= 4 || L.slice(m).some((v, i) => v !== (L[m + i - 1] ?? 0))) this.manda(m);
  }
  manda(desde) { const L = this.mio.slice(desde, desde + 600); if (this.red.emite('e', [this.n, desde, L, this.f, Math.round(this.ventaja * 10) / 10])) this.mandado = Math.max(this.mandado, desde + L.length); }
  llega([n, desde, L, f, v]) {
    if (n !== this.n) return; if (desde > this.suyo.length) { this.red.emite('pide', [this.n, this.suyo.length]); return; }
    for (let i = this.suyo.length - desde; i < L.length; i++) { const k = desde + i; this.suyo[k] = L[i]; if (k < this.f && this.usado[k] !== L[i]) this.malo = Math.min(this.malo, k); }
    this.ventaja += (this.f - f - this.ventaja) * .2; this.suVentaja += (v - this.suVentaja) * .2;
  }
  ve([n, c, h]) { if (n === this.n) { this.suyas[c] = h; this.compara(c); } }
  compara(c) { const a = this.mias[c], b = this.suyas[c]; if (a === undefined || b === undefined) return; delete this.mias[c]; delete this.suyas[c]; if (a !== b) this.red.corta('Las pantallas dejaron de coincidir. Creen otra sala'); }
  dibuja(g) {
    const p = this.j.P[this.yo], x = Math.round(p.x), y = Math.round(this.j.m.piso + p.y - 100 + (tic & 16 ? 1 : 0));   // flechita para saber cual es uno
    if (!this.j.termino && this.j.fase !== 'bici') { for (const [q, c] of [[1, '#16101e'], [0, '#ffd23f']]) { g.fillStyle = c; for (let i = 0; i < 5; i++) { const w = 9 - i * 2; g.fillRect(x - (w >> 1) - q, y + i - q, w + 2 * q, 1 + 2 * q); } } if (this.j.fase === 'entra') letra(g, 'VOS', x, y - 13, { al: .5, c: '#ffd23f' }); }
    if (this.red.ms) letra(g, this.red.ms + ' ms', W / 2, H - 13, { al: .5, c: this.red.ms < 130 ? '#8fe08a' : this.red.ms < 220 ? '#ffd23f' : '#ff6a4a' });
    if (this.j.termino) return; const floja = this.red.floja, quieta = this.trabado > 40;   // si el que anda mal es uno, se lo dice; si no, se espera al otro
    if (floja) { letra(g, 'REVISÁ TU CONEXIÓN', W / 2, quieta ? 116 : H - 27, { f: 'g', al: .5, c: '#ff8a6a' }); if (quieta && !this.red.viva) letra(g, 'Reconectando' + '.'.repeat(1 + (tic >> 5) % 3), W / 2, 128, { al: .5 }); }
    else if (quieta) letra(g, 'ESPERANDO AL RIVAL', W / 2, 120, { f: 'g', al: .5, c: '#ffd23f' });
  }
}
// Lo que manda el otro no se usa sin revisar: solo valores que existen en la pantalla de personalizar
function limpia({ id, nombre, aspecto }) {
  const q = PERSONAJES.find(p => p.id === id) || PERSONAJES[0], a = { ...q.a }; if (!q.libre) return { p: { ...q }, aspecto: a };
  for (const [k, , L] of OPCIONES) if (L.includes(aspecto?.[k])) a[k] = aspecto[k];
  const s = [...String(nombre || '')].filter(h => h === ' ' || pNombre.T.some(t => t.includes(h))).slice(0, pNombre.MAX).join('').trim(); return { p: { ...q, nombre: s || q.deFabrica }, aspecto: a };
}

/* la conexion y la sala */
const MALA = 320, DEMORA = 650;                          // ms de ida y vuelta desde los que la conexion propia se avisa, y cuanto se espera una respuesta
const Red = {
  s: null, sala: null, yo: 0, hay: false, partida: null, ms: 0, n: 0, clave: null, pend: 0,
  get floja() { return !this.viva || this.ms > MALA || (this.pend > 0 && performance.now() - this.pend > DEMORA); },   // la conexion propia con el servidor: cortada, lenta o sin respuesta
  get viva() { return !!this.s?.connected; },
  emite(ev, d) { if (!this.viva) return false; this.s.emit(ev, d); return true; },
  repasa() { const p = this.partida; if (!p) return; this.emite('pide', [p.n, p.suyo.length]); p.manda(Math.max(0, p.mandado - 120)); },   // despues de un corte se vuelve a mandar lo ultimo
  conecta() {
    if (this.s) { if (!this.s.active) this.s.connect(); return; } if (typeof io === 'undefined') return;
    this.clave = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    const s = this.s = io(SERVIDOR, { transports: ['websocket', 'polling'], tryAllTransports: true, reconnectionDelay: 500, reconnectionDelayMax: 4000, timeout: 70000 });   // gratis en Render: si estaba dormido, despertarlo lleva cerca de un minuto
    s.on('connect', () => { this.pend = 0; this.mide(); if (this.sala) s.emit('volver', { codigo: this.sala, clave: this.clave, n: this.n }, r => { if (r.mal) this.corta('Se cortó la sala: revisá tu conexión'); else this.repasa(); }); });
    s.on('disconnect', por => { this.pend = 0; if (por !== 'io server disconnect') return; this.corta('Se cortó la conexión'); setTimeout(() => { if (P === pOnline) this.conecta(); }, 1500); });
    s.on('sala', d => { this.hay = d.hay; this.yo = d.yo; if (d.hay && P === pOnline && P.e === 'sala') { Sonido.suena('agarra'); avisa('¡Llegó tu rival!'); va(pElige); } });
    s.on('arranca', d => { if (!this.sala || d.n <= this.n) return; this.n = d.n; this.yo = d.yo; this.partida = new Partida(d, this); Sonido.suena('acepta'); va(pPelea, this.partida); });
    s.on('e', d => this.partida?.llega(d)); s.on('ve', d => this.partida?.ve(d)); s.on('pide', ([n, k]) => { if (this.partida?.n === n) this.partida.manda(k); });
    s.on('corte', () => avisa('Se le cortó a tu rival. Esperando...')); s.on('volvio', () => { avisa('Tu rival volvió'); this.repasa(); });
    s.on('fin', m => this.corta(m, true)); setInterval(() => this.mide(), 1000);
  },
  mide() { if (!this.viva || (this.pend && performance.now() - this.pend < 6000)) return; const t = this.pend = performance.now(); this.s.emit('eco', () => { if (this.pend !== t) return; this.pend = 0; const m = performance.now() - t; this.ms = Math.round(this.ms ? this.ms * .7 + m * .3 : m); }); },
  olvida() { this.sala = null; this.hay = false; this.partida = null; this.n = 0; pPelea.red = null; },
  pide(ev, d, bien) {
    const t = this.turno = {}; this.s.timeout(8000).emit(ev, { clave: this.clave, version: VERSION_RED, ...d }, (e, r) => {
      if (this.turno !== t) { if (!e && r.codigo && !this.sala) this.emite('salir'); return; }   // se arrepintio mientras esperaba
      if (e || r.mal) { Sonido.suena('cubre'); pOnline.dice(e ? 'El servidor no contesta. Probá otra vez' : r.mal); return; } this.sala = r.codigo; this.n = 0; bien();
    });
  },
  crea() { this.pide('crear', {}, () => { this.yo = 0; this.hay = false; pOnline.pasa('sala'); }); },
  entra(codigo) { this.pide('entrar', { codigo }, () => { this.yo = 1; this.hay = true; Sonido.suena('agarra'); va(pElige); }); },
  listo() { const p = PERSONAJES[elegidos[0]]; if (!this.emite('listo', { id: p.id, nombre: p.nombre.slice(0, 14), aspecto: { ...aspectoDe(p), clima: Clima.texto() }, mapa: mapaN })) { avisa('Reconectando, probá de nuevo'); return; } va(pOnline, 'espera'); },
  sale() { Sonido.suena('vuelve'); this.emite('salir'); this.olvida(); va(pOnline); },
  corta(m, yaCerro) { if (!this.sala) return; if (!yaCerro) this.emite('salir'); this.olvida(); Sonido.suena('cubre'); va(pOnline, 'menu', m); },
};

/* pantalla: crear una sala, entrar con un codigo y esperar */
const pOnline = {
  T: ['123', '456', '789', '<0'], LARGO: 4, i: 0, e: 'menu',
  entra(e = 'menu', m = '') { Sonido.tema = 'menu'; this.pasa(e); this.m = m; Red.conecta(); },
  pasa(e) { this.e = e; this.t = 0; this.m = ''; this.s = ''; this.f = 0; this.c = 0; this.ocupado = 0; },
  dice(m) { this.m = m; this.s = ''; this.ocupado = 0; },
  hace(i) { this.i = i; if (!Red.viva) { Sonido.suena('cubre'); return; } if (this.ocupado) return; Sonido.suena('acepta'); this.m = ''; if (i) this.pasa('codigo'); else { this.ocupado = 1; Red.crea(); } },
  pone(h) {
    if (this.ocupado) return; if (h === '<') { this.s = this.s.slice(0, -1); Sonido.suena('vuelve'); return; } this.m = ''; this.s += h; Sonido.suena('mueve');
    if (this.s.length === this.LARGO) { if (!Red.viva) return this.dice('Sin conexión. Esperá un momento'); this.ocupado = 1; Red.entra(this.s); }   // con el ultimo numero ya entra
  },
  tecla(e) { if (this.e !== 'codigo' || e.ctrlKey || e.altKey || e.metaKey) return false; if (/^\d$/.test(e.key)) { this.pone(e.key); return true; } if (e.key === 'Backspace') { this.pone('<'); return true; } return false; },
  atras() {
    if (this.e === 'menu') { Red.turno = null; Red.s?.disconnect(); Sonido.suena('vuelve'); va(pTitulo); } else if (this.e === 'codigo') { Red.turno = null; Sonido.suena('vuelve'); this.pasa('menu'); }
    else if (this.e === 'espera') { Red.emite('nolisto'); Sonido.suena('vuelve'); va(pElige); } else Red.sale();
  },
  paso(n) {
    MAPAS[pTitulo.m].paso(); this.t++; if (n.no) return this.atras();
    if (this.e === 'menu') { if (n.arr || n.aba) { this.i = 1 - this.i; Sonido.suena('mueve'); } if (n.ok) this.hace(this.i); }
    else if (this.e === 'codigo') { if (n.izq || n.der) { this.c = vuelta(this.c, n.der ? 1 : -1, this.T[this.f].length); Sonido.suena('mueve'); } if (n.arr || n.aba) { this.f = vuelta(this.f, n.aba ? 1 : -1, 4); this.c = Math.min(this.c, this.T[this.f].length - 1); Sonido.suena('mueve'); } if (n.ok) this.pone(this.T[this.f][this.c]); }
  },
  dibuja() {
    MAPAS[pTitulo.m].dibuja(G); G.fillStyle = 'rgba(30,18,52,.55)'; G.fillRect(0, 0, W, H); const puntos = '.'.repeat(1 + (tic >> 5) % 3), L = { f: 'g', al: .5 };
    letra(G, 'ONLINE', W / 2, 12, { ...L, z: 2, c: '#ffd23f' });
    if (this.e === 'menu') {
      ['CREAR SALA', 'ENTRAR CON CÓDIGO'].forEach((s, i) => { const y = 72 + i * 32, on = i === this.i, ya = Red.viva; panel(W / 2 - 92, y, 184, 22, !ya ? '#2a2236' : on ? '#c9343a' : '#33234a', ya && on ? '#ffd23f' : '#8a7a98'); letra(G, s, W / 2, y + 8, { ...L, b: null, c: ya ? '#ffffff' : '#a894bc' }); zona(W / 2 - 92, y - 3, 184, 28, () => this.hace(i)); });
      if (typeof io === 'undefined') letra(G, 'No se pudo cargar el modo online', W / 2, 142, { al: .5, c: '#ff6a4a' });
      else if (!Red.viva) { letra(G, 'Conectando con el servidor' + puntos, W / 2, 142, { al: .5, c: '#ffd23f' }); if (this.t > 240) letra(G, this.t > 6000 ? 'No contesta. Fijate si tenés internet' : 'Si estaba dormido, tarda más o menos un minuto', W / 2, 154, { al: .5 }); }
      else letra(G, this.ocupado ? 'Creando la sala' + puntos : 'Uno crea la sala y el otro entra con el código', W / 2, 142, { al: .5 });
      if (this.m) letra(G, this.m, W / 2, 168, { al: .5, c: '#ff8a6a' });
    } else if (this.e === 'codigo') {
      for (let k = 0; k < this.LARGO; k++) { const x = 62 + k * 30; panel(x, 84, 24, 32, '#1e1430', k === this.s.length && tic & 16 ? '#ffd23f' : '#8a7a98'); if (this.s[k]) letra(G, this.s[k], x + 12, 94, { ...L, z: 2, b: null, c: '#8fe6ff' }); }
      letra(G, 'Escribí el código', 119, 62, { al: .5 }); letra(G, this.ocupado ? 'Entrando' + puntos : this.m, 119, 124, { al: .5, c: this.ocupado ? '#ffd23f' : '#ff8a6a' });
      this.T.forEach((t, f) => [...t].forEach((h, c) => { const x = 232 + c * 36, y = 46 + f * 36, on = f === this.f && c === this.c, bo = h === '<'; panel(x, y, 31, 31, on ? '#c9343a' : bo ? '#8a4a2e' : '#5a4a78', on ? '#ffd23f' : '#8a7a98'); if (bo) letra(G, 'Borrar', x + 16, y + 9, { al: .5, b: null }); else letra(G, h, x + 16, y + 9, { ...L, z: 2, b: null }); zona(x - 2, y - 2, 36, 36, () => { this.f = f; this.c = c; this.pone(h); }); }));
    } else if (this.e === 'sala') {
      letra(G, 'Pasale este código a tu rival', W / 2, 54, { al: .5 }); panel(W / 2 - 84, 72, 168, 54, '#1e1430', '#ffd23f'); letra(G, Red.sala || '', W / 2 + 2, 84, { ...L, z: 4, b: null, c: '#8fe6ff' });
      letra(G, (Red.viva ? 'Esperando que entre' : 'Reconectando') + puntos, W / 2, 138, { al: .5, c: '#ffd23f' });
    } else { letra(G, 'LISTO', W / 2, 80, { ...L, z: 2, c: '#8fe08a' }); letra(G, 'Esperando que tu rival esté listo' + puntos, W / 2, 108, { al: .5 }); }
    volver(() => this.atras()); pie({ menu: 'Flechas para moverte · Enter para elegir · Esc para volver', codigo: 'Escribí los cuatro números · Esc para volver', sala: 'Esc para cerrar la sala', espera: 'Esc para cambiar de peleador' }[this.e], { menu: 'Tocá para elegir', codigo: 'Tocá los cuatro números', sala: 'Volver cierra la sala', espera: 'Volver para cambiar de peleador' }[this.e]);
  }
};
if (/(github\.io|xn--piasentrinidad-rnb\.com)$/.test(location.hostname)) fetch(SERVIDOR + '/salud', { mode: 'no-cors' }).catch(() => { });   // lo va despertando mientras se mira el menu
