# CLAUDE.md – Arbeitsregeln für SafeVolt

SafeVolt ist ein browserbasiertes Serious Game zur Arbeitssicherheit für Elektroberufe (CH). Dieses Dokument ist die Kurzreferenz für jede Coding-Session. Details stehen in `docs/`.

## Leitfrage (bei jeder Entscheidung)

> Entsteht hier ein Spiel, durch das man Arbeitssicherheit lernt, oder eine Lernplattform, die wie ein Spiel aussieht?

Konkret: Wenn ein Feature nur über ein Textfenster mit Antwortoptionen funktioniert, ist es falsch entworfen. Zuerst fragen: *Welche Handlung in der Spielwelt zeigt diese Kompetenz?*

## Vor dem Arbeiten

1. `docs/PROGRESS.md` lesen (aktueller Stand, nächstes Arbeitspaket).
2. Das zugehörige `docs/work-packages/WP-xx-*.md` lesen. Nur dessen Scope umsetzen.
3. Nach Abschluss: Akzeptanzkriterien abhaken, `docs/PROGRESS.md` aktualisieren, Architekturentscheide als ADR festhalten.

## Architektur-Invarianten (nicht verhandelbar)

- **`packages/core` importiert niemals Phaser, React oder DOM-APIs.** Der Core ist ein deterministischer Reducer: `(State, Command) → (State, Event[])`. Alles Spielrelevante (Quests, Inventar, Simulation, Assessment) lebt dort und ist headless testbar.
- **Phaser und React sind Views.** Sie senden Commands und rendern State. Keine Spiellogik in Scenes oder Komponenten.
- **Missionen sind Daten.** Eine neue Mission darf keine Änderung in `packages/core` erfordern. Braucht sie eine, ist das ein Engine-Feature mit eigenem Arbeitspaket – kein `if (missionId === ...)`.
- **Zufall nur über den Seed-RNG im State.** Kein `Math.random()`, kein `Date.now()` im Core.
- **Jede Zustandsänderung erzeugt ein Event.** Assessment und Analytics lesen ausschliesslich Events.

## Fachliche Invarianten

- Sicherheit ist nie ein Tauschgut: kein XP-, Zeit- oder Budgetvorteil durch Auslassen von Sicherheitsmassnahmen. Kritische Verstösse (`severity: critical`) verhindern den Missionsabschluss.
- Keine Belohnung für Geschwindigkeit. Keine Ranglisten.
- Lernende arbeiten im Spiel **nie** an unter Spannung stehenden Teilen (Lehrmittel S. 1.7).
- Fachinhalte (Regeln, Grenzwerte, Stufen) stehen nur in `content/` und tragen ein Feld `source` und `validation` (`draft | reviewed | approved`). Keine Fachwerte im Code hartkodieren. Nichts fachlich «aus dem Gedächtnis» ergänzen – fehlende Inhalte als `TODO(fach)` markieren und in `docs/CURRICULUM_MAPPING.md` unter «Validierungsliste» eintragen.
- Lehrmitteltexte und -bilder werden nicht wörtlich übernommen (Urheberrecht BAP Verlag / Suva). Inhalte in eigenen Worten und eigener Grafik.
- Unfallfolgen werden gezeigt, aber nicht drastisch (kein Gore). Zielgruppe ab 15 Jahren.

## Stack

| Bereich | Wahl |
|---|---|
| Spiel | Phaser 4, TypeScript (strict), Vite |
| UI-Overlay, Dashboard | React |
| Schemas | Zod (→ JSON Schema für Editor-Support) |
| Content | YAML in `content/`, Build nach JSON |
| Maps | Tiled (JSON-Export) |
| Backend (ab M6) | Python, FastAPI, SQLAlchemy 2, Alembic, PostgreSQL |
| Tests | Vitest (Core, Content), Playwright (Smoke), pytest (API) |
| Deployment | Docker Compose |

## Repo-Struktur (Ziel)

```
apps/game/          Phaser-Scenes, Input, React-Overlay (HUD, Dialog, Inventar, Journal)
apps/dashboard/     Lehrpersonen-Dashboard (React)
packages/core/      Headless-Engine: state, commands, quest, dialogue, inventory, sim, assessment
packages/schema/    Zod-Schemas für Content und Events
content/            missions/, dialogues/, items/, npcs/, hazards/, installations/, curriculum/
assets/             maps/, sprites/, audio/ + LICENSES.md
services/api/       FastAPI (ab M6)
tools/              content-validator, playthrough-runner
docs/
```

## Befehle (ab WP-00 gültig)

```
pnpm dev               Spiel lokal starten
pnpm test              Vitest (Core + Content-Validierung + Golden-Path-Playthroughs)
pnpm content:check     Content gegen Schemas und Referenzen prüfen
pnpm e2e               Playwright-Smoke
docker compose up      Gesamtsystem (ab M6)
```

## Definition of Done

- Akzeptanzkriterien des Arbeitspakets erfüllt, Tests grün, `pnpm content:check` grün.
- Für jede Mission existiert ein Golden-Path-Playthrough-Test **und** mindestens ein Test, der einen kritischen Verstoss auslöst und das Scheitern prüft.
- Keine neuen `any`, keine Logik in Views.
- `docs/PROGRESS.md` aktualisiert.

## Sprache

Code, Bezeichner, Commits: Englisch. Spieltexte und Fachinhalte: Deutsch, Schweizer Rechtschreibung (kein ß). Alle Spieltexte liegen in Content-Dateien, nie im Code.

## Nicht tun

- Kein ECS-Framework, kein State-Management-Framework, kein generischer Plugin-Mechanismus «auf Vorrat».
- Kein Backend-Code vor Meilenstein M6.
- Keine Features aus den Non-Goals (Multiplayer, 3D, KI-Dialoge, Mobile, Wirtschaftssimulation, Content-Editor).
- Keine Assets ohne Eintrag in `assets/LICENSES.md`.
