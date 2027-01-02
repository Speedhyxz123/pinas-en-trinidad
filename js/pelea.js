// Reglas de la pelea: 60 pasos por segundo, todo en pixeles del juego (384x216).
// caja = zona que pega [x0,y0,x1,y1] mirando a la derecha y con y=0 en el suelo. ini/act en ticks.
const ATAQUES = {
  tentaculo: { ini: 10, act: 1, poder: 1, hace: 'estira' }, // el poder de Pulpo: se transforma y trae al rival de un tentaculo
  rayo: { ini: 12, act: 1, poder: 1, hace: 'truena', dano: 19, emp: 1.4, tumba: 3.6, caja: [0, -80, 0, -60] },         // Rayito: cae del cielo donde esta el rival; corriendose a tiempo se esquiva
  insulto: { ini: 9, act: 1, poder: 1, hace: 'insulta', dano: 4.8, emp: 1.1, atur: 20, caja: [0, -80, 0, -60] },          // El Loco Manuel: tres insultos que vuelan
  pelotazo: { ini: 8, act: 1, poder: 1, hace: 'patea', dano: 13, emp: 4.8, lejos: 1, tumba: 3.4, caja: [0, -50, 0, -40] },        // El Chory: pega y manda lejos
  aceite: { ini: 12, act: 1, poder: 1, hace: 'aceita', dano: 7, emp: 1.2, atur: 22, caja: [0, -60, 0, -40] },               // El Churrero: le tira el aceite de la olla y queda quemandose
  cotorra: { ini: 9, act: 1, poder: 1, hace: 'emplumate' },               // Cotorrita: se hace cotorra, vuela por arriba y pica en la espalda
  picotazo: { ini: 0, act: 0, poder: 1, dano: 10, emp: 1, atur: 36, caja: [0, -60, 0, -40] },
  grillo: { ini: 9, act: 1, poder: 1, hace: 'engrilla' },                 // El Grillo: se hace grillo, salta hasta el otro lado y al caer hace temblar el piso
  temblor: { ini: 0, act: 0, poder: 1, dano: 15, emp: 1.5, tumba: 4, caja: [0, -30, 0, 0] },
  chifle: { ini: 14, act: 1, poder: 1, hace: 'chifla' },                    // el poder de Tolengo: no pega, manda una onda que aturde
  pina1: { ini: 4, act: 4, dano: 5, emp: 1.5, atur: 17, caja: [8, -66, 38, -46], sigue: { pina: 'pina2', patada: 'patada2', '>pina': 'codazo', '>patada': 'rodilla', '<pina': 'reves', '<patada': 'giro', 'vpina': 'gancho', 'vpatada': 'barrida' } },
  pina2: { ini: 4, act: 5, dano: 5, emp: 1.7, atur: 19, caja: [8, -66, 41, -46], sigue: { pina: 'pina3', patada: 'patada2', '>patada': 'rodilla', '<patada': 'giro', vpina: 'gancho', vpatada: 'barrida' } },
  pina3: { ini: 6, act: 6, dano: 9, emp: 2.2, tumba: 4.2, caja: [6, -82, 36, -42] },
  patada1: { ini: 6, act: 5, dano: 7, emp: 2.1, atur: 19, caja: [8, -50, 44, -24], sigue: { patada: 'patada2', '>pina': 'codazo', '>patada': 'rodilla', '<patada': 'giro', vpina: 'gancho' } },
  patada2: { ini: 8, act: 6, dano: 10, emp: 2.9, tumba: 3.4, caja: [8, -70, 44, -34] },
  gancho: { ini: 5, act: 7, dano: 9, emp: 1.6, tumba: 5, caja: [2, -86, 32, -40] },
  barrida: { ini: 7, act: 6, dano: 6, emp: 1.4, tumba: 2.6, bajo: 1, caja: [4, -18, 40, 0] },
  // Con direccion sacan lo mismo que la piña, la patada o el golpe de salto comun: cambia la forma (pedido del usuario). av: cuanto avanza
  codazo: { ini: 5, act: 5, dano: 5, emp: 1.5, atur: 18, av: 2.2, caja: [4, -68, 36, -42], sigue: { pina: 'pina2', patada: 'patada2', '>patada': 'rodilla', '<pina': 'reves', vpina: 'gancho' } },
  reves: { ini: 6, act: 6, dano: 5, emp: 1.5, atur: 19, av: 1.3, caja: [4, -78, 42, -48], sigue: { pina: 'pina3', patada: 'patada2', '<patada': 'giro', vpatada: 'barrida' } },
  rodilla: { ini: 6, act: 5, dano: 7, emp: 1.5, atur: 20, av: 2.4, caja: [2, -62, 34, -26], sigue: { pina: 'pina3', patada: 'patada2', '<patada': 'giro', vpina: 'gancho' } },
  giro: { ini: 8, act: 6, dano: 7, emp: 1.9, atur: 20, av: 1.6, caja: [6, -66, 46, -32], sigue: { pina: 'pina3', patada: 'patada2', vpina: 'gancho', vpatada: 'barrida' } },
  martillo: { ini: 5, act: 14, aire: 1, dano: 7, emp: 1.4, atur: 20, vy: 1.5, caja: [0, -60, 32, -14] },
  picada: { ini: 5, act: 60, aire: 1, dano: 8, emp: 1.8, atur: 20, vx: 2.6, vy: 4.2, caja: [0, -36, 34, 0] },
  voladora: { ini: 5, act: 16, aire: 1, dano: 8, emp: 2.5, atur: 20, vx: 2.9, caja: [6, -50, 42, -18] },
  chilena: { ini: 8, act: 9, aire: 1, dano: 8, emp: 2, atur: 20, caja: [0, -74, 40, -36] },
  // Los de los escenarios (js/escenarios.js)
  sable: { ini: 0, act: 0, poder: 1, dano: 10, emp: 2, tumba: 3.2, caja: [0, -50, 0, -40] },
  bala: { ini: 0, act: 0, poder: 1, dano: 13, emp: 3, tumba: 4.4, caja: [0, -50, 0, -40] },
  escombro: { ini: 0, act: 0, poder: 1, dano: 8, emp: 1.3, tumba: 2.6, caja: [0, -50, 0, -40] },
  airePina: { ini: 4, act: 14, dano: 7, emp: 1.8, atur: 20, caja: [4, -54, 36, -20] },
  airePatada: { ini: 5, act: 16, dano: 8, emp: 2.3, atur: 20, caja: [4, -42, 40, -8] },
};
// Que golpe sale segun para donde se apunta: > adelante, < atras, v abajo
const EN_PISO = { pina: 'pina1', patada: 'patada1', '>pina': 'codazo', '>patada': 'rodilla', '<pina': 'reves', '<patada': 'giro', vpina: 'gancho', vpatada: 'barrida' };
const EN_AIRE = { pina: 'airePina', patada: 'airePatada', vpina: 'martillo', vpatada: 'picada', '>patada': 'voladora', '<patada': 'chilena' };
const apunta = (c, d) => { const x = (c.der - c.izq) * d; return c.aba ? 'v' : x > 0 ? '>' : x < 0 ? '<' : ''; };
const busca = (L, k) => L && (L[k] || L[k.replace(/^[<>v]/, '')]);   // si no hay uno con esa direccion, sale el comun
// Combos con nombre: los botones, en orden. Ninguno es el comienzo de otro
const COMBOS = [
  ['TRES AL HILO', ['pina', 'pina', 'pina']], ['PIÑA Y PATADA', ['pina', 'pina', 'patada']], ['EL ASCENSOR', ['pina', '>pina', 'vpina']], ['SIN PISO', ['pina', '<pina', 'vpatada']],
  ['LA ESCALERA', ['patada', '>patada', 'vpina']], ['EL MOLINO', ['patada', '<patada', 'vpatada']], ['EL REMOLINO', ['>patada', '<patada', 'patada']], ['EL TROMPO', ['<pina', '<patada', 'vpatada']],
  ['LA TOPADORA', ['>pina', 'pina', '>patada', 'pina']], ['LA TRINITARIA', ['pina', '>pina', 'pina', '>patada', '<patada', 'vpina']],
].map(([nombre, B]) => { const G = []; for (const b of B) G.push(busca(G.length ? ATAQUES[G[G.length - 1]].sigue : EN_PISO, b)); return { nombre, B, G, clave: G.join(' ') }; });
// Boosters: aparecen saltando; el que lo toca se lo queda hasta que termina el round (se acumulan)
const BOOSTERS = {                                        // r: donde esta cada uno en arte/boosters.png, que es la lamina original sin tocar
  vino: { r: [62, 115, 314, 549], nombre: 'VINO', efecto: '+ FUERZA', color: '#b04fc4' },
  cola: { r: [441, 64, 233, 604], nombre: 'COLA', efecto: '+ VELOCIDAD', color: '#ff5a4a' },
  alfajor: { r: [722, 144, 431, 526], nombre: 'ALFAJOR', efecto: 'DOBLE SALTO', color: '#ffd23f' },
  dulce: { r: [1194, 144, 351, 526], nombre: 'DULCE DE LECHE', efecto: '+ AGUANTE', color: '#f2943a' },
  chivito: { r: [1589, 225, 553, 439], nombre: 'CHIVITO', efecto: '+ VIDA', color: '#9ad04a' },
};
const imgBoosters = imagen('boosters.png'), listos = new Map();
// Achica el original a los pixeles reales de la pantalla, de a mitades para no perder detalle, y lo guarda
function boosterListo(k, w, h) {
  const c = k + w + 'x' + h; if (listos.has(c)) return listos.get(c);
  let [x, y, a, b] = BOOSTERS[k].r, de = imgBoosters;
  for (;;) { const fin = a / 2 <= w, q = document.createElement('canvas'); q.width = fin ? w : Math.round(a / 2); q.height = fin ? h : Math.round(b / 2); const g = q.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(de, x, y, a, b, 0, 0, q.width, q.height); de = q; x = y = 0; a = q.width; b = q.height; if (fin) break; }
  if (listos.size > 60) listos.clear(); listos.set(c, de); return de;
}
// escala: unidades del juego por pixel del original; con entra, el tamaño justo para un cuadrado de ese lado
function ponBooster(g, k, x, y, { escala = .058, entra } = {}) {
  const [, , a, b] = BOOSTERS[k].r, e = entra ? entra / Math.max(a, b) : escala, w = Math.round(a * e * ESC), h = Math.round(b * e * ESC);
  g.drawImage(boosterListo(k, w, h), Math.round(x * ESC - w / 2) / ESC, Math.round(y * ESC - h / 2) / ESC, w / ESC, h / ESC);
}

