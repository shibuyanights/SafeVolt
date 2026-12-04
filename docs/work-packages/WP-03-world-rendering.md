# WP-03 – Welt und Rendering

**Meilenstein:** M1 · **Abhängigkeiten:** WP-00

## Ziel
Eine Figur bewegt sich durch zwei verbundene, in Tiled gebaute Räume, kollidiert mit Wänden und Möbeln, und die Darstellung ist pixelgenau.

## Umfang
- Tiled-Konvention festlegen und dokumentieren (`assets/maps/README.md`): Layer `ground`, `walls`, `decor`, `collision`, Objekt-Layer `entities` mit Properties `ref`, `slot`, `door_to`, `spawn`.
- `WorldScene`: Map laden, Kollision (Arcade), Kamera folgt, Raumwechsel über Türobjekte (Fade), Spawnpunkte.
- Steuerung WASD/Pfeile, 4-Richtungs-Animation (Platzhalter-Sprite).
- Ganzzahlige Skalierung, `pixelArt`, Resize-Verhalten; DOM-Overlay skaliert mit.
- Meldung an den Core: `enter_room`.
- Entities aus dem Objekt-Layer als Phaser-Objekte; Darstellung (Frame/Sichtbarkeit) wird aus Core-Fakten abgeleitet.
- Tageszeit als Kamera-Tint aus `clock.dayPhase`.
- **Phaser-4-Verifikation:** Tilemap, Kollision, Skalierung, Overlay – Befund im ADR-0002 nachtragen.

## Nicht im Umfang
Interaktion, NPC-Bewegung/Pfadfindung (NPCs stehen im MVP an festen, pro Phase gesetzten Positionen), finale Grafik.

## Akzeptanzkriterien
- [ ] Zwei Räume + Korridor begehbar, Türen funktionieren in beide Richtungen.
- [ ] Kein Durchlaufen von Kollisionskacheln, kein Hängenbleiben an Ecken.
- [ ] Pixel bleiben bei allen Fenstergrössen scharf; Overlay deckt sich mit dem Canvas.
- [ ] 60 fps auf dem Referenzgerät.
- [ ] Ein Fakt im Core (`door.storage.locked = true`) verändert sichtbar ein Weltobjekt, ohne Scene-Code für diesen Fall.
- [ ] Entscheid Phaser 4 bestätigt oder Rückfall dokumentiert.

## Tests
Playwright-Smoke: Taste halten → Position ändert sich; Raumwechsel löst `enter_room` aus. Map-Validator (Teil von WP-06) prüft Layer-Konvention.
