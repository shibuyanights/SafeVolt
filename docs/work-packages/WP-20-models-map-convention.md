# WP-20 – Modelle und Kartenkonvention 3D

**Meilenstein:** M2 (Umbau 3D, vor WP-05) · **Abhängigkeiten:** WP-19 · **Grundlage:** ADR-0016

## Ziel
Räume und Weltobjekte bekommen ihre 3D-Gestalt aus Daten. Möbel stehen als Objekte mit Modell-Referenz in Tiled, Weltobjekte haben ein Modell mit benannten Teilen. `content:check` prüft das alles. Ein neues Möbel oder eine neue Requisite braucht keine Code-Änderung.

## Umfang
- **Modellkatalog** `assets/models/catalog.yaml` (Schema in `packages/schema`, Editor-Schema über `content:schemas`). Zwei Arten von Einträgen:
  - **`gltf`:**
    - Datei unter `assets/models/`, Urheber, Quell-URL, Lizenz (nur `CC0-1.0`), Prüfdatum;
    - Massstab;
    - Zuordnung Material → Palettenfarbe;
    - Liste der behaltenen Animationen;
    - optional `safety_relevant`.
  - **`parts`:**
    - eigene Requisite aus Grundkörpern `box` und `cylinder`, jeweils mit `name`, Position, Drehung, Grösse und Palettenfarbe;
    - höchstens **eine Gruppierungsebene** (`group` mit Grundkörpern darin);
    - keine Boolesche Geometrie.
    - Braucht ein Objekt mehr, wird es ein `gltf`-Eintrag.
- **Palette** `assets/models/palette.yaml`: benannte Farben, warm und zurückhaltend (Ausgangspunkt: Spike). Signalfarben sind als `signal: true` markiert.
- **Werkzeug** `pnpm models:prepare <datei>`:
  - entfernt alle Animationen ausser den im Katalog genannten und schreibt die GLB nach `assets/models/`;
  - Bibliothek: `@gltf-transform`, MIT, nur Dev-Abhängigkeit.
- **Tiled-Konvention 3D** (`assets/maps/README.md`, Prüfung in `packages/schema/src/tiled.ts`):
  - Layer `ground`, `walls`, `collision` und Objekt-Layer `entities` bleiben; die Wandregel aus WP-19 wird festgeschrieben.
  - Der **Layer `decor` entfällt.** Möbel werden Rechteck-Objekte mit den Properties `model` (Katalog-ID) und `rotation` (0, 90, 180, 270).
  - Möbel sind Dekoration, keine Content-Objekte. Ihre Kollision steht weiter im Layer `collision`.
- **Objekttypen:** `world.model` (Katalog-ID) ersetzt `world.frame`.
  - Zustandsregeln (`flag`/`when`) schalten benannte Teile mit `show` und `hide`, z. B. Schild an Leiter oder Kabelrolle, Vorhängeschloss an der Tür.
  - Defektvarianten haben in der Welt weiterhin keine eigene Darstellung (Kontext knowledge, ADR-0013).
- **Neue Prüfungen in `content:check`**, jeweils mit Fixture-Fehlerfall:
  - unbekanntes Modell, unbekannter Teil;
  - Datei fehlt;
  - Lizenz nicht CC0, kein Eintrag in `assets/LICENSES.md`;
  - Animation in der Datei, die nicht im Katalog steht;
  - `parts` zu tief verschachtelt oder mit zu vielen Grundkörpern (Grenze im Schema, z. B. 40);
  - Signalfarbe an einem Modell ohne `safety_relevant`;
  - Layer `decor` vorhanden; Möbel-Objekt ohne `model` oder mit ungültiger `rotation`;
  - Möbel ausserhalb von Kollisionskacheln (Warnung).
- **Migration:**
  - Die drei Maps werden in Tiled umgestellt (erledigt damit T5), mit Möbeln aus dem Kenney Furniture Kit (CC0, pro Modell geprüft).
  - Tür, Leiter und Kabelrolle werden als `parts` nachgebaut. Der Elektroverteiler aus dem Spike wird nur übernommen, wenn eine Mission ihn braucht.
- **Aufräumen:**
  - Platzhalter-Sprites `objects.png` und `player.png` entfallen.
  - `tiles.png` bleibt als Editor-Tileset für Tiled.
  - Nahansichtbilder bleiben bis WP-22.

## Level-Design-Regeln

Gelten für alle Maps, unabhängig vom Kamerawinkel. Sie werden mit der Konvention in `assets/maps/README.md` festgeschrieben.

