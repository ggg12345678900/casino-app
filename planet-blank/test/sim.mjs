// Balancing: ein vernuenftiger Spieler kauft immer, was sich am schnellsten rechnet.
import { readFileSync } from 'node:fs';
import { Economy, newState, makePages, TOOLS, PUMPS, ROBOTS, NODES, fmt } from '../js/economy.js'; import { TOTAL } from '../js/geo.js';
const pages = makePages(JSON.parse(readFileSync(new URL('../data/atlas.json', import.meta.url)))), s = newState(), e = new Economy(s, pages);
let area = 0, t = 0; const WATER = 1.335e18 / 250 ** 3 * 4, mil = [], seen = new Set();
const land = () => ROBOTS.filter(r => r.kind === 'moss' || r.kind === 'sea').reduce((a, r) => a + e.rate(r), 0);
const water = () => ROBOTS.filter(r => r.kind === 'water').reduce((a, r) => a + e.rate(r), 0);
const income = () => { const f = e.f, hand = Math.PI * f.radius ** 2 / f.delay * .42 * (1 + f.echo + 9 * f.chain) * (f.post ? .85 : Math.min(.8, f.bag / (Math.PI * f.radius ** 2 / f.delay * .42 * 25 + f.bag) + .1)); return [(hand + land()) * f.price * (1 + 3 * f.nb) * (1 + 4 * f.gold), water() * f.water + (s.removed < WATER ? f.pump * f.water * .15 : 0), hand + land()]; };
const mark = (k, m) => { if (!seen.has(k)) { seen.add(k); mil.push(`${(t / 60).toFixed(1).padStart(7)} min  ${m}`); } };
while (t < 60 * 3600 && area < TOTAL * .999) {
  const [a, w, m2] = income(), dt = t < 1800 ? 1 : 5, d = Math.min(m2 * dt, TOTAL - area); area += d; e.earn(a * dt * (m2 ? d / (m2 * dt) : 0)); s.removed = Math.min(WATER, s.removed + (water() + e.f.pump * .15) * dt); e.earn(s.removed < WATER ? w * dt : 0);
  t += dt; let sum = 0; for (let i = 0; i < pages.length; i++) { sum += pages[i].a * pages[i].hex.length; if (area >= sum && s.page === i) { s.page++; e.refresh(); mark('p' + i, `Atlas: ${pages[i].n} fertig`); } }
  for (let k = 0; k < 6; k++) {
    const base = a + w; let best = null; const tryit = (c, go, undo, name) => { if (!(c < Infinity)) return; const b = JSON.stringify([s.up, s.bots, s.tool, s.pump]); go(); e.refresh(); const [x, y] = income(), g = x + y - base; [s.up, s.bots, s.tool, s.pump] = JSON.parse(b); e.refresh(); const sc = (c / Math.max(base, .01)) + c / Math.max(g, base * 1e-4); if (!best || sc < best.sc) best = { sc, c, go, name }; };
    if (TOOLS[s.tool + 1]) tryit(TOOLS[s.tool + 1].c, () => s.tool++, 0, 'Werkzeug ' + TOOLS[s.tool + 1].n);
    if (PUMPS[s.pump + 1]) tryit(PUMPS[s.pump + 1].c, () => s.pump++, 0, 'Pumpe ' + PUMPS[s.pump + 1].n);
    ROBOTS.forEach((r, i) => { if (e.botOpen(i) && r.kind !== 'map') tryit(e.botCost(r), () => s.bots[r.id] = (s.bots[r.id] || 0) + 1, 0, 'Roboter ' + r.n); });
    NODES.forEach(n => { if (e.lv(n.id) < n.m && (!n.p || e.lv(n.p))) tryit(e.nodeCost(n), () => s.up[n.id] = e.lv(n.id) + 1, 0, 'Upgrade ' + n.n); });
    if (best && s.taler >= best.c) { s.taler -= best.c; best.go(); e.refresh(); mark(best.name, `${best.name}   [${fmt(best.c)} T, blank ${(area / TOTAL * 100).toPrecision(2)} %]`); } else break;
  }
}
console.log(mil.join('\n')); console.log(`Ende nach ${(t / 3600).toFixed(1)} h, blank ${(area / TOTAL * 100).toFixed(1)} %, Wasser ${(s.removed / WATER * 100).toFixed(1)} %, Einkommen ${fmt(income()[0] + income()[1])}/s`);
