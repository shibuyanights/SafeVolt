# WP-22 – Nahansichten aus 3D-Modellen

**Meilenstein:** M2 (Umbau 3D, vor WP-05 und WP-08) · **Abhängigkeiten:** WP-21, WP-04 · **Grundlage:** ADR-0016, ADR-0013

## Ziel
Die Nahansicht zeigt dasselbe 3D-Modell wie die Welt, nur näher. Prüfstellen sind Modellteile, Defekte sind Modellteile, die nur in der Nahansicht erscheinen. Damit entstehen neue Gegenstände (Inventar WP-08, Mission 01) nur einmal, als Modell.

## Umfang
- **Nahansicht als 3D-Ansicht im DOM-Overlay** (eigener Canvas):
  - feste Kamera pro Objekttyp (Richtung, Ausschnitt), gleiche Palette und Toon-Material wie die Welt;
  - die Welt läuft dahinter weiter.
- **Prüf-Cursor bleibt frei** (Tastatur und Maus, WP-04). Was unter dem Cursor liegt, ermittelt ein Raycast auf die Modellteile.
  - Keine Hotspots, keine Liste der Prüfstellen.
  - «Hier fällt dir nichts auf» nur auf dem Hintergrund.
- **Content** (Objekttyp `inspect`, Schema-Änderung):
  - **Statt** Bild und Flächen in Bildpixeln:
    - eine Kamera-Vorgabe;
    - Prüfstellen mit einer Liste von Modellteilen (`parts`);
    - Zustandstexte wie bisher.
  - **Varianten:** Defektvarianten blenden Modellteile ein oder aus, z. B. gerissene Sprosse, beschädigte Isolation.
  - **Wissen und Wahrheit:**
    - In der Nahansicht wird die Variante wie heute gezeigt.
    - Die Welt bleibt im Kontext knowledge und zeigt Defekte nie.
- **Abdeckungsregel neu:**
  - Jeder in der Nahansicht sichtbare Teil des Modells gehört zu einer Prüfstelle.
  - Ersetzt die 75-%-Flächenregel aus WP-04 und WP-06; neuer Fehlercode in `content:check` mit Fixture.
- **Migration:** Leiter und Kabelrolle bekommen 3D-Nahansichten, die Defektteile kommen in die `parts`-Modelle.
- **Aufräumen:**
  - Die 2D-Nahansichtbilder (`assets/inspect/`) und ihre Lizenzeinträge **entfallen**.
  - Der Platzhalter-Generator wird auf das Editor-Tileset reduziert.
- **Hinweis für WP-12:** Die Anlagenansicht folgt demselben Ansatz (Modellteile als bedienbare Schaltgeräte).

## Nicht im Umfang
Oberflächenstil der Nahansicht-Rahmen (WP-23); Anlagenansicht selbst (WP-12); Inventar (WP-08).

## Akzeptanzkriterien
- [ ] Leiter und Kabelrolle sind als 3D-Nahansicht prüfbar; Befunde erscheinen wie bisher im Journal.
- [ ] Ein neues untersuchbares Objekt entsteht nur durch Katalogeintrag, Objekttyp-YAML und Tiled-Objekt, ohne Code und ohne Bild.
- [ ] Die Nahansicht zeigt keine Liste der Prüfstellen und keinen Hinweis auf «richtig/falsch». Jede Prüfstelle antwortet auch im Gutzustand.
- [ ] Ein Defekt ist in der Nahansicht sichtbar und in der Welt nie (Test über alle Typen × Varianten).
- [ ] Vollständig mit Tastatur bedienbar.
- [ ] `assets/inspect/` ist leer bzw. entfernt; keine Referenz auf Nahansichtbilder mehr im Content.
- [ ] Die neue Abdeckungsregel steht in `content:check` und ist mit Fixture belegt.

## Tests
- **Unit:**
  - Teil unter dem Cursor → Prüfstelle (Raycast-Ergebnis als reine Zuordnung);
  - Variante → sichtbare Teile;
  - Abdeckungsregel.
- **Schema:** Fehlerfälle (Prüfstelle mit unbekanntem Teil, sichtbarer Teil ohne Prüfstelle).
- **E2E:** Objekt öffnen, Cursor auf eine Prüfstelle bewegen, prüfen, Befund im Journal; die bestehenden Interaktionstests sind angepasst.