1. **Hohe Möbel nur an die Nordwand.** Möbel, die höher sind als die Spielfigur, stehen nur direkt an der Nordwand. Mitten im Raum oder an einer anderen Wand verdecken sie eine Figur dahinter ganz, je nach Winkel bis fast eine Kachel weit (Messwerte unten).
   - Prüfung in `content:check`: Ein Möbel-Objekt, dessen Modell höher ist als die Figur, muss mit seiner Nordkante an eine Wandscheibe der Nordwand grenzen. Sonst gibt es einen Fehler.
   - Massgebend sind die Modellhöhe aus dem Katalog (Massstab × Höhe der Hülle) und die Figurenhöhe aus der Darstellungseinstellung.

## Entscheid Kamerawinkel (2026-12-07)

Gewählt ist **40°**. Der Wert steht als `CAMERA_PITCH_DEG` in `apps/game/src/worldConfig.ts` und lässt sich für Tests zwischen 36° und 38° ändern, ohne Umbau. Vergleich im Lager, ohne seitliche Drehung: [camera.png](../screenshots/wp-20/camera.png).

| | 50° | 40° | 32° |
|---|---|---|---|
| Eindruck | fast Draufsicht | räumlich, Möbel zeigen ihre Front | am räumlichsten, Rückwand als breites Band |
| Raumbreite bei 1280 × 720 | 942 px | 1021 px | 1118 px |
| Tür in der Südwand | gut erkennbar | gut erkennbar | knapp: Schwelle und Türstummel flach, die Matte trägt die Erkennung |
| Türen in Ost-/Westwand | erkennbar | erkennbar | am besten (offenes Türblatt wirkt höher) |
| Verdeckter Boden hinter einer 1,1 hohen Kommode | 0,9 Kacheln | 1,3 Kacheln | 1,8 Kacheln |
| Verdeckte Höhe einer Figur (1,45) 1 Kachel hinter der Kommode | 0 | 0,26 | 0,48 |
| Zone, in der eine Figur hinter einem 2,0 hohen Möbel ganz verschwindet | 0,46 Kacheln | 0,66 Kacheln | 0,88 Kacheln |

Herleitung: Ein Punkt in Höhe h, d Kacheln hinter der Oberkante eines Möbels der Höhe H, ist verdeckt, solange h < H − d · tan(Neigung).

## Ticket (niedrige Priorität, nicht in WP-20 umsetzen): verdeckende Möbel ausblenden

- **Wann:** Sobald Gefahrenobjekte oder untersuchbare Objekte hinter Möbeln liegen können (spätestens WP-11, Gefahren-Slots).
- **Was:** Pro Bild ein Raycast von der Kamera zur Figur. Getroffene Möbel werden halbtransparent (Opacity etwa 0,3) und danach wieder deckend.
- **Abgrenzung:** nur Darstellung, keine Änderung an Kollision oder Fokus. Wände bleiben nach der Wandregel abgeschnitten.
- **Test:** E2E mit der Figur hinter einem Möbel: Die Probe meldet das Möbel als ausgeblendet; ein Screenshot zur Durchsicht.

## Nicht im Umfang
Figuren und NPCs, Schattenfleck, Qualitätswahl (WP-21); Nahansichten aus 3D (WP-22); Modell-Kompression (WP-21).

## Akzeptanzkriterien
- [ ] **Neues Möbel:** Ein neues Möbel entsteht nur durch einen Katalogeintrag (mit Datei) und ein Tiled-Objekt. Nachweis per Commit, der nur `assets/` ändert.
- [ ] **Neue Requisite:** Eine neue eigene Requisite entsteht nur durch einen `parts`-Eintrag.
- [ ] **Zustand sichtbar:** Ein Fakt (`door.storage.locked = true`) zeigt das Schloss an der Tür, ohne Code für diesen Einzelfall.
- [ ] **Lizenzen:** Jede Datei unter `assets/models/` steht in `assets/LICENSES.md` mit Quelle und geprüfter CC0-Lizenz. CI schlägt sonst fehl.
- [ ] **Animationen:** Keine Modelldatei enthält Animationen, die nicht im Katalog stehen.
- [ ] **Signalfarben** kommen nur an Modellen mit `safety_relevant` vor (Prüfung).
- [ ] **Maps:** Die drei Maps sind in Tiled geöffnet, gespeichert und bestehen `content:check`.
- [ ] **Hohe Möbel:** Ein hohes Möbel ausserhalb der Nordwand lässt `content:check` scheitern (Fixture-Fehlerfall).

## Tests
- Fixture-Fehlerfälle für jede neue Prüfregel.
- Roundtrip: Katalog → Bundle → Ansicht baut jedes Modell ohne Fehler (Headless-Test der Modellfabrik für `parts`).
- Unit-Test: Zustandsregeln schalten die richtigen Teile, Defektvarianten verändern die Weltdarstellung nie (über alle Typen × Varianten, wie WP-04).
- E2E bleibt grün.
