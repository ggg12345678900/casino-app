// Merkt sich, wo die Erde schon blank ist: Quadtree auf den sechs Wuerfelseiten.
// Wert je Knoten: 0 = bewachsen, 1 = blank, >= 8 = Index der vier Kinder.
import { R, MAXD, warp, FACES, cellArea, cellKey, dirFace, TOTAL } from './geo.js';
const C = [0, 0, 0];
function center(f, d, x, y) {
  const n = 2 ** d, [N, U, V] = FACES[f], p = warp((x + .5) / n), q = warp((y + .5) / n), k = 1 / Math.sqrt(1 + p * p + q * q);
  C[0] = (N[0] + U[0] * p + V[0] * q) * k; C[1] = (N[1] + U[1] * p + V[1] * q) * k; C[2] = (N[2] + U[2] * p + V[2] * q) * k; return C;
}
const span = d => 1.2 / 2 ** d; // Umkreis einer Zelle (Einheitskugel)

export class Peel {
  constructor() { this.reset(); this.onPaint = null; }
  reset() { this.val = new Int32Array(4096); this.cov = new Float64Array(4096); this.top = 8; this.free = []; this.area = 0; }
  alloc() {
    if (this.free.length) return this.free.pop();
    if (this.top + 4 > this.val.length) {
      const v = new Int32Array(this.val.length * 2), c = new Float64Array(v.length); v.set(this.val); c.set(this.cov); this.val = v; this.cov = c;
    }
    const p = this.top; this.top += 4; return p;
  }
  split(s) { const p = this.alloc(), v = this.val[s]; for (let i = 0; i < 4; i++) { this.val[p + i] = v; this.cov[p + i] = v; } this.val[s] = p; return p; }
  drop(s) { const p = this.val[s]; if (p >= 8) { for (let i = 0; i < 4; i++) this.drop(p + i); this.free.push(p); } }
  fillSlot(s, d, x, y) { const g = (1 - this.cov[s]) * cellArea(d, x, y); this.drop(s); this.val[s] = 1; this.cov[s] = 1; return g; }
  // Nach Aenderung der Kinder: Deckung neu berechnen, volle Knoten zusammenfassen
  pull(s, d, x, y) {
    const p = this.val[s], v = this.val; if (p < 8) return;
    if (v[p] === 1 && v[p + 1] === 1 && v[p + 2] === 1 && v[p + 3] === 1) { this.free.push(p); v[s] = 1; this.cov[s] = 1; return; }
    if (d >= 6) { this.cov[s] = (this.cov[p] + this.cov[p + 1] + this.cov[p + 2] + this.cov[p + 3]) / 4; return; }
    let a = 0, t = 0; for (let i = 0; i < 4; i++) { const k = cellArea(d + 1, 2 * x + (i & 1), 2 * y + (i >> 1)); a += k * this.cov[p + i]; t += k; }
    this.cov[s] = a / t;
  }
  /** Kreis abtragen. ok(f,d,x,y): 1 ganz erlaubt, 0 verboten, 2 genauer pruefen. Liefert neue m2. */
  paint(dir, r, ok) {
    const q = r / R, stop = Math.min(MAXD, Math.max(3, Math.ceil(Math.log2(Math.PI / 2 * R / (r / 11)))));
    const rec = (s, f, d, x, y) => {
      if (this.val[s] === 1) return 0;
      center(f, d, x, y); const e = Math.hypot(C[0] - dir[0], C[1] - dir[1], C[2] - dir[2]), w = span(d);
      if (e > q + w) return 0;
      const leaf = d >= stop;
      if (e + w <= q || (leaf && e <= q)) { const a = ok ? ok(f, d, x, y) : 1; if (a === 0) return 0; if (a === 1 || leaf) return this.fillSlot(s, d, x, y); }
      if (leaf) return 0;
      const p = this.val[s] >= 8 ? this.val[s] : this.split(s); let g = 0;
      for (let i = 0; i < 4; i++) g += rec(p + i, f, d + 1, 2 * x + (i & 1), 2 * y + (i >> 1));
      if (g) this.pull(s, d, x, y); else if (this.val[p] === 0 && this.val[p + 1] === 0 && this.val[p + 2] === 0 && this.val[p + 3] === 0) { this.free.push(p); this.val[s] = 0; }
      return g;
    };
    let g = 0; for (let f = 0; f < 6; f++) g += rec(f, f, 0, 0, 0);
    // winzige Pinsel treffen sonst vielleicht keine Zellmitte
    if (!g && r < .45) { const [f, a, b] = dirFace(dir), n = 2 ** MAXD, x = Math.floor(a * n), y = Math.floor(b * n); if (!ok || ok(f, MAXD, x, y)) g = this.fill(f, MAXD, x, y, true); }
    this.area += g; if (g && this.onPaint) this.onPaint(dir, r); return g;
  }
  /** eine ganze Zelle abtragen */
  fill(f, d, x, y, quiet) {
    const path = [f]; let s = f;
    for (let k = d - 1; k >= 0; k--) { if (this.val[s] === 1) return 0; const p = this.val[s] >= 8 ? this.val[s] : this.split(s); s = p + ((x >> k) & 1) + 2 * ((y >> k) & 1); path.push(s); }
    if (this.val[s] === 1) return 0;
    const g = this.fillSlot(s, d, x, y);
    for (let i = d - 1; i >= 0; i--) this.pull(path[i], i, x >> (d - i), y >> (d - i));
    if (quiet) return g;
    this.area += g; if (this.onPaint) { const c = center(f, d, x, y); this.onPaint([c[0], c[1], c[2]], span(d) * R); } return g;
  }
  slot(f, d, x, y) { let s = f; for (let k = d - 1; k >= 0; k--) { const v = this.val[s]; if (v < 8) return s; s = v + ((x >> k) & 1) + 2 * ((y >> k) & 1); } return s; }
  fraction(f, d, x, y) { return this.cov[this.slot(f, d, x, y)]; }
  at(dir) { const [f, a, b] = dirFace(dir), n = 2 ** MAXD; return this.fraction(f, MAXD, Math.floor(a * n), Math.floor(b * n)); }
  /** 34x34-Maske (32 Zellen plus Rand) fuer eine Gelaendekachel */
  raster(f, d, x, y, out) {
    const N = 34, n = 2 ** (d + 5), put = (s, px, py, w) => {
      const v = this.val[s];
      if (v < 8 || w === 1) { const c = Math.round(this.cov[s] * 255); for (let j = 0; j < w; j++) out.fill(c, (py + j + 1) * N + px + 1, (py + j + 1) * N + px + 1 + w); return; }
      const h = w >> 1; for (let i = 0; i < 4; i++) put(v + i, px + (i & 1) * h, py + (i >> 1) * h, h);
    };
    put(this.slot(f, d, x, y), 0, 0, 32);
    const X = x * 32, Y = y * 32, e = (i, j) => {
      const u = X + i - 1, v = Y + j - 1; out[j * N + i] = u < 0 || v < 0 || u >= n || v >= n
        ? out[Math.min(32, Math.max(1, j)) * N + Math.min(32, Math.max(1, i))] : Math.round(this.fraction(f, d + 5, u, v) * 255);
    };
    for (let i = 0; i < N; i++) { e(i, 0); e(i, N - 1); e(0, i); e(N - 1, i); }
  }
  /** naechste noch bewachsene Zelle der Tiefe `level` um dir. want(f,d,x,y) filtert, busy: belegte Schluessel */
  nearest(level, dir, want, busy) {
    const h = [], push = n => { let i = h.length; h.push(n); while (i) { const p = (i - 1) >> 1; if (h[p][0] <= n[0]) break; h[i] = h[p]; i = p; } h[i] = n; };
    const pop = () => { const t = h[0], n = h.pop(); if (h.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= n[0]) break; h[i] = h[c]; i = c; } h[i] = n; } return t; };
    const add = (s, f, d, x, y) => {
      if (this.val[s] === 1 || !want(f, d, x, y)) return; center(f, d, x, y);
      push([Math.hypot(C[0] - dir[0], C[1] - dir[1], C[2] - dir[2]) - (d < level ? span(d) : 0), s, f, d, x, y]);
    };
    for (let f = 0; f < 6; f++) add(f, f, 0, 0, 0);
    for (let k = 0; h.length && k < 9000; k++) {
      const [, s, f, d, x, y] = pop();
      if (d >= level) { if (busy && busy.has(cellKey(f, d, x, y))) continue; return [f, d, x, y]; }
      const v = this.val[s]; for (let i = 0; i < 4; i++) add(v >= 8 ? v + i : s, f, d + 1, 2 * x + (i & 1), 2 * y + (i >> 1));
    }
    return null;
  }
  serialize() {
    const o = []; let b = 0, n = 0; const w = c => { b |= c << n; n += 2; if (n === 8) { o.push(b); b = n = 0; } };
    const rec = s => { const v = this.val[s]; if (v < 8) w(v); else { w(2); for (let i = 0; i < 4; i++) rec(v + i); } };
    for (let f = 0; f < 6; f++) rec(f); if (n) o.push(b); return Uint8Array.from(o);
  }
  load(a) {
    this.reset(); let i = 0; const r = () => { const c = ((a[i >> 2] || 0) >> ((i & 3) * 2)) & 3; i++; return c; };
    const rec = (s, d, x, y) => { const c = r(); if (c < 2) { this.val[s] = c; this.cov[s] = c; return; } if (d >= MAXD) throw Error('Spielstand beschaedigt'); const p = this.alloc(); this.val[s] = p; for (let k = 0; k < 4; k++) { this.val[p + k] = 0; this.cov[p + k] = 0; rec(p + k, d + 1, 2 * x + (k & 1), 2 * y + (k >> 1)); } this.pull(s, d, x, y); };
    for (let f = 0; f < 6; f++) rec(f, 0, 0, 0);
    this.area = 0; for (let f = 0; f < 6; f++) this.area += this.cov[f] * TOTAL / 6;
  }
}
