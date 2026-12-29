// Spielregeln: reine Daten und Rechnungen, ohne Grafik.
import { TOTAL } from './geo.js';

// r: Radius in m, t: Sekunden je Zug
export const TOOLS = [
  { n: 'Eislöffel', r: .34, t: .34, c: 0, d: 'Klein, aber dein.' },
  { n: 'Nudelholz', r: .55, t: .34, c: 35, d: 'Rollt den ersten Moosteppich auf.' },
  { n: 'Badewannen-Rakel', r: .85, t: .34, c: 220, d: 'Zieht Bahnen, die quietschen.' },
  { n: 'Lockenwickler XXL', r: 1.3, t: .34, c: 1600, d: 'Das Moos dreht sich von selbst ein.' },
  { n: 'Zuckerwatte-Spindel', r: 2.1, t: .34, c: 14e3, d: 'Wickelt alles in flauschige Ballen.' },
  { n: 'Föhnkanone', r: 3.6, t: .36, c: 130e3, d: 'Bläst ganze Wiesen los.' },
  { n: 'Schallgong', r: 7, t: .5, c: 1.4e6, d: 'Ein Schlag, und das Tal ist kahl.' },
  { n: 'Schwerkraft-Angel', r: 15, t: .5, c: 18e6, d: 'Hebt Hänge samt Wald an.' },
  { n: 'Polarlicht-Schere', r: 40, t: .5, c: 300e6, d: 'Schneidet durch ganze Kantone.' },
  { n: 'Kometenbesen', r: 130, t: .55, c: 6e9, d: 'Einmal fegen, ein Land blank.' },
  { n: 'Mondspiegel', r: 420, t: .6, c: 140e9, d: 'Bündelt Mondlicht zu einem Strahl.' },
  { n: 'Gezeitenhobel', r: 1300, t: .7, c: 3e12, d: 'Hobelt Kontinente.' },
];
// q: m3 Wasser je Sekunde
export const PUMPS = [
  { n: 'Strohhalm', q: 1.5, c: 400, d: 'Schlürf. Der Ozean merkt noch nichts.' },
  { n: 'Schwammhandschuh', q: 12, c: 6e3, d: 'Drückt das Meer einfach aus.' },
  { n: 'Elefantenrüssel', q: 130, c: 90e3, d: 'Zwei Züge, ein Hafenbecken.' },
  { n: 'Wolkenmelker', q: 2e3, c: 1.6e6, d: 'Macht aus Meer gleich Wetter.' },
  { n: 'Tiefsee-Stöpsel', q: 50e3, c: 60e6, d: 'Irgendwo gluckert es gewaltig.' },
  { n: 'Taschen-Mahlstrom', q: 2.5e6, c: 4e9, d: 'Passt in die Tasche. Der Atlantik auch.' },
  { n: 'Schwarzes Löchlein', q: 3e8, c: 800e9, d: 'Bitte nicht streicheln.' },
];
// kind: moss (Land), sea (Meeresboden), water, map
export const ROBOTS = [
  { id: 'schneck', n: 'Schneckbot', kind: 'moss', v: .3, c: 45, d: 'Raspelt langsam, aber ohne Pause.' },
  { id: 'igel', n: 'Rolligel', kind: 'moss', v: 2.4, c: 700, d: 'Spießt Moos auf und kugelt heim.' },
  { id: 'spinne', n: 'Kartenspinne', kind: 'map', v: .12, c: 1500, d: 'Legt Sechsecke in den Atlas, während du arbeitest.' },
  { id: 'maulwurf', n: 'Blankwurf', kind: 'moss', v: 20, c: 12e3, d: 'Hebt den Teppich von unten an.' },
  { id: 'otter', n: 'Pumpotter', kind: 'water', v: 110, c: 40e3, d: 'Trinkt Buchten leer. Hat immer Durst.' },
  { id: 'libelle', n: 'Sichellibelle', kind: 'moss', v: 170, c: 220e3, d: 'Schneidet im Tiefflug.' },
  { id: 'krabbe', n: 'Schelfkrabbe', kind: 'sea', v: 420, c: 900e3, d: 'Schabt Tang, auch unter Wasser.' },
  { id: 'bueffel', n: 'Pflugbüffel', kind: 'moss', v: 1.7e3, c: 4.5e6, d: 'Zieht eine Bahn bis zum Horizont.' },
  { id: 'wal', n: 'Schluckwal', kind: 'water', v: 30e3, c: 35e6, d: 'Ein Schluck, und die Nordsee wird flacher.' },
  { id: 'rochen', n: 'Wolkenrochen', kind: 'moss', v: 19e3, c: 110e6, d: 'Segelt über Gebirge und nimmt sie mit.' },
  { id: 'krake', n: 'Grabenkrake', kind: 'sea', v: 120e3, c: 1.5e9, d: 'Acht Arme für den Marianengraben.' },
  { id: 'qualle', n: 'Orbitqualle', kind: 'moss', v: 260e3, c: 5e9, d: 'Hängt im All und lässt Fäden herunter.' },
  { id: 'mondkalb', n: 'Mondkalb', kind: 'water', v: 3e7, c: 40e9, d: 'Zieht die Flut hoch und behält sie.' },
];

