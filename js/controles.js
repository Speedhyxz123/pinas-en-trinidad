// Teclado, joystick y pantalla tactil. Todo termina en los mismos botones: VACIO en pelea.js
const ACCIONES = [['izq', 'Izquierda'], ['der', 'Derecha'], ['arr', 'Saltar'], ['aba', 'Agacharse'], ['pina', 'Piña'], ['patada', 'Patada'], ['cubre', 'Cubrirse'], ['poder', 'Poder'], ['agarra', 'Agarrar o tirar arma'], ['usa', 'Usar arma'], ['cambia', 'Cambiar arma']];
const TECLAS0 = () => [
  { izq: 'KeyA', der: 'KeyD', arr: 'KeyW', aba: 'KeyS', pina: 'KeyF', patada: 'KeyG', cubre: 'KeyH', poder: 'KeyR', agarra: 'KeyE', usa: 'KeyT', cambia: 'KeyQ' },
  { izq: 'ArrowLeft', der: 'ArrowRight', arr: 'ArrowUp', aba: 'ArrowDown', pina: 'KeyJ', patada: 'KeyK', cubre: 'KeyL', poder: 'KeyU', agarra: 'KeyO', usa: 'KeyI', cambia: 'KeyP' }];
const BOTONES0 = () => [0, 1].map(() => ({ arr: 0, pina: 2, patada: 3, cubre: 1, poder: 5, agarra: 4, usa: 7, cambia: 6 }));
const TACTIL0 = () => ({ medida: 1, zurdo: 0, fija: 0, vibra: 1 });
if (!Array.isArray(memoria.teclas)) memoria.teclas = TECLAS0(); if (!Array.isArray(memoria.botones)) memoria.botones = BOTONES0(); if (!memoria.tactil) memoria.tactil = TACTIL0();
// quien ya tenia controles guardados recibe el boton nuevo en un lugar libre
memoria.teclas.forEach((T, i) => { if (!T.poder) T.poder = [TECLAS0()[i].poder, 'KeyQ', 'KeyO', 'KeyY', 'KeyP'].find(k => !memoria.teclas.some(t => Object.values(t).includes(k)));
  delete T.arma; for (const q of ['agarra', 'usa', 'cambia']) if (!T[q]) T[q] = [TECLAS0()[i][q], 'KeyY', 'KeyB', 'KeyN', 'KeyV', 'KeyC', 'KeyX', 'KeyM'].find(k => !memoria.teclas.some(t => Object.values(t).includes(k))); });
memoria.botones.forEach(T => { delete T.arma; for (const k of ['poder', 'agarra', 'usa', 'cambia']) T[k] ??= [BOTONES0()[0][k], 5, 4, 7, 6, 10, 11].find(b => !Object.values(T).includes(b)); });
memoria.nombres ||= {}; memoria.joy ??= 1;               // joy: a quien le toca el unico joystick cuando juegan dos
const FLECHA = { ArrowLeft: 'Flecha izq.', ArrowRight: 'Flecha der.', ArrowUp: 'Flecha arr.', ArrowDown: 'Flecha ab.', Space: 'Espacio', ShiftLeft: 'Shift izq.', ShiftRight: 'Shift der.', ControlLeft: 'Ctrl izq.', ControlRight: 'Ctrl der.', AltLeft: 'Alt', AltRight: 'Alt Gr', Tab: 'Tab', Backspace: 'Borrar' };
const nomTecla = c => FLECHA[c] || (c.startsWith('Numpad') ? 'Num ' + (memoria.nombres[c] || c.slice(6)) : memoria.nombres[c] || c.replace(/^Key|^Digit/, ''));
const nomBoton = (p, b) => { const ps = p && /054c|sony|dualshock|dualsense|playstation/i.test(p.id), L = ps ? ['Cruz', 'Círculo', 'Cuadrado', 'Triángulo', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3'] : ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L3', 'R3']; return (!p || p.mapping === 'standard') && L[b] || 'Botón ' + (b + 1); };

