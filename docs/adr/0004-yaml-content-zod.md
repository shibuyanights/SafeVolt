# ADR-0004: Content in YAML, validiert mit Zod, ausgeliefert als JSON

**Status:** vorgeschlagen · **Datum:** 2026-12-04

## Kontext

Missionen, Dialoge, Gegenstände, NPCs, Gefahren, Lernziele und Bewertungskriterien sollen deklarativ sein. Autorinnen und Autoren sind zunächst Entwickler, später evtl. Lehrpersonen. Fehler im Content dürfen nicht erst im Spiel auffallen.

## Entscheid

1. Autorenformat **YAML** (Kommentare, mehrzeilige Texte, lesbare Diffs).
2. Schemas in **Zod** (`packages/schema`): eine Quelle für TS-Typen, Laufzeitvalidierung und generiertes JSON Schema (Autocomplete und Fehlermarkierung im Editor).
3. Build-Schritt `content:build`: YAML → validieren → Referenzen auflösen/prüfen → ein versioniertes JSON-Bundle (`content.<hash>.json`). Der Hash ist die `contentVersion` in Saves und Versuchen.
4. Fachinhalte tragen `source` und `validation`; der Release-Build verlangt `approved`.
5. IDs sind sprechende, punktgetrennte Strings mit Typpräfix (`item.`, `npc.`, `hazard.`, `mission.`, `dlg.`, `topic.`, `inst.`).

## Konsequenzen

- (+) Tippfehler und tote Referenzen scheitern in CI.
- (+) Fachreview kann auf generierten Übersichten aus dem Content basieren.
- (−) YAML-Fallstricke (Einrückung, `no` → boolean). Gegenmassnahme: strikter Parser (YAML 1.2), Strings in Texten immer in Anführungszeichen, Linter.
- (−) Kein visueller Editor. Laut Auftrag Non-Goal.

## Alternativen

- **JSON direkt:** keine Kommentare, unangenehm für Dialoge.
- **TypeScript-Dateien als Content:** beste Typprüfung, aber Content wäre Code – verletzt «Mission ohne Engine-Änderung» im Geist und schliesst Nicht-Entwickler aus.
- **Tabellen (CSV/Sheets):** gut für Texte, schlecht für verschachtelte Bedingungen.

## Umsetzung

Siehe ADR-0014 (WP-06): ein Prüfkern für CI, Build und Spiel; Content-Version = Bundle-Hash.
