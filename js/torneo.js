// Torneos: en la misma PC (dos jugadores que se van turnando) y online (una sala con codigo, hasta ocho).
// Las llaves son igual en los dos: R es una lista de rondas y cada pelea es [jugador, jugador, ganador]. El que queda sin rival en la primera vuelta pasa derecho.
// Las del online las arma el servidor; aca se sortean solo las de la PC. Las dos cuentas tienen que dar lo mismo.
function sorteaLlaves(n) {
  let t = 2; while (t < n) t *= 2; const Q = Array.from({ length: n }, (_, i) => i), mez = L => { for (let i = L.length - 1; i > 0; i--) { const k = Math.random() * (i + 1) | 0; [L[i], L[k]] = [L[k], L[i]]; } return L; }; mez(Q);
  const P = []; for (let m = 0; m < t / 2; m++) P.push(m < t - n ? [Q.pop(), null, null] : [Q.pop(), Q.pop(), null]); mez(P); for (const p of P) if (p[1] === null) p[2] = p[0];
  const R = [P]; for (let k = t / 4; k >= 1; k /= 2) R.push(Array.from({ length: k }, () => [null, null, null])); return pasanLlaves(R);
}
function pasanLlaves(R) { R.forEach((L, r) => L.forEach((p, m) => { if (p[2] !== null && R[r + 1]) R[r + 1][m >> 1][m & 1] = p[2]; })); return R; }
// Armar las peleas a mano: se empieza de un sorteo y se cambian dos de lugar. Los lugares se cuentan de corrido: el 0 y el 1 son la primera pelea. El servidor tiene estas mismas cuentas
function desarma(R) { R.forEach((L, r) => L.forEach(p => { p[2] = null; if (r) p[0] = p[1] = null; })); return R; }
function cruza(R, i, j) {                                 // false si dejaria una pelea sin nadie
  const P = R[0], a = P[i >> 1], b = P[j >> 1]; if (i === j || !a || !b) return false; [a[i & 1], b[j & 1]] = [b[j & 1], a[i & 1]];
  if ([a, b].some(p => p[0] === null && p[1] === null)) { [a[i & 1], b[j & 1]] = [b[j & 1], a[i & 1]]; return false; } for (const p of [a, b]) if (p[0] === null) p.splice(0, 2, p[1], null); return true;
}
function armadas(R) { for (const p of R[0]) if (p[1] === null) p[2] = p[0]; return pasanLlaves(R); }
const proxima = R => { for (let r = 0; r < R.length; r++) for (let m = 0; m < R[r].length; m++) { const p = R[r][m]; if (p[2] === null && p[0] !== null && p[1] !== null) return [r, m]; } return null; };
const campeonDe = R => R[R.length - 1][0][2];
const nomRonda = (R, r) => ['LA FINAL', 'SEMIFINAL', 'CUARTOS DE FINAL'][R.length - 1 - r];
function dibujaLlave(R, J, ahora, yo = -1, y0 = 25, alto = 118, toca = null) {
  const w = 112, paso = 124, x0 = (W - R.length * paso + 12) / 2 | 0, cy = (r, m) => r ? (cy(r - 1, m * 2) + cy(r - 1, m * 2 + 1)) / 2 : y0 + alto * (m + .5) / R[0].length;
  R.forEach((L, r) => L.forEach((p, m) => {
    const x = x0 + r * paso, y = Math.round(cy(r, m)) - 11, on = ahora.some(q => q[0] === r && q[1] === m);
    if (R[r + 1]) { const z = Math.round(cy(r + 1, m >> 1)), a = y + 11; G.fillStyle = p[2] !== null ? '#ffd23f' : '#8a7a98'; G.fillRect(x + w, a, 6, 1); G.fillRect(x + w + 6, Math.min(a, z), 1, Math.abs(z - a) + 1); G.fillRect(x + w + 6, z, 6, 1); }
    panel(x, y, w, 22, '#33234a', on ? (tic & 16 ? '#ffffff' : '#ffd23f') : '#8a7a98');
    [0, 1].forEach(k => {
      const i = p[k], gano = i !== null && p[2] === i, solo = !r && p[1] === null, yy = y + k * 11; if (on) { G.fillStyle = '#c9343a'; G.fillRect(x, yy, w, 11); } else if (gano) { G.fillStyle = '#2f8f5b'; G.fillRect(x, yy, w, 11); }
      const s = i !== null ? (J[i]?.nombre || 'Jugador ' + (i + 1)) : solo && k ? 'Pasa derecho' : '...'; letra(G, s, x + 5, yy - 1, { b: null, c: i === null ? '#a894bc' : i === yo ? '#8fe6ff' : p[2] !== null && !gano ? '#9a8aac' : '#ffffff' });
      if (i !== null && p[2] !== null && !gano) { G.fillStyle = '#ff6a4a'; G.fillRect(x + 4, yy + 6, ancho(s), 1); }
    }); G.fillStyle = '#16101e'; G.fillRect(x, y + 11, w, 1); if (on && toca) zona(x - 2, y - 2, w + 4, 26, () => toca(r, m));
    if (r === R.length - 1 && p[2] !== null) corona(x + w / 2, y - 4);
  }));
}

