// Salas del modo online: junta a dos personas por un codigo y pasa los botones de uno al otro. En ranked, ademas, juega la pelea y decide (ranked.js y arbitro.js).
// Mirar: guarda los botones de cada pelea (cinta) y se los pasa a los que miran, que la reproducen en su pantalla aunque entren por la mitad.
// Torneos: una sala de hasta ocho con su codigo; el servidor sortea las llaves y arma una sala de dos para cada pelea.
import { createServer } from 'node:http'; import { randomInt } from 'node:crypto'; import { Server } from 'socket.io'; import { monta, sesion } from './ranked.js';
const PUERTO = +process.env.PORT || 3000, GRACIA = +process.env.GRACIA || 15000, OCIO = 10 * 60000, MAX_SALAS = 300, MAX_TORNEO = 8, MAX_PUBLICO = 30, ARMAR = +process.env.ARMAR || 240000, PAUSA = +process.env.PAUSA || 7000, CALLADO = +process.env.CALLADO || 20000;   // PAUSA: cuanto se ve el cuadro antes de cada pelea
// desde donde se puede jugar: la pagina publica (xn--piasentrinidad-rnb.com es piñasentrinidad.com), la red de la casa y el archivo abierto directo ("null")
const ORIGEN = /^(https:\/\/speedhyxz123\.github\.io|https?:\/\/(www\.)?xn--piasentrinidad-rnb\.com|http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?|null|file:\/\/)$/;

