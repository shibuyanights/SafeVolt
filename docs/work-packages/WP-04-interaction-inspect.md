# WP-04 – Interaktion und Nahansicht

**Meilenstein:** M1 · **Abhängigkeiten:** WP-02, WP-03

## Ziel
Der Spieler kann Weltobjekte ansprechen, untersuchen und mit Verben behandeln. Die Nahansicht funktioniert als allgemeiner Mechanismus.

## Umfang
- Nähe-Erkennung und Fokus (nächstes interaktives Objekt in Blickrichtung), dezenter Umriss; Taste E.
- Verb-Auswahl: kontextabhängige kurze Liste aus dem Objekt-Typ und dem Zustand (`inspect`, `operate`, `take`, `fix`, `tag`, `report` …). Verfügbarkeit über Bedingungen im Content.
- `InspectScene`/Overlay: Illustration, Prüfstellen als Hotspots (Maus und Tastatur), Zustand je Stelle nach Prüfung sichtbar; erzeugt `item.inspected`/`object.inspected` und ggf. `findings`.
- `inputMode`-Umschaltung; Welt läuft weiter (Skript-Dialoge können währenddessen erscheinen).
- Journal-Grundgerüst: Liste der Befunde.
- Commands: `inspect`, `operate`, `fix`, `tag`, `report`.

## Nicht im Umfang
Inventar (WP-08), Anlagenansicht (WP-12).

## Akzeptanzkriterien
- [ ] Ein neues untersuchbares Objekt entsteht nur durch YAML + Bild + Tiled-Objekt.
- [ ] Die Nahansicht zeigt keine Liste der Prüfstellen und keinen Hinweis auf «richtig/falsch».
- [ ] Zustand einer Prüfstelle ist erst nach Prüfung im State (`inspected`) und im Journal.
- [ ] Vollständig mit Tastatur bedienbar.
- [ ] Welt-Sprite verrät den Defektzustand nicht (gleicher Frame für `ok` und verdeckte Defekte).

## Tests
Core: Inspect-Commands erzeugen erwartete Events/Findings; Verb-Verfügbarkeit nach Bedingungen. Playwright: Objekt öffnen, Stelle prüfen, Journal enthält Befund.
