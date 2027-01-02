// Rangos del ranked: insignias y barra de progreso. Para cambiar los cortes alcanza con tocar "desde". El ELO lo calcula el servidor (servidor/elo.js)
const RANGOS = [
  { id: 'bronce', nombre: 'BRONCE', desde: 0, c: ['#6e3f22', '#b0703c', '#e0a468'] },
  { id: 'plata', nombre: 'PLATA', desde: 800, c: ['#5c6072', '#a3a8ba', '#e6e9f2'] },
  { id: 'oro', nombre: 'ORO', desde: 1000, c: ['#8a5a12', '#e0a526', '#ffe27a'] },
  { id: 'platino', nombre: 'PLATINO', desde: 1200, c: ['#1f6660', '#45b8a8', '#b4f4e4'] },
  { id: 'diamante', nombre: 'DIAMANTE', desde: 1400, c: ['#2a4f9a', '#4f9cf0', '#c4ecff'] },
  { id: 'maestro', nombre: 'MAESTRO', desde: 1600, c: ['#54288a', '#9a58dc', '#e2b8ff'] },
  { id: 'granmaestro', nombre: 'GRAN MAESTRO', desde: 1800, c: ['#8a1c2c', '#e0394a', '#ffb0a0'] },
  { id: 'leyenda', nombre: 'LEYENDA', desde: 2000, c: ['#a84a10', '#ffb020', '#ffffff'] },
];
// en que rango cae un puntaje y cuanto falta para el que sigue (va: de 0 a 1)
function rangoDe(elo) { let i = 0; while (RANGOS[i + 1] && elo >= RANGOS[i + 1].desde) i++; const r = RANGOS[i], s = RANGOS[i + 1] || null; return { i, r, s, va: s ? (elo - r.desde) / (s.desde - r.desde) : 1, falta: s ? s.desde - elo : 0 }; }
