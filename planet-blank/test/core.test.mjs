import test from 'node:test'; import assert from 'node:assert/strict';
import { R, TOTAL, cellArea, faceDir, dirFace, llDir, dirLL, HOME, dist, move, tangent, arc } from '../js/geo.js';
import { Peel } from '../js/peel.js';
const near = (a, b, r) => assert.ok(Math.abs(a - b) <= Math.abs(b) * r, `${a} != ${b}`);

test('Zellflaechen ergeben zusammen die Kugel', () => {
  for (const d of [0, 3, 6]) { let s = 0; const n = 2 ** d; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) s += cellArea(d, x, y); near(s * 6, TOTAL, 1e-3); }
});
test('Richtung und Flaechenkoordinate sind umkehrbar', () => {
  for (let f = 0; f < 6; f++) for (const [a, b] of [[.1, .9], [.5, .5], [.73, .22]]) { const r = dirFace(faceDir(f, a, b)); assert.equal(r[0], f); near(r[1], a, 1e-9); near(r[2], b, 1e-9); }
  const [la, lo] = dirLL(llDir(46.9, 7.4)); near(la, 46.9, 1e-9); near(lo, 7.4, 1e-9);
});
test('Bewegen legt die richtige Strecke zurueck', () => near(arc(HOME, move(HOME, tangent([0, 1, 0], HOME), 1000)), 1000, 1e-6));
test('Kreis abtragen: Flaeche stimmt, zweites Mal gibt nichts', () => {
  for (const r of [1.5, 8, 150, 4000]) { const p = new Peel(), g = p.paint(HOME, r); near(g, Math.PI * r * r, .06); assert.equal(p.paint(HOME, r), 0); near(p.area, g, 1e-9); }
});
test('kleinster Loeffel traegt immer etwas ab', () => { const p = new Peel(); let d = HOME; const t = tangent([0, 1, 0], HOME); for (let i = 0; i < 20; i++) { d = move(d, t, .8); assert.ok(p.paint(d, .3) > 0); } });
test('ganze Erde ergibt 100 %', () => { const p = new Peel(); p.paint(HOME, 9000); for (let f = 0; f < 6; f++) for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) p.fill(f, 2, x, y); near(p.area, TOTAL, 1e-3); assert.deepEqual([...p.val.slice(0, 6)], [1, 1, 1, 1, 1, 1]); assert.equal(p.nearest(5, HOME, () => true), null); });
test('Speichern und Laden erhaelt den Stand', () => {
  const p = new Peel(); for (let i = 0; i < 40; i++) p.paint(llDir(47 + i * .01, 7 + i * .02), 1 + i); const q = new Peel(); q.load(p.serialize());
  near(q.area, p.area, 2e-2); assert.deepEqual(q.serialize(), p.serialize());
});
test('Roboter finden die naechste freie Zelle', () => {
  const p = new Peel(); p.paint(HOME, 60); const c = p.nearest(13, HOME, () => true); assert.ok(c);
  const n = 2 ** c[1], d = dist(faceDir(c[0], (c[2] + .5) / n, (c[3] + .5) / n), HOME) * R; assert.ok(d > 50 && d < 70, 'Abstand ' + d); assert.ok(p.fill(...c) > 0);
});
test('Maske zeigt blanke Stellen', () => {
  const p = new Peel(), [f, a, b] = dirFace(HOME), n = 2 ** 12, x = Math.floor(a * n), y = Math.floor(b * n), o = new Uint8Array(34 * 34);
  p.fill(f, 14, x * 4 + 1, y * 4 + 2); p.raster(f, 12, x, y, o); assert.equal(o[(16 + 1) * 34 + 8 + 1], 255); assert.equal(o[34 + 1], 0); assert.equal(o.filter(v => v).length, 64);
});
