# WP-06 – Content-Pipeline

**Meilenstein:** M2 · **Abhängigkeiten:** WP-00

## Ziel
Content wird in YAML geschrieben, streng geprüft und als versioniertes JSON-Bundle geladen (ADR-0004).

## Umfang
- Zod-Schemas in `packages/schema`: `Objective`, `Competency`, `Misconception`, `Npc`, `ItemType`, `ObjectType`, `Hazard`, `Installation`, `Dialogue`, `Mission`, `EvidenceRule`, `DynamicEvent`, `Texts`, gemeinsame `Condition`/`Effect`.
- `tools/content-validator` (`pnpm content:check`):
  1. Schema-Validierung mit Datei/Zeile in Fehlermeldungen.
  2. Referenzprüfung (IDs, Tiled-`ref`/`slot`, Textschlüssel, Bildpfade).
  3. Curriculum-Abdeckung (jedes MVP-Lernziel zugeordnet oder als nicht belegbar markiert).
  4. Stil: kein «ß», keine leeren Texte.
  5. `--release`: `validation: approved` für alles, was MVP-Missionen referenzieren.
- `content:build` → `content.<hash>.json`; Hash = `contentVersion`.
- JSON-Schema-Export für Editor-Autocomplete (`.vscode/settings.json`).
- `content/curriculum/*.yaml` aus `CURRICULUM_MAPPING.md` befüllen (LZ-01…15, K1…K11, MC-Tags).
- Hot-Reload von Content im Dev-Modus.

## Nicht im Umfang
Editor-UI, Playthrough-Runner (WP-07), Evidenz-Fixtures (WP-09).

## Abweichungen (Umsetzung 2026-12-07, Vorgabe Auftraggeber)
- **Schemas nur für Content, der existiert:** `ObjectType`, `Texts`, `Rooms` (neu), `Objective`, `Competency`, `Misconception` sowie `Condition`/`Effect`. Schemas für `Mission`, `Dialogue`, `ItemType`, `Hazard`, `Installation`, `EvidenceRule`, `Npc` und `DynamicEvent` kommen mit ihren Arbeitspaketen (WP-05, -07, -08, -09, -11, -12, -14).
- Tiled-`slot`s werden gelesen, aber erst mit den Gefahren (WP-11) gegen Content geprüft.
- `--release` verlangt bis WP-07 `approved` für **jede** Datei mit `validation` (ohne Missionen gäbe es nichts zu prüfen); CI führt `content:check` ohne `--release` aus.
- Curriculum-Abdeckung ohne Missionsbezug: Status `assessed`/`partial`/`not_assessable` je Lernziel, geprüft gegen die Kompetenzen.

## Akzeptanzkriterien
- [x] Ein Tippfehler in einer ID lässt `content:check` mit verständlicher Meldung scheitern. *(Code, Datei:Zeile:Spalte, Vorschlag «meinten Sie …?»; Fixture-Fälle)*
- [x] Ein Tiled-Objekt mit unbekanntem `ref` wird erkannt. *(Fixture `E_UNKNOWN_REF-map-object-type`)*
- [ ] Editor zeigt Autocomplete und Fehler in YAML-Dateien.
  *JSON-Schemas und `.vscode/settings.json` liegen bereit, per Test (Ajv) gegen Content und Fixtures geprüft. Sichtprüfung in VS Code durch den Auftraggeber, der das Kriterium selbst abhakt.*
- [ ] `content:check` läuft in CI.
  *Schritte `content:check` und `content:schemas --check` im Workflow; abhaken nach dem ersten grünen CI-Lauf.*
- [x] Lernziele und Kompetenzen liegen als Content vor. *(`content/curriculum/`: LZ-01…15 mit Abdeckungsstatus, K1…K11, MC-Tags)*

## Tests
Fixture-Verzeichnis mit absichtlich fehlerhaften Dateien, je erwarteter Fehlercode. Roundtrip YAML → JSON → Zod-Parse.
