// Gelaende: Kacheln in 11 Detailstufen, vom Moosbueschel bis zur ganzen Kugel.
import * as THREE from '../vendor/three.module.js';
import { R, faceDir, dot, cross, norm, dist } from './geo.js';

export const LIGHT = /* glsl */`
uniform vec3 uSun; uniform float uFog, uAlt; uniform vec3 uCamUp;
vec3 lit(vec3 alb, vec3 n, vec3 up, float spec, vec3 v){
  float e = dot(up,uSun), day = smoothstep(-.14,.22,e);
  vec3 sc = mix(vec3(1.05,.52,.30), vec3(1.,.93,.80), smoothstep(.02,.4,e))*day;
  vec3 am = mix(vec3(.13,.13,.27), vec3(.50,.55,.66), day)*(.72+.28*dot(n,up));
  float d = max(dot(n,uSun),0.);
  vec3 h = normalize(uSun - v);
  return alb*(am + sc*d*.95) + sc*spec*pow(max(dot(n,h),0.),48.);
}
vec3 haze(vec3 up, vec3 ray){
  float day = smoothstep(-.16,.2,dot(up,uSun)), s = max(dot(ray,uSun),0.);
  vec3 c = mix(vec3(.055,.06,.14), vec3(.72,.82,.86), day);
  float dusk = smoothstep(-.2,.02,dot(up,uSun))*(1.-smoothstep(.05,.42,dot(up,uSun)));
  return mix(c, vec3(.98,.60,.42), dusk*(.35+.5*s*s));
}
vec3 fogged(vec3 c, vec3 p, vec3 up){
  float d = length(p); vec3 ray = p/d;
  float f = 1.-exp(-d*uFog); return mix(c, haze(uCamUp, ray), f*.92);
}
float h3(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn(vec3 p, float per){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); vec2 o=vec2(0.,1.);
  #define H(a) h3(mod(i+a,per))
  return mix(mix(mix(H(o.xxx),H(o.yxx),f.x),mix(H(o.xyx),H(o.yyx),f.x),f.y),mix(mix(H(o.xxy),H(o.yxy),f.x),mix(H(o.xyy),H(o.yyy),f.x),f.y),f.z); }
`;
const VERT = /* glsl */`
attribute vec3 aMoss; attribute float aH; attribute float aSkirt;
uniform sampler2D uMask; uniform vec3 uC; uniform float uLift; uniform vec3 uOff; uniform float uSea;
varying vec3 vP, vN, vUp, vMoss, vO; varying vec2 vUv; varying float vH;
void main(){
  vec3 up = normalize(uC + position); float m = texture2D(uMask, uv).r;
  vec3 p = position + up*(uLift*(1.-smoothstep(.35,.65,m)) - aSkirt);
  vN = normal; vUp = up; vMoss = aMoss; vUv = uv; vH = aH; vO = position + uOff;
  vec4 w = modelMatrix*vec4(p,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w;
}`;
const FRAG = /* glsl */`
uniform sampler2D uMask; uniform float uFine, uSea, uTime;
varying vec3 vP, vN, vUp, vMoss, vO; varying vec2 vUv; varying float vH;
${LIGHT}
float iso(float h, float s, float w){ float x = h/s, d = fwidth(x); return (1.-smoothstep(0., w, abs(fract(x-.5)-.5)/max(d,1e-5)))*(1.-smoothstep(.12,.45,d)); }
void main(){
  vec3 up = normalize(vUp), n = normalize(vN), ray = normalize(vP); float D = length(vP);
  float m = texture2D(uMask, vUv).r, nz = .5, n2 = .5;
  float fz = .5; if (D < 400.) { nz = vn(vO*2., 512.); n2 = vn(vO*.5, 128.); } if (D < 220.) fz = mix(vn(vO*8., 2048.), .5, smoothstep(90.,220.,D));
  float near = 1.-smoothstep(120.,400.,D); nz = mix(.5,nz,near); n2 = mix(.5,n2,near);
  float k = mix(m, smoothstep(.42,.58, m + (nz-.5)*.32), uFine);
  // blanker Boden: poliertes Kupfer mit eingravierten Hoehenlinien
  float t = clamp(vH/70.,0.,1.);
  vec3 bare = mix(vec3(.79,.43,.33), vec3(.93,.70,.47), smoothstep(0.,.35,t)); bare = mix(bare, vec3(.98,.93,.84), smoothstep(.35,.85,t));
  vec3 bed = mix(vec3(.30,.50,.62), vec3(.20,.17,.42), clamp(-vH/95.,0.,1.)); bare = mix(bed, bare, smoothstep(-.6,.4,vH));
  float ln = max(iso(vH,1.,1.2)*.35, iso(vH,5.,1.6)); ln = max(ln, iso(vH,25.,1.8));
  bare *= (.90+.16*n2+.08*nz); bare = mix(bare, bare*.52, ln*.75);
  // Leuchtmoos
  float e = dot(up,uSun), night = 1.-smoothstep(-.12,.12,e);
  vec3 moss = vMoss*(.60+.34*n2+.30*nz + .55*(fz-.5) + .06); 
  vec3 nn = n;
  if (uFine > .5 && D < 60.) { vec3 g = dFdx(vP), h = dFdy(vP); float a = dFdx(k), b = dFdy(k); vec3 q = cross(h,n), w = cross(n,g); float det = dot(g,q); nn = normalize(abs(det)*n + sign(det)*(a*q + b*w)*.10); }
  vec3 alb = mix(moss, bare, k);
  // Schnittkante zeigt eine dunkle Wurzelschicht
  float edge = smoothstep(.02,.35,k)*(1.-smoothstep(.6,.98,k))*uFine; alb = mix(alb, vec3(.20,.11,.20), edge*.75);
  float wet = 1.-smoothstep(uSea, uSea+.5, vH); alb *= 1.-.3*wet;
  vec3 c = lit(alb, nn, up, k*.38, ray);
  c += vMoss*(1.-k)*night*(.10+.75*pow(nz*n2*2.,2.)*(.8+.2*sin(uTime*.8+n2*20.)));
  gl_FragColor = vec4(fogged(c, vP, up), 1.);
}`;
const WVERT = /* glsl */`
attribute float aH; attribute float aSkirt; uniform vec3 uC, uOff; uniform float uSea;
varying vec3 vP, vUp, vO; varying float vD;
void main(){ vec3 up = normalize(uC + position); vec3 p = position + up*(uSea - aH - aSkirt*.3); vUp = up; vD = uSea - aH; vO = position - up*aH + uOff;
  vec4 w = modelMatrix*vec4(p,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const WFRAG = /* glsl */`
