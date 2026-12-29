// Bewuchs: Moosbueschel ganz nah, Fantasiebaeume und Tang bis zum Horizont, Wolken.
import * as THREE from '../vendor/three.module.js';
import { LIGHT, mossColor } from './terrain.js';
import { R, faceDir, dirFace, hash, noise, dist, norm, cross } from './geo.js';

const VS = body => /* glsl */`
attribute vec3 aPos; attribute vec4 aR; attribute float aLive; attribute vec3 aCol; uniform float uTime; uniform vec3 uC;
varying vec3 vP, vN, vUp, vCol; varying float vT;
vec3 rot(vec3 p, vec3 x, vec3 up, vec3 z){ return x*p.x + up*p.y + z*p.z; }
void main(){
  vec3 up = normalize(uC + aPos), r = normalize(cross(up, vec3(.31,.87,.38))), f = cross(r, up);
  float c = cos(aR.x), s = sin(aR.x); vec3 X = r*c + f*s, Z = f*c - r*s; vec3 q = position; ${body}
  vec4 w = modelMatrix*vec4(aPos + rot(q, X, up, Z), 1.); vP = w.xyz; vUp = up; gl_Position = projectionMatrix*viewMatrix*w; }`;
const TUFT_V = VS(/* glsl */`
  float k = aLive*aR.y; vT = q.y; q *= vec3(.55+.45*aR.y, 1., .55+.45*aR.y)*k; q.y *= aR.w;
  float g = sin(uTime*1.3 + dot(aPos, vec3(.7,.5,.9)))*.5 + sin(uTime*2.7 + aR.z*30.)*.25; q.x += g*vT*vT*.055; q.z += g*vT*vT*.03;
  vN = normalize(up*1.2 + rot(vec3(position.x,0.,position.z)*2., X, up, Z)); vCol = aCol*(.8+.4*aR.z);`);
const TUFT_F = /* glsl */`varying vec3 vP, vN, vUp, vCol; varying float vT; uniform float uTime; ${LIGHT}
void main(){ vec3 up = normalize(vUp); float tip = smoothstep(.5,1.,vT), night = 1.-smoothstep(-.12,.12,dot(up,uSun));
  vec3 a = mix(vCol*.42, vCol*1.08, smoothstep(0.,.75,vT)); a = mix(a, vCol*.5+vec3(.50,.50,.42), tip*.55);
  vec3 c = lit(a, normalize(vN), up, 0., normalize(vP)); c += (vCol*.7+.25)*night*(tip*.9+.12*vT); gl_FragColor = vec4(fogged(c, vP, up), 1.); }`;
const TREE_V = VS(/* glsl */`
  q *= aR.y*aLive; vT = color.a; float g = sin(uTime*.9 + aR.z*40.)*.012*position.y; q.x += g*position.y*aR.y*.12;
  vN = normalize(rot(normal, X, up, Z)); vCol = mix(color.rgb, color.rgb*(aCol*1.7), color.a);`).replace('attribute vec3 aPos;', 'attribute vec3 aPos; attribute vec4 color;');
const TREE_F = /* glsl */`varying vec3 vP, vN, vUp, vCol; varying float vT; ${LIGHT}
void main(){ vec3 up = normalize(vUp); float night = 1.-smoothstep(-.12,.12,dot(up,uSun)); vec3 c = lit(vCol, normalize(vN), up, 0., normalize(vP)); c += vCol*night*vT*.22; gl_FragColor = vec4(fogged(c, vP, up), 1.); }`;