const http = createServer((q, r) => { r.writeHead(q.url === '/' || q.url.startsWith('/salud') ? 200 : 404, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' }); r.end('Piñas en Trinidad: servidor listo. Cuentas: ' + (Ranked.activo ? 'si' : 'no')); });
const io = new Server(http, { cors: { origin: (o, f) => f(null, !o || ORIGEN.test(o)) }, maxHttpBufferSize: 20000, pingInterval: 10000, pingTimeout: 8000, perMessageDeflate: false });

const salas = new Map();                                  // tambien guarda los torneos, que se distinguen por .torneo
// codigo -> { codigo, version, n, J: [{ s, clave, listo, corte }, ...], V: los que miran, cinta: los botones de cada uno, uso }
class Cinta {                                             // los botones de un jugador, cuadro por cuadro
  n = 0; d = new Uint16Array(2048);
  suma(L) { if (this.n + L.length > 60 * 60 * 15) return; if (this.n + L.length > this.d.length) { const q = new Uint16Array(Math.max(this.d.length * 2, this.n + L.length)); q.set(this.d); this.d = q; } this.d.set(L, this.n); this.n += L.length; }
  corta() { const R = []; for (let i = 0; i < this.n;) { let k = i; while (k < this.n && this.d[k] === this.d[i]) k++; R.push(this.d[i], k - i); i = k; } return R; }   // boton, cuantos cuadros, boton, cuantos...
}
const publico = S => S.J.forEach(j => j?.s?.emit('publico', S.V.size));
const proyecta = (s, S) => s.emit('mira', { ...S.ult, r: S.r, m: S.m, va: Date.now() - S.empezo, L: S.cinta.map(c => c.corta()) });
const abreCinta = S => { S.cinta = [new Cinta(), new Cinta()]; S.empezo = Date.now(); S.pidio = 0; };
function graba(S, i, [n, desde, L, f, v0]) {                  // devuelve lo que sirvio: en ranked al rival solo se le pasa eso
  if (n !== S.n || !S.cinta) return; const c = S.cinta[i]; if (desde > c.n) { if (Date.now() - S.pidio > 500) { S.pidio = Date.now(); S.J[i].s?.emit('pide', [n, c.n]); } return; }
  const de = c.n, q = L.slice(de - desde); if (!q.length) return; if (Ranked.adelantado(S, de + q.length)) { if (Date.now() - S.pidio > 400) { S.pidio = Date.now(); setTimeout(() => S.J[i].s?.emit('pide', [n, c.n]), 400); } return; }
  c.suma(q); S.arb?.mete(i, q); for (const v of S.V) v.emit('m', [n, i, de, q]); return [n, de, q, f, v0];
}
function noMira(s) { const S = s.data.mirando; s.data.mirando = null; if (S?.V.delete(s)) publico(S); }
function dejaDeMirar(s) { noMira(s); const S = s.data.mira; s.data.mira = null; S?.V.delete(s); return !!S; }
const txt = (x, n) => typeof x === 'string' && x.length > 0 && x.length <= n, nat = (x, m) => Number.isInteger(x) && x >= 0 && x <= m;
const aspectoOk = a => a && typeof a === 'object' && !Array.isArray(a) && Object.keys(a).length <= 24 && Object.entries(a).every(([k, v]) => k.length <= 16 && (typeof v === 'number' || (typeof v === 'string' && v.length <= 16)));
const fichaOk = d => txt(d?.id, 20) && txt(d.jugador, 14) && aspectoOk(d.aspecto);
function nuevoCodigo() { for (let i = 0; i < 200; i++) { const c = String(randomInt(10000)).padStart(4, '0'); if (!salas.has(c)) return c; } return null; }
function cierra(S, aviso) { for (const v of [...S.V]) { dejaDeMirar(v); v.emit('fin', S.torneo ? 'El torneo se cerró' : 'La sala que mirabas se cerró'); } if (S.torneo) for (const M of S.peleas.values()) { clearTimeout(M.fin); for (const v of [...M.V]) noMira(v); for (const j of M.J) if (j.s) j.s.data.sala = null; } for (const j of S.J) if (j) { clearTimeout(j.corte); if (j.s) { j.s.data.sala = null; j.s.data.torneo = null; if (aviso) j.s.emit('fin', aviso); } } salas.delete(S.codigo); }
// cuando los dos eligieron, arrancan juntos; ult queda guardada por si a uno se le habia cortado justo ahi
function arranca(S) {
  const [a, b] = S.J; if (!a?.listo || !b?.listo || !a.s || !b.s) return false;
  S.ult = { n: ++S.n, semilla: randomInt(2 ** 32), mapa: a.listo.mapa, J: [a.listo, b.listo].map(({ id, nombre, aspecto }) => ({ id, nombre, aspecto })) }; a.listo = b.listo = null;
  abreCinta(S); Ranked.arbitra(S); S.J.forEach((j, yo) => j.s.emit('arranca', { ...S.ult, yo })); for (const v of S.V) proyecta(v, S); publico(S); return true;
}
const estado = S => S.J.forEach((j, i) => j?.s?.emit('sala', { codigo: S.codigo, yo: i, hay: !!S.J[1 - i], listo: !!S.J[1 - i]?.listo }));

/* ---------- torneos ---------- */
// gente: cuantos lugares son para personas; el resto los llena la maquina con fichas de la reserva, que manda el que lo creo.
// La maquina piensa a partir de la semilla de la pelea: contra una persona corre en la pantalla de esa persona, y si son dos maquinas se le pide el resultado a uno de los que estan.
// T: { torneo, codigo, version, cupo, gente, reserva, nivel, mapas, clima, reglas, n, V, J: [{ s, clave, ficha, corte, fuera, maq }], R: rondas de [a, b, gano], peleas: 'ronda-llave' -> sala de dos, campeon, uso }
const verT = T => { const d = { codigo: T.codigo, cupo: T.cupo, gente: T.gente, armando: T.armando ? 1 : 0, jefe: T.armando ? jefe(T) : 0, R: T.R, campeon: T.campeon, mapas: T.mapas, J: T.J.map(q => ({ nombre: q.ficha?.jugador || '', id: q.ficha?.id || '', aspecto: q.ficha?.aspecto || null, hay: !!q.s || !!q.maq, fuera: !!q.fuera, maq: !!q.maq })), ahora: [...T.peleas.values()].map(M => [M.r, M.m, M.va ? 1 : 0]) }; T.J.forEach((j, yo) => j.s?.emit('torneo', { ...d, yo })); for (const v of T.V) v.emit('torneo', { ...d, yo: -1 }); };
const mezcla = L => { for (let i = L.length - 1; i > 0; i--) { const k = randomInt(i + 1); [L[i], L[k]] = [L[k], L[i]]; } return L; };
function llaves(n) {                                      // el que queda solo en la primera vuelta pasa derecho; nunca hay una llave vacia
  let t = 2; while (t < n) t *= 2; const Q = mezcla([...Array(n).keys()]), libres = t - n, P = []; for (let m = 0; m < t / 2; m++) P.push(m < libres ? [Q.pop(), null, null] : [Q.pop(), Q.pop(), null]); mezcla(P);
  const R = [P]; for (let k = t / 4; k >= 1; k /= 2) R.push(Array.from({ length: k }, () => [null, null, null])); for (const p of P) if (p[1] === null) p[2] = p[0]; return R;
}
function desarma(R) { for (const p of R[0]) p[2] = null; return R; }   // para armar a mano: nadie paso todavia (las mismas cuentas que js/torneo.js)
function cruza(R, i, j) {
  const P = R[0], a = P[i >> 1], b = P[j >> 1]; if (i === j || !a || !b) return false; const da = () => { [a[i & 1], b[j & 1]] = [b[j & 1], a[i & 1]]; }; da();
  if ([a, b].some(p => p[0] === null && p[1] === null)) { da(); return false; } for (const p of [a, b]) if (p[0] === null) p.splice(0, 2, p[1], null); return true;
}
const jefe = T => T.J.findIndex(j => !j.maq && !j.fuera);   // el que arma: el que lo creo, o el que sigue si se fue
function suelta(T) { T.armando = 0; for (const p of T.R[0]) if (p[1] === null) p[2] = p[0]; avanza(T); }
function avanza(T) {                                      // pasa los ganadores, da por ganadas las del que se fue y larga las peleas que ya tienen a los dos
  if (!T.R) return; if (T.armando) return verT(T); let otra = true;
  while (otra) { otra = false; T.R.forEach((L, r) => L.forEach((p, m) => {
    if (p[2] !== null && T.R[r + 1]) { const q = T.R[r + 1][m >> 1]; if (q[m & 1] === null) { q[m & 1] = p[2]; otra = true; } }
    if (p[2] === null && p[0] !== null && p[1] !== null) { const f = [T.J[p[0]].fuera, T.J[p[1]].fuera]; if (f[0] || f[1]) { p[2] = f[0] ? p[1] : p[0]; otra = true; } }
  })); }
  const ult = T.R[T.R.length - 1][0]; if (ult[2] !== null && T.campeon === null) T.campeon = ult[2];
  for (const [k, M] of T.peleas) if (T.R[M.r][M.m][2] !== null) { clearTimeout(M.fin); for (const j of M.J) if (j.s) j.s.data.sala = null; for (const v of [...M.V]) { v.data.mirando = null; v.emit('mfin', M.n); } T.peleas.delete(k); }
  T.R.forEach((L, r) => L.forEach((p, m) => { const k = r + '-' + m; if (p[2] !== null || p[0] === null || p[1] === null || T.peleas.has(k)) return; const M = { T, r, m, V: new Set(), version: T.version, n: 0, J: [p[0], p[1]].map(i => ({ s: null, p: T.J[i], dijo: null, visto: 0 })), uso: Date.now(), nulos: 0 }; T.peleas.set(k, M); M.fin = setTimeout(() => larga(M), PAUSA); }));
  verT(T);
}
function larga(M) {
  const { T } = M, maq = M.J.map(j => j.p.maq ? 1 : 0); M.va = true; M.n = ++T.n; M.fin = null; M.ult = { n: M.n, semilla: randomInt(2 ** 32), mapa: T.mapas[randomInt(T.mapas.length)], clima: T.clima, reglas: T.reglas, nivel: T.nivel, maq, torneo: 1, J: M.J.map(({ p: { ficha: f } }) => ({ id: f.id, nombre: f.jugador, aspecto: f.aspecto })) };
  abreCinta(M); M.J.forEach((j, yo) => { j.s = j.p.s; j.dijo = null; j.visto = Date.now(); if (j.s) { noMira(j.s); j.s.data.sala = M; j.s.emit('arranca', { ...M.ult, yo }); } });
  for (const v of M.V) proyecta(v, M); publico(M); if (maq[0] && maq[1]) { M.solas = true; M.res = null; M.pedidos = 0; pideRes(M); } verT(T);
}
function pideRes(M) {                                     // dos maquinas: uno de los que estan hace la cuenta, mejor si no esta peleando
  const Q = M.T.J.filter(j => j.s).sort((a, b) => !!a.s.data.sala - !!b.s.data.sala), j = Q[M.pedidos % Math.max(1, Q.length)]; M.pidioRes = Date.now(); if (!j || ++M.pedidos > 4) { M.res = [randomInt(2), 0]; return; } M.quien = j.s; j.s.emit('tsimula', M.ult);
}
function vigila(T) {
  if (T.armando) { if (Date.now() - T.armando > ARMAR) suelta(T); return; }   // si el que arma se colgo, arranca asi como esta
                                      // peleas de maquinas: duran lo que duran, salvo que nadie mire y no haya personas peleando. Y nadie queda colgado por uno que no mueve
  for (const M of [...T.peleas.values()]) {
    if (!M.va || T.peleas.get(M.r + '-' + M.m) !== M) continue; const t = Date.now();
    if (M.solas) { if (!M.res) { if (t - M.pidioRes > 12000) pideRes(M); } else if (t > M.empezo + M.res[1] / 60 * 1000 + 3000 || (!M.V.size && [...T.peleas.values()].every(q => q.J.every(j => j.p.maq)))) { T.uso = t; resuelve(M, M.res[0]); } continue; }
    if (!M.fin && M.J.every(j => j.p.maq || (j.dijo === null && t - j.visto > CALLADO * 2))) { const b = M.J.findIndex(j => j.p.maq); resuelve(M, b < 0 ? randomInt(2) : b); }
  }
}
function resuelve(M, lado) { const p = M.T.R[M.r][M.m]; clearTimeout(M.fin); if (p[2] === null) p[2] = p[lado]; avanza(M.T); }
function empiezaT(T, llena) { for (const j of T.J) { clearTimeout(j.corte); if (!j.ficha && j.s) { j.s.data.torneo = null; j.s.emit('fin', 'El torneo empezó sin vos: faltaba elegir peleador'); } } T.J = T.J.filter(j => j.s && j.ficha); const n = (llena ? T.cupo : T.J.length + T.cupo - T.gente) - T.J.length, usa = T.J.map(j => j.ficha.id), R = [...T.reserva.filter(f => !usa.includes(f.id)), ...T.reserva.filter(f => usa.includes(f.id))]; for (let i = 0; i < n; i++) T.J.push({ s: null, clave: null, maq: true, ficha: R[i % R.length] }); T.R = llaves(T.J.length); if (T.cruces) { desarma(T.R); T.armando = Date.now(); } avanza(T); }
function dejaT(s) {                                       // se va del torneo a proposito, o no volvio a tiempo
  const T = s.data.torneo, j = T?.J.find(j => j.s === s); s.data.torneo = s.data.sala = null; if (j) { j.s = null; echaT(T, j); }
}
function echaT(T, j) { clearTimeout(j.corte); if (!T.R) { T.J = T.J.filter(q => q !== j); if (!T.J.length) cierra(T); else if (!prontoT(T)) verT(T); } else { j.fuera = true; if (T.J.every(q => q.fuera || q.maq)) cierra(T); else avanza(T); } }
function prontoT(T) { if (T.R || T.J.length < T.gente || !T.J.every(j => j.ficha && j.s)) return false; empiezaT(T); return true; }   // con todos adentro y con peleador arranca solo

const sienta = (s, S, i, clave) => { S.J[i] = { s, clave, listo: null }; s.data.sala = S; S.uso = Date.now(); };
function sale(s) {
  noMira(s); Ranked.saleCola(s); if (dejaDeMirar(s)) return; if (s.data.torneo) return dejaT(s); const S = s.data.sala, i = S ? S.J.findIndex(j => j?.s === s) : -1; if (i < 0) return;
  if (S.ranked) return Ranked.abandona(S, i); S.J.forEach(j => { if (j?.s === s) j.s = null; }); s.data.sala = null; cierra(S, 'Tu rival salió de la sala');
}
const Ranked = monta({ io, salas, nuevoCodigo, abreCinta, sienta, sale, aspectoOk, MAX_SALAS });
const porRed = new Map(), MAX_RED = 40;                   // conexiones desde un mismo lugar. Solo se cuenta con la direccion que pone Cloudflare delante de Render, que no se puede inventar
io.use(sesion);

io.on('connection', s => {
  const red = s.handshake.headers['cf-connecting-ip']; if (red) { const n = (porRed.get(red) || 0) + 1; porRed.set(red, n); s.once('disconnect', () => { const k = porRed.get(red) - 1; k > 0 ? porRed.set(red, k) : porRed.delete(red); }); if (n > MAX_RED) return s.disconnect(true); }
  let cuenta = 0, desde = Date.now(), fallos = 0;
  s.use((p, sigue) => { const t = Date.now(); if (t - desde > 1000) { desde = t; cuenta = 0; } if (++cuenta > 150) return s.disconnect(true); sigue(); });   // nadie manda tanto jugando de verdad
  const mia = () => { const S = s.data.sala, i = S ? S.J.findIndex(j => j?.s === s) : -1; return i < 0 ? [] : [S, i]; };
  const choca = f => { const m = Ranked.ocupado(s); if (m) f({ mal: m }); return !!m; };   // con una ranked en curso no se puede estar en otro lado
  Ranked.conecta(s);

  s.on('eco', f => { if (typeof f === 'function') f(); });
  s.on('crear', (d, f) => {
    if (typeof f !== 'function') return; if (!txt(d?.clave, 40) || !nat(d.version, 1e9)) return f({ mal: 'No se pudo crear la sala' }); if (choca(f)) return; sale(s);
    const codigo = salas.size < MAX_SALAS && nuevoCodigo(); if (!codigo) return f({ mal: 'Hay demasiadas salas. Probá en un rato' });
    const S = { codigo, version: d.version, n: 0, J: [null, null], V: new Set(), cinta: null, uso: Date.now(), publica: d.publica === 1 ? s.data.nombre || 'INVITADO' : '' }; salas.set(codigo, S); sienta(s, S, 0, d.clave); f({ codigo });
  });
  s.on('entrar', (d, f) => {
    if (typeof f !== 'function') return; if (!txt(d?.clave, 40) || !txt(d.codigo, 4)) return f({ mal: 'Ese código no sirve' }); if (choca(f)) return; sale(s); const S = salas.get(d.codigo);
    if (!S) { f({ mal: 'No hay ninguna sala con ese código' }); if (++fallos > 12) s.disconnect(true); return; }
    if (S.torneo) {
      if (S.version !== d.version) return f({ mal: 'Versiones distintas: recarguen la página todos' }); if (S.R) return f({ mal: 'Ese torneo ya empezó. Probá con MIRAR' }); if (S.J.length >= S.gente) return f({ mal: 'Torneo completo. Probá con MIRAR' });
      S.J.push({ s, clave: d.clave, ficha: null }); s.data.torneo = S; S.uso = Date.now(); f({ codigo: S.codigo, torneo: 1 }); return verT(S);
    }
    if (S.J[1]) return f({ mal: 'Esa sala ya está completa. Probá con MIRAR' }); if (S.version !== d.version) return f({ mal: 'Versiones distintas: recarguen la página los dos' });
    sienta(s, S, 1, d.clave); f({ codigo: S.codigo }); estado(S);
  });
  s.on('mirar', (d, f) => {                               // entra a ver una sala o un torneo, sin jugar
    if (typeof f !== 'function') return; if (!txt(d?.codigo, 4)) return f({ mal: 'Ese código no sirve' }); if (choca(f)) return; sale(s); const S = salas.get(d.codigo);
    if (!S) { f({ mal: 'No hay ninguna sala con ese código' }); if (++fallos > 12) s.disconnect(true); return; }
    if (S.version !== d.version) return f({ mal: 'Versiones distintas: recarguen la página todos' }); if (S.V.size >= MAX_PUBLICO) return f({ mal: 'Ya hay demasiada gente mirando' });
    s.data.mira = S; S.V.add(s); f({ codigo: S.codigo, mira: 1, torneo: S.torneo ? 1 : 0 }); if (S.torneo) return verT(S); s.data.mirando = S; publico(S); if (S.ult && S.cinta) proyecta(s, S);
  });
  s.on('tmira', d => {                                    // en el torneo: que pelea quiere ver. Si todavia no arranco, la ve cuando arranque
    const T = s.data.torneo || (s.data.mira?.torneo ? s.data.mira : null); if (!T || !Array.isArray(d) || !nat(d[0], 9) || !nat(d[1], 9) || mia().length) return;
    const M = T.peleas.get(d[0] + '-' + d[1]); if (!M || M.J.some(j => j.p.s === s) || M.V.size >= MAX_PUBLICO) return; noMira(s); s.data.mirando = M; M.V.add(s); publico(M); if (M.va) proyecta(s, M);
  });
  s.on('tnomira', () => { if (s.data.mirando?.T) noMira(s); });
  s.on('tsimulada', d => { const T = s.data.torneo; if (!T || !Array.isArray(d) || !nat(d[1], 1) || !nat(d[2], 60 * 60 * 15)) return; for (const M of T.peleas.values()) if (M.solas && M.n === d[0] && M.quien === s && !M.res) M.res = [d[1], d[2]]; });
  s.on('volver', (d, f) => {                              // se corto la conexion y vuelve a su lugar
    if (typeof f !== 'function') return; const S = salas.get(d?.codigo), i = S && txt(d.clave, 40) ? S.J.findIndex(j => j && j.clave === d.clave) : -1; if (i < 0) return f({ mal: 'La sala ya se cerró' });
    if (S.torneo) {
      const j = S.J[i]; if (j.fuera) return f({ mal: 'Quedaste afuera del torneo por falta de conexión' }); clearTimeout(j.corte); if (j.s && j.s !== s) { j.s.data.torneo = j.s.data.sala = null; j.s.disconnect(true); } j.s = s; s.data.torneo = S;
      for (const M of S.peleas.values()) M.J.forEach((q, yo) => { if (q.p !== j || !M.va) return; q.s = s; s.data.sala = M; q.visto = Date.now(); M.J[1 - yo].s?.emit('volvio'); if (!nat(d.n, 1e6) || d.n < M.n) s.emit('arranca', { ...M.ult, yo }); });
      f({ codigo: S.codigo, yo: i }); if (!prontoT(S)) verT(S); return;
    }
    if (S.ranked) return Ranked.vuelve(s, S, i, d, f);
    const j = S.J[i]; clearTimeout(j.corte); if (j.s && j.s !== s) { j.s.data.sala = null; j.s.disconnect(true); } j.s = s; s.data.sala = S; f({ codigo: S.codigo, yo: i }); S.J[1 - i]?.s?.emit('volvio'); if (S.ult && nat(d.n, 1e6) && d.n < S.n) s.emit('arranca', { ...S.ult, yo: i }); else if (!arranca(S)) estado(S);
  });
  s.on('listo', d => {
    const [S, i] = mia(); if (!S || S.T || S.ranked || !txt(d?.id, 20) || !txt(d.nombre, 14) || !aspectoOk(d.aspecto) || (i === 0 && !nat(d.mapa, 50))) return; S.uso = Date.now();
    S.J[i].listo = { id: d.id, nombre: d.nombre, aspecto: d.aspecto, mapa: d.mapa }; if (!arranca(S)) estado(S);
  });
  s.on('nolisto', () => { const [S, i] = mia(); if (S && !S.T && !S.ranked) { S.J[i].listo = null; estado(S); } });
  const pasa = (ev, ok) => s.on(ev, d => { const [S, i] = mia(); if (!S || !Array.isArray(d) || !ok(d)) return; S.uso = Date.now(); if (S.T) { S.T.uso = S.uso; if (ev === 'e') S.J[i].visto = S.uso; } const q = ev === 'e' && graba(S, i, d); if (!S.ranked) return S.J[1 - i]?.s?.emit(ev, d); if (ev !== 'e') return Ranked.recibe(S, i, ev, d); if (q) { S.J[i].fv = [d[3], d[4]]; S.J[1 - i].s?.emit('e', q); } });
  pasa('e', d => d.length === 5 && nat(d[0], 1e6) && nat(d[1], 1e6) && Array.isArray(d[2]) && d[2].length <= 600 && d[2].every(x => nat(x, 511)) && nat(d[3], 1e6) && Number.isFinite(d[4]));   // botones
  pasa('pide', d => d.length === 2 && d.every(x => nat(x, 1e6)));                                // me faltan botones desde tal cuadro
  pasa('ve', d => d.length === 3 && nat(d[0], 1e6) && nat(d[1], 1e6) && nat(d[2], 2 ** 32));      // control de que los dos ven lo mismo
  s.on('tcrear', (d, f) => {
    if (typeof f !== 'function') return; if (!txt(d?.clave, 40) || !nat(d.version, 1e9) || !nat(d.cupo, MAX_TORNEO) || d.cupo < 3 || !Array.isArray(d.mapas) || !d.mapas.length || d.mapas.length > 50 || !d.mapas.every(m => nat(m, 50)) || !txt(d.clima, 16) || !txt(d.reglas, 16) || !nat(d.gente, d.cupo) || !d.gente || !nat(d.nivel, 2) || !nat(d.cruces, 1) || !Array.isArray(d.reserva) || !d.reserva.length || d.reserva.length > 8 || !d.reserva.every(fichaOk)) return f({ mal: 'No se pudo crear el torneo' }); if (choca(f)) return; sale(s);
    const codigo = salas.size < MAX_SALAS && nuevoCodigo(); if (!codigo) return f({ mal: 'Hay demasiadas salas. Probá en un rato' });
    const T = { torneo: true, codigo, version: d.version, cupo: d.cupo, gente: d.gente, cruces: d.cruces, armando: 0, nivel: d.nivel, reserva: d.reserva.map(({ id, jugador, aspecto }) => ({ id, jugador, aspecto })), V: new Set(), mapas: d.mapas, clima: d.clima, reglas: d.reglas, n: 0, J: [{ s, clave: d.clave, ficha: null }], R: null, peleas: new Map(), campeon: null, uso: Date.now() }; salas.set(codigo, T); s.data.torneo = T; f({ codigo, torneo: 1 }); verT(T);
  });
  const miT = () => { const T = s.data.torneo, j = T?.J.find(j => j.s === s); return j ? [T, j] : []; };
  s.on('tficha', d => { const [T, j] = miT(); if (!T || T.R || !fichaOk(d)) return; T.uso = Date.now(); j.ficha = { id: d.id, jugador: d.jugador, aspecto: d.aspecto }; if (!prontoT(T)) verT(T); });   // con quien juega y como se llama
  s.on('tempieza', d => { const [T, j] = miT(), ia = d === 1, n = T ? T.J.filter(q => q.ficha && q.s).length : 0; if (T && !T.R && T.J[0] === j && n && (ia || n + T.cupo - T.gente > 1)) empiezaT(T, ia); });   // el que lo creo puede largar sin esperar a que se llene, o llenar los lugares libres con maquinas (1)
  const arma = () => { const [T, j] = miT(); if (!T?.armando || T.J[jefe(T)] !== j) return null; T.uso = Date.now(); return T; };
  s.on('tcruza', d => { const T = arma(); if (T && Array.isArray(d) && nat(d[0], 7) && nat(d[1], 7) && cruza(T.R, d[0], d[1])) { T.armando = Date.now(); verT(T); } });
  s.on('tsortea', () => { const T = arma(); if (T) { T.R = desarma(llaves(T.J.length)); T.armando = Date.now(); verT(T); } });
  s.on('tlarga', () => { const T = arma(); if (T) suelta(T); });
  s.on('tfin', d => {                                     // como termino la pelea: se espera a que lo digan los dos, para que al otro no se le corte el final
    const [S, i] = mia(); if (!S?.T || !Array.isArray(d) || d[0] !== S.n || !nat(d[1], 1) || S.J[i].dijo !== null) return; S.J[i].dijo = d[1]; if (S.J[1 - i].p.maq) return resuelve(S, d[1]); if (S.J[1 - i].dijo !== null) return resuelve(S, S.J[1 - i].dijo); clearTimeout(S.fin); S.fin = setTimeout(() => resuelve(S, d[1]), 8000);
  });
  s.on('tcalla', d => { const [S, i] = mia(); if (S?.T && d === S.n && Date.now() - S.J[1 - i].visto > CALLADO) resuelve(S, i); });   // el rival dejo de mandar botones
  s.on('tnulo', d => { const [S] = mia(); if (!S?.T || d !== S.n || S.fin) return; if (++S.nulos > 2) return resuelve(S, randomInt(2)); S.fin = setTimeout(() => larga(S), 1500); });   // las pantallas no coincidieron: se juega de nuevo
  s.on('salir', () => sale(s));
  s.on('disconnect', () => {
    noMira(s); Ranked.saleCola(s); if (dejaDeMirar(s)) return;
    const [T, t] = miT(); if (T) {
      const [M, k] = mia(); if (M) { M.J[k].s = null; M.J[1 - k].s?.emit('corte'); } t.s = null; if (t.fuera) return; t.corte = setTimeout(() => echaT(T, t), T.R ? GRACIA : 180000); return verT(T);   // antes de empezar se lo aguanta mas: suele estar mandando el codigo
    }
    const [S, i] = mia(); if (!S) return; if (S.ranked) return Ranked.desconecta(S, i); const j = S.J[i]; j.s = null; S.J[1 - i]?.s?.emit('corte');
    j.corte = setTimeout(() => cierra(S, 'Tu rival perdió la conexión'), S.J[1 - i] ? GRACIA : 120000);   // el que espera solo suele salir a mandar el codigo por WhatsApp: se lo aguanta mas
  });
});
setInterval(() => { for (const T of [...salas.values()]) if (T.torneo && T.R && T.campeon === null) vigila(T); }, 500).unref();
setInterval(() => { for (const S of salas.values()) if (Date.now() - S.uso > (S.torneo ? OCIO * 3 : OCIO)) cierra(S, 'La sala se cerró por falta de uso'); }, 30000).unref();
process.on('SIGTERM', () => {                             // Render lo apaga: las ranked sin terminar no cuentan y se espera a que se guarde lo que ya termino
  for (const S of [...salas.values()]) if (S.ranked) Ranked.anula(S, 'El servidor se reinició. La pelea no cuenta'); else cierra(S, 'El servidor se reinició. Creá otra sala');
  setTimeout(() => process.exit(0), 20000).unref(); Ranked.espera().then(() => { io.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
});
http.listen(PUERTO, () => console.log('Servidor de salas en el puerto ' + PUERTO));
