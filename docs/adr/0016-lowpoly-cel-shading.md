# ADR-0016: Low-Poly-3D mit Cel-Shading statt 16-px-Pixel-Art

**Status:** angenommen · **Datum:** 2026-12-07 · **Ersetzt:** ADR-0008

## Kontext

ADR-0008 sah eine 16-px-Pixel-Art-Welt mit hochaufgelösten Nahansichten vor. Die Grafikproduktion ist der knappste Faktor des Projekts, und kohärente Pixel-Art ist Handarbeit.

Der Spike `spike/3d-view` zeigte, dass sich aus CC0-Modellen (Kenney, Quaternius) zusammen mit eigenen Requisiten aus Grundkörpern ein kohärentes Bild ergibt, sobald alles in eine gemeinsame Palette umgefärbt wird. Figuren bringen ihre Animationen mit. Der didaktische Kern von ADR-0008 bleibt richtig: Suchen in der Welt, Beurteilen in der Nahansicht.

## Entscheid

1. **Stil:**
   - Die Welt ist **Low-Poly-3D mit Cel-Shading** (Toon-Material mit wenigen Lichtstufen).
   - **Keine Umrisslinien.**
   - Weiches Licht, warme und zurückhaltende Palette (Ausgangspunkt: Spike-Palette).
2. **Signalfarben:** Gelb, Rot und Grün sind **ausschliesslich für Sicherheitsrelevantes** reserviert, z. B. Warnzeichen, PSA, Sperrmittel. Sicherheitsinformation wird nie nur über Farbe codiert.
3. **Welt und Nahansicht** (übernommen aus ADR-0008):
   - Die Welt zeigt nur, *dass* etwas untersuchbar ist, nie *ob* es gefährlich ist.
   - Defekte sind nur in der Nahansicht sichtbar.
   - Das fokussierte Objekt wird **aufgehellt**; kein Umriss.
4. **Nahansichten** entstehen **aus denselben 3D-Modellen** (WP-22). Defektvarianten sind Modellteile, die nur in der Nahansicht erscheinen.
5. **Zwei Qualitätsstufen** (WP-21):
   - **«voll»** mit echten Schatten;
   - **«leicht»** mit einem weichen Schattenfleck unter Figuren und Möbeln.

   Die Stufe wird automatisch nach gemessener Bildrate gewählt und ist manuell umstellbar. Ziel: mindestens 30 fps auf «leicht» auf dem Referenzgerät.
6. **Modelle von aussen:**
   - nur **CC0**, Lizenz pro Modell auf der Quellseite geprüft;
   - ungenutzte Animationen entfernt;
   - Eintrag in `assets/LICENSES.md`;
   - Materialien werden über eine Zuordnung in die Projektpalette umgefärbt.
7. **Eigene Requisiten** sind **Daten** (`parts`): wenige Grundkörper (Quader, Zylinder) mit Position, Drehung, Grösse, Farbe aus der Palette und Namen.
   - Keine Boolesche Geometrie.
   - Keine Verschachtelung über eine Ebene hinaus.
   - Braucht ein Objekt mehr, wird es ein glTF-Eintrag.
8. **NPCs** unterscheiden sich durch Modell, Kleidungsfarbe und Accessoire, nicht nur durch einen Namen.

## Konsequenzen

- (+) Figuren- und Raumgrafik entstehen überwiegend durch Auswahl und Umfärben statt durch Zeichnen. Animationen sind fertig dabei.
- (+) Welt und Nahansicht teilen ein Modell. Kein Stilbruch, und Zustandsvarianten sind Modellteile statt eigener Zeichnungen.
- (+) Neue Requisite = YAML-Eintrag; keine Grafiksoftware nötig.
- (−) Feine Details (Beschriftungen, Typenschilder, Anzeigen) sind in der Welt nicht lesbar. Jeder sicherheitsrelevante Blick braucht eine Nahansicht; das ist ohnehin das Prinzip.
- (−) Die Vielfalt der Figuren ist durch die CC0-Pakete begrenzt. Variation entsteht über Farbe und Accessoires.
- (−) Grafikleistung ist nicht mehr «überall sicher» (ADR-0015). Die Stufe «leicht» muss auf dem Referenzgerät tragen.
- (−) Die bestehenden Pixel-Grafiken (Platzhalter-Kacheln, Sprites, 2D-Nahansichten) fallen weg (WP-20, WP-22).

## Alternativen

- **16-px-Pixel-Art (ADR-0008):** am leichtesten für schwache Geräte, aber hoher Zeichenaufwand für Kacheln, Figurenanimationen und jede Nahansicht samt Varianten.
- **Cel-Shading mit Umrisslinien:** stärkerer Comic-Look, aber deutlich teurer in der Darstellung (Spike: zweiter Render-Durchgang). Verworfen.
- **Realistische PBR-Grafik:** passt nicht zum Ton (sachlich, leicht warm), braucht Texturen und ist teurer.
- **Requisiten in einem 3D-Editor (z. B. Blockbench) als glTF modellieren:** möglich für Komplexes (dann glTF-Eintrag). Für einfache Requisiten ist `parts`-YAML prüfbarer und ohne Werkzeug änderbar.
