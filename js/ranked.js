// Menu online, busqueda de rival, ranked, ranking, perfil e historial. Los numeros vienen del servidor: aca solo se muestran.
const enRed = () => [pOnline, pRed, pBusca, pRanking, pPerfil, pHistorial, pResultado, pCuenta].includes(P);
const Ranked = {
  eligiendo: false, en: false, pidiendo: false, duelo: null, fin: null, res: null,   // en: el servidor ya me tiene en la cola; fin: quien gano, segun el servidor; res: el ELO, que llega cuando quedo guardado
  entra() { Cuenta.pide(() => { this.eligiendo = true; va(pElige); }); },
  elegido(i) { elegidos[0] = i; this.eligiendo = false; va(pBusca, 'ranked'); }, seArrepiente() { this.eligiendo = false; va(pRed); },
  async pide(modoB) {                                    // entra en la cola
    if (this.pidiendo || this.en || !Red.viva || (modoB === 'ranked' && !Cuenta.estado)) return; this.pidiendo = true; const p = PERSONAJES[elegidos[0]], r = await Cuenta.servidor('cola', { modo: modoB, clave: Red.clave, version: VERSION_RED, id: p.id, aspecto: aspectoDe(p) }); this.pidiendo = false;
    if (P !== pBusca || pBusca.modo !== modoB) { if (r.ok && P !== pVersus && !Red.sala) Red.emite('nocola'); return; } if (r.mal) { Sonido.suena('cubre'); pBusca.m = r.mal; } else { this.en = true; pBusca.r = r; }
  },
  escucha(s) {
    s.on('cuenta', d => Cuenta.llega(d)); s.on('disconnect', () => { this.en = false; Cuenta.estado = null; }); s.on('connect_error', e => { if (e.message === 'sesion' && !this.reintento) { this.reintento = 1; Cuenta.forzar = true; setTimeout(() => s.connect(), 500); } else if (e.message === 'sesion') { memoria.sesion = 0; setTimeout(() => s.connect(), 500); } });
    s.on('connect', () => { this.reintento = 0; });
    s.on('emparejado', d => { this.en = false; Red.turno = null; Red.sala = d.codigo; Red.n = 0; Red.yo = d.yo; Red.hay = true; Red.mira = false; Sonido.suena('campana'); avisa(d.rival ? '¡Rival encontrado: ' + nomLimpio(d.rival) + '!' : '¡Rival encontrado!'); va(pElige); });
    s.on('encontrado', d => { this.en = false; Red.turno = null; Red.sala = d.codigo; Red.n = 0; Red.yo = d.yo; Red.mira = false; this.duelo = d; this.fin = this.res = null; va(pVersus); });
    s.on('cancelado', m => { this.en = false; if (P !== pVersus && P !== pBusca) return; const modoB = P === pBusca ? P.modo : 'ranked'; Red.olvida(); va(pBusca, modoB); if (m) avisa(m); });
    s.on('rfin', d => { this.fin = d; this.res = null; Red.sala = null; const p = Red.partida, t0 = performance.now(), ya = d.motivo === 'abandono' || d.motivo === 'desconexion'; const ve = () => { if (P === pResultado || (P !== pPelea && P !== pVersus)) return; if (ya || !p || p.j.termino || performance.now() - t0 > 4000) setTimeout(() => { if (P === pPelea) this.muestra(); }, p?.j.termino ? 1800 : 300); else setTimeout(ve, 100); }; ve(); });
    s.on('resultado', d => { this.res = d; if (d.perfil) Cuenta.perfil = d.perfil; pRanking.t = pHistorial.t = 0; if (P === pResultado) pResultado.llega(); });
    s.on('anulada', m => { Red.olvida(); Sonido.suena('cubre'); va(pRed, m || 'Se cortó la pelea. No cuenta'); });
  },
  muestra() { Red.olvida(); va(pResultado); },
  async retoma() { const r = await Cuenta.servidor('retoma', { clave: Red.clave }); if (r.mal || !r.codigo || Red.sala) return; Red.sala = r.codigo; Red.n = 0; Red.yo = r.yo; Red.mira = false; this.duelo = null; this.fin = this.res = null; avisa('Volvés a tu ranked'); },   // se recargo la pagina en medio de una pelea
};

