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

## Akzeptanzkriterien
- [ ] Ein Tippfehler in einer ID lässt `content:check` mit verständlicher Meldung scheitern.
- [ ] Ein Tiled-Objekt mit unbekanntem `ref` wird erkannt.
- [ ] Editor zeigt Autocomplete und Fehler in YAML-Dateien.
- [ ] `content:check` läuft in CI.
- [ ] Lernziele und Kompetenzen liegen als Content vor.

## Tests
Fixture-Verzeichnis mit absichtlich fehlerhaften Dateien, je erwarteter Fehlercode. Roundtrip YAML → JSON → Zod-Parse.
