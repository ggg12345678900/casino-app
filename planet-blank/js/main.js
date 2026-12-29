import * as THREE from '../vendor/three.module.js';
import { R, HOME, TOTAL, World, BIOMES, B_VALUE, H_SCALE, dot, cross, norm, dist, arc, move, tangent, llDir } from './geo.js';
import { Peel } from './peel.js'; import { Terrain, mossColor } from './terrain.js'; import { Flora, TREE_GEO } from './flora.js'; import { makeSky } from './sky.js';
import { Economy, newState, makePages, TOOLS, PUMPS, PLACES, FLY, fmt } from './economy.js'; import { Fleet } from './robots.js'; import { station, handheld, beaconModel, findModel } from './models.js';
import { Sound } from './audio.js'; import { UI, area } from './ui.js'; import * as Save from './save.js';
const $ = s => document.querySelector(s), DAY = 900, V3 = a => new THREE.Vector3(...a), sleep = ms => new Promise(r => setTimeout(r, ms));
const prog = (p, t) => { $('#load i').style.width = p + '%'; if (t) $('#play').textContent = t; };

async function pixels(url) { const b = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); return x.getImageData(0, 0, b.width, b.height); }
const elev = p => { const d = new Float32Array(p.width * p.height); for (let i = 0; i < d.length; i++) d[i] = ((p.data[i * 4] << 8 | p.data[i * 4 + 1]) - 2000) * 10 * H_SCALE; return { w: p.width, h: p.height, data: d }; };

