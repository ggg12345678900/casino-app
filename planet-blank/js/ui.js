// Fenster: Werkstatt, Roboter, Atlas, Reisebuch, Sternenstaub, Menue
import * as THREE from '../vendor/three.module.js';
import { TOOLS, PUMPS, ROBOTS, NODES, PERKS, PLACES, MILES, fmt } from './economy.js';
import { robotModel } from './models.js'; import { TOTAL } from './geo.js';
const $ = s => document.querySelector(s), IC = { // kleine Strichzeichnungen
  griff: 'M5 19l9-9M12 5l7 7M9 21l-6-6', breite: 'M2 12h20M6 8l-4 4 4 4M18 8l4 4-4 4', arm: 'M4 20l6-6M10 14l5-5M15 9l5-5M20 9V4h-5', echo: 'M5 12h.01M9 8a6 6 0 010 8M13 5a10 10 0 010 14M17 3a14 14 0 010 18', kette: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2', holz: 'M12 21v-7M12 14a5 5 0 100-10 5 5 0 000 10M8 21h8', eis: 'M12 2v20M3 7l18 10M21 7L3 17', dschungel: 'M4 20C4 9 11 4 20 4c0 9-5 16-16 16zM4 20l9-9', nacht: 'M20 14A8 8 0 1110 4a7 7 0 0010 10z',
  ruck: 'M6 21V10a6 6 0 0112 0v11zM9 14h6v4H9zM9 5V3h6v2', beine: 'M8 3v10l-3 7h5M16 3v10l3 7h-5', flug: 'M12 12v9M12 12c-3-5-8-5-9-3s4 4 9 3M12 12c3-5 8-5 9-3s-4 4-9 3', schub: 'M8 3h8v8l-4 3-4-3zM10 17v4M14 17v4', post: 'M3 8h11a4 4 0 014 4v9M3 13h9v8', reise: 'M4 20h16M7 20l6-13M13 7l6 3M13 7a2 2 0 10-.1 0', nase: 'M10 4L6 16c0 4 12 4 12 0L14 4',
  preis: 'M12 3l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z', nachbar: 'M7 4l5 3v6l-5 3-5-3V7zM17 8l5 3v6l-5 3-5-3', hand: 'M7 21v-8L5 8l2-1 3 5V4h2v7h1V5h2v7h1V8h2v8l-3 5z', gold: 'M12 2l9 5v10l-9 5-9-5V7zM12 7l4 3v4l-4 3-4-3v-4z', siegel: 'M12 14a6 6 0 100-12 6 6 0 000 12M9 13l-2 9 5-3 5 3-2-9', web: 'M12 2v20M2 12h20M5 5l14 14M19 5L5 19M12 7l4 5-4 5-4-5z', fern: 'M5 3h14v18H5zM9 3v18M12 8h4',
  takt: 'M8 21L11 3h2l3 18zM12 15l6-9', schwarm: 'M6 8h.01M12 5h.01M18 9h.01M8 14h.01M15 15h.01M11 19h.01M12 10h.01', rabatt: 'M5 19L19 5M7 9a2 2 0 100-4 2 2 0 000 4M17 19a2 2 0 100-4 2 2 0 000 4', feuer: 'M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 1 2 2 2 3 1s0-4 0-7z', akku: 'M4 7h14v10H4zM21 10v4M8 10v4M12 10v4', sorte: 'M6 3v8a3 3 0 006 0V3M9 14v7M17 3v18M17 3c3 2 3 8 0 10', land: 'M2 19l6-9 4 5 3-4 7 8z', see: 'M2 9c3-3 5 3 8 0s5 3 8 0 3 0 4 0M2 15c3-3 5 3 8 0s5 3 8 0 3 0 4 0', eile: 'M4 20L18 6M18 6l2-2M5 8c3-4 7-5 10-3',
  salz: 'M12 3l7 9-7 9-7-9zM5 12h14', druck: 'M12 21a9 9 0 110-18 9 9 0 010 18M12 12l4-5M12 12h.01', perle: 'M12 16a5 5 0 100-10 5 5 0 000 10M3 13c3 9 15 9 18 0', tang: 'M8 21c-4-6 4-8 0-16M15 21c4-5-4-8 1-13', sog: 'M12 12a2 2 0 013 2c-1 4-8 3-8-2 0-7 11-8 13 0 1 6-5 9-9 9' };
