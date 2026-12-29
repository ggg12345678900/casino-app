// Roboterflotte: arbeitet sich vom Leuchtfeuer nach aussen und traegt die Erde wirklich ab.
import * as THREE from '../vendor/three.module.js';
import { ROBOTS } from './economy.js'; import { robotModel } from './models.js';
import { R, MAXD, HOME, cellArea, cellKey, faceDir, dot, dist, norm, tangent, move, cross } from './geo.js';
const FLYER = { libelle: 2.2, rochen: 16, qualle: 120 };
const levelFor = a => Math.min(MAXD - 2, Math.max(2, Math.round(Math.log2(Math.PI / 2 * R / Math.sqrt(Math.max(1e-3, a))))));

export class Fleet {
  constructor(scene, world, peel, eco, sea) {
    Object.assign(this, { scene, world, peel, eco, sea, busy: new Set(), types: ROBOTS.map(r => ({ r, agents: [], wait: 0 })), mapAcc: 0, onPlace: null, home: HOME, t: 0 });
  }
  want(kind, sea) {
    return (f, d, x, y) => {
      const [lo, hi] = this.world.range(f, d, x, y); if (kind === 'sea' ? lo > 0 : hi < sea) return false;
      if (d < 9) return true; const n = 2 ** d, h = this.world.height(faceDir(f, (x + .5) / n, (y + .5) / n)); return kind === 'sea' ? h < 0 : h > sea;
    };
  }
  // ein Arbeitsschritt: Zelle abtragen, Material ins Lager
  harvest(f, d, x, y) {
    const g = this.peel.fill(f, d, x, y); if (!g) return 0; const n = 2 ** d;
    this.eco.store(g, g * this.val(faceDir(f, (x + .5) / n, (y + .5) / n)) * 1.15 ** this.eco.lv('sorte')); return g;
  }
  spot(kind) { // Ausgangspunkt der Suche
    const b = this.eco.s.beacon || HOME; if (kind === 'moss') return b;
    const k = kind + b.join(); if (this.coastK !== k) { this.coastK = k; const c = this.peel.constructor.prototype.nearest.call({ val: new Int32Array(8) }, 11, b, (f, d, x, y) => { const [lo] = this.world.range(f, d, x, y); if (lo > this.sea() - 1.5) return false; if (d < 9) return true; const n = 2 ** d; return this.world.height(faceDir(f, (x + .5) / n, (y + .5) / n)) < Math.min(-1.5, this.sea() - 1); }); this.coast = c ? faceDir(c[0], (c[2] + .5) / 2 ** 11, (c[3] + .5) / 2 ** 11) : b; }
    return this.coast;
  }
  job(t, a, rate) {
    const k = t.r.kind, L = levelFor(rate * 4), c = this.peel.nearest(L, this.spot(k), this.want(k, this.sea()), this.busy); if (!c) return false;
    const key = cellKey(...c); this.busy.add(key); const left = cellArea(L, c[2], c[3]) * (1 - this.peel.fraction(...c));
    a.job = { c, key, p: 0, done: 0, dur: Math.max(.6, left / rate), from: a.dir, go: Math.min(1.2, .25 + dist(a.dir, faceDir(c[0], (c[2] + .5) / 2 ** L, (c[3] + .5) / 2 ** L)) * R / 60) }; a.size = Math.PI / 2 * R / 2 ** L; return true;
  }
  sub(j, i) { const [f, d, x, y] = j.c, row = i >> 2, col = row & 1 ? 3 - (i & 3) : i & 3; return [f, d + 2, x * 4 + col, y * 4 + row]; }
  update(dt, cam) {
    this.t += dt; const e = this.eco; let water = 0;
    for (const t of this.types) {
      const n = e.s.bots[t.r.id] || 0, rate = e.rate(t.r), k = t.r.kind, vis = Math.min(k === 'moss' || k === 'sea' ? 10 : 6, n);
      while (t.agents.length < vis) { const m = robotModel(t.r.id); m.visible = false; this.scene.add(m); t.agents.push({ m, dir: k === 'moss' || k === 'map' ? HOME : this.spot(k), fwd: [0, 1, 0], i: t.agents.length, size: 1 }); }
      while (t.agents.length > vis) { const a = t.agents.pop(); this.scene.remove(a.m); if (a.job) this.busy.delete(a.job.key); }
      if (!n) continue;
      if (k === 'water') water += rate * dt;
      if (k === 'map') { this.mapAcc = Math.min(40, this.mapAcc + rate * dt); let g = 12; while (this.mapAcc >= 1 && g--) { const q = e.autoPlace(); if (!q) { this.mapAcc = Math.min(this.mapAcc, 1); break; } this.mapAcc--; this.onPlace?.(q); } }
      t.wait -= dt;
      for (const a of t.agents) {
        if (k === 'moss' || k === 'sea') {
          if (!a.job) { if (t.wait > 0) continue; if (!this.job(t, a, rate / vis)) { t.wait = 4; continue; } }
          const j = a.job; if (j.go > 0) { j.go -= dt; const s0 = this.sub(j, 0), T = faceDir(s0[0], (s0[2] + .5) / 2 ** s0[1], (s0[3] + .5) / 2 ** s0[1]); this.step(a, norm(a.dir.map((v, i) => v + (T[i] - v) * Math.min(1, dt / Math.max(dt, j.go + dt))))); }
          else {
            j.p += dt / j.dur; const q = Math.min(16, Math.floor(j.p * 16)); while (j.done < q) this.harvest(...this.sub(j, j.done++));
            const i0 = Math.min(15, q), i1 = Math.min(15, i0 + 1), w = Math.min(1, j.p * 16 - q), A = this.sub(j, i0), B = this.sub(j, i1), N = 2 ** A[1]; this.step(a, faceDir(A[0], (A[2] + (B[2] - A[2]) * w + .5) / N, (A[3] + (B[3] - A[3]) * w + .5) / N));
            if (j.done >= 16) { this.busy.delete(j.key); a.job = null; }
          }
        } else { // schwimmt oder krabbelt gemuetlich im Kreis
          const c = k === 'map' ? HOME : this.spot(k), r = k === 'map' ? 5.6 + a.i * .5 : 5 + a.i * 4, w = this.t * (k === 'map' ? .5 : .16) + a.i * 1.9, x = tangent([0, 1, 0], c), y = cross(c, x);
          this.step(a, move(c, norm([0, 1, 2].map(i => x[i] * Math.cos(w) + y[i] * Math.sin(w))), r)); a.size = k === 'map' ? 1 : t.r.id === 'otter' ? 5 : 16;
        }
        this.draw(t, a, cam);
      }
    }
    return water;
  }
  step(a, d) { if (dist(d, a.dir) > 1e-7) { const f = tangent([d[0] - a.dir[0], d[1] - a.dir[1], d[2] - a.dir[2]], d); a.fwd = norm(a.fwd.map((v, i) => v * .8 + f[i] * .2)); a.dir = d; } }
  draw(t, a, cam) {
    const s = Math.max(1, a.size * .16) * (t.r.kind === 'water' ? .9 : 1), D = dist(a.dir.map(v => v * R), cam); a.m.visible = D < s * 500 + 60; if (!a.m.visible) return;
    const sw = t.r.kind === 'water', h = sw ? this.sea() - .25 * s : Math.max(this.world.height(a.dir), t.r.kind === 'sea' ? -1e9 : this.sea()), fl = FLYER[t.r.id] ? Math.max(FLYER[t.r.id], s * .8) : 0, b = Math.sin(this.t * (fl || sw ? 1.6 : 11) + a.i * 2), y = R + h + fl + b * .04 * s;
    a.m.position.set(a.dir[0] * y - cam[0], a.dir[1] * y - cam[1], a.dir[2] * y - cam[2]); a.m.scale.setScalar(s);
    const f = tangent(a.fwd, a.dir), r = cross(a.dir, f), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...r), new THREE.Vector3(...a.dir), new THREE.Vector3(...f)); a.m.quaternion.setFromRotationMatrix(m); a.m.rotateZ(b * (fl ? .06 : .05));
    if (t.r.id === 'igel') a.m.rotateX(0); if (a.m.wings) for (const w of a.m.wings) w.rotation.z = w.side * Math.sin(this.t * (w.slow ? 2.4 : 45)) * .4;
  }
  release() { for (const t of this.types) for (const a of t.agents) if (a.job) { this.busy.delete(a.job.key); a.job = null; } this.coastK = null; }
  reset() { this.release(); for (const t of this.types) { for (const a of t.agents) this.scene.remove(a.m); t.agents = []; } }
  /** Ertrag fuer die Zeit ohne Spieler. Liefert {area, water, placed} */
  offline(sec) {
    let area = 0, water = 0; const e = this.eco;
    for (const { r } of this.types) {
      const v = e.rate(r); if (!v) continue; if (r.kind === 'water') { water += v * sec; continue; } if (r.kind === 'map') continue;
      let left = v * sec, L = levelFor(left / 90); const w = this.want(r.kind, this.sea()); for (let i = 0; i < 400 && left > 0; i++) { let c = this.peel.nearest(L, this.spot(r.kind), w); if (!c) break; const n = cellArea(L, c[2], c[3]) * (1 - this.peel.fraction(...c)); if (n > left * 1.5 && L < 15) { L++; continue; } const g = this.harvest(...c); area += g; left -= g; if (!g) break; }
    }
    let placed = 0, pay = 0; const sp = ROBOTS.find(r => r.kind === 'map'); let k = Math.min(600, Math.floor(e.rate(sp) * sec)); while (k-- > 0) { const q = e.autoPlace(); if (!q) break; placed++; pay += q.pay; }
    return { area, water, placed, pay };
  }
}