function tuft() { // sieben weiche Wedel mit Leuchtkoepfchen
  const p = [], n = 7;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + .3, l = .55 + .45 * ((i * 37 % 10) / 10), o = .05 + .13 * (i / n), w = .028, c = Math.cos(a), s = Math.sin(a), b = (t, x) => { const e = o + t * t * .26 * l; return [c * e - s * x, t * l, s * e + c * x]; };
    const [A, B, C, D, E] = [b(0, -w), b(0, w), b(.55, -w * 1.1), b(.55, w * 1.1), b(.92, 0)]; p.push(...A, ...B, ...D, ...A, ...D, ...C, ...C, ...D, ...E);
    const k = b(.9, -w * 1.5), m = b(.9, w * 1.5), t = b(1.03, 0), u = b(.80, 0); p.push(...u, ...m, ...t, ...u, ...t, ...k);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g;
}
function merge(parts) { // [Geometrie, Farbe, faerbbar]
  const P = [], Nn = [], C = [];
  for (const [g0, col, t] of parts) { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); P.push(...g.attributes.position.array); Nn.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(...col, t); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); return g;
}
const cyl = (a, b, h, x, y, z, s = 6) => new THREE.CylinderGeometry(a, b, h, s, 1).translate(x, y + h / 2, z), ico = (r, x, y, z, sy = 1, d = 1) => new THREE.IcosahedronGeometry(r, d).scale(1, sy, 1).translate(x, y, z);
const bark = [.36, .22, .30], W = [.92, .92, .92];
export const TREE_GEO = [
  merge([[cyl(.10, .18, 1.9, 0, 0, 0), bark, 0], [ico(1.05, 0, 2.5, 0, .55), W, 1], [ico(.8, .15, 3.25, .1, .5), [1.1, 1.1, 1.1], 1], [ico(.5, -.05, 3.85, 0, .5), [1.3, 1.3, 1.3], 1]]),               // Tellerbaum
  merge([[cyl(.09, .15, .9, 0, 0, 0, 5), bark, 0], [cyl(.32, .95, 1.1, 0, .8, 0, 7), W, 1], [cyl(.22, .72, 1.1, .05, 1.7, 0, 7), [1.1, 1.1, 1.1], 1], [cyl(0, .5, 1.5, .02, 2.6, .03, 7), [1.25, 1.25, 1.25], 1]]), // Laternentanne
  merge([[cyl(.12, .22, 3.4, 0, 0, 0), bark, 0], [ico(1.5, 0, 3.7, 0, .28), W, 1], [ico(.95, .6, 3.2, .6, .3), [.8, .8, .8], 1], [ico(.8, -.8, 3.0, -.4, .3), [1.2, 1.2, 1.2], 1], [ico(.22, .5, 2.7, -.5, 1, 0), [1.5, 1.4, .7], 0]]), // Schirmriese
  merge([[ico(.42, 0, .5, 0, 1.4), W, 1], [ico(.26, .42, .75, .1, 1.5), [1.15, 1.15, 1.15], 1], [ico(.18, -.32, .7, -.12, 1.3), [.85, .85, .85], 1], [ico(.12, 0, 1.15, 0, 1, 0), [1.4, .5, .6], 0]]), // Wuestenknolle
  merge([[new THREE.ConeGeometry(.28, 2.1, 5).rotateZ(.14).translate(0, .95, 0), [.86, .92, 1.1], 1], [new THREE.ConeGeometry(.2, 1.4, 5).rotateZ(-.5).translate(.45, .55, .1), [.95, 1, 1.1], 1], [new THREE.ConeGeometry(.16, 1.1, 5).rotateX(.5).translate(-.1, .42, .4), W, 1]]), // Eiszapfenbusch
  merge([[cyl(.05, .12, 1.6, 0, 0, 0, 5), W, 1], [cyl(.04, .09, 1.2, .3, .1, .1, 5), [1.1, 1.1, 1.1], 1], [ico(.3, 0, 1.75, 0, .7), [1.3, 1.1, .8], 1], [ico(.22, .3, 1.35, .1, .7), [1.2, 1, .9], 1], [cyl(.03, .08, 1.5, -.25, 0, -.2, 5), [.9, .9, .9], 1], [ico(.2, -.25, 1.6, -.2, .7), [1.4, 1, .9], 1]]), // Tangleuchter
];
const cloudGeo = merge([[ico(1, 0, 0, 0, .55), W, 0], [ico(.75, 1.05, -.08, .15, .55), W, 0], [ico(.68, -1.0, -.1, -.1, .5), W, 0], [ico(.55, .3, .25, -.55, .6), W, 0], [ico(.5, -.4, .2, .55, .55), W, 0]]);