export const MILES = [25, 50, 100, 200, 300]; // jeweils doppeltes Tempo
export const FLY = [0, 14, 90, 700, 6000, 60000];           // maximale Flughoehe je Stufe

// Preiskurve: ab 300 Talern zunehmend steiler, damit sich Boni nicht aufschaukeln (abgestimmt mit test/sim.mjs)
const B1 = .9, B2 = 1.45, B3 = 1.18, B4 = .4;
export const ROBO_GROWTH = B3;
const nice = x => { const e = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return Math.round(x / e) * e; };
const steep = (c, b = B1) => c <= 300 ? c : nice(c * (c / 300) ** b);
for (const x of ROBOTS) x.c = steep(x.c); for (const l of [TOOLS, PUMPS]) for (const x of l) x.c = steep(x.c, B4);

const hexDisk = n => { const o = []; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const q = i, r = j; if (Math.abs(q + r) <= n) o.push([q + Math.floor((r + (r & 1)) / 2) + n + 1, r + n]); } return o; };
export function makePages(shapes) {
  const p = [
    { n: 'Werkhof', a: 1, hex: hexDisk(2), b: 1.5 }, { n: 'Quartier', a: 6, hex: hexDisk(3), b: 1.5 }, { n: 'Seeland', a: 45, hex: hexDisk(5), b: 1.6 },
    { n: 'Schweiz', a: 660576 / shapes.schweiz.length, hex: shapes.schweiz, b: 1.8 }, { n: 'Alpenraum', a: 5e6 / shapes.alpen.length, hex: shapes.alpen, b: 2 },
    { n: 'Europa', a: 163e6 / shapes.europa.length, hex: shapes.europa, b: 2.2 }, { n: 'Welt', a: TOTAL * .96 / shapes.welt.length, hex: shapes.welt, b: 3 }];
  for (const q of p) { const m = new Map(q.hex.map(([i, j], k) => [i + ',' + j, k])); q.nb = q.hex.map(([i, j]) => (j & 1 ? [[-1, 0], [1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[-1, 0], [1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]]).map(([a, b]) => m.get((i + a) + ',' + (j + b))).filter(k => k !== undefined)); }
  return p;
}

// Upgrade-Baum. m: Stufen, c: Grundpreis, g: Preisfaktor je Stufe, p: Vorgaenger, a/o: Winkel (Grad) und Ring der Umlaufbahn
export const NODES = [
  { id: 'griff', n: 'Schwungvoller Griff', m: 12, c: 25, g: 2.6, p: null, a: 270, o: 1, d: 'Züge {+10 %} schneller' },
  { id: 'breite', n: 'Breitere Kante', m: 12, c: 60, g: 3.4, p: 'griff', a: 252, o: 2, d: 'Werkzeugradius {+7 %}' },
  { id: 'arm', n: 'Teleskoparm', m: 6, c: 90, g: 4, p: 'griff', a: 288, o: 2, d: 'Reichweite {+25 %}' },
  { id: 'echo', n: 'Nachhall', m: 6, c: 2500, g: 7, p: 'breite', a: 240, o: 3, d: '{+7 %} Chance, dass ein Zug daneben noch einmal wirkt' },
  { id: 'kette', n: 'Kettenreaktion', m: 5, c: 40e3, g: 14, p: 'echo', a: 246, o: 4, d: '{+3 %} Chance auf einen Zug mit dreifachem Radius' },
  { id: 'holz', n: 'Holzwurm-Klausel', m: 5, c: 1200, g: 6, p: 'breite', a: 262, o: 3, d: 'Gefällte Bäume bringen {+100 %} Taler' },
  { id: 'eis', n: 'Heizspirale', m: 3, c: 30e3, g: 12, p: 'arm', a: 278, o: 3, d: 'Eisflaum bremst {ein Drittel} weniger' },
  { id: 'dschungel', n: 'Dampfsense', m: 3, c: 50e3, g: 12, p: 'eis', a: 272, o: 4, d: 'Dschungelfilz bremst {ein Drittel} weniger' },
  { id: 'nacht', n: 'Nachtschicht', m: 5, c: 8e3, g: 9, p: 'arm', a: 294, o: 3, d: 'Nachts leuchtet das Moos und bringt {+30 %}' },

  { id: 'ruck', n: 'Größerer Rucksack', m: 24, c: 20, g: 2.5, p: null, a: 342, o: 1, d: 'Fassungsvermögen {×1,7}' },
  { id: 'beine', n: 'Geölte Beine', m: 8, c: 40, g: 3, p: 'ruck', a: 324, o: 2, d: 'Lauftempo {+15 %}' },
  { id: 'flug', n: 'Flugpropeller', m: 5, c: 3000, g: 30, p: 'beine', a: 318, o: 3, d: 'Du kannst fliegen, jede Stufe {viel höher}, am Ende bis in den Orbit' },
  { id: 'schub', n: 'Schubdüsen', m: 6, c: 9000, g: 8, p: 'flug', a: 314, o: 4, d: 'Flugtempo {+30 %}' },
  { id: 'post', n: 'Rohrpost', m: 1, c: 30e3, g: 1, p: 'ruck', a: 356, o: 2, d: 'Der volle Rucksack leert sich {überall von selbst}' },
  { id: 'reise', n: 'Reisekatapult', m: 1, c: 150e3, g: 1, p: 'flug', a: 328, o: 4, d: 'Im Reisebuch zu jedem {entdeckten} Ort springen' },
  { id: 'nase', n: 'Spürnase', m: 4, c: 12e3, g: 10, p: 'post', a: 350, o: 3, d: 'Funde zahlen {+50 %} mehr' },

  { id: 'preis', n: 'Handverlesen', m: 25, c: 50, g: 3.1, p: null, a: 54, o: 1, d: 'Moos ist {+12 %} mehr wert' },
  { id: 'nachbar', n: 'Saubere Fugen', m: 10, c: 150, g: 4.2, p: 'preis', a: 36, o: 2, d: 'Nachbarbonus im Atlas {+2 %} je Seite' },
  { id: 'hand', n: 'Breite Hand', m: 3, c: 700, g: 14, p: 'preis', a: 68, o: 2, d: 'Legt {mehr Sechsecke} auf einmal' },
  { id: 'gold', n: 'Goldrand', m: 6, c: 5e3, g: 8, p: 'nachbar', a: 30, o: 3, d: '{+3 %} Chance auf ein goldenes Sechseck (×5)' },
  { id: 'siegel', n: 'Atlas-Siegel', m: 5, c: 80e3, g: 16, p: 'gold', a: 38, o: 4, d: 'Fertige Atlasseiten zählen {+20 %} mehr' },
  { id: 'web', n: 'Feines Netz', m: 8, c: 4e3, g: 5, p: 'hand', a: 62, o: 3, d: 'Kartenspinnen {+60 %} schneller' },
  { id: 'fern', n: 'Taschenatlas', m: 1, c: 9e3, g: 1, p: 'hand', a: 78, o: 3, d: 'Atlas {überall} öffnen' },

  { id: 'takt', n: 'Taktgeber', m: 20, c: 300, g: 3.6, p: null, a: 126, o: 1, d: 'Alle Roboter {+12 %} schneller' },
  { id: 'schwarm', n: 'Schwarmgeist', m: 8, c: 4e3, g: 8, p: 'takt', a: 110, o: 2, d: 'Je 10 Roboter {+1 %} Tempo für alle' },
  { id: 'rabatt', n: 'Mengenrabatt', m: 6, c: 2500, g: 9, p: 'takt', a: 142, o: 2, d: 'Roboter {4 %} billiger' },
  { id: 'feuer', n: 'Leuchtfeuer', m: 1, c: 2e3, g: 1, p: 'takt', a: 126, o: 2, d: 'Mit {B} bestimmst du, wo Roboter arbeiten' },
  { id: 'akku', n: 'Traum-Akku', m: 8, c: 1500, g: 5, p: 'rabatt', a: 150, o: 3, d: 'Roboter arbeiten {2 Stunden} länger ohne dich' },
  { id: 'sorte', n: 'Feinschmecker', m: 6, c: 60e3, g: 9, p: 'schwarm', a: 104, o: 3, d: 'Robotermoos ist {+15 %} mehr wert' },
  { id: 'land', n: 'Landzucht', m: 10, c: 150e3, g: 7, p: 'schwarm', a: 118, o: 3, d: 'Landroboter {+20 %} schneller' },
  { id: 'see', n: 'Seezucht', m: 10, c: 400e3, g: 7, p: 'feuer', a: 134, o: 3, d: 'Meeres- und Pumproboter {+20 %} schneller' },
  { id: 'eile', n: 'Dirigentenstab', m: 5, c: 1e6, g: 25, p: 'land', a: 112, o: 4, d: 'Solange du abträgst, sind Roboter {+20 %} schneller' },

  { id: 'salz', n: 'Meersalz', m: 15, c: 900, g: 4, p: null, a: 198, o: 1, d: 'Wasser bringt {+20 %} mehr' },
  { id: 'druck', n: 'Hochdruck', m: 12, c: 1500, g: 4.5, p: 'salz', a: 184, o: 2, d: 'Deine Pumpen {+30 %} stärker' },
  { id: 'perle', n: 'Perlentaucher', m: 5, c: 20e3, g: 10, p: 'salz', a: 212, o: 2, d: '{+2 %} Chance auf eine Perle beim Pumpen' },
  { id: 'tang', n: 'Tangküche', m: 6, c: 90e3, g: 8, p: 'perle', a: 218, o: 3, d: 'Tiefseetang ist {+25 %} mehr wert' },
  { id: 'sog', n: 'Doppelsog', m: 4, c: 2e6, g: 25, p: 'druck', a: 180, o: 3, d: 'Alles Pumpen {×1,5}' },
];
for (const n of NODES) { n.c = steep(n.c); n.g = nice(n.g ** B2 * 100) / 100; }
export const PERKS = [
  { id: 'start', n: 'Erbstück', m: 10, c: 1, d: 'Beginne mit {mehr Talern} (×20 je Stufe)' },
  { id: 'wert', n: 'Sternenstaub im Moos', m: 20, c: 1, d: 'Alles bringt {+50 %} Taler' },
  { id: 'robo', n: 'Alte Freunde', m: 20, c: 2, d: 'Roboter {+40 %} schneller' },
  { id: 'kraft', n: 'Kosmischer Griff', m: 10, c: 2, d: 'Werkzeugradius {+10 %}' },
  { id: 'flug', n: 'Geborener Flieger', m: 3, c: 3, d: 'Beginne mit {einer Flugstufe} mehr' },
  { id: 'post', n: 'Vertraute Leitungen', m: 1, c: 4, d: 'Beginne mit {Rohrpost} und {Taschenatlas}' },
  { id: 'traum', n: 'Tiefer Schlaf', m: 5, c: 2, d: 'Ertrag ohne dich {+20 %}' },
];
// Orte zum Entdecken. s: liegt im Meer und muss trockenfallen
export const PLACES = [
  ['Matterhorn', 45.976, 7.658], ['Jungfrau', 46.537, 7.962], ['Mont Blanc', 45.833, 6.865], ['Piz Bernina', 46.382, 9.908], ['Säntis', 47.249, 9.343], ['Zugspitze', 47.421, 10.985], ['Großglockner', 47.074, 12.694],
  ['Bodensee', 47.6, 9.4], ['Eiffelturm-Wiese', 48.858, 2.294], ['Ätna', 37.75, 14.99], ['Olymp', 40.085, 22.358], ['Nordkap', 71.0, 25.8], ['Ben Nevis', 56.797, -5.004], ['Pyramiden von Gizeh', 29.979, 31.134],
  ['Kilimandscharo', -3.067, 37.355], ['Mount Everest', 27.988, 86.925], ['Fuji', 35.361, 138.727], ['Uluru', -25.345, 131.036], ['Grand Canyon', 36.1, -112.1], ['Denali', 63.069, -151.007], ['Aconcagua', -32.653, -70.011], ['Machu Picchu', -13.163, -72.545], ['Amazonasbogen', -3.1, -60], ['Südpol', -89.9, 0],
  ['Ligurische Kiste', 44.0, 8.9, 1], ['Doggerland', 54.7, 2.5, 1], ['Beringbrücke', 65.8, -169, 1], ['Adria-Mosaik', 44.6, 13.2, 1], ['Java-Schelf', -4.5, 110, 1], ['Azoren-Rücken', 37, -32, 1], ['Hawaii-Sockel', 21.8, -156, 1], ['Marianengraben', 11.35, 142.2, 1],
];

export const newState = () => ({ v: 1, taler: 0, earned: 0, stock: 0, worth: 0, bag: 0, bagW: 0, tool: 0, pump: -1, slot: 0, up: {}, bots: {}, page: 0, placed: [], removed: 0, found: [], dust: 0, dustAll: 0, perk: {}, runs: 0, peak: 0, trees: 0, time: 0, goal: 0, beacon: null, last: Date.now(), pos: null, set: { vol: .6, music: .35, sens: 1, detail: 1, fov: 75 } });

export class Economy {
  constructor(s, pages) { this.s = s; this.pages = pages; this.active = 0; this.refresh(); }
  lv(id) { return this.s.up[id] || 0; }
  pk(id) { return this.s.perk[id] || 0; }
  refresh() {
    const L = i => this.lv(i), P = i => this.pk(i), s = this.s, T = TOOLS[s.tool], f = {};
    f.radius = T.r * 1.07 ** L('breite') * 1.1 ** P('kraft'); f.delay = T.t / 1.1 ** L('griff');
    f.reach = (3.4 + f.radius * 5) * 1.25 ** L('arm'); f.bag = 5 * 1.7 ** L('ruck');
    f.walk = 5.2 * (1 + .15 * L('beine')); f.fly = Math.min(5, L('flug') + P('flug')); f.boost = 1.3 ** L('schub');
    f.post = L('post') + P('post') > 0; f.fern = L('fern') + P('post') > 0; f.echo = .07 * L('echo'); f.chain = .03 * L('kette');
    let page = 1; for (let i = 0; i < s.page; i++) page *= 1 + (this.pages[i].b - 1) * (1 + .2 * L('siegel'));
    f.global = page * 1.5 ** P('wert') * (1 + s.found.length * .04); f.price = 1.12 ** L('preis') * f.global;
    f.nb = .1 + .02 * L('nachbar'); f.gold = .03 * L('gold'); f.hand = L('hand');
    f.water = .25 * 1.2 ** L('salz') * f.global; f.pump = s.pump < 0 ? 0 : PUMPS[s.pump].q * 1.3 ** L('druck') * 1.5 ** L('sog');
    const n = Object.values(s.bots).reduce((a, b) => a + b, 0); f.bots = n;
    f.robo = 1.12 ** L('takt') * (1 + Math.floor(n / 10) * .01 * L('schwarm')) * 1.4 ** P('robo');
    f.offline = 2 + 2 * L('akku'); return (this.f = f);
  }
  rate(r) { // Leistung aller Roboter einer Art
    const n = this.s.bots[r.id] || 0; if (!n) return 0;
    const m = 2 ** MILES.filter(x => n >= x).length, k = r.kind;
    if (k === 'map') return r.v * n * m * 1.6 ** this.lv('web');
    return r.v * n * m * this.f.robo * 1.2 ** this.lv(k === 'moss' ? 'land' : 'see') * (k === 'water' ? 1.5 ** this.lv('sog') : 1) * (this.active > 0 ? 1 + .2 * this.lv('eile') : 1);
  }
  earn(x) { this.s.taler += x; this.s.earned += x; return x; }
  spend(c) { if (this.s.taler < c) return false; this.s.taler -= c; return true; }
  nodeCost(n) { return n.c * n.g ** this.lv(n.id); }
  buyNode(n) { if (this.lv(n.id) >= n.m || (n.p && !this.lv(n.p)) || !this.spend(this.nodeCost(n))) return false; this.s.up[n.id] = this.lv(n.id) + 1; this.refresh(); return true; }
  buyTool() { const t = TOOLS[this.s.tool + 1]; if (!t || !this.spend(t.c)) return false; this.s.tool++; this.refresh(); return true; }
  buyPump() { const t = PUMPS[this.s.pump + 1]; if (!t || !this.spend(t.c)) return false; this.s.pump++; this.refresh(); return true; }
  botCost(r, n = 1) { const h = this.s.bots[r.id] || 0; return r.c * .96 ** this.lv('rabatt') * ROBO_GROWTH ** h * (ROBO_GROWTH ** n - 1) / (ROBO_GROWTH - 1); }
  botMax(r) { let n = 0; while (n < 100 && this.botCost(r, n + 1) <= this.s.taler) n++; return n; }
  botOpen(i) { return i === 0 || ROBOTS.slice(0, i + 1).some((r, k) => this.s.bots[r.id] && k >= i - 1) || this.s.earned > ROBOTS[i].c * .6; }
  buyBot(r, n = 1) { if (n < 1 || !this.spend(this.botCost(r, n))) return false; this.s.bots[r.id] = (this.s.bots[r.id] || 0) + n; this.refresh(); return true; }
  // Moos: erst Rucksack, dann Lager, dann Atlas
  room() { return this.f.bag - this.s.bag; }
  collect(a, w) { const k = Math.min(1, Math.max(0, this.room()) / a); this.s.bag += a * k; this.s.bagW += w * k; if (this.f.post && this.s.bag >= this.f.bag * .999) { this.deliver(); if (k < 1) return this.collect2(a * (1 - k), w * (1 - k)); } return a * k; }
  collect2(a, w) { this.store(a, w); return a; }
  deliver() { const a = this.s.bag; this.store(a, this.s.bagW); this.s.bag = this.s.bagW = 0; return a; }
  store(a, w) { this.s.stock += a; this.s.worth += w; if (!this.pages[this.s.page]) this.sellRest(); }
  sellRest() { const x = this.earn(this.s.worth * this.f.price); this.s.stock = this.s.worth = 0; return x; }
  can() { const p = this.pages[this.s.page]; return p ? Math.floor(this.s.stock / p.a + 1e-9) : 0; }
  place(k, gold = Math.random() < this.f.gold) {
    const p = this.pages[this.s.page], S = this.s; if (!p || S.placed[k] || S.stock < p.a * .999999) return null;
    const nb = p.nb[k].filter(i => S.placed[i]).length, share = Math.min(1, p.a / S.stock), w = S.worth * share;
    S.worth -= w; S.stock = Math.max(0, S.stock - p.a); S.placed[k] = gold ? 2 : 1;
    const pay = this.earn(w * this.f.price * (1 + this.f.nb * nb) * (gold ? 5 : 1)), done = p.hex.every((_, i) => S.placed[i]);
    if (done) { S.page++; S.placed = []; this.refresh(); if (!this.pages[S.page]) this.sellRest(); }
    return { pay, nb, gold, done, page: p };
  }
  autoPlace() { // freies Feld mit den meisten Nachbarn
    const p = this.pages[this.s.page]; if (!p || this.s.stock < p.a) return null; let b = -1, q = -1;
    p.hex.forEach((_, i) => { if (!this.s.placed[i]) { const n = p.nb[i].filter(j => this.s.placed[j]).length; if (n > q) { q = n; b = i; } } }); return b < 0 ? null : { k: b, ...this.place(b) };
  }
  dustGain(area) { return Math.floor(Math.sqrt(area / 2e6) * (1 + this.s.found.length * .02)); }
  perkCost(p) { return p.c * (1 + this.pk(p.id)); }
  buyPerk(p) { const c = this.perkCost(p); if (this.pk(p.id) >= p.m || this.s.dust < c) return false; this.s.dust -= c; this.s.perk[p.id] = this.pk(p.id) + 1; this.refresh(); return true; }
  prestige(area) {
    const o = this.s, g = this.dustGain(area), n = newState();
    Object.assign(n, { dust: o.dust + g, dustAll: o.dustAll + g, perk: o.perk, runs: o.runs + 1, set: o.set, time: o.time, trees: o.trees, goal: Math.min(o.goal, 13), peak: Math.max(o.peak, area) });
    if (o.perk.start) n.taler = 50 * 20 ** (o.perk.start - 1) * 10; for (const k in o) delete o[k]; Object.assign(o, n); this.refresh(); return g;
  }
}
const U = ['', 'Tsd.', 'Mio.', 'Mrd.', 'Bio.', 'Brd.', 'Trio.', 'Trd.', 'Quad.'];
export function fmt(x, unit = '') {
  if (!isFinite(x)) return '∞'; const s = x < 0 ? '−' : ''; x = Math.abs(x); let i = 0, y = x;
  if (x >= 1e4) while (y >= 999.5 && i < U.length - 1) { y /= 1000; i++; }
  const n = y.toLocaleString('de-DE', { maximumFractionDigits: i ? (y < 10 ? 2 : y < 100 ? 1 : 0) : y < 10 && y % 1 > .004 ? 1 : 0 });
  return s + n + (U[i] ? ' ' + U[i] : '') + (unit ? ' ' + unit : '');
}