const INSULTOS = ['¡NABO!', '¡SALAME!', '¡PAPAFRITA!', '¡PASMADO!', '¡ZANAHORIA!', '¡BAGRE!', '¡CHAMBÓN!', '¡MAMERTO!', '¡GURÍ BOBO!', '¡TARAMBANA!'];
const VACIO = { izq: 0, der: 0, arr: 0, aba: 0, pina: 0, patada: 0, cubre: 0, poder: 0, corre: 0, agarra: 0, usa: 0, cambia: 0 };
const CARGA = 60 * 60, POR_GOLPE = .015, ALCANCE = 165, ATURDE = 80, FORMA = 60 * 8, OTRO = 150;        // CARGA: lo que tarda en llenarse solo el poder; POR_GOLPE: lo que suma cada punto de daño que uno pega
// ALCANCE y ATURDE: hasta donde llega el chiflido y cuanto dura (en ticks)
// FORMA: cuanto dura hecho pulpo. OTRO: espera entre un tentaculo y el siguiente
const QUEMA = 170, ARDE = .065, CHARCO = 170;             // aceite: cuanto quema (en ticks), cuanto saca por tick y cuanto dura el charco si erra
const VUELA = 46, FIJA = 33;                              // cotorra: cuanto tarda en llegar y desde cuando ya no corrige: ahi se zafa corriendo o saltando
const SALTA = 48, ONDA = 5.2;                              // grillo: cuanto dura el salto y que tan rapido corre la onda por el piso; se zafa saltandola
const SIGUE = 23, PASEA = 1.35;                            // rayo de Rayito: hasta cuando sigue al rival (cae en 28) y cuanto se mueve por tick
const choca = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