/* ---------- en la misma PC ---------- */
// Los lugares que no ocupan personas los llena la maquina (maq); esas peleas se pueden mirar o saltear.
// reto: { tipo: 'torneo', J: [{ id, nombre, deFabrica, k, a, maq }], turno, R, toca }
const Torneo = {
  arma() { const n = Reglas.cupo, g = Reglas.gente; reto = { tipo: 'torneo', turno: 0, vuelve: false, R: null, J: Array.from({ length: n }, (_, i) => ({ id: 'jug' + (i + 1), deFabrica: 'JUGADOR ' + (i + 1), nombre: memoria.apodos['jug' + (i + 1)] || 'JUGADOR ' + (i + 1), k: -1, a: PERSONAJES[0].a, maq: i >= g })) }; va(pElige); },
  opciones() { reto = null; va(pClima, Reto.mapa(-1), () => this.arma(), () => va(pDos), { filas: Reglas.TORNEO, titulo: 'TORNEO', listo: 'SEGUIR' }); },
  elegido(i) { const r = reto, q = r.J[r.turno]; q.k = i; q.a = aspectoDe(PERSONAJES[i]); if (q.maq) q.nombre = PERSONAJES[i].nombre; if (r.vuelve) { r.vuelve = false; va(pAnota); } else if (r.turno === this.gente - 1) { this.llena(); va(pAnota); } else { r.turno++; va(pElige); } },
  get gente() { return reto.J.filter(q => !q.maq).length; },
  llena() {                                               // la maquina usa primero los peleadores que no eligio nadie
    const M = reto.J.filter(q => q.maq), usados = reto.J.filter(q => !q.maq).map(q => q.k); for (const q of M) { q.k = sortea(LISTOS, usados) ?? sortea(LISTOS, []); usados.push(q.k); q.a = aspectoDe(PERSONAJES[q.k]); q.nombre = PERSONAJES[q.k].nombre; }
  },
  orden(p) { return reto.J[p[0]].maq && !reto.J[p[1]].maq ? [p[1], p[0]] : [p[0], p[1]]; },   // contra la maquina, la persona va siempre a la izquierda
  mudo(f) { const s = Sonido.suena; Sonido.suena = () => { }; try { f(); } finally { Sonido.suena = s; } },
  saltea(j = this.pelea()) { this.mudo(() => { for (let i = 0; i < 90000 && !j.termino; i++) j.paso([VACIO, VACIO]); }); this.termina(j); },
  atras() { const r = reto; if (r.vuelve) { r.vuelve = false; va(pAnota); } else if (r.turno) { r.turno--; va(pElige); } else this.opciones(); },
  sortea() { reto.R = sorteaLlaves(reto.J.length); reto.mapa = -1; reto.ultimo = ''; if (Reglas.get('cruces')) { desarma(reto.R); va(pCruces); } else va(pLlave); },
  pelea() {
    const r = reto, [x, y] = proxima(r.R), p = r.R[x][y], O = this.orden(p), [a, b] = O.map(i => r.J[i]); r.toca = [x, y]; r.lados = O; r.mapa = mapaN = Reto.mapa(r.mapa); modo = a.maq || b.maq ? 1 : 2;
    const B = JSON.stringify(a.a) === JSON.stringify(b.a) ? aspectoAlterno(b.a) : b.a, de = (q, asp, lado) => new Peleador({ ...PERSONAJES[q.k], nombre: q.nombre }, asp, lado, !!q.maq); return new Pelea(MAPAS[mapaN], de(a, a.a, 0), de(b, B, 1), { ...Reto.reglas(), rotulo: nomRonda(r.R, x) });
  },
  termina(j) {
    const r = reto, [x, y] = r.toca, p = r.R[x][y], [a, b] = j.P; p[2] = r.lados[a.ganados > b.ganados ? 0 : 1]; pasanLlaves(r.R); const g = r.J[p[2]]; r.ultimo = 'Ganó ' + g.nombre;
    if (campeonDe(r.R) === null) va(pLlave, true); else va(pCampeon, { a: g.a, titulo: g.nombre + ' ganó el torneo', sale: () => va(pLlave) }); return true;
  },
  conQue(i, q) { if (q.maq) return 'La máquina'; const T = memoria.teclas[i], m = ['izq', 'der', 'arr', 'aba'].map(k => T[k]); return 'Mueve con ' + (m.every(c => c.startsWith('Arrow')) ? 'las flechas' : [T.arr, T.izq, T.aba, T.der].map(nomTecla).join(' ')); },
};
const pDos = {
  i: 0, L: [['PELEA', 'Uno contra uno. Gana el que se lleva dos rounds.'], ['TORNEO', 'De 3 a 8 jugadores: se turnan y el juego avisa a quién le toca.']],
  entra() { reto = null; Sonido.tema = 'menu'; }, hace(i) { this.i = i; Sonido.suena('acepta'); modo = 2; if (i) Torneo.opciones(); else va(pElige); },
  paso(n) { MAPAS[pTitulo.m].paso(); if (n.arr || n.aba) { this.i = 1 - this.i; Sonido.suena('mueve'); } if (n.ok) this.hace(this.i); else if (n.no) { Sonido.suena('vuelve'); va(pTitulo); } },
  dibuja() {
    MAPAS[pTitulo.m].dibuja(G); oscuro(.5); letra(G, 'DOS JUGADORES', W / 2, 16, { f: 'g', z: 2, al: .5, c: '#ffd23f' });
    this.L.forEach(([s, d], i) => { const y = 66 + i * 54, on = i === this.i; panel(36, y, W - 72, 42, on ? '#c9343a' : '#33234a', on ? '#ffd23f' : '#8a7a98'); letra(G, s, 48, y + 8, { f: 'g', c: on ? '#ffffff' : '#ffd23f' }); letra(G, d, 48, y + 23, { b: null }); zona(34, y - 4, W - 68, 52, () => this.hace(i)); });
    volver(() => va(pTitulo)); pie('Flechas para moverte · Enter para elegir · Esc volver', 'Tocá para elegir');
  }
};
const pAnota = {                                          // los anotados: se puede cambiar el nombre o el peleador antes de sortear
  entra() { this.i = reto.J.length; Sonido.tema = 'menu'; },
  nombre(i) { const q = reto.J[i]; if (q.maq) return this.peleador(i); Sonido.suena('acepta'); va(pNombre, q, () => { va(pAnota); this.i = i; }); },   // queda guardado para la proxima
  peleador(i) { Sonido.suena('acepta'); reto.turno = i; reto.vuelve = true; va(pElige); },
  atras() { Sonido.suena('vuelve'); reto.turno = Torneo.gente - 1; va(pElige); }, listo() { Sonido.suena('agarra'); Torneo.sortea(); },
  paso(n) { MAPAS[mapaN].paso(); const N = reto.J.length; if (n.arr || n.aba) { this.i = vuelta(this.i, n.aba ? 1 : -1, N + 1); Sonido.suena('mueve'); } if (n.ok) { if (this.i < N) this.nombre(this.i); else this.listo(); } else if (n.extra && this.i < N) this.peleador(this.i); else if (n.no) this.atras(); },
  dibuja() {
    MAPAS[mapaN].dibuja(G); oscuro(.55); letra(G, 'LOS ANOTADOS', W / 2, 8, { f: 'g', al: .5, c: '#ffd23f' });
    reto.J.forEach((q, i) => {
      const x = 10 + (i & 1) * 184, y = 28 + (i >> 1) * 37, on = i === this.i; panel(x, y, 180, 32, on ? '#c9343a' : '#33234a', on ? '#ffd23f' : '#8a7a98'); G.fillStyle = '#8fb8d8'; G.fillRect(x + 2, y + 2, 28, 28); carita(q.a, x + 2, y + 2, 28, 28);
      letra(G, q.nombre, x + 36, y + 3, { b: null }); letra(G, q.maq ? 'La máquina' : PERSONAJES[q.k].nombre, x + 36, y + 16, { b: null, c: q.maq ? '#8fe6ff' : '#d9cbe6' }); zona(x, y, 128, 34, () => this.nombre(i)); panel(x + 130, y + 9, 46, 12, '#3f68b8', '#8a7a98'); letra(G, 'Cambiar', x + 153, y + 9, { al: .5, b: null }); zona(x + 128, y, 54, 34, () => this.peleador(i));
    });
    boton(Reglas.get('cruces') ? 'ARMAR LAS PELEAS' : 'SORTEAR LAS PELEAS', W / 2 - 80, 181, 160, this.i === reto.J.length, () => this.listo(), 15); volver(() => this.atras()); pie(`En un jugador: Enter cambia el nombre · ${nomTecla(memoria.teclas[0].patada)} cambia el peleador`, 'Tocá un nombre para cambiarlo');
  }
};
const pCruces = {                                         // quien va con quien: se toca uno y despues el otro, y cambian de lugar. Online lo maneja el que creo el torneo y los demas lo van viendo
  entra(red) { this.red = !!red; this.i = 0; this.toma = -1; this.mal = 0; Sonido.tema = 'menu'; },
  get R() { return this.red ? Red.torneo.R : reto.R; }, get J() { return this.red ? Red.torneo.J : reto.J; }, get n() { return this.R[0].length * 2; },
  toca(s) {
    this.i = s; if (this.toma < 0) { if (this.R[0][s >> 1][s & 1] === null) { Sonido.suena('cubre'); return; } this.toma = s; Sonido.suena('mueve'); return; } const a = this.toma; this.toma = -1; if (a === s) { Sonido.suena('vuelve'); return; }
    if (!cruza(this.red ? this.R.map(L => L.map(p => [...p])) : this.R, a, s)) { this.mal = 130; Sonido.suena('cubre'); return; } Sonido.suena('agarra'); if (this.red) Red.emite('tcruza', [a, s]);
  },
  sortea() { this.i = this.n; this.toma = -1; Sonido.suena('mueve'); if (this.red) Red.emite('tsortea'); else reto.R = desarma(sorteaLlaves(reto.J.length)); },
  listo() { Sonido.suena('acepta'); if (this.red) Red.emite('tlarga'); else { armadas(reto.R); va(pLlave); } },
  sale() { if (this.red) Red.sale(); else { Sonido.suena('vuelve'); va(pAnota); } },
  paso(n) {
    MAPAS[this.red ? pTitulo.m : mapaN].paso(); if (this.mal) this.mal--; if (this.red && !pTorneo.armo) return va(pTorneo); const N = this.n;
    if (n.arr || n.aba) { this.i = vuelta(this.i, n.aba ? 1 : -1, N + 2); Sonido.suena('mueve'); } else if (n.izq || n.der) { this.i = this.i < N ? (this.i + N / 2) % N : N + (N + 1 - this.i); Sonido.suena('mueve'); }
    if (n.ok) { if (this.i < N) this.toca(this.i); else if (this.i === N) this.sortea(); else this.listo(); } else if (n.no) { if (this.toma >= 0) { this.toma = -1; Sonido.suena('vuelve'); } else this.sale(); }
  },
  dibuja() {
    MAPAS[this.red ? pTitulo.m : mapaN].dibuja(G); oscuro(.6); volver(() => this.sale()); if (this.red && !Red.torneo?.R) return; const P = this.R[0], m2 = P.length / 2, alto = 74; letra(G, 'QUIÉN VA CON QUIÉN', W / 2 + 10, 8, { f: 'g', al: .5, c: '#ffd23f' });
    P.forEach((p, m) => {
      const x = m < m2 ? 10 : 198, y = (m2 === 1 ? 50 : 27) + m % m2 * alto; panel(x, y, 176, 66, '#2a1d3e', '#8a7a98'); letra(G, 'Pelea ' + (m + 1), x + 88, y, { al: .5, b: null, c: '#ffd23f' });
      for (const k of [0, 1]) {
        const s = m * 2 + k, j = p[k], q = this.J[j], yy = y + 14 + k * 26, toma = s === this.toma, on = s === this.i; panel(x + 4, yy, 168, 22, toma ? '#2f8f5b' : on ? '#c9343a' : j === null ? '#221833' : '#3f3258', toma ? (tic & 16 ? '#ffffff' : '#8fe08a') : on ? '#ffd23f' : '#5a4a78'); zona(x + 2, yy - 2, 172, 26, () => this.toca(s));
        if (!q) { letra(G, 'Nadie: pasa derecho', x + 32, yy + 5, { b: null, c: '#a894bc' }); continue; } G.fillStyle = '#8fb8d8'; G.fillRect(x + 5, yy + 1, 22, 20); carita(q.a || limpia(q).aspecto, x + 5, yy + 1, 22, 20);
        letra(G, q.nombre || 'Jugador ' + (j + 1), x + 32, yy + 5, { b: null, c: this.red && j === Red.torneo.yo ? '#8fe6ff' : '#ffffff' }); if (q.maq || q.fuera) letra(G, q.maq ? 'Máquina' : 'Se fue', x + 167, yy + 5, { al: 1, b: null, c: q.maq ? '#8fe6ff' : '#ff8a6a' });
      }
    });
    boton('SORTEAR', 62, 181, 100, this.i === this.n, () => this.sortea(), 15); boton('EMPEZAR', W - 162, 181, 100, this.i === this.n + 1, () => this.listo(), 15);
    pie(...(this.mal ? ['No puede quedar una pelea vacía', 'No puede quedar una pelea vacía'] : this.toma >= 0 ? ['Ahora elegí con quién cambia de lugar · Esc: soltar', 'Ahora tocá con quién cambia de lugar'] : ['Enter: elegir uno y después el otro, y cambian de lugar', 'Tocá uno y después el otro: cambian de lugar']));
  }
};
const pLlave = {                                          // el cuadro del torneo, con quien juega ahora
  entra(vino) { modo = 2; this.i = 0; this.t = vino ? 0 : 99; Sonido.tema = 'menu'; if (vino) Sonido.suena('gana'); }, get fin() { return campeonDe(reto.R) !== null; }, get solas() { const k = proxima(reto.R); return !!k && reto.R[k[0]][k[1]].slice(0, 2).every(i => reto.J[i].maq); },
  saltea() { Sonido.suena('acepta'); Torneo.saltea(); },
  sigue() { Sonido.suena('acepta'); if (this.fin) Torneo.sortea(); else va(pPelea); }, sale() { Sonido.suena('vuelve'); va(this.fin ? pTitulo : pAnota); },
  paso(n) { this.t++; MAPAS[mapaN].paso(); const S = this.solas; if (S && (n.izq || n.der)) { this.i = 1 - this.i; Sonido.suena('mueve'); } if (n.ok && this.t > 20) { if (S && this.i) this.saltea(); else this.sigue(); } else if (n.no) this.sale(); },
  dibuja() {
    const r = reto, k = proxima(r.R), D = (q, x, d) => { G.fillStyle = '#8fb8d8'; panel(x, 153, 36, 42, '#8fb8d8', '#ffd23f'); carita(q.a, x, 153, 36, 42); };
    MAPAS[mapaN].dibuja(G); oscuro(.6); letra(G, k ? nomRonda(r.R, k[0]) : 'EL TORNEO', W / 2, 7, { f: 'g', al: .5, c: '#ffd23f' }); if (r.ultimo) letra(G, r.ultimo, W - 8, 5, { al: 1, c: '#8fe08a' }); dibujaLlave(r.R, r.J, k ? [k] : []);
    panel(6, 149, W - 12, 50, '#2a1d3e', '#ffd23f');
    if (k) {
      const S = this.solas, [a, b] = Torneo.orden(r.R[k[0]][k[1]]).map(i => r.J[i]); D(a, 10); D(b, W - 46); letra(G, S ? 'JUEGAN' : 'LE TOCA A', W / 2, 153, { f: 'g', al: .5, c: tic & 16 ? '#ffffff' : '#ffd23f' });
      letra(G, a.nombre, 54, 163, { c: '#8fe6ff' }); letra(G, b.nombre, W - 54, 163, { al: 1, c: '#ffb08a' }); letra(G, 'VS', W / 2, 167, { f: 'g', al: .5 }); letra(G, Torneo.conQue(0, a), 54, 151, { b: null, c: '#c9b8dc' }); letra(G, Torneo.conQue(1, b), W - 54, 151, { al: 1, b: null, c: '#c9b8dc' }); if (S) { boton('MIRAR', W / 2 - 92, 181, 88, !this.i, () => this.sigue(), 14); boton('SALTEAR', W / 2 + 4, 181, 88, !!this.i, () => this.saltea(), 14); } else boton('¡A PELEAR!', W / 2 - 50, 181, 100, true, () => this.sigue(), 14);
    } else { const q = r.J[campeonDe(r.R)]; D(q, 10); letra(G, '¡' + q.nombre + ' ES EL CAMPEÓN!', W / 2, 158, { f: 'g', al: .5, c: '#ffd23f' }); boton('OTRO TORNEO', W / 2 - 60, 178, 120, true, () => this.sigue(), 15); }
    volver(() => this.sale()); pie(this.solas ? 'Costados: mirar o saltear · Enter: elegir · Esc: los anotados' : k ? 'Enter: a pelear · Esc: los anotados' : 'Enter: otro con los mismos · Esc: menú', 'Tocá el botón para seguir');
  }
};