uniform float uTime; varying vec3 vP, vUp, vO; varying float vD;
${LIGHT}
void main(){
  vec3 up = normalize(vUp), ray = normalize(vP); float D = length(vP);
  if (vD < -.4) discard;
  float a = 0., b = 0.; float nr = 1.-smoothstep(60.,500.,D);
  if (nr > 0.) { a = vn(vO*.5+vec3(uTime*.35,0.,uTime*.2), 1024.)-.5; b = vn(vO*1.+vec3(0.,uTime*.6,-uTime*.3), 1024.)-.5; }
  vec3 n = normalize(up + (vec3(a,b,-a)*.32 + vec3(b,-a,a)*.2)*nr);
  vec3 col = mix(vec3(.35,.80,.76), vec3(.10,.42,.60), smoothstep(0.,7.,vD)); col = mix(col, vec3(.07,.15,.36), smoothstep(5.,70.,vD));
  float fr = pow(1.-max(dot(n,-ray),0.),4.);
  vec3 c = lit(col, n, up, .9, ray); c = mix(c, haze(up, reflect(ray,n)), fr*.6);
  float foam = (1.-smoothstep(.0,.55, vD + a*.7 + .12*sin(uTime*1.2+b*9.)))*nr; c = mix(c, lit(vec3(.97,.98,.95),up,up,0.,ray), foam*.85);
  gl_FragColor = vec4(fogged(c, vP, up), mix(.62, .97, smoothstep(0.,5.,vD + fr*4.)));
}`;

export const COLORS = { // Moosfarben je Klima
  wiese: [.16, .62, .52], wald: [.20, .38, .62], tropen: [.56, .24, .50], sand: [.95, .55, .32], eis: [.80, .80, .98], tang: [.44, .60, .22],
};
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], cl = x => Math.min(1, Math.max(0, x));
export function mossColor(world, d, h, tint = 0) {
  if (h < -.3) return mix(COLORS.tang, [.20, .30, .42], cl(-h / 60));
  const [r, g, b] = world.climate(d), la = Math.abs(d[1]);
  let c = mix(COLORS.wiese, COLORS.wald, cl((la - .74) * 7)); c = mix(c, COLORS.wald, cl((h - 14) / 16) * .8); c = mix(c, COLORS.tropen, g); c = mix(c, COLORS.sand, r); c = mix(c, COLORS.eis, Math.max(b, cl((h - 34) / 14)));
  if (tint) { const a = tint * 2.1, s = Math.sin(a) * .57735, k = Math.cos(a), o = (1 - k) / 3; c = mix(c, [.5, .5, .5], .22); c = [c[0] * (k + o) + c[1] * (o - s) + c[2] * (o + s), c[0] * (o + s) + c[1] * (k + o) + c[2] * (o - s), c[0] * (o - s) + c[1] * (o + s) + c[2] * (k + o)].map(cl); }
  return c;
}

const N = 32, LEAF = 12, V = N + 1;
const index = (() => {
  const I = [], id = (i, j) => j * V + i;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1); (i + j) & 1 ? I.push(a, b, d, a, d, c) : I.push(a, b, c, b, d, c); }
  const S = V * V, edge = [];
  for (let k = 0; k < 4; k++) for (let i = 0; i < V; i++) edge.push(k === 0 ? id(i, 0) : k === 1 ? id(N, i) : k === 2 ? id(N - i, N) : id(0, N - i));
  for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) { const p = k * V + i, a = edge[p], b = edge[p + 1], c = S + p, d = S + p + 1; I.push(a, c, b, b, c, d); }
  return { arr: new Uint16Array(I), edge };
})();

export class Terrain {
  constructor(scene, world, peel, shared) {
    this.scene = scene; this.world = world; this.peel = peel; this.u = shared; this.tint = 0; this.queue = []; this.live = []; this.dirty = new Set(); this.frame = 0; this.count = 0; this.k = 2.1;
    this.ib = new THREE.BufferAttribute(index.arr, 1); this.roots = [];
    for (let f = 0; f < 6; f++) this.roots.push(this.node(f, 0, 0, 0));
  }
  node(f, d, x, y) {
    const n = 2 ** d, dir = faceDir(f, (x + .5) / n, (y + .5) / n), size = Math.PI / 2 * R / n;
    return { f, d, x, y, dir, size, kids: null, mesh: null, used: 0, want: false };
  }
  build(c) {
    const { f, d, x, y } = c, n = 2 ** d, w = this.world, C = [c.dir[0] * R, c.dir[1] * R, c.dir[2] * R], G = N + 3;
    const P = new Float64Array(G * G * 3), H = new Float32Array(G * G), D = [], t = [0, 0, 0]; let lo = 1e9, hi = -1e9;
    for (let j = 0, i3 = 0; j < G; j++) for (let i = 0; i < G; i++, i3 += 3) {
      faceDir(f, (x + (i - 1) / N) / n, (y + (j - 1) / N) / n, t); const h = w.height(t), q = R + h; H[j * G + i] = h; lo = Math.min(lo, h); hi = Math.max(hi, h);
      P[i3] = t[0] * q - C[0]; P[i3 + 1] = t[1] * q - C[1]; P[i3 + 2] = t[2] * q - C[2]; D.push([t[0], t[1], t[2]]);
    }
    const S = V * V, T = S + 4 * V, pos = new Float32Array(T * 3), nor = new Float32Array(T * 3), col = new Float32Array(T * 3), uv = new Float32Array(T * 2), ah = new Float32Array(T), sk = new Float32Array(T);
    let rad = 0;
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
      const a = j * V + i, g = (j + 1) * G + i + 1, p = g * 3, l = p - 3, r = p + 3, o = p + G * 3, q = p - G * 3;
      for (let k = 0; k < 3; k++) pos[a * 3 + k] = P[p + k];
      rad = Math.max(rad, Math.hypot(P[p], P[p + 1], P[p + 2]));
      let v = norm(cross([P[r] - P[l], P[r + 1] - P[l + 1], P[r + 2] - P[l + 2]], [P[o] - P[q], P[o + 1] - P[q + 1], P[o + 2] - P[q + 2]])); if (dot(v, D[g]) < 0) v = v.map(z => -z);
      nor.set(v, a * 3); ah[a] = H[g]; uv[a * 2] = (i + 1) / 34; uv[a * 2 + 1] = (j + 1) / 34;
      if (d < 9 || ((i & 3) === 0 && (j & 3) === 0)) col.set(mossColor(w, D[g], H[g], this.tint), a * 3);
    }
    if (d >= 9) for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) if ((i & 3) || (j & 3)) { // Farben zwischen Stuetzstellen
      const i0 = Math.min(i & ~3, N - 4), j0 = Math.min(j & ~3, N - 4), u = (i - i0) / 4, v = (j - j0) / 4;
      for (let k = 0; k < 3; k++) { const q = (a, b) => col[((j0 + b) * V + i0 + a) * 3 + k]; col[(j * V + i) * 3 + k] = (q(0, 0) * (1 - u) + q(4, 0) * u) * (1 - v) + (q(0, 4) * (1 - u) + q(4, 4) * u) * v; }
    }
    index.edge.forEach((e, k) => { const a = S + k; for (let i = 0; i < 3; i++) { pos[a * 3 + i] = pos[e * 3 + i]; nor[a * 3 + i] = nor[e * 3 + i]; col[a * 3 + i] = col[e * 3 + i]; } uv[a * 2] = uv[e * 2]; uv[a * 2 + 1] = uv[e * 2 + 1]; ah[a] = ah[e]; sk[a] = c.size * .035 + .3; });
    const g = new THREE.BufferGeometry(); const A = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s));
    A('position', pos, 3); A('normal', nor, 3); A('aMoss', col, 3); A('uv', uv, 2); A('aH', ah, 1); A('aSkirt', sk, 1); g.setIndex(this.ib); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), rad + 5);
    c.data = new Uint8Array(34 * 34); c.tex = new THREE.DataTexture(c.data, 34, 34, THREE.RedFormat); c.tex.minFilter = c.tex.magFilter = THREE.LinearFilter; c.tex.unpackAlignment = 1;
    const mod = z => ((z % 256) + 256) % 256, own = { uMask: { value: c.tex }, uC: { value: new THREE.Vector3(...C) }, uOff: { value: new THREE.Vector3(...C.map(mod)) }, uLift: { value: d >= 10 ? .17 : 0 }, uFine: { value: d >= 11 ? 1 : 0 } };
    c.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...this.u, ...own }, side: THREE.DoubleSide })); c.C = C; c.lo = lo;
    c.mesh.visible = false; this.scene.add(c.mesh);
    if (lo < .5) { c.water = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: WVERT, fragmentShader: WFRAG, uniforms: { ...this.u, ...own }, transparent: true, side: THREE.DoubleSide })); c.water.renderOrder = 5; c.water.visible = false; this.scene.add(c.water); }
    this.mask(c); this.count++; this.live.push(c);
  }
  mask(c) { this.peel.raster(c.f, c.d, c.x, c.y, c.data); c.tex.needsUpdate = true; }
  free(c) { if (!c.mesh) return; for (const m of [c.mesh, c.water]) if (m) { this.scene.remove(m); m.material.dispose(); } c.mesh.geometry.dispose(); c.tex.dispose(); c.mesh = c.water = c.tex = c.data = null; this.dirty.delete(c); this.count--; }
  /** Bereich hat sich geaendert: betroffene Masken vormerken */
  touch(dir, r) { const q = r / R; for (const c of this.live) if (c.mesh && dist(c.dir, dir) < q + 1.3 / 2 ** c.d) this.dirty.add(c); }
  rebuildAll() { for (const c of this.live) this.free(c); this.live = []; this.roots = this.roots.map(r => this.node(r.f, 0, 0, 0)); }
  update(cam, sea, budget = 5) {
    this.frame++; this.queue.length = 0; const F = this.frame; this.leaves = [];
    for (const c of this.live) if (c.mesh) { c.mesh.visible = false; if (c.water) c.water.visible = false; }
    const camR = Math.hypot(...cam), alt = Math.max(1, camR - R), hz = Math.sqrt(Math.max(0, camR * camR - R * R)) + 2600;
    const far = c => { const s = c.dir, h = R + Math.min(140, Math.max(-20, camR - R)); return Math.max(.1, Math.hypot(cam[0] - s[0] * h, cam[1] - s[1] * h, cam[2] - s[2] * h) - c.size * .72); };
    const ask = (c, D) => { c.used = F; if (!c.mesh) this.queue.push([D / c.size, c]); };
    const show = c => { c.used = F; c.mesh.visible = true; c.mesh.position.set(c.C[0] - cam[0], c.C[1] - cam[1], c.C[2] - cam[2]); if (c.water && c.lo < sea + .5) { c.water.visible = true; c.water.position.copy(c.mesh.position); } this.leaves.push(c); };
    const rec = (c, D) => {
      c.used = F; if (D > hz) return;
      if (c.d < LEAF && (c.d < 2 || D < c.size * this.k)) {
        if (!c.kids) c.kids = [0, 1, 2, 3].map(i => this.node(c.f, c.d + 1, 2 * c.x + (i & 1), 2 * c.y + (i >> 1)));
        const E = c.kids.map(far); let ok = true; c.kids.forEach((k, i) => { k.used = F; if (!k.mesh && !(E[i] > hz)) { ok = false; ask(k, E[i]); } });
        if (ok || !c.mesh) { c.kids.forEach((k, i) => { if (k.mesh || k.kids) rec(k, E[i]); }); if (ok) return; if (!c.mesh) return; }
      }
      if (c.mesh) show(c); else ask(c, D);
    };
    for (const r of this.roots) { r.used = F; rec(r, far(r)); }
    this.queue.sort((a, b) => a[1].d - b[1].d || a[0] - b[0]);
    const t0 = performance.now(); this.pending = this.queue.length;
    for (const [, c] of this.queue) { if (performance.now() - t0 > budget) break; if (!c.mesh) { this.build(c); this.pending--; } }
    let q = 0; for (const c of this.dirty) { if (!c.mesh) { this.dirty.delete(c); continue; } if (!c.mesh.visible && F - c.used > 2) continue; this.mask(c); this.dirty.delete(c); if (++q > 60) break; }
    if (F % 90 === 0) { // Unbenutztes freigeben
      const old = c => F - c.used > (this.count > 900 ? 60 : 600);
      const sweep = c => { if (!c.kids) return; c.kids.forEach(sweep); if (c.kids.every(k => !k.kids && old(k))) { c.kids.forEach(k => this.free(k)); c.kids = null; } }; this.roots.forEach(sweep);
      this.live = this.live.filter(c => c.mesh);
    }
  }
}
