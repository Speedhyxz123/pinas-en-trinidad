// Pantallas, controles y reloj principal
const NOMBRE = ['PIÑAS EN', 'TRINIDAD'];
const cv = document.getElementById('juego'), G = cv.getContext('2d'); let ESC = 1;   // ESC: pixeles reales por cada pixel del juego
// Lo que se ve de verdad. Al girar, algunos telefonos dan medidas viejas por un rato: por eso se vuelve a mirar seguido (en cuadro)
const vista = () => { const v = window.visualViewport; return v && v.width > 50 ? [v.offsetLeft, v.offsetTop, v.width, v.height] : [0, 0, innerWidth, innerHeight]; };
let vistaDe = '';
function ajusta() {
  const [vx, vy, vw, vh] = vista(), B = document.body, M = document.getElementById('marco').style; vistaDe = [vx, vy, vw, vh, devicePixelRatio] + ''; ANCHO = vw; ALTO = vh;
  M.left = vx + 'px'; M.top = vy + 'px'; M.width = vw + 'px'; M.height = vh + 'px';
  const parado = vh > vw, arriba = tactil && parado; B.classList.toggle('acostado', !parado); B.classList.toggle('vertical', arriba); B.classList.toggle('gira', hayQueGirar());
  const d = window.devicePixelRatio || 1, k = Math.min(vw * d / W, vh * d / H), n = Math.floor(k), z = (!tactil && n >= 2 && n / k > .94 ? n : k) / d;   // llena la pantalla; en la PC, si casi no se pierde nada, escala entera para pixeles parejos
  const x = Math.round((vw - W * z) / 2 * d) / d, y = arriba ? 52 : Math.round((vh - H * z) / 2 * d) / d; cv.style.width = W * z + 'px'; cv.style.height = H * z + 'px'; cv.style.left = x + 'px'; cv.style.top = y + 'px';   // siempre al medio
  for (const [q, v] of [['alto', H * z], ['vh', vh / 100], ['vw', vw / 100], ['reloj', y + 27 * z]]) B.style.setProperty('--' + q, v + 'px');
  B.classList.toggle('justo', x < 66 && y < 52);         // justo: no sobra lugar para la pausa y va abajo del reloj
  // el lienzo tiene la resolucion de la pantalla: los pixeles del juego siguen grandes y los boosters se ven con todo su detalle
  ESC = Math.max(2, Math.min(6, Math.ceil(z * d - .01))); cv.width = W * ESC; cv.height = H * ESC; G.setTransform(ESC, 0, 0, ESC, 0, 0); G.imageSmoothingEnabled = false;
  cv.style.imageRendering = Math.abs(ESC - z * d) < .01 || ESC < z * d ? 'pixelated' : 'auto';
}
addEventListener('resize', ajusta); addEventListener('orientationchange', () => { for (const t of [80, 350, 800]) setTimeout(ajusta, t); }); for (const e of ['resize', 'scroll']) window.visualViewport?.addEventListener(e, ajusta); ajusta();   // algunos telefonos avisan antes de terminar de girar
const fondo = document.getElementById('fondo').getContext('2d'); fondo.imageSmoothingQuality = 'low';
function bordes() { fondo.drawImage(cv, 0, 0, 32, 18); fondo.fillStyle = 'rgba(22,16,30,.62)'; fondo.fillRect(0, 0, 32, 18); }   // lo que sobra a los costados toma los colores del mapa

/* letras */
const hojaL = imagen('letras.png'), tintes = new Map();
function tinte(c) { if (!tintes.has(c)) { const q = document.createElement('canvas'); q.width = 512; q.height = 160; const g = q.getContext('2d'); g.drawImage(hojaL, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = c; g.fillRect(0, 0, 512, 160); tintes.set(c, q); } return tintes.get(c); }
const ancho = (s, f = 'c') => [...s].reduce((a, h) => a + (LETRAS[f].l[h] || LETRAS[f].l['?'])[2], 0);
function letra(g, s, x, y, { f = 'c', c = '#ffffff', al = 0, z = 1, b = '#16101e' } = {}) {
  s = String(s); y += (f === 'g' ? -2 * z : 1); const L = LETRAS[f], x0 = Math.round(x - ancho(s, f) * z * al), pon = (t, dx, dy) => { let q = x0 + dx; for (const h of s) { const [a, o, w] = L.l[h] || L.l['?']; g.drawImage(t, a, o, w + 1, L.alto, q, y + dy, (w + 1) * z, L.alto * z); q += w * z; } };
  if (b) { const t = tinte(b); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) pon(t, i * z, j * z); if (z > 1) pon(t, z, 2 * z); } pon(tinte(c), 0, 0);
}
function panel(x, y, w, h, c = '#33234a', b = '#f0e9da') { G.fillStyle = '#16101e'; G.fillRect(x - 2, y - 2, w + 4, h + 4); G.fillStyle = b; G.fillRect(x - 1, y - 1, w + 2, h + 2); G.fillStyle = c; G.fillRect(x, y, w, h); }

/* raton y dedo en los menus */
let previo = null, zonas = [], raton = [];                 // raton: los toques esperan turno, asi no se pierde ninguno
const donde = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
const enZona = (x, y) => zonas.findLast ? zonas.findLast(z => x >= z[0] && y >= z[1] && x < z[0] + z[2] && y < z[1] + z[3]) : zonas.filter(z => x >= z[0] && y >= z[1] && x < z[0] + z[2] && y < z[1] + z[3]).pop();
cv.addEventListener('pointerdown', e => { Sonido.prende(); const z = enZona(...donde(e)); if (z) raton.push(z[4]); });
cv.addEventListener('pointermove', e => { cv.style.cursor = enZona(...donde(e)) ? 'pointer' : 'default'; });
const suma = (a, b) => Object.fromEntries(Object.keys(VACIO).map(k => [k, a[k] | b[k]]));

