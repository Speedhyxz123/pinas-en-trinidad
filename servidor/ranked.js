// Cuentas, busqueda de rival, peleas ranked y su resultado. servidor.js le pasa las salas y lo que necesita de ellas.
// En ranked el servidor juega la pelea (arbitro.js): los clientes solo mandan botones y nadie le puede decir quien gano.
import { randomUUID, randomInt } from 'node:crypto';
import { Cola } from './cola.js'; import { Arbitro, MOTOR, VERSION_MOTOR } from './arbitro.js'; import * as Cuentas from './cuentas.js';
const num = (k, d) => { const v = Number(process.env[k]); return process.env[k] && Number.isFinite(v) && v >= 0 ? v : d; };
// todo esto se puede cambiar con variables en Render (estan explicadas en .env.example)
const GRACIA = num('GRACIA_RANKED', 30000), CORTES = num('CORTES_RANKED', 60000), CALLADO = num('CALLADO_RANKED', 20000), PREVIA = num('PREVIA_RANKED', 4500), CASTIGO = num('CASTIGO_RANKED', 300000), MISMO_RIVAL = num('MISMO_RIVAL', 10), ADELANTO = num('ADELANTO', 240), TICK = Math.min(60, Math.max(2, num('TICK', 20)));
const AJUSTE = { base: num('ELO_BASE', 100), paso: num('ELO_PASO', 50), cada: num('ELO_CADA', 4000), max: num('ELO_MAX', 800) };
const txt = (x, n) => typeof x === 'string' && x.length > 0 && x.length <= n, nat = (x, m) => Number.isInteger(x) && x >= 0 && x <= m;
const clavePar = (a, b) => [a, b].sort().join('|'), esperar = ms => new Promise(r => setTimeout(r, ms));

/* freno: cuantas veces se puede pedir algo en un rato. Va por cuenta, asi reconectarse no lo saltea */
const frenos = new Map();
function pasaFreno(k, n, ms) { const t = Date.now(), q = frenos.get(k); if (!q || t > q.hasta) { frenos.set(k, { n: 1, hasta: t + ms }); return true; } return ++q.n <= n; }

export async function sesion(s, sigue) {                  // al conectarse. Sin token entra como invitado: puede jugar casual, salas y torneos
  const token = s.handshake.auth?.token; if (!token || !Cuentas.activo) return sigue(); if (!txt(token, 4096)) return sigue(Error('sesion'));
  try { Object.assign(s.data, await Cuentas.verifica(token)); sigue(); } catch { sigue(Error('sesion')); }
}

