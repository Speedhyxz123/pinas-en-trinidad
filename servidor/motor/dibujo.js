// Dibuja a los peleadores pixel por pixel a partir de un esqueleto y de su aspecto (ropa, pelo, colores).
// Todo es dato: para sumar una prenda alcanza con agregarla aca y a OPCIONES en personajes.js.
const SW = 140, SH = 124, OX = 70, OY = 112;            // hoja de cada cuadro y punto de apoyo de los pies
const TINTA = [22, 16, 30];                             // contorno, el mismo negro violaceo de los mapas

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mez = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const ramas = new Map();
function tonos(h) {                                     // sombra violeta, medio y luz calida
  if (!ramas.has(h)) { const c = hex(h); ramas.set(h, [mez(mez(c, [40, 24, 70], .45), [0, 0, 0], .12), c, mez(c, [255, 246, 214], .3)]); }
  return ramas.get(h);
}
const giro = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };

class Lienzo {
  constructor() { this.px = new Uint8ClampedArray(SW * SH * 4); this.m = new Uint8Array(SW * SH); }
  punto(x, y, c) { if (x < 0 || y < 0 || x >= SW || y >= SH) return; const i = (y * SW + x) * 4; this.px[i] = c[0]; this.px[i + 1] = c[1]; this.px[i + 2] = c[2]; this.px[i + 3] = 255; }
  // Un grupo de formas comparte contorno: primero la silueta en tinta y despues los colores
  grupo(formas) {
    const m = this.m, L = []; m.fill(0);
    for (const f of formas) {
      const [x0, y0, x1, y1] = f.caja;
      for (let y = Math.max(1, Math.floor(y0)); y <= Math.min(SH - 2, Math.ceil(y1)); y++)
        for (let x = Math.max(1, Math.floor(x0)); x <= Math.min(SW - 2, Math.ceil(x1)); x++) {
          const c = f.color(x, y); if (c) { m[y * SW + x] = 1; L.push(x, y, c); }
        }
    }
    for (let y = 1; y < SH - 1; y++) for (let x = 1; x < SW - 1; x++) {
      const i = y * SW + x; if (!m[i] && (m[i - 1] || m[i + 1] || m[i - SW] || m[i + SW])) this.punto(x, y, TINTA);
    }
    for (let i = 0; i < L.length; i += 3) this.punto(L[i], L[i + 1], L[i + 2]);
  }
}
// Tramo de cuerpo: capsula que se afina. pinta(u,v) da los tonos; u va de atras (-1) a adelante (1), v de a hacia b
function tramo(a, b, ra, rb, pinta) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, l = Math.sqrt(l2), R = Math.max(ra, rb) + 1;
  return {
    caja: [Math.min(a[0], b[0]) - R, Math.min(a[1], b[1]) - R, Math.max(a[0], b[0]) + R, Math.max(a[1], b[1]) + R],
    color(x, y) {
      const px = x - a[0], py = y - a[1], v = Math.max(0, Math.min(1, (px * dx + py * dy) / l2)), r = ra + (rb - ra) * v;
      const qx = px - dx * v, qy = py - dy * v, d = Math.hypot(qx, qy); if (d > r) return null;
      const u = (px * dy - py * dx) / l / r, t = pinta(u, v), luz = (-qx * .5 - qy * .75) / r;
      return t.length === 3 && !Array.isArray(t[0]) ? t : t[luz > .32 ? 2 : luz < -.3 ? 0 : 1];
    }
  };
}
const liso = h => { const t = tonos(h); return () => t; };

