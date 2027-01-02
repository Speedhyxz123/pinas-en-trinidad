// Cuentas y estadisticas: unico lugar que habla con Firebase. Sin la clave de Firebase queda apagado y el resto del online anda igual.
// Gasto por ranked: 3 lecturas y 3 escrituras. El perfil se lee una vez y queda en memoria; el ranking es uno solo para todos.
import { nuevoElo, ELO_INICIAL } from './elo.js';
const { FIREBASE_SERVICE_ACCOUNT: CLAVE, FIRESTORE_EMULATOR_HOST: EMU_BASE, FIREBASE_AUTH_EMULATOR_HOST: EMU_AUTH } = process.env;
if (CLAVE && (EMU_BASE || EMU_AUTH)) throw Error('Hay clave real y emulador a la vez: el emulador acepta sesiones falsas');
const EMULADOR = !!(EMU_BASE && EMU_AUTH); let auth = null, db = null, F = null;
if (CLAVE || EMULADOR) try {
  const [A, B, C] = await Promise.all([import('firebase-admin/app'), import('firebase-admin/auth'), import('firebase-admin/firestore')]); let opciones = { projectId: 'demo-pinas' };
  if (CLAVE) { const k = JSON.parse(CLAVE); opciones = { credential: A.cert(k), projectId: k.project_id }; }
  const app = A.initializeApp(opciones); auth = B.getAuth(app); db = C.initializeFirestore(app, { preferRest: !EMULADOR }); F = C;
} catch (e) { auth = db = null; console.error('Firebase no arranco: revisar FIREBASE_SERVICE_ACCOUNT (' + (e instanceof SyntaxError ? 'no es un JSON valido' : e.code || e.name) + ')'); }   // nunca se escribe la clave en el registro
export const activo = !!db;
const ahora = () => F.Timestamp.now(), ms = t => t?.toMillis?.() ?? null, usuarios = () => db.collection('users'), peleas = () => db.collection('matches');

/* sesion */
export async function verifica(token) { const t = await auth.verifyIdToken(token); if (t.firebase?.sign_in_provider === 'anonymous') throw Error('anonimo'); return { uid: t.uid, verificado: t.email_verified === true }; }

/* perfiles en memoria */
const M = new Map(), TOPE = 3000, pedidos = new Map();
function recuerda(uid, p) { M.delete(uid); M.set(uid, p); if (M.size > TOPE) M.delete(M.keys().next().value); return p; }
export function trae(uid) {                              // null: tiene sesion pero todavia no eligio nombre
  if (M.has(uid)) return Promise.resolve(M.get(uid));
  if (!pedidos.has(uid)) pedidos.set(uid, usuarios().doc(uid).get().then(d => M.has(uid) ? M.get(uid) : recuerda(uid, d.exists ? d.data() : null)).finally(() => pedidos.delete(uid)));
  return pedidos.get(uid);
}
// lo que se puede ver de un perfil. El correo no esta en Firestore: vive solo en Firebase Authentication
export const publico = p => p && { username: p.username, avatar: p.avatar, elo: p.elo, peakElo: p.peakElo, wins: p.wins, losses: p.losses, draws: p.draws, rankedMatches: p.rankedMatches, casualMatches: p.casualMatches, winStreak: p.winStreak, bestWinStreak: p.bestWinStreak, createdAt: ms(p.createdAt), lastMatchAt: ms(p.lastMatchAt) };

/* nombre unico */
const RESERVADOS = /^(admin|administrador|moderador|servidor|sistema|soporte|maquina)$/;
export const normaliza = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();   // ANA, Ana y Aná son el mismo nombre
export function nombreOk(s) { if (typeof s !== 'string' || s.length > 40) return null; s = s.normalize('NFC').trim().toUpperCase(); return /^[A-Z0-9ÁÉÍÓÚÜÑ.-]{3,14}$/.test(s) && /^[a-z0-9]/.test(normaliza(s)) && !RESERVADOS.test(normaliza(s)) ? s : null; }
export async function registra(uid, nombre, avatar) {
  const u = usuarios().doc(uid), n = db.collection('usernames').doc(normaliza(nombre)), p = { uid, username: nombre, avatar, elo: ELO_INICIAL, peakElo: ELO_INICIAL, wins: 0, losses: 0, draws: 0, rankedMatches: 0, casualMatches: 0, winStreak: 0, bestWinStreak: 0, clasificado: false, createdAt: ahora(), lastMatchAt: null };   // clasificado: ya jugo una ranked y sale en el ranking
  const r = await db.runTransaction(async t => { const [a, b] = await t.getAll(u, n); if (a.exists) return { p: a.data() }; if (b.exists) return { mal: 'Ese nombre ya está usado' }; t.create(u, p); t.create(n, { uid }); return { p }; });
  return r.mal ? r : { perfil: recuerda(uid, r.p) };
}
export async function cambiaAvatar(uid, avatar) { const p = await trae(uid); if (!p || p.avatar === avatar) return p; await usuarios().doc(uid).update({ avatar }); const q = recuerda(uid, { ...(M.get(uid) || p), avatar }); pisaTop(uid, q); return q; }

