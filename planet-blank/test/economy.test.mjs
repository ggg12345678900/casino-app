import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Economy, newState, makePages, NODES, ROBOTS, TOOLS, PUMPS, PERKS, fmt } from '../js/economy.js'; import { TOTAL } from '../js/geo.js';
const shapes = JSON.parse(readFileSync(new URL('../data/atlas.json', import.meta.url))), mk = () => { const s = newState(); return [new Economy(s, makePages(shapes)), s]; };
test('Rucksack begrenzt, Presse fuellt das Lager', () => { const [e, s] = mk(); e.collect(9, 9); assert.equal(s.bag, 5); e.deliver(); assert.equal(s.stock, 5); assert.equal(s.bag, 0); assert.equal(e.can(), 5); });
test('Nachbarn bringen Bonus, volle Seite bringt Dauerbonus', () => {
  const [e, s] = mk(); e.store(19, 19); const p = e.pages[0], a = e.place(0, false), b = e.place(p.nb[0][0], false); assert.equal(a.pay, 1); assert.ok(Math.abs(b.pay - 1.1) < 1e-9); assert.equal(e.place(0), null);
  let last; for (let i = 0; i < 17; i++) last = e.autoPlace(); assert.ok(last.done); assert.equal(s.page, 1); assert.equal(e.f.global, 1.5); assert.equal(e.autoPlace(), null);
});
test('Kaufen prueft Geld, Vorgaenger und Hoechststufe', () => { const [e, s] = mk(), g = NODES[0], b = NODES.find(n => n.p === g.id); assert.equal(e.buyNode(g), false); s.taler = 1e30; assert.equal(e.buyNode(b), false); while (e.buyNode(g)); assert.equal(e.lv(g.id), g.m); assert.ok(e.buyNode(b)); });
test('Roboter: Sammelpreis gleich Einzelpreise, Tempo verdoppelt bei 25', () => { const [e, s] = mk(), r = ROBOTS[0]; let sum = 0; s.taler = 1e9; const c = e.botCost(r, 5); for (let i = 0; i < 5; i++) { sum += e.botCost(r); e.buyBot(r); } assert.ok(Math.abs(sum - c) < 1e-6 * c); s.bots.schneck = 24; const a = e.rate(r) / 24; s.bots.schneck = 25; assert.ok(Math.abs(e.rate(r) / 25 / a - 2) < 1e-9); });
test('Daten sind stimmig', () => {
  const id = new Set(NODES.map(n => n.id)); assert.equal(id.size, NODES.length); for (const n of NODES) { assert.ok(!n.p || id.has(n.p), n.id); assert.ok(n.c > 0 && n.g >= 1); }
  for (const l of [TOOLS, PUMPS]) for (let i = 1; i < l.length; i++) assert.ok(l[i].c > l[i - 1].c && (l[i].r || l[i].q) > (l[i - 1].r || l[i - 1].q));
  const [e] = mk(), all = e.pages.reduce((a, p) => a + p.a * p.hex.length, 0); assert.ok(all < TOTAL && all > TOTAL * .95, 'Atlas passt auf die Erde');
});
test('Neue Erde behaelt Staub und Boni, sonst nichts', () => { const [e, s] = mk(); s.taler = 1e9; s.bots.igel = 4; s.perk = { wert: 1 }; const g = e.prestige(TOTAL); assert.ok(g > 50); assert.equal(s.dust, g); assert.equal(s.taler, 0); assert.deepEqual(s.bots, {}); assert.equal(e.f.price, 1.5); assert.ok(e.buyPerk(PERKS[1])); });
test('Zahlen lesbar', () => { assert.equal(fmt(1.5), '1,5'); assert.equal(fmt(12345), '12,3 Tsd.'); assert.equal(fmt(3.2e9, 'T'), '3,2 Mrd. T'); });
