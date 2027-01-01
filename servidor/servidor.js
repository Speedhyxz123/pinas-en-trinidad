// Salas del modo online. El servidor no juega: junta a dos personas por un codigo y pasa los botones de uno al otro.
import { createServer } from 'node:http'; import { randomInt } from 'node:crypto'; import { Server } from 'socket.io';
const PUERTO = +process.env.PORT || 3000, GRACIA = +process.env.GRACIA || 15000, OCIO = 10 * 60000, MAX_SALAS = 300;
// desde donde se puede jugar: la pagina publica (xn--piasentrinidad-rnb.com es piñasentrinidad.com), la red de la casa y el archivo abierto directo ("null")
const ORIGEN = /^(https:\/\/speedhyxz123\.github\.io|https?:\/\/(www\.)?xn--piasentrinidad-rnb\.com|http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?|null|file:\/\/)$/;

const http = createServer((q, r) => { r.writeHead(q.url === '/' || q.url.startsWith('/salud') ? 200 : 404, { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': '*' }); r.end('Piñas en Trinidad: servidor listo'); });
const io = new Server(http, { cors: { origin: (o, f) => f(null, !o || ORIGEN.test(o)) }, maxHttpBufferSize: 20000, pingInterval: 10000, pingTimeout: 8000, perMessageDeflate: false });

const salas = new Map();                                  // codigo -> { codigo, version, n, J: [{ s, clave, listo, corte }, ...], uso }
const txt = (x, n) => typeof x === 'string' && x.length > 0 && x.length <= n, nat = (x, m) => Number.isInteger(x) && x >= 0 && x <= m;
const aspectoOk = a => a && typeof a === 'object' && !Array.isArray(a) && Object.keys(a).length <= 24 && Object.entries(a).every(([k, v]) => k.length <= 16 && (typeof v === 'number' || (typeof v === 'string' && v.length <= 16)));
function nuevoCodigo() { for (let i = 0; i < 200; i++) { const c = String(randomInt(10000)).padStart(4, '0'); if (!salas.has(c)) return c; } return null; }
function cierra(S, aviso) { for (const j of S.J) if (j) { clearTimeout(j.corte); if (j.s) { j.s.data.sala = null; if (aviso) j.s.emit('fin', aviso); } } salas.delete(S.codigo); }
// cuando los dos eligieron, arrancan juntos; ult queda guardada por si a uno se le habia cortado justo ahi
function arranca(S) {
  const [a, b] = S.J; if (!a?.listo || !b?.listo || !a.s || !b.s) return false;
  S.ult = { n: ++S.n, semilla: randomInt(2 ** 32), mapa: a.listo.mapa, J: [a.listo, b.listo].map(({ id, nombre, aspecto }) => ({ id, nombre, aspecto })) }; a.listo = b.listo = null;
  S.J.forEach((j, yo) => j.s.emit('arranca', { ...S.ult, yo })); return true;
}
const estado = S => S.J.forEach((j, i) => j?.s?.emit('sala', { codigo: S.codigo, yo: i, hay: !!S.J[1 - i], listo: !!S.J[1 - i]?.listo }));

io.on('connection', s => {
  let cuenta = 0, desde = Date.now(), fallos = 0;
  s.use((p, sigue) => { const t = Date.now(); if (t - desde > 1000) { desde = t; cuenta = 0; } if (++cuenta > 150) return s.disconnect(true); sigue(); });   // nadie manda tanto jugando de verdad
  const mia = () => { const S = s.data.sala, i = S ? S.J.findIndex(j => j?.s === s) : -1; return i < 0 ? [] : [S, i]; };
  const sale = () => { const [S] = mia(); if (!S) return; S.J.forEach(j => { if (j?.s === s) j.s = null; }); s.data.sala = null; cierra(S, 'Tu rival salió de la sala'); };
  const sienta = (S, i, clave) => { S.J[i] = { s, clave, listo: null }; s.data.sala = S; S.uso = Date.now(); };

  s.on('eco', f => { if (typeof f === 'function') f(); });
  s.on('crear', (d, f) => {
    if (typeof f !== 'function') return; if (!txt(d?.clave, 40) || !nat(d.version, 1e9)) return f({ mal: 'No se pudo crear la sala' }); sale();
    const codigo = salas.size < MAX_SALAS && nuevoCodigo(); if (!codigo) return f({ mal: 'Hay demasiadas salas. Probá en un rato' });
    const S = { codigo, version: d.version, n: 0, J: [null, null], uso: Date.now() }; salas.set(codigo, S); sienta(S, 0, d.clave); f({ codigo });
  });
  s.on('entrar', (d, f) => {
    if (typeof f !== 'function') return; if (!txt(d?.clave, 40) || !txt(d.codigo, 4)) return f({ mal: 'Ese código no sirve' }); sale(); const S = salas.get(d.codigo);
    if (!S) { f({ mal: 'No hay ninguna sala con ese código' }); if (++fallos > 12) s.disconnect(true); return; }
    if (S.J[1]) return f({ mal: 'Esa sala ya está completa' }); if (S.version !== d.version) return f({ mal: 'Versiones distintas: recarguen la página los dos' });
    sienta(S, 1, d.clave); f({ codigo: S.codigo }); estado(S);
  });
  s.on('volver', (d, f) => {                              // se corto la conexion y vuelve a su lugar
    if (typeof f !== 'function') return; const S = salas.get(d?.codigo), i = S ? S.J.findIndex(j => j && j.clave === d.clave) : -1; if (i < 0) return f({ mal: 'La sala ya se cerró' });
    const j = S.J[i]; clearTimeout(j.corte); if (j.s && j.s !== s) { j.s.data.sala = null; j.s.disconnect(true); } j.s = s; s.data.sala = S; f({ codigo: S.codigo, yo: i }); S.J[1 - i]?.s?.emit('volvio'); if (S.ult && nat(d.n, 1e6) && d.n < S.n) s.emit('arranca', { ...S.ult, yo: i }); else if (!arranca(S)) estado(S);
  });
  s.on('listo', d => {
    const [S, i] = mia(); if (!S || !txt(d?.id, 20) || !txt(d.nombre, 14) || !aspectoOk(d.aspecto) || (i === 0 && !nat(d.mapa, 50))) return; S.uso = Date.now();
    S.J[i].listo = { id: d.id, nombre: d.nombre, aspecto: d.aspecto, mapa: d.mapa }; if (!arranca(S)) estado(S);
  });
  s.on('nolisto', () => { const [S, i] = mia(); if (S) { S.J[i].listo = null; estado(S); } });
  const pasa = (ev, ok) => s.on(ev, d => { const [S, i] = mia(); if (!S || !Array.isArray(d) || !ok(d)) return; S.uso = Date.now(); S.J[1 - i]?.s?.emit(ev, d); });
  pasa('e', d => d.length === 5 && nat(d[0], 1e6) && nat(d[1], 1e6) && Array.isArray(d[2]) && d[2].length <= 600 && d[2].every(x => nat(x, 511)) && nat(d[3], 1e6) && Number.isFinite(d[4]));   // botones
  pasa('pide', d => d.length === 2 && d.every(x => nat(x, 1e6)));                                // me faltan botones desde tal cuadro
  pasa('ve', d => d.length === 3 && nat(d[0], 1e6) && nat(d[1], 1e6) && nat(d[2], 2 ** 32));      // control de que los dos ven lo mismo
  s.on('salir', sale);
  s.on('disconnect', () => {
    const [S, i] = mia(); if (!S) return; const j = S.J[i]; j.s = null; S.J[1 - i]?.s?.emit('corte');
    j.corte = setTimeout(() => cierra(S, 'Tu rival perdió la conexión'), S.J[1 - i] ? GRACIA : 120000);   // el que espera solo suele salir a mandar el codigo por WhatsApp: se lo aguanta mas
  });
});
setInterval(() => { for (const S of salas.values()) if (Date.now() - S.uso > OCIO) cierra(S, 'La sala se cerró por falta de uso'); }, 30000).unref();
process.on('SIGTERM', () => { for (const S of [...salas.values()]) cierra(S, 'El servidor se reinició. Creá otra sala'); io.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
http.listen(PUERTO, () => console.log('Servidor de salas en el puerto ' + PUERTO));