/* ---------- online ---------- */
const pTorneo = {                                         // la sala de espera y, cuando arranca, el cuadro
  i: 0, entra() { Sonido.tema = 'menu'; this.t = 0; },
  k: 0, get armo() { const T = Red.torneo; return !!T?.armando && T.jefe === T.yo; },   // me toca armar las peleas
  get yo() { return Red.torneo.J[Red.torneo.yo]; },
  get L() { const T = Red.torneo, n = T.J.filter(q => q.id && q.hay).length, falta = T.yo === 0 && T.J.length < T.gente && n > 0; return T.R || T.yo < 0 ? [] : ['peleador', 'nombre', ...(falta && n + T.cupo - T.gente > 1 ? ['ya'] : []), ...(falta && this.yo.id ? ['ia'] : [])]; },   // ia: los lugares que faltan los llena la maquina
  get mirables() { const T = Red.torneo; if (!T.R || T.campeon !== null || (T.yo >= 0 && T.ahora.some(([r, m]) => T.R[r][m].slice(0, 2).includes(T.yo)))) return []; return T.ahora; },
  mira(r, m) { if (!this.mirables.some(q => q[0] === r && q[1] === m)) return; Sonido.suena('acepta'); this.k = this.mirables.findIndex(q => q[0] === r && q[1] === m); Red.miraPelea(r, m); },
  otra(d) { const n = this.mirables.length; if (n > 1) { this.k = vuelta(Math.min(this.k, n - 1), d, n); Sonido.suena('mueve'); } },
  hace(k) { Sonido.suena('acepta'); if (k === 'peleador') va(pElige); else if (k === 'nombre') Red.bautiza(() => { if (this.yo?.id) Red.ficha(); else va(pTorneo); }); else Red.emite('tempieza', k === 'ia' ? 1 : 0); },
  paso(n) { MAPAS[pTitulo.m].paso(); this.t++; if (this.armo) return va(pCruces, true); const L = this.L; if (this.i >= L.length) this.i = 0; if (L.length && (n.arr || n.aba)) { this.i = vuelta(this.i, n.aba ? 1 : -1, L.length); Sonido.suena('mueve'); } const Q = this.mirables; if (Q.length && (n.izq || n.der)) this.otra(n.der ? 1 : -1); if (n.ok && L.length) this.hace(L[this.i]); else if (n.ok && Q.length) this.mira(...Q[Math.min(this.k, Q.length - 1)]); else if (n.no) Red.sale(); },
  dice(T) {                                               // que le pasa a uno ahora
    if (T.armando) return [(T.J[T.jefe]?.nombre || 'EL DUEÑO') + ' ARMA LAS PELEAS', 'Todavía pueden cambiar']; 
    if (T.campeon !== null) return T.campeon === T.yo ? ['¡SOS EL CAMPEÓN!', 'Ganaste el torneo'] : ['GANÓ ' + (T.J[T.campeon]?.nombre || ''), 'Terminó el torneo'];
    const q = T.ahora.find(([r, m]) => T.R[r][m].slice(0, 2).includes(T.yo)); if (q) { const p = T.R[q[0]][q[1]], el = p[0] === T.yo ? p[1] : p[0]; return ['TE TOCA CONTRA ' + T.J[el].nombre, nomRonda(T.R, q[0]).toLowerCase().replace(/^./, c => c.toUpperCase()) + ': arranca en un momento']; }
    if (T.yo < 0) return ['MIRANDO EL TORNEO', 'Elegí qué pelea querés ver'];
    const perdi = T.R.some(L => L.some(p => p[2] !== null && p[2] !== T.yo && (p[0] === T.yo || p[1] === T.yo))); return perdi ? ['QUEDASTE AFUERA', 'Podés quedarte a ver quién gana'] : ['ESPERANDO TU PELEA', 'Están jugando los demás'];
  },
  dibuja() {
    const T = Red.torneo, puntos = '.'.repeat(1 + (tic >> 5) % 3), L = { f: 'g', al: .5 }; MAPAS[pTitulo.m].dibuja(G); oscuro(.58); volver(() => Red.sale()); if (!T) return;
    letra(G, 'EL TORNEO', W / 2, 7, { ...L, c: '#ffd23f' });
    if (T.R) {
      const [a, b] = this.dice(T), Q = this.mirables, n = Q.length; dibujaLlave(T.R, T.J, T.ahora, T.yo, 25, 118, n ? (r, m) => this.mira(r, m) : null); panel(30, 150, W - 60, 47, '#2a1d3e', '#ffd23f'); letra(G, a, W / 2, n ? 154 : 160, { ...L, c: tic & 16 ? '#ffffff' : '#ffd23f' }); letra(G, Red.viva ? b + (T.campeon === null ? puntos : '') : 'Reconectando' + puntos, W / 2, n ? 164 : 176, { al: .5, b: null });
      if (n) {
        const [r, m] = Q[Math.min(this.k, n - 1)], [x, y] = T.R[r][m].map(i => T.J[i]?.nombre), va2 = Red.quiero === r + '-' + m; panel(W / 2 - 112, 180, 224, 13, va2 ? '#2f8f5b' : '#c9343a', '#ffd23f'); letra(G, (va2 ? 'Ya arranca: ' : 'Mirar ') + x + ' contra ' + y, W / 2, 180, { al: .5, b: null }); zona(W / 2 - 112, 176, 224, 22, () => this.mira(r, m));
        if (n > 1) { boton('<', 38, 180, 26, false, () => this.otra(-1)); boton('>', W - 64, 180, 26, false, () => this.otra(1)); }
      }
      return pie((n > 1 ? 'Costados: otra pelea · ' : '') + (n ? 'Enter: mirar · ' : '') + 'Esc para salir del torneo', n ? 'Tocá una pelea en rojo para mirarla' : 'Volver sale del torneo');
    }
    panel(10, 28, 128, 62, '#1e1430', '#ffd23f'); letra(G, 'Pasales este código', 74, 30, { al: .5, b: null }); letra(G, Red.sala || '', 75, 48, { ...L, z: 3, b: null, c: '#8fe6ff' }); letra(G, `${T.J.length} de ${T.gente} persona${T.gente === 1 ? '' : 's'}`, 74, 75, { al: .5, b: null, c: '#ffd23f' });
    const dicho = { peleador: this.yo?.id ? 'OTRO PELEADOR' : 'ELEGIR PELEADOR', nombre: 'CAMBIAR NOMBRE', ya: 'EMPEZAR YA', ia: 'LLENAR CON IA' }; this.L.forEach((k, i) => boton(dicho[k], 10, 102 + i * 24, 128, i === this.i, () => { this.i = i; this.hace(k); }, 17));
    for (let i = 0; i < T.cupo; i++) {
      const q = T.J[i], y = 27 + i * 20; panel(152, y, 222, 16, q ? (i === T.yo ? '#3f4f8a' : '#33234a') : '#221833', i === T.yo ? '#8fe6ff' : '#8a7a98'); if (!q) { letra(G, i < T.gente ? 'Lugar libre' : 'La máquina', 180, y + 2, { b: null, c: i < T.gente ? '#8a7a98' : '#8fe6ff' }); continue; }
      if (q.aspecto) { G.fillStyle = '#8fb8d8'; G.fillRect(154, y + 1, 18, 14); carita(limpia(q).aspecto, 154, y + 1, 18, 14); } letra(G, nomLimpio(q.nombre) || 'Jugador ' + (i + 1), 180, y + 2, { b: null }); letra(G, !q.hay ? 'Se le cortó' : q.id ? 'Listo' : 'Eligiendo' + puntos, 366, y + 2, { al: 1, b: null, c: !q.hay ? '#ff8a6a' : q.id ? '#8fe08a' : '#ffd23f' });
    }
    pie(Red.viva ? (T.yo < 0 ? 'Mirando: esperá a que arranque' : this.yo?.id ? 'Arranca solo cuando estén todos listos' : 'Elegí tu peleador · Arranca cuando estén todos') + ' · Esc salir' : 'Reconectando' + puntos, 'Arranca solo cuando estén todos listos');
  }
};
