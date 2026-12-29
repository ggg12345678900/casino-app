// Kugelgeometrie: Erde im Massstab 1:250, Hoehen vierfach ueberhoeht.
export const R = 25484, MAXD = 17, H_SCALE = 4 / 250;
const Q = Math.PI / 4;
// Wuerfelseiten: Normale n, Achsen u und v
export const FACES = [
  [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
];
export const warp = a => Math.tan((2 * a - 1) * Q);

/** Richtung (Einheitsvektor) fuer Flaechenkoordinaten a,b in 0..1 */
export function faceDir(f, a, b, out = [0, 0, 0]) {
  const [n, u, v] = FACES[f], x = warp(a), y = warp(b), k = 1 / Math.sqrt(1 + x * x + y * y);
  for (let i = 0; i < 3; i++) out[i] = (n[i] + u[i] * x + v[i] * y) * k;
  return out;
}
export function dirFace(d) {
  const ax = Math.abs(d[0]), ay = Math.abs(d[1]), az = Math.abs(d[2]);
  const f = ax >= ay && ax >= az ? (d[0] > 0 ? 0 : 1) : ay >= az ? (d[1] > 0 ? 2 : 3) : (d[2] > 0 ? 4 : 5);
  const [n, u, v] = FACES[f], w = dot(d, n);
  const c = t => Math.min(1 - 1e-12, Math.max(0, (Math.atan(t) / Q + 1) / 2));
  return [f, c(dot(d, u) / w), c(dot(d, v) / w)];
}
export function cellArea(d, x, y) {
  const n = 2 ** d;
  if (d >= 6) {
    const X = warp((x + .5) / n) ** 2, Y = warp((y + .5) / n) ** 2, e = Math.PI / 2 / n * R;
    return e * e * (1 + X) * (1 + Y) / (1 + X + Y) ** 1.5;
  }
  const F = (p, q) => Math.atan2(p * q, Math.sqrt(1 + p * p + q * q));
  const x0 = warp(x / n), x1 = warp((x + 1) / n), y0 = warp(y / n), y1 = warp((y + 1) / n);
  return R * R * (F(x1, y1) - F(x0, y1) - F(x1, y0) + F(x0, y0));
}
export const TOTAL = 4 * Math.PI * R * R;
export const cellKey = (f, d, x, y) => (d * 8 + f) * 2 ** 36 + x * 2 ** 18 + y;

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Punkt a in Richtung der Tangente t um s Meter ueber die Kugel bewegen */
export function move(a, t, s) {
  const w = s / R, c = Math.cos(w), k = Math.sin(w);
  return norm([a[0] * c + t[0] * k, a[1] * c + t[1] * k, a[2] * c + t[2] * k]);
}
export const tangent = (v, up) => { const k = dot(v, up); return norm([v[0] - up[0] * k, v[1] - up[1] * k, v[2] - up[2] * k]); };
export const llDir = (lat, lon) => {
  const a = lat * Math.PI / 180, o = lon * Math.PI / 180;
  return [Math.cos(a) * Math.cos(o), Math.sin(a), -Math.cos(a) * Math.sin(o)];
};
export const dirLL = d => [Math.asin(Math.max(-1, Math.min(1, d[1]))) * 180 / Math.PI, Math.atan2(-d[2], d[0]) * 180 / Math.PI];
export const arc = (a, b) => 2 * R * Math.asin(Math.min(1, dist(a, b) / 2));

// ---------- Rauschen ----------
const P = new Float32Array(65536);
{ let s = 1234567; for (let i = 0; i < P.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; P[i] = s / 4294967296; } }
export const hash = (x, y, z) => P[((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & 65535];
export function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let u = x - X, v = y - Y, w = z - Z; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(X, Y, Z), hash(X + 1, Y, Z), u), l(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v),
    l(l(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), l(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1;
}

export const HOME = llDir(46.95, 7.44);
export const BIOMES = ['Leuchtwiese', 'Kaltwald', 'Dschungelfilz', 'Sandkruste', 'Eisflaum', 'Tiefseetang'];
export const B_VALUE = [1, 1.15, 1.8, 1.4, 2.2, 1.6];

export class World {
  /** elev, alps: {w,h,data Float32 (Spielmeter)}, clim: {w,h,data Uint8 RGB} */
  constructor(elev, alps, clim) {
    this.e = elev; this.a = alps; this.c = clim; this.homeH = 0; this.flat = false;
    this.homeH = this.height(HOME) + .2; this.flat = true;
    this.pyramid(); this.hypsometry();
  }
  // quadratischer B-Spline: glatt, ohne sichtbare Rasterkanten
  spline(m, px, py, wrap) {
    const ix = Math.round(px), iy = Math.round(py), fx = px - ix, fy = py - iy, { w, h, data } = m;
    const wx = [.5 * (.5 - fx) ** 2, .75 - fx * fx, .5 * (.5 + fx) ** 2], wy = [.5 * (.5 - fy) ** 2, .75 - fy * fy, .5 * (.5 + fy) ** 2];
    let s = 0;
    for (let j = 0; j < 3; j++) {
      const r = Math.min(h - 1, Math.max(0, iy + j - 1)) * w; let q = 0;
      for (let i = 0; i < 3; i++) { let c = ix + i - 1; c = wrap ? (c + w) % w : Math.min(w - 1, Math.max(0, c)); q += data[r + c] * wx[i]; }
      s += q * wy[j];
    }
    return s;
  }
  base(lat, lon) {
    let h = this.spline(this.e, (lon + 180) / 360 * this.e.w - .5, (90 - lat) / 180 * this.e.h - .5, true);
    const u = (lon - 5) / 12, v = (49 - lat) / 5.5;
    if (u > 0 && u < 1 && v > 0 && v < 1) {
      let k = Math.min(1, Math.min(u, 1 - u) * 12, Math.min(v, 1 - v) * 8); k *= k * (3 - 2 * k);
      h += (this.spline(this.a, u * this.a.w - .5, v * this.a.h - .5) - h) * k;
    }
    return h;
  }
  /** Bodenhoehe in Metern ueber dem heutigen Meeresspiegel */
  height(d) {
    const [lat, lon] = dirLL(d); let h = this.base(lat, lon);
    const x = d[0] * R, y = d[1] * R, z = d[2] * R, k = Math.min(1, Math.abs(h) / 4);
    h += k * (noise(x / 71, y / 71, z / 71) * (1.6 + Math.min(4, Math.abs(h) * .06)) + noise(x / 19, y / 19, z / 19) * .75 + noise(x / 5.3, y / 5.3, z / 5.3) * .14);
    if (this.flat && dot(d, HOME) > .9999982) { let t = Math.min(1, Math.max(0, (arc(d, HOME) - 15) / 26)); t *= t * (3 - 2 * t); h = this.homeH + (h - this.homeH) * t; }
    return h;
  }
  climate(d) { // [trocken, tropisch, eis]
    const [lat, lon] = dirLL(d), { w, h, data } = this.c;
    const px = (lon + 180) / 360 * w - .5, py = Math.min(h - 1.001, Math.max(0, (90 - lat) / 180 * h - .5));
    const ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy, o = [0, 0, 0], x0 = (ix + w) % w, x1 = (ix + 1) % w;
    for (let c = 0; c < 3; c++) o[c] = ((data[(iy * w + x0) * 3 + c] * (1 - fx) + data[(iy * w + x1) * 3 + c] * fx) * (1 - fy)
      + (data[((iy + 1) * w + x0) * 3 + c] * (1 - fx) + data[((iy + 1) * w + x1) * 3 + c] * fx) * fy) / 255;
    return o;
  }
  biome(d, h = this.height(d)) {
    if (h < 0) return 5;
    const [r, g, b] = this.climate(d);
    if (b > .45 || h > 52) return 4; if (r > .45) return 3; if (g > .45) return 2;
    return Math.abs(dirLL(d)[0]) > 52 || h > 24 ? 1 : 0;
  }
  // Minimum/Maximum der Hoehe je Wuerfelzelle bis Tiefe 8
  pyramid() {
    const N = 256, lo = [], hi = [], t = [0, 0, 0], { w, h, data } = this.e;
    let a = new Float32Array(6 * N * N).fill(1e9), b = new Float32Array(6 * N * N).fill(-1e9);
    for (let f = 0, i = 0; f < 6; f++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++)
      for (const [p, q] of [[.1, .1], [.9, .1], [.5, .5], [.1, .9], [.9, .9]]) {
        faceDir(f, (x + p) / N, (y + q) / N, t); const [la, lo_] = dirLL(t);
        const v = data[Math.min(h - 1, Math.floor((90 - la) / 180 * h)) * w + Math.min(w - 1, Math.floor((lo_ + 180) / 360 * w))];
        if (v < a[i]) a[i] = v; if (v > b[i]) b[i] = v;
      }
    for (let i = 0; i < a.length; i++) { a[i] -= 3; b[i] += 3; }
    lo[8] = a; hi[8] = b;
    for (let d = 7; d >= 0; d--) {
      const n = 2 ** d, A = new Float32Array(6 * n * n), B = new Float32Array(6 * n * n);
      for (let f = 0; f < 6; f++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const k = f * 4 * n * n, r = (2 * y) * 2 * n + 2 * x + k, s = r + 2 * n, i = f * n * n + y * n + x;
        A[i] = Math.min(lo[d + 1][r], lo[d + 1][r + 1], lo[d + 1][s], lo[d + 1][s + 1]);
        B[i] = Math.max(hi[d + 1][r], hi[d + 1][r + 1], hi[d + 1][s], hi[d + 1][s + 1]);
      }
      lo[d] = A; hi[d] = B;
    }
    this.lo = lo; this.hi = hi;
  }
  range(f, d, x, y) {
    if (d > 8) { x >>= d - 8; y >>= d - 8; d = 8; }
    const n = 2 ** d, i = f * n * n + y * n + x; return [this.lo[d][i], this.hi[d][i]];
  }
  // Restwasser als Funktion des Meeresspiegels
  hypsometry() {
    const B = 720, { w, h, data } = this.e, cnt = new Float64Array(B); this.deep = 0;
    for (let y = 0; y < h; y += 4) { const A = Math.cos((90 - (y + .5) / h * 180) * Math.PI / 180) * (2 * Math.PI ** 2 * R * R) * 16 / (w * h);
      for (let x = 0; x < w; x += 4) { const v = data[y * w + x]; if (v < 0) { cnt[Math.min(B - 1, Math.floor(-v * 4))] += A; this.deep = Math.min(this.deep, v); } } }
    this.vol = new Float64Array(B + 1); let area = 0; // vol[i]: Wasser unterhalb der Tiefe i/4
    for (let i = B - 1; i >= 0; i--) { area += cnt[i]; this.vol[i] = this.vol[i + 1] + area * .25; }
    this.ocean = this.vol[0];
  }
  seaLevel(removed) {
    const left = this.ocean - removed; if (left <= 0) return -200;
    let a = 0, b = this.vol.length - 1; while (b - a > 1) { const m = (a + b) >> 1; this.vol[m] >= left ? a = m : b = m; }
    return -(a + (this.vol[a] - left) / Math.max(1e-9, this.vol[a] - this.vol[b])) / 4;
  }
}