/* joystick */
function joysticks() { try { return [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected).slice(0, 2); } catch (e) { return []; } }   // algunas paginas lo tienen bloqueado
const deQuien = (i, n) => modo === 2 && n === 1 ? memoria.joy : i;
let cartelito = null; const avisa = s => { cartelito = { s, t: 140 }; };
let habia = 0;
function detecta() {
  const L = joysticks(); if (L.length !== habia) { const mas = L.length > habia; habia = L.length; avisa(mas ? 'Joystick conectado' + (L.length > 1 ? ' (' + L.length + ')' : '') : 'Se desconectó un joystick'); Sonido.suena(mas ? 'agarra' : 'vuelve'); if (!mas && P === pPelea) pPelea.quieto = true; if (mas) usaTacto(false); }
  if (cartelito && !--cartelito.t) cartelito = null; return L;
}
function rumbo(p) {                                      // palanca, cruceta o cruceta en eje (joysticks genericos)
  const B = i => p.mapping === 'standard' && p.buttons[i]?.pressed, [x = 0, y = 0] = p.axes, h = p.mapping === 'standard' ? 9 : p.axes[9] ?? 9, a = h <= 1.01 ? Math.round((h + 1) * 3.5) : -1;
  return { izq: +(B(14) || x < -.45 || [5, 6, 7].includes(a)), der: +(B(15) || x > .45 || [1, 2, 3].includes(a)), arr: +(B(12) || y < -.6 || [7, 0, 1].includes(a)), aba: +(B(13) || y > .55 || [3, 4, 5].includes(a)) };
}

/* pantalla tactil */
const $ = i => document.getElementById(i), dedo = { ...VACIO }; let tactil = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches, pidioPantalla = false;
let telefono = tactil || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);   // aunque le conecten un joystick sigue siendo un telefono
let ANCHO = innerWidth, ALTO = innerHeight;              // lo que se ve; lo actualiza ajusta()
const hayQueGirar = () => telefono && ALTO > ANCHO, puedeGirar = !!(document.documentElement.requestFullscreen && screen.orientation?.lock);
$('comogira').textContent = puedeGirar ? 'Si no gira solo, tocá la pantalla.' : 'Si no gira, sacale el bloqueo de rotación.';
function usaTacto(si) { const antes = tactil; tactil = si; if (antes !== si) ajusta(); muestraTacto(); }
let modoTacto = '';
function muestraTacto() {                                // con el telefono parado sobra lugar: los botones tambien manejan los menus
  const pelea = P === pPelea && !P.quieto && !P.j.termino && !mirando(), menu = !pelea && ALTO > ANCHO, v = tactil && (pelea || menu);
  if (v) {
    const b = k => document.querySelector(`#botones [data-a=${k}]`), p = pelea ? P.j.P[miLado()].p : PERSONAJES[elegidos[0]], extra = P === pViste ? 'HOJA' : P === pElige && !P.solo && PERSONAJES[P.i].libre ? 'VESTIR' : P === pMapa ? 'AZAR' : P === pNombre ? 'BORRAR' : '', m = menu + extra + p.id;
    if (m !== modoTacto) { modoTacto = m; $('tactil').classList.toggle('menu', menu); b('pina').textContent = menu ? 'ELEGIR' : 'PIÑA'; b('cubre').textContent = menu ? 'VOLVER' : 'CUBRE'; b('patada').textContent = menu ? extra : 'PATADA'; b('patada').hidden = menu && !extra; b('corre').hidden = b('usa').hidden = b('agarra').hidden = menu; if (menu) b('cambia').hidden = true; b('poder').hidden = menu || !p.poder; b('poder').textContent = p.boton || ''; }
    if (!menu) { const y = pPelea.j.P[miLado()], c = Math.round((y.forma ? y.forma / FORMA : y.carga) * 50) * 2 + '%', q = b('poder'); if (q.dataset.c !== c) { q.dataset.c = c; q.style.setProperty('--c', c); } q.classList.toggle('listo', y.listo);
      const a = b('agarra'), cerca = !!pPelea.j.armaCerca(y), s = y.arma ? 'TIRAR' : 'AGARRAR'; if (a.textContent !== s) a.textContent = s; a.classList.toggle('listo', cerca && !y.arma); b('usa').classList.toggle('listo', !!y.arma); b('cambia').hidden = !(y.arma && cerca); }
  }
  if ($('tactil').hidden === !v) return; $('tactil').hidden = !v; if (!v) sueltaTodo(); }