export class Flora {
  constructor(scene, world, peel, terrain, shared) {
    Object.assign(this, { scene, world, peel, terrain, u: shared, tufts: new Map(), trees: new Map(), detail: 1, tgeo: tuft(), falls: [], onFell: null });
    const order = [...Array(1024).keys()]; for (let i = 1023; i > 0; i--) { const j = Math.floor(hash(i, 5, 9) * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } this.order = order;
    this.mkClouds();
  }
  mat(v, f, C) { return new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...this.u, uC: { value: new THREE.Vector3(...C) } }, side: THREE.DoubleSide }); }
  inst(base, n, o, mat) {
    const g = new THREE.InstancedBufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    const A = (k, a, s) => { const b = new THREE.InstancedBufferAttribute(a, s); g.setAttribute(k, b); return b; };
    A('aPos', o.pos, 3); A('aR', o.r, 4); A('aCol', o.col, 3); const live = A('aLive', o.live, 1); live.setUsage(THREE.DynamicDrawUsage); g.instanceCount = n;
    const m = new THREE.Mesh(g, mat); m.frustumCulled = true; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), o.rad); this.scene.add(m); return { ...o, mesh: m, live, n };
  }
  mkTuft(c) {
    const P = c.mesh.geometry.attributes, pos = new Float32Array(3072), r = new Float32Array(4096), col = new Float32Array(3072), live = new Float32Array(1024), V = 33, cells = this.order;
    for (let k = 0; k < 1024; k++) {
      const q = cells[k], i = q & 31, j = q >> 5, a = hash(c.x * 32 + i, c.y * 32 + j, c.f), b = hash(c.y * 32 + j, c.f + 7, c.x * 32 + i), u = .15 + .7 * a, v = .15 + .7 * b, p = j * V + i;
      for (let z = 0; z < 3; z++) { const g = (A, w) => (A.array[p * 3 + w] * (1 - u) + A.array[(p + 1) * 3 + w] * u) * (1 - v) + (A.array[(p + V) * 3 + w] * (1 - u) + A.array[(p + V + 1) * 3 + w] * u) * v; pos[k * 3 + z] = g(P.position, z); col[k * 3 + z] = g(P.aMoss, z); }
      const warm = Math.max(0, col[k * 3] - col[k * 3 + 1]) * 1.1, cold = Math.max(0, col[k * 3] - .5) * (col[k * 3 + 2] > .7 ? 1 : 0);
      r[k * 4] = a * 6.28; r[k * 4 + 1] = .62 + .5 * b; r[k * 4 + 2] = hash(q, c.x, c.y); r[k * 4 + 3] = .62 * (1 - Math.min(.55, warm)) * (1 - Math.min(.6, cold)) * (.8 + .5 * noise(c.x + i / 32, c.y + j / 32, c.f));
    }
    const t = this.inst(this.tgeo, 1024, { pos, r, col, live, rad: 9 }, this.mat(TUFT_V, TUFT_F, c.C)); t.c = c; this.liveTuft(t); return t;
  }
  liveTuft(t) { const d = t.c.data, L = t.live.array; for (let k = 0; k < 1024; k++) { const q = this.order[k]; L[k] = 1 - d[((q >> 5) + 1) * 34 + (q & 31) + 1] / 255; } t.live.needsUpdate = true; t.stamp = t.c.tex.version; }
  treeKind(d, h, c) { if (h < -1) return 5; if (h < .8) return -1; const [r, g, b] = c; if (b > .45 || h > 40) return 4; if (r > .4) return 3; if (g > .4) return 2; return Math.abs(d[1]) > .78 || h > 15 ? 1 : 0; }
  mkTrees(f, x, y) {
    const n = 2 ** 9, G = 28, cd = faceDir(f, (x + .5) / n, (y + .5) / n), C = cd.map(z => z * R), cl = this.world.climate(cd), by = new Map(), forest = noise(cd[0] * 140, cd[1] * 140, cd[2] * 140);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const a = hash(x * G + i, y * G + j, f + 11), b = hash(y * G + j, x * G + i, f + 3), e = hash(x * G + i, f + 5, y * G + j), d = faceDir(f, (x + (i + .15 + .7 * a) / G) / n, (y + (j + .15 + .7 * b) / G) / n);
      const patch = forest * .5 + noise(d[0] * 900, d[1] * 900, d[2] * 900) * .8; if (e > .05 + Math.max(0, patch) * .42) continue; // Waelder und Lichtungen
      const h = this.world.height(d), k = this.treeKind(d, h, cl); if (k < 0 || (k === 3 && e > .06) || (k === 4 && e > .07) || dist(d, this.home) * R < 17) continue;
      if (!by.has(k)) by.set(k, []); by.get(k).push([d, h, a, b, e]);
    }
    const sets = [];
    for (const [k, l] of by) {
      const m = l.length, o = { pos: new Float32Array(m * 3), r: new Float32Array(m * 4), col: new Float32Array(m * 3), live: new Float32Array(m), rad: 62, dirs: l.map(t => t[0]) };
      l.forEach(([d, h, a, b], i) => { for (let z = 0; z < 3; z++) o.pos[i * 3 + z] = d[z] * (R + h) - C[z]; o.r.set([a * 6.28, (k === 5 ? 1 : .85) + b * .9, a, 0], i * 4); const c = mossColor(this.world, d, h, this.terrain.tint), s = [1.25, .55, .75][Math.floor(b * 3)]; o.col.set(k === 0 ? [c[0] * .5 + .42 * s, c[1] * .55 + .1, c[2] * .55 + .14] : c, i * 3); o.live[i] = 1; });
      const t = this.inst(TREE_GEO[k], m, o, this.mat(TREE_V, TREE_F, C)); t.kind = k; sets.push(t);
    }
    const t = { sets, C, dir: cd, dirty: true, first: true }; this.liveTrees(t); return t;
  }
  liveTrees(t) {
    for (const s of t.sets) { let ch = false; s.dirs.forEach((d, i) => { const L = s.live.array; if (L[i] && this.peel.at(d) > .5) { L[i] = 0; ch = true; if (!t.first && this.onFell) this.onFell(d, s.kind, [s.pos[i * 3] + t.C[0], s.pos[i * 3 + 1] + t.C[1], s.pos[i * 3 + 2] + t.C[2]], s.r[i * 4 + 1], [s.col[i * 3], s.col[i * 3 + 1], s.col[i * 3 + 2]]); } }); if (ch) s.live.needsUpdate = true; }
    t.dirty = t.first = false;
  }
  touch(dir, r) { for (const t of this.trees.values()) if (dist(t.dir, dir) * R < r + 62) t.dirty = true; }
  kill(t) { for (const s of t.sets || [t]) { this.scene.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh.material.dispose(); } }
  clear() { for (const m of [this.tufts, this.trees]) { for (const t of m.values()) this.kill(t); m.clear(); } }
  mkClouds() {
    const m = this.mat(VS(`q *= aR.y*vec3(1.4,.8+.3*aR.w,1.); vT = 1.; vN = normalize(rot(normal, X, up, Z)); vCol = vec3(.98,.95,.93);`).replace('attribute vec3 aPos;', 'attribute vec3 aPos; attribute vec4 color;'), /* glsl */`varying vec3 vP, vN, vUp, vCol; varying float vT; ${LIGHT} void main(){ vec3 up=normalize(vUp); vec3 n=normalize(vN); vec3 c=lit(vCol,normalize(n+up*.6),up,0.,normalize(vP)); c+=vec3(.10,.07,.10)*smoothstep(-.1,.2,dot(up,uSun)); gl_FragColor=vec4(fogged(c,vP*.45,up),1.); }`, [0, 0, 0]);
    const n = 360; this.clouds = this.inst(cloudGeo, 0, { pos: new Float32Array(n * 3), r: new Float32Array(n * 4), col: new Float32Array(n * 3), live: new Float32Array(n).fill(1), rad: 1e5 }, m); this.cloudKey = '';
  }
  updClouds(dir, cam, alt) {
    const [f, a, b] = dirFace(dir), n = 2 ** 7, X = Math.floor(a * n), Y = Math.floor(b * n), key = f + ':' + X + ':' + Y, c = this.clouds; c.mesh.visible = alt < 9000;
    if (key !== this.cloudKey) {
      this.cloudKey = key; let k = 0; const C = dir.map(z => z * R); this.cloudC = C; c.mesh.material.uniforms.uC.value.set(...C);
      for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) {
        const x = X + i, y = Y + j; if (x < 0 || y < 0 || x >= n || y >= n || k >= 360) continue; const h = hash(x, y, f + 40), g = hash(y, f + 41, x); if (h > .62) continue;
        const d = faceDir(f, (x + g) / n, (y + h) / n), q = R + 215 + 90 * g; for (let z = 0; z < 3; z++) c.pos[k * 3 + z] = d[z] * q - C[z]; c.r.set([h * 9, 22 + 52 * g * (1.2 - h), h, g], k * 4); k++;
      }
      c.mesh.geometry.instanceCount = k; for (const q of ['aPos', 'aR']) c.mesh.geometry.attributes[q].needsUpdate = true;
    }
    c.mesh.position.set(this.cloudC[0] - cam[0], this.cloudC[1] - cam[1], this.cloudC[2] - cam[2]);
  }
  update(cam, dir, alt) {
    const D = this.detail, near = alt < 60 ? 46 * D + 6 : 0, t0 = performance.now(), keep = new Set();
    for (const c of this.terrain.leaves) if (c.d === 12 && near) {
      const p = c.mesh.position, d = Math.max(0, p.length() - 6); if (d > near) continue; const k = c.f + ':' + c.x + ':' + c.y; let t = this.tufts.get(k);
      if (t && t.c !== c) { this.kill(t); this.tufts.delete(k); t = null; }
      if (!t) { if (performance.now() - t0 > 3) { continue; } t = this.mkTuft(c); this.tufts.set(k, t); }
      keep.add(k); if (t.stamp !== c.tex.version) this.liveTuft(t); t.mesh.position.copy(p); t.mesh.visible = c.mesh.visible;
      t.mesh.geometry.instanceCount = Math.floor(1024 * (d < 14 ? 1 : d < 26 ? .62 : .34));
    }
    for (const [k, t] of this.tufts) if (!keep.has(k)) { t.mesh.visible = false; if ((t.idle = (t.idle || 0) + 1) > 120) { this.kill(t); this.tufts.delete(k); } } else t.idle = 0;
    // Baeume
    const rad = alt < 1500 ? (520 + alt * .4) * (.5 + .5 * D) : 0, [f, a, b] = dirFace(dir), n = 2 ** 9, X = Math.floor(a * n), Y = Math.floor(b * n), w = Math.ceil(rad / 60), want = [];
    if (rad) for (let j = -w; j <= w; j++) for (let i = -w; i <= w; i++) { const x = X + i, y = Y + j; if (x < 0 || y < 0 || x >= n || y >= n) continue; const e = Math.hypot(i, j) * 70; if (e < rad) want.push([e, f + ':' + x + ':' + y, x, y]); }
    want.sort((p, q) => p[0] - q[0]); const kt = new Set(); this.treePending = 0;
    for (const [, k, x, y] of want) { kt.add(k); if (!this.trees.has(k)) { if (performance.now() - t0 > 5) { this.treePending++; continue; } this.trees.set(k, this.mkTrees(f, x, y)); } }
    for (const [k, t] of this.trees) {
      if (!kt.has(k)) { this.kill(t); this.trees.delete(k); continue; } if (t.dirty) this.liveTrees(t);
      for (const s of t.sets) s.mesh.position.set(t.C[0] - cam[0], t.C[1] - cam[1], t.C[2] - cam[2]);
    }
    this.updClouds(dir, cam, alt);
  }
}
