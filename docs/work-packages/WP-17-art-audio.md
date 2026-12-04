# WP-17 – Grafik, Audio, UI-Feinschliff

**Meilenstein:** läuft ab M0, Abschluss M7 · **Abhängigkeiten:** WP-03 (Formate); sonst parallel

## Ziel
Das Spiel sieht aus und klingt wie ein eigenständiges Indie-Spiel; alle Assets sind lizenzrechtlich dokumentiert (`ASSET_STRATEGY.md`, ADR-0008).

## Umfang
| Phase | Lieferung |
|---|---|
| M0–M1 | Palette, Kachelraster, Namens- und Exportkonventionen; CC0-Platzhalter; `assets/LICENSES.md` |
| bis M2 | Entscheid: Wer zeichnet? Repo öffentlich/privat? Pack-Auswahl mit geprüfter Lizenz |
| M3 | **Stilprobe:** ein Raum (Lager) und drei Nahansichten im Zielstil, UI-Rahmen und Schrift |
| M4–M5 | Tileset Werkstatt/Elektro, Nahansichten für Missionen 02/03, Anlagenansicht, Icons, Porträts |
| M7 | Figurenanimationen, Tageszeit-Tints, Soundeffekte (Schritte, Schalter, Schloss, Prüfer, UI), 2–3 Musikstücke, Unfallszene, Titelbild, Abspann mit Lizenznennungen |

Zusätzlich:
- UI-Komponenten im Pixelstil (Dialog, Inventar, Journal, Klemmbrett, Menüs).
- Einstellungen: Lautstärke, Schriftgrösse, Blitzeffekt aus.
- Sicherheitszeichen als eigene Pixel-Fassungen.

## Nicht im Umfang
Zwischensequenzen, Sprachausgabe, mehrere Figuren-Skins.

## Akzeptanzkriterien
- [ ] Jede Datei unter `assets/` ist in `LICENSES.md` erfasst (CI-Check: Datei ohne Eintrag schlägt fehl).
- [ ] Keine Bilder aus Lehrmittel, Suva- oder Verbandsunterlagen.
- [ ] Signalfarben kommen nur an sicherheitsrelevanten Elementen vor.
- [ ] Sicherheitsinformation ist nie nur über Farbe codiert.
- [ ] Welt-Sprites verraten verdeckte Defekte nicht.
- [ ] Bundle < 15 MB; ein Atlas pro Raum/Ansicht.
- [ ] Im Pilot beschreiben Lernende die Optik nicht als «Lernprogramm».

## Tests
Lizenz-Check in CI; visuelle Durchsicht je Raum bei 3× und 4×; Kontrastprüfung der UI-Texte.

## Risiko
Grösster Einzelaufwand des Projekts und nicht per Coding-Assistent lösbar. Platzhalter müssen bis M7 tragfähig bleiben.
