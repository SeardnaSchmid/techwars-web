# Tech Wars Web

**[Im Browser spielen – GitHub Pages](https://seardnaschmid.github.io/techwars-web/)**

Eigenständiges Browser-Strategiespiel, inspiriert von der [Warcraft-III-Custom-Map Tech Wars](https://www.moddb.com/games/warcraft-iii-frozen-throne/addons/tech-wars-v1-8). Kein Blizzard-Code und keine übernommenen Spieldateien.

## Spielen

Für einen lokalen Start `index.html` im Browser öffnen. Kein Build, keine Abhängigkeiten und kein Konto nötig.

1. Wähle eine von drei Bahnen und baue Produktionsgebäude. Sie schicken automatisch neue Einheiten los.
2. Soldaten schlagen Flieger, Flieger schlagen Panzer, Panzer schlagen Soldaten.
3. Überzahl am mittleren Relais erobert es. Wer es hält, kann seine Produktion einmal aufrüsten.
4. Zerstöre das gegnerische Hauptquartier, bevor deins fällt.

Erster Prototyp: Einzelspieler gegen einen Bot. Drei Bahnen und die Werte sind eigene Designentscheidungen, keine detailgetreue Kopie einer bestimmten Map-Version. Kein Online-Multiplayer.

## Aufbau

- `index.html`: Benutzeroberfläche, Darstellung und Start der Simulation.
- `engine.js`: deterministische Simulation als JavaScript ohne DOM-Abhängigkeit.
- `engine.test.cjs`: Logiktests mit `node --test`.

## Hosting auf GitHub Pages

Der Workflow [Build, deploy and release](.github/workflows/publish.yml) führt die Tests aus und veröffentlicht jeden Push auf `main` auf GitHub Pages. Einmalig unter **Settings → Pages → Build and deployment → Source** die Option **GitHub Actions** auswählen. Für die erste Veröffentlichung kann der Workflow im Tab **Actions** auf `main` manuell gestartet werden; danach laufen Updates automatisch. Tags und Releases sind dafür nicht nötig.

Ein Versions-Tag wie `v0.1.0` erstellt separat ein GitHub Release mit einem ZIP zum lokalen Spielen.