/* pantallas */
let P, tic = 0, modo = 1, elegidos = [0, 1], mapaN = 0;
const va = (p, ...a) => { P = p; zonas = []; raton = []; p.entra?.(...a); };
const zona = (x, y, w, h, f) => zonas.push([x, y, w, h, f]);
const pie = (s, t) => { if (tactil && t) s = t; G.fillStyle = 'rgba(22,16,30,.82)'; G.fillRect(0, H - 14, W, 14); letra(G, s, W / 2, H - 14, { al: .5, b: null, c: '#f0e9da' }); };
const volver = f => { panel(6, 5, 42, 12, '#33234a', '#8a7a98'); letra(G, '< Volver', 27, 5, { al: .5, b: null }); zona(0, 0, 56, 24, () => { Sonido.suena('vuelve'); f(); }); };
const muneco = (a, x, y, d = 1, an = 'posa', t = tic) => { G.save(); G.translate(x, y); if (d < 0) G.scale(-1, 1); hojaDe(a).pon(G, an, t); G.restore(); };
const vuelta = (n, d, m) => (n + d + m) % m;

const pTitulo = {
  i: 0, m: entero(Math.random() * MAPAS.length), entra() { reto = null; Sonido.tema = 'menu'; },
  get L() { return ['uno', ...(telefono ? [] : ['dos']), 'online', 'viste', 'rival', 'sonido', 'controles', 'movs', 'ayuda']; },   // en telefono no se juega de a dos (pedido del usuario)
  texto: k => ({ uno: 'UN JUGADOR', dos: 'DOS JUGADORES', online: 'ONLINE', viste: 'PERSONALIZAR', rival: 'RIVAL: ' + NIVELES[memoria.dificultad].nombre, sonido: 'SONIDO: ' + ['NO', 'SIN MÚSICA', 'SÍ'][memoria.sonido], controles: 'CONTROLES', movs: 'MOVIMIENTOS', ayuda: 'CÓMO SE JUEGA' })[k],
  hace(i, s = 1) {
    this.i = i; const k = this.L[i]; Sonido.suena('acepta'); if (k === 'online') va(pRed); else if (k === 'uno' || k === 'dos') { modo = k === 'dos' ? 2 : 1; va(modo === 1 ? pModos : pDos); } else if (k === 'viste') va(pElige, true); else if (k === 'rival') { memoria.dificultad = vuelta(memoria.dificultad, s, 3); guarda(); } else if (k === 'sonido') { memoria.sonido = vuelta(memoria.sonido, s, 3); Sonido.nivel(); guarda(); } else va({ controles: pControles, movs: pMovs, ayuda: pAyuda }[k]);
  },
  paso(n) { MAPAS[this.m].paso(); if (tic % 900 === 899) this.m = vuelta(this.m, 1, MAPAS.length); if (n.arr || n.aba) { this.i = vuelta(this.i, n.aba ? 1 : -1, this.L.length); Sonido.suena('mueve'); } if (n.ok) this.hace(this.i); else if ((n.izq || n.der) && ['rival', 'sonido'].includes(this.L[this.i])) this.hace(this.i, n.der ? 1 : -1); },
  dibuja() {
    MAPAS[this.m].dibuja(G); G.fillStyle = 'rgba(30,18,52,.42)'; G.fillRect(0, 0, W, H);
    const F = PERSONAJES.filter(p => !p.libre).reverse(); muneco(aspectoDe(F[(this.m * 2) % F.length]), 62, 206, 1, 'quieto'); muneco(aspectoDe(F[(this.m * 2 + 1) % F.length]), W - 62, 206, -1, 'quieto');
    const b = Math.round(Math.sin(tic * .05) * 1.5); letra(G, NOMBRE[0], W / 2, 14 + b, { f: 'g', z: 2, al: .5 }); letra(G, NOMBRE[1], W / 2, 38 + b, { f: 'g', z: 4, al: .5, c: '#ffd23f' });
    this.L.forEach((k, i) => {
      const n = this.L.length, an = 116 / n, y = 82 + i * an | 0, h = n > 7 ? 11 : 13, on = i === this.i, x = W / 2 - 78, m = h - 11 >> 1; panel(x, y, 156, h, on ? '#c9343a' : '#33234a', on ? '#ffd23f' : '#8a7a98'); zona(x, y - 2, 156, an, () => this.hace(i));
      letra(G, this.texto(k), W / 2, y + 2 + m, { f: 'g', al: .5, b: on ? '#16101e' : null });
    });
    pie(joysticks().length ? 'Joystick listo · ' + nomBoton(joysticks()[0], 0) + ' para elegir' : 'Flechas para moverte · Enter para elegir', 'Tocá para elegir');
  }
};
const pAyuda = {
  h: 0, entra() { this.h = 0; }, otra() { this.h = 1 - this.h; Sonido.suena('mueve'); },
  paso(n) { MAPAS[pTitulo.m].paso(); if (n.no || (n.ok && this.h)) { Sonido.suena('vuelve'); va(pTitulo); } else if (n.ok || n.izq || n.der) this.otra(); },
  armas() {                                              // segunda hoja
    const T = memoria.teclas, bo = (k, s) => tactil ? 'Botón ' + s + '.' : `${nomTecla(T[0][k])}, o ${nomTecla(T[1][k])} el jugador 2.`;
    [['Agarrar', bo('agarra', 'AGARRAR') + ' Parate al lado. Otra vez, la tira.'], ['Usar', bo('usa', 'USAR')], ['Cambiar', bo('cambia', 'CAMBIAR') + ' Por la que está en el piso.'], ['De cerca', 'Palo y cuchillo: los tenés hasta que termina el round.'], ['De lejos', 'Las otras: se usan una vez y desaparecen.']].forEach(([a, b], i) => { letra(G, a, 28, 31 + i * 12, { b: null, c: '#ffd23f' }); letra(G, b, 78, 31 + i * 12, { b: null }); });
    Object.entries(ARMAS).forEach(([k, A], i) => { const x = 76 + i % 3 * 116, y = 96 + (i / 3 | 0) * 40; G.fillStyle = '#4a3866'; G.fillRect(x - 54, y, 108, 37); ponArma(G, k, x, y + (k === 'honda' ? 11 : 9), k === 'honda' ? 1.57 : 0); letra(G, A.nombre, x, y + 16, { al: .5, b: null, c: '#ffd23f' }); letra(G, A.dato, x, y + 25, { al: .5, b: null }); });
    letra(G, 'El clima se elige con el mapa y no cambia la pelea', W / 2, 180, { al: .5, b: null, c: '#8fe6ff' });
  },
  dibuja() {
    MAPAS[pTitulo.m].dibuja(G); panel(18, 26, W - 36, 170); letra(G, this.h ? 'LAS ARMAS' : 'CÓMO SE JUEGA', W / 2 + 10, 10, { f: 'g', al: .5, c: '#ffd23f' }); volver(() => va(pTitulo));
    boton(this.h ? '< ANTES' : 'ARMAS >', W - 84, 5, 76, true, () => this.otra()); pie(this.h ? 'Costados: la otra hoja · Enter para volver' : 'Costados o Enter: las armas · Esc para volver', 'Tocá Volver para salir'); if (this.h) return this.armas();
    const F = [['Ganar', 'Dejá al rival sin vida. Gana el primero que se lleva dos rounds.'], ['Correr', tactil ? 'Mantené el botón CORRE, o llevá la palanca bien lejos.' : 'Tocá dos veces hacia un costado.'], ['Golpes', 'Apuntá para un lado mientras pegás y sale otro golpe.'], ['Combos', 'Están todos en MOVIMIENTOS, en el menú o en la pausa.'], ['Agachado', 'Piña es un gancho. Patada es una barrida.'], ['Lugares', 'Artigas, cañones, hotel y ómnibus también pegan: mirá el piso.'], ['Cubrirse', 'La barrida se cubre agachado.'], ['Poder', 'Crece de a poco y con cada golpe que pegás.  ' + (tactil ? 'Botón celeste' : 'Teclas ' + nomTecla(memoria.teclas[0].poder) + ' y ' + nomTecla(memoria.teclas[1].poder))]];
    F.forEach(([a, b], i) => { letra(G, a, 28, 29 + i * 12, { b: null, c: '#ffd23f' }); letra(G, b, 84, 29 + i * 12, { b: null }); });
    letra(G, 'Boosters: saltan por el mapa y el que los toca se los queda todo el round', W / 2, 129, { al: .5, b: null, c: '#ffd23f' });
    Object.values(BOOSTERS).forEach((B, i) => { const x = 54 + i * 69; ponBooster(G, Object.keys(BOOSTERS)[i], x, 154, { escala: .045 }); letra(G, B.nombre, x, 168, { al: .5, b: null }); letra(G, B.efecto, x, 178, { al: .5, b: null, c: '#c9b8dc' }); });
  }
};
const barras = (p, x, y, L = 10, an = 9) => [['Velocidad', p.vel, '#7fb83a'], ['Fuerza', p.fuerza, '#e0524a'], ['Vida', p.vida, '#f2c230']].forEach(([s, v, c], j) => { const h = an > 7 ? 14 : 11; letra(G, s, x, y + j * h, { b: null }); for (let k = 0; k < L; k++) { G.fillStyle = k < Math.round((v - .65) / .7 * L) ? c : '#1e1430'; G.fillRect(x + 52 + k * an, y + 2 + j * h, an - 2, 7); } });
const pElige = {
  get L() { const I = PERSONAJES.map((p, i) => i), F = I.filter(i => PERSONAJES[i].libre); return this.solo ? F : [...I.filter(i => !PERSONAJES[i].libre), ...F]; },   // para personalizar, solo los en blanco
  entra(solo) { this.solo = !!solo; this.turno = 0; this.i = elegidos[0]; if (!this.L.includes(this.i)) this.i = this.L[0]; Sonido.tema = 'menu'; },
  acepta() {
    Sonido.suena('acepta'); if (Ranked.eligiendo) return Ranked.elegido(this.i); if (this.solo) { elegidos[0] = this.i; return va(pViste, this.i, () => { va(pElige, true); }); }
    if (reto) return Reto.elegido(this.i); elegidos[this.turno] = this.i; if (Red.torneo) return Red.ficha(); if (Red.sala) { if (Red.yo) Red.listo(); else va(pMapa); return; } if (this.turno) va(pMapa); else { this.turno = 1; this.i = elegidos[1]; }
  },
  viste() { if (!PERSONAJES[this.i].libre) { avisa('Solo se personalizan los tres pelados'); return; } const { turno: t, i, solo } = this; Sonido.suena('acepta'); va(pViste, i, () => { va(pElige, solo); this.turno = t; this.i = i; }); },
  atras() { Sonido.suena('vuelve'); if (Ranked.eligiendo) Ranked.seArrepiente(); else if (reto?.tipo === 'torneo') Torneo.atras(); else if (Red.torneo) va(pTorneo); else if (this.turno) { this.turno = 0; this.i = elegidos[0]; } else if (Red.sala) Red.sale(); else va(this.solo ? pTitulo : modo === 2 ? pDos : reto?.tipo === 'torre' ? pTorres : pModos); },
  paso(n) {
    MAPAS[mapaN].paso();
    if (n.izq || n.der) { const L = this.L; this.i = L[vuelta(L.indexOf(this.i), n.der ? 1 : -1, L.length)]; Sonido.suena('mueve'); }
    if ((n.arr || n.aba) && this.L.length > 11) { const L = this.L, k = L.indexOf(this.i); this.i = L[k < 7 ? Math.min(k + 7, L.length - 1) : k - 7]; Sonido.suena('mueve'); }
    if (n.ok) this.acepta(); else if (n.extra) this.viste(); else if (n.no) this.atras();
  },
  dibuja() {
    MAPAS[mapaN].dibuja(G); G.fillStyle = 'rgba(30,18,52,.55)'; G.fillRect(0, 0, W, H);
    const tor = reto?.tipo === 'torneo'; letra(G, this.solo ? 'PERSONALIZAR' : tor ? (reto.J[reto.turno].maq ? 'PELEADOR DE LA MÁQUINA' : 'ELIGE ' + reto.J[reto.turno].nombre) : modo === 3 && !Red.sala ? (this.turno ? 'ELEGÍ EL OTRO' : 'ELEGÍ UNO') : this.turno ? (modo === 2 ? 'ELIGE EL JUGADOR 2' : 'ELEGÍ TU RIVAL') : modo === 2 ? 'ELIGE EL JUGADOR 1' : 'ELEGÍ TU PELEADOR', W / 2, 10, { f: 'g', al: .5, c: '#ffd23f' });
    const p = PERSONAJES[this.i], a = { ...aspectoDe(p), ...(tic % 240 > 150 && p.otra) }, y = 134;   // el que se transforma muestra sus dos formas
    if (this.turno) { muneco(aspectoDe(PERSONAJES[elegidos[0]]), 60, y); muneco(this.i === elegidos[0] ? aspectoAlterno(a) : a, W - 60, y, -1, 'quieto'); } else muneco(a, this.solo ? 98 : 60, y, 1, 'quieto');
    if (!this.turno && !this.solo) { letra(G, '?', W - 60, 72, { f: 'g', z: 4, al: .5, c: '#8a7a98' }); letra(G, tor || Red.torneo ? 'Sale por sorteo' : modo === 2 ? 'Jugador 2' : modo === 3 ? 'Falta el otro' : reto ? 'Tus rivales' : 'Tu rival', W - 60, 112, { al: .5, c: '#d9cbe6' }); }   // el lugar del que falta elegir
    const x = this.solo ? 150 : 112; panel(x, 34, 160, 92); letra(G, p.nombre, x + 80, 38, { f: 'g', al: .5 }); letra(G, p.frase, x + 80, 52, { al: .5, b: null, c: '#d9cbe6' });
    barras(conTipo(p, a), x + 10, 68);
    letra(G, p.poder ? p.poderTexto : TIPOS[a.tipo].nombre + ' · sin poder', x + 80, 111, { al: .5, b: null, c: p.poder ? '#8fe6ff' : '#a894bc' });
    this.L.forEach((j, k) => { const q = PERSONAJES[j], dos = this.L.length > 11, an = Math.min(36, (W - 4) / this.L.length | 0), aw = dos ? 31 : an - 5, al = dos ? 28 : 40, cy = dos ? 138 + (k / 7 | 0) * 32 : 148, cx = Math.round((W - (dos ? 7 : this.L.length) * an + 5) / 2) + (dos ? k % 7 : k) * an, on = j === this.i; panel(cx, cy, aw, al, on ? '#c9343a' : '#5a4a78', on && tic & 16 ? '#ffffff' : on ? '#ffd23f' : '#8a7a98'); G.save(); G.beginPath(); G.rect(cx, cy, aw, al); G.clip(); muneco(aspectoDe(q), cx + 13, cy + (dos ? 92 : 95) - Math.round(petiso(aspectoDe(q)) * 58), 1, 'posa', 0); G.restore(); zona(cx - 2, cy - 2, an, al + 4, () => { if (this.i === j) this.acepta(); else { this.i = j; Sonido.suena('mueve'); } }); });
    volver(() => this.atras()); if (!this.solo && p.libre) { panel(W / 2 - 31, 130, 62, 12, '#3f68b8'); letra(G, 'Personalizar', W / 2, 130, { al: .5, b: null }); zona(W / 2 - 40, 127, 80, 18, () => this.viste()); }
    pie(this.solo ? 'Enter para vestirlo · Esc para volver' : 'Enter elegir' + (p.libre ? ` · ${nomTecla(memoria.teclas[0].patada)} personalizar` : '') + ' · Esc volver', 'Tocá uno para verlo y otra vez para elegirlo');
  }
};
const pViste = {
  // i: 0 el nombre, despues las OPCIONES y al final los cuatro botones; -1 son las solapas
  entra(i, sale) { this.p = PERSONAJES[i]; this.a = aspectoDe(this.p); this.i = 0; this.h = 0; this.sale = sale; },
  B: ['Ropa al azar', 'Dejarlo en blanco', 'De verano', 'De invierno'],
  get L() { const [, a, b] = PAGINAS[this.h], N = OPCIONES.length, R = [-1]; if (!this.h) R.push(0); for (let i = a; i <= b; i++) R.push(i); return [...R, N + 3, N + 4, N + 1, N + 2]; },   // las filas que se ven, de arriba a abajo
  hoja(h) { this.h = vuelta(h, 0, PAGINAS.length); this.i = -1; Sonido.suena('mueve'); },
  bautiza() { const { p, sale } = this; Sonido.suena('acepta'); va(pNombre, p, () => va(pViste, PERSONAJES.indexOf(p), sale)); },
  cambia(i, d) {
    this.i = i; if (!i--) return this.bautiza(); const N = OPCIONES.length;
    if (i < N) { const [k, , L] = OPCIONES[i]; this.a = { ...this.a, [k]: L[vuelta(Math.max(0, L.indexOf(this.a[k])), d, L.length)] }; Sonido.suena('mueve'); }
    else if (i === N) { this.a = { ...this.a }; for (const [k, , L] of OPCIONES) if (k !== 'tipo' && k !== 'alto') this.a[k] = elige(L); Sonido.suena('agarra'); } else if (i === N + 1) { this.a = { ...this.p.a }; Sonido.suena('vuelve'); }
    else { this.a = { ...this.a }; for (const [k, L] of Object.entries(CONJUNTOS[i === N + 2 ? 'verano' : 'invierno'])) this.a[k] = elige(L); for (const k of ['ropa1', 'ropa2', 'pantColor', 'calzColor', 'gorroColor']) this.a[k] = elige(TELAS); Sonido.suena('agarra'); }
    memoria.aspectos[this.p.id] = this.a; guarda();
  },
  paso(n) {
    MAPAS[mapaN].paso(); const L = this.L, k = L.indexOf(this.i); if (n.arr || n.aba) { this.i = L[vuelta(k, n.aba ? 1 : -1, L.length)]; Sonido.suena('mueve'); }
    if (n.izq || n.der) { const d = n.der ? 1 : -1; if (this.i < 0) this.hoja(this.h + d); else if (this.i && this.i <= OPCIONES.length) this.cambia(this.i, d); else if (this.i) { this.i = L[L.length - 4 + vuelta(k - L.length + 4, d, 4)]; Sonido.suena('mueve'); } }
    else if (n.extra) this.hoja(this.h + 1); else if (n.no) { Sonido.suena('vuelve'); this.sale(); } else if (n.ok) { if (this.i < 0) this.hoja(this.h + 1); else this.cambia(this.i, 1); }
  },
  dibuja() {
    MAPAS[mapaN].dibuja(G); G.fillStyle = 'rgba(30,18,52,.4)'; G.fillRect(0, 0, W, H); volver(() => this.sale()); letra(G, this.p.nombre, 84, 24, { f: 'g', al: .5, c: '#ffd23f' }); zona(20, 18, 128, 170, () => this.bautiza());
    const c = hojaDe(this.a), F = ['posa', 'camina', 'pina2', 'patada2', 'gana'], f = F[entero(tic / 90) % F.length]; G.fillStyle = 'rgba(22,16,30,.45)'; G.fillRect(40, 186, 88, 6); panel(24, 38, 122, 36); barras(conTipo(this.p, this.a), 30, 39, 10, 6); G.drawImage(c.cuadro(f, tic % 90), 84 - OX * 1.25, 190 - OY * 1.25, SW * 1.25, SH * 1.25);

    panel(160, 24, 216, 172);
    PAGINAS.forEach(([s], h) => { const x = [160, 224, 276][h], w = [61, 49, 100][h], on = h === this.h; panel(x, 8, w, 14, on ? '#c9343a' : '#33234a', this.i < 0 && on ? (tic & 16 ? '#ffffff' : '#ffd23f') : on ? '#ffd23f' : '#8a7a98'); letra(G, s, x + w / 2, 12, { f: 'g', al: .5, b: null }); zona(x - 2, 4, w + 3, 20, () => this.hoja(h)); });
    this.L.forEach((i, n) => {
      if (i < 0) return; const y = 28 + (n - 1) * 15, on = i === this.i, o = OPCIONES[i - 1];
      if (i > OPCIONES.length) { const k = i - OPCIONES.length - 1, x = 164 + (k & 1) * 106, yb = k > 1 ? 160 : 178; panel(x, yb, 102, 13, on ? '#c9343a' : ['#5a4a78', '#5a4a78', '#b8782a', '#3f68b8'][k], on ? '#ffd23f' : '#8a7a98'); letra(G, this.B[k], x + 51, yb + 1, { al: .5, b: null }); zona(x - 2, yb - 2, 106, 18, () => this.cambia(i, 1)); return; }
      if (on) { G.fillStyle = '#c9343a'; G.fillRect(160, y - 1, 216, 14); } zona(160, y - 1, 107, 15, () => this.cambia(i, -1)); zona(267, y - 1, 109, 15, () => this.cambia(i, 1));
      if (!i) { letra(G, 'Nombre', 167, y, { b: null }); letra(G, this.p.nombre, 318, y, { al: .5, b: null, c: '#8fe6ff' }); letra(G, '>', 366, y, { b: null, c: '#ffd23f' }); return; }
      letra(G, o[1], 167, y, { b: null }); const v = this.a[o[0]], L = o[2], m = Math.max(0, L.indexOf(v)); letra(G, '<', 264, y, { b: null, c: '#ffd23f' }); letra(G, '>', 366, y, { b: null, c: '#ffd23f' });
      if (o[3]) letra(G, o[3][m], 318, y, { al: .5, b: null });
      else for (let q = -3; q <= 3; q++) { const w = q ? 9 : 20, x = 318 + (q ? Math.sign(q) * (10 + Math.abs(q) * 10 - 5) : 0) - w / 2 | 0, h = q ? 7 : 11; G.fillStyle = q ? '#16101e' : '#ffffff'; G.fillRect(x, y + 6 - (h >> 1) - 1, w, h); G.fillStyle = L[vuelta(m, q + L.length, L.length)]; G.fillRect(x + 1, y + 6 - (h >> 1), w - 2, h - 2); }   // el elegido al medio y los que siguen a los lados
    });
    pie(`Flechas para elegir y cambiar · ${nomTecla(memoria.teclas[0].patada)} otra hoja · Esc para volver`, 'Tocá las flechas de cada fila para cambiar');
  }
};
const pNombre = {                                        // teclado propio: anda igual con teclas, joystick, mouse o dedo
  T: ['1234567890', 'QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNMÁÉÍ', "ÓÚÜ.-'!¡?&"], B: ['ESPACIO', 'BORRAR', 'LISTO'], MAX: 14,
  entra(p, sale) { this.p = p; this.sale = sale; this.s = p.nombre === p.deFabrica ? '' : p.nombre; this.f = 1; this.c = 0; this.tilde = ''; this.no = 0; },
  pone(h) { if (this.s.length >= this.MAX) { this.no = 14; Sonido.suena('cubre'); return; } if (h === ' ' && (!this.s || this.s.endsWith(' '))) return; this.s += h; Sonido.suena('mueve'); },
  borra() { if (this.s) { this.s = this.s.slice(0, -1); Sonido.suena('vuelve'); } },
  listo() { const p = this.p, s = this.s.trim(); p.nombre = s || p.deFabrica; memoria.apodos[p.id] = s; guarda(); Sonido.suena('agarra'); this.sale(); },
  aprieta(f, c) { this.f = f; this.c = c; if (f < this.T.length) this.pone(this.T[f][c]); else [() => this.pone(' '), () => this.borra(), () => this.listo()][c](); },
  tecla(e) {                                             // lo que se escribe con el teclado de verdad; devuelve si la uso
    if (e.ctrlKey || e.altKey || e.metaKey) return false; const alListo = () => { this.f = this.T.length; this.c = 2; };   // asi Enter termina
    if (e.key === 'Backspace') { this.borra(); return true; } if (e.key === 'Dead') { this.tilde = e.shiftKey ? '\u0308' : '\u0301'; return true; } if (e.key.length !== 1) return false;
    let h = e.key.toUpperCase(); if (this.tilde) { const k = (h + this.tilde).normalize('NFC'); if (k.length === 1 && LETRAS.g.l[k]) h = k; this.tilde = ''; }
    if (h === ' ' || this.T.some(t => t.includes(h))) { this.pone(h); alListo(); } return true;
  },
  paso(n) {
    MAPAS[mapaN].paso(); if (this.no) this.no--; const N = this.T.length, ab = this.f === N;
    if (n.izq || n.der) { this.c = vuelta(this.c, n.der ? 1 : -1, ab ? 3 : 10); Sonido.suena('mueve'); }
    if (n.arr || n.aba) { this.f = vuelta(this.f, n.aba ? 1 : -1, N + 1); if (ab) this.c = [1, 5, 8][this.c]; else if (this.f === N) this.c = this.c < 4 ? 0 : this.c < 7 ? 1 : 2; Sonido.suena('mueve'); }
    if (n.ok) this.aprieta(this.f, this.c); else if (n.extra) this.borra(); else if (n.no) { Sonido.suena('vuelve'); this.sale(); }
  },
  dibuja() {
    MAPAS[mapaN].dibuja(G); G.fillStyle = 'rgba(30,18,52,.55)'; G.fillRect(0, 0, W, H); volver(() => this.sale()); letra(G, 'PONELE NOMBRE', W / 2, 8, { f: 'g', al: .5, c: '#ffd23f' });
    const c = hojaDe(aspectoDe(this.p)), an = this.s ? 'gana' : 'posa'; G.fillStyle = 'rgba(22,16,30,.45)'; G.fillRect(18, 182, 80, 6); G.drawImage(c.cuadro(an, tic % 90), 58 - OX * 1.5, 186 - OY * 1.5, SW * 1.5, SH * 1.5);
    panel(118, 26, 254, 170); const x0 = 133, y0 = 34; G.fillStyle = '#1e1430'; G.fillRect(122, 30, 246, 32);
    for (let i = 0; i < this.MAX; i++) { const aca = i === this.s.length; G.fillStyle = this.no ? '#ff5a4a' : aca && tic & 16 ? '#ffd23f' : i < this.s.length ? '#8fe6ff' : '#5a4a78'; G.fillRect(x0 + i * 16 + 1, 58, 13, 2); }
    if (this.s) letra(G, this.s, x0, y0 + 3, { f: 'g', z: 2 }); else letra(G, 'Escribí un nombre', 245, y0 + 4, { al: .5, b: null, c: '#a894bc' });
    const boton = (f, k, s, x, y, w, col) => { const on = this.f === f && this.c === k; G.fillStyle = '#16101e'; G.fillRect(x, y, w, 18); G.fillStyle = on ? (tic & 16 ? '#ffffff' : '#ffd23f') : '#8a7a98'; G.fillRect(x + 1, y + 1, w - 2, 16); G.fillStyle = on ? '#c9343a' : col; G.fillRect(x + 2, y + 2, w - 4, 14); letra(G, s, x + w / 2 + (w < 30 ? .5 : 0), y + 6, { f: 'g', al: .5, b: null }); };
    this.T.forEach((t, f) => [...t].forEach((h, k) => { const x = 125 + k * 24, y = 67 + f * 21; boton(f, k, h, x, y, 23, f ? '#5a4a78' : '#463764'); zona(x, y, 24, 21, () => this.aprieta(f, k)); }));
    this.B.forEach((s, k) => { const x = 125 + k * 80; boton(this.T.length, k, s, x, 173, 79, ['#5a4a78', '#8a4a2e', '#2f8f5b'][k]); zona(x, 172, 80, 22, () => this.aprieta(this.T.length, k)); });
    pie('Escribí con el teclado o elegí las letras · Enter termina · Esc cancela', 'Tocá las letras y después LISTO');
  }
};
const pMapa = {
  f: 0, entra() { this.t = 0; this.f = 0; }, empieza() { Sonido.suena('acepta'); if (Red.sala) Red.listo(); else va(pPelea); },
  paso(n) { MAPAS[mapaN].paso(); if (n.arr || n.aba) { this.f = vuelta(this.f, n.aba ? 1 : -1, 1 + Reglas.PELEA.length); Sonido.suena('mueve'); } if ((n.izq || n.der) && this.f) Reglas.cambia(Reglas.PELEA[this.f - 1], n.der ? 1 : -1); else if (n.izq || n.der) { mapaN = vuelta(mapaN, n.der ? 1 : -1, MAPAS.length); Sonido.suena('mueve'); } if (n.ok) this.empieza(); else if (n.extra) { mapaN = entero(Math.random() * MAPAS.length); this.empieza(); } else if (n.no) { Sonido.suena('vuelve'); va(pElige); } },
  dibuja() {
    const m = MAPAS[mapaN], cl = Clima.muestra(true); m.dibuja(G, undefined, cl); Clima.adelante(G, cl, tic, m.piso); letra(G, 'ELEGÍ EL MAPA', W / 2 + 14, 8, { f: 'g', al: .5 }); G.fillStyle = 'rgba(30,18,52,.78)'; G.fillRect(0, 86, W, 130);
    letra(G, m.nombre, W / 2, 91, { f: 'g', al: .5, c: '#ffd23f' }); letra(G, m.dato, W / 2, 99, { al: .5, b: null });
    MAPAS.forEach((q, j) => { const x = 9 + j * 37, y = 114, on = j === mapaN; panel(x, y, 33, 19, '#000', on ? (!this.f && tic & 16 ? '#ffffff' : '#ffd23f') : '#8a7a98'); const im = q.imgD || q.img; G.drawImage(im.fondo, 0, 0, W, H, x, y, 33, 19); G.drawImage(im.frente, 0, 0, W, H, x, y, 33, 19); if (!on) { G.fillStyle = 'rgba(30,18,52,.45)'; G.fillRect(x, y, 33, 19); } zona(x - 2, y - 4, 37, 26, () => { this.f = 0; if (on) this.empieza(); else { mapaN = j; Sonido.suena('mueve'); } }); });
    Reglas.filas(140, this.f - 1, Reglas.PELEA); volver(() => va(pElige)); pie(`Arriba y abajo: opciones · Enter pelear · ${nomTecla(memoria.teclas[0].patada)} mapa al azar · Esc volver`, 'Tocá un mapa para verlo y otra vez para pelear');
  }
};
const mirando = () => pPelea.red ? !!pPelea.red.mira : !!pPelea.j?.P.every(p => p.maq);   // no juega nadie de aca: online, o maquina contra maquina
const pPelea = {
  entra(red) { this.red = red || null; this.quieto = this.seguro = false; this.i = 0; Sonido.tema = 'pelea'; if (red) { modo = 1; this.j = red.j; return; } if (reto) { this.j = Reto.pelea(); return; } const [a, b] = elegidos.map(i => PERSONAJES[i]), A = aspectoDe(a); this.j = new Pelea(MAPAS[mapaN], new Peleador(a, A, 0, modo === 3), new Peleador(b, a === b ? aspectoAlterno(A) : aspectoDe(b), 1, modo !== 2), Reto.reglas()); },
  ayuda() {                                              // con que se juega, a la vista en la pausa
    const T = memoria.teclas, J = joysticks(), corta = (q, nom, mueve) => `${q}: ${mueve} mover · ` + [['pina', 'piña'], ['patada', 'patada'], ['cubre', 'cubrirse'], ['poder', 'poder']].map(([k, s]) => nom(k) + ' ' + s).join(' · ');
    const L = tactil ? ['Palanca: mover, saltar y agacharse · CORRE: mantenelo apretado', 'Tamaño, lado y palanca fija: en CONTROLES'] : T.map((t, i) => { const m = ['izq', 'der', 'arr', 'aba'].map(k => t[k]); return corta(modo === 2 ? 'Jugador ' + (i + 1) : 'Teclado ' + (i + 1), k => nomTecla(t[k]), m.every(c => c.startsWith('Arrow')) ? 'Flechas' : m.map(nomTecla).join(' ')); });
    J.forEach((p, i) => L.push(corta('Joystick' + (J.length > 1 ? ' ' + (i + 1) : ''), k => nomBoton(p, memoria.botones[i][k]), 'Palanca')));
    const tres = nom => ['agarra', 'usa', 'cambia'].map(nom).join(' '); if (!tactil) L.push('Armas (agarrar, usar, cambiar): ' + [...T.map(t => tres(k => nomTecla(t[k]))), ...J.map((p, i) => tres(k => nomBoton(p, memoria.botones[i][k])))].join(' · '));
    const h = L.length * 11 + 3; G.fillStyle = 'rgba(22,16,30,.85)'; G.fillRect(0, H - h, W, h); L.forEach((s, i) => letra(G, s, W / 2, H - h + 1 + i * 11, { al: .5, b: null, c: '#f0e9da' }));
  },
  op: ['SEGUIR', 'MOVIMIENTOS', 'CONTROLES', 'REVANCHA', 'CAMBIAR MAPA', 'CAMBIAR PELEADORES', 'MENÚ PRINCIPAL'], get L() { if (this.red?.ranked) return this.j.termino ? ['VER RESULTADO'] : ['SEGUIR', this.seguro ? '¿SEGURO? PERDÉS PUNTOS' : 'ABANDONAR']; if (this.red?.mira) return this.j.termino ? [this.red.torneo ? 'VER EL CUADRO' : 'SEGUIR EN LA SALA', 'DEJAR DE MIRAR'] : ['SEGUIR', 'DEJAR DE MIRAR']; if (this.red?.torneo) return this.j.termino ? ['VER EL CUADRO', 'SALIR DEL TORNEO'] : ['SEGUIR', 'SALIR DEL TORNEO']; if (reto?.tipo === 'torneo') return ['SEGUIR', ...(this.j.P.every(p => p.maq) ? ['SALTEAR'] : []), 'MOVIMIENTOS', 'CONTROLES', 'VOLVER AL CUADRO', 'MENÚ PRINCIPAL']; if (reto && !this.red) { const to = reto.tipo === 'torre'; return this.j.termino ? ['OTRA VEZ', to ? 'VER LA TORRE' : 'CAMBIAR PELEADOR', 'MENÚ PRINCIPAL'] : ['SEGUIR', 'MOVIMIENTOS', 'CONTROLES', to ? 'VER LA TORRE' : 'EMPEZAR DE NUEVO', 'MENÚ PRINCIPAL']; } return this.red ? (this.j.termino ? ['REVANCHA', 'CAMBIAR PELEADOR', 'SALIR DE LA SALA'] : ['SEGUIR', 'SALIR DE LA SALA']) : this.j.termino ? this.op.slice(3) : this.op; },
  hace(s) { Sonido.suena('acepta'); const seguro = this.seguro; this.seguro = false; if (s === 'SEGUIR') this.quieto = false; else if (s === 'VER RESULTADO') Ranked.muestra(); else if (s === 'ABANDONAR') this.seguro = true; else if (seguro) { if (!Red.emite('salir')) avisa('Sin conexión'); } else if (s === 'VER LA TORRE') va(pTorre); else if (s === 'VOLVER AL CUADRO') va(pLlave); else if (s === 'SALTEAR') Torneo.saltea(this.j); else if (s === 'VER EL CUADRO' || s === 'SEGUIR EN LA SALA' || (s === 'DEJAR DE MIRAR' && this.red.torneo)) Red.cuadro(); else if (s === 'DEJAR DE MIRAR') Red.sale(); else if (s === 'OTRA VEZ' || s === 'EMPEZAR DE NUEVO') { if (reto.tipo === 'infinito') Reto.infinito(porId(reto.yo)); va(pPelea); } else if (this.red && s === 'REVANCHA') Red.listo(); else if (s === 'CAMBIAR PELEADOR') va(pElige); else if (s === 'SALIR DE LA SALA' || s === 'SALIR DEL TORNEO') Red.sale(); else if (s === 'CONTROLES') va(pControles, true); else if (s === 'MOVIMIENTOS') va(pMovs, true); else va({ REVANCHA: pPelea, 'CAMBIAR MAPA': pMapa, 'CAMBIAR PELEADORES': pElige, 'MENÚ PRINCIPAL': pTitulo }[s]); },
  paso(n, C) {
    if (this.red && !this.j.termino) this.red.paso(this.quieto || n.esc ? VACIO : suma(C[0], C[1]));   // online la pelea no se frena con el menu abierto
    if ((this.red?.torneo || this.red?.mira) && this.j.termino && ++this.red.visto > 300) return Red.cuadro();   // en el torneo se vuelve solo al cuadro
    if (this.quieto || this.j.termino) { if (this.j.termino) this.j.P.forEach(p => p.t++); if (n.arr || n.aba) { this.i = vuelta(this.i, n.aba ? 1 : -1, this.L.length); Sonido.suena('mueve'); } if (n.ok) this.hace(this.L[this.i]); else if (n.no && !this.j.termino) this.quieto = false; return; }
    if (n.esc) { this.quieto = true; this.i = 0; Sonido.suena('vuelve'); return; }
    if (this.red) { if (this.j.termino) this.i = 0; return; }
    this.j.paso(modo === 1 ? [suma(C[0], C[1]), VACIO] : C); if (this.j.termino && !(reto && Reto.termina(this.j))) this.i = 0;
  },
  perdio(g) {                                            // se corto la torre o el infinito
    const inf = reto.tipo === 'infinito', n = reto.n, s = !inf ? 'PERDISTE EN EL PISO ' + (reto.piso + 1) : !n ? 'PERDISTE' : n === 1 ? '¡1 GANADA!' : `¡${n} SEGUIDAS!`;
    letra(G, s, W / 2, 46, { f: 'g', z: inf ? 2 : 1, al: .5, c: '#ffd23f' }); letra(G, !inf ? 'No perdés tu lugar: probá de nuevo' : reto.nuevo ? '¡RÉCORD NUEVO!' : memoria.record ? 'Récord: ' + memoria.record.n : 'Te ganó ' + g.p.nombre, W / 2, 70, { al: .5, c: reto.nuevo ? '#8fe08a' : '#ffffff' });
  },
  dibuja() {
    this.j.dibuja(G); this.red?.dibuja(G); if (!this.quieto && !this.j.termino) { if (mirando()) { letra(G, 'MIRANDO · ' + (tactil ? 'Tocá para el menú' : 'Esc: menú'), W / 2, H - 13, { al: .5, c: '#8fe6ff' }); zona(0, 0, W, H, () => { this.quieto = true; this.i = 0; Sonido.suena('vuelve'); }); } return; } G.fillStyle = 'rgba(30,18,52,.5)'; G.fillRect(0, 0, W, H);
    const [a, b] = this.j.P, g = a.ganados > b.ganados ? a : b; if (this.j.termino && reto && !this.red) this.perdio(g); else if (this.j.termino) { letra(G, '¡GANÓ ' + g.p.nombre + '!', W / 2, 54, { f: 'g', al: .5, c: '#ffd23f' }); letra(G, `${a.ganados} a ${b.ganados}`, W / 2, 70, { al: .5 }); } else { letra(G, this.red ? 'MENÚ' : 'PAUSA', W / 2, 42, { f: 'g', z: 2, al: .5 }); if (this.red) letra(G, 'Ojo: online la pelea sigue', W / 2, 112, { al: .5, c: '#ffd23f' }); else if (!mirando()) this.ayuda(); }
    this.L.forEach((s, i) => { const y = this.j.termino ? 88 + i * 18 : 64 + i * 15, on = i === this.i; panel(W / 2 - 78, y, 156, 13, on ? '#c9343a' : '#33234a', on ? '#ffd23f' : '#8a7a98'); letra(G, s, W / 2, y + 3, { f: 'g', al: .5, b: null }); zona(W / 2 - 78, y - 2, 156, this.j.termino ? 17 : 15, () => this.hace(s)); });
  }
};

