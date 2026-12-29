// Alle Figuren und Geraete aus Grundkoerpern gebaut.
import * as THREE from '../vendor/three.module.js';
const cache = new Map();
const M = (c, o = {}) => { const k = c + JSON.stringify(o); if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .1, flatShading: true, ...o })); return cache.get(k); };
const COP = () => M('#c9764f', { metalness: .55, roughness: .35 }), CRE = () => M('#f6e7d2'), PLUM = () => M('#4a2b52'), MINT = () => M('#5fd3b4'), COR = () => M('#ff7d5e'), SKY = () => M('#5b8fd6'), GLOW = (c = '#ffe9a8') => M(c, { emissive: c, emissiveIntensity: .9 });
const mesh = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, s = 10) => new THREE.CylinderGeometry(a, b, h, s), cone = (r, h, s = 7) => new THREE.ConeGeometry(r, h, s), tor = (r, t, a = Math.PI * 2) => new THREE.TorusGeometry(r, t, 7, 18, a);
const G = (...c) => { const g = new THREE.Group(); g.add(...c); return g; };
const eyes = (y, z, w = .13, r = .07) => G(mesh(ball(r), GLOW(), -w, y, z), mesh(ball(r), GLOW(), w, y, z), mesh(ball(r * .5), PLUM(), -w, y, z + r * .8), mesh(ball(r * .5), PLUM(), w, y, z + r * .8));
const sc = (m, x, y, z) => { m.scale.set(x, y, z); return m; };

