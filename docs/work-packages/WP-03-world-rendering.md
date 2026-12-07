# WP-03 – Welt und Rendering

> **Ersetzt durch [WP-19](WP-19-3d-world.md)** (3D-Welt, ADR-0015). Dieses Paket bleibt als Protokoll des 2D-Stands unverändert.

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
- [x] Zwei Räume + Korridor begehbar, Türen funktionieren in beide Richtungen. *(Büro, Korridor, Lager; E2E `apps/game/e2e/world.spec.ts`)*
- [x] Kein Durchlaufen von Kollisionskacheln, kein Hängenbleiben an Ecken. *(E2E Wand- und Türkantentest; Gegenprobe ohne Ecken-Hilfe scheitert)*
- [x] Pixel bleiben bei allen Fenstergrössen scharf; Overlay deckt sich mit dem Canvas. *(ganzzahliger Zoom in Geräte-Pixeln; E2E für 4 Fenstergrössen, Live-Resize und 125 % Skalierung)*
- [ ] 60 fps auf dem Referenzgerät.
  *Offen: Referenzgerät wird vom Auftraggeber festgelegt (PROGRESS.md, T4). Headless (Software-WebGL) gemessen: 57–60 fps; Anzeige über `window.safevolt.world().fps`.*
- [x] Ein Fakt im Core (`door.storage.locked = true`) verändert sichtbar ein Weltobjekt, ohne Scene-Code für diesen Fall. *(generische Regel `<ref>.<flag>` → Frame; E2E)*
- [x] Entscheid Phaser 4 bestätigt oder Rückfall dokumentiert. *(ADR-0002, Abschnitt «Verifikation»)*

## Tests
Playwright-Smoke: Taste halten → Position ändert sich; Raumwechsel löst `enter_room` aus. Map-Validator (Teil von WP-06) prüft Layer-Konvention.
