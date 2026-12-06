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
- [x] Ein neues untersuchbares Objekt entsteht nur durch YAML + Bild + Tiled-Objekt. *(Nachweis: Commit `98f67b0` fügt die Kabelrolle hinzu und ändert nur `content/` und `assets/`)*
- [x] Die Nahansicht zeigt keine Liste der Prüfstellen und keinen Hinweis auf «richtig/falsch». *(freier Prüf-Cursor, keine Hotspot-Elemente im DOM, neutrale Zustandstexte, Antwort auch im Gutzustand; Abdeckungsregel ≥ 75 %; E2E prüft das DOM)*
- [x] Zustand einer Prüfstelle ist erst nach Prüfung im State (`inspected`) und im Journal. *(Core-Test und E2E; Wahrheit und Wissen getrennt, ADR-0013)*
- [x] Vollständig mit Tastatur bedienbar. *(E2E: Laufen, E, Menü, Prüf-Cursor, Journal ohne Maus; Maus zusätzlich möglich)*
- [x] Welt-Sprite verrät den Defektzustand nicht (gleicher Frame für `ok` und verdeckte Defekte). *(strukturell: Darstellung nur im Kontext knowledge; Unit-Test über alle Typen × Varianten, E2E)*

## Tests
Core: Inspect-Commands erzeugen erwartete Events/Findings; Verb-Verfügbarkeit nach Bedingungen. Playwright: Objekt öffnen, Stelle prüfen, Journal enthält Befund.