const BUILD = {
  schneck: () => { const s = tor(.24, .13), g = G(sc(mesh(ball(.3), MINT(), 0, .14, .05), .7, .45, 1.6), mesh(s, COP(), 0, .5, -.08, 0, Math.PI / 2), mesh(ball(.2), COR(), 0, .5, -.08), eyes(.52, .5, .1, .06)); g.add(mesh(cyl(.02, .02, .34, 5), MINT(), -.1, .36, .46), mesh(cyl(.02, .02, .34, 5), MINT(), .1, .36, .46)); return g; },
  igel: () => { const g = G(sc(mesh(ball(.42), PLUM(), 0, .42, 0), 1, .9, 1.1), mesh(cone(.16, .3), CRE(), 0, .34, .5, Math.PI / 2), mesh(ball(.05), COR(), 0, .34, .67), eyes(.5, .42, .13, .055)); for (let i = 0; i < 22; i++) { const a = i * 2.4, h = .15 + i / 22 * .8, r = Math.sqrt(1 - (h - .1) ** 2) * .42, m = mesh(cone(.05, .26, 4), COP(), Math.cos(a) * r, .42 + h * .4, Math.sin(a) * r - .08); m.lookAt(m.position.x * 3, .42 + (h * .4) * 3, (m.position.z) * 3); m.rotateX(Math.PI / 2); g.add(m); } return g; },
  spinne: () => { const g = G(mesh(ball(.24), SKY(), 0, .5, -.12), mesh(ball(.16), CRE(), 0, .48, .18), eyes(.53, .32, .07, .045)); for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, z = (i % 4 - 1.5) * .16; g.add(mesh(cyl(.02, .02, .5, 4), COP(), s * .32, .58, z * 1.4, 0, 0, s * 1.1), mesh(cyl(.02, .015, .62, 4), COP(), s * .62, .35, z * 1.9, 0, 0, s * .32)); } return g; },
  maulwurf: () => G(sc(mesh(ball(.45), M('#6b5a8e'), 0, .4, 0), .95, .85, 1.35), mesh(cone(.13, .3), COR(), 0, .38, .72, Math.PI / 2), eyes(.58, .48, .15, .05), mesh(cyl(.34, .34, .12), COP(), 0, .75, .05), mesh(cyl(.2, .26, .1), GLOW(), 0, .85, .05), mesh(box(.34, .06, .26), CRE(), -.5, .14, .4, .2, .4), mesh(box(.34, .06, .26), CRE(), .5, .14, .4, .2, -.4)),
  otter: () => G(sc(mesh(ball(.36), M('#a5674a'), 0, .3, 0), .9, .8, 1.9), mesh(ball(.27), M('#b97a58'), 0, .5, .62), eyes(.58, .84, .1, .05), sc(mesh(ball(.13), CRE(), 0, .43, .85), 1.2, .7, .8), sc(mesh(ball(.2), M('#a5674a'), 0, .2, -.85), .5, .35, 2), mesh(cyl(.16, .16, .5), SKY(), 0, .68, -.1, Math.PI / 2), mesh(tor(.17, .035), COP(), 0, .68, .1)),
  libelle: () => { const w = M('#a9ecff', { transparent: true, opacity: .55, side: THREE.DoubleSide }), g = G(mesh(cyl(.07, .04, 1.1, 7), MINT(), 0, .5, -.35, Math.PI / 2), mesh(ball(.17), COR(), 0, .5, .28), eyes(.55, .4, .1, .08)); g.wings = []; for (const [s, z] of [[-1, .1], [1, .1], [-1, -.14], [1, -.14]]) { const p = G(sc(mesh(ball(.5), w, s * .5, 0, 0), 1, .03, .28)); p.position.set(0, .58, z); p.side = s; g.wings.push(p); g.add(p); } return g; },
  krabbe: () => { const g = G(sc(mesh(ball(.45), COR(), 0, .4, 0), 1.35, .6, .95), eyes(.78, .3, .17, .08)); for (const s of [-1, 1]) { g.add(mesh(ball(.2), COR(), s * .75, .5, .45), mesh(cone(.1, .34, 5), CRE(), s * .68, .56, .7, 1.4, 0, .3 * s), mesh(cone(.1, .34, 5), CRE(), s * .86, .5, .7, 1.4, 0, -.3 * s)); for (let i = 0; i < 3; i++) g.add(mesh(cyl(.035, .025, .55, 5), COP(), s * .7, .2, -.25 + i * .2, 0, 0, s * .8)); } return g; },
  bueffel: () => { const g = G(sc(mesh(ball(.5), M('#5a3b63'), 0, .75, -.1), .9, .95, 1.5), mesh(ball(.33), M('#6d4a77'), 0, .72, .72), eyes(.82, 1, .13, .06), mesh(box(1.7, .3, .1), COP(), 0, .2, 1.15, -.4), mesh(tor(.22, .05, Math.PI), CRE(), -.3, .98, .72, 0, 0, 2.2), mesh(tor(.22, .05, Math.PI), CRE(), .3, .98, .72, 0, 0, -2.2)); for (const [x, z] of [[-.3, .35], [.3, .35], [-.3, -.5], [.3, -.5]]) g.add(mesh(cyl(.1, .08, .5, 6), PLUM(), x, .25, z)); return g; },
  wal: () => G(sc(mesh(ball(.6), SKY(), 0, .45, 0), .9, .75, 1.7), sc(mesh(ball(.52), CRE(), 0, .3, .12), .85, .6, 1.65), eyes(.5, .78, .42, .06), sc(mesh(ball(.3), SKY(), 0, .6, -1.2), 1.7, .15, .7), mesh(cyl(.1, .14, .3), COP(), 0, .98, .2), mesh(cone(.24, .35), GLOW('#bdf3ff'), 0, 1.25, .2, Math.PI)),
  rochen: () => { const g = G(sc(mesh(ball(.45), PLUM(), 0, .5, 0), .7, .35, 1.3), eyes(.56, .52, .16, .06), mesh(cyl(.03, .01, 1.3, 5), COP(), 0, .5, -1, Math.PI / 2)); g.wings = []; for (const s of [-1, 1]) { const p = G(sc(mesh(ball(.6), M('#7a5cc0'), s * .55, 0, 0), 1.1, .1, .8), mesh(ball(.08), GLOW('#8ff5da'), s * 1.1, 0, 0)); p.position.set(0, .5, 0); p.side = s; p.slow = 1; g.wings.push(p); g.add(p); } return g; },
  krake: () => { const g = G(sc(mesh(ball(.5), M('#d4588a'), 0, .95, 0), 1, 1.15, 1), eyes(.95, .5, .18, .1)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.add(mesh(cyl(.1, .05, .8, 6), M('#e9799f'), Math.cos(a) * .55, .32, Math.sin(a) * .55, Math.sin(a) * .9, 0, -Math.cos(a) * -.9), mesh(ball(.07), GLOW('#8ff5da'), Math.cos(a) * .88, .08, Math.sin(a) * .88)); } return g; },
  qualle: () => { const t = M('#c6a6ff', { transparent: true, opacity: .75 }), g = G(mesh(new THREE.SphereGeometry(.6, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), t, 0, .8, 0), mesh(ball(.25), GLOW('#ffb4d9'), 0, .95, 0), eyes(.95, .55, .18, .07)); for (let i = 0; i < 9; i++) { const a = i * .7; g.add(mesh(cyl(.025, .01, 1.1, 4), GLOW('#8ff5da'), Math.cos(a) * .4, .25, Math.sin(a) * .4)); } return g; },
  mondkalb: () => { const g = G(sc(mesh(ball(.5), CRE(), 0, .7, 0), .9, .85, 1.4), mesh(ball(.3), CRE(), 0, .95, .7), eyes(1, .95, .12, .06), sc(mesh(ball(.16), COR(), 0, .86, .95), 1.2, .7, .8), mesh(tor(.34, .07, Math.PI * 1.2), GLOW(), 0, 1.4, .55, 0, 0, 1.2)); for (const [x, z] of [[-.25, .4], [.25, .4], [-.25, -.4], [.25, -.4]]) g.add(mesh(cyl(.08, .08, .45, 6), PLUM(), x, .22, z)); for (let i = 0; i < 5; i++) g.add(mesh(ball(.12, 0), SKY(), Math.cos(i * 2) * .4, .8 + .2 * Math.sin(i * 3), i * .22 - .5)); return g; },
};
export const robotModel = id => BUILD[id]();