class Game {
  async boot() {
    prog(5); const [h, a, c, atlas, saved] = await Promise.all([pixels('data/height.png').then(p => (prog(45), p)), pixels('data/alps.png'), pixels('data/climate.png'), fetch('data/atlas.json').then(r => r.json()), Save.load()]);
    prog(55, 'Berge werden gefaltet …'); await sleep(30); const cl = new Uint8Array(c.width * c.height * 3); for (let i = 0, j = 0; i < c.data.length; i += 4) { cl[j++] = c.data[i]; cl[j++] = c.data[i + 1]; cl[j++] = c.data[i + 2]; }
    this.world = new World(elev(h), elev(a), { w: c.width, h: c.height, data: cl }); prog(75); await sleep(10);
    this.pages = makePages(atlas); this.peel = new Peel(); this.s = newState(); this.fresh = !saved;
    if (saved) { Object.assign(this.s, saved.s, { set: { ...this.s.set, ...saved.s.set } }); try { this.peel.load(saved.p); } catch { this.fresh = true; this.s = newState(); this.peel.reset(); } }
    this.eco = new Economy(this.s, this.pages); if (this.fresh) this.peel.paint(HOME, 6.2);
    this.snd = new Sound(); this.keys = new Set(); this.mouse = false; this.yawA = 0; this.pitch = -.12; this.vy = 0; this.lift = 0; this.fly = false; this.cool = 0; this.kick = 0; this.view = 0; this.viewOn = false; this.gl = [0, 0]; this.parts = []; this.falls = []; this.inc = []; this.incomeV = 0; this.acc = 0; this.playing = false; this.seaV = this.world.seaLevel(this.s.removed);
    this.scene3d(); this.spawn(); this.ui = new UI(this); this.fleet = new Fleet(this.scene, this.world, this.peel, this.eco, () => this.seaV); this.fleet.val = d => this.value(d); this.fleet.onPlace = q => { if (q.done) this.pageDone(q.page); };
    this.peel.onPaint = (d, r) => { this.ter.touch(d, r); this.flora.touch(d, r); }; this.flora.onFell = (...q) => this.fell(...q);
    this.input(); this.applySet(); this.last = performance.now(); this.frame = this.frame.bind(this); requestAnimationFrame(this.frame);
    for (let i = 0; i < 400 && (this.ter.pending > 0 || i < 12 || this.flora.treePending > 0); i++) { prog(Math.min(99, 78 + i * .6), 'Moos wächst zu …'); await sleep(25); }
    prog(100, this.fresh ? 'Loslegen' : 'Weiter putzen'); $('#play').disabled = false; if (!this.fresh) $('#lead').textContent = `Willkommen zurück. ${this.pct()} der Erde sind schon blank.`;
    $('#play').onclick = () => this.begin(); setInterval(() => this.playing && Save.save(this.s, this.peel), 20000); addEventListener('visibilitychange', () => { if (document.hidden && this.playing) Save.save(this.s, this.peel); });
  }
  scene3d() {
    const r = this.r = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, reversedDepthBuffer: true, powerPreference: 'high-performance' }); r.setClearColor('#150d1c'); r.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(75, 1, .06, 90000); this.u = { uSun: { value: new THREE.Vector3(1, 0, 0) }, uFog: { value: 1 / 2600 }, uAlt: { value: 0 }, uCamUp: { value: V3(HOME) }, uTime: { value: 0 }, uSea: { value: 0 } };
    this.sky = makeSky(this.u); this.scene.add(this.sky); this.hemi = new THREE.HemisphereLight('#dfeaff', '#7a5468', 1.6); this.sun = new THREE.DirectionalLight('#fff0d8', 2.4); this.scene.add(this.hemi, this.sun, this.sun.target);
    // Haende bekommen eine eigene Szene, damit sie nie im Gelaende stecken
    this.hs = new THREE.Scene(); this.hc = new THREE.PerspectiveCamera(64, 1, .03, 12); this.hh = this.hemi.clone(); this.hl = this.sun.clone(); this.hs.add(this.hh, this.hl); r.autoClear = false;
    this.ter = new Terrain(this.scene, this.world, this.peel, this.u); this.ter.tint = this.s.runs; this.flora = new Flora(this.scene, this.world, this.peel, this.ter, this.u); this.flora.home = HOME;
    this.objs = []; const put = (m, d, h, f, o = {}) => { const up = V3(d), z = V3(tangent(f, d)), x = up.clone().cross(z); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z)); this.scene.add(m); const q = { m, p: d.map(v => v * (R + h)), d, ...o }; this.objs.push(q); return q; }; this.put = put;
    this.hx = tangent([0, 1, 0], HOME); this.st = station(); put(this.st, HOME, this.world.homeH, this.hx); const x = V3(HOME).cross(V3(this.hx)).toArray(); this.press = move(HOME, norm([0, 1, 2].map(i => x[i] * -3 + this.hx[i] * 1.6)), 3.4); this.table = move(HOME, norm([0, 1, 2].map(i => x[i] * 3 + this.hx[i] * 1.6)), 3.4);
    this.beacon = beaconModel(); this.beacon.visible = false; this.scene.add(this.beacon); this.placeD = PLACES.map(p => llDir(p[1], p[2])); this.pm = new Map();
    // Zielmarke: Blütenform, legt sich ueber das Gelaende
    this.mk = new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(72 * 3), 3)), new THREE.LineBasicMaterial({ color: '#ff7d5e', depthTest: false, transparent: true })); this.mk.frustumCulled = false; this.mk.renderOrder = 8; this.scene.add(this.mk);
    const n = 1100, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); this.pp = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 800 } }, vertexShader: 'attribute vec4 aC; varying vec3 c; uniform float uH; void main(){ c=aC.rgb; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=clamp(aC.a*uH/max(.1,-p.z),0.,90.); }', fragmentShader: 'varying vec3 c; void main(){ vec2 q=gl_PointCoord-.5; float a=atan(q.y,q.x); if(length(q)>.30+.16*sin(a*3.)) discard; gl_FragColor=vec4(c*(1.1-length(q)*.9),1.); }' })); this.pp.frustumCulled = false; this.scene.add(this.pp);
    this.hold(); this.q = 1; const fit = this.fit = () => { this.r.setPixelRatio(Math.min(devicePixelRatio, 1.6) * this.q); this.r.setSize(innerWidth, innerHeight, false); this.cam.aspect = innerWidth / innerHeight; this.pp.material.uniforms.uH.value = innerHeight * this.r.getPixelRatio() * .8; }; addEventListener('resize', fit); fit();
  }
  hold() { if (this.hands) this.hs.remove(this.hands); this.hands = handheld(this.s.tool, this.s.pump, this.s.slot); this.hs.add(this.hands); }
  spawn() { const q = this.s.pos; if (q) { this.d = norm(q.d); this.fwd = tangent(q.f, this.d); this.alt = q.a; this.fly = this.alt > this.floor(this.d) + 2; } else { this.d = move(HOME, tangent([this.hx[0], this.hx[1], this.hx[2]], HOME), 12); const e = cross(this.d, this.hx); this.fwd = tangent([0, 1, 2].map(i => -this.hx[i] + e[i] * .12), this.d); this.alt = this.floor(this.d); } }
  floor(d) { return Math.max(this.world.height(d) + .1, this.seaV - .15); }
  applySet() { const S = this.s.set; this.snd.set(S.vol, S.music); this.flora.detail = S.detail; this.ter.k = 1.7 + .4 * S.detail; }
  pct() { const p = Math.min(100, this.peel.area / TOTAL * 100); return p.toLocaleString('de-DE', { maximumSignificantDigits: 3, maximumFractionDigits: 20 }) + ' %'; }
  atlasOk() { return this.eco.f.fern || dist(this.d, this.table) * R < 5; }
  // ---- Eingabe
  input() {
    const cv = $('#view'); this.free = false;
    addEventListener('keydown', e => {
      if (e.target.matches?.('textarea')) return; const k = e.code; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(k) && this.playing) e.preventDefault(); if (!this.playing || e.repeat) return; this.keys.add(k); const pan = { Tab: 'werk', KeyR: 'bots', KeyK: 'atlas', KeyJ: 'reise', KeyP: 'menu' }[k];
      if (pan) { this.ui.tab === pan ? this.closePanel(true) : this.openPanel(pan); return; } if (k === 'Escape') { if (this.ui.tab) this.closePanel(true); else if (this.free || !document.pointerLockElement) this.openPanel('menu'); return; } if (this.ui.tab) return;
      if (k === 'KeyE' && dist(this.d, this.table) * R < 3.4) this.openPanel('atlas'); if (k === 'Digit1') this.slot(0); if (k === 'Digit2') this.slot(1); if (k === 'KeyV') this.globe(); if (k === 'KeyH') this.jump(move(HOME, this.hx, 9), tangent(this.hx.map(v => -v), HOME)); if (k === 'KeyB') this.setBeacon();
    });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.mouse = false; });
    cv.addEventListener('mousedown', e => { if (!this.playing || this.ui.tab) return; if (this.view > .5) { this.gd = true; return; } if (e.button === 0) { if (!this.free && !document.pointerLockElement) { this.lock(); return; } this.mouse = true; } else this.rd = true; });
    addEventListener('mouseup', () => { this.mouse = this.rd = this.gd = false; }); cv.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (this.view > .5 && (this.gd || document.pointerLockElement)) { this.gl[0] -= e.movementX * .003; this.gl[1] = Math.max(-1.3, Math.min(1.3, this.gl[1] + e.movementY * .003)); return; } if (document.pointerLockElement === cv || (this.free && (this.rd || this.mouse) && !this.ui.tab)) this.look(e.movementX, e.movementY); });
    addEventListener('wheel', e => { if (this.playing && !this.ui.tab && e.deltaY) this.slot(this.s.slot ? 0 : 1); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && this.playing && !this.ui.tab && !this.sw) this.openPanel('menu'); });
  }
  look(x, y) { const k = .0021 * this.s.set.sens; this.turn(-x * k); this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch - y * k)); }
  turn(a) { const r = cross(this.d, this.fwd); this.fwd = tangent([0, 1, 2].map(i => this.fwd[i] * Math.cos(a) + r[i] * Math.sin(a)), this.d); }
  async lock() { try { await $('#view').requestPointerLock(); if (!document.pointerLockElement) throw 0; this.free = false; } catch { await sleep(150); if (document.pointerLockElement) return; if (!this.free) { this.free = true; this.ui.toast('Zum Umsehen die rechte Maustaste halten'); } } }
  begin() { this.snd.start(); this.applySet(); $('#title').hidden = true; $('#hud').hidden = false; this.playing = true; this.lock(); this.beltUI(); if (!this.fresh) this.welcome(); Save.save(this.s, this.peel); }
  openPanel(t) { this.sw = true; this.ui.show(t); if (document.pointerLockElement) document.exitPointerLock(); this.mouse = false; this.keys.clear(); setTimeout(() => this.sw = false, 80); }
  closePanel(l) { this.ui.hide(); this.hold(); this.beltUI(); if (l) this.lock(); }
  slot(i) { if (i && this.s.pump < 0) { this.ui.toast('Kauf in der Werkstatt erst einen Strohhalm (Tab)'); this.snd.no(); return; } if (this.s.slot === i) return; this.s.slot = i; this.hold(); this.beltUI(); this.kick = 1; }
  newTool(i) { this.s.slot = i; this.hold(); this.beltUI(); const t = i ? PUMPS[this.s.pump] : TOOLS[this.s.tool]; this.ui.toast('Neu: ' + t.n); }
  bought(id) { if (id === 'flug') this.ui.toast(this.eco.lv('flug') === 1 ? 'Du kannst fliegen: Leertaste steigt, C sinkt' : 'Du kommst jetzt höher hinaus'); if (id === 'feuer') this.ui.toast('Mit B stellst du das Leuchtfeuer auf'); this.beltUI(); }
  beltUI() { const s = this.s; $('#slots').innerHTML = `<div class="${s.slot ? '' : 'on'}"><b>1</b>${TOOLS[s.tool].n}</div><div class="${s.slot ? 'on' : ''}"><b>2</b>${s.pump < 0 ? 'noch keine Pumpe' : PUMPS[s.pump].n}</div>`; $('#kfly').hidden = !this.eco.f.fly; $('#kfire').hidden = !this.eco.lv('feuer'); }
  globe() { this.viewOn = !this.viewOn; if (this.viewOn) this.gl = [0, 0]; }
  jump(d, f) { $('#fade').style.opacity = 1; setTimeout(() => { this.d = norm(d); this.fwd = tangent(f || this.fwd, this.d); this.alt = this.floor(this.d); this.fly = false; this.lift = this.vy = 0; this.pitch = -.1; $('#fade').style.opacity = 0; }, 280); }
  travel(i) { this.closePanel(true); this.jump(move(this.placeD[i], tangent([0, 1, 0], this.placeD[i]), 5)); }
  setBeacon() { if (!this.eco.lv('feuer')) return; const a = this.hit; if (!a) return; this.s.beacon = [...a.d]; this.fleet.release(); this.ui.toast('Leuchtfeuer steht. Die Roboter kommen hierher.'); this.snd.buy(); }
  // ---- Spielregeln
  night(d) { return dot(d, this.sunD) < -.02; }
  value(d, h = this.world.height(d)) { const b = this.world.biome(d, h); return B_VALUE[b] * (b === 5 ? 1 + .25 * this.eco.lv('tang') : 1) * (this.night(d) ? 1 + .3 * this.eco.lv('nacht') : 1); }
  slow(b) { return b === 4 ? 1 - .45 * (1 - this.eco.lv('eis') / 3) : b === 2 ? 1 - .35 * (1 - this.eco.lv('dschungel') / 3) : 1; }
  allow() { const s = this.seaV, w = this.world; return (f, d, x, y) => { const [lo, hi] = w.range(f, d, x, y); if (lo > s) return 1; if (hi < s) return 0; if (d < 14) return 2; const n = 2 ** d, F = this._fd || (this._fd = [0, 0, 0]); return w.height(this.fd(f, (x + .5) / n, (y + .5) / n, F)) > s ? 1 : 0; }; }
  stroke(d, r, main) {
    const h = this.world.height(d); if (h < this.seaV) { if (main) this.hint('Unter Wasser geht nichts. Pump das Meer ab oder schick Schelfkrabben.'); return 0; }
    const b = this.world.biome(d, h), k = this.slow(b); if (k < .99 && main) this.hint(b === 4 ? 'Eisflaum ist zäh. Die Heizspirale hilft.' : 'Dschungelfilz ist zäh. Die Dampfsense hilft.');
    const g = this.peel.paint(d, r * k, this.allow()); if (!g) return 0; this.eco.collect(g, g * this.value(d, h)); const c = mossColor(this.world, d, h, this.ter.tint), n = Math.min(70, 9 + r * 6), P = d.map(v => v * (R + h + .15)), x = tangent([.3, .8, .5], d), y = cross(d, x);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * r * k, t = .7 + Math.random() * .6; this.parts.push({ p: [0, 1, 2].map(j => P[j] + (x[j] * Math.cos(a) + y[j] * Math.sin(a)) * q), v: [0, 1, 2].map(j => (d[j] * (2 + Math.random() * 2.5) + (x[j] * Math.cos(a) + y[j] * Math.sin(a)) * 1.2) * Math.sqrt(1 + r * .4)), c: Math.random() < .25 ? [.32, .18, .24] : c.map(v => v * (.8 + Math.random() * .5)), s: (.07 + Math.random() * .08) * Math.sqrt(1 + r), t, T: t, home: r < 6 }); } return g;
  }
  work(dt) {
    const f = this.eco.f, a = this.hit; this.cool -= dt; this.eco.active = this.mouse && !this.s.slot ? .5 : Math.max(0, this.eco.active - dt); if (!this.mouse || !a || this.view > .02) return;
    if (this.s.slot) { // Wasser
      if (!a.sea) { if (this.cool <= 0) { this.cool = .5; this.hint('Ziel aufs Meer, um Wasser zu saugen'); } return; }
      const q = Math.min(f.pump * dt, this.world.ocean - this.s.removed); this.s.removed += q; this.pay(q * f.water); this.kick = Math.max(this.kick, .3 + .2 * Math.sin(performance.now() / 60)); this.popup(this.popW = (performance.now() - this.popT < 600 && this.popW || 0) + q, 'm³'); if (this.cool <= 0) { this.cool = .16; this.snd.water(); const P = a.p; for (let i = 0; i < 6; i++) this.parts.push({ p: P.map(v => v + (Math.random() - .5) * .8), v: a.d.map(v => v * 2 * Math.random()), c: [.45, .85, .92], s: .1 + Math.random() * .1, t: .5, T: .5, home: true }); if (Math.random() < .02 * this.eco.lv('perle') * .16) { const p = this.pay(Math.max(50, f.pump * f.water * 45)); this.ui.toast('Eine Perle! +' + fmt(p, 'T')); this.snd.hex(5, true); } } return;
    }
    if (this.cool > 0) return; this.cool = f.delay; if (this.eco.room() <= 0 && !f.post) { this.snd.empty(); this.hint('Rucksack voll. Wirf das Moos bei der Station in die Presse.'); return; }
    let r = f.radius; if (Math.random() < f.chain) { r *= 3; this.snd.fanfare(); } let g = this.stroke(a.d, r, true); if (g && Math.random() < f.echo) g += this.stroke(move(a.d, tangent([Math.random() - .5, Math.random() - .5, Math.random() - .5], a.d), r * 1.6), r); this.kick = 1;
    if (g) { this.snd.peel(this.s.tool); this.popup(this.popW = (performance.now() - this.popT < 700 && this.popW || 0) + g, 'm²'); } else this.snd.empty();
  }
  popup(v, u) { this.popT = performance.now(); $('#pop').textContent = '+' + (v < 10 ? v.toFixed(1).replace('.', ',') + ' ' + u : u === 'm²' ? area(v) : fmt(v, u)); $('#pop').style.opacity = 1; }
  hint(t) { if (performance.now() - (this.hT || -9e9) < 5000) return; this.hT = performance.now(); this.ui.toast(t); }
  pay(x) { return this.eco.earn(x); }
  fell(d, kind, p, s, c) { this.s.trees++; this.pay(2.5 * this.eco.f.price * (1 + this.eco.lv('holz')) * [1, 1.1, 2.4, 1.3, 2, 1.5][kind]); if (this.falls.length < 14 && dist(p, this.eye) < 260) { const g = TREE_GEO[kind], m = new THREE.Mesh(g, this.fm || (this.fm = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }))); const x = tangent([Math.random() - .5, Math.random() - .5, Math.random() - .5], d); this.scene.add(m); this.falls.push({ m, p, d, x, s, t: 0 }); if (!this.trT || performance.now() - this.trT > 160) { this.trT = performance.now(); this.snd.tree(); } } }
  pageDone(p) { this.snd.fanfare(); this.ui.toast(`${p.n} ist fertig. Alles bringt jetzt ×${String(p.b).replace('.', ',')}.`, true); }
  distText(i) { const m = arc(this.d, this.placeD[i]); return m > 2000 ? fmt(m / 1000, 'km') : fmt(m, 'm'); }
  welcome() { const sec = Math.min((Date.now() - this.s.last) / 1000, this.eco.f.offline * 3600) * Math.min(1, .5 + .1 * this.eco.pk('traum') * 2); if (sec < 60) return; const o = this.fleet.offline(sec), before = this.s.removed; this.s.removed = Math.min(this.world.ocean, before + o.water); this.pay((this.s.removed - before) * this.eco.f.water); if (o.area || o.water) this.ui.toast(`Während du weg warst: ${o.area ? area(o.area) + ' blank' : ''}${o.area && o.water ? ', ' : ''}${o.water ? fmt(o.water, 'm³') + ' abgepumpt' : ''}${o.placed ? `, ${o.placed} Sechsecke gelegt` : ''}`, true); }
  goal() {
    const s = this.s, e = this.eco, G = [['Trag Moos ab', 'Linke Maustaste halten', s.bag > 0 || s.stock > 0 || s.page > 0], ['Bring das Moos zur Presse', 'Der grüne Trichter links an der Station', s.stock > 0 || s.taler > 0 || s.page > 0], ['Leg das erste Sechseck in den Atlas', 'E am Leuchttisch rechts neben der Station', s.taler > 0 || s.page > 0], ['Kauf dein erstes Upgrade', 'Tab öffnet die Werkstatt', Object.keys(s.up).length || s.tool], ['Hol dir einen Schneckbot', 'R öffnet die Roboter', e.f.bots], ['Leg die Atlasseite Werkhof fertig', 'Fertige Seiten bringen einen Dauerbonus', s.page > 0], ['Kauf das Nudelholz', 'Breitere Werkzeuge schaffen viel mehr', s.tool > 0], ['Schau dir die Erde von oben an', 'V zeigt den Globus', this.view > .5], ['Kauf den Flugpropeller', 'Im Baum rechts oben, hinter den Geölten Beinen', e.f.fly], ['Finde einen Ort aus dem Reisebuch', 'Grün im Kompass', s.found.length], ['Zieh dem Meer das Wasser ab', 'Strohhalm kaufen und südlich bei Genua an die Küste', s.removed > 0], ['Mach die Schweiz im Atlas voll', '', s.page > 3], ['Trag das erste Prozent der Erde ab', 'V zeigt dir, wie weit du bist', this.peel.area > TOTAL * .01], ['Mach die ganze Erde blank', '', this.peel.area > TOTAL * .9999]];
    while (s.goal < G.length && G[s.goal][2]) { s.goal++; if (this.playing && s.goal > 1) this.snd.hex(4); } if (s.goal >= G.length && !s.won) { s.won = true; this.snd.fanfare(); this.ui.toast('Die Erde ist blank. Im Reiter Sternenstaub wartet die nächste.', true); }
    const g = G[s.goal], h = g ? `${g[0]}${g[1] ? `<small>${g[1]}</small>` : ''}` : ''; if ($('#goal').innerHTML !== h) $('#goal').innerHTML = h;
  }
  newEarth() { const g = this.eco.prestige(this.peel.area); this.fleet.reset(); this.peel.reset(); this.peel.paint(HOME, 6.2); this.seaV = 0; this.ter.tint = this.s.runs; this.ter.rebuildAll(); this.flora.clear(); this.spawn(); this.fly = false; this.closePanel(false); this.lock(); this.ui.toast(`Eine neue Erde. Du bringst ${g} Sternenstaub mit.`, true); Save.save(this.s, this.peel); }
  exportSave() { return Save.toText(this.s, this.peel); }
  async importSave(t) { try { const o = await Save.fromText(t); new Peel().load(o.p); this.playing = false; localStorage.setItem('planet-blank-1', t); location.reload(); return true; } catch { return false; } }
  wipeAll() { this.playing = false; Save.wipe(); location.reload(); }
  // ---- Bewegung und Ziel
  moveMe(dt) {
    const K = c => this.keys.has(c) && !this.ui.tab && this.view < .02, f = this.eco.f; let x = (K('KeyD') || K('ArrowRight')) - (K('KeyA') || K('ArrowLeft')), y = (K('KeyW') || K('ArrowUp')) - (K('KeyS') || K('ArrowDown')); const run = K('ShiftLeft') || K('ShiftRight') ? 1.7 : 1, agl = this.alt - this.floor(this.d);
    const cap = FLY[f.fly], sp = (this.fly ? Math.max(f.walk * 1.7, Math.min(agl, 9000) * .75) * f.boost : f.walk) * run, l = Math.hypot(x, y); this.mv = (this.mv || 0) + ((l ? 1 : 0) - (this.mv || 0)) * Math.min(1, dt * 9); if (l) { this.mx = x / l; this.my = y / l; }
    if (this.mv > .01 && this.my !== undefined) { const r = cross(this.fwd, this.d), t = tangent([0, 1, 2].map(i => this.fwd[i] * this.my + r[i] * this.mx), this.d), n = move(this.d, t, sp * this.mv * dt), o = this.fwd; this.d = n; this.fwd = tangent(o, n); this.walk = (this.walk || 0) + sp * this.mv * dt; }
    if (!this.fly) { const q = arc(this.d, HOME); const c = move(HOME, tangent(this.hx.map(v => -v), HOME), 1.6), e = arc(this.d, c); if (q < 8 && e < 3.1 && e > .01) this.d = move(c, tangent([0, 1, 2].map(i => this.d[i] - c[i]), c), 3.1); }
    const fl = this.floor(this.d);
    if (f.fly && K('Space')) { this.fly = true; this.lift += (Math.max(5, Math.min(agl, 20000) * .9) * Math.sqrt(f.boost) - this.lift) * Math.min(1, dt * 4); } else if (this.fly && K('KeyC')) this.lift += (-Math.max(6, agl * 1.1) - this.lift) * Math.min(1, dt * 4); else if (this.fly) this.lift *= Math.exp(-dt * 6);
    if (this.fly) { const h0 = agl; this.alt += this.lift * dt; if (this.alt > fl + cap) this.alt = Math.max(fl + cap, this.alt - (this.alt - fl - cap) * Math.min(1, dt * 5) - 0); if (this.alt < fl + .35 && this.lift <= 0) { this.fly = false; this.alt = fl; this.vy = this.lift = 0; } if (this.alt < fl + .3) this.alt = fl + .3; void h0; }
    else { if (K('Space') && this.alt <= fl + .02) this.vy = 6; this.vy -= 17 * dt; this.alt += this.vy * dt; if (this.alt < fl) { const st = fl - this.alt; this.alt = st > .5 ? this.alt + st * Math.min(1, dt * 16) : fl; this.vy = 0; } else if (this.alt < fl + .5 && this.vy < 0 && this.vy > -1.5) { this.alt = fl; this.vy = 0; } }
  }
  aim() { // Strahl gegen Gelaende und Wasser
    const d = this.dirV, reach = Math.max(this.s.slot ? 9 : 0, this.eco.f.reach) + 1.6, o = this.eye; let t = 0; this.hit = null; const q = Math.hypot(...o), b = dot(o, d), top = R + 146; if (q > top) { const k = b * b - q * q + top * top; if (k < 0 || b > 0) return; t = -b - Math.sqrt(k); }
    for (let i = 0; i < 90 && t < reach; i++) { const p = [0, 1, 2].map(j => o[j] + d[j] * t), l = Math.hypot(...p), u = p.map(v => v / l), h = this.world.height(u), g = Math.max(h, this.seaV), e = l - R - g; if (e < .03 + t * .0006) { this.hit = { d: u, p, sea: h < this.seaV, t }; return; } t += Math.max(.03 + t * .0005, e * .55); }
  }
  marker() {
    const h = this.hit, r = this.eco.f.radius, on = h && this.view < .02 && this.playing && !this.ui.tab; this.mk.visible = !!on; if (!on) return; const w = this.s.slot ? .7 : r * this.slow(this.world.biome(h.d)), a = this.mk.geometry.attributes.position, x = tangent([.3, .8, .5], h.d), y = cross(h.d, x), t = performance.now() / 1400; this.mk.material.color.set(this.s.slot ? (h.sea ? '#9fe4ff' : '#8a7a90') : h.sea ? '#8a7a90' : '#ff7d5e');
    for (let i = 0; i < 72; i++) { const q = i / 72 * 6.2832, k = w * (1 + .07 * Math.cos(q * 6 + t * 3)), d = move(h.d, [0, 1, 2].map(j => x[j] * Math.cos(q + t * .3) + y[j] * Math.sin(q + t * .3)), k), z = R + Math.max(this.world.height(d), this.seaV) + .2; a.setXYZ(i, d[0] * z - this.eye[0], d[1] * z - this.eye[1], d[2] * z - this.eye[2]); } a.needsUpdate = true;
  }
  camera(dt) {
    this.view += ((this.viewOn ? 1 : 0) - this.view) * Math.min(1, dt * 3.2); if (!this.viewOn && this.view < .004) this.view = 0; const bob = this.fly ? 0 : Math.sin(this.walk * 1.9 || 0) * .045 * (this.mv || 0); let h = this.alt + 1.62 + bob, d = this.d, f = this.fwd, p = this.pitch;
    if (this.view) { const v = this.view, e = v * v * (3 - 2 * v), H = 40000; h = Math.exp(Math.log(Math.max(2, h + 20)) * (1 - e) + Math.log(H) * e) - 20 * (1 - e); const n = tangent([0, 1, 0], d); f = tangent([0, 1, 2].map(i => f[i] * (1 - e) + n[i] * e), d); const r = cross(f, d), rot = (V, A, a) => { const c = Math.cos(a), s = Math.sin(a), k = dot(V, A) * (1 - c), x = cross(A, V); return [0, 1, 2].map(i => V[i] * c + x[i] * s + A[i] * k); }; const w = this.gl.map(z => z * e); let D = rot(d, [0, 1, 0], w[0]), F = rot(f, [0, 1, 0], w[0]), Q = rot(r, [0, 1, 0], w[0]); d = norm(rot(D, Q, w[1])); f = tangent(rot(F, Q, w[1]), d); p = p * (1 - e) - 1.5707 * e; }
    this.eye = d.map(v => v * (R + h)); this.up = d; this.dirV = norm([0, 1, 2].map(i => f[i] * Math.cos(p) + d[i] * Math.sin(p))); const U = [0, 1, 2].map(i => d[i] * Math.cos(p) - f[i] * Math.sin(p)), rt = cross(this.dirV, U); this.cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(rt), V3(U), V3(this.dirV.map(v => -v)))); this.camAlt = h;
    const agl = Math.max(0, h - Math.max(this.seaV, this.world.height(d))); this.cam.near = Math.max(.06, Math.min(400, agl * .08)); this.cam.far = 140000; this.cam.fov = this.s.set.fov * (1 - .3 * this.view); this.cam.updateProjectionMatrix(); return agl;
  }
  fx(dt) {
    const a = this.pp.geometry.attributes, E = this.eye, C = [0, 1, 2].map(i => this.d[i] * (R + this.alt + 1)); if (this.parts.length > 1100) this.parts.splice(0, this.parts.length - 1100); this.parts = this.parts.filter(p => (p.t -= dt) > 0);
    this.parts.forEach((p, i) => { const k = 1 - p.t / p.T; for (let j = 0; j < 3; j++) { p.v[j] -= this.d[j] * 7 * dt; if (p.home && k > .35) p.v[j] += (C[j] - p.p[j]) * dt * 26 - p.v[j] * dt * 3; p.p[j] += p.v[j] * dt; } a.position.setXYZ(i, p.p[0] - E[0], p.p[1] - E[1], p.p[2] - E[2]); a.aC.setXYZW(i, ...p.c, p.s * Math.min(1, p.t * 4)); }); a.position.needsUpdate = a.aC.needsUpdate = true; this.pp.geometry.setDrawRange(0, this.parts.length);
    this.falls = this.falls.filter(f => { f.t += dt; if (f.t > 1.7) { this.scene.remove(f.m); return false; } const w = Math.min(1.5, f.t * f.t * 1.9), s = f.s * Math.min(1, (1.7 - f.t) * 2.5), z = cross(f.x, f.d); f.m.position.set(...f.p.map((v, i) => v - E[i])); f.m.scale.setScalar(s); f.m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(f.x), V3(f.d), V3(z).negate())).premultiply(new THREE.Quaternion().setFromAxisAngle(V3(f.x), w)); return true; });
    this.kick = Math.max(0, this.kick - dt * 4.2); const h = this.hands, k = Math.sin(this.kick * Math.PI), wb = Math.sin((this.walk || 0) * .95) * .012 * (this.mv || 0); h.visible = this.view < .02; h.quaternion.copy(this.cam.quaternion); h.position.set(0, 0, 0); h.r.position.set(.25 + wb - k * .1, -.25 - k * .04 + Math.abs(wb), -.5 - k * .13); h.r.rotation.x = -k * .5; h.l.position.set(-.29 + wb, -.28 + k * .03 - Math.abs(wb), -.5 + k * .04);
  }
  places() {
    let best = null; this.placeD.forEach((d, i) => { if (this.s.found.includes(i)) { const m = this.pm.get(i); if (m) { this.scene.remove(m.m); this.objs = this.objs.filter(o => o !== m); this.pm.delete(i); } return; } const m = arc(this.d, d), dry = !PLACES[i][3] || this.world.height(d) > this.seaV; if (dry && (!best || m < best.m)) best = { m, i, d };
      if (m < 2200 && !this.pm.has(i)) this.pm.set(i, this.put(findModel(PLACES[i][3]), d, this.world.height(d), this.hx, { big: 3 })); if (dry && m < 16 && this.alt - this.floor(this.d) < 90 && this.view < .02) { this.s.found.push(i); this.eco.refresh(); const p = this.pay(Math.max(150, this.incomeV * 120) * (1 + .5 * this.eco.lv('nase'))); this.snd.fanfare(); this.ui.toast(`${PLACES[i][0]} entdeckt! +${fmt(p, 'T')} und dauerhaft 4 % mehr.`, true); } }); this.nextPlace = best;
  }
  hud(dt) {
    const s = this.s, e = this.eco; this.hT2 = (this.hT2 || 0) + dt; const now = performance.now(); if (now - (this.popT || 0) > 700) { $('#pop').style.opacity = 0; }
    const B = $('#bag'), k = Math.min(1, s.bag / e.f.bag); B.firstChild.style.transform = `scaleX(${k})`; B.className = k >= .999 ? 'full' : ''; const P = this.dirV, r = cross(this.fwd, this.d), M = [['N', tangent([0, 1, 0], this.d), ''], ['S', tangent([0, -1, 0], this.d), '']]; { const n = M[0][1], o = cross(n, this.d); M.push(['O', o, ''], ['W', o.map(v => -v), '']); }
    const to = (n, d, c) => { const m = arc(this.d, d); if (m > 7) M.push([`${n}<small>${m > 2000 ? fmt(m / 1000, 'km') : Math.round(m) + ' m'}</small>`, tangent([0, 1, 2].map(i => d[i] - this.d[i]), this.d), c]); }; to('Presse', this.press, 'st'); if (s.beacon) to('Leuchtfeuer', s.beacon, 'be'); if (this.nextPlace) to(PLACES[this.nextPlace.i][0], this.nextPlace.d, 'pl');
    $('#marks').innerHTML = M.map(([n, d, c]) => { const a = Math.atan2(dot(d, r), dot(d, this.fwd)); return Math.abs(a) > 1.1 ? '' : `<span class="${c}" style="left:${50 + a / 1.1 * 50}%">${n}</span>`; }).join(''); void P;
    $('#hud').classList.toggle('globe', this.view > .5); if (this.hT2 < .12) return; this.hT2 = 0; $('#taler').textContent = fmt(s.taler); $('#rate').textContent = this.incomeV > .05 ? '+' + (this.incomeV < 10 ? this.incomeV.toFixed(1).replace('.', ',') : fmt(this.incomeV)) + ' pro Sekunde' : ''; B.lastChild.textContent = `${area(s.bag)} von ${area(e.f.bag)}`; $('#pct').textContent = this.pct(); $('#arc').style.strokeDasharray = `${this.peel.area / TOTAL * 100} 100`; const wl = this.seaV / H_SCALE; $('#sea').textContent = s.removed <= 0 ? 'Meer: noch voll' : this.world.ocean - s.removed < 1 ? 'Meer: leer!' : `Meer: ${wl > -1 ? '−' + (-wl * 1000).toLocaleString('de-DE', { maximumSignificantDigits: 2, maximumFractionDigits: 12 }) + ' mm' : fmt(wl, 'm')}`;
    const nt = dist(this.d, this.table) * R < 3.4, wat = this.hit?.sea; $('#prompt').innerHTML = this.view > .5 ? 'Ziehen dreht die Erde, <kbd>V</kbd> bringt dich zurück' : nt ? '<kbd>E</kbd>Atlas öffnen' : dist(this.d, this.press) * R < 6 && s.bag > 0 && !this.fly ? 'Näher an den Trichter' : wat && s.pump >= 0 && !s.slot ? '<kbd>2</kbd>Pumpe nehmen' : ''; this.goal(); this.places();
  }
  frame(t) {
    requestAnimationFrame(this.frame); if (this.playing && !this.ui.tab && !document.hidden) this.tune(t - this.last); const dt = Math.min(.1, Math.max(.001, (t - this.last) / 1000)); this.last = t; this.step(dt); }
  // zu langsam: erst Aufloesung, dann Bewuchs verringern
  tune(ms) {
    if (ms > 400) return; this.fa = (this.fa || 16) * .985 + ms * .015; this.fn = (this.fn || 0) + 1; if (this.fn < 240) return;
    if (this.fa > 25 && this.q > .6) { this.q = Math.max(.6, this.q - .14); this.fit(); this.fn = 0; } else if (this.fa > 25 && this.flora.detail > .4) { this.flora.detail = Math.max(.4, this.flora.detail - .2); this.ter.k = 1.7 + .4 * this.flora.detail; this.fn = 0; }
  }
  step(dt) {
    const s = this.s, u = this.u; if (this.playing) s.time += dt; const T = (s.time + DAY * .12) / DAY; this.sunD = llDir(14, 7.4 + 55 - T * 360); u.uSun.value.set(...this.sunD); u.uTime.value += dt; this.sky.material.uniforms.uMoon.value.set(...llDir(-8, 7.4 + 200 - T * 345));
    if (this.playing) this.moveMe(dt); else this.turn(dt * .03); const agl = this.camera(dt); this.dt = dt;
    const E = this.eye; u.uAlt.value = Math.max(0, this.camAlt); u.uCamUp.value.set(...this.up); u.uFog.value = Math.exp(-Math.max(0, this.camAlt - 60) / 700) / 2600; u.uSea.value = this.seaV;
    if (this.playing) { this.aim(); if (!this.ui.tab) this.work(dt); if (dist(this.d, this.press) * R < 2.6 && s.bag > 0 && !this.fly) { this.dl = (this.dl || 0) + dt; if (this.dl > .15) { const a = this.eco.deliver(); this.snd.press(); this.ui.toast(`${area(a)} gepresst`); this.pr = 1; } } else this.dl = 0;
      const e0 = s.earned, w = this.fleet.update(dt, E); if (w && s.removed < this.world.ocean) { const q = Math.min(w, this.world.ocean - s.removed); s.removed += q; this.pay(q * this.eco.f.water); } void e0; const L = this.world.seaLevel(s.removed); if (L !== this.seaV) this.seaV = L;
      this.inc.push([s.time, s.earned]); while (this.inc.length > 2 && s.time - this.inc[0][0] > 12) this.inc.shift(); const [a, b] = this.inc[0]; this.incomeV = s.earned < b ? (this.inc = [], 0) : (s.earned - b) / Math.max(2, s.time - a); s.pos = { d: this.d, f: this.fwd, a: this.alt }; }
    this.ter.update(E, this.seaV, this.playing ? 5 : 14); this.flora.update(E, this.up, Math.max(agl, this.camAlt > 2000 ? this.camAlt : 0)); this.fx(dt); this.marker(); this.sky.material.uniforms.uInv.value.copy(this.cam.projectionMatrix).multiply(new THREE.Matrix4().makeRotationFromQuaternion(this.cam.quaternion.clone().invert())).invert();
    this.pr = Math.max(0, (this.pr || 0) - dt * 2.2); this.st.press.position.y = 2.6 - Math.sin(this.pr * Math.PI) * .85; this.st.globe.rotation.y += dt * .5; for (const o of this.objs) { o.m.position.set(o.p[0] - E[0], o.p[1] - E[1], o.p[2] - E[2]); o.m.visible = o.m.position.length() < 4000; if (o.big) o.m.scale.setScalar(o.big); }
    if (s.beacon) { const d = s.beacon, h = R + Math.max(this.world.height(d), this.seaV); this.beacon.visible = true; this.beacon.position.set(d[0] * h - E[0], d[1] * h - E[1], d[2] * h - E[2]); this.beacon.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V3(d)); } else this.beacon.visible = false;
    const day = Math.min(1, Math.max(0, (dot(this.up, this.sunD) + .14) / .36)); this.sun.position.set(...this.sunD.map(v => v * 50)); this.sun.intensity = 2.5 * day; this.hemi.position.set(...this.up); this.hemi.intensity = .75 + 1.1 * day; if (this.playing) { this.hud(dt); this.snd.music(day < .3); }
    this.r.clear(); this.r.render(this.scene, this.cam);
    if (this.hands.visible && this.playing) { this.hc.aspect = this.cam.aspect; this.hc.updateProjectionMatrix(); this.hc.quaternion.copy(this.cam.quaternion); this.hh.position.copy(this.hemi.position); this.hh.intensity = this.hemi.intensity; this.hl.position.copy(this.sun.position); this.hl.intensity = this.sun.intensity; this.r.clearDepth(); this.r.render(this.hs, this.hc); }
  }
}
import { faceDir } from './geo.js'; Game.prototype.fd = faceDir;
const g = new Game(); if (location.hash === '#test') window.game = g;
g.boot().catch(e => { console.error(e); $('#play').textContent = 'Start fehlgeschlagen'; $('#lead').textContent = /webgl/i.test(e) ? 'Dein Browser zeigt kein 3D an. Schalte in den Einstellungen die Hardwarebeschleunigung ein.' : 'Beim Laden ging etwas schief. Lade die Seite neu.'; });
