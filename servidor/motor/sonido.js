// Todo el sonido se sintetiza en el momento: no hay archivos ni derechos de nadie.
const Sonido = {
  ac: null,
  prende() {                                            // el navegador solo deja sonar despues de una tecla o un clic
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const a = this.ac = new C(); this.sal = a.createGain(); this.mus = a.createGain(); this.efe = a.createGain(); const lim = a.createDynamicsCompressor();
    this.mus.connect(this.sal); this.efe.connect(this.sal); this.sal.connect(lim); lim.connect(a.destination); this.mus.gain.value = .16; this.efe.gain.value = .5;
    const b = this.rui = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.nivel(); this.prox = a.currentTime + .1; this.n = 0; setInterval(() => this.toca(), 40);
  },
  nivel() { if (!this.ac) return; this.sal.gain.value = memoria.sonido ? 1 : 0; this.mus.gain.value = memoria.sonido === 2 ? .16 : 0; },   // 0 mudo, 1 solo efectos, 2 todo
  tono(f0, f1, d, v = .5, tipo = 'square', t = 0, bus = this.efe) {
    if (!this.ac) return; const a = this.ac, o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t; o.type = tipo; o.frequency.setValueAtTime(f0, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + d);
    g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(bus); o.start(s); o.stop(s + d);
  },
  ruido(f, d, v = .5, t = 0, tipo = 'lowpass', bus = this.efe) {
    if (!this.ac) return; const a = this.ac, o = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(), s = a.currentTime + t; o.buffer = this.rui; q.type = tipo; q.frequency.value = f;
    g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(q).connect(g).connect(bus); o.start(s, Math.random() * .5, d);
  },
  suena(n) {
    const T = (...a) => this.tono(...a), R = (...a) => this.ruido(...a);
    ({
      aire: () => R(1400, .1, .22, 0, 'bandpass'), golpe: () => { R(1100, .1, .9); T(190, 60, .12, .7, 'triangle'); }, fuerte: () => { R(700, .2, 1); T(140, 35, .26, 1, 'triangle'); T(420, 80, .08, .25); },
      cubre: () => { R(3000, .05, .4, 0, 'highpass'); T(320, 240, .07, .3, 'triangle'); }, salto: () => T(180, 420, .13, .16), cae: () => { R(300, .2, 1); T(80, 32, .2, .8, 'sine'); }, pisa: () => R(500, .06, .3),
      agarra: () => [523, 659, 784, 1047].forEach((f, i) => T(f, f, .1, .22, 'square', i * .055)), aparece: () => [392, 587].forEach((f, i) => T(f, f * 1.2, .09, .18, 'triangle', i * .08)), bota: () => T(260, 420, .06, .1, 'triangle'),
      trueno: () => { R(5200, .08, .9, 0, 'highpass'); R(420, .7, 1.2, .02); T(1800, 60, .22, .4, 'sawtooth'); T(70, 28, .6, .9, 'sine', .04); }, lleno: () => { T(500, 1000, .1, .16, 'square'); T(1000, 1500, .16, .16, 'square', .09); }, rapea: () => { for (const [t, k] of [[0, 1], [.12, 0], [.24, 2], [.36, 1], [.42, 1], [.54, 2]]) { if (k === 1) T(130, 42, .12, 1, 'sine', t); else if (k === 2) R(1900, .1, .6, t, 'bandpass'); R(7500, .03, .25, t, 'highpass'); } [98, 98, 117, 87].forEach((f, i) => T(f, f, .12, .3, 'square', i * .15)); },   // base de rap
      fuego: () => { R(700, .45, .8, 0, 'bandpass'); R(260, .5, .7, .04); }, pelota: () => { R(1500, .06, .9); T(260, 70, .14, .9, 'triangle'); }, timbre: () => { for (const t of [0, .13, .5, .63]) { T(2350, 2330, .22, .2, 'sine', t); T(3520, 3500, .16, .12, 'sine', t); } },
      pulpo: () => { T(90, 520, .3, .4, 'sawtooth'); T(520, 160, .25, .3, 'triangle', .26); [0, .07, .14].forEach(t => T(300, 900, .06, .2, 'sine', .3 + t)); },
      estira: () => { T(160, 700, .22, .35, 'triangle'); R(900, .2, .3, 0, 'bandpass'); }, atrapa: () => { R(600, .1, .8); T(700, 180, .22, .4, 'triangle'); T(240, 120, .3, .25, 'sine', .1); },
      chifle: () => this.chiflido(), aceite: () => { R(900, .2, .6, 0, 'bandpass'); R(5200, .5, .35, .08, 'highpass'); }, fritura: () => { R(4800, .7, .5, 0, 'highpass'); for (let i = 0; i < 6; i++) R(2600, .03, .4, .05 + i * .09, 'bandpass'); },
      grillo: () => { for (const t of [0, .05, .1, .24, .29, .34]) T(4300, 4100, .035, .16, 'square', t); T(200, 620, .2, .25, 'triangle', .08); }, tiembla: () => { R(160, .8, 1.3); R(420, .35, .8, .02); T(75, 26, .7, 1, 'sine'); },
      cotorra: () => { for (const [t, f] of [[0, 1900], [.13, 2300], [.27, 1700]]) { T(f, f * .55, .11, .22, 'sawtooth', t); T(f * 1.5, f * .8, .09, .1, 'square', t); } }, aletea: () => R(700, .07, .5, 0, 'bandpass'),
      desenvaina: () => { R(6200, .22, .5, 0, 'highpass'); T(1800, 3200, .25, .14, 'triangle'); }, tirasable: () => { for (const t of [0, .12, .24, .36]) R(1700, .09, .5, t, 'bandpass'); }, clava: () => { R(3800, .05, .7, 0, 'highpass'); T(900, 860, .35, .25, 'triangle'); T(1370, 1330, .28, .14, 'sine'); T(150, 60, .1, .6, 'triangle'); },
      mecha: () => { for (let i = 0; i < 8; i++) R(6500, .05, .25, i * .07, 'highpass'); }, canon: () => { R(380, .5, 1.3); T(95, 26, .5, 1.1, 'sine'); R(2200, .08, .8); }, silba: () => T(1500, 420, .7, .13, 'sine'), explota: () => { R(900, .16, 1.1); R(300, .65, 1.2, .03); T(120, 24, .55, 1, 'sine'); },
      derrumbe: () => { R(260, 1.5, 1.1); T(60, 26, 1.2, .8, 'sine'); for (let i = 0; i < 9; i++) R(500 + i % 3 * 400, .12, .6, .1 + i * .13); }, cascote: () => { R(800, .14, .9); T(130, 50, .12, .6, 'triangle'); },
      palo: () => R(900, .14, .5, .06, 'bandpass'), corta: () => R(5200, .1, .4, .05, 'highpass'), agarraarma: () => { R(2600, .04, .5, 0, 'bandpass'); T(330, 660, .09, .22, 'triangle', .03); }, caearma: () => { R(1800, .05, .6); T(240, 120, .09, .4, 'triangle'); T(520, 480, .07, .12, 'square', .07); },
      honda: () => { T(900, 220, .09, .3, 'triangle'); R(2400, .1, .35, .03, 'bandpass'); }, vidrio: () => { R(6000, .16, .8, 0, 'highpass'); [2600, 3300, 4100, 2900].forEach((f, i) => T(f, f * .9, .07, .14, 'triangle', i * .04)); }, tiro: () => { R(2600, .07, 1); R(700, .14, .7, .01); T(210, 50, .09, .7, 'triangle'); }, escopetazo: () => { R(1500, .16, 1.3); R(320, .4, 1.1, .02); T(120, 30, .25, 1, 'sine'); R(3000, .04, .4, .36, 'bandpass'); R(2200, .05, .4, .46, 'bandpass'); },
      bocina: () => { for (const t of [0, .22]) { T(311, 309, .16, .3, 'sawtooth', t); T(392, 389, .16, .26, 'sawtooth', t); } }, motor: () => { R(240, 1.5, 1.1); T(62, 88, .7, .7, 'sawtooth'); T(88, 44, .9, .6, 'sawtooth', .6); R(1600, .9, .25, .3, 'bandpass'); },
      truenolejos: () => { R(300, 1.5, .55); R(900, .25, .3); T(55, 26, 1.2, .4, 'sine', .05); },
      mueve: () => T(620, 620, .035, .14), acepta: () => { T(520, 520, .05, .2); T(780, 780, .09, .2, 'square', .05); }, vuelve: () => T(400, 240, .1, .18),
      campana: () => { for (const f of [880, 1320, 2210]) T(f, f * .99, 1.1, .22, 'sine'); }, ko: () => { this.suena('fuerte'); T(700, 60, .9, .3, 'sawtooth', .05); }, gana: () => [523, 523, 523, 698, 880, 1047].forEach((f, i) => T(f, f, .16, .22, 'square', [0, .12, .24, .36, .54, .72][i])),
    })[n]?.();
  },
  lluvia(v, f = 2600) {                                   // el ruido de fondo del clima; v = 0 lo calla
    if (!this.ac || (!v && !this.llu) || this.lluV === v + ',' + f) return; this.lluV = v + ',' + f; const a = this.ac;
    if (!this.llu) { const o = a.createBufferSource(), q = a.createBiquadFilter(), g = this.llu = a.createGain(), B = a.createBuffer(1, a.sampleRate * 11, a.sampleRate), D = B.getChannelData(0); for (let i = 0; i < D.length; i++) D[i] = Math.random() * 2 - 1; this.lluF = q; o.buffer = B; o.loop = true; q.type = 'bandpass'; q.Q.value = .4; g.gain.value = 0; o.connect(q).connect(g).connect(this.efe); o.start(); }
    this.lluF.frequency.value = f; this.llu.gain.setTargetAtTime(v, a.currentTime, .3);
  },
  // El chiflido de Tolengo: sintetico, con el tono (en decenas de Hz) y el volumen (de 0 a 99) del chiflido del usuario cada 10 ms
  TONO: [262,290,305,318,328,335,338,338,337,334,325,312,298,285,280,280,280,280,280,280,286,300,310,316,319,321,322,322,321,321,321,320,320,320,321,321,323,327,331,335,337,338,340,341,343,345,348,351,354,356,360,364,368,374,385,399,409,414,416,417,417,415,413,411],
  AIRE: [0,16,32,36,25,28,33,30,18,18,37,61,44,28,9,3,0,0,0,0,10,42,75,74,52,49,46,50,54,54,39,29,34,47,52,45,44,41,36,62,86,97,99,80,62,33,23,24,18,12,7,9,11,11,9,9,13,20,23,17,10,9,6,0],
  chiflido(v = .62) {
    if (!this.ac) return; const a = this.ac, s = a.currentTime + .005, d = this.TONO.length / 100, curva = (L, k) => Float32Array.from(L, q => q * k);
    const silba = (arm, vol) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueCurveAtTime(curva(this.TONO, 10 * arm), s, d); g.gain.value = 0; g.gain.setValueCurveAtTime(curva(this.AIRE, vol / 99), s, d); o.connect(g).connect(this.efe); o.start(s); o.stop(s + d); };
    silba(1, v); silba(2, v * .02);                      // el silbido y su octava, muy bajita
    const o = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(); o.buffer = this.rui; q.type = 'bandpass'; q.Q.value = 5; q.frequency.setValueCurveAtTime(curva(this.TONO, 10), s, d); g.gain.value = 0; g.gain.setValueCurveAtTime(curva(this.AIRE, v * .3 / 99), s, d); o.connect(q).connect(g).connect(this.efe); o.start(s, 0, d);   // el soplo
  },
  // Milonga de ocho bits: bajo 3-3-2, guitarra arpegiada y bombo
  tema: 'menu',
  toca() {
    if (!this.ac || memoria.sonido !== 2 || document.hidden) { if (this.ac) this.prox = this.ac.currentTime + .1; return; }
    const pelea = this.tema === 'pelea', d = pelea ? .125 : .16, N = m => 440 * 2 ** ((m - 69) / 12), ac = this.ac;
    if (this.prox < ac.currentTime) this.prox = ac.currentTime + .05;
    while (this.prox < ac.currentTime + .15) {
      const p = this.n % 8, c = entero(this.n / 8) % 16, A = [[45, 57, 60, 64], [45, 57, 60, 64], [50, 57, 62, 65], [50, 57, 62, 65], [52, 56, 59, 62], [52, 56, 59, 62], [45, 57, 60, 64], [45, 57, 60, 64], [41, 57, 60, 65], [41, 57, 60, 65], [48, 55, 60, 64], [48, 55, 60, 64], [52, 56, 59, 62], [52, 56, 59, 62], [45, 57, 60, 64], [45, 57, 60, 64]][c], t = this.prox - ac.currentTime, m = this.mus;
      if (p === 0 || p === 3 || p === 6) this.tono(N(A[0] - (p === 6 ? 5 : 0)), N(A[0] - (p === 6 ? 5 : 0)), d * 2.2, .8, 'triangle', t, m);
      this.tono(N(A[[1, 2, 3, 2, 1, 3, 2, 3][p]]), N(A[[1, 2, 3, 2, 1, 3, 2, 3][p]]), d * .9, .22, 'square', t, m);
      const M = [[76, 0, 0, 74, 72, 0, 71, 0], [72, 0, 0, 0, 69, 0, 0, 0], [77, 0, 0, 76, 74, 0, 72, 0], [74, 0, 0, 0, 69, 0, 0, 0], [71, 0, 0, 72, 74, 0, 76, 0], [80, 0, 0, 76, 74, 0, 71, 0], [72, 0, 71, 0, 69, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [81, 0, 0, 79, 77, 0, 76, 0], [77, 0, 0, 0, 72, 0, 0, 0], [79, 0, 0, 77, 76, 0, 74, 0], [76, 0, 0, 0, 72, 0, 0, 0], [74, 0, 76, 0, 77, 0, 76, 0], [74, 0, 71, 0, 68, 0, 71, 0], [69, 0, 0, 0, 0, 0, 64, 0], [69, 0, 0, 0, 0, 0, 0, 0]][c][p];
      if (M) this.tono(N(M), N(M), d * 2.4, .34, 'square', t, m);
      if (pelea) { if (p === 0 || p === 3 || p === 6) this.tono(130, 40, .12, 1.1, 'sine', t, m); if (p === 4) this.ruido(1800, .09, .7, t, 'bandpass', m); this.ruido(7000, .03, p & 1 ? .16 : .3, t, 'highpass', m); }
      this.prox += d; this.n++;
    }
  },
};