class Peleador {
  constructor(p, aspecto, lado, maquina) { p = conTipo(p, aspecto); this.p = p; this.hojas = [hojaDe(aspecto), p.otra ? hojaDe({ ...aspecto, ...p.otra }) : null]; this.lado = lado; this.maq = maquina; this.max = 100 * p.vida; this.ganados = 0; this.nuevo(); }
  nuevo() {
    Object.assign(this, { x: this.lado ? 268 : 116, y: 0, vx: 0, vy: 0, d: this.lado ? -1 : 1, e: 'libre', anim: 'quieto', t: 0, vida: this.max, fant: this.max, inv: 0, atq: null, pego: 0, cola: null, combo: 0, comboT: 0, saltos: 0, brillo: 0, prev: { ...VACIO }, toque: { izq: -99, der: -99 }, corre: 0, tick: 0, gesto: null, racha: '', carga: this.carga || 0, sube: 0, forma: 0, espera: 0, quema: 0, desde: 0, hasta: 0, lado2: 1, arma: null });
    this.b = Object.fromEntries(Object.keys(BOOSTERS).map(k => [k, 0])); this.ia = { t: 0, plan: 'espera', c: { ...VACIO } };
  }
  get hoja() { return this.hojas[this.forma ? 1 : 0]; }
  get listo() { return !!this.p.poder && (this.forma ? !this.espera : this.carga >= 1); }   // si puede usar el poder ya
  suma(n) { if (!this.p.poder || this.forma || this.carga >= 1) return; this.carga = Math.min(1, this.carga + n); if (this.carga === 1) Sonido.suena('lleno'); }   // el poder crece solo y con cada golpe
  get vel() { return this.p.vel * (1 + .18 * this.b.cola); }
  pone(a, t = 0) { if (this.anim !== a) { this.anim = a; this.t = t; } }
  cuerpo() { if (this.inv || ['vuela', 'piso', 'levanta', 'ko', 'loro', 'grillo'].includes(this.e)) return null; const h = this.agachado ? 54 : this.p.alto || 80, a = this.p.ancho || 11; return [this.x - a, this.y - h, this.x + a, this.y]; }
  golpe() { if (!this.atq) return null; const A = ATAQUES[this.atq]; if (A.poder || A.tiro || this.t < A.ini || this.t >= A.ini + A.act || this.pego) return null; const [a, b, c, d] = A.caja; return this.d > 0 ? [this.x + a, this.y + b, this.x + c, this.y + d] : [this.x - c, this.y + b, this.x - a, this.y + d]; }
  ataca(n) { this.atq = n; this.e = 'ataque'; this.anim = n; this.t = 0; this.pego = 0; this.cola = null; this.agachado = n === 'barrida'; const A = ATAQUES[n]; if (A.aire) { if (A.vx) this.vx = this.d * A.vx; if (A.vy) this.vy = Math.max(this.vy, A.vy); } else if (!n.startsWith('aire')) this.vx = A.poder || A.tiro ? 0 : this.d * (A.av || .9); if (!A.poder && !A.tiro) Sonido.suena('aire'); }
  paso(c, rival, J) {
    const nuevo = k => c[k] && !this.prev[k]; this.tick++; this.t++; if (this.inv) this.inv--; if (this.comboT && !--this.comboT) this.combo = 0; if (this.espera) this.espera--; if (this.forma) { if (!(this.forma === 1 && this.atq === 'tentaculo') && !--this.forma) { Sonido.suena('vuelve'); J.chispa(this.x, this.y - 74, '#e2432b', 12); } } else this.suma(1 / CARGA); if (this.sube) this.sube--;
    if (this.fant > this.vida) this.fant = Math.max(this.vida, this.fant - .6);
    if (this.quema) { this.quema--; if (J.fase === 'pelea' && this.vida > 1) { this.vida = Math.max(1, this.vida - ARDE); if (this.quema % 24 === 0) J.chispa(this.x, this.y - 40, '#ffb347', 3); } }   // el aceite quema de a poco, pero no voltea
    if (this.e === 'grillo') { this.brinco(J); this.prev = { ...c }; return; }
    if (this.e === 'loro') { this.vuelo(rival, J); this.prev = { ...c }; return; }
    const aire = this.y < 0, boton = nuevo('pina') ? 'pina' : nuevo('patada') ? 'patada' : null;
    if (this.e === 'libre') {
      this.agachado = false;
      if (!aire) {
        if (rival.e !== 'loro') this.d = rival.x >= this.x ? 1 : -1; this.saltos = 0;   // mientras la cotorra vuela no se da vuelta: por eso pica en la espalda
        if (nuevo('poder') && this.listo) { this.corre = 0; if (!this.forma) this.carga = 0; if (this.p.otra) { if (!this.forma) { this.forma = FORMA; this.brillo = 6; Sonido.suena('pulpo'); J.chispa(this.x, -74, '#e2432b', 22, 1); J.textos.push({ x: this.x, y: -104, t: 55, s: '¡PULPO!', c: '#ff8a5c' }); } this.espera = OTRO; } this.ataca(this.p.poder); }
        else if (['usa', 'agarra', 'cambia'].some(k => nuevo(k) && this.manejaArma(k, J))) { }
        else if (boton) { this.ataca(busca(EN_PISO, apunta(c, this.d) + boton)); }
        else if (c.cubre) { this.vx *= .6; this.agachado = !!c.aba; this.corre = 0; this.pone(c.aba ? 'cubreBajo' : 'cubre'); }
        else if (c.arr) { this.vy = -6.3; this.y = -.1; this.vx = (c.der - c.izq) * 1.9 * this.vel; this.saltos = 1; this.corre = 0; this.pone('sube'); Sonido.suena('salto'); J.polvo(this.x, 4); }
        else if (c.aba) { this.vx *= .6; this.agachado = true; this.corre = 0; this.pone('agacha'); }
        else {
          const m = c.der - c.izq || (c.corre ? this.d : 0); for (const [k, s] of [['der', 1], ['izq', -1]]) if (nuevo(k)) { if (this.tick - this.toque[k] < 14) { this.corre = s; J.polvo(this.x, 3); } this.toque[k] = this.tick; }
          if (c.corre && m) { if (!this.corre) J.polvo(this.x, 3); this.corre = m; } if (m !== this.corre) this.corre = 0;
          if (m) { const adel = m === this.d; this.vx = m * this.vel * (this.corre ? (adel ? 3 : 2.5) : adel ? 1.5 : 1.25); if (this.corre && adel) this.pone('corre'); else { if (this.anim !== 'camina') { this.anim = 'camina'; this.t = 0; } if (!adel) this.t = (this.t + 34) % 36; } }
          else { this.vx *= .6; this.pone('quieto'); }
        }
      } else {
        if (boton) this.ataca(busca(EN_AIRE, apunta(c, this.d) + boton));
        else if (nuevo('arr') && this.b.alfajor && this.saltos < 1 + this.b.alfajor) { this.saltos++; this.vy = -5.8; this.vx = (c.der - c.izq) * 1.9 * this.vel; this.anim = (c.der - c.izq) * this.d < 0 ? 'mortalAtras' : 'mortal'; this.t = 0; Sonido.suena('salto'); J.polvo(this.x, 4, this.y); }   // el segundo salto es una mortal
        else if (this.vy > 0 && !(this.anim.startsWith('mortal') && this.t < ANIM.mortal.dur)) this.pone('cae');
      }
    } else if (this.e === 'ataque') {
      const A = ATAQUES[this.atq], dur = ANIM[this.atq].dur; if (boton) this.cola = apunta(c, this.d) + boton; if (!aire) this.vx *= .86; if (A.hace && this.t === A.ini) J[A.hace](this); if (this.t > 18 && J.tentaculos.some(q => q.de === this)) this.t = 18;   // aguanta la pose hasta que vuelve el tentaculo
      const sig = this.cola && busca(A.sigue, this.cola);
      if (sig && this.t >= A.ini + A.act + 1) this.ataca(sig); else if (this.t >= dur && !aire) this.libera(); else if (this.t >= dur) { this.e = 'libre'; this.atq = null; }
    } else if (this.e === 'golpe') { if (!aire) this.vx *= .86; if (--this.atur <= 0 && !aire) this.libera(); }
    else if (this.e === 'aturdido') { if (!aire) { this.vx *= .8; if (--this.atur <= 0) this.libera(); } }
    else if (this.e === 'atrapado') this.vx = 0;
    else if (this.e === 'bloqueo') { this.vx *= .84; if (--this.atur <= 0) this.libera(); }
    else if (this.e === 'piso') { this.vx *= .82; if (this.t > 26 && this.vida > 0) { this.e = 'levanta'; this.anim = 'levanta'; this.t = 0; } }
    else if (this.e === 'levanta') { this.vx = 0; if (this.t >= 26) { this.libera(); this.inv = 16; } }
    else this.vx *= this.e === 'vuela' && this.lejos ? .985 : .8;
    // movimiento
    this.x += this.vx; if (this.y < 0) { this.vy += .32; this.y += this.vy; if (this.y >= 0) this.aterriza(J); }
    this.x = Math.max(16, Math.min(W - 16, this.x)); this.prev = { ...c };
  }
  aturde(J) { this.e = 'aturdido'; this.atq = null; this.cola = null; this.corre = 0; this.agachado = false; this.anim = 'mareado'; this.t = 0; this.atur = ATURDE; this.vx = 0; this.brillo = 4; J.textos.push({ x: this.x, y: -100, t: 70, s: '¡ATURDIDO!', c: '#ffd23f' }); vibra(this.lado, 1); }
  brinco(J) {
    const k = Math.min(1, this.t / SALTA); this.x = this.desde + (this.hasta - this.desde) * k; this.y = -500 * k * (1 - k); this.vx = 0; this.vy = 0; if (this.t < SALTA) return;
    this.y = 0; this.d = -this.lado2; this.libera(); J.polvo(this.x, 16); J.chispa(this.x, -4, '#e6d3c4', 14, 1); if (J.fase !== 'pelea') return;
    J.sacude = 11; J.castigo += 8; Sonido.suena('tiembla'); vibra(0, 1); vibra(1, 1); for (const d of [1, -1]) J.tiros.push({ de: this, n: 'temblor', x: this.x, y: 0, d, t: 0, espera: 0 });
  }
  vuelo(el, J) {
    const s = this.lado2, k = Math.min(1, this.t / VUELA), e = k * k * (3 - 2 * k); if (this.t < FIJA) this.hasta = Math.max(16, Math.min(W - 16, el.x + s * 30));
    this.x = this.desde + (this.hasta - this.desde) * e; this.y = -380 * k * (1 - k); this.vx = 0; this.vy = 0; if (this.t % 14 === 1) Sonido.suena('aletea'); if (this.t < VUELA) return;
    this.y = 0; this.d = -s; this.libera(); J.chispa(this.x, -40, '#7fd03a', 14, 1); J.polvo(this.x, 5); const c = el.cuerpo();
    if (J.fase === 'pelea' && c && el.y > -30 && Math.abs(el.x - this.x) < 44 && (el.x - this.x) * s <= 2) { if (Math.abs(el.x - this.x) < 30) el.x = Math.max(16, Math.min(W - 16, this.x - s * 30)); el.recibe('picotazo', this, J, el.x + s * 8, -58, -s); }
  }
  libera() { this.e = 'libre'; this.atq = null; this.anim = 'quieto'; this.t = 0; this.agachado = false; }
  aterriza(J) {
    this.y = 0; this.vy = 0; J.polvo(this.x, this.e === 'vuela' ? 10 : 3);
    if (this.e === 'vuela') { this.e = 'piso'; this.anim = 'piso'; this.t = 0; Sonido.suena('cae'); J.sacude = Math.max(J.sacude, 5); } else { Sonido.suena('pisa'); const pica = this.atq === 'picada'; if (this.e === 'ataque') this.libera(); this.vx *= .3; if (pica) { this.e = 'golpe'; this.atur = 7; this.anim = 'agacha'; } }   // la picada deja un instante agachado
  }
  recibe(n, de, J, px, py, s = de.d) {
    const A = ATAQUES[n], cubierto = (this.e === 'bloqueo' || (this.e === 'libre' && this.prev.cubre && this.y === 0)) && s !== this.d && !A.sincubre && (!A.bajo || this.agachado);
    let dano = A.dano * de.p.fuerza * (1 + .25 * de.b.vino) ; for (let i = 0; i < this.b.dulce; i++) dano *= .8;
    de.pego = 1; if (!A.poder) { de.suma(A.dano * POR_GOLPE * (cubierto ? .3 : 1)); de.sube = 12; }
    if (cubierto) { this.vida = Math.max(1, this.vida - dano * .12); this.e = 'bloqueo'; this.atur = 13; this.vx = s * A.emp * 1.3; J.chispa(px, py, '#bfe4ff', 5); J.pausa = 4; Sonido.suena('cubre'); vibra(this.lado, 0); return; }
    de.racha = de.comboT && de.racha ? de.racha + ' ' + n : n; J.castigo += dano;   // castigo: lo que aguanto el escenario en toda la pelea
    const co = COMBOS.find(q => q.clave === de.racha); if (co) { J.textos.push({ x: de.x, y: -108, t: 70, s: '¡' + co.nombre + '!', c: '#8fe08a' }); Sonido.suena('agarra'); }
    de.combo = de.comboT ? de.combo + 1 : 1; de.comboT = 48; dano *= Math.max(.55, 1 - (de.combo - 1) * .1); this.vida = Math.max(0, this.vida - dano); this.combo = 0; if (this.atq && ATAQUES[this.atq].poder && !this.p.otra && this.t < ATAQUES[this.atq].ini) this.carga = .5; this.atq = null; this.corre = 0; this.brillo = 5;
    const fuerte = !!A.tumba || this.vida <= 0; J.pausa = fuerte ? 9 : 5; J.sacude = fuerte ? 6 : 3; J.chispa(px, py, fuerte ? '#ffd23f' : '#fff4c0', fuerte ? 14 : 8, fuerte); Sonido.suena(fuerte ? 'fuerte' : 'golpe'); vibra(this.lado, fuerte);
    this.d = -s; this.agachado = false;
    if (fuerte || this.y < 0) { this.lejos = A.lejos; this.e = 'vuela'; this.anim = 'vuela'; this.t = 0; this.vx = s * A.emp; this.vy = -(A.tumba || 3); this.y = Math.min(this.y, -.1); }
    else { this.e = 'golpe'; this.anim = A.caja[3] > -30 ? 'dolorBajo' : 'dolorAlto'; this.t = 0; this.atur = A.atur; this.vx = s * A.emp; }
  }
  dibuja(g, piso) {
    if (this.inv && this.inv & 2) return; const x = Math.round(this.x), y = Math.round(piso + this.y), luz = this.brillo && this.brillo-- > 2; if (this.e === 'loro') { Loro.pon(g, x, y - 42, this.lado2, this.t); return; } if (this.e === 'grillo') { Grillo.pon(g, x, y - 16, this.lado2, this.t); return; }
    g.save(); g.translate(x, y); if (this.d < 0) g.scale(-1, 1); this.hoja.pon(g, this.anim, this.t, this.gesto, luz, this.enMano); g.restore();
    if (this.anim === 'rayo' && this.t > 8) for (let i = 0; i < 3; i++) { const k = (this.t + i * 17) % 50, a = Math.round(x + this.d * (16 + i * 7) + Math.sin(k * .2 + i) * 3), b = Math.round(y - 74 - k * .7), c = ['#ffe85a', '#8fe6ff', '#ff8ac0'][i]; g.fillStyle = '#16101e'; g.fillRect(a - 1, b - 1, 5, 4); g.fillRect(a + 2, b - 8, 3, 10); g.fillRect(a + 4, b - 8, 4, 4); g.fillStyle = c; g.fillRect(a, b, 3, 2); g.fillRect(a + 3, b - 7, 1, 8); g.fillRect(a + 4, b - 7, 3, 2); }   // notas de la cancion
    if (this.quema) fuegos(g, x, y, this.quema);
    if (this.e === 'aturdido') for (let i = 0; i < 3; i++) { const a = this.t * .13 + i * 2.094, ex = Math.round(x + Math.cos(a) * 14), ey = Math.round(y - 91 + Math.sin(a) * 4); g.fillStyle = '#16101e'; g.fillRect(ex - 3, ey - 1, 7, 3); g.fillRect(ex - 1, ey - 3, 3, 7); g.fillStyle = '#ffd23f'; g.fillRect(ex - 2, ey, 5, 1); g.fillRect(ex, ey - 2, 1, 5); }
  }
}
const lz = document.createElement('canvas'); lz.width = SW; lz.height = SH;
function blanco(c) { const g = lz.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, SW, SH); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, SW, SH); return lz; }