export function station() { // Moospresse: rundes Werkstattschiff auf drei Beinen
  const g = G(mesh(cyl(4.6, 5, .35, 24), COP(), 0, .17, 0), mesh(new THREE.SphereGeometry(2.6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), CRE(), 0, 1.6, -1.6), mesh(cyl(2.7, 2.4, 1.4, 20), PLUM(), 0, .95, -1.6), mesh(tor(2.65, .14), COR(), 0, 1.62, -1.6, Math.PI / 2),
    mesh(ball(.55), GLOW(), 0, 4.35, -1.6), mesh(cyl(.08, .08, .5), COP(), 0, 4, -1.6));
  for (let i = 0; i < 7; i++) { const a = -.95 + i * .32 + Math.PI / 2; g.add(mesh(cyl(.28, .28, .1, 12), GLOW('#9ff2e0'), Math.cos(a) * 2.42, 2.35, -1.6 + Math.sin(a) * 2.42, Math.PI / 2, 0, -(a - Math.PI / 2))); }
  const f = G(mesh(cyl(1.15, .5, 1, 14), MINT(), 0, 1.15, 0), mesh(tor(1.15, .1), COP(), 0, 1.65, 0, Math.PI / 2), mesh(cyl(.45, .5, .8, 10), PLUM(), 0, .45, 0)); f.position.set(-3, .3, 1.6); g.add(f);
  const pr = mesh(cyl(.85, .85, .22, 14), COR(), -3, 2.6, 1.6); g.add(pr); g.press = pr; g.add(mesh(cyl(.1, .1, 1.6), COP(), -3, 3.3, 1.6), mesh(box(.2, .2, 3.2), COP(), -2.2, 4, .4, 0, .5));
  const t = G(mesh(cyl(1.15, 1.25, .16, 6), PLUM(), 0, 1, 0), mesh(cyl(1, 1, .05, 6), GLOW('#9ff2e0'), 0, 1.1, 0), mesh(cyl(.2, .5, .95, 6), COP(), 0, .5, 0)); t.position.set(3, .3, 1.6); t.rotation.y = .3; g.add(t);
  const h = mesh(ball(.42, 2), M('#c9764f', { emissive: '#c9764f', emissiveIntensity: .35 }), 3, 2.05, 1.6); g.add(h); g.globe = h; return g;
}
export function beaconModel() { return G(mesh(cyl(.3, .5, .3), PLUM(), 0, .15, 0), mesh(cyl(.07, .1, 2.6), COP(), 0, 1.5, 0), mesh(ball(.34), GLOW('#ff9d7e'), 0, 3, 0), mesh(tor(.55, .05), COR(), 0, 3, 0, Math.PI / 2)); }
export function findModel(sea) { return sea ? G(mesh(box(1.1, .6, .7), COP(), 0, .35, 0), mesh(cyl(.35, .35, 1.1, 10), COR(), 0, .65, 0, 0, 0, Math.PI / 2), mesh(ball(.16), GLOW(), 0, .55, .42)) : G(mesh(cyl(.05, .07, 2.4), COP(), 0, 1.2, 0), mesh(cone(.55, .7, 3), COR(), .35, 2.05, 0, 0, 0, -Math.PI / 2), mesh(ball(.2), GLOW(), 0, 2.5, 0)); }

