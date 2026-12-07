# SafeVolt

Browserbasiertes Serious Game zur Arbeitssicherheit in der beruflichen Grundbildung von Elektrofachleuten (Schweiz). Spielerinnen und Spieler arbeiten als Lernende in der fiktiven Elektroinstallationsfirma **Voltwerk AG**: Aufträge klären, Arbeitsplätze untersuchen, Gefahren erkennen, Ausrüstung prüfen, Anlagen sicher freischalten – oder einen Auftrag begründet stoppen.

Kein Quiz mit Spielgrafik: Bewertet wird, was man in der Spielwelt **tut**.

Die Welt ist Low-Poly-3D mit Cel-Shading und fester Kamera schräg von oben – keine freie Kamera, keine offene 3D-Welt.

**Status:** Meilenstein M0 – Monorepo und Tooling stehen, noch keine Spiellogik. Siehe [`docs/PROGRESS.md`](docs/PROGRESS.md).

## Entwicklung

Voraussetzung: Node 26 (`.nvmrc`), pnpm (Version in `package.json` → `packageManager`).

```
pnpm install
pnpm dev          # Spiel lokal (http://localhost:5173)
pnpm lint         # ESLint + Prettier
pnpm typecheck
pnpm test         # Vitest
pnpm build        # statischer Build nach apps/game/dist
pnpm preview      # Build lokal ausliefern
pnpm e2e          # Playwright-Smoke (einmalig: pnpm --filter @safevolt/game exec playwright install chromium)
pnpm content:check     # Content prüfen (--release: alles approved)
pnpm content:build     # Content-Bundle nach content/dist/
pnpm content:schemas   # Editor-Schemas nach Schema-Änderungen neu erzeugen
```

## Dokumentation

| Dokument | Inhalt |
|---|---|
| [`docs/VISION.md`](docs/VISION.md) | Ziel, Zielgruppe, Erfolgskriterien, Abgrenzung |
| [`docs/GAME_DESIGN.md`](docs/GAME_DESIGN.md) | Spielwelt, Mechaniken, die drei MVP-Missionen |
| [`docs/CURRICULUM_MAPPING.md`](docs/CURRICULUM_MAPPING.md) | Lernziele ↔ Mechaniken ↔ Missionen ↔ Bewertungskriterien, Validierungsliste |
| [`docs/TECHNICAL_ARCHITECTURE.md`](docs/TECHNICAL_ARCHITECTURE.md) | Architektur, kritische Würdigung des Stacks |
| [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) | Spielzustand, Content-Schemas, Events, Datenbank |
| [`docs/QUEST_ENGINE.md`](docs/QUEST_ENGINE.md) | Deklaratives Missionsformat, Bedingungen, Effekte |
| [`docs/ASSESSMENT_ENGINE.md`](docs/ASSESSMENT_ENGINE.md) | Evidenzregeln, Kompetenzprofil, Dashboard-Kennzahlen |
| [`docs/ASSET_STRATEGY.md`](docs/ASSET_STRATEGY.md) | Art Direction, Quellen, Lizenzen |
| [`docs/TESTING_STRATEGY.md`](docs/TESTING_STRATEGY.md) | Testebenen, Playtests, Fachvalidierung |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Meilensteine M0–M7, Risiken |
| [`docs/PROGRESS.md`](docs/PROGRESS.md) | Laufender Stand |
| [`docs/adr/`](docs/adr/) | Architekturentscheide |
| [`docs/work-packages/`](docs/work-packages/) | Arbeitspakete mit Abhängigkeiten und Akzeptanzkriterien |

## Geplanter Stack

Three.js · TypeScript · Vite · React (UI-Overlay, Dashboard) · Tiled · glTF (CC0) · YAML-Content · FastAPI · PostgreSQL · Docker Compose. Vollständig self-hosted, keine kostenpflichtigen externen Dienste.

## Wichtige Hinweise

- **Keine Befähigung:** Die Simulation ist didaktisch vereinfacht und ersetzt keine Instruktion, Ausbildung oder Berechtigung für Arbeiten an elektrischen Anlagen.
- **Fachvalidierung ausstehend:** Grundlage ist das Lehrmittel «Arbeitssicherheit und Chemie für Elektroberufe» (P. Baumgartner, Auflage 2019). Vorschriften und Grenzwerte müssen vor dem Unterrichtseinsatz gegen den aktuellen Stand geprüft werden – siehe Validierungsliste in `docs/CURRICULUM_MAPPING.md`.
- **Urheberrecht:** Das Lehrmittel ist urheberrechtlich geschützt. Im Spiel werden keine Texte oder Bilder daraus übernommen; die Nutzung als fachliche Grundlage ist mit dem Verlag zu klären (WP-01).
- **Karrierestufen** im Spiel sind rein spielerisch und entsprechen keinen realen Qualifikationen.
