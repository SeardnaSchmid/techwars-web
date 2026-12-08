# Tech Wars Web

**[Im Browser spielen – GitHub Pages](https://seardnaschmid.github.io/techwars-web/)**

Eigenständiges Browser-Strategiespiel, inspiriert von der [Warcraft-III-Custom-Map Tech Wars](https://www.moddb.com/games/warcraft-iii-frozen-throne/addons/tech-wars-v1-8). Kein Blizzard-Code und keine übernommenen Spieldateien.

## Spielen

Für einen lokalen Start `index.html` im Browser öffnen. Kein Build, keine Abhängigkeiten und kein Konto nötig.

1. Wähle eine von drei Bahnen und baue Produktionsgebäude. Sie schicken automatisch neue Einheiten los.
2. Soldaten, Flieger und Türme greifen Luftziele an. Panzer und Belagerer greifen ausschließlich Bodenziele an. Belagerer aus der Werkstatt sind stark gegen Türme, aber schwach gegen Truppen.
3. Jede Bahn hat einen Tech-Punkt: Infanterie, Panzer oder Flug. Halte den passenden Punkt, um ein einzelnes Produktionsgebäude aufzurüsten. Stehen beide Teams am Punkt, ist er umkämpft. Bereits gekaufte Upgrades bleiben bei einem Verlust erhalten.
4. Setze einen Wachturm pro Bahn ein, um Zeit zu gewinnen. Er belegt einen Bauplatz und schickt keine Truppen los.
5. Unter **Gebäude umrüsten** kannst du einen belegten Platz umnutzen. Der Umbau kostet Gold und die nächste Welle. Ein gekauftes Upgrade geht beim Umbau verloren; ausgesandte Einheiten bleiben unverändert.
6. Zerstöre das gegnerische Hauptquartier, bevor deins fällt.

Aktuell: Einzelspieler gegen einen Bot. Im Handy-Hochformat läuft das Schlachtfeld von unten nach oben. Tippe auf eine Bahn oder deren Tech-Knopf; darunter kannst du bauen und einzelne Gebäude aufrüsten. Drei Bahnen und die Werte sind eigene Designentscheidungen, keine detailgetreue Kopie einer bestimmten Map-Version. Kein Online-Multiplayer.

## Aufbau

- `index.html`: Benutzeroberfläche, Darstellung und Start der Simulation.
- `engine.js`: deterministische Simulation als JavaScript ohne DOM-Abhängigkeit.
- `engine.test.cjs`, `portrait.test.cjs`: Logik- und Steuerungstests mit `node --test`.

## Hosting auf GitHub Pages

Der Workflow [Build, deploy and release](.github/workflows/publish.yml) führt die Tests aus und veröffentlicht jeden Push auf `main` auf GitHub Pages. Einmalig unter **Settings → Pages → Build and deployment → Source** die Option **GitHub Actions** auswählen. Für die erste Veröffentlichung kann der Workflow im Tab **Actions** auf `main` manuell gestartet werden; danach laufen Updates automatisch. Tags und Releases sind dafür nicht nötig.

Ein Versions-Tag wie `v0.1.0` erstellt separat ein GitHub Release mit einem ZIP zum lokalen Spielen.
