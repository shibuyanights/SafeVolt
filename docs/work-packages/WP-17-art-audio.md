# WP-17 – Grafik, Audio, UI-Feinschliff

**Meilenstein:** läuft ab M0, Abschluss M7 · **Abhängigkeiten:** WP-20 (Formate: Modellkatalog, Palette, `parts`); sonst parallel

## Ziel
Das Spiel sieht aus und klingt wie ein eigenständiges Indie-Spiel; alle Assets sind lizenzrechtlich dokumentiert (`ASSET_STRATEGY.md`, ADR-0016; ADR-0008 ist ersetzt).

## Umfang
| Phase | Lieferung |
|---|---|
| M0–M1 | CC0-Platzhalter; `assets/LICENSES.md` *(erledigt, 2D)* |
| M2 | Mit dem Umbau auf 3D (WP-19 bis WP-22): Palette, Modellkatalog, CC0-Auswahl für Möbel und Figuren mit geprüfter Lizenz pro Modell, eigene Requisiten als `parts`. Entscheid: Wer gestaltet? Repo öffentlich/privat? |
| M3 | **Stilprobe:** Lager und zwei Nahansichten aus Modellen im Zielstil, Oberflächenstil und Schrift (WP-22, WP-23) |
| M4–M5 | Werkstatt/Elektro-Requisiten, Nahansichten für Missionen 02/03, Anlagenansicht (WP-12), Icons, Porträts (aus Figurenmodellen gerendert) |
| M7 | Auswahl weiterer Figurenanimationen, Lichtstimmungen der Tageszeit, Soundeffekte (Schritte, Schalter, Schloss, Prüfer, UI), 2–3 Musikstücke, Unfallszene, Titelbild, Abspann mit Lizenznennungen |

Zusätzlich:
- UI-Komponenten im Oberflächenstil aus WP-23 (Dialog, Inventar, Journal, Klemmbrett, Menüs).
- Einstellungen: Lautstärke, Schriftgrösse, Blitzeffekt aus.
- Sicherheitszeichen als eigene Fassungen (`parts` oder Textur) nach den genormten Formen und Farben.

## Nicht im Umfang
Zwischensequenzen, Sprachausgabe, mehrere Figuren-Skins.

## Akzeptanzkriterien
- [ ] Jede Datei unter `assets/` ist in `LICENSES.md` erfasst (CI-Check: Datei ohne Eintrag schlägt fehl).
- [ ] Keine Bilder aus Lehrmittel, Suva- oder Verbandsunterlagen.
- [ ] Signalfarben kommen nur an sicherheitsrelevanten Elementen vor.
- [ ] Sicherheitsinformation ist nie nur über Farbe codiert.
- [ ] Weltmodelle verraten verdeckte Defekte nicht.
- [ ] Bundle < 15 MB; Modelle komprimiert, keine ungenutzten Animationen.
- [ ] Fremde Modelle sind ausschliesslich CC0, Lizenz pro Modell geprüft.
- [ ] Im Pilot beschreiben Lernende die Optik nicht als «Lernprogramm».

## Tests
Lizenz-Check in CI; visuelle Durchsicht je Raum auf beiden Qualitätsstufen («voll», «leicht»); Kontrastprüfung der UI-Texte.

## Risiko
Weiterhin ein grosser Aufwand, seit ADR-0016 aber überwiegend Auswahl, Umfärben und `parts`-Requisiten statt Zeichnen. Die Gesamtwirkung (Licht, Palette, Komposition der Räume) bleibt gestalterische Arbeit, die ein Coding-Assistent nicht allein leisten kann.
