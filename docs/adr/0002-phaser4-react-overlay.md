# ADR-0002: Phaser 4 für die Welt, React/DOM für das UI

**Status:** ersetzt durch [ADR-0015](0015-threejs-3d-world.md) · **Datum:** 2026-12-04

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

## Verifikation Phaser 4 (WP-03, 2026-12-04)

Geprüft mit Phaser 4.2.1, Chromium (Playwright, WebGL). **Ergebnis: Phaser 4 bestätigt, kein Rückfall auf v3.**

| Bereich | Befund |
|---|---|
| Tilemap | Tiled-JSON (1.10) mit eingebettetem Tileset lädt über `load.tilemapTiledJSON` aus importierten Daten. `createLayer` liefert in v4 `TilemapLayer \| TilemapGPULayer`; für Kollision wird der CPU-Layer per `instanceof` sichergestellt. |
| Kollision | Arcade gegen Kachel-Layer (`setCollisionByExclusion([-1])`) zuverlässig; Fuss-Hitbox 10 × 6 px. Gegen Hängenbleiben an Türkanten eine eigene Ecken-Hilfe (bis 6 px seitliches Einschieben), per E2E-Test und Gegenprobe belegt. |
| Skalierung | `Scale.NONE` + Zoom zur Laufzeit (`setZoom`, `resize`) funktioniert. Zoom wird in Geräte-Pixeln ganzzahlig gewählt (auch bei 125 % OS-Skalierung pixelgenau); `pixelArt: true` setzt `image-rendering: pixelated`. **v4-Unterschied:** `roundPixels` ist standardmässig aus und wird explizit gesetzt. |
| Kamera | `startFollow`, `fadeOut/fadeIn` und Events unverändert. Kamera-Bounds zentrieren eine Map, die kleiner als der Ausschnitt ist, nicht (wie v3) – Bounds werden symmetrisch erweitert. |
| Overlay | DOM-Overlay wird auf dasselbe Rechteck wie der Canvas gelegt (`--pixel-scale` als CSS-Variable); bei Fenstergrössenwechsel nachgeführt. |
| Tageszeit | Rechteck mit `BlendModes.MULTIPLY` über der Kamera. Die neuen Kamera-Filter (`camera.filters`) wären eine Alternative, sind für einen Farbton aber nicht nötig. |
| Leistung | Headless (Software-WebGL) 57–60 fps. Messung auf dem Referenzgerät steht aus. |

## Nachtrag WP-04 (2026-12-04): Nahansicht im DOM

Abweichend von Entscheid 1 ist die **Nahansicht eine React/DOM-Ansicht** statt einer Phaser-Scene: Illustration als ganzzahlig skaliertes `<img>`, Zustands-Overlays darüber, freier Prüf-Cursor (Tastatur und Maus), Texte im DOM. Gründe: Text, Tastaturfokus und Overlays sind im DOM einfacher; die Welt läuft dahinter weiter. Die Anlagenansicht (WP-12) wird neu bewertet. Tastendrücke: Phaser meldet Tasten teils synchron, teils einen Frame später; die Welt nimmt E/J nur an, wenn der Weltmodus beim Tastendruck schon aktiv war (Schutz gegen Doppelauslösung beim Bestätigen in einem Menü).
