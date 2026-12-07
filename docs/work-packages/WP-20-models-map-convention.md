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

## Tests
- Fixture-Fehlerfälle für jede neue Prüfregel.
- Roundtrip: Katalog → Bundle → Ansicht baut jedes Modell ohne Fehler (Headless-Test der Modellfabrik für `parts`).
- Unit-Test: Zustandsregeln schalten die richtigen Teile, Defektvarianten verändern die Weltdarstellung nie (über alle Typen × Varianten, wie WP-04).
- E2E bleibt grün.
