# ADR-0015: Three.js für die 3D-Welt, React/DOM für die Oberfläche

**Status:** angenommen · **Datum:** 2026-12-07 · **Ersetzt:** ADR-0002

## Kontext

Die Welt wird als Low-Poly-3D mit Cel-Shading dargestellt statt als 2D-Pixel-Art (ADR-0016). Phaser 4 ist eine 2D-Engine. Der Spike auf `spike/3d-view` (Auswertung `docs/spikes/3d-view.md` auf dem Branch; der Branch bleibt als Referenz und wird nicht gemergt) zeigte:
- **Ersatz der Welt:** Eine Three.js-Ansicht ersetzt die Phaser-Welt, ohne dass der Core sich ändert.
- **Wiederverwendung:** Die reinen Hilfsfunktionen für Bewegung, Fokus und Darstellungsregeln laufen weiter.
- **Bundle:** Three.js allein ist kleiner als Phaser.
- **Risiken:**
  - Leistung auf schwacher Grafik;
  - Verdeckung durch Wände auf der Kameraseite;
  - schlechtere Bedienung, wenn die Kamera seitlich gedreht ist.

## Entscheid

1. **Engine:** Die Welt rendert **Three.js** (WebGL 2). Phaser wird entfernt. Genutzt werden nur Kernfunktionen:
   - Szene, orthografische Kamera, `MeshToonMaterial`, Licht und Schatten;
   - `GLTFLoader`, `AnimationMixer`.

   Keine Physik-Engine, keine Engine-Abstraktion darüber.
2. **Kamera:** fest und orthografisch, **nur geneigt, nicht seitlich gedreht**. Bildschirmachsen und Kartenachsen fallen zusammen.
   - Bewegung, Türhilfe (`cornerAssist`) und Fokus (`pickFocus`) laufen entlang der Kartenachsen.
   - Keine Kamerasteuerung durch die Spielenden.
3. **Kollision** ist eine **reine Funktion** in `apps/game/src/world/` ohne Engine-Abhängigkeit, mit eigenen Tests. Die Spielerposition wird in Map-Pixeln geführt.
   - Fuss-Hitbox 10 × 6 px gegen die `collision`-Kacheln, wie bisher.
   - Three.js stellt die Position nur dar.
4. **Oberfläche:** **React als DOM-Overlay** für HUD, Dialog, Inventar, Journal, Menüs und Nahansicht (übernommen aus ADR-0002 samt Nachtrag WP-04). Ansicht und React sprechen nur über den Core miteinander: Commands hinein, State heraus.
5. **Tiled bleibt die Kartenquelle.** Die 3D-Konvention (Wandregel, Möbel als Objekte mit Modell-Referenz) legt WP-20 fest.
6. **Tasten:** Die Ansicht nimmt Welt-Tasten (E, J, Bewegung) nur im Weltmodus an, und nur wenn der Weltmodus beim Tastendruck schon aktiv war. Der Schutz aus ADR-0002 bleibt.

## Konsequenzen

- (+) Echte Tiefe, Licht und fertige Figurenanimationen. Die Tageszeit wird zur Lichtfarbe.
- (+) Die Kollision ist ohne Browser testbar. Keine Abhängigkeit von einer Physik-Engine.
- (+) Bundle ohne Phaser: Three.js ist kleiner (Spike: 691 KB gegen 1,37 MB, unkomprimiert).
- (−) **Leistung auf Schul-Hardware ist das Hauptrisiko.** Im Spike lag 3D bei Software-Rendering bei 21–45 fps, 2D bei 60 fps.
  - Gegenmassnahmen: Qualitätsstufen (ADR-0016), zusammengeführte Geometrie, Messung auf dem Referenzgerät als Akzeptanzkriterium (WP-21, T4).
- (−) **Verdeckung:** Wände zur Kamera werden abgeschnitten. Türen darin brauchen ein zusätzliches Erkennungszeichen (WP-19).
- (−) **CI-Laufzeit:** Headless-Browser in CI rendern WebGL in Software. Gegenmassnahme: Die E2E-Tests laufen dort auf der Stufe «leicht» und mit kleiner Auflösung; die Laufzeit wird beobachtet.
- (−) **Phaser-Wissen entfällt** (Tilemap-Lader, Arcade-Kollision, Kamera-Fade). Den Ersatz baut WP-19 selbst, klein und getestet.

## Alternativen

- **Phaser behalten, 2D-Pixel-Art:** am sichersten für schwache Geräte, aber gegen den Gestaltungsentscheid (ADR-0016).
- **Babylon.js:** umfangreicher (Physik, Inspector, GUI), deutlich grösseres Bundle; wir brauchen davon fast nichts.
- **PlayCanvas, Godot (Web-Export):** Editor-zentriert. Kein geteilter TypeScript-Core wie heute, grössere Exporte, eigener Werkzeugstack.
- **Seitlich gedrehte Kamera** (wie im Spike, 20°): räumlicher, aber dann läuft Bewegung auf dem Bildschirm diagonal zur Karte. Türhilfe und Fokus greifen schlechter (Spike-Auswertung, Punkt 4). Verworfen.
- **Umrisslinien per Inverted Hull:** verdoppelt die Draw Calls und kostet rund ein Drittel der Bildrate bei Software-Rendering. Verworfen (ADR-0016).

## Umsetzung WP-19 (2026-12-07)

- **Ansicht:** `apps/game/src/world3d/` (Renderer, Raumaufbau, Eingabe). Die reinen Funktionen liegen in `apps/game/src/world/`: Kollision, Raumhülle, Türen, Bildausschnitt, Tastenzustand, Qualitätsstufe. Eine ESLint-Sperre verbietet dort Three.js, React und DOM-Globals; der Grenztest prüft die Sperre.
- **Kollision:** achsengetrennt in Teilschritten von höchstens 4 px, deshalb kein Tunneln. Die Spielerposition wird wie bisher in Map-Pixeln geführt und gemeldet; die Positionen aus WP-03 (Wandkontakt bei x = 21, y = 38) bleiben exakt gleich.
- **Kartenleser:** Er liefert die Kachel-Raster (`RoomMap.tiles`) statt des rohen Tiled-JSON für Phaser und prüft jetzt, dass die Kacheln 16 × 16 px gross sind.
- **Türen in Ost- und Westwänden:** Bei nur geneigter Kamera sieht man diese Wände von der Kante. Eine Wandlücke wird vom höheren Wandstück südlich davon verdeckt. Diese Türen stehen deshalb offen: Das Türblatt steht ausserhalb des Raums quer zur Wand. Türen in der Südwand sind Stummel. Beide bekommen Schwelle und Bodenmarkierung (`assets/maps/README.md`).
- **Freigabe beim Raumwechsel:** Jeder Raum besitzt seine Geometrien, Materialien und Texturen und gibt sie beim Wechsel frei. Gemeinsame Ressourcen (Toon-Verlauf, Spielfigur) bleiben erhalten. Ein E2E-Test mit 20 Wechseln prüft das; zur Gegenprobe ohne Freigabe wuchsen die Geometrien von 38 auf 278.
- **Ohne WebGL 2:** Das Overlay zeigt eine Meldung aus `content/texts/de.yaml` statt einer leeren Seite.
- **Tasten:** Verliert das Fenster den Fokus oder wird der Tab verborgen, werden alle gedrückten Tasten zurückgesetzt.
- **Bundle:** 809 KB JavaScript (221 KB gzip) statt zuvor rund 1,6 MB mit Phaser.
