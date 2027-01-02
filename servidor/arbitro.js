// El arbitro: juega cada pelea en el servidor con los botones que mandan los dos, usando el mismo motor que la pagina.
// El ganador sale de aca y de ningun otro lado: lo que diga un cliente sobre el resultado no se escucha.
// El motor son copias de los archivos de js/ (carpeta motor/, las hace herramientas/motor.mjs). No dibuja ni suena: lo del navegador se reemplaza por algo que no hace nada.
import vm from 'node:vm'; import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path';
const ARCHIVOS = ['letras', 'dibujo', 'poses', 'bici', 'personajes', 'mapas', 'sonido', 'pelea', 'poderes', 'ruinas', 'escenarios', 'omnibus', 'armas', 'clima', 'reglas', 'red'];
const CARPETA = fileURLToPath(new URL('./motor/', import.meta.url));

const nada = new Proxy(function () { }, { get: (o, k) => k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () { } : k === 'then' ? undefined : nada, set: () => true, apply: () => nada, construct: () => nada, has: () => true });
const caja = vm.createContext({
  document: { createElement: () => nada, getElementById: () => nada, addEventListener() { }, hidden: true }, Image: function () { this.decode = async () => { }; }, ImageData: function () { }, localStorage: { getItem: () => null, setItem() { } },
  location: { hostname: 'servidor', search: '' }, navigator: {}, performance: { now: () => 0 }, addEventListener() { }, URLSearchParams, setInterval() { }, setTimeout() { }, console, fetch: async () => { },
});
caja.window = caja;
const PUENTE = `
Sonido.suena = () => { }; hojaDe = () => null; var antesDeVibrar = null, tic = 0, modo = 1; var vibra = () => { };
const pNombre = { MAX: 14, T: ['1234567890', 'QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNMÁÉÍ', "ÓÚÜ.-'!¡?&"] };
globalThis.MOTOR = { Partida, MAPAS, PERSONAJES, VERSION: VERSION_RED, existe: id => PERSONAJES.some(p => p.id === id), deAvatar: id => PERSONAJES.some(p => p.id === id && !p.libre),
  huella: p => huella({ s: p.dado.s, j: p.j, P: p.j.P }),
  paso(p, a, b) { const D = dado; dado = p.dado; try { p.j.paso([aBotones(a), aBotones(b)]); } finally { dado = D; } p.f++; } };
`;
vm.runInContext(ARCHIVOS.map(f => readFileSync(join(CARPETA, f + '.js'), 'utf8')).join('\n;\n') + PUENTE, caja, { filename: 'motor' });
export const MOTOR = caja.MOTOR, VERSION_MOTOR = MOTOR.VERSION;

const TOPE = 60 * 60 * 12, DE_A = 900;                   // TOPE: doce minutos y es empate. DE_A: cuadros por vez, para no frenar a las otras peleas
export class Arbitro {
  // d: los mismos datos que reciben las dos pantallas en "arranca"
  constructor(d) { this.p = new MOTOR.Partida({ ...d, yo: 0 }, { ms: 0, emite: () => false }); this.L = [[], []]; this.fin = null; this.H = new Map(); this.dichas = [new Map(), new Map()]; this.mal = []; }
  mete(lado, botones) { if (!this.fin) for (const b of botones) this.L[lado].push(b); }   // ya vienen en orden y sin huecos (los filtra la cinta)
  avanza(max = DE_A) {                                    // juega lo que ya se sabe de los dos. Devuelve el resultado cuando termina
    if (this.fin) return this.fin; const { p } = this, n = Math.min(this.L[0].length, this.L[1].length, TOPE);
    while (p.f < n && !p.j.termino && max-- > 0) {
      if (p.f && p.f % 60 === 0) { const c = p.f; this.H.set(c, MOTOR.huella(p)); this.H.delete(c - 1800); for (const i of [0, 1]) if (this.dichas[i].has(c)) this.compara(i, c); }
      MOTOR.paso(p, this.L[0][p.f], this.L[1][p.f]);
    }
    if (p.j.termino || p.f >= TOPE) { const [a, b] = p.j.P.map(q => q.ganados); this.fin = { gano: a === b ? null : a > b ? 0 : 1, rounds: [a, b], cuadros: p.f }; this.L = [[], []]; } return this.fin;
  }
  dice(lado, c, h) { const D = this.dichas[lado]; if (!c || c % 60 || D.size > 60) return; D.set(c, h); if (this.H.has(c)) this.compara(lado, c); }   // lo que ve cada pantalla: si no es lo mismo que aca, hay que ponerla al dia
  compara(i, c) { if (this.dichas[i].get(c) !== this.H.get(c)) this.mal.push(i); this.dichas[i].delete(c); }
}