/* reloj: pasos fijos de 1/60 aunque la pantalla vaya a otra velocidad */
function paso() {
  if (hayQueGirar()) { if (P === pPelea && P.red && !P.j.termino) P.red.paso(VACIO); if (P === pPelea && !P.red && !P.quieto && !P.j.termino) { P.quieto = true; P.i = 0; } sueltaTodo(); raton = []; abajo.clear(); toques.clear(); muestraTacto(); return; }   // con el telefono parado no arranca ni sigue
  tic++; const [C, M] = mandos(), n = {}; for (const k in M) n[k] = M[k] && previo && !previo[k] ? 1 : 0; previo = M;   // n: solo lo recien apretado
  n.esc = P === pPelea && !P.quieto && !P.j.termino ? n.inicio : n.no; muestraTacto();
  if (raton.length) { raton.shift()(); return; } P.paso(n, C);
}
let antes = 0, resto = 0, automatico = true;
let mira = 0;
function cuadro(t) { requestAnimationFrame(cuadro); if (++mira % 15 === 0 && [...vista(), devicePixelRatio] + '' !== vistaDe) ajusta(); if (!automatico) return; resto = Math.min(resto + t - antes, 100); antes = t; let k = 0; while (resto >= 16.6 && k++ < 6) { paso(); resto -= 1000 / 60; } pinta(); }
function pinta() {
  zonas = []; P.dibuja(); Clima.suena(P === pPelea && !P.quieto ? P.j.clima : ''); if (tic % 10 === 0) bordes();
  if (cartelito) { const a = ancho(cartelito.s) + 16; panel(W / 2 - a / 2 | 0, 180, a, 13, '#2f8f5b'); letra(G, cartelito.s, W / 2, 180, { al: .5, b: null }); }
}
vistaTacto();
const todas = [hojaL, imgBoosters, ...MAPAS.flatMap(m => [...Object.values(m.img), ...Object.values(m.imgN || {})])];
Promise.all(todas.map(i => i.decode())).then(() => { va(pTitulo); requestAnimationFrame(t => { antes = t; cuadro(t); }); }).catch(() => { document.getElementById('aviso').textContent = 'No se pudieron cargar las imágenes del juego. Recargá la página.'; });