const PULPO = tonos('#e2432b'), VENTOSA = [250, 190, 158];
/* ---------- cabeza ---------- */
function colorCabeza(A, gesto) {
  const P = tonos(A.piel), H = tonos(A.peloColor), G = tonos(A.gorroColor), osc = P[0], negro = [30, 20, 34], blanco = [250, 246, 238];
  const craneo = (x, y, k = 0) => (x / (7.6 + k)) ** 2 + ((y + 1.5) / (7.5 + k)) ** 2 < 1;
  const cara = (x, y) => craneo(x, y) || ((x - 1.5) / 5.9) ** 2 + ((y - 3.5) / 5) ** 2 < 1 || (x === 8 && (y === 1 || y === 2));
  const sombra = (t, x, y) => t[y < -8 || (x < 3 && y < -6) ? 2 : x < -5 || y > 6 ? 0 : 1];
  const tapa = A.gorro !== 'nada' && A.gorro !== 'vincha';
  function pelo(x, y) {
    const e = A.pelo; if (e === 'pelado') return null;
    if (e === 'dos') return craneo(x, y, .3) && (y <= -5 || (x <= -4 && y <= 1) || (x <= -2 && y <= -3)) ? mez(H[y < -7 && x > -5 && x < 4 ? 2 : 1], sombra(P, x, y), (x + y & 1) ? .34 : .5) : null;   // rapado a la 2: pegado a la cabeza, se ve la piel abajo
    if (e === 'fade' || e === 'faderulos') {             // arriba tupido y a los costados se va perdiendo en la piel
      const r = e === 'faderulos', corte = r ? -5 : -6;
      if (y <= corte) { if (r ? ((x + .3) / 8.6) ** 2 + ((y + 6.5) / 6) ** 2 < 1 + ((x * 5 + y * 3 + 90) % 7 < 2 ? .16 : 0) : craneo(x, y, 1)) return r ? H[(x * x + y * 3 + x * y + 400) % 5 < 1 ? 2 : (x * 2 + y * y + 90) % 5 < 2 ? 0 : 1] : H[y < -7 && x > -5 && x < 4 ? 2 : (x + 20) % 4 === 0 ? 0 : 1]; return null; }
      if (x <= -2 && y <= 2 && craneo(x, y, .2)) return mez(H[r ? 1 : 0], P[x < -5 ? 0 : 1], [.12, .34, .56, .76, .9, 1][Math.min(5, y - corte - 1)]);
      return null;
    }
    if (e === 'cresta') { if (x >= -7 && x <= 4 && y <= -6 && y > -14 + Math.abs(x + 1) * .55 + (x & 1)) return H[y < -10 ? 2 : 1]; return craneo(x, y) && (y <= -6 || (x <= -5 && y <= 0)) ? H[0] : null; }
    if (e === 'rulos' && !(x > -1 && y > -5) && ((x + 1.5) / 10.4) ** 2 + ((y + 3.5) / 9.6) ** 2 < 1 && !(tapa && y < -7)) return H[(x * 3 + y * 5 & 3) === 0 ? 2 : (x + y * 2 & 3) === 0 ? 0 : 1];
    if (craneo(x, y, tapa ? .2 : .9) && (y <= -5 || (x <= -4 && y <= 2) || (x <= -2 && y <= -3) || (e === 'flequillo' && x >= 2 && y <= -3)))
      return H[y < -7 && x < 3 && x > -5 ? 2 : x < -6 || (x + 20) % 5 === 0 ? 0 : 1];
    if (e === 'nuca' && x <= -3 && x >= -9 && y > -4 && y <= 7 - (x < -7 ? 2 : 0)) return H[(x + y + 20) % 4 === 0 ? 0 : x < -6 ? 1 : 2];
    if (e === 'largo' && x <= -3 && x >= -9 + (y > 8 ? y - 8 : 0) && y > -4 && y <= 12) return H[(x + 20) % 3 === 0 ? 0 : 1];
    if (e === 'rodete' && (x + 8) ** 2 + (y + 7) ** 2 < 12) return H[y < -8 ? 2 : 1];
    if (e === 'cola' && ((x + 10) / 3) ** 2 + ((y - 1) / 7) ** 2 < 1) return H[x < -10 ? 0 : 1];
    return null;
  }
  function gorro(x, y) {
    switch (A.gorro) {
      case 'boina': if (((x + 1) / 10.5) ** 2 + ((y + 8.5) / 4) ** 2 < 1 && y < -5) return sombra(G, x, y + 1); if (y === -5 && x > -8 && x < 8) return G[0]; if (x === -1 && y === -13) return G[1]; break;
      case 'sombrero': if ((y === -6 || y === -5) && Math.abs(x) <= 14 - (y === -5 ? 1 : 0)) return G[y === -6 ? 2 : 0]; if (y === -4 && Math.abs(x) > 9 && Math.abs(x) < 13) return G[0]; if (y === -7 && Math.abs(x) < 8) return negro; if (y < -7 && y >= -13 && Math.abs(x) < 8 - (y < -11 ? 1 : 0) && !(y === -13 && Math.abs(x) < 2)) return G[x < -3 ? 0 : x < 4 && y < -10 ? 2 : 1]; break;
      case 'policia': if (y <= -9 && y >= -13 && Math.abs(x + .5) < 10 - (y < -12 ? 2 : 0)) return (Math.abs(x - 4) < 2 && y > -12) ? [244, 200, 66] : G[y < -11 ? 2 : 1]; if (y > -9 && y <= -6 && Math.abs(x) < 8) return y === -8 ? [236, 236, 240] : G[0]; if ((y === -5 && x > 2 && x < 12) || (y === -4 && x > 6 && x < 12)) return negro; break;
      case 'visera': if (craneo(x, y, 1.1) && y <= -5) return x > 3 && y < -6 && y > -9 ? blanco : sombra(G, x, y); if ((y === -5 || y === -4) && x > 3 && x < 14 - (y === -4 ? 1 : 0)) return G[0]; break;
      case 'gorra': if (craneo(x, y, 1.3) && y <= -5) return y === -5 || (x === 0 && y < -7) ? G[0] : A.camu && ((x * 3 + y * 7 + 70) % 11 < 4 || (x + y * 2 + 60) % 9 < 2) ? G[0] : sombra(G, x, y); { const v = -5 - Math.floor((x - 3) / 4); if (x > 3 && x < 14 && (y === v || y === v - 1)) return G[y === v ? 0 : 2]; } break;
      case 'alreves': if (x < -6 && x > -15) { const v = -4 + Math.floor((-7 - x) / 5); if (y === v || y === v + 1) return G[y === v ? 2 : 1]; if (y === v + 2 && x > -14) return [168, 34, 44]; }   // la visera va para atras
        if (craneo(x, y, 1.3) && y <= -5) return y === -5 ? G[0] : y === -6 && x > 0 ? G[2] : x > 1 && x < 7 && y > -10 + (x > 5 || x < 3 ? 1 : 0) && y < -6 ? (A.cabeza === 'pulpo' ? PULPO[2] : H[2]) : sombra(G, x, y); break;
      case 'cofia': if (y <= -5 && y >= -12 && Math.abs(x) < 8.5 - (y < -11 ? 1 : 0)) return y >= -6 ? G[0] : G[x < 3 ? 2 : 1]; break;
      case 'vincha': if ((y === -5 || y === -4) && craneo(x, y, 1)) return G[1]; if (x < -7 && x > -13 && (y === -4 + (x & 1) || y === -2 + (x & 1))) return G[0]; break;
      case 'piluso': if (craneo(x, y, 1.2) && y < -5) return y === -6 ? G[0] : sombra(G, x, y + 1); { const v = -5 + Math.floor(Math.max(0, Math.abs(x) - 6) / 3); if (Math.abs(x) < 13 && (y === v || y === v + 1)) return G[y === v ? 2 : 0]; } break;
      case 'capelina': { const v = -5 + Math.floor(Math.max(0, Math.abs(x) - 9) / 4); if (Math.abs(x) < 17 && (y === v || y === v - 1)) return (x + 40) % 3 === 0 ? G[0] : G[y === v ? 1 : 2]; if (y === -7 || y === -8) return Math.abs(x) < 8 ? [200, 52, 58] : null; if (y < -8 && y > -14 && Math.abs(x) < 8 - (y < -11 ? 2 : 0)) return (x + y + 40) % 3 === 0 ? G[0] : G[y < -11 ? 2 : 1]; } break;
      case 'orejeras': if (((x + 3.5) / 4.2) ** 2 + ((y - 1) / 4.6) ** 2 < 1 && y > -4) return (x * 3 + y * 5 + 60) % 7 === 0 ? [214, 206, 216] : blanco; if (craneo(x, y, 1.5) && y <= -4) return y >= -6 && x > -2 ? ((x * 3 + y * 5 + 60) % 7 === 0 ? [214, 206, 216] : blanco) : sombra(G, x, y); break;
      case 'lana': if (craneo(x, y, 1.4) && y <= -4) return y >= -5 ? G[0] : G[(x + 20) % 3 === 0 ? 0 : y < -7 ? 2 : 1]; if ((x + 1) ** 2 + (y + 11.5) ** 2 < 6) return blanco; break;
    }
    return null;
  }
  if (A.cabeza === 'pulpo') return (x, y) => {           // cabeza de pulpo: ojos grandes y enojados, sin boca (la tapan los tentaculos)
    const c = gorro(x, y); if (c) return c; if (!craneo(x, y, 1.2) && !(((x - 1) / 7.4) ** 2 + ((y - 4) / 5.4) ** 2 < 1)) return null;
    for (const o of [0, 5]) {
      const i = x - o, j = y + 2; if (i < 0 || i > 3) continue;
      if (gesto === 'dolor' || gesto === 'ko') { if (gesto === 'ko' ? (i === j || i === 3 - j) && j >= 0 && j < 4 : j === 1) return negro; continue; }
      if (j === (o ? 0 : -1) + (o ? -(i >> 1) : i >> 1)) return negro;                 // cejas en V
      if (j >= 0 && j < 4 && !(j === 3 && (i === 0 || i === 3))) return i >= 2 && j > 0 && j < 3 ? negro : blanco;
    }
    return PULPO[y < -2 && x > -3 ? 2 : x < -5 || y > 7 ? 0 : 1];
  };
  const LC = tonos(A.lentesColor || '#26222e'), JO = tonos(A.joyaColor || '#f4c842');
  function aros(x, y) {
    const i = x + 3, j = y - 3; switch (A.aros) {
      case 'punto': return i >= 0 && i < 2 && j >= 0 && j < 2 ? JO[i + j ? 1 : 2] : null;
      case 'argolla': { const d = Math.hypot(i, j - 2.4); return d < 3.2 && d > 1.7 ? JO[i < 0 ? 2 : j > 3 ? 0 : 1] : null; }
      case 'largo': return j >= 0 && j < 8 && Math.abs(i) <= (j > 4 && j < 7 ? 1 : 0) ? JO[j & 1 ? 2 : 1] : null;
    }
    return null;
  }
  function anteojos(x, y) {                               // los ojos caen en x = 1, 2 y 5, 6; y = -1, 0
    const e = A.lentes; if (!e || e === 'nada' || e === 1 || x > 8) return null;
    if (e === 'deporte') return x > -6 && y >= -2 && y <= (x < 0 ? -1 : 1) && !(y === 1 && (x === 4 || x === 8)) ? (x < 0 ? LC[0] : y === -2 ? LC[0] : x - y * 2 === 5 || x - y * 2 === 6 ? blanco : LC[y < 0 ? 2 : 1]) : null;
    if (x < 0) return y === -1 && x > -5 ? LC[0] : null; const i = x < 4 ? x : x - 4, borde = i === 0 || i === 3 || y === -2 || y === 1; if (y < -2 || y > 1) return null;
    if (e === 'redondos' && (i === 0 || i === 3) && (y === -2 || y === 1)) return null;
    if (e === 'sol') return y === -2 ? LC[1] : y === 1 && (i === 0 || i === 3) ? null : i === 1 && y === -1 ? [120, 116, 140] : [18, 14, 26];
    if (e === 'aviador') return y === -2 ? LC[2] : y === 1 && i === 0 ? null : i === 1 && y === -1 ? [236, 200, 140] : y < 1 ? [122, 84, 62] : [160, 112, 74];
    return borde ? LC[1] : null;
  }
  function rasgos(x, y) {
    const an = anteojos(x, y); if (an) return an;
    if (A.lentes === 1 && x < 9 && ((y === -2 && x > -5) || (y === -1 && x > -1 && x !== 4) || (y === 0 && ((x > 0 && x < 4) || (x > 4 && x < 8))))) return y === -1 && (x === 1 || x === 6) ? [96, 92, 116] : [16, 12, 22];
    const enojo = gesto === 'ataque';
    if (gesto === 'canta') { if (y >= 4 && y <= 6 && x >= 3 && x <= 6) return y === 4 ? blanco : [120, 26, 36]; if ((y === -1 || y === 0) && (x === 2 || x === 6)) return negro; if ((y === -1 || y === 0) && (x === 1 || x === 5)) return blanco; if (y === -3 && ((x > -1 && x < 3) || (x > 4 && x < 7))) return H[0]; }
    else if (gesto === 'dolor' || gesto === 'ko') { for (const o of [2, 6]) { const i = x - o, j = y + 1; if (gesto === 'ko' ? Math.abs(i) === Math.abs(j) && Math.abs(i) < 2 : j === 0 && Math.abs(i) < 2) return negro; } if (y >= 4 && y <= 6 && x >= 2 && x <= 5) return y === 4 ? blanco : [140, 30, 40]; }
    else {
      if (y === -1 || y === 0) { if (x === 2 || x === 6) return negro; if (x === 1 || x === 5) return blanco; }
      if (enojo ? (y === -3 && (x === 0 || x === 1 || x === 5 || x === 7)) || (y === -2 && (x === 2 || x === 6)) : y === -3 && ((x > -1 && x < 3) || (x > 4 && x < 7))) return A.pelo === 'pelado' ? osc : H[0];
      if (enojo && (y === 4 || y === 5) && x >= 2 && x <= 6) return y === 4 ? blanco : negro;
      if (gesto === 'risa' && ((y === 4 && x >= 1 && x <= 6) || (y === 5 && x >= 2 && x <= 5))) return y === 4 ? blanco : [140, 30, 40];
      if (!enojo && gesto !== 'risa' && y === 5 && x >= 2 && x <= 5) return osc;
    }
    if (A.boca === 'pico') {                            // boca de persona, pero en punta y para abajo como el pico de una cotorra
      const ab = gesto === 'ataque' || gesto === 'risa' || gesto === 'dolor' ? 1 : 0, labio = [[190, 92, 80], [150, 62, 62], [222, 132, 108]];
      if ((y === 3 && x >= 6 && x <= 9) || (y === 4 && x >= 5 && x <= 10) || (y === 5 && x >= 9 && x <= 10) || (y === 6 && x === 10)) return labio[y < 4 ? 2 : y > 4 ? 1 : 0];
      if (ab && y >= 5 && y <= 6 && x >= 5 && x <= 9) return negro; if ((y === 5 + ab * 2 && x >= 5 && x <= 9) || (y === 6 + ab * 2 && x >= 5 && x <= 8)) return labio[1];
    }
    if (A.barba === 'bigote' && (y === 3 || (y === 4 && (x === 1 || x === 7))) && x >= 1 && x <= 7) return H[1];
    if (A.barba === 'barba' && y >= 2 && (y >= 6 || x < 1 || y === 3) && x > -4 && cara(x, y)) return H[y > 6 ? 0 : 1];
    if (A.barba === 'chiva' && y >= 6 && y <= 10 && x >= 3 && x <= 6 - (y > 8 ? 1 : 0)) return H[1];
    if (A.barba === 'corta' && cara(x, y) && ((y === 2 && x >= 1 && x <= 7) || (y === 3 && (x === 0 || x === 8)) || y >= 7 || (x < 1 && x > -3 && y >= 4))) return H[y > 7 ? 0 : 1];
    if (A.barba === 'canosa' && cara(x, y) && ((y === 3 && x >= 1 && x <= 7) || (y === 4 && (x === 0 || x === 7)) || (y >= 6 && x > 0 && (x + y & 1)))) return mez(P[1], [96, 92, 104], .55);
    if (y === 2 && x === 6) return osc;                 // sombra de la nariz
    if ((x === -3 || x === -2) && y >= 0 && y <= 2) return x === -3 ? osc : P[2];
    return null;
  }
  return (x, y) => {
    let c = gorro(x, y) || aros(x, y); if (c) return c;
    c = pelo(x, y); if (c && !(x > 0 && y > -3)) return c;
    c = rasgos(x, y); if (c) return c;
    if (!cara(x, y)) return null;
    if (A.lisa) return P[x < -5 ? 0 : x > 2 && y < 3 && y > -4 ? 2 : 1];   // sin sombra en el menton, que parecia barba
    return P[x < -4 || y > 6 || (x < 0 && y > 4) ? 0 : x > 2 && y < 3 && y > -4 ? 2 : 1];
  };
}