/* La maquina: decide cada tanto segun la dificultad y aprieta los mismos botones que una persona */
const NIVELES = [{ nombre: 'TRANQUI', piensa: 34, pega: .4, cubre: .18, combo: .25 }, { nombre: 'PICANTE', piensa: 20, pega: .62, cubre: .45, combo: .6 }, { nombre: 'BRAVÍSIMO', piensa: 10, pega: .82, cubre: .74, combo: .92 }];
function piensa(yo, el, J) {
  const D = J.nivel ?? memoria.dificultad, N = NIVELES[D], I = yo.ia, dist = Math.abs(el.x - yo.x), hacia = el.x > yo.x ? 'der' : 'izq', lejos = hacia === 'der' ? 'izq' : 'der', r = dado, c = { ...VACIO };
  const bus = J.m.escena === 'omnibus' && saltaBus(yo, J, D); if (bus) return bus;
  if (el.atq && !I.vio) { I.vio = 1; if (dist < 58 && r() < N.cubre) { I.plan = 'cubre'; I.t = 20; I.bajo = el.atq === 'barrida' && r() < .8; } } else if (!el.atq) I.vio = 0;
  if (el.atq === 'tentaculo' && !I.vioT) { I.vioT = 1; if (r() < N.cubre) { I.plan = 'cubre'; I.t = 34; I.bajo = 0; } } else if (el.atq !== 'tentaculo') I.vioT = 0;
  const tiro = J.tiros.some(q => q.de !== yo && !q.charco && !q.muerta && q.espera <= 0 && (yo.x - q.x) * q.d > 0 && (yo.x - q.x) * q.d < 75); if (tiro && !I.vioP) { I.vioP = 1; if (r() < N.cubre) { I.plan = 'cubre'; I.t = 30; I.bajo = 0; } } else if (!tiro) I.vioP = 0;
  const cae = J.peligros.some(q => q.cerca && Math.abs(q.x - yo.x) < 30); if (cae && !I.vioE) { I.vioE = 1; if (r() < N.cubre) { I.plan = r() < .6 ? 'aleja' : 'cubre'; I.t = 26; I.bajo = 0; } } else if (!cae) I.vioE = 0;
  if (yo.atq !== I.atq) { I.atq = yo.atq; I.dir = elige(['', '', '>', '<', 'v']); if (yo.atq && I.sigue && r() < .4) I.plan = elige(['pina', 'patada']); }   // varia los golpes y arma combos
  const apunto = () => { if (I.dir === '>') c[hacia] = 1; else if (I.dir === '<') c[lejos] = 1; else if (I.dir === 'v') c.aba = 1; };
  const rayo = J.rayos.some(q => q.de !== yo && q.t > 4 && q.t < 28); if (rayo && !I.vioY) { I.vioY = 1; if (r() < N.cubre) { I.plan = 'aleja'; I.t = 24; } } else if (!rayo) I.vioY = 0;
  const caidos = ['piso', 'levanta', 'vuela'].includes(el.e), bo = J.booster, mia = yo.arma && ARMAS[yo.arma], tirada = !mia && J.armas.find(q => q.y === 0 && Math.abs(q.x - yo.x) < 150);
  if (--I.t <= 0) {
    I.t = entero(N.piensa * azar(.6, 1.4)); I.pulsa = 0;
    if (bo && Math.abs(bo.x - yo.x) < Math.abs(bo.x - el.x) + 50 && r() < .75) I.plan = 'booster';
    else if (tirada && dist > 40 && r() < .55) { I.plan = 'arma'; I.t = 50; }
    else if (caidos) I.plan = r() < .5 ? 'aleja' : 'espera';
    else if (dist > 130) I.plan = r() < .6 ? 'corre' : 'acerca'; else if (dist > 46) I.plan = r() < .16 ? 'salta' : r() < .8 ? 'acerca' : 'aleja';
    else I.plan = r() < N.pega ? elige(['pina', 'pina', 'pina', 'patada', 'patada', 'gancho', 'barrida']) : elige(['cubre', 'aleja', 'espera']);
    if (I.plan === 'cubre') I.bajo = r() < .3; I.sigue = r() < N.combo;
  }
  if ((el.e === 'aturdido' || el.e === 'atrapado') && !['corre', 'pina', 'patada'].includes(I.plan)) { I.plan = dist > 50 ? 'corre' : elige(['pina', 'patada']); I.t = 24; I.sigue = 1; }
  if (yo.listo && yo.e === 'libre' && !caidos && el.e !== 'aturdido' && dist > 46 && dist < (['chifle', 'tentaculo', 'aceite'].includes(yo.p.poder) ? 140 : 250) && r() < .02 * (D + 1)) c.poder = 1;
  if (mia && yo.e === 'libre' && yo.y === 0 && !caidos && (mia.cerca ? dist < ATAQUES[mia.usa].caja[2] + 4 && r() < .03 * (D + 1) : dist > 60 && dist < (yo.arma === 'botella' ? 190 : 300) && r() < .014 * (D + 1))) c.usa = 1;
  const pulso = I.t & 2 ? 1 : 0; if (el.e === 'loro' && el.t === FIJA - 2 && r() < N.cubre * .7) c.arr = 1;
  switch (I.plan) {
    case 'acerca': c[hacia] = dist > 34 ? 1 : 0; break; case 'corre': c[hacia] = (I.pulsa = (I.pulsa || 0) + 1) !== 4 ? 1 : 0; break; case 'aleja': c[lejos] = 1; break;
    case 'cubre': c.cubre = 1; c.aba = I.bajo ? 1 : 0; break;
    case 'salta': c[hacia] = 1; c.arr = yo.y === 0 ? pulso : 0; if (yo.vy > -1 && dist < 60) { c.patada = pulso; if (pulso) { c[hacia] = 0; apunto(); } } break;
    case 'booster': if (!bo) { I.t = 0; break; } if (Math.abs(bo.x - yo.x) > 8) c[bo.x > yo.x ? 'der' : 'izq'] = 1; if (Math.abs(bo.x - yo.x) < 26 && bo.y < -62) c.arr = pulso; break;
    case 'arma': if (!tirada) { I.t = 0; break; } if (Math.abs(tirada.x - yo.x) > 12) c[tirada.x > yo.x ? 'der' : 'izq'] = 1; else c.agarra = pulso; break;
    case 'gancho': case 'barrida': c.aba = 1; if (!yo.atq) c[I.plan === 'gancho' ? 'pina' : 'patada'] = I.t & 4 ? 0 : 1; if (yo.atq) I.plan = 'espera'; break;
    case 'pina': case 'patada': if (dist > 38 && !yo.atq) c[hacia] = 1; if (!yo.atq || (I.sigue && yo.pego)) { c[I.plan === 'pina' && yo.atq === 'pina2' && I.bajo ? 'patada' : I.plan] = pulso; if (pulso && (yo.atq || dist <= 38)) apunto(); } if (yo.atq && I.sigue) I.t = Math.max(I.t, 3); break;
  }
  return c;
}

