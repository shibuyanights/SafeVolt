# ADR-0008: 16-px-Welt plus hochaufgelöste Nahansichten

**Status:** ersetzt durch [ADR-0016](0016-lowpoly-cel-shading.md) · **Datum:** 2026-12-04

## Kontext

Gewünscht ist hochwertige Pixel-Art. Zugleich müssen sicherheitsrelevante Details (Isolationsschaden, fehlende Plakette, gerissene Sprosse) fair erkennbar sein. Grafikproduktion ist der knappste Faktor.

## Entscheid

1. Die begehbare Welt verwendet **16 × 16 px** Kacheln, ganzzahlig skaliert.
2. Objekte, die beurteilt werden, haben eine **Nahansicht** (ca. 160 × 120 px) mit prüfbaren Stellen und Zustandsvarianten. Die Anlagenansicht (Verteilung) ist eine besondere Nahansicht.
3. Die Welt signalisiert nur, *dass* etwas untersuchbar ist (dezenter Umriss bei Nähe), nie *ob* es gefährlich ist.
4. Eine gemeinsame Palette; Signalfarben sind für Sicherheitsrelevantes reserviert.
5. Lizenzierte Packs für generische Innenräume und Figurenbasis; Eigenproduktion für alles Elektro- und Sicherheitsspezifische.
6. Bis zur Klärung der Lizenzfrage (öffentliches Repo vs. gekaufte Packs) liegen nur CC0- und eigene Assets im Hauptrepo.

## Konsequenzen

- (+) Detail dort, wo gelernt wird; günstige Welt.
- (+) Trennt Suchen (Welt) von Beurteilen (Nahansicht).
- (+) Neue Objekte = eine Illustration + YAML, keine Engine-Arbeit.
- (−) Stilbruch zwischen Welt und Nahansicht möglich. Gegenmassnahme: gleiche Palette, gleicher Umriss-Stil, Stilprobe in M3.
- (−) Jede Zustandsvariante ist eine eigene Zeichnung bzw. ein Overlay. Varianten als Overlays auf einer Basisillustration anlegen.

## Alternativen

- **32 × 32 überall:** mehr Detail in der Welt, aber rund vierfache Zeichenfläche pro Kachel und kaum passende Packs für Elektro-Inhalte.
- **Nur Welt, Zustand per Tooltip-Text:** billig, macht Beurteilen zum Lesen. Verworfen.
- **Vektor-/Illustrationsstil:** widerspricht dem gewünschten Indie-Pixel-Look.
