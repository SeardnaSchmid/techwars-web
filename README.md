# Engpass 60

[Auf dem Handy oder im Browser spielen](https://seardnaschmid.github.io/techwars-web/)

Eigenständiges Einzelspielerspiel nach dem Grundprinzip von Tech Wars. Namen, Karte, Schluchtillustration, Einheitengrafiken und synthetische Klänge sind eigens für Engpass 60 erstellt. Keine WC3-Dateien, externen Spielassets oder Netzwerkanfragen nötig.

## Lokal starten

1. ZIP entpacken und `index.html` doppelt anklicken. `engine.js` und `canyon-crossing.webp` müssen im selben Ordner bleiben. Kein Konto, Server oder Build nötig.
2. **So spielst du** öffnen und **Partie starten** drücken.
3. Einen freien Platz wählen und ein Gebäude kaufen. Bei einem belegten Platz werden Ausbau und exakter Verkaufserlös angezeigt.
4. Über **Pause** anhalten oder fortsetzen; **1× / 2× / 4×** ändert das Wiedergabetempo, nicht die Spielregeln. Über **Ton** lassen sich die Klänge ausschalten. Nach dem Ergebnis startet **Revanche starten** eine frische Partie.

## Endgültige Spielwerte

| Gebäude | Kosten | Einheit | LP | Schaden | Intervall | Reichweite | Tempo/s |
|---|---:|---|---:|---:|---:|---:|---:|
| Wachposten | 100 | Wächter | 120 | 22 | 1,0 s | 1 | 3,0 |
| Impulswerk | 150 | Impulsgeber | 75 | 28 | 1,2 s | 4 | 2,0 |
| Fernstation | 150 | Schütze | 70 | 48 | 2,0 s | 10 | 2,0 |

- Je Seite: acht geschützte Bauplätze, 200 Startressourcen, 1.000 HQ-LP. HQs bei 0/60, Sammelpunkte bei 3/57.
- Alle 10 Spielsekunden +50 Ressourcen. Je Gebäude eine Einheit pro Welle; Wellen alle 30 Sekunden, zuerst bei 0:30. Treffen Einkommen und Welle zusammen, wird zuerst gutgeschrieben und dann aus dem bereits bestätigten Gebäudebestand produziert.
- Einmaliger Ausbau je Gebäude: 100 Ressourcen, künftig +50 % LP (180 / 112,5 / 105). Verkauf: 50 % der Investition, einschließlich Ausbau. Einheiten auf dem Feld bleiben unverändert.
- Impulsschaden: Radius 2 um das Ziel, nur Gegner. Kampfschritt 0,05 s; alle Treffer desselben Takts werden gemeinsam verrechnet. Bei gleichem Abstand entscheidet die Erzeugungsreihenfolge.
- Nach 12 Spielminuten entscheidet der HQ-Stand nach den fälligen Treffern. Beide gleichzeitig zerstört oder gleicher Stand am Zeitlimit: Unentschieden.

## Abnahme

`node --test` im Projektordner startet die Suite ohne Paketinstallation.

| Prüfpunkt | Ergebnis |
|---|---|
| Zwei Wachposten, erste Welle | 200 → 0; bei 0:30 wieder 150 und genau zwei Wächter |
| Kauf an der Wellengrenze | Nur vorab bestätigtes Gebäude in der aktuellen Welle; beide in der nächsten |
| Ausbau | Alter Wächter 120 LP, nächster 180 LP |
| Verkauf | Ausgebauter Wachposten erstattet 100; Platz bleibt wieder nutzbar, nächste Welle ohne den verkauften Wachposten |
| Ungültiger Kauf | Belegter Platz oder fehlendes Guthaben ändert nichts; Grund wird ausgegeben |
| Konter | 3 Wächter > 2 Schützen; 2 Impulsgeber > 3 Wächter; 2 Schützen > 2 Impulsgeber, jeweils 300 Bauwert und geschlossene Aufstellung |
| Bot | Baut vor der ersten Welle und bringt nach einer reinen Wächterwelle einen Impulsgeber |
| Pause | Kampf, Ressourcen, Wellen, Bot und Spieluhr bleiben unverändert; Fortsetzen am selben Stand |
| Partieende | HQ-Sieg/-Niederlage, Doppeltreffer, Zeitlimit inklusive fälliger Treffer und Reset geprüft |
| Zusätzliche Tests | Zeitgleiche Kills, Zielpriorität, Cooldown bei Zielwechsel, Flächenradius und kompletter Bedienablauf mit simulierten Anzeigeelementen |

## Veröffentlichung

Der Workflow testet jeden Push auf `main` und veröffentlicht das Spiel bei Erfolg auf GitHub Pages. Ein Versions-Tag `vMAJOR.MINOR.PATCH` veröffentlicht zusätzlich ein ZIP als GitHub Release. Lokal ist das Spiel davon unabhängig.