function vistaTacto() { const t = memoria.tactil; $('tactil').className = 'm' + t.medida + (t.zurdo ? ' zurdo' : ''); modoTacto = ''; }
const dedos = new Map();
function sueltaTodo() { dedos.clear(); Object.assign(dedo, VACIO); $('perilla').style.transform = ''; $('base').className = ''; $('base').style.left = $('base').style.top = ''; for (const b of document.querySelectorAll('#botones [data-a]')) b.classList.remove('on'); }
function lee() {
  Object.assign(dedo, VACIO); const usados = new Set();
  for (const d of dedos.values()) {
    if (d.palanca) { const r = d.r, x = (d.x - d.x0) / r, y = (d.y - d.y0) / r, l = Math.hypot(x, y), k = l > 1 ? 1 / l : 1; $('perilla').style.transform = `translate(${x * k * r}px,${y * k * r}px)`; if (x < -.35) dedo.izq = 1; if (x > .35) dedo.der = 1; if (y < -.55) dedo.arr = 1; if (y > .55) dedo.aba = 1; if (Math.abs(x) > 1.5) dedo.corre = 1; }
    else {                                               // vale el boton mas cercano: se puede deslizar el dedo de uno a otro
      let mejor = null, m = 1e9; for (const b of document.querySelectorAll('#botones [data-a]:not([hidden])')) { const q = b.getBoundingClientRect(), z = Math.hypot(d.x - q.left - q.width / 2, d.y - q.top - q.height / 2) / q.width; if (z < m && z < .95) { m = z; mejor = b; } }
      if (mejor) { dedo[mejor.dataset.a] = 1; usados.add(mejor); }
    }
  }
  for (const b of document.querySelectorAll('#botones [data-a]')) b.classList.toggle('on', usados.has(b));
}
$('tactil').addEventListener('pointerdown', e => {
  e.preventDefault(); if (e.target.id === 'pausa') { Sonido.suena('vuelve'); pPelea.quieto = true; pPelea.i = 0; muestraTacto(); return; }
  const izquierda = e.clientX - $('marco').getBoundingClientRect().left < ANCHO / 2, d = { x: e.clientX, y: e.clientY };
  if (izquierda !== !!memoria.tactil.zurdo) { if ([...dedos.values()].some(q => q.palanca)) return; const b = $('base'); d.palanca = 1; d.r = b.offsetWidth * .36; b.className = 'on';
    if (memoria.tactil.fija) { const q = b.getBoundingClientRect(); d.x0 = q.left + q.width / 2; d.y0 = q.top + q.height / 2; } else { const q = $('tactil').getBoundingClientRect(); d.x0 = d.x; d.y0 = d.y; b.style.left = d.x - q.left - b.offsetWidth / 2 + 'px'; b.style.top = d.y - q.top - b.offsetHeight / 2 + 'px'; } }
  dedos.set(e.pointerId, d); const antes = { ...dedo }; lee(); for (const k of ['pina', 'patada', 'cubre', 'poder', 'agarra', 'usa', 'cambia']) if (dedo[k] && !antes[k]) toqueDedo.add(k);
});
const toqueDedo = new Set();                             // un toque mas corto que un cuadro igual cuenta
addEventListener('pointermove', e => { const d = dedos.get(e.pointerId); if (!d) return; d.x = e.clientX; d.y = e.clientY; lee(); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { const d = dedos.get(e.pointerId); if (!d) return; dedos.delete(e.pointerId); if (d.palanca) { $('perilla').style.transform = ''; $('base').className = ''; $('base').style.left = $('base').style.top = ''; } lee(); });
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !tactil) usaTacto(true); }, true);
addEventListener('pointerup', e => {                     // los telefonos solo dejan sonar y agrandar al soltar el dedo
  Sonido.prende(); if (e.pointerType !== 'touch' || (pidioPantalla && !hayQueGirar())) return; pidioPantalla = true;
  const r = document.documentElement; try { r.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); } catch (x) { }
}, true);
addEventListener('contextmenu', e => { if (tactil) e.preventDefault(); });
let antesDeVibrar = null; const miLado = () => mirando() ? -1 : pPelea.red ? pPelea.red.yo : 0;   // online uno puede ser el de la derecha
function vibra(lado, fuerte) {
  if (!memoria.tactil.vibra || (antesDeVibrar && !antesDeVibrar(lado))) return; const mio = lado === miLado(); if (tactil && mio) try { navigator.vibrate?.(fuerte ? 60 : 22); } catch (e) { }
  const L = joysticks(); L.forEach((p, i) => { if ((modo === 2 && deQuien(i, L.length) === lado) || (modo === 1 && mio)) p.vibrationActuator?.playEffect?.('dual-rumble', { duration: fuerte ? 200 : 90, strongMagnitude: fuerte ? .9 : .4, weakMagnitude: .5 }).catch(() => { }); });
}