/* fin de una pelea */
// r: { id, uids: [a, b], gano: 0 | 1 | null, dura (segundos), motivo }. Llamarla dos veces con el mismo id no suma dos veces
export async function guardaRanked({ id, uids, gano, dura, motivo }) {
  const m = peleas().doc(id), U = uids.map(u => usuarios().doc(u)); let P = null;
  const r = await db.runTransaction(async t => {
    const [d, a, b] = await t.getAll(m, ...U); P = null; if (d.exists) { const q = d.data(); return { antes: [q.player1EloBefore, q.player2EloBefore], despues: [q.player1EloAfter, q.player2EloAfter] }; }
    if (!a.exists || !b.exists) throw Error('falta un perfil'); const V = [a.data(), b.data()], ya = ahora(), antes = V.map(v => v.elo), S = gano === null ? [.5, .5] : gano ? [0, 1] : [1, 0], despues = [nuevoElo(antes[0], antes[1], S[0]), nuevoElo(antes[1], antes[0], S[1])];
    const C = V.map((v, i) => { const racha = S[i] === 1 ? v.winStreak + 1 : 0; return { elo: despues[i], peakElo: Math.max(v.peakElo, despues[i]), wins: v.wins + (S[i] === 1 ? 1 : 0), losses: v.losses + (S[i] === 0 ? 1 : 0), draws: v.draws + (S[i] === .5 ? 1 : 0), rankedMatches: v.rankedMatches + 1, winStreak: racha, bestWinStreak: Math.max(v.bestWinStreak, racha), clasificado: true, lastMatchAt: ya }; });
    C.forEach((c, i) => t.update(U[i], c)); P = V.map((v, i) => ({ ...v, ...C[i] }));
    t.create(m, { matchId: id, player1Uid: uids[0], player2Uid: uids[1], winnerUid: gano === null ? null : uids[gano], mode: 'ranked', player1EloBefore: antes[0], player2EloBefore: antes[1], player1EloAfter: despues[0], player2EloAfter: despues[1], duration: dura, result: motivo, createdAt: ya }); return { antes, despues };
  });
  uids.forEach((u, i) => { H.delete(u); puestos.delete(u); if (P) pisaTop(u, recuerda(u, P[i])); else M.delete(u); }); return r;
}
// casual: no toca el ELO. Solo queda en el historial si los dos tienen cuenta
export async function guardaCasual({ id, uids, gano, dura, motivo }) {
  const L = db.batch(), ya = ahora(), Q = uids.filter(Boolean); for (const u of Q) L.update(usuarios().doc(u), { casualMatches: F.FieldValue.increment(1), lastMatchAt: ya });
  if (Q.length === 2) L.create(peleas().doc(id), { matchId: id, player1Uid: uids[0], player2Uid: uids[1], winnerUid: gano === null ? null : uids[gano], mode: 'casual', player1EloBefore: null, player2EloBefore: null, player1EloAfter: null, player2EloAfter: null, duration: dura, result: motivo, createdAt: ya });
  await L.commit(); for (const u of Q) { H.delete(u); const p = M.get(u); if (p) recuerda(u, { ...p, casualMatches: p.casualMatches + 1, lastMatchAt: ya }); }
}

/* ranking: los 100 primeros, en memoria. Se lee como mucho una vez por hora y en el medio se corrige con cada resultado */
let top = null, topT = 0, pideTop = null; const puestos = new Map(), HORA = 3600e3;
const chico = (uid, p) => ({ uid, username: p.username, avatar: p.avatar, elo: p.elo, wins: p.wins, losses: p.losses });
function pisaTop(uid, p) { if (!top || !p?.clasificado) return; top = [...top.filter(q => q.uid !== uid), chico(uid, p)].sort((a, b) => b.elo - a.elo).slice(0, 100); }
export async function ranking(uid) {
  if (!top || Date.now() - topT > HORA) await (pideTop ||= usuarios().where('clasificado', '==', true).orderBy('elo', 'desc').limit(100).get().then(r => { top = r.docs.map(d => chico(d.id, d.data())); topT = Date.now(); }).finally(() => { pideTop = null; }));
  const L = top.map(({ uid: u, ...q }) => ({ ...q, yo: u === uid })), p = uid && await trae(uid); let puesto = L.findIndex(q => q.yo) + 1;
  if (!puesto && p?.clasificado) { const g = puestos.get(uid); if (g && Date.now() - g.t < 600e3) puesto = g.n; else { puesto = (await usuarios().where('clasificado', '==', true).where('elo', '>', p.elo).orderBy('elo', 'desc').count().get()).data().count + 1; if (puestos.size > TOPE) puestos.clear(); puestos.set(uid, { n: puesto, t: Date.now() }); } }
  return { L, puesto: puesto || null };
}

/* historial, de a diez */
const H = new Map(), POR_HOJA = 10;
export async function historial(uid, antes) {
  if (!antes && H.has(uid)) return H.get(uid); let q = peleas().where(F.Filter.or(F.Filter.where('player1Uid', '==', uid), F.Filter.where('player2Uid', '==', uid))).orderBy('createdAt', 'desc'); if (antes) q = q.startAfter(F.Timestamp.fromMillis(antes));
  const D = (await q.limit(POR_HOJA).get()).docs.map(d => d.data()), otro = d => d.player1Uid === uid ? d.player2Uid : d.player1Uid, faltan = [...new Set(D.map(otro))].filter(u => !M.has(u));
  if (faltan.length) for (const d of await db.getAll(...faltan.map(u => usuarios().doc(u)))) if (!M.has(d.id)) recuerda(d.id, d.exists ? d.data() : null);
  const r = { L: D.map(d => { const i = d.player1Uid === uid ? 1 : 2, v = M.get(otro(d)); return { rival: v?.username || '---', modo: d.mode, gano: d.winnerUid === null ? null : d.winnerUid === uid, antes: d[`player${i}EloBefore`], despues: d[`player${i}EloAfter`], dura: d.duration, motivo: d.result, t: ms(d.createdAt) }; }), mas: D.length === POR_HOJA };
  if (!antes) { if (H.size > 500) H.clear(); H.set(uid, r); } return r;
}