class Pelea {
  constructor(mapa, a, b, reglas) {                       // meta: rounds para ganar; nivel: dificultad propia (si no, la del menu); van: ganadas seguidas del infinito; conArmas y conCosas: si caen armas y consumibles
    this.m = mapa; this.P = [a, b]; Object.assign(this, { meta: 2, nivel: null, rotulo: '', van: -1, clima: '', conArmas: true, conCosas: true }, reglas); this.round = 1; this.castigo = 0; this.etapa = 0; this.caeT = 999; this.empieza(); }
  empieza() { this.P.forEach(p => p.nuevo()); Object.assign(this, { reloj: 60 * 60, fase: 'entra', ft: 0, chispas: [], textos: [], sacude: 0, pausa: 0, booster: null, prox: 300, lento: 0, ondas: [], tentaculos: [], tiros: [], rayos: [], peligros: [], proxP: 260, armas: [], proxA: 260 }); }
  truena(p) { Sonido.suena('rapea'); this.rayos.push({ de: p, x: 0, t: 0 }); }
  insulta(p) { const L = [...INSULTOS]; for (let i = L.length - 1; i > 0; i--) { const k = entero(dado() * (i + 1)); [L[i], L[k]] = [L[k], L[i]]; } for (let i = 0; i < 3; i++) this.tiros.push({ de: p, n: 'insulto', s: L[i], x: p.x + p.d * 20, y: p.y - 66 + i * 7, d: p.d, v: 4.6, espera: i * 13, t: 0, an: 14 }); }
  patea(p) { Sonido.suena('pelota'); Sonido.suena('fuego'); this.tiros.push({ de: p, n: 'pelotazo', x: p.x + p.d * 34, y: p.y - 25, vy: -1.4, d: p.d, v: 6.4, espera: 0, t: 0, an: 10, al: 9 }); this.sacude = 2; }
  engrilla(p) { const el = this.P[0] === p ? this.P[1] : this.P[0]; Sonido.suena('grillo'); p.e = 'grillo'; p.atq = null; p.t = 0; p.lado2 = el.x >= p.x ? 1 : -1; p.desde = p.x; p.hasta = p.lado2 > 0 ? W - 34 : 34; this.chispa(p.x, -34, '#b07a44', 20, 1); this.textos.push({ x: p.x, y: -84, t: 50, s: '¡CRI CRI!', c: '#e0a868' }); }
  pasoTemblor(q, el) {
    q.t++; q.x += q.d * ONDA; this.sacude = Math.max(this.sacude, 3); if (q.t % 4 === 0) this.polvo(q.x, 2); const c = el.cuerpo();
    if (!q.dio && c && el.y > -12 && Math.abs(el.x - q.x) < 15) { q.dio = 1; el.recibe('temblor', q.de, this, el.x, -10, q.d); } if (q.x < -40 || q.x > W + 40) q.fin = 1;
  }
  aceita(p) { Sonido.suena('aceite'); this.tiros.push({ de: p, n: 'aceite', x: p.x + p.d * 26, y: p.y - 54, vy: -2.5, d: p.d, v: 2.7, espera: 0, t: 0, charco: 0 }); }
  emplumate(p) { const el = this.P[0] === p ? this.P[1] : this.P[0]; Sonido.suena('cotorra'); p.e = 'loro'; p.atq = null; p.t = 0; p.lado2 = el.x >= p.x ? 1 : -1; p.desde = p.x; p.hasta = el.x; this.chispa(p.x, -44, '#7fd03a', 22, 1); this.textos.push({ x: p.x, y: -96, t: 50, s: '¡CRUAAA!', c: '#9be04a' }); }
  pasoAceite(q, el) {
    q.t++; const c = el.cuerpo();
    if (q.charco) { if (--q.charco <= 0) q.fin = 1; if (c && el.y > -4 && Math.abs(el.x - q.x) < 26 && el.quema < QUEMA - 90) { el.quema = QUEMA - 70; Sonido.suena('fritura'); } return; }   // el charco tambien quema si lo pisa
    q.x += q.d * q.v; q.vy += .14; q.y += q.vy; const v = el.vida;
    if (c && choca([q.x - 13, q.y - 12, q.x + 13, q.y + 12], c)) { const cubre = el.e === 'bloqueo' || (el.e === 'libre' && el.prev.cubre && el.y === 0 && q.d !== el.d); el.recibe('aceite', q.de, this, el.x - q.d * 8, q.y, q.d); if (!cubre && el.vida < v) el.quema = QUEMA; Sonido.suena('fritura'); this.chispa(q.x, q.y, '#ffc23a', 16, 1); q.fin = 1; }
    else if (q.y > -3) { q.y = 0; q.charco = CHARCO; Sonido.suena('fritura'); this.chispa(q.x, -3, '#ffc23a', 10); } else if (q.x < -30 || q.x > W + 30) q.fin = 1;
  }
  pasoTiros() {
    for (const q of this.tiros) {
      if (q.n === 'temblor') { this.pasoTemblor(q, this.P[0] === q.de ? this.P[1] : this.P[0]); continue; }
      if (q.arma) { this.pasoProyectil(q); continue; }
      if (q.n === 'aceite') { this.pasoAceite(q, this.P[0] === q.de ? this.P[1] : this.P[0]); continue; }
      const el = this.P[0] === q.de ? this.P[1] : this.P[0];
      if (q.espera > 0) { q.espera--; if (q.de.atq !== q.n) q.fin = 1; continue; }                            // si lo cortan, no sigue insultando
      if (!q.t++ && q.s) Sonido.suena('aire');
      if (q.muerta) { q.x += q.vx; q.vy += .25; q.y += q.vy; if (q.y > -9) { q.y = -9; q.vy *= -.5; } if (--q.muerta <= 0) q.fin = 1; continue; }
      q.x += q.d * q.v; if (!q.s) { q.vy += .055; q.y += q.vy; } if (q.x < -40 || q.x > W + 40 || q.y > 0) { q.fin = 1; continue; }
      const c = el.cuerpo(); if (c && choca([q.x - q.an, q.y - (q.al || 6), q.x + q.an, q.y + (q.al || 6)], c)) { el.recibe(q.n, q.de, this, el.x - q.d * 8, q.y, q.d); if (q.s) q.fin = 1; else { q.muerta = 45; q.vx = -q.d * 1.3; q.vy = -3.6; Sonido.suena('pelota'); } }
    }
    this.tiros = this.tiros.filter(q => !q.fin);
    for (const q of this.rayos) {
      const el = this.P[0] === q.de ? this.P[1] : this.P[0]; if (q.t < 5) q.x = el.x; else if (q.t < SIGUE) q.x += Math.max(-PASEA, Math.min(PASEA, el.x - q.x)); q.t++;   // despues de apuntar lo sigue un poco: caminando te alcanza, corriendo zafas
      if (q.t === 28) { Sonido.suena('trueno'); this.sacude = 7; this.polvo(q.x, 12); this.chispa(q.x, -4, '#ffe85a', 16, 1); if (el.cuerpo() && Math.abs(el.x - q.x) < 17) el.recibe('rayo', q.de, this, el.x, -60, Math.sign(el.x - q.de.x) || q.de.d); }
    }
    this.rayos = this.rayos.filter(q => q.t < 44);
  }
  dibujaTiros(g, piso) {
    for (const q of this.rayos) {
      const x = Math.round(q.x); g.fillStyle = '#4a4460'; for (const [i, j, w] of [[-20, 6, 40], [-14, 1, 26], [-24, 11, 48], [-16, 16, 32]]) g.fillRect(x + i, j + 30, w, 6); g.fillStyle = '#6d6688'; g.fillRect(x - 12, 32, 20, 2); g.fillRect(x - 20, 37, 26, 2);   // nubarron
      if (q.t < 28) { if (q.t & 4) { g.fillStyle = '#ffe85a'; g.fillRect(x - 18, piso, 36, 1); g.fillRect(x - 14, piso + 2, 28, 1); g.fillRect(x - 1, 48 + q.t, 2, 5); } continue; }
      if (q.t < 31) { g.fillStyle = 'rgba(255,255,240,.45)'; g.fillRect(-9, -9, W + 18, H + 18); } if (q.t > 36 && q.t & 1) continue;
      let y = 48, a = x, s = (q.t >> 2) * 37 + 11; const P = []; while (y < piso) { s = (s * 73 + 41) % 997; const b = y + 14 >= piso ? x : x + s % 23 - 11, z = Math.min(piso, y + 14); for (let j = y; j < z; j++) P.push([Math.round(a + (b - a) * (j - y) / (z - y)), j]); a = b; y = z; }
      for (const [w, c] of [[5, '#f0a41e'], [3, '#ffe85a'], [1, '#ffffff']]) { g.fillStyle = c; for (const [i, j] of P) g.fillRect(i - w, j, w * 2 + 1, 1); }
    }
    for (const q of this.tiros) if (q.arma) this.dibujaProyectil(g, q, piso); else if (q.n === 'aceite') dibujaAceite(g, q, piso); else if (q.n === 'temblor') dibujaTemblor(g, q, piso); else if (q.espera <= 0) {
      const x = Math.round(q.x), y = Math.round(piso + q.y); if (q.s) { letra(g, q.s, x, y - 4 + Math.round(Math.sin(q.t * .6) * 2), { f: 'g', al: .5, c: q.t & 4 ? '#ff6a4a' : '#ffd23f' }); continue; }
      if (!q.muerta) for (const [k, c] of [[1, '#d8341e'], [.78, '#f5821f'], [.5, '#ffd84a']]) {   // la pelota va envuelta en fuego, con la cola para atras
        g.fillStyle = c; for (let b = -13; b < 36; b++) { const h = ((b < 0 ? Math.sqrt(172 - b * b) : 13 * (1 - b / 38)) + Math.sin(b * .8 - q.t * 1.1) * 2.4) * k - (b > 0 ? b * (1 - k) * .3 : 0); if (h > .5) g.fillRect(x - q.d * b, Math.round(y - h - (b > 0 ? b * .08 : 0)), 1, Math.round(h * 2)); }
      }
      const r = q.t * .35; for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const d = i * i + j * j; if (d > 86) continue; const n = Math.cos(Math.atan2(j, i) * 5 - r * 5), D = Math.sqrt(d); g.fillStyle = d > 66 ? '#16101e' : D < 3 || (D > 5.6 && n > .5) || (D >= 3 && D <= 5.6 && Math.cos(Math.atan2(j, i) * 5 - r * 5) > .93) ? '#2a2636' : i + j > 6 ? '#bfbccb' : '#ffffff'; g.fillRect(x + i, y + j, 1, 1); }
    }
  }
  estira(p) { Sonido.suena('estira'); this.tentaculos.push({ de: p, r: 6, s: 1, t: 0, preso: null }); }
  pasoTentaculos() {
    for (const q of this.tentaculos) {
      const p = q.de, el = this.P[0] === p ? this.P[1] : this.P[0]; q.t++;
      if (p.atq !== 'tentaculo') { q.fin = 1; if (q.preso && el.e === 'atrapado') el.libera(); continue; }   // si le pegan, lo suelta
      q.r += q.s * (q.preso ? 6 : 10); if (q.r >= ALCANCE) q.s = -1;
      if (q.s > 0) {
        const x = p.x + p.d * (q.r + 8), c = el.cuerpo(); if (c && choca([x - 8, p.y - 50, x + 8, p.y - 30], c)) {
          q.s = -1;
          if ((el.e === 'bloqueo' || (el.e === 'libre' && el.prev.cubre && el.y === 0)) && el.d !== p.d) { el.e = 'bloqueo'; el.atur = 12; el.vx = p.d * 1.5; this.chispa(x, -46, '#bfe4ff', 6); Sonido.suena('cubre'); }
          else { q.preso = el; q.r = Math.abs(el.x - p.x) - 8; el.e = 'atrapado'; el.atq = null; el.cola = null; el.corre = 0; el.agachado = false; el.anim = 'mareado'; el.t = 0; el.vx = 0; el.brillo = 3; this.chispa(x, -46, '#ff8a5c', 10); Sonido.suena('atrapa'); vibra(el.lado, 1); }
        }
      } else if (q.preso) {
        if (el.e !== 'atrapado') { q.fin = 1; continue; } el.x = Math.max(16, Math.min(W - 16, p.x + p.d * (q.r + 8)));
        if (q.r <= 26) { q.fin = 1; el.e = 'golpe'; el.anim = 'dolorAlto'; el.t = 0; el.atur = 28; }
      } else if (q.r <= 6) q.fin = 1;
    }
    this.tentaculos = this.tentaculos.filter(q => !q.fin);
  }
  dibujaTentaculo(g, piso, q) {
    const p = q.de, d = p.d, x0 = p.x + d * 10, y0 = piso + p.y - 64, n = Math.max(2, Math.round(q.r)), el = q.preso, y1 = el ? piso + el.y - 50 : piso + p.y - 44, P = [];
    for (let i = 0; i <= n; i++) { const k = i / n; P.push([Math.round(x0 + d * i), Math.round(y0 + (y1 - y0) * k + Math.sin(i * .1 - q.t * .4) * 4 * Math.sin(k * 3.14) * (el ? .5 : 1)), Math.round(4 - 2 * k)]); }
    if (!el) { const [a, b] = P[n]; for (let i = 1; i < 9; i++) P.push([Math.round(a + d * Math.sin(i * .55) * 4), Math.round(b - 4 + Math.cos(i * .55) * 4), 1]); }   // punta enroscada
    g.fillStyle = '#16101e'; for (const [x, y, r] of P) g.fillRect(x - 1, y - r - 1, 3, r * 2 + 3);
    g.fillStyle = '#e2432b'; for (const [x, y, r] of P) g.fillRect(x, y - r, 1, r * 2 + 1); g.fillStyle = '#f27a55'; for (const [x, y, r] of P) g.fillRect(x, y - r, 1, r > 2 ? 2 : 1);
    g.fillStyle = '#fabe9e'; P.forEach(([x, y, r], i) => { if (r > 1 && i % 6 < 2) g.fillRect(x, y + r - 1, 1, 2); });
    if (el) for (let k = 0; k < 3; k++) { const x = Math.round(el.x), y = Math.round(piso + el.y - 58 + k * 9); for (let i = -12; i <= 12; i++) { const v = y + Math.round(i * d * -.16); g.fillStyle = '#16101e'; g.fillRect(x + i, v - 1, 1, 6); if (Math.abs(i) < 12) { g.fillStyle = '#e2432b'; g.fillRect(x + i, v, 1, 4); g.fillStyle = (i + 30) % 5 < 2 ? '#fabe9e' : '#a82a28'; g.fillRect(x + i, v + 3, 1, 1); } } }
  }
  chifla(p) { Sonido.suena('chifle'); this.ondas.push({ x: p.x + p.d * 12, y: p.y - 68, d: p.d, r: 6, de: p }); this.textos.push({ x: p.x, y: -102, t: 50, s: '¡FIIIUUU!', c: '#8fe6ff' }); this.sacude = 2; }
  pasoOndas() {
    for (const o of this.ondas) { o.r += 5; const el = this.P[0] === o.de ? this.P[1] : this.P[0], dx = (el.x - o.x) * o.d; if (!o.dio && dx > -12 && dx <= o.r + 8 && dx < ALCANCE && el.cuerpo()) { o.dio = 1; el.aturde(this); } }
    this.ondas = this.ondas.filter(o => o.r < ALCANCE);
  }
  polvo(x, n, y = 0) { for (let i = 0; i < n; i++) this.chispas.push({ x: x + azar(-9, 9), y: y - 1, vx: azar(-1, 1), vy: azar(-.8, -.1), t: entero(azar(12, 24)), c: '#e6d3c4', s: 2, g: 0 }); }
  chispa(x, y, c, n, grande) { for (let i = 0; i < n; i++) { const a = azar(0, 6.283), v = azar(1, grande ? 4 : 2.6); this.chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: entero(azar(8, 20)), c: i & 1 ? c : '#ffffff', s: i % 3 ? 1 : 2, g: .12 }); } this.chispas.push({ x, y, t: 7, m: 7, estrella: grande ? 15 : 9, c }); }
  paso(C) {
    this.ft++; const [a, b] = this.P;
    if (this.sacude) this.sacude = Math.max(0, this.sacude - .5);
    for (const q of this.chispas) { q.t--; if (!q.estrella) { q.x += q.vx; q.y += q.vy; q.vy += q.g; } } this.chispas = this.chispas.filter(q => q.t > 0);
    for (const q of this.textos) { q.t--; q.y -= .35; } this.textos = this.textos.filter(q => q.t > 0);
    if (this.pausa) { this.pausa--; for (const p of this.P) { const i = this.P.indexOf(p), c = C[i]; if (p.atq && !p.maq) for (const k of ['pina', 'patada']) if (c[k] && !p.prev[k]) { p.cola = apunta(c, p.d) + k; p.prev[k] = 1; } } return; }   // la pausa del golpe no pierde botones
    if (this.lento && this.ft % 3) return;
    this.m.paso([...this.P.filter(p => Math.abs(p.vx) > 1.6 || p.atq || p.e === 'piso').map(p => p.x)]);
    this.pasoEscena(this.fase === 'pelea');
    if (this.fase === 'entra') { if (this.ft === 2) Sonido.suena('campana'); this.P.forEach(p => { p.t++; }); if (this.ft > 110) { this.fase = 'pelea'; this.ft = 0; } return; }
    const vivo = this.fase === 'pelea'; this.pasoArmas(vivo); const K = this.P.map((p, i) => !vivo ? VACIO : p.maq ? piensa(p, this.P[1 - i], this) : C[i]);
    a.paso(K[0], b, this); b.paso(K[1], a, this);
    if (vivo && ![a.e, b.e].some(e => e === 'loro' || e === 'grillo') && (a.e !== 'vuela' && b.e !== 'vuela' && a.e !== 'piso' && b.e !== 'piso') && Math.abs(a.y - b.y) < 50) {   // no se atraviesan
      const s = b.x - a.x, f = 29 - Math.abs(s); if (f > 0) { const q = (s || .1) > 0 ? 1 : -1; a.x -= q * f / 2; b.x += q * f / 2; for (const p of this.P) p.x = Math.max(16, Math.min(W - 16, p.x)); }
    }
    if (vivo) {
      const g = this.P.map(p => p.golpe()), u = this.P.map(p => p.cuerpo()), nom = this.P.map(p => p.atq);   // se miden los dos antes de aplicar: los golpes a la vez valen para ambos
      for (const i of [0, 1]) if (g[i] && u[1 - i] && choca(g[i], u[1 - i])) { const G = g[i], U = u[1 - i]; this.P[1 - i].recibe(nom[i], this.P[i], this, (Math.max(G[0], U[0]) + Math.min(G[2], U[2])) / 2, (Math.max(G[1], U[1]) + Math.min(G[3], U[3])) / 2); this.P[i].pego = 1; }
      this.pasoOndas(); this.pasoTentaculos(); this.pasoTiros(); this.pasoBooster(); this.pasoPeligros(); this.reloj--;
      const caido = this.P.some(p => p.vida <= 0);
      if (caido || this.reloj <= 0) {
        this.fase = 'fin'; this.ft = 0; this.booster = null; this.tentaculos = []; this.tiros = this.tiros.filter(q => q.muerta); this.rayos = this.rayos.filter(q => q.t >= 28); for (const p of this.P) if (p.e === 'atrapado') p.libera(); this.porTiempo = !caido; const pa = a.vida / a.max, pb = b.vida / b.max;
        this.gano = Math.abs(pa - pb) < .001 ? null : pa > pb ? a : b; if (this.gano) this.gano.ganados++; else this.P.forEach(p => p.ganados++);
        this.perfecto = this.gano && this.gano.vida >= this.gano.max; if (caido) { this.lento = 70; Sonido.suena('ko'); } else Sonido.suena('campana');
      }
    }
    if (!vivo && (this.tiros.length || this.rayos.length)) this.pasoTiros(); if (!vivo) this.pasoPeligros();
    if (this.fase === 'bici') {                          // entre round y round pasa la vecina en bicicleta
      if (this.ft === 12) Sonido.suena('timbre'); if (this.ft >= Bici.DURA) { this.round++; this.empieza(); }
    }
    if (this.fase === 'fin') {
      if (this.ft > 80) this.lento = 0;
      if (this.ft === 120 || (this.ft > 120 && this.gano && this.gano.y === 0 && this.gano.anim !== 'gana')) for (const p of this.P) if ((p === this.gano) && p.y === 0) { p.e = 'gana'; p.arma = null; p.atq = null; p.anim = 'gana'; p.t = 0; }
      if (this.ft === 124 && this.gano) Sonido.suena('gana');
      if (this.ft > (this.meta === 1 ? 200 : 270)) { const [x, y] = this.P.map(p => p.ganados); if ((x >= this.meta || y >= this.meta) && x !== y) this.termino = 1; else { this.fase = 'bici'; this.ft = 0; } }
    }
  }
  pasoBooster() {
    if (!this.conCosas) return;
    if (!this.booster) {
      if (--this.prox <= 0) { const s = elige([-1, 1]); this.booster = { k: elige(Object.keys(BOOSTERS)), x: s > 0 ? -8 : W + 8, y: -60, vx: s * azar(.7, 1.2), vy: -3, t: 0 }; Sonido.suena('aparece'); }
      return;
    }
    const q = this.booster; q.t++; q.x += q.vx; q.vy += .17; q.y += q.vy; if ((q.x < 15 && q.vx < 0) || (q.x > W - 15 && q.vx > 0)) q.vx *= -1;
    if (q.y > -17) { q.y = -17; q.vy = -azar(4.6, 5.6); Sonido.suena('bota'); this.polvo(q.x, 2); }
    const caja = [q.x - 11, q.y - 14, q.x + 11, q.y + 14], T = this.P.filter(p => { const c = p.cuerpo(); return c && choca(caja, c); });
    if (T.length) {
      const p = elige(T), B = BOOSTERS[q.k]; p.b[q.k]++; if (q.k === 'chivito') { p.vida = Math.min(p.max, p.vida + p.max * .22); p.fant = Math.max(p.fant, p.vida); }
      this.textos.push({ x: p.x, y: -92, t: 80, s: B.nombre, c: B.color }, { x: p.x, y: -82, t: 80, s: B.efecto, c: '#ffffff' }); this.chispa(q.x, q.y, B.color, 14, 1); Sonido.suena('agarra'); this.booster = null; this.prox = entero(azar(480, 780));
    } else if (q.t > 780) { this.booster = null; this.prox = entero(azar(300, 600)); }
  }
  dibuja(g) {
    const piso = this.m.piso; g.save(); if (this.sacude) g.translate(Math.round(azar(-1, 1) * this.sacude * .5), Math.round(azar(-1, 1) * this.sacude * .5));
    this.m.dibuja(g, this);
    g.fillStyle = 'rgba(22,16,30,.38)'; for (const p of this.P) { const w = Math.max(8, 17 + p.y * .1), l = p.e === 'piso' ? 14 : 0, x = Math.round(p.x); g.fillRect(x - w - l, piso - 1, (w + l) * 2, 3); g.fillRect(x - w - l + 4, piso - 2, (w + l) * 2 - 8, 5); }
    this.dibujaArmas(g, piso); g.fillStyle = 'rgba(22,16,30,.38)'; const q = this.booster; if (q) { g.fillRect(Math.round(q.x) - 9, piso, 18, 2); }
    const orden = this.P[0].atq || this.P[1].e === 'golpe' ? [1, 0] : [0, 1]; for (const i of orden) this.P[i].dibuja(g, piso);
    if (q && !(q.t > 620 && q.t & 4)) { const B = BOOSTERS[q.k], x = Math.round(q.x), y = Math.round(piso + q.y), r = 22 + (entero(q.t / 6) & 1); g.fillStyle = B.color; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + q.t * .05; g.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r) - 1, 2, 2); } ponBooster(g, q.k, x, y); }
    for (const q of this.tentaculos) this.dibujaTentaculo(g, piso, q);
    this.dibujaTiros(g, piso);
    this.dibujaPeligros(g, piso);
    for (const o of this.ondas) for (let k = 0; k < 4; k++) { const r = o.r - k * 11; if (r < 4) continue; g.fillStyle = ['#ffffff', '#8fe6ff', '#4fb8f0', '#3f7fd0'][k]; const n = Math.ceil(r * .5); for (let i = -n; i <= n; i++) { const a = i / n * .55; g.fillRect(Math.round(o.x + o.d * Math.cos(a) * r), Math.round(piso + o.y + Math.sin(a) * r), 2, 2); } }
    this.dibujaChispas(g, piso); this.dibujaFogonazos(g, piso); Clima.adelante(g, this.clima, tic, piso);
    for (const t of this.textos) letra(g, t.s, Math.max(40, Math.min(W - 40, Math.round(t.x))), Math.round(piso + t.y), { c: t.c, al: .5 });
    if (this.fase === 'bici') Bici.dibuja(g, piso, this.ft, this.round & 1 ? 1 : -1);
    g.restore(); this.tablero(g);
  }
  dibujaChispas(g, piso) {
    for (const c of this.chispas) {
      const x = Math.round(c.x), y = Math.round(piso + c.y); g.fillStyle = c.c;
      if (c.estrella) { const r = c.estrella * (c.t / c.m); for (let i = 0; i < 8; i++) { const a = i * .785 + .3, l = i & 1 ? r * .55 : r; for (let j = 2; j < l; j += 2) g.fillRect(Math.round(x + Math.cos(a) * j), Math.round(y + Math.sin(a) * j), 2, 2); } g.fillStyle = '#ffffff'; g.fillRect(x - 3, y - 3, 6, 6); }
      else g.fillRect(x, y, c.s, c.s);
    }
  }
  tablero(g) {
    const AN = 146; this.P.forEach((p, i) => {
      const x = i ? W - 12 - AN : 12, der = i === 1, r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(der ? 2 * x + AN - a - w : a, b, w, h); }, k = v => Math.round(AN * v / p.max);
      r(x - 2, 8, AN + 4, 13, '#16101e'); r(x - 1, 9, AN + 2, 11, '#f0e9da'); r(x, 10, AN, 9, '#3a2036');
      // la vida se vacia hacia afuera, como en los arcades
      r(x + AN - k(p.fant), 10, k(p.fant), 9, '#e0524a'); const v = k(p.vida), bajo = p.vida / p.max < .25; r(x + AN - v, 10, v, 9, bajo && this.m.t & 8 ? '#ffffff' : bajo ? '#f07a2e' : '#f2c230'); r(x + AN - v, 10, v, 2, '#ffe98a'); r(x + AN - v, 17, v, 2, bajo ? '#b8482a' : '#c98a1e');
      letra(g, p.p.nombre, der ? W - 12 : 12, 25, { f: 'g', al: der ? 1 : 0 });
      if (this.van >= 0) { if (!der) letra(g, 'Ganadas ' + this.van, 12 + AN, 32, { al: 1, c: '#ffd23f' }); } else for (let q = 0; q < 2; q++) { r(x + AN - 8 - q * 10, 24, 7, 7, '#16101e'); r(x + AN - 7 - q * 10, 25, 5, 5, p.ganados > q ? '#ffd23f' : '#5a4a60'); }
      const by = p.p.poder ? 9 : 0; if (by) { const ll = p.listo, f = p.forma, w = Math.round(58 * (f ? f / FORMA : p.carga)); r(x, 35, 60, 6, '#16101e'); r(x + 1, 36, 58, 4, '#3a2036'); r(x + 1, 36, w, 4, (ll && this.m.t & 8) || (p.sube && !f) ? '#ffffff' : f ? '#f2643c' : ll ? '#8fe6ff' : '#3f7fd0'); if (ll) letra(g, f ? 'TRAER' : p.p.boton, der ? W - 12 - 63 : 12 + 63, 32, { al: der ? 1 : 0, c: '#8fe6ff' }); }
      let bx = x; for (const [n, B] of Object.entries(BOOSTERS)) if (p.b[n] && n !== 'chivito') { r(bx, 35 + by, 18, 18, '#16101e'); r(bx + 1, 36 + by, 16, 16, B.color); r(bx + 2, 37 + by, 14, 14, '#f0e9da'); ponBooster(g, n, der ? 2 * x + AN - bx - 9 : bx + 9, 44 + by, { entra: 13 }); if (p.b[n] > 1) letra(g, 'x' + p.b[n], der ? 2 * x + AN - bx - 9 : bx + 9, 51 + by, { al: .5 }); bx += 21; }
      const usa = p.atq && Object.keys(ARMAS).find(n => ARMAS[n].usa === p.atq), ar = usa || p.arma;   // el arma que tiene: apagada mientras la lleva, con colores vivos mientras la usa
      if (ar) { r(bx, 35 + by, 42, 18, usa ? '#ffffff' : '#16101e'); r(bx + 1, 36 + by, 40, 16, usa ? '#ff8a1e' : '#4a4358'); r(bx + 2, 37 + by, 38, 14, usa ? '#ffe98a' : '#8f8a9c'); iconoArma(g, ar, der ? 2 * x + AN - bx - 21 : bx + 21, 44 + by, !!usa); }
      if (p.combo > 1 && p.comboT) { letra(g, p.combo + ' GOLPES', der ? W - 14 : 14, 74, { f: 'g', c: '#ffd23f', al: der ? 1 : 0 }); }
    });
    g.fillStyle = '#16101e'; g.fillRect(W / 2 - 16, 5, 32, 19); g.fillStyle = '#f0e9da'; g.fillRect(W / 2 - 15, 6, 30, 17); g.fillStyle = '#33234a'; g.fillRect(W / 2 - 14, 7, 28, 15);
    const s = Math.ceil(this.reloj / 60); letra(g, String(s).padStart(2, '0'), W / 2, 10, { f: 'g', al: .5, c: s <= 10 && s & 1 ? '#ff6a4a' : '#ffffff' });
    const cartel = (s, c, y = 84, z = 2) => letra(g, s, W / 2, y, { f: 'g', al: .5, c, z });
    if (this.fase === 'entra') this.ft < 65 ? cartel(this.rotulo && this.round === 1 ? this.rotulo : this.P[0].ganados === 1 && this.P[1].ganados === 1 ? 'ÚLTIMO ROUND' : 'ROUND ' + this.round, '#ffffff') : cartel('¡A LAS PIÑAS!', '#ffd23f', 84, 2 + (this.ft < 70 ? 1 : 0));
    if (this.fase === 'fin' && !this.termino) { if (this.ft > 8 && this.ft < 120) cartel(this.porTiempo ? '¡TIEMPO!' : '¡NOCAUT!', '#ff6a4a', 78, 3); if (this.ft >= 124) { cartel(this.gano ? 'GANA' : 'EMPATE', '#ffffff', 66, 1); if (this.gano) cartel(this.gano.p.nombre, '#ffd23f', 80); if (this.perfecto) cartel('¡NI UN RASGUÑO!', '#8fe08a', 104, 1); } }
  }
}