/* ---------- cuerpo ---------- */
const AMARILLO = [246, 208, 40], AZUL = [34, 74, 168];
const MANGA = { hawaiana: .46, pecho: 0, marinera: .46, canguro: 1, inflable: 1, tejido: 1, sobretodo: 1, camisa: 1, chaleco: 1, delantal: .5, uniforme: .55, musculosa: 0, astillas: 0, rayas: .5, campera: 1, buzo: 1, poncho: 1, remera: .45, reflectante: 1, pulpo: .45, rayito: 1, aceitada: .46, manuel: .48, futbol: .45 };
// Tentaculos que cuelgan de la cabeza del pulpo, en coordenadas de la cabeza
const COLGANTES = [[[-5, 4], [-11, 7], [-16, 5], [-16, 1]], [[7, 5], [12, 7], [15, 4], [13, 1]], [[-4, 6], [-8, 12], [-14, 14], [-17, 11]], [[5, 7], [8, 12], [13, 13], [15, 10]], [[0, 7], [-1, 13], [-5, 17], [-9, 16]], [[3, 7], [4, 13], [7, 17], [10, 16]]];
const CUERPO = { finito: .7, flaco: .86, normal: 1, ancho: 1.24, petiso: 1.12, gordazo: 1.5 };
const GRASA = [[-.45, .22, .2], [.3, .4, .24], [-.1, .66, .2], [.62, .74, .18], [.62, .12, .15], [-.6, .9, .16]];   // manchas de aceite de la remera
const mancho = (u, v) => GRASA.some(([a, b, r]) => (u - a) ** 2 + ((v - b) * 1.3) ** 2 < r * r);