/* lectura de cada paso: C para pelear, M para los menus */
const abajo = new Set(), toques = new Set();             // toques: lo apretado desde el ultimo paso, asi no se pierde uno muy corto
const escribiendo = e => e.target?.closest?.('#cuenta');   // en el formulario de la cuenta las teclas son del formulario
addEventListener('keydown', e => {
  if (escribiendo(e)) return;
  if ((P === pNombre || P === pOnline) && P.tecla(e)) { Sonido.prende(); e.preventDefault(); return; }
  Sonido.prende(); if (/^(Arrow|Space|Tab|Alt|Backspace)/.test(e.code)) e.preventDefault(); if (e.repeat) return;
  if (e.key.length === 1 && e.key !== ' ') memoria.nombres[e.code] = e.key.toUpperCase();
  if (P === pControles && P.espera) { P.tecla(e.code); return; }
  if (tactil) usaTacto(false); abajo.add(e.code); toques.add(e.code);
});
addEventListener('keyup', e => abajo.delete(e.code));
addEventListener('blur', () => { abajo.clear(); sueltaTodo(); if (P === pPelea && !pPelea.red) pPelea.quieto = true; });
const hay = k => abajo.has(k) || toques.has(k);
function mandos() {
  const C = [{ ...VACIO }, { ...VACIO }], M = { izq: 0, der: 0, arr: 0, aba: 0, ok: 0, no: 0, extra: 0, inicio: 0 }, L = detecta();
  memoria.teclas.forEach((T, i) => { for (const k in T) if (hay(T[k])) C[i][k] = 1; });
  const fijas = [['Numpad1', 'pina'], ['Numpad2', 'patada'], ['Numpad3', 'cubre']]; for (const [t, k] of fijas) if (hay(t) && !memoria.teclas.some(T => Object.values(T).includes(t))) C[1][k] = 1;
  for (const c of C) { for (const k of ['izq', 'der', 'arr', 'aba']) M[k] |= c[k]; M.ok |= c.pina; M.no |= c.cubre; M.extra |= c.patada; }
  for (const [t, k] of [['ArrowLeft', 'izq'], ['ArrowRight', 'der'], ['ArrowUp', 'arr'], ['ArrowDown', 'aba'], ['Enter', 'ok'], ['Escape', 'no']]) if (hay(t)) M[k] = 1;   // en los menus estas andan siempre
  M.inicio = hay('Escape') || hay('Enter') && !memoria.teclas.some(T => Object.values(T).includes('Enter')) ? 1 : 0;
  L.forEach((p, i) => {
    const c = C[deQuien(i, L.length)], r = rumbo(p), B = b => p.buttons[b]?.pressed ? 1 : 0; for (const k in r) { c[k] |= r[k]; M[k] |= r[k]; } const T = memoria.botones[i]; for (const k in T) c[k] |= B(T[k]);
    M.ok |= B(0) | B(9); M.no |= B(1); M.extra |= B(2) | B(3); M.inicio |= B(9);
  });
  for (const k in dedo) C[0][k] |= dedo[k]; for (const k of toqueDedo) C[0][k] = 1;
  for (const [k, m] of [['izq', 'izq'], ['der', 'der'], ['arr', 'arr'], ['aba', 'aba'], ['pina', 'ok'], ['cubre', 'no'], ['patada', 'extra']]) if (dedo[k] || toqueDedo.has(k)) M[m] = 1;
  toqueDedo.clear(); toques.clear();
  return [C, M];
}