const rich = s => s.replace(/\{(.+?)\}/g, '<em>$1</em>'), area = x => x >= 1e6 ? fmt(x / 1e6, 'km²') : fmt(x, 'm²');
export { area };

export class UI {
  constructor(g) {
    this.g = g; this.tab = null; this.zoom = .8; this.pan = [0, 0]; this.pick = null; this.shots = {};
    this.names = { werk: 'Werkstatt', bots: 'Roboter', atlas: 'Atlas', reise: 'Reisebuch', staub: 'Sternenstaub', menu: 'Menü' };
    $('#tabs').innerHTML = Object.entries(this.names).map(([k, n]) => `<button data-t="${k}">${n}</button>`).join('');
    $('#tabs').onclick = e => e.target.dataset.t && this.show(e.target.dataset.t); $('#close').onclick = () => g.closePanel(true);
    $('#body').addEventListener('click', e => this.click(e)); $('#body').addEventListener('input', e => this.input(e));
    $('#body').addEventListener('pointerover', e => { const n = e.target.closest?.('.node'); if (n) { this.pick = n.dataset.n; this.info(); } });
    $('#body').addEventListener('wheel', e => { if (this.tab !== 'werk' || !e.target.closest('#sky')) return; e.preventDefault(); this.zoom = Math.min(1.5, Math.max(.45, this.zoom * (e.deltaY > 0 ? .9 : 1.1))); this.moveTree(); }, { passive: false });
    let d = null; $('#body').addEventListener('pointerdown', e => { if (e.target.closest('#sky') && !e.target.closest('.node')) { d = [e.clientX - this.pan[0], e.clientY - this.pan[1]]; $('#sky').classList.add('drag'); } });
    addEventListener('pointermove', e => { if (d) { this.pan = [e.clientX - d[0], e.clientY - d[1]]; this.moveTree(); } }); addEventListener('pointerup', () => { d = null; $('#sky')?.classList.remove('drag'); });
    setInterval(() => this.tick(), 250);
  }
  toast(t, big) { const d = document.createElement('div'); d.textContent = t; if (big) d.className = 'big'; $('#toasts').append(d); while ($('#toasts').children.length > 5) $('#toasts').firstChild.remove(); setTimeout(() => d.remove(), big ? 6500 : 3800); }
  show(t) {
    if (t === 'atlas' && !this.g.atlasOk()) { this.toast('Der Atlas liegt auf dem Leuchttisch neben der Presse. Mit dem Taschenatlas geht es überall.'); if (this.tab) return; t = 'werk'; }
    this.tab = t; $('#panel').hidden = false; for (const b of $('#tabs').children) b.classList.toggle('on', b.dataset.t === t); $('#body').scrollTop = 0; this['r_' + t](); this.tick();
  }
  hide() { this.tab = null; $('#panel').hidden = true; }
  tick() { if (!this.tab) return; const s = this.g.s; $('#cash').textContent = this.tab === 'staub' ? s.dust + ' Staub' : fmt(s.taler, 'T'); if (this.tab === 'werk') this.upWerk(); if (this.tab === 'bots') this.upBots(); if (this.tab === 'atlas') this.upAtlas(); if (this.tab === 'staub') this.upStaub(); }
  // ---- Werkstatt
  xy(n) { const a = n.a * Math.PI / 180; return [Math.cos(a) * n.o * 196, Math.sin(a) * n.o * 108]; }
  r_werk() {
    const line = NODES.map(n => { const [x, y] = this.xy(n), [u, v] = n.p ? this.xy(NODES.find(q => q.id === n.p)) : [0, 0]; return `<line id="l_${n.id}" x1="${u}" y1="${v}" x2="${x}" y2="${y}"/>`; }).join('');
    $('#body').innerHTML = `<div class="work"><div class="bench"><h3>Moos-Werkzeug</h3><div id="nt"></div><h3>Wasser-Werkzeug</h3><div id="np"></div></div><div id="sky"><div id="orb"><svg>${[1, 2, 3, 4].map(o => `<ellipse rx="${o * 196}" ry="${o * 108}"/>`).join('')}${line}</svg><div id="core">Putz-<br>roboter</div>${NODES.map(n => { const [x, y] = this.xy(n); return `<button class="node" data-n="${n.id}" id="n_${n.id}" style="left:${x}px;top:${y}px"><i><span><svg viewBox="0 0 24 24"><path d="${IC[n.id]}"/></svg></span></i>${n.n}</button>`; }).join('')}</div><div id="info"></div></div></div>`;
    this.moveTree(); this.upWerk(); this.info();
  }
  moveTree() { const o = $('#orb'); if (o) o.style.transform = `translate(${this.pan[0]}px,${this.pan[1]}px) scale(${this.zoom})`; }
  upWerk() {
    const e = this.g.eco, s = this.g.s, card = (l, i, k, stat) => { const now = l[i], t = l[i + 1], h = (now ? `<p>Du hast: <b>${now.n}</b><br>${stat(now)}</p>` : '') + (t ? `<button class="next ${s.taler >= t.c ? 'ok' : ''}" data-buy="${k}"><h4>${t.n}</h4><p>${t.d}<br>${stat(t)}</p><span class="cost">${fmt(t.c, 'T')}</span></button>` : '<p>Mehr geht nicht. Du hast das Beste, was es gibt.</p>'); const b = $('#n' + k); if (b.dataset.h !== h) { b.innerHTML = h; b.dataset.h = h; } };
    const rk = e.f.radius / TOOLS[s.tool].r; card(TOOLS, s.tool, 't', t => 'Breite ' + fmt(t.r * 2 * rk, 'm')); card(PUMPS, s.pump, 'p', t => 'Saugt ' + fmt(t.q * 1.3 ** e.lv('druck') * 1.5 ** e.lv('sog'), 'm³/s'));
    for (const n of NODES) { const l = e.lv(n.id), open = !n.p || e.lv(n.p), b = $('#n_' + n.id); b.className = 'node' + (l >= n.m ? ' max' : !open ? ' lock' : s.taler >= e.nodeCost(n) ? ' ok' : ''); b.firstChild.style.setProperty('--p', l / n.m * 100 + '%'); $('#l_' + n.id).setAttribute('class', l ? 'on' : ''); }
    this.info();
  }
  info() { const i = $('#info'); if (!i) return; const n = NODES.find(q => q.id === this.pick); if (!n) { i.innerHTML = '<p>Zeig auf einen Knoten, um zu sehen, was er bringt. Klick kauft eine Stufe. Ziehen verschiebt, das Mausrad zoomt.</p>'; return; } const e = this.g.eco, l = e.lv(n.id), c = e.nodeCost(n), full = l >= n.m, open = !n.p || e.lv(n.p); i.innerHTML = `<div><h4>${n.n} <small>${l}/${n.m}</small></h4><p>${rich(n.d)}</p></div><span class="cost ${!full && open && this.g.s.taler >= c ? 'ok' : ''}">${full ? 'Voll ausgebaut' : open ? fmt(c, 'T') : 'Erst: ' + NODES.find(q => q.id === n.p).n}</span>`; }
  // ---- Roboter
  shot(id) {
    if (this.shots[id]) return this.shots[id]; if (!this.rt) { const r = this.rt = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(184, 184); this.rs = new THREE.Scene(); this.rs.add(new THREE.HemisphereLight('#ffeedd', '#6b4a80', 2.2)); const d = new THREE.DirectionalLight('#fff', 2.6); d.position.set(2, 4, 3); this.rs.add(d); this.rc = new THREE.PerspectiveCamera(30, 1, .1, 50); }
    const m = robotModel(id); this.rs.add(m); const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), q = b.getSize(new THREE.Vector3()).length(); this.rc.position.set(c.x + q * .95, c.y + q * .62, c.z + q * 1.35); this.rc.lookAt(c); this.rt.render(this.rs, this.rc); this.rs.remove(m); return (this.shots[id] = this.rt.domElement.toDataURL());
  }
  r_bots() { $('#body').innerHTML = `<div class="bots">${ROBOTS.map((r, i) => `<div class="bot" id="b_${r.id}"><img alt="" src="${this.shot(r.id)}"><h4><span>${r.n}</span><b></b></h4><p class="d"></p><div class="bar"><i></i></div><div class="row"><button data-bot="${i}" data-c="1"></button><button data-bot="${i}" data-c="10"></button><button data-bot="${i}" data-c="0"></button></div></div>`).join('')}</div>`; this.upBots(); }
  upBots() {
    const e = this.g.eco, s = this.g.s; ROBOTS.forEach((r, i) => {
      const b = $('#b_' + r.id), n = s.bots[r.id] || 0, open = e.botOpen(i), u = r.kind === 'map' ? 'Sechsecke/s' : r.kind === 'water' ? 'm³/s' : 'm²/s'; b.classList.toggle('lock', !open); b.querySelector('h4 span').textContent = open ? r.n : 'Noch unbekannt'; b.querySelector('b').textContent = n || ''; b.querySelector('img').style.filter = open ? '' : 'brightness(0) opacity(.5)';
      const nx = MILES.find(m => m > n), pv = MILES.filter(m => m <= n).pop() || 0; b.querySelector('.d').textContent = !open ? 'Verdiene mehr Taler, dann meldet er sich.' : r.d + (n ? ` Zusammen ${r.kind === 'map' ? e.rate(r).toFixed(1).replace('.', ',') : fmt(e.rate(r))} ${u}.` : ` Schafft ${String(r.v < 10 ? r.v : fmt(r.v)).replace('.', r.v < 10 ? ',' : '.')} ${u}.`) + (nx ? ` Doppeltes Tempo ab ${nx}.` : '');
      b.querySelector('.bar i').style.width = nx ? (n - pv) / (nx - pv) * 100 + '%' : '100%'; const mx = e.botMax(r);
      [...b.querySelectorAll('button')].forEach((q, k) => { const c = k === 2 ? Math.max(1, mx) : k ? 10 : 1, p = e.botCost(r, c), ok = open && p <= s.taler; q.className = ok ? 'ok' : ''; q.disabled = !open; q.innerHTML = `${k === 2 ? 'Max ' + (mx || '') : '+' + c}<br>${fmt(p, 'T')}`; });
    });
  }
  // ---- Atlas
  r_atlas() {
    $('#body').innerHTML = '<div class="atlas"><div class="pages"></div><div class="sheet"><canvas></canvas><div id="stock"></div></div></div>'; const c = this.cv = $('.sheet canvas'); this.hov = -1; this.fl = [];
    let down = false; const at = e => { const r = c.getBoundingClientRect(); this.mx = e.clientX - r.left; this.my = e.clientY - r.top; this.hov = this.hexAt(this.mx, this.my); };
    c.onpointerdown = e => { down = true; c.setPointerCapture(e.pointerId); at(e); this.put(); }; c.onpointermove = e => { at(e); if (down) this.put(); }; c.onpointerup = () => down = false; c.onpointerleave = () => { if (!down) this.hov = -1; };
    this.pageShown = -1; const loop = () => { if (this.tab !== 'atlas') return; this.drawAtlas(); requestAnimationFrame(loop); }; this.upAtlas(); loop();
  }
  layout() { const p = this.g.pages[this.g.s.page]; if (!p) return null; const xs = p.hex.map(([i, j]) => i + (j & 1) * .5), ys = p.hex.map(h => h[1] * .866), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = this.cv.clientWidth, h = this.cv.clientHeight - 80, u = Math.min((w - 70) / (x1 - x0 + 1), (h - 50) / (y1 - y0 + 1.2), 74); return { p, u, X: k => w / 2 + (xs[k] - (x0 + x1) / 2) * u, Y: k => 16 + h / 2 + (ys[k] - (y0 + y1) / 2) * u }; }
  hexAt(x, y) { const L = this.layout(); if (!L) return -1; let b = -1, q = L.u * .56; L.p.hex.forEach((_, k) => { const d = Math.hypot(L.X(k) - x, L.Y(k) - y); if (d < q) { q = d; b = k; } }); return b; }
  brush() { const L = this.layout(); if (!L || this.hov < 0) return []; const n = [1, 3, 7, 19][this.g.eco.f.hand]; return L.p.hex.map((_, k) => [Math.hypot(L.X(k) - L.X(this.hov), L.Y(k) - L.Y(this.hov)), k]).sort((a, b) => a[0] - b[0]).slice(0, n).filter(q => q[0] < L.u * 2.2).map(q => q[1]); }
  put() {
    const e = this.g.eco, L = this.layout(); if (!L) return; let any = false; for (const k of this.brush()) { if (this.g.s.placed[k]) continue; const x = L.X(k), y = L.Y(k), q = e.place(k); if (!q) { if (!any && performance.now() - (this.nt || 0) > 900) { this.nt = performance.now(); this.g.snd.no(); this.fl.push({ x, y, t: 0, s: 'Zu wenig Moos' }); } break; }
      any = true; this.g.snd.hex(q.nb, q.gold); this.fl.push({ x, y, t: 0, s: '+' + fmt(q.pay), g: q.gold }); if (q.done) { this.g.pageDone(q.page); this.upAtlas(); return; } } if (any) this.upAtlas();
  }
  upAtlas() {
    const g = this.g, s = g.s, h = g.pages.map((p, i) => `<div class="${i < s.page ? 'done' : i === s.page ? 'on' : ''}">${p.n}<small>${i < s.page ? 'fertig, alles ×' + (1 + (p.b - 1) * (1 + .2 * g.eco.lv('siegel'))).toFixed(1).replace('.', ',') : i === s.page ? `${s.placed.filter(Boolean).length} von ${p.hex.length}, je ${area(p.a)}` : `bringt alles ×${String(p.b).replace('.', ',')}`}</small></div>`).join(''), b = $('.pages'); if (b.dataset.h !== h) { b.innerHTML = h; b.dataset.h = h; }
    const n = g.eco.can(); $('#stock').innerHTML = s.page >= g.pages.length ? 'Der Atlas ist voll. Neues Moos wird direkt verkauft.' : `Lager: ${area(s.stock)}, reicht für ${fmt(n)} ${n === 1 ? 'Sechseck' : 'Sechsecke'}<small>${n ? 'Klicken oder ziehen zum Auslegen. Jeder Nachbar bringt ' + Math.round(g.eco.f.nb * 100) + ' % mehr.' : 'Trag Moos ab und wirf es in die Presse.'}</small>`;
  }
  drawAtlas() {
    const c = this.cv, D = Math.min(2, devicePixelRatio), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * D) || c.height !== Math.round(h * D)) { c.width = Math.round(w * D); c.height = Math.round(h * D); }
    const x = c.getContext('2d'), L = this.layout(), s = this.g.s; x.setTransform(D, 0, 0, D, 0, 0); x.fillStyle = '#173a45'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffffff0d'; x.lineWidth = 1.5; for (let i = 1; i < 16; i++) { x.beginPath(); for (let a = 0; a <= 64; a++) { const t = a / 64 * 6.2832, r = i * 62 * (1 + .09 * Math.sin(t * 3 + i * .5) + .05 * Math.sin(t * 5 - i)); x.lineTo(w * .46 + Math.cos(t) * r * 1.25, h * .5 + Math.sin(t) * r); } x.stroke(); }
    if (L) { const hx = (X, Y, r) => { x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(X + Math.sin(i * Math.PI / 3) * r, Y + Math.cos(i * Math.PI / 3) * r); x.closePath(); }, R = L.u * .577, C = ['#35b795', '#2f9f9c', '#4fc48e', '#3f86b0', '#8a5fae', '#c65f9a'], br = new Set(this.brush()), t = performance.now() / 1000;
      L.p.hex.forEach((q, k) => { const X = L.X(k), Y = L.Y(k), on = s.placed[k]; hx(X, Y, R * (on ? .965 : .9)); if (on) { x.fillStyle = on === 2 ? '#ffcf6b' : C[(q[0] * 7 + q[1] * 13 + s.page) % 6]; x.fill(); x.fillStyle = '#ffffff26'; for (let i = 0; i < 5; i++) { const a = i * 2.4 + k, r = R * (.2 + .11 * i); x.beginPath(); x.arc(X + Math.cos(a) * r, Y + Math.sin(a) * r, R * .09, 0, 7); x.fill(); } } else { x.fillStyle = br.has(k) ? '#ffffff4d' : '#0d262e'; x.fill(); x.strokeStyle = br.has(k) ? '#fbeedd' : '#e39a6d80'; x.lineWidth = 1.5; x.stroke(); } if (on === 2) { hx(X, Y, R * .6); x.strokeStyle = `rgba(255,255,255,${.5 + .4 * Math.sin(t * 3 + k)})`; x.lineWidth = 2; x.stroke(); } }); }
    x.textAlign = 'center'; this.fl = this.fl.filter(f => (f.t += 1 / 60) < 1).slice(-60); for (const f of this.fl) { x.globalAlpha = 1 - f.t; x.font = `800 ${f.g ? 24 : 17}px Figtree`; x.fillStyle = f.g ? '#ffd98a' : '#fbeedd'; x.fillText(f.s, f.x, f.y - 12 - f.t * 46); } x.globalAlpha = 1;
  }
  // ---- Reisebuch, Sternenstaub, Menue
  r_reise() {
    const g = this.g, s = g.s, can = g.eco.lv('reise'); $('#body').innerHTML = `<div class="list"><h2>${s.found.length} von ${PLACES.length} Orten entdeckt</h2><p class="wide">Jeder Ort bringt für immer 4 % mehr Taler. ${can ? 'Klick auf einen entdeckten Ort, um hinzuspringen.' : 'Mit dem Reisekatapult springst du zu entdeckten Orten.'} Versunkene Orte tauchen erst auf, wenn das Meer sinkt. Der nächste Ort steht im Kompass.</p>${PLACES.map((p, i) => { const got = s.found.includes(i); return `<button class="place ${got ? 'got' : ''} ${got && can ? 'go' : ''}" data-place="${i}">${p[0]}<small>${got ? 'entdeckt' : (p[3] ? 'versunken, ' : '') + g.distText(i)}</small></button>`; }).join('')}</div>`;
  }
  r_staub() {
    $('#body').innerHTML = `<div class="list"><h2>Eine neue Erde</h2><p class="wide">Schick diese Erde blank ins All und fang auf einer frisch zugewachsenen an. Taler, Werkzeuge, Roboter und Atlas beginnen von vorn. Sternenstaub und seine Boni bleiben für immer.</p><div class="wide" id="pres"></div><h2>Dauerhafte Boni</h2>${PERKS.map((p, i) => `<button class="place perk" data-perk="${i}"></button>`).join('')}</div>`; this.sure = false; this.upStaub();
  }
  upStaub() { const g = this.g, e = g.eco, n = e.dustGain(g.peel.area), h = `<button class="act" data-act="neu" ${n ? '' : 'disabled'}>${this.sure ? 'Wirklich neu beginnen?' : `Neue Erde für ${n} Staub`}</button>${n ? '' : ` <small>Den ersten Staub gibt es ab ${area(2e6)} blanker Fläche.</small>`}`, b = $('#pres'); if (b.dataset.h !== h) { b.innerHTML = h; b.dataset.h = h; } PERKS.forEach((p, i) => { const q = $(`[data-perk="${i}"]`), l = e.pk(p.id); q.classList.toggle('ok', l < p.m && g.s.dust >= e.perkCost(p)); q.innerHTML = `${p.n} ${l}/${p.m}<small>${p.d.replace(/[{}]/g, '')}<br>${l >= p.m ? 'voll' : 'Kostet ' + e.perkCost(p) + ' Staub'}</small>`; }); }
  r_menu() {
    const s = this.g.s, S = s.set, sl = (k, n, a, b, st) => `<label>${n}<input type="range" id="set_${k}" data-set="${k}" min="${a}" max="${b}" step="${st}" value="${S[k]}"></label>`, H = Math.floor(s.time / 3600), M = Math.floor(s.time / 60) % 60;
    $('#body').innerHTML = `<div class="menu"><h2>Einstellungen</h2>${sl('vol', 'Klänge', 0, 1, .05)}${sl('music', 'Musik', 0, 1, .05)}${sl('sens', 'Mausgefühl', .3, 3, .1)}${sl('fov', 'Sichtfeld', 60, 100, 1)}${sl('detail', 'Moos und Bäume', .3, 1.6, .1)}<small>Ruckelt es, stell „Moos und Bäume“ kleiner.</small>
    <h2>Dein Stand</h2><table>${[['Spielzeit', `${H} h ${M} min`], ['Blanke Fläche', area(this.g.peel.area) + ' von ' + area(TOTAL)], ['Verdient', fmt(s.earned, 'T')], ['Gefällte Bäume', fmt(s.trees)], ['Abgepumpt', fmt(s.removed, 'm³')], ['Erden geputzt', s.runs]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>
    <div class="row"><button class="act" data-act="weiter">Weiterspielen</button><button class="act alt" data-act="copy">Spielstand kopieren</button><button class="act alt" data-act="paste">Spielstand einfügen</button><button class="act alt" data-act="wipe">Alles löschen</button></div><textarea id="savebox" aria-label="Spielstand" hidden rows="3"></textarea>
    <small>Speichert alle 20 Sekunden in diesem Browser. Höhendaten: Terrain Tiles (Mapzen, AWS Open Data) mit ETOPO1 (NOAA), SRTM (NASA/USGS), EU-DEM (Copernicus) und weiteren. Klima aus NASA Blue Marble, Grenzen aus Natural Earth, 3D mit three.js.</small></div>`; this.del = false;
  }
  input(e) { const k = e.target.dataset?.set; if (k) { this.g.s.set[k] = +e.target.value; this.g.applySet(); } }
  async click(e) {
    const g = this.g, t = e.target.closest('button'); if (!t) return; const d = t.dataset, ok = r => { r ? g.snd.buy() : g.snd.no(); this.tick(); };
    if (d.n) { this.pick = d.n; const n = NODES.find(q => q.id === d.n), r = g.eco.buyNode(n); ok(r); if (r) g.bought(n.id); }
    if (d.buy) { const r = d.buy === 't' ? g.eco.buyTool() : g.eco.buyPump(); ok(r); if (r) g.newTool(d.buy === 't' ? 0 : 1); }
    if (d.bot) { const r = ROBOTS[d.bot], c = +d.c || Math.max(1, g.eco.botMax(r)); ok(g.eco.buyBot(r, c)); }
    if (d.place) { if (g.s.found.includes(+d.place) && g.eco.lv('reise')) g.travel(+d.place); }
    if (d.perk) ok(g.eco.buyPerk(PERKS[d.perk]));
    if (d.act === 'neu') { if (!this.sure) { this.sure = true; this.upStaub(); setTimeout(() => { this.sure = false; }, 5000); } else g.newEarth(); }
    if (d.act === 'weiter') g.closePanel(true);
    if (d.act === 'copy') { const b = $('#savebox'); b.hidden = false; b.value = await g.exportSave(); b.select(); try { await navigator.clipboard.writeText(b.value); this.toast('Spielstand kopiert'); } catch { this.toast('Mit Strg+C aus dem Feld kopieren'); } }
    if (d.act === 'paste') { const b = $('#savebox'); if (b.hidden || !b.value) { b.hidden = false; b.value = ''; b.focus(); this.toast('Spielstand ins Feld einfügen, dann noch einmal klicken'); } else if (!await g.importSave(b.value)) this.toast('Das ist kein gültiger Spielstand'); }
    if (d.act === 'wipe') { if (!this.del) { this.del = true; t.textContent = 'Wirklich alles löschen?'; } else g.wipeAll(); }
  }
}