function articula(p, d, L1, L2, lado) {                 // codo o rodilla entre dos puntos
  let dx = d[0] - p[0], dy = d[1] - p[1], D = Math.hypot(dx, dy) || .01; const M = L1 + L2 - .3;
  if (D > M) { dx *= M / D; dy *= M / D; d = [p[0] + dx, p[1] + dy]; D = M; }
  const a = (L1 * L1 - L2 * L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  return [[p[0] + dx * a / D + dy / D * h * lado, p[1] + dy * a / D - dx / D * h * lado], d];
}

function dibujaPersona(A, q, gesto, arma) {
  if (A.sonrie && gesto === 'normal') gesto = 'risa'; const L = new Lienzo(), alto = A.alto || 1, K = CUERPO[A.cuerpo] || 1, k = 1 + (K - 1) * .55;
  const v = q.v || 0, incl = q.l + v, rota = (x, y) => { if (!v) return [x, y]; const g = giro(x, y + 40, v); return [g[0], g[1] - 40]; };   // v: voltereta alrededor de la cintura
  const P = (x, y) => { const g = rota(x, y); return [OX + g[0], OY + g[1]]; }, mas = (p, x, y, a) => { const g = giro(x, y, a); return [p[0] + g[0], p[1] + g[1]]; };
  const pel = P(q.p[0], q.p[1] * alto), cue = mas(pel, 0, -25 * alto, incl), s = q.s || 0;
  const hN = mas(cue, -5 * k + s, 4.5, incl), hL = mas(cue, 5 * k - s, 4.5, incl);
  const piel = tonos(A.piel), c1 = tonos(A.ropa1), c2 = tonos(A.ropa2), pan = tonos(A.pantColor), cal = tonos(A.calz === 'descalzo' ? A.piel : A.calzColor);
  const reflec = A.ropa === 'reflectante', campera = tonos('#2e2c46'), gris = tonos('#bcb9c6'), mangaC = reflec ? campera : A.ropa === 'chaleco' || A.ropa === 'delantal' ? c2 : c1, mg = MANGA[A.ropa] ?? .5, joya = tonos(A.joyaColor || '#f4c842');

  const flor = (u, v) => Math.sin(u * 7 + v * 4) * Math.sin(v * 19 - u * 3) > .42, collar = (u, v) => {      // la cadena, sobre cualquier ropa
    const e = A.cadena; if (!e || e === 'nada') return null; const w = Math.abs(u - .42), z = w - (.36 - v) * .9, dije = e === 'dije' && ((u - .42) / .2) ** 2 + ((v - .42) / .085) ** 2 < 1;
    if (dije) return joya[w < .08 ? 2 : 1]; if (v > .37 || v < 0) return null; if (e === 'perlas') return Math.abs(z) < .1 ? (v * 22 % 2 < 1.3 ? [248, 244, 240] : [190, 182, 200]) : null; return Math.abs(z) < (e === 'gruesa' ? .13 : .065) ? joya[e === 'gruesa' && v * 24 % 2 < 1 ? 0 : 2] : null;
  };
  const brazo = (h, m) => {
    const [co, ma] = articula(h, mas(cue, m[0], m[1], v), 13, 13, -1), t = v => v <= mg ? mangaC : piel;
    const inf = A.ropa === 'inflable', guante = A.abrigo === 'guantes' || A.abrigo === 'ambos', gC = tonos(A.gorroColor), g = A.ropa === 'musculosa' ? .3 : inf ? 1.3 : A.ropa === 'sobretodo' || A.ropa === 'canguro' ? .5 : 0, ma0 = A.cuerpo === 'finito' ? 3 : 3.7, z = A.cuerpo === 'finito' ? .78 : 1;
    L.grupo([tramo(h, co, 4.2 * k * z + g, 3.5 * k * z + g, (u, v) => inf && v * 3 % 1 < .22 ? c1[0] : A.ropa === 'marinera' && v < .9 && (v * 5 & 1) ? c2 : A.ropa === 'hawaiana' && v < .9 && flor(u, v) ? c2 : A.ropa === 'tejido' && v > .55 && v < .8 && ((u + 1) * 3 + v * 10 & 1) ? c2 : reflec && Math.abs(u + .3) < .2 ? [232, 228, 236] : A.ropa === 'futbol' && v > .68 && v < .9 ? (v < .79 ? AMARILLO : AZUL) : t(v / 2)), tramo(co, ma, 3.5 * k * z + g, 2.7 * k * z + g * .7, (u, v) => guante && v > .72 ? (v < .84 ? gC[2] : gC) : inf && v * 3 % 1 < .22 ? c1[0] : A.ropa === 'canguro' && v > .74 ? c2 : reflec && v < .7 && Math.abs(u + .3) < .2 ? [232, 228, 236] : t(.5 + v / 2 * .9)), tramo(ma, mas(ma, 1, 0, 0), ma0 + (guante ? .4 : 0), ma0 + (guante ? .4 : 0), () => guante ? gC : piel)]);
  };
  const pa = alto < 1 ? .5 + alto / 2 : 1;
  const pierna = (off, f) => {
    const cad = mas(pel, off, 0, q.l * .4 + v), [ro, to] = articula(cad, P(f[0] * pa, f[1] * pa - 4), 17 * alto, 17 * alto, 1), a = (f[2] || 0) + v;
    const e = A.pant, bota = ['botas', 'nieve', 'botitas'].includes(A.calz), desde = A.calz === 'botitas' ? .86 : .72, aire = ['alpargatas', 'descalzo', 'ojotas', 'sandalias'].includes(A.calz);
    const r = ((A.patas || 1) < 1 ? q => q.map(v => v * A.patas) : q => q)(e === 'rapero' ? [7, 7.4, 7.6] : e === 'bombacha' ? [6.4, 6.6, 3.6] : e === 'short' || e === 'pollera' ? [5.4, 3.9, 3.1] : e === 'malla' ? [6, 4.1, 3.1] : e === 'calza' ? [5, 3.9, 3.2] : e === 'nieve' ? [6.6, 6.2, 5.8] : e === 'jogging' ? [5.8, 5, 4.2] : e === 'jean' ? [5.5, 4.5, 4.2] : e === 'ancho' || e === 'cargo' ? [5.8, 4.9, 4.7] : [5.4, 4.3, 3.5]);
    const tela = v => e === 'short' ? v < .42 : e === 'malla' ? v < .36 : e === 'calza' ? v < .8 : e === 'pollera' ? false : true;
    const col = v => A.medias && v > .7 ? tonos('#f1ede2') : bota && v > (e === 'cargo' || e === 'nieve' ? .93 : desde) ? (A.calz === 'nieve' && v < desde + .08 ? tonos('#f4eee8') : cal) : tela(v) ? pan : aire || v < .86 ? piel : tonos('#f1ede2');
    const tela2 = (u, v) => !tela(v) || (bota && v > .7) ? null : e === 'jogging' ? (u < -.1 && u > -.55 ? [240, 236, 232] : v > .9 ? pan[0] : null) : e === 'malla' ? (v > .32 ? [240, 236, 232] : flor(u, v * 2) ? [250, 236, 200] : null) : e === 'nieve' ? (v * 7 % 1 < .16 ? pan[0] : null) : e === 'jean' ? (v > .87 ? pan[2] : Math.abs(u + .35) < .14 ? pan[0] : v > .2 && v < .4 && u > 0 ? pan[2] : null) : e === 'calza' ? (Math.abs(u + .3) < .16 ? c2 : null) : null;
    const pie = [mas(to, -1.5, 1, a), mas(to, 6.2, 1.7, a)];
    L.grupo([tramo(cad, ro, r[0] * k, r[1] * k, (u, v) => A.ropa === 'futbol' && v < .8 && Math.abs(u + .1) < .3 ? (u < -.1 ? AMARILLO : AZUL) : e === 'cargo' && u < .35 && v > .4 && v < .95 ? (v < .55 || u > .15 ? pan[0] : pan[2]) : tela2(u, v / 2) || col(v / 2)), tramo(ro, to, r[1] * k, r[2] * k, (u, v) => e === 'rapero' && ((v > .42 && v < .5) || (v > .72 && v < .8)) && u > -.5 ? pan[0] : tela2(u, .5 + v / 2) || col(.5 + v / 2)),
      tramo(pie[0], pie[1], A.calz === 'nieve' ? 3.9 : 3.2, A.calz === 'nieve' ? 3.4 : 2.6, (u, v) => A.calz === 'ojotas' ? (u < -.5 ? cal : v > .45 && v < .72 && u > 0 ? cal[2] : piel) : A.calz === 'sandalias' ? (u < -.5 ? cal[0] : v * 3.4 % 1 < .5 ? cal : piel) : (A.calz === 'zapatillas' || A.calz === 'botitas' || A.calz === 'nieve') && u < -.45 ? [244, 240, 232] : A.calz === 'alpargatas' && u < -.5 ? [214, 184, 124] : cal)]);
  };
  const cuerpo = () => {
    const F = [], e = A.ropa, cinto = [58, 38, 40];
    const pinta = (u, v) => {
      const ca = e !== 'sobretodo' && e !== 'poncho' && collar(u, v); if (ca) return ca; if (v > .93 && e !== 'buzo' && e !== 'poncho' && !reflec && !['canguro', 'inflable', 'tejido', 'sobretodo', 'hawaiana', 'rayito', 'manuel', 'futbol', 'astillas'].includes(e)) return e === 'uniforme' ? (Math.abs(u - .4) < .2 ? [230, 190, 70] : [34, 28, 40]) : e === 'chaleco' ? (Math.abs(u - .4) < .2 ? [220, 220, 226] : cinto) : e === 'rayas' || e === 'remera' || e === 'pulpo' || e === 'musculosa' || e === 'pecho' || e === 'marinera' ? pan : cinto;
      switch (e) {
        case 'camisa': return v < .12 && u > 0 ? c2 : Math.abs(u - .42) < .09 ? c1[0] : c1;
        case 'chaleco': return u > .2 && u < .62 && v < .6 ? (v < .1 ? tonos(A.gorroColor) : c2) : Math.abs(u - .42) < .1 ? c1[0] : c1;
        case 'delantal': return v > .3 ? (u > -.45 ? ((Math.abs(u - .3) + Math.abs(v - .62) < .16 || Math.abs(u - .7) + Math.abs(v - .8) < .1) ? [186, 44, 48] : c1) : c2) : Math.abs(u - .05) < .12 || Math.abs(u - .75) < .1 ? c1 : c2;
        case 'uniforme': return Math.abs(u - .42) < .13 && v < .7 ? [34, 30, 48] : u > -.4 && u < -.05 && v > .22 && v < .36 ? [244, 200, 66] : v < .1 && u > 0 ? c1[2] : c1;
        case 'rayas': return (Math.floor((u + 1) * 3.2) & 1) ? c1 : c2;
        case 'campera': return u > .15 && u < .65 ? c2 : Math.abs(u - .12) < .07 || Math.abs(u - .7) < .07 ? c1[0] : c1;
        case 'musculosa': return v < .14 && Math.abs(u - .3) < .45 ? piel : c1;
        case 'buzo': return v < .1 ? c2 : v > .62 && v < .68 && Math.abs(u - .3) < .45 ? c1[0] : v > .94 ? c2 : c1;
        case 'reflectante': {                            // chaleco de obra abierto, sobre campera oscura y remera, con cadenita
          const w = Math.abs(u - .42); if (w < .3 && v < .34 && Math.abs(w - (.3 - v) * .95) < .07) return [236, 234, 240]; if (w < .1 && v > .3 && v < .4) return [236, 234, 240];
          return w < .27 ? c2 : w < .4 ? (v < .16 ? gris : campera) : (v > .56 && v < .68) || (v > .8 && v < .92) ? gris : c1;
        }
        case 'rayito': {                                 // buzo negro con cadena y estampado
          const w = Math.abs(u - .42); if (v < .36 && Math.abs(w - (.36 - v) * .85) < .08) return [236, 234, 240]; if (w < .16 && v > .33 && v < .46) return w < .07 ? [170, 166, 180] : [246, 244, 250];
          return v > .52 && v < .6 && w < .42 ? [206, 40, 48] : v > .66 && v < .72 && w < .42 && (Math.floor((u + 2) * 7) & 1) ? [240, 238, 244] : c1;
        }
        case 'manuel': {                                 // chomba adentro del pantalon, con el cinto bien arriba
          const w = Math.abs(u - .42); return v > .6 ? pan : v > .48 ? (w < .17 ? (w < .08 ? cinto : [226, 224, 232]) : cinto) : v > 0 && v < .1 && w < .16 ? piel : v > .1 && v < .16 && w < .07 ? [246, 244, 250] : v < .1 && w < .34 ? c1[2] : c1;
        }
        case 'futbol': { const b = v + (u - .4) * .22; return v > .92 ? pan : v > .82 ? AMARILLO : v > 0 && u > -.15 && b > .12 && b < .42 ? (b > .22 && b < .32 ? AMARILLO : AZUL) : c1; }
        case 'pulpo': {                                  // la remera verde con el pulpo estampado
          const w = (u - .4) / .42, z = (v - .2) / .14, rojo = [196, 30, 34];
          if (v > 0 && w * w + z * z < 1) return z > 0 && z < .5 && Math.abs(Math.abs(w) - .4) < .22 ? [250, 214, 70] : rojo; if (v > .3 && v < .52 && Math.abs(w) < 1.35 - (v - .3) && (Math.floor((w + 2) * 2.6) & 1)) return rojo; return c1;
        }
        case 'astillas': return v < .1 && Math.abs(u - .3) < .4 ? piel : v < .16 || v > .95 ? c1 : Math.sin(u * 6 + v * 13) + Math.sin(u * 5 - v * 21) > .35 ? c2 : c1;   // negra con pedazos turquesa
        case 'aceitada': return v < .07 && u > 0 ? c1[0] : mancho(u, v) ? c2 : c1;
        case 'hawaiana': { const w = Math.abs(u - .42); return v < .26 && w < (.26 - v) * 1.1 ? piel : w < .05 ? c1[0] : flor(u, v) ? c2 : Math.sin(u * 8 - v * 21) * Math.sin(u * 5 + v * 9) > .62 ? [250, 240, 206] : c1; }
        case 'pecho': return (Math.abs(v - .32 - Math.abs(u - .42) * .06) < .025 && u > -.2) || (Math.abs(u - .42) < .05 && v > .12 && v < .8) || (Math.abs(v - .55) < .018 && Math.abs(u - .42) < .34) ? piel[0] : piel;
        case 'marinera': return v < .08 && u > 0 ? c2 : Math.floor(v * 11) & 1 ? c2 : c1;
        case 'canguro': { const w = Math.abs(u - .4); return v < .09 ? c1[0] : v < .36 && Math.abs(w - .13) < .05 ? c2 : v > .6 && v < .86 && Math.abs(w - .46) < .05 || (v > .59 && v < .63 && w < .46) ? c1[0] : v > .93 ? c2 : c1; }
        case 'inflable': return v < .1 ? c2 : Math.abs(u - .42) < .07 ? c2 : v * 5.5 % 1 < .17 ? c1[0] : v * 5.5 % 1 < .5 ? c1[2] : c1;
        case 'tejido': { const z = Math.abs((u + 2) * 3 % 1 - .5) * .16; return v < .08 || v > .93 ? c2 : Math.abs(v - .3 - z) < .035 || Math.abs(v - .5 - z) < .035 ? c2 : v > .36 && v < .42 && (u + 2) * 6 % 1 < .5 ? [246, 242, 236] : (u + 2) * 9 % 1 < .25 ? c1[0] : c1; }
        case 'sobretodo': { const w = Math.abs(u - .42), ca = w < .24 && collar(u, v); return ca || (w < .19 && v < .6 ? c2 : w < .3 && v < .5 ? c1[2] : w < .05 ? c1[0] : Math.abs(u - .1) < .07 && (Math.abs(v - .66) < .03 || Math.abs(v - .84) < .03) ? [236, 210, 130] : c1); }
        case 'remera': return Math.abs(v - .4) < .1 ? c2 : c1;
      }
      return c1;
    };
    const pecho = mas(cue, s * .15, 6, incl), an = [9.6 * k * (K > 1.1 ? 1.06 : 1), 7.8 * K];
    F.push(tramo(mas(cue, .8, -2, incl), mas(cue, 1, 3, incl), 3.4, 4, () => piel));
    if (e === 'canguro') F.push(tramo(mas(cue, -5, 1, incl), mas(cue, -1, 3, incl), 4.6, 4.2, () => c1));   // la capucha
    const gr = e === 'inflable' ? 1.4 : e === 'sobretodo' ? .5 : 0; F.push(tramo(pecho, mas(pel, 0, -1.5, incl), an[0] + gr, an[1] + gr * 1.2, pinta));
    if (e === 'sobretodo') F.push(tramo(mas(pel, 0, 0, q.l * .3 + v), mas(pel, -.5, 9 * alto, q.l * .3 + v), 8.2 * k, 9.4 * k, (u, v) => Math.abs(u - .5) < .07 || v > .95 ? c1[0] : c1));
    if (A.pant === 'pollera') F.push(tramo(mas(pel, 0, 0, q.l * .3 + v), mas(pel, 2, 11, q.l * .3 + v), 7.6 * k, 9.4 * k, (u, v) => (Math.floor((u + 1) * 4) & 1) && v > .2 ? pan[0] : pan));
    if (A.panza) {                                       // la panza va adelante y le tira la remera para arriba
      const z = A.panza, B0 = mas(cue, 3.5, 13 * alto, incl), B1 = mas(pel, 4.5 * z, -4 * z, incl);
      F.push(tramo(B0, B1, 12 * z, 13.4 * z, (u, v) => e === 'aceitada' ? (v > .97 ? piel : mancho(u * .9, v * .8 + .1) ? c2 : c1) : Math.abs(v - .5) < .22 ? c2 : c1));
    }
    if (e === 'delantal') F.push(tramo(mas(pel, 3, 0, q.l * .4 + v), mas(pel, 4, 12, q.l * .3 + v), 6.6 * K, 7 * K, () => c1));
    L.grupo(F);
    if (e === 'poncho') L.grupo([tramo(mas(cue, 0, 4, incl), mas(cue, 0, 17, incl), 8.5 * k, 13 * k, (u, v) => { const ca = v < .5 && collar(u, v * .8); if (ca) return ca; const t = Math.floor((u + 1) * 4.5); return v > .92 ? c2 : t === 2 || t === 6 ? c2 : c1; })]);
  };
  const bufanda = () => {
    if (A.abrigo !== 'bufanda' && A.abrigo !== 'ambos') return; const B = tonos(A.gorroColor), raya = (u, v) => (v * 6 & 1) ? B[2] : B, al = Math.sin((q.n?.[1] || 0) * .5) * .12;
    L.grupo([tramo(mas(cue, 4.5, 2, incl), mas(cue, 5.5, 15, incl + al), 2.7, 3, (u, v) => v > .9 ? (u * 5 & 1 ? B[0] : B[2]) : raya(u, v)), tramo(mas(cue, -4, .5, incl), mas(cue, 6, 1.5, incl), 3.7, 3.7, (u, v) => (v * 5 & 1) ? B[2] : B)]);
  };
  const testa = () => {
    bufanda();
    const c = mas(cue, 1.5, -11, q.l * .7 + v), a = q.l * .45 + (q.c || 0) + v, f = colorCabeza(A, gesto), cx = Math.round(c[0]), cy = Math.round(c[1]);
    if (A.cabeza === 'pulpo') COLGANTES.forEach((T, n) => { const o = Math.sin(q.n[1] * 1.7 + n * 2) * 1.6, pt = T.map(([x, y], i) => mas(c, x, y + o * i / 3, a)); L.grupo([0, 1, 2].map(i => tramo(pt[i], pt[i + 1], 2.7 - i * .6, 2.1 - i * .6, (u, v) => (n & 1 ? u : -u) > .25 && v > .25 && v < .75 ? VENTOSA : PULPO))); });
    L.grupo([{ caja: [cx - 17, cy - 17, cx + 17, cy + 15], color(x, y) { const g = giro(x - cx, y - cy, -a); return f(Math.round(g[0]), Math.round(g[1])); } }]);
  };
  let punta = null;                                     // donde termina el caño, para que el fuego salga de ahi
  const empuna = () => {                                // el arma en la mano de adelante; la mano se dibuja encima
    if (!arma || q.olla || q.mic) return; const [, h] = articula(hN, mas(cue, q.n[0], q.n[1], v), 13, 13, -1), a = (q.ar ?? ARMAS[arma].idle) + v;
    const E = (x, y) => mas(h, x + 1, y, a), mano = articula(hL, mas(cue, q.f[0], q.f[1], v), 13, 13, -1)[1]; formasArma(arma, E, q.bomba || 0, q.tira > 0).forEach(f => L.grupo(f)); if (ARMAS[arma].punta) { const t = E(...ARMAS[arma].punta); punta = [t[0] - OX, t[1] - OY]; }
    if (q.tira) { L.grupo([-8, 8].map(x => tramo(E(x, -15), mano, .9, .9, () => tonos('#e0524a')))); L.grupo([tramo(mano, mas(mano, 1, 0, 0), 3, 3, () => tonos('#a8a2b4'))]); }   // la goma estirada hasta la otra mano, con la piedra
  };
  brazo(hL, q.f); pierna(3 * k, q.pf); pierna(-3 * k, q.pn);
  if (q.atras) { brazo(hN, q.n); cuerpo(); testa(); } else { cuerpo(); testa(); empuna(); brazo(hN, q.n); }
  if (q.olla) {                                          // la olla del aceite, en las dos manos
    const h = [cue[0] + (q.n[0] + q.f[0]) / 2 + 5, cue[1] + (q.n[1] + q.f[1]) / 2], a = q.olla - 1, R = (x, y) => mas(h, x, y, a), fe = tonos('#6a7088');
    L.grupo([tramo(R(0, -2), R(0, 5), 9, 7.5, () => fe), tramo(R(-10, -4), R(10, -4), 1.6, 1.6, () => fe[2])]); if (q.olla < 1.5) L.grupo([tramo(R(-6, -6), R(6, -6), 1.6, 1.6, () => tonos('#f0b030'))]);
  }
  if (q.mic) { const h = [cue[0] + q.n[0], cue[1] + q.n[1]]; L.grupo([tramo([h[0] + 1, h[1] + 3], [h[0] - 2, h[1] - 4], 1.4, 1.6, () => [70, 66, 84])]); L.grupo([tramo([h[0] - 3, h[1] - 6], [h[0] - 3.4, h[1] - 7], 2.8, 2.8, () => tonos('#b9b6c6'))]); }
  const c = document.createElement('canvas'); c.width = SW; c.height = SH; c.punta = punta; c.getContext('2d').putImageData(new ImageData(L.px, SW, SH), 0, 0); if (!q.gira) return c;
  const e = document.createElement('canvas'); e.width = SW; e.height = SH; const g = e.getContext('2d'); g.translate(OX * 2, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return e;   // gira: de espaldas, en medio de un giro
}