/* pantalla para cambiarlos */
const pControles = {
  sale() { if (this.enPausa) { P = pPelea; zonas = []; raton = []; } else va(pTitulo); },   // desde la pausa se vuelve a la misma pelea
  get mapa() { return this.enPausa ? pPelea.j.m : MAPAS[pTitulo.m]; },
  entra(enPausa) { this.enPausa = !!enPausa; this.f = 0; this.c = 0; this.espera = null; this.sueltos = null; },
  abajo: ['joy', 'medida', 'zurdo', 'fija', 'vibra', 'vuelve'],
  get n() { return ACCIONES.length + this.abajo.length; },
  tecla(code) {
    const { c, k } = this.espera; if (code === 'Escape') { this.espera = null; Sonido.suena('vuelve'); toques.clear(); return; } if (c > 1) return;
    const T = memoria.teclas, vieja = T[c][k]; for (const t of T) for (const q in t) if (t[q] === code) t[q] = vieja;   // si ya estaba en uso, se intercambian
    T[c][k] = code; this.listo();
  },
  listo() { this.espera = null; guarda(); Sonido.suena('agarra'); previo = null; },
  elige(f, c) {
    this.f = f; this.c = c; if (f < ACCIONES.length) { const k = ACCIONES[f][0]; if (c > 1) { if (!(k in BOTONES0()[0])) { avisa('El joystick se mueve siempre con la palanca'); return; } if (!joysticks()[c - 2]) { avisa('Conectá el joystick y apretá un botón'); return; } } if (c < 2 && tactil) { avisa('Las teclas se cambian con un teclado conectado'); return; } this.espera = { c, k }; this.sueltos = null; Sonido.suena('acepta'); return; }
    this.cambia(this.abajo[f - ACCIONES.length], 1);
  },
  cambia(q, d) {
    const t = memoria.tactil; Sonido.suena('mueve');
    if (q === 'joy') memoria.joy = 1 - memoria.joy; else if (q === 'medida') t.medida = vuelta(t.medida, d, 3); else if (q === 'zurdo') t.zurdo = 1 - t.zurdo; else if (q === 'fija') t.fija = t.fija ? 0 : 1; else if (q === 'vibra') { t.vibra = 1 - t.vibra; vibra(0, 0); }
    else { memoria.teclas = TECLAS0(); memoria.botones = BOTONES0(); memoria.tactil = TACTIL0(); memoria.joy = 1; avisa('Controles como al principio'); } vistaTacto(); guarda();
  },
  paso(n) {
    this.mapa.paso();
    if (this.espera) { const { c, k } = this.espera; if (c < 2) return; const p = joysticks()[c - 2]; if (!p) { this.espera = null; return; } const ap = p.buttons.map(b => b.pressed); if (this.sueltos) { const b = ap.findIndex((v, i) => v && !this.sueltos[i]); if (b >= 0) { const T = memoria.botones[c - 2], v = T[k]; for (const q in T) if (T[q] === b) T[q] = v; T[k] = b; this.listo(); return; } } this.sueltos = ap; return; }
    if (n.arr || n.aba) { this.f = vuelta(this.f, n.aba ? 1 : -1, this.n); Sonido.suena('mueve'); }
    if (n.izq || n.der) { if (this.f < ACCIONES.length) { this.c = vuelta(this.c, n.der ? 1 : -1, 4); Sonido.suena('mueve'); } else if (this.f < this.n - 1) this.cambia(this.abajo[this.f - ACCIONES.length], n.der ? 1 : -1); }
    else if (n.ok) this.elige(this.f, this.c); else if (n.no) { Sonido.suena('vuelve'); this.sale(); }
  },
  dibuja() {
    this.mapa.dibuja(G, this.enPausa ? pPelea.j : undefined); panel(12, 24, W - 24, 176); volver(() => { this.espera ? this.espera = null : this.sale(); }); letra(G, 'CONTROLES', W / 2, 8, { f: 'g', al: .5, c: '#ffd23f' });
    const J = joysticks(), X = [118, 182, 246, 310], AN = 62; ['TECLADO 1', 'TECLADO 2', 'JOYSTICK 1', 'JOYSTICK 2'].forEach((s, c) => letra(G, s, X[c] + AN / 2 - 2, 25, { al: .5, b: null, c: c > 1 && !J[c - 2] ? '#8a7a98' : '#ffd23f' }));
    ACCIONES.forEach(([k, s], f) => {
      const y = 36 + f * 11; letra(G, s, 18, y, { b: null, c: f === this.f ? '#ffd23f' : '#ffffff' });
      for (let c = 0; c < 4; c++) {
        const on = f === this.f && c === this.c, esp = on && this.espera, fijo = c > 1 && !(k in BOTONES0()[0]), t = c < 2 ? nomTecla(memoria.teclas[c][k]) : fijo ? 'Palanca' : nomBoton(J[c - 2], memoria.botones[c - 2][k]);
        G.fillStyle = esp ? (tic & 16 ? '#ffd23f' : '#c98a1e') : on ? '#c9343a' : '#4a3866'; G.fillRect(X[c], y, AN - 2, 10); letra(G, esp ? 'Apretá...' : t, X[c] + AN / 2 - 1, y, { al: .5, b: null, c: esp ? '#16101e' : c > 1 && !J[c - 2] ? '#a894bc' : '#ffffff' }); zona(X[c], y, AN, 11, () => this.elige(f, c));
      }
    });
    const t = memoria.tactil, V = ['Joystick único, de a dos: jugador ' + (memoria.joy + 1), 'Botones del teléfono: ' + ['chicos', 'normales', 'grandes'][t.medida], 'Palanca del teléfono: a la ' + (t.zurdo ? 'derecha' : 'izquierda'), 'Palanca: ' + (t.fija ? 'fija en su lugar' : 'donde apoyás el dedo'), 'Vibración: ' + (t.vibra ? 'sí' : 'no'), 'Volver todo al original'];
    V.forEach((s, i) => { const f = ACCIONES.length + i, x = 18 + i % 2 * 176, y = 161 + (i >> 1) * 13; G.fillStyle = f === this.f ? '#c9343a' : '#4a3866'; G.fillRect(x, y, 172, 11); letra(G, s, x + 86, y, { al: .5, b: null, c: i === 5 ? '#ffd23f' : '#ffffff' }); zona(x, y, 174, 13, () => this.elige(f, 0)); });
    pie(this.espera ? 'Apretá la tecla o el botón que quieras · Esc cancela' : J.length ? 'Joystick detectado: ' + J.length + ' · Enter para cambiar un botón' : 'Enter para cambiar un botón · Esc para volver', this.espera ? 'Apretá la tecla o el botón que quieras' : 'Tocá un botón para cambiarlo');
  }
};