export function monta({ io, salas, nuevoCodigo, abreCinta, sienta, sale, aspectoOk, MAX_SALAS }) {
  const colas = { casual: new Cola({ base: 1, max: 1 }), ranked: new Cola(AJUSTE) }, enCurso = new Map(), ultimos = new Map(), castigos = new Map(), pares = new Map(), pendientes = new Set();   // enCurso: uid -> su ranked; ultimos: resultados que no se pudieron entregar

  /* ---------- pelea ranked ---------- */
  const suelta = S => { clearTimeout(S.previa); for (const j of S.J) { clearTimeout(j.corte); if (j.s) j.s.data.sala = null; if (enCurso.get(j.uid) === S) enCurso.delete(j.uid); } salas.delete(S.codigo); };
  const avisan = (S, ev, d) => S.J.forEach((j, i) => j.s?.emit(ev, typeof d === 'function' ? d(i) : d));
  function enfrenta([a, b]) {
    if (!a.s.connected || !b.s.connected || salas.size >= MAX_SALAS) { for (const q of [a, b]) { q.s.data.cola = null; q.s.emit('cancelado', salas.size >= MAX_SALAS ? 'El servidor está lleno. Probá en un rato' : ''); } return; }
    const id = randomUUID(), S = { codigo: 'r' + id, id, ranked: true, version: a.version, n: 0, V: new Set(), cinta: null, uso: Date.now(), arb: null, fin: null, minimo: -1, quieta: 0, J: (randomInt(2) ? [a, b] : [b, a]).map(q => ({ s: q.s, clave: q.clave, uid: q.quien, ficha: q.ficha, quien: q.perfil, listo: null, corte: null, cayo: 0, gasto: 0, rehechos: 0, fv: null })) };
    salas.set(S.codigo, S); for (const j of S.J) { enCurso.set(j.uid, S); j.s.data.cola = null; j.s.data.sala = S; }
    avisan(S, 'encontrado', yo => ({ codigo: S.codigo, yo, espera: PREVIA, J: S.J.map(j => ({ ...j.quien, ficha: j.ficha })) })); S.previa = setTimeout(() => larga(S), PREVIA);
  }
  function cancela(S, m = 'Tu rival no llegó a la pelea') { avisan(S, 'cancelado', m); suelta(S); }   // antes de arrancar: no cuenta y el que quedo vuelve a buscar
  function larga(S) {
    if (S.J.some(j => !j.s)) return cancela(S); S.ult = { n: ++S.n, semilla: randomInt(2 ** 32), mapa: randomInt(MOTOR.MAPAS.length), clima: 'azar azar', reglas: 'ac', ranked: 1, J: S.J.map(j => j.ficha) };
    try { S.arb = new Arbitro(S.ult); } catch (e) { console.error('arbitro', e.message); return cancela(S, 'No se pudo armar la pelea'); }
    abreCinta(S); S.quieta = Date.now(); const k = clavePar(S.J[0].uid, S.J[1].uid), hoy = new Date().toDateString(), p = pares.get(k); pares.set(k, { hoy, n: p?.hoy === hoy ? p.n + 1 : 1 }); avisan(S, 'arranca', yo => ({ ...S.ult, yo }));
  }
  function anula(S, m) { if (S.fin) return; S.fin = {}; avisan(S, 'anulada', m); suelta(S); }   // no cuenta para ninguno
  function termina(S, gano, motivo) {
    if (S.fin) return; S.fin = { gano, motivo }; avisan(S, 'rfin', yo => ({ gano: gano === null ? null : gano === yo, motivo })); const uids = S.J.map(j => j.uid), dura = Math.round((Date.now() - S.empezo) / 1000); suelta(S);
    enlista(() => Cuentas.guardaRanked({ id: S.id, uids, gano, dura, motivo }), async r => {
      const P = await Promise.all(uids.map(u => Cuentas.trae(u).catch(() => null)));
      uids.forEach((u, yo) => { const d = r ? { gano: gano === null ? null : gano === yo, motivo, antes: r.antes[yo], despues: r.despues[yo], perfil: Cuentas.publico(P[yo]), rival: { username: S.J[1 - yo].quien.username, antes: r.antes[1 - yo], despues: r.despues[1 - yo] } } : { mal: 'No se pudo guardar el resultado' }; if (io.sockets.adapter.rooms.has('u:' + u)) io.to('u:' + u).emit('resultado', d); else if (r) ultimos.set(u, { d, t: Date.now() }); });
    });
  }
  // guarda en Firebase y, si falla, insiste. La escritura es una sola operacion con el numero de la pelea: repetirla no suma dos veces
  function enlista(hace, despues) {
    const q = (async () => { let r = null; for (const ms of [0, 1000, 4000, 15000, 60000]) { if (ms) await esperar(ms); try { r = await hace(); if (r === undefined) r = true; break; } catch (e) { console.error('guardar', e.code || e.message); } } await despues?.(r); })().catch(e => console.error('guardar', e.message)); pendientes.add(q); q.finally(() => pendientes.delete(q));
  }
  function abandona(S, i) {                               // se fue a proposito: pierde y espera un rato para volver a buscar
    const { uid } = S.J[i], c = castigos.get(uid), n = S.arb ? (c && Date.now() - c.t < 864e5 ? c.n : 0) + 1 : 0, dura = S.arb ? CASTIGO * 2 ** Math.min(3, n - 1) : Math.min(60000, CASTIGO); castigos.set(uid, { n: n || c?.n || 0, t: Date.now(), hasta: Date.now() + dura });
    const s = S.J[i].s; if (S.arb) termina(S, 1 - i, 'abandono'); else { if (s) { s.data.sala = null; S.J[i].s = null; } cancela(S); }
  }
  function desconecta(S, i) {
    const j = S.J[i]; j.s = null; if (!S.arb) return; j.cayo = Date.now(); S.J[1 - i].s?.emit('corte'); clearTimeout(j.corte);
    j.corte = setTimeout(() => S.J[1 - i].s ? termina(S, 1 - i, 'desconexion') : anula(S, ''), Math.max(0, Math.min(GRACIA, CORTES - j.gasto)));   // si se cayeron los dos no cuenta
  }
  function vuelve(s, S, i, d, f) {                        // se corto y volvio, o recargo la pagina
    const j = S.J[i]; if (j.uid !== s.data.uid) return f({ mal: 'La sala ya se cerró' }); clearTimeout(j.corte); if (j.cayo) { j.gasto += Date.now() - j.cayo; j.cayo = 0; } if (j.s && j.s !== s) { j.s.data.sala = null; j.s.disconnect(true); }
    j.s = s; j.clave = d.clave; s.data.sala = S; S.quieta = Date.now(); f({ codigo: S.codigo, yo: i, ranked: 1 }); S.J[1 - i].s?.emit('volvio'); if (S.arb && !(nat(d.n, 1e6) && d.n >= S.n)) setTimeout(() => { if (!S.fin) s.emit('arranca', { ...S.ult, yo: i, L: S.cinta.map(c => c.corta()) }); }, 0);   // despues de la respuesta de arriba
  }

  /* lo que mandan durante la pelea. true: ya esta atendido */
  const adelantado = (S, n) => S.ranked && n > (Date.now() - S.empezo) * .06 + ADELANTO;   // nadie puede mandar botones mas rapido que el reloj
  function recibe(S, i, ev, d) {
    const otro = S.J[1 - i].s;
    if (ev === 've') { if (d[0] === S.n) S.arb?.dice(i, d[1], d[2]); return; }
    if (ev === 'pide' && d[0] === S.n && S.cinta) { const c = S.cinta[1 - i]; if (d[1] < c.n) S.J[i].s?.emit('e', [S.n, d[1], [...c.d.subarray(d[1], c.n)], ...(S.J[1 - i].fv || [c.n, 0])]); else otro?.emit('pide', d); }   // contesta con lo que tiene guardado: el otro no puede cambiar lo que ya apreto
  }

  /* ---------- reloj ---------- */
  function juzga() {
    for (const S of [...salas.values()]) {
      if (!S.arb || S.arb.listo) continue; let r; try { r = S.arb.avanza(); } catch (e) { console.error('arbitro', e.message); S.arb.listo = true; if (S.ranked) anula(S, 'Hubo un error en la pelea. No cuenta'); continue; }
      if (S.ranked) for (const i of S.arb.mal.splice(0)) if (!r && S.J[i].rehechos++ < 5) S.J[i].s?.emit('arranca', { ...S.ult, yo: i, otra: 1, L: S.cinta.map(c => c.corta()) });   // su pantalla se aparto de la pelea de verdad: se la pone al dia
      if (!r) continue; S.arb.listo = true; if (S.ranked) termina(S, r.gano, r.gano === null ? 'empate' : 'normal'); else { const d = { id: S.arb.id, uids: S.arb.uids, gano: r.gano, dura: Math.round((Date.now() - S.empezo) / 1000), motivo: r.gano === null ? 'empate' : 'normal' }; enlista(() => Cuentas.guardaCasual(d)); }
    }
  }
  function vigila() {
    const t = Date.now(); for (const S of [...salas.values()]) {
      if (!S.ranked || !S.arb || S.fin) continue; const [a, b] = S.cinta.map(c => c.n), m = Math.min(a, b); if (m !== S.minimo) { S.minimo = m; S.quieta = t; continue; }
      if (t - S.quieta < CALLADO || S.J.some(j => !j.s)) continue; if (Math.abs(a - b) > 2) termina(S, a < b ? 1 : 0, 'desconexion'); else anula(S, 'La pelea se trabó. No cuenta');   // conectado pero sin mandar nada: pierde el que se quedo atras
    }
    for (const [k, C] of Object.entries(colas)) for (const par of C.junta(t, (x, y) => k === 'casual' || repetidos(x.quien, y.quien) < MISMO_RIVAL)) k === 'ranked' ? enfrenta(par) : presenta(par);
  }
  const repetidos = (a, b) => { const p = pares.get(clavePar(a, b)); return p?.hoy === new Date().toDateString() ? p.n : 0; };
  function presenta([a, b]) {                             // casual: los mete en una sala comun, con revancha y todo
    const codigo = a.s.connected && b.s.connected && salas.size < MAX_SALAS && nuevoCodigo(); for (const q of [a, b]) q.s.data.cola = null; if (!codigo) { for (const q of [a, b]) q.s.emit('cancelado', ''); return; }
    const S = { codigo, version: a.version, n: 0, J: [null, null], V: new Set(), cinta: null, uso: Date.now() }; salas.set(codigo, S); [a, b].forEach((q, yo) => { sienta(q.s, S, yo, q.clave); q.s.emit('emparejado', { codigo, yo, rival: [b, a][yo].perfil?.username || '' }); });
  }
  setInterval(juzga, 1000 / TICK).unref(); setInterval(vigila, 500).unref();
  setInterval(() => { const t = Date.now(), hoy = new Date().toDateString(); for (const [k, q] of frenos) if (t > q.hasta) frenos.delete(k); for (const [k, q] of ultimos) if (t - q.t > 864e5) ultimos.delete(k); for (const [k, q] of castigos) if (t - q.t > 864e5 && t > q.hasta) castigos.delete(k); for (const [k, q] of pares) if (q.hoy !== hoy) pares.delete(k); }, 60000).unref();

  /* ---------- lo que pide cada uno ---------- */
  const saleCola = s => { const k = s.data.cola; s.data.cola = null; if (k && colas[k].L.get(s.data.quien)?.s === s) colas[k].sale(s.data.quien); };
  function ocupado(s) {                                   // una persona, una sola pelea a la vez, aunque abra varias ventanas
    const { uid } = s.data; if (!uid) return ''; const S = enCurso.get(uid); if (S) return 'Tenés una ranked sin terminar'; if (Object.values(colas).some(C => { const q = C.L.get(uid); return q && q.s !== s; })) return 'Ya estás buscando rival en otra ventana';
    for (const S of salas.values()) if (!S.torneo && !S.ranked && S.ult && S.J.some(j => j?.s && j.s !== s && j.s.data.uid === uid)) return 'Ya estás jugando en otra ventana'; return '';
  }
  async function presentate(s) {
    const { uid, verificado } = s.data, d = { activo: Cuentas.activo, sesion: !!uid, verificado: !!verificado, perfil: null, seguir: !!uid && enCurso.get(uid)?.J.some(j => j.uid === uid && !j.s) || false };
    if (uid) try { d.perfil = Cuentas.publico(await Cuentas.trae(uid)); s.data.nombre = d.perfil?.username; } catch (e) { console.error('perfil', e.code || e.message); d.mal = 'No se pudo leer tu perfil. Probá en un rato'; }
    if (uid && ultimos.has(uid)) { d.ultimo = ultimos.get(uid).d; ultimos.delete(uid); } s.emit('cuenta', d);
  }
  function conecta(s) {
    const { uid } = s.data; s.data.quien = uid || s.id; if (uid) s.join('u:' + uid); presentate(s);
    // pide(evento, cuantas veces, en cuanto tiempo, que hace): siempre contesta algo y nunca tira el servidor
    const pide = (ev, n, ms, hace, libre) => s.on(ev, async (d, f) => { if (typeof d === 'function') f = d; if (typeof f !== 'function') return; if (!libre && !uid) return f({ mal: 'Entrá a tu cuenta' }); if (!pasaFreno(ev + s.data.quien, n, ms)) return f({ mal: 'Esperá un momento y probá de nuevo' }); try { f(await hace(d)); } catch (e) { console.error(ev, e.code || e.message); f({ mal: 'No se pudo. Probá en un rato' }); } });
    pide('registrar', 8, 600000, async d => {
      if (!s.data.verificado) return { mal: 'Primero confirmá tu correo' }; const n = Cuentas.nombreOk(d?.nombre); if (!n) return { mal: 'De 3 a 14 letras o números, sin espacios' };
      const r = await Cuentas.registra(uid, n, MOTOR.deAvatar(d.avatar) ? d.avatar : MOTOR.PERSONAJES[0].id); if (r.mal) return r; s.data.nombre = r.perfil.username; return { perfil: Cuentas.publico(r.perfil) };
    });
    pide('avatar', 10, 600000, async d => { if (!MOTOR.deAvatar(d?.id)) return { mal: 'Ese avatar no existe' }; const p = await Cuentas.cambiaAvatar(uid, d.id); return p ? { perfil: Cuentas.publico(p) } : { mal: 'Primero elegí tu nombre' }; });
    pide('ranking', 20, 60000, () => Cuentas.activo ? Cuentas.ranking(uid) : { mal: 'El ranking todavía no está disponible' }, true);
    pide('historial', 30, 60000, d => Cuentas.historial(uid, nat(d?.antes, 1e14) ? d.antes : 0));
    pide('publicas', 60, 60000, () => ({ L: [...salas.values()].filter(S => S.publica && !S.J[1] && S.J[0]?.s).slice(0, 30).map(S => ({ codigo: S.codigo, nombre: S.publica })) }), true);
    pide('cola', 30, 60000, async d => {
      const r = d?.modo === 'ranked'; if (!d || (!r && d.modo !== 'casual') || !txt(d.clave, 40)) return { mal: 'No se pudo buscar rival' }; if (d.version !== VERSION_MOTOR) return { mal: 'Hay una versión nueva: recargá la página' };
      if (r) { if (!Cuentas.activo) return { mal: 'Las ranked todavía no están disponibles' }; if (!uid) return { mal: 'Entrá a tu cuenta para jugar ranked' }; if (!s.data.verificado) return { mal: 'Primero confirmá tu correo' }; if (!txt(d.id, 20) || !MOTOR.existe(d.id) || !aspectoOk(d.aspecto)) return { mal: 'Elegí un peleador' }; const c = castigos.get(uid)?.hasta - Date.now(); if (c > 0) return { mal: `Saliste de una ranked: esperá ${Math.ceil(c / 60000)} min` }; }
      const p = uid ? await Cuentas.trae(uid) : null; if (r && !p) return { mal: 'Primero elegí tu nombre' }; if (!s.connected) return { mal: '' }; const o = ocupado(s); if (o) return { mal: o }; sale(s);
      const C = colas[r ? 'ranked' : 'casual']; if (C.L.size > 400 || !C.entra({ quien: s.data.quien, s, clave: d.clave, version: d.version, elo: r ? p.elo : 0, perfil: p && { username: p.username, elo: p.elo, avatar: p.avatar }, ficha: r ? { id: d.id, nombre: p.username, aspecto: d.aspecto } : null })) return { mal: 'Probá en un rato' }; s.data.cola = r ? 'ranked' : 'casual'; return { ok: 1, ...AJUSTE };
    }, true);
    s.on('nocola', () => saleCola(s));
    pide('retoma', 20, 60000, d => new Promise(ok => { const S = enCurso.get(uid), i = S ? S.J.findIndex(j => j.uid === uid) : -1; if (i < 0 || !txt(d?.clave, 40)) return ok({ mal: 'Esa pelea ya terminó' }); if (S.J[i].s) return ok({ mal: 'Esa pelea está abierta en otra ventana' }); saleCola(s); vuelve(s, S, i, { clave: d.clave, n: 0 }, ok); }));
  }
  // casual: se arbitra solo si alguno tiene cuenta, para contarle la partida
  function arbitra(S) { S.arb = null; if (!Cuentas.activo) return; const u = S.J.map(j => j.s?.data.nombre ? j.s.data.uid : null); if (u[0] === u[1]) u[1] = null; if (!u[0] && !u[1]) return; try { S.arb = new Arbitro(S.ult); S.arb.id = randomUUID(); S.arb.uids = u; } catch (e) { console.error('arbitro', e.message); S.arb = null; } }
  return { conecta, ocupado, saleCola, recibe, adelantado, abandona, desconecta, vuelve, arbitra, anula, activo: Cuentas.activo, espera: () => Promise.allSettled([...pendientes]) };
}
