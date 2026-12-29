# Planet Blank

Eigenständiges Incremental-Spiel für den PC-Browser: Leuchtendes Moos hat die Erde überwuchert, du machst sie wieder blank.

**Starten:** `node tools/serve.mjs`, dann http://localhost:5173 öffnen (kein `npm install` nötig).
**Tests:** `npm test` · **Balancing prüfen:** `node test/sim.mjs`

| Taste | Wirkung |
|---|---|
| W A S D, Umschalt | laufen, rennen |
| linke Maustaste | abtragen oder pumpen |
| 1 / 2 / Mausrad | Moos- oder Wasser-Werkzeug |
| Leertaste / C | springen, steigen / sinken |
| Tab, R, K, J, P | Werkstatt, Roboter, Atlas, Reisebuch, Menü |
| V / H / B / E | Globus / heim / Leuchtfeuer / Atlas am Leuchttisch |

## Aufbau
- `js/geo.js` Erdkugel und Höhen, `js/peel.js` was schon blank ist, `js/economy.js` alle Preise und Spielwerte
- `js/terrain.js`, `js/flora.js`, `js/sky.js`, `js/models.js` Grafik, `js/robots.js` Flotte, `js/ui.js` Fenster, `js/main.js` Ablauf
- `tools/build-data.py` erzeugt `data/` neu

## Quellen
Höhen: Terrain Tiles (Mapzen, AWS Open Data) mit ETOPO1 (NOAA), SRTM (NASA/USGS), EU-DEM (Copernicus) u. a. ·
Klima: NASA Blue Marble · Grenzen: Natural Earth · 3D: three.js (MIT, `vendor/three-LICENSE`).
Figuren, Werkzeuge, Oberfläche und Klänge sind für dieses Spiel gemacht.
