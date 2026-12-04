# ADR-0002: Phaser 4 für die Welt, React/DOM für das UI

**Status:** vorgeschlagen · **Datum:** 2026-12-04

## Kontext

Vorgeschlagen sind Phaser und React. Offen ist, welche Phaser-Version und wo React eingesetzt wird. Das Spiel hat viel Text (Dialoge, Journal, Inventar) in Deutsch und soll trotzdem nicht nach Lernplattform aussehen.

## Entscheid

1. **Phaser 4** (stabil seit April 2026) für Welt, Nahansicht und Anlagenansicht. Genutzt werden nur Kernfunktionen: Tilemaps, Sprites, Arcade Physics, Kamera, Input.
2. **React als DOM-Overlay** über dem Canvas für HUD, Dialogfenster, Inventar, Journal, Menüs – und für das Dashboard.
3. Phaser und React kommunizieren ausschliesslich über den Core (Commands hinein, State heraus).
4. Kein UI-Kit, keine Komponentenbibliothek im Spiel. Eigene, pixelige Komponenten (9-Slice-Rahmen, Bitmap-Font), Skalierung über dieselbe ganzzahlige Zoomstufe wie der Canvas.

## Konsequenzen

- (+) Text, Umlaute, Scrollen, Tastaturfokus, Schriftgrösse sind im DOM trivial.
- (+) Ein UI-Toolchain für Spiel-Overlay und Dashboard.
- (−) Risiko, dass das Overlay «webig» wirkt. Gegenmassnahme: Art Direction verbindlich (`ASSET_STRATEGY.md` §1), Stilprobe im Playtest M3.
- (−) Input-Fokus zwischen Canvas und DOM. Gegenmassnahme: `inputMode` im State.
- (−) Phaser 4 ist jung; weniger Beispiele als für v3. Gegenmassnahme: Verifikation in WP-03; Rückfall auf Phaser 3 betrifft nur `apps/game`.

## Alternativen

- **UI komplett in Phaser:** stilistisch am saubersten, aber Textlayout, Scrolllisten und Barrierefreiheit müssten nachgebaut werden. Verworfen für MVP; einzelne Elemente (Sprechblasen in der Welt) dürfen in Phaser sein.
- **Phaser 3:** grösseres Ökosystem, aber neue Projekte auf die abgelöste Hauptversion zu setzen, ist ohne konkreten Grund falsch.
- **Godot (Web-Export):** stärkere Editor-Werkzeuge, aber kein geteilter TS-Core, grössere Bundles, eigener Stack neben React/FastAPI.
- **Kein Framework (Canvas pur) / PixiJS / Kaplay:** mehr Eigenbau bei Tilemaps und Kollision ohne Gegenwert.
