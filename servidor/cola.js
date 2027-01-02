// Cola para buscar rival. No sabe nada de conexiones: recibe a los que esperan y dice quien va con quien.
export class Cola {
  // base: diferencia de ELO con la que empieza; cada tantos ms suma paso, hasta max
  constructor({ base = 100, paso = 50, cada = 4000, max = 800 } = {}) { Object.assign(this, { base, paso, cada, max }); this.L = new Map(); }
  entra(q) { if (this.L.has(q.quien)) return false; this.L.set(q.quien, { elo: 0, desde: Date.now(), ...q }); return true; }   // quien: el uid (o la conexion, si no tiene cuenta). Uno solo por persona
  sale(quien) { return this.L.delete(quien); }
  rango(q, t = Date.now()) { return Math.min(this.max, this.base + Math.floor(Math.max(0, t - q.desde) / this.cada) * this.paso); }
  // el que mas espero elige primero, y se lleva al de ELO mas parecido que tambien lo acepte a el
  junta(t = Date.now(), sirve = () => true) {
    const Q = [...this.L.values()].sort((a, b) => a.desde - b.desde), R = [];
    for (const a of Q) {
      if (!this.L.has(a.quien)) continue; let m = null, d = Infinity;
      for (const b of Q) { if (b === a || !this.L.has(b.quien) || b.version !== a.version) continue; const e = Math.abs(a.elo - b.elo); if (e < d && e <= Math.min(this.rango(a, t), this.rango(b, t)) && sirve(a, b)) { m = b; d = e; } }
      if (m) { this.L.delete(a.quien); this.L.delete(m.quien); R.push([a, m]); }
    }
    return R;
  }
}
