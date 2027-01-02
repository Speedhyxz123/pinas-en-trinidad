// La cuenta del jugador: entrar, registrarse, confirmar el correo y elegir nombre. De eso se ocupa Firebase Authentication.
// El perfil, el ELO y el ranking no se leen de Firebase desde aca: los manda el servidor, que es el unico que los puede cambiar.
const EMULADOR = EN_CASA && /^\d{4,5}$/.exec(new URLSearchParams(location.search).get('cuentas') || '')?.[0];   // en casa, para las pruebas: cuentas de mentira en esta PC
if (EMULADOR) Object.assign(FIREBASE, { apiKey: 'prueba', authDomain: 'localhost', projectId: 'demo-pinas', appId: 'prueba' });
const Cuenta = {
  auth: null, estado: null, perfil: null, sigue: null, cargando: null,   // estado: lo que dice el servidor de mi sesion; sigue: que hacer cuando este todo listo
  get hay() { return !!FIREBASE.apiKey; }, get usuario() { return this.auth?.currentUser || null; }, get lista() { return !!(this.estado?.sesion && this.estado.verificado && this.perfil); },
  carga() {                                              // la libreria pesa: se baja recien cuando hace falta
    return this.cargando ||= new Promise((ok, mal) => { const q = document.createElement('script'); q.src = 'js/firebase-auth.min.js'; q.onload = ok; q.onerror = () => mal(Error('sin-libreria')); document.head.append(q); }).then(async () => {
      const app = FB.initializeApp(FIREBASE); this.auth = FB.initializeAuth(app, { persistence: [FB.indexedDBLocalPersistence, FB.browserLocalPersistence], popupRedirectResolver: FB.browserPopupRedirectResolver }); this.auth.languageCode = 'es';
      if (EMULADOR) FB.connectAuthEmulator(this.auth, 'http://127.0.0.1:' + EMULADOR, { disableWarnings: true }); await this.auth.authStateReady();
    }).catch(e => { this.cargando = null; throw e; });
  },
  async token() {                                        // se manda al conectarse; el servidor lo revisa
    if (!this.hay || !memoria.sesion) return null; try { await this.carga(); if (!this.usuario) { memoria.sesion = 0; guarda(); return null; } const f = this.forzar; this.forzar = false; return await this.usuario.getIdToken(!!f); } catch (e) { return null; }
  },
  reconecta(forzar) { this.forzar = !!forzar; this.estado = null; if (Red.s) { Red.s.disconnect(); Red.s.connect(); } else Red.conecta(); },
  llega(d) {
    this.estado = d; this.perfil = d.perfil; if (d.ultimo) { Ranked.fin = { gano: d.ultimo.gano, motivo: d.ultimo.motivo }; Ranked.res = d.ultimo; if (enRed()) va(pResultado); } if (d.seguir && !Red.sala) Ranked.retoma(); if (this.abierta) this.avanza();
  },
  async sale() { Sonido.suena('vuelve'); memoria.sesion = 0; guarda(); this.perfil = null; try { if (this.hay) { await this.carga(); await FB.signOut(this.auth); } } catch (e) { } this.reconecta(); va(pRed); avisa('Cerraste la sesión'); },

  /* el formulario: es HTML de verdad, para que ande el teclado del telefono y el navegador pueda guardar la clave */
  abierta: false, vista: '',
  pide(sigue) { if (!this.hay) { Sonido.suena('cubre'); avisa('Las cuentas todavía no están disponibles'); return; } if (this.lista) return sigue(); this.sigue = sigue; va(pCuenta); },
  VISTAS: {
    entrar: ['ENTRAR', '', ['correo', 'clave'], 'ENTRAR', [...(CON_GOOGLE ? [['google', 'ENTRAR CON GOOGLE']] : []), ['crear', 'Crear una cuenta'], ['olvide', 'Me olvidé la contraseña']]],
    crear: ['CREAR CUENTA', 'Te va a llegar un correo para confirmar que es tuyo.', ['correo', 'nueva'], 'CREAR CUENTA', [...(CON_GOOGLE ? [['google', 'SEGUIR CON GOOGLE']] : []), ['entrar', 'Ya tengo cuenta']]],
    olvide: ['CONTRASEÑA NUEVA', 'Te mandamos un correo con un link para cambiarla.', ['correo'], 'MANDAR CORREO', [['entrar', 'Volver a entrar']]],
    verificar: ['CONFIRMÁ TU CORREO', '', [], 'YA LO CONFIRMÉ', [['otra', 'Mandar el correo otra vez'], ['salir', 'Usar otra cuenta']]],
    nombre: ['ELEGÍ TU NOMBRE', 'De 3 a 14 letras o números. Lo ven todos y después no se cambia.', ['nombre'], 'LISTO', [['salir', 'Usar otra cuenta']]],
    espera: ['UN MOMENTO', 'Conectando con el servidor. Si estaba dormido, tarda más o menos un minuto.', [], '', [['salir', 'Usar otra cuenta']]],
  },
  arma() {
    if (this.caja) return; const c = this.caja = document.createElement('div'); c.id = 'cuenta'; c.hidden = true;
    c.innerHTML = '<form novalidate><button type="button" data-k="cierra" aria-label="Volver">&lt; Volver</button><h1></h1><p data-k="dato"></p>' +
      '<label data-k="correo">Correo<input type="email" name="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120"></label>' +
      '<label data-k="clave">Contraseña<input type="password" name="password" autocomplete="current-password" maxlength="100"></label>' +
      '<label data-k="nueva">Contraseña (8 o más)<input type="password" name="new-password" autocomplete="new-password" maxlength="100"></label>' +
      '<label data-k="nombre">Nombre<input type="text" name="nickname" autocomplete="nickname" autocapitalize="characters" spellcheck="false" maxlength="14"></label>' +
      '<p data-k="mal" role="alert"></p><button type="submit"></button><div data-k="otros"></div></form>';
    document.body.append(c); const f = c.firstChild; f.addEventListener('submit', e => { e.preventDefault(); this.manda(); }); this.q('cierra').addEventListener('click', () => this.cierra());
  },
  q(k) { return this.caja.querySelector(`[data-k=${k}]`); }, valor(k) { return this.q(k).querySelector('input').value; },
  muestra(v) {
    this.arma(); const [titulo, dato, campos, boton, otros] = this.VISTAS[v], igual = this.vista === v; this.vista = v; this.caja.hidden = false; this.abierta = true; this.ocupa(false); if (!igual) this.dice('');
    this.caja.querySelector('h1').textContent = titulo; this.q('dato').textContent = v === 'verificar' ? `Te mandamos un correo a ${this.usuario?.email || 'tu casilla'}. Tocá el link y volvé acá. Si no lo ves, fijate en correo no deseado.` : dato; for (const k of ['correo', 'clave', 'nueva', 'nombre']) this.q(k).hidden = !campos.includes(k);
    const s = this.caja.querySelector('[type=submit]'); s.textContent = boton; s.hidden = !boton;
    this.q('otros').replaceChildren(...otros.map(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = k; b.addEventListener('click', () => this.otro(k)); return b; }));
    if (campos.length && !igual && !tactil) this.q(campos[0]).querySelector('input').focus();
  },
  dice(s, bien) { const m = this.q('mal'); m.textContent = s; m.className = bien ? 'bien' : ''; }, ocupa(si) { this.caja.classList.toggle('ocupado', si); for (const b of this.caja.querySelectorAll('button:not([data-k=cierra])')) b.disabled = si; },
  esconde() { this.abierta = false; if (this.caja) { this.caja.hidden = true; this.caja.contains(document.activeElement) && document.activeElement.blur(); for (const i of this.caja.querySelectorAll('[type=password]')) i.value = ''; } },
  cierra() { Sonido.suena('vuelve'); this.sigue = null; va(pRed); },
  MALES: { 'auth/invalid-credential': 'El correo o la contraseña no son correctos', 'auth/wrong-password': 'El correo o la contraseña no son correctos', 'auth/user-not-found': 'El correo o la contraseña no son correctos', 'auth/invalid-email': 'Ese correo no parece válido', 'auth/missing-email': 'Escribí tu correo', 'auth/missing-password': 'Escribí tu contraseña', 'auth/email-already-in-use': 'Ya hay una cuenta con ese correo', 'auth/weak-password': 'Poné una contraseña más larga', 'auth/password-does-not-meet-requirements': 'Poné una contraseña más larga', 'auth/too-many-requests': 'Demasiados intentos. Esperá unos minutos', 'auth/network-request-failed': 'Sin conexión. Fijate si tenés internet', 'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permitila y probá otra vez', 'auth/popup-closed-by-user': 'Cerraste la ventana de Google', 'auth/cancelled-popup-request': '', 'auth/user-disabled': 'Esa cuenta está suspendida', 'auth/operation-not-allowed': 'Esa forma de entrar no está habilitada', 'auth/unauthorized-domain': 'Falta autorizar esta página en Firebase', 'auth/account-exists-with-different-credential': 'Ya tenés cuenta con ese correo: entrá con la contraseña' },
  async hace(f) { if (this.caja.classList.contains('ocupado')) return; this.dice(''); this.ocupa(true); try { await f(); } catch (e) { Sonido.suena('cubre'); this.dice(this.MALES[e.code] ?? (e.message === 'sin-libreria' ? 'No se pudo cargar. Fijate si tenés internet' : 'No se pudo. Probá otra vez')); } this.ocupa(false); },
  entro() { memoria.sesion = 1; guarda(); return this.avanza(true); },
  manda() {
    const v = this.vista, correo = this.valor('correo').trim();
    this.hace(async () => {
      if (v === 'nombre') { const r = await this.servidor('registrar', { nombre: this.valor('nombre'), avatar: LISTOS.includes(elegidos[0]) ? PERSONAJES[elegidos[0]].id : PERSONAJES[LISTOS[0]].id }); if (r.mal) { Sonido.suena('cubre'); return this.dice(r.mal); } this.perfil = r.perfil; Sonido.suena('agarra'); return this.avanza(); }
      await this.carga(); if (v === 'entrar') { await FB.signInWithEmailAndPassword(this.auth, correo, this.valor('clave')); await this.entro(); }
      else if (v === 'crear') { if (this.valor('nueva').length < 8) return this.dice('La contraseña tiene que tener 8 letras o más'); const r = await FB.createUserWithEmailAndPassword(this.auth, correo, this.valor('nueva')); await FB.sendEmailVerification(r.user).catch(() => { }); await this.entro(); }
      else if (v === 'olvide') { await FB.sendPasswordResetEmail(this.auth, correo).catch(e => { if (e.code !== 'auth/user-not-found') throw e; }); this.dice('Si hay una cuenta con ese correo, ya te mandamos el link', true); }   // no dice si el correo existe
      else if (v === 'verificar') { await FB.reload(this.usuario); if (!this.usuario.emailVerified) return this.dice('Todavía no está confirmado. Tocá el link del correo'); await this.avanza(true); }
    });
  },
  otro(k) {
    if (this.VISTAS[k]) { Sonido.suena('mueve'); return this.muestra(k); }
    this.hace(async () => {
      if (k === 'google') { if (!this.auth) await this.carga(); await FB.signInWithPopup(this.auth, new FB.GoogleAuthProvider()); await this.entro(); }
      else if (k === 'otra') { await FB.sendEmailVerification(this.usuario); this.dice('Listo, te mandamos otro correo', true); }
      else if (k === 'salir') { memoria.sesion = 0; guarda(); this.perfil = null; await FB.signOut(this.auth); this.reconecta(); this.muestra('entrar'); }
    });
  },
  async avanza(fuerza) {                                  // que falta: entrar, confirmar el correo, que el servidor reconozca la sesion, el nombre. Con todo listo sigue a donde iba
    if (!this.abierta) return; if (!this.usuario) return this.muestra(this.vista === 'crear' || this.vista === 'olvide' ? this.vista : 'entrar'); if (!this.usuario.emailVerified) return this.muestra('verificar');
    if (fuerza || (this.estado && !this.estado.verificado)) { this.muestra('espera'); if (!this.estado || fuerza || !this.probo) { this.probo = true; this.reconecta(true); } else this.dice('El servidor no reconoció tu cuenta. Probá en un rato'); return; }
    if (!this.estado) return this.muestra('espera'); this.probo = false; if (this.estado.mal) { this.muestra('espera'); return this.dice(this.estado.mal); } if (!this.perfil) return this.muestra('nombre'); const f = this.sigue; this.sigue = null; this.esconde(); if (f) f(); else va(pRed);
  },
  servidor: (ev, d = {}) => new Promise(ok => { if (!Red.viva) return ok({ mal: 'Sin conexión. Esperá un momento' }); Red.s.timeout(12000).emit(ev, d, (e, r) => ok(e || !r ? { mal: 'El servidor no contesta. Probá otra vez' } : r)); }),
};
const pCuenta = {                                        // atras del formulario se sigue viendo el mapa
  entra() { Sonido.tema = 'menu'; Red.conecta(); Cuenta.abierta = true; Cuenta.vista = ''; Cuenta.probo = false; Cuenta.muestra('espera'); Cuenta.carga().then(() => { if (P === pCuenta) Cuenta.avanza(); }).catch(() => { if (P === pCuenta) Cuenta.dice('No se pudo cargar. Fijate si tenés internet'); }); },
  paso(n) { MAPAS[pTitulo.m].paso(); if (n.no) Cuenta.cierra(); }, dibuja() { MAPAS[pTitulo.m].dibuja(G); oscuro(.6); }
};
addEventListener('keydown', e => { if (e.key === 'Escape' && Cuenta.abierta) { e.preventDefault(); Cuenta.cierra(); } });