/* insignias: un escudo con el dibujo de cada rango */
const MARCAS = { bronce: ['.......', '...#...', '..###..', '.##.##.', '.#...#.', '.......', '.......'], plata: ['...#...', '..###..', '.##.##.', '.#.#.#.', '..###..', '.##.##.', '.#...#.'], oro: ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'], platino: ['...#...', '..###..', '..#.#..', '.##.##.', '..#.#..', '..###..', '...#...'], diamante: ['.#####.', '##.#.##', '#######', '.##.##.', '..###..', '...#...', '.......'], maestro: ['#..#..#', '##.#.##', '#######', '#######', '.#####.', '.......', '.#####.'], granmaestro: ['#.###.#', '#######', '#.#.#.#', '#######', '.##.##.', '..###..', '...#...'], leyenda: ['...#...', '#..#..#', '.#####.', '##.#.##', '.#####.', '#..#..#', '...#...'] };
function insignia(g, x, y, elo, z = 1) {                 // 15 x 17
  const { r, i } = rangoDe(elo), [os, me, cl] = r.c, c = (a, b, w, h, k) => { g.fillStyle = k; g.fillRect(x + a * z, y + b * z, w * z, h * z); };
  const fila = b => b < 11 ? [0, 15] : [b - 10, 15 - (b - 10) * 2]; for (let b = 0; b < 17; b++) { const [a, w] = fila(b); if (w > 0) c(a, b, w, 1, '#16101e'); } for (let b = 1; b < 16; b++) { const [a, w] = fila(b); if (w > 2) { c(a + 1, b, w - 2, 1, b < 2 ? cl : me); c(a + 1, b, 1, 1, cl); c(a + w - 2, b, 1, 1, os); } } if (i > 5) for (const a of [-2, 15]) c(a, 2, 2, 5, me);
  MARCAS[r.id].forEach((s, b) => [...s].forEach((h, a) => { if (h === '#') { c(a + 4, b + 4, 1, 1, '#16101e'); c(a + 4, b + 3, 1, 1, cl); } }));
}
const retratoDe = (id, x, y, w, h, borde = '#8a7a98') => { const q = PERSONAJES.find(p => p.id === id) || PERSONAJES[0], a = aspectoDe(q); panel(x, y, w, h, '#5a4a78', borde); G.save(); G.beginPath(); G.rect(x, y, w, h); G.clip(); muneco(a, x + Math.round(w / 2) - 2, y + 92 - Math.round(petiso(a) * 58), 1, 'posa', 0); G.restore(); };
const fondoRed = (k = .58) => { MAPAS[pTitulo.m].dibuja(G); oscuro(k); }, puntitos = () => '.'.repeat(1 + (tic >> 5) % 3), signo = n => (n > 0 ? '+' : n < 0 ? '-' : '') + Math.abs(n);
function barraRango(elo, x, y, w) {                       // cuanto falta para el rango que sigue
  const { r, s, va: v, falta } = rangoDe(elo); G.fillStyle = '#16101e'; G.fillRect(x - 1, y - 1, w + 2, 8); G.fillStyle = '#1e1430'; G.fillRect(x, y, w, 6); G.fillStyle = r.c[1]; G.fillRect(x, y, Math.round(w * v), 6); G.fillStyle = r.c[2]; G.fillRect(x, y, Math.round(w * v), 2);
  letra(G, s ? `Faltan ${falta} para ${s.nombre}` : 'El rango más alto', x + w / 2, y + 7, { al: .5, b: null, c: '#d9cbe6' });
}
const pingRed = () => { const m = Red.ms, c = !Red.viva ? '#ff6a4a' : m < 130 ? '#8fe08a' : m < 220 ? '#ffd23f' : '#ff6a4a'; [3, 5, 7].forEach((h, i) => { G.fillStyle = Red.viva && (i === 0 || m < [0, 220, 130][i]) ? c : '#5a4a78'; G.fillRect(W - 46 + i * 3, 15 - h, 2, h); }); letra(G, Red.viva ? m + ' ms' : 'sin red', W - 35, 5, { b: null, c }); };

/* ---------- menu online ---------- */
const pRed = {
  i: 0, m: '', L: ['ranked', 'casual', 'ranking', 'perfil'], T: { ranked: 'RANKED', casual: 'CASUAL', ranking: 'RANKING', perfil: 'MI PERFIL' },
  D: { ranked: 'Peleás por puntos, con alguien de tu nivel', casual: 'Salas, torneos y peleas que no cambian tus puntos', ranking: 'Los 100 mejores', perfil: 'Tus números y tus últimas peleas' },
  entra(m = '') { modo = 1; this.m = m; Ranked.eligiendo = false; Sonido.tema = 'menu'; Red.conecta(); },
  texto(k) { return k === 'perfil' && !Cuenta.lista ? 'ENTRAR A MI CUENTA' : this.T[k]; }, libre: k => k === 'casual' || (Cuenta.hay && (Cuenta.estado ? Cuenta.estado.activo : true)),
  hace(i) { this.i = i; const k = this.L[i]; this.m = ''; if (!this.libre(k)) { Sonido.suena('cubre'); this.m = 'Todavía no está disponible'; return; } Sonido.suena('acepta'); if (k === 'casual') va(pOnline); else if (k === 'ranked') Ranked.entra(); else if (k === 'ranking') va(pRanking); else Cuenta.pide(() => va(pPerfil)); },
  atras() { Red.turno = null; Red.s?.disconnect(); Sonido.suena('vuelve'); va(pTitulo); },
  paso(n) { MAPAS[pTitulo.m].paso(); if (n.no) return this.atras(); if (n.arr || n.aba) { this.i = vuelta(this.i, n.aba ? 1 : -1, 4); Sonido.suena('mueve'); } if (n.ok) this.hace(this.i); },
  dibuja() {
    fondoRed(); letra(G, 'ONLINE', W / 2, 12, { f: 'g', z: 2, al: .5, c: '#ffd23f' }); pingRed(); const p = Cuenta.perfil;
    panel(W / 2 - 110, 38, 220, 30, '#1e1430', p ? rangoDe(p.elo).r.c[1] : '#8a7a98');
    if (p) { retratoDe(p.avatar, W / 2 - 107, 41, 24, 24); letra(G, p.username, W / 2 - 76, 45, { f: 'g', b: null }); letra(G, `${rangoDe(p.elo).r.nombre} · ${p.elo} puntos`, W / 2 - 76, 54, { b: null, c: rangoDe(p.elo).r.c[2] }); insignia(G, W / 2 + 90, 45, p.elo); }
    else { letra(G, memoria.sesion && !Cuenta.estado ? 'Buscando tu cuenta' + puntitos() : 'Jugás como invitado', W / 2, 41, { al: .5, b: null }); letra(G, 'Para las ranked hace falta una cuenta', W / 2, 52, { al: .5, b: null, c: '#a894bc' }); }
    this.L.forEach((k, i) => { const y = 78 + i * 23, on = i === this.i, ya = this.libre(k); panel(W / 2 - 92, y, 184, 17, !ya ? '#2a2236' : on ? '#c9343a' : '#33234a', on ? '#ffd23f' : '#8a7a98'); letra(G, this.texto(k), W / 2, y + 5, { f: 'g', al: .5, b: null, c: ya ? '#ffffff' : '#a894bc' }); zona(W / 2 - 92, y - 3, 184, 23, () => this.hace(i)); });
    letra(G, this.m || (Red.viva ? this.D[this.L[this.i]] : 'Conectando con el servidor' + puntitos()), W / 2, 172, { al: .5, c: this.m ? '#ff8a6a' : Red.viva ? '#ffffff' : '#ffd23f' }); if (!Red.viva && !this.m) letra(G, 'Si estaba dormido, tarda más o menos un minuto', W / 2, 184, { al: .5 });
    volver(() => this.atras()); pie('Flechas para moverte · Enter para elegir · Esc para volver', 'Tocá para elegir');
  }
};

/* ---------- buscar rival ---------- */
const pBusca = {
  entra(modoB) { this.modo = modoB; this.t = 0; this.m = ''; this.r = null; modo = 1; Ranked.en = false; Ranked.fin = Ranked.res = null; Sonido.tema = 'menu'; Red.conecta(); Ranked.pide(modoB); },
  atras() { Ranked.en = false; Red.emite('nocola'); Sonido.suena('vuelve'); va(this.modo === 'ranked' ? pRed : pOnline); },
  paso(n) { MAPAS[pTitulo.m].paso(); if (n.no || n.ok) return this.atras(); if (Ranked.en) this.t++; else if (!this.m && tic % 30 === 0) Ranked.pide(this.modo); },   // si se corto, vuelve a la cola solo
  dibuja() {
    fondoRed(); pingRed(); const s = this.t / 60 | 0, r = this.r, rk = this.modo === 'ranked', p = Cuenta.perfil; letra(G, rk ? 'RANKED' : 'CASUAL', W / 2, 20, { f: 'g', z: 2, al: .5, c: '#ffd23f' });
    const a = aspectoDe(PERSONAJES[elegidos[0]]); muneco(a, 84, 176, 1, Ranked.en ? 'camina' : 'quieto'); letra(G, '?', W - 84, 108, { f: 'g', z: 4, al: .5, c: tic & 32 ? '#ffd23f' : '#8a7a98' });
    letra(G, this.m ? 'No se pudo buscar' : Ranked.en ? 'Buscando rival' + puntitos() : 'Conectando' + puntitos(), W / 2, 62, { al: .5, c: this.m ? '#ff8a6a' : '#ffffff' }); if (this.m) letra(G, this.m, W / 2, 78, { al: .5 });
    else if (Ranked.en) { letra(G, `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`, W / 2, 80, { f: 'g', z: 2, al: .5, c: '#8fe6ff' }); if (rk && r && p) { const k = Math.min(r.max, r.base + Math.floor(this.t / 60 * 1000 / r.cada) * r.paso); letra(G, `Entre ${Math.max(0, p.elo - k)} y ${p.elo + k} puntos`, W / 2, 108, { al: .5, c: '#d9cbe6' }); } if (s > 40) letra(G, rk ? 'Hay poca gente ahora. Podés esperar o jugar casual' : 'Hay poca gente ahora. Pasale el link a un amigo', W / 2, 126, { al: .5, c: '#ffd23f' }); }
    boton(this.m ? 'VOLVER' : 'CANCELAR', W / 2 - 60, 150, 120, true, () => this.atras(), 17); volver(() => this.atras()); pie('Enter o Esc para cancelar', 'Tocá CANCELAR para salir');
  }
};
const pVersus = {
  entra() { this.t = 0; Sonido.suena('campana'); this.T = Math.round(Ranked.duelo.espera * .06); }, paso() { MAPAS[pTitulo.m].paso(); this.t++; },
  dibuja() {
    fondoRed(.45); const D = Ranked.duelo; letra(G, 'RANKED', W / 2, 14, { f: 'g', z: 2, al: .5, c: '#ffd23f' });
    D.J.forEach((q, i) => { const k = Math.max(0, 1 - this.t / 18), x = (i ? W - 92 : 92) + (i ? 1 : -1) * Math.round(k * k * 180), f = limpia({ ...q.ficha, nombre: q.username }, true), { r } = rangoDe(q.elo); muneco(f.aspecto, x, 158, i ? -1 : 1, 'quieto'); panel(x - 66, 162, 132, 30, '#1e1430', r.c[1]); insignia(G, x - 61, 168, q.elo); letra(G, f.p.nombre, x + 9, 167, { f: 'g', al: .5, b: null, c: i === D.yo ? '#8fe6ff' : '#ffffff' }); letra(G, `${r.nombre} · ${q.elo}`, x + 9, 177, { al: .5, b: null, c: r.c[2] }); });
    letra(G, 'VS', W / 2, 92, { f: 'g', z: 4, al: .5, c: '#ff6a4a' }); letra(G, this.t < this.T ? `Arranca en ${Math.ceil((this.T - this.t) / 60)}` : 'Arranca' + puntitos(), W / 2, 130, { al: .5 }); pie('Si te vas ahora, esperás un minuto para volver a buscar');
  }
};

/* ---------- resultado ---------- */
const pResultado = {
  MOTIVO: { abandono: ['Tu rival abandonó', 'Abandonaste la pelea'], desconexion: ['Tu rival perdió la conexión', 'Perdiste la conexión'] }, L: ['BUSCAR OTRA', 'RANKING', 'SALIR'],
  entra() { this.t = 0; this.k = 0; this.i = 0; this.subio = 0; Sonido.tema = 'menu'; Red.conecta(); if (Ranked.res) this.llega(); }, llega() { this.k = 0; this.subio = 0; },
  hace(i) { this.i = i; Sonido.suena('acepta'); if (!i) Ranked.entra(); else va(i === 1 ? pRanking : pRed); },
  paso(n) {
    MAPAS[pTitulo.m].paso(); this.t++; const r = Ranked.res; if (r && !r.mal && this.t > 40 && this.k < 90) { this.k++; if (this.k % 6 === 0) Sonido.suena('mueve'); if (this.k === 90) { const a = rangoDe(r.antes).i, b = rangoDe(r.despues).i; this.subio = Math.sign(b - a); Sonido.suena(b > a ? 'gana' : 'agarra'); } }
    if (n.no) { Sonido.suena('vuelve'); return va(pRed); } if (n.arr || n.aba) { this.i = vuelta(this.i, n.aba ? 1 : -1, 3); Sonido.suena('mueve'); } if (n.ok) this.hace(this.i);
  },
  dibuja() {
    fondoRed(); const f = Ranked.fin, r = Ranked.res, g = r && !r.mal ? r.gano : f?.gano, mo = this.MOTIVO[f?.motivo]; letra(G, !f ? 'FIN DE LA PELEA' : g === null ? 'EMPATE' : g ? '¡GANASTE!' : 'PERDISTE', W / 2, 14, { f: 'g', z: 2, al: .5, c: g ? '#8fe08a' : g === false ? '#ff8a6a' : '#ffd23f' }); if (mo) letra(G, mo[g ? 0 : 1], W / 2, 38, { al: .5 });
    panel(72, 52, 240, 84, '#1e1430', '#ffd23f');
    if (!r || r.mal) letra(G, r ? r.mal : f ? 'Guardando el resultado' + puntitos() : 'Esperando el resultado' + puntitos(), W / 2, 86, { al: .5, b: null });
    else {
      const e = this.k / 90, v = Math.round(r.antes + (r.despues - r.antes) * (1 - (1 - e) ** 3)), d = r.despues - r.antes, { r: q } = rangoDe(v); insignia(G, 86, 60, v, 2); letra(G, q.nombre, 200, 60, { f: 'g', al: .5, b: null, c: q.c[2] });
      letra(G, v, 200, 76, { f: 'g', z: 2, al: .5, b: null }); letra(G, signo(d), 268, 80, { f: 'g', al: .5, b: null, c: d > 0 ? '#8fe08a' : d < 0 ? '#ff6a4a' : '#d9cbe6' }); letra(G, `Antes: ${r.antes}   ·   ${r.rival.username}: ${r.rival.antes} a ${r.rival.despues}`, W / 2, 99, { al: .5, b: null, c: '#d9cbe6' }); barraRango(v, 92, 114, 200);
      if (this.subio && this.k >= 90) letra(G, this.subio > 0 ? '¡SUBISTE A ' + rangoDe(r.despues).r.nombre + '!' : 'BAJASTE A ' + rangoDe(r.despues).r.nombre, W / 2, 45, { f: 'g', al: .5, c: this.subio > 0 && tic & 16 ? '#ffffff' : '#ffd23f' });
    }
    this.L.forEach((s, i) => boton(s, W / 2 - 78, 144 + i * 18, 156, i === this.i, () => this.hace(i))); pie('Flechas para moverte · Enter para elegir', 'Tocá para elegir');
  }
};

/* ---------- listas ---------- */
const cuando = t => { const s = (Date.now() - t) / 1000, d = new Date(t); return s < 3600 ? `hace ${Math.max(1, s / 60 | 0)} min` : s < 86400 ? `hace ${s / 3600 | 0} h` : `${d.getDate()}/${d.getMonth() + 1}`; };
const pRanking = {
  h: 0, t: 0, L: null, puesto: null, m: '', POR: 10, entra() { Sonido.tema = 'menu'; Red.conecta(); this.h = 0; this.m = ''; }, get n() { return Math.max(1, Math.ceil((this.L?.length || 0) / this.POR)); },
  async pide() { if (this.pidiendo || !Red.viva || this.m) return; this.pidiendo = 1; const r = await Cuenta.servidor('ranking'); this.pidiendo = 0; if (r.mal) { this.m = r.mal; return; } this.t = Date.now(); this.L = r.L; this.puesto = r.puesto; },   // se pide solo al abrirlo, y no mas de una vez por minuto
  pasa(d) { const h = this.h + d; if (h >= 0 && h < this.n) { this.h = h; Sonido.suena('mueve'); } }, atras() { Sonido.suena('vuelve'); va(pRed); },
  paso(n) { MAPAS[pTitulo.m].paso(); if (Date.now() - this.t > 60000) this.pide(); if (n.no) return this.atras(); if (n.izq || n.arr) this.pasa(-1); if (n.der || n.aba) this.pasa(1); },
  dibuja() {
    fondoRed(.66); letra(G, 'RANKING', W / 2, 8, { f: 'g', al: .5, c: '#ffd23f' }); pingRed(); panel(20, 24, W - 40, 156, '#1e1430'); const L = this.L;
    if (this.m || !L || !L.length) letra(G, this.m || (L ? 'Todavía no jugó nadie. ¡Podés ser el primero!' : 'Cargando' + puntitos()), W / 2, 94, { al: .5, b: null });
    else L.slice(this.h * this.POR, (this.h + 1) * this.POR).forEach((q, i) => { const k = this.h * this.POR + i, y = 25 + i * 15.4 | 0, { r } = rangoDe(q.elo); if (q.yo) { G.fillStyle = '#c9343a'; G.fillRect(20, y, W - 40, 15); } else if (i & 1) { G.fillStyle = '#2a1d3e'; G.fillRect(20, y, W - 40, 15); } letra(G, k + 1, 44, y + 2, { al: 1, b: null, c: k < 3 ? ['#ffd23f', '#dfe2ec', '#e0a468'][k] : '#d9cbe6' }); G.save(); G.beginPath(); G.rect(20, y, W, 15); G.clip(); insignia(G, 52, y - 1, q.elo); G.restore(); letra(G, q.username, 74, y + 4, { f: 'g', b: null }); letra(G, r.nombre, 214, y + 2, { b: null, c: r.c[2] }); letra(G, `${q.wins} G  ${q.losses} P`, 318, y + 2, { al: 1, b: null, c: '#d9cbe6' }); letra(G, q.elo, 358, y + 4, { f: 'g', al: 1, b: null, c: '#ffd23f' }); });
    if (L?.length) letra(G, this.puesto ? 'Tu puesto: ' + this.puesto : Cuenta.lista ? 'Jugá una ranked para aparecer' : 'Entrá a tu cuenta para aparecer', W / 2, 185, { al: .5, c: '#8fe6ff' }); if (this.n > 1) { boton('<', 20, 185, 24, this.h > 0, () => this.pasa(-1)); boton('>', W - 44, 185, 24, this.h < this.n - 1, () => this.pasa(1)); }
    volver(() => this.atras()); pie(`Costados: otra hoja (${this.h + 1} de ${this.n}) · Esc para volver`, `Hoja ${this.h + 1} de ${this.n}`);
  }
};
const pPerfil = {
  i: 0, L: ['ULTIMAS PELEAS', 'CAMBIAR AVATAR', 'CERRAR SESIÓN'], entra() { this.i = 0; this.av = null; this.m = ''; Sonido.tema = 'menu'; Red.conecta(); },   // av: avatar que se esta probando
  atras() { Sonido.suena('vuelve'); if (this.av) this.av = null; else va(pRed); }, mueve(d) { const A = LISTOS.map(i => PERSONAJES[i].id); this.av = A[vuelta(Math.max(0, A.indexOf(this.av)), d, A.length)]; Sonido.suena('mueve'); },
  async hace(i) { this.i = i; Sonido.suena('acepta'); this.m = ''; if (i === 0) va(pHistorial); else if (i === 2) { if (this.seguro) { this.seguro = 0; Cuenta.sale(); } else this.seguro = 1; } else if (!this.av) this.av = Cuenta.perfil.avatar; else { const id = this.av; this.av = null; const r = await Cuenta.servidor('avatar', { id }); if (r.mal) this.m = r.mal; else Cuenta.perfil = r.perfil; } },
  paso(n) { MAPAS[pTitulo.m].paso(); if (!Cuenta.perfil) return va(pRed); if (n.no) return this.atras(); if (this.av) { if (n.izq || n.der) this.mueve(n.der ? 1 : -1); } else if (n.arr || n.aba) { this.i = vuelta(this.i, n.aba ? 1 : -1, 3); this.seguro = 0; Sonido.suena('mueve'); } if (n.ok) this.hace(this.av ? 1 : this.i); },
  dibuja() {
    const p = Cuenta.perfil; fondoRed(); if (!p) return; pingRed(); const { r } = rangoDe(p.elo), q = PERSONAJES.find(k => k.id === (this.av || p.avatar)) || PERSONAJES[0]; letra(G, p.username, 74, 28, { f: 'g', al: .5, c: '#ffd23f' }); G.fillStyle = 'rgba(22,16,30,.45)'; G.fillRect(34, 150, 80, 6); muneco(aspectoDe(q), 74, 154, 1, this.av ? 'gana' : 'quieto');
    if (this.av) { boton('<', 16, 96, 20, true, () => this.mueve(-1)); boton('>', 112, 96, 20, true, () => this.mueve(1)); letra(G, q.nombre, 74, 160, { al: .5 }); }
    panel(146, 24, 222, 108, '#1e1430', r.c[1]); insignia(G, 156, 32, p.elo, 2); letra(G, r.nombre, 200, 33, { f: 'g', b: null, c: r.c[2] }); letra(G, p.elo + ' puntos', 200, 43, { b: null }); letra(G, 'Máximo: ' + p.peakElo, 356, 43, { al: 1, b: null, c: '#a894bc' }); barraRango(p.elo, 200, 57, 156);
    const n = p.rankedMatches; [['Ranked', n], ['Ganadas', p.wins + (n ? ` (${Math.round(p.wins / n * 100)}%)` : '')], ['Perdidas', p.losses], ['Empates', p.draws], ['Racha', p.winStreak], ['Mejor racha', p.bestWinStreak], ['Casual', p.casualMatches]].forEach(([a, b], i) => { const x = i & 1 ? 262 : 156, y = 79 + (i >> 1) * 12; letra(G, a, x, y, { b: null, c: '#d9cbe6' }); letra(G, b, x + 94, y, { al: 1, b: null }); });
    this.L.forEach((s, i) => boton(i === 1 && this.av ? 'USAR ESTE' : i === 2 && this.seguro ? '¿SEGURO? TOCÁ OTRA VEZ' : s === 'ULTIMAS PELEAS' ? 'ÚLTIMAS PELEAS' : s, 157, 140 + i * 18, 200, (this.av ? 1 : this.i) === i, () => this.hace(i))); if (this.m) letra(G, this.m, 74, 176, { al: .5, c: '#ff8a6a' });
    volver(() => this.atras()); pie(this.av ? 'Costados para ver otros · Enter para usarlo' : 'Flechas para moverte · Enter para elegir · Esc para volver', this.av ? 'Flechas para ver otros y después USAR ESTE' : 'Tocá para elegir');
  }
};
const pHistorial = {
  L: [], h: 0, t: 0, mas: true, m: '', POR: 10, entra() { Sonido.tema = 'menu'; this.h = 0; this.m = ''; if (!this.t) { this.L = []; this.mas = true; this.pide(); } },
  async pide() { if (this.pidiendo || !this.mas) return; this.pidiendo = 1; const u = this.L.at(-1), r = await Cuenta.servidor('historial', { antes: u ? u.t : 0 }); this.pidiendo = 0; if (r.mal) { this.m = r.mal; return; } this.t = 1; this.L.push(...r.L); this.mas = r.mas; if (!r.L.length && this.h) this.h--; },
  pasa(d) { const h = this.h + d; if (h < 0) return; if (h * this.POR >= this.L.length) { if (!this.mas || d < 0) return; this.h = h; this.pide(); } else this.h = h; Sonido.suena('mueve'); }, atras() { Sonido.suena('vuelve'); va(pPerfil); },
  paso(n) { MAPAS[pTitulo.m].paso(); if (n.no) return this.atras(); if (n.izq || n.arr) this.pasa(-1); if (n.der || n.aba) this.pasa(1); },
  dibuja() {
    fondoRed(.66); letra(G, 'ÚLTIMAS PELEAS', W / 2 + 10, 8, { f: 'g', al: .5, c: '#ffd23f' }); panel(20, 24, W - 40, 156, '#1e1430'); const Q = this.L.slice(this.h * this.POR, (this.h + 1) * this.POR); if (this.m || !Q.length) letra(G, this.m || (this.pidiendo ? 'Cargando' + puntitos() : 'Todavía no hay peleas'), W / 2, 94, { al: .5, b: null });
    else Q.forEach((q, i) => { const y = 25 + i * 15.4 | 0, [s, c] = q.gano === null ? ['Empate', '#ffd23f'] : q.gano ? ['Ganaste', '#8fe08a'] : ['Perdiste', '#ff8a6a']; if (i & 1) { G.fillStyle = '#2a1d3e'; G.fillRect(20, y, W - 40, 15); } letra(G, s, 28, y + 2, { b: null, c }); letra(G, q.rival, 74, y + 4, { f: 'g', b: null }); letra(G, q.modo === 'casual' ? 'Casual' : q.motivo === 'abandono' ? 'Ranked, abandono' : q.motivo === 'desconexion' ? 'Ranked, desconexión' : 'Ranked', 196, y + 2, { b: null, c: '#a894bc' }); if (q.despues !== null) letra(G, `${signo(q.despues - q.antes)}  (${q.despues})`, 318, y + 2, { al: 1, b: null, c }); letra(G, cuando(q.t), 360, y + 2, { al: 1, b: null, c: '#d9cbe6' }); });
    const sig = this.mas || (this.h + 1) * this.POR < this.L.length; if (this.h || sig) { boton('<', 20, 185, 24, this.h > 0, () => this.pasa(-1)); boton('>', W - 44, 185, 24, sig, () => this.pasa(1)); } volver(() => this.atras()); pie('Costados: otra hoja · Esc para volver', 'Tocá las flechas para ver más');
  }
};
