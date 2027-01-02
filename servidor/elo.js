// Cuentas del ELO. Solo las hace el servidor.  E = 1 / (1 + 10^((rival - yo) / 400)),  nuevo = actual + K x (S - E)
export const ELO_INICIAL = 1000, K = 32;
export const esperado = (yo, rival) => 1 / (1 + 10 ** ((rival - yo) / 400));
export const nuevoElo = (yo, rival, s, k = K) => Math.max(0, Math.round(yo + k * (s - esperado(yo, rival))));   // s: 1 gano, 0 perdio, .5 empate