// Handgeraete. Blickrichtung -Z
const arm = s => G(mesh(cyl(.055, .065, .5, 8), COP(), 0, 0, .2, Math.PI / 2 - .15), mesh(tor(.07, .025), CRE(), 0, .03, -.03), mesh(ball(.085), PLUM(), 0, .04, -.08), mesh(cyl(.025, .02, .12, 5), PLUM(), .05 * s, .07, -.15, 1.2), mesh(cyl(.025, .02, .13, 5), PLUM(), -.02 * s, .08, -.16, 1.2), mesh(cyl(.025, .02, .12, 5), PLUM(), -.05 * s, .04, -.14, 1.2));
const stick = (l = .5) => mesh(cyl(.022, .026, l, 7), PLUM(), 0, .06, -.1 - l / 2, Math.PI / 2);
const HAND = [
  () => G(stick(.22), sc(mesh(ball(.075), COP(), 0, .05, -.38), 1, .6, 1.2)),
  () => G(mesh(cyl(.06, .06, .42, 10), COP(), 0, .05, -.3, 0, 0, Math.PI / 2), mesh(cyl(.02, .02, .62, 6), COR(), 0, .05, -.3, 0, 0, Math.PI / 2)),
  () => G(stick(.35), mesh(box(.5, .05, .06), MINT(), 0, .05, -.48), mesh(box(.5, .09, .02), CRE(), 0, 0, -.5)),
  () => { const g = G(stick(.35), mesh(cyl(.12, .12, .55, 12), COR(), 0, .02, -.55, 0, 0, Math.PI / 2)); for (let i = 0; i < 12; i++) g.add(mesh(cone(.018, .07, 4), CRE(), -.22 + (i % 4) * .15, .02 + Math.cos(i * 2.1) * .14, -.55 + Math.sin(i * 2.1) * .14)); return g; },
  () => G(stick(.5), sc(mesh(ball(.2, 2), M('#ff9fc6'), 0, .06, -.72), 1, 1, 1.3), mesh(cone(.05, .3), CRE(), 0, .06, -1, -Math.PI / 2)),
  () => G(mesh(cyl(.13, .16, .5, 12), MINT(), 0, .1, -.4, Math.PI / 2), mesh(cyl(.19, .13, .16, 12), COP(), 0, .1, -.72, Math.PI / 2), mesh(ball(.17), CRE(), 0, .1, -.12)),
  () => G(stick(.4), mesh(tor(.16, .022), PLUM(), 0, .1, -.66, .5), mesh(cyl(.14, .14, .025, 18), COP(), 0, .1, -.66, Math.PI / 2 + .5), mesh(ball(.04), GLOW(), 0, .115, -.64)),
  () => G(stick(.9), mesh(tor(.13, .03), GLOW('#b79bff'), 0, .06, -1.05), mesh(ball(.05), GLOW('#8ff5da'), 0, .06, -1.05), mesh(cyl(.07, .07, .08), COP(), .06, .04, -.3, 0, 0, Math.PI / 2)),
  () => G(stick(.3), mesh(box(.04, .03, .75), GLOW('#8ff5da'), -.07, .08, -.7, 0, .12), mesh(box(.04, .03, .75), GLOW('#ff9fe0'), .07, .08, -.7, 0, -.12), mesh(ball(.06), COP(), 0, .08, -.4)),
  () => G(stick(.7), mesh(cone(.2, .55, 10), GLOW('#ffc27a'), 0, .06, -1, Math.PI / 2), mesh(ball(.13), COR(), 0, .06, -.78)),
  () => G(stick(.35), mesh(cyl(.34, .3, .05, 20), M('#eaf4ff', { metalness: .9, roughness: .12 }), 0, .16, -.6, 1.2), mesh(tor(.34, .03), COP(), 0, .16, -.6, -.37)),
  () => G(mesh(box(.75, .1, .3), COP(), 0, .05, -.55), mesh(box(.78, .03, .1), GLOW('#9ff2e0'), 0, 0, -.72), mesh(tor(.13, .035, Math.PI), PLUM(), 0, .1, -.5), mesh(ball(.09), SKY(), -.28, .13, -.55), mesh(ball(.09), SKY(), .28, .13, -.55)),
];
const PUMPH = i => { const c = [CRE, COR, M.bind(0, '#9aa7c9'), CRE, PLUM, SKY, M.bind(0, '#15101f')][i](), g = G(mesh(cyl(.1 + i * .012, .13 + i * .015, .34, 12), c, 0, .06, -.3, Math.PI / 2), mesh(tor(.11 + i * .015, .025), GLOW('#9fe4ff'), 0, .06, -.47)); if (i < 1) g.add(mesh(cyl(.03, .03, .7, 7), COR(), 0, .06, -.75, Math.PI / 2)); if (i > 1) g.add(mesh(tor(.2, .05, 4), c, 0, .06, -.55)); if (i > 4) g.add(mesh(ball(.12), i > 5 ? M('#06030c') : GLOW('#9fe4ff'), 0, .06, -.6)); return g; };
export function handheld(tool, pump, slot) {
  const g = new THREE.Group(), r = arm(1), l = arm(-1); r.scale.setScalar(.72); l.scale.setScalar(.72); r.position.set(.27, -.25, -.42); l.position.set(-.3, -.29, -.40); r.rotation.y = .12; l.rotation.y = -.2;
  r.add(slot && pump >= 0 ? PUMPH(pump) : HAND[tool]()); g.add(l, r); g.r = r; g.l = l; return g;
}
