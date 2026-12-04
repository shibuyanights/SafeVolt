# Progress

Laufendes Protokoll. Nach jedem Arbeitspaket aktualisieren: Status, Datum, Abweichungen, nächster Schritt.

## Stand

**Phase:** M0 Fundament – WP-00 umgesetzt, WP-01 offen.
**Nächster Schritt:** Repo auf GitHub pushen (privat, D6) und ersten CI-Lauf abwarten → WP-00 endgültig abhaken. Parallel WP-01 anstossen (D1, D2). Danach WP-02 ‖ WP-03 ‖ WP-06.

## Meilensteine

| # | Meilenstein | Status |
|---|---|---|
| M0 | Fundament | in Arbeit (WP-00 lokal fertig, WP-01 offen) |
| M1 | Walking Skeleton | offen |
| M2 | Mission 01 spielbar | offen |
| M3 | Playtest 1 – Go/No-Go | offen |
| M4 | Mission 02 | offen |
| M5 | Mission 03 | offen |
| M6 | Backend und Dashboard | offen |
| M7 | Pilot | offen |

## Arbeitspakete

| WP | Titel | Status | Abgeschlossen |
|---|---|---|---|
| 00 | Repo, Tooling, CI | fertig, CI-Lauf ausstehend | 2026-12-04 |
| 01 | Fachvalidierung und Rechteklärung | offen | |
| 02 | Core: State, Commands, Events, Save | offen | |
| 03 | Welt und Rendering | offen | |
| 04 | Interaktion und Nahansicht | offen | |
| 05 | Dialogue Engine | offen | |
| 06 | Content-Pipeline | offen | |
| 07 | Quest Engine | offen | |
| 08 | Inventar und Items | offen | |
| 09 | Assessment Engine | offen | |
| 10 | Mission 01 | offen | |
| 11 | Gefahrensystem und Mission 02 | offen | |
| 12 | Simulation Engine | offen | |
| 13 | Mission 03 | offen | |
| 14 | Ereignisse und Progression | offen | |
| 15 | Backend, Auth, Persistenz | offen | |
| 16 | Lehrpersonen-Dashboard | offen | |
| 17 | Grafik, Audio, UI-Feinschliff | offen | |
| 18 | Playtests und Pilot | offen | |

## Offene Entscheidungen (brauchen den Auftraggeber)

| # | Frage | Bis | Vorschlag |
|---|---|---|---|
| D1 | Darf das Lehrmittel als fachliche Grundlage genutzt und genannt werden? Kontakt zum Verlag? | M0 | früh anfragen; Spiel übernimmt keine Texte/Bilder |
| D2 | Wer übernimmt die Fachvalidierung (V1–V11)? | M0 | eine Fachlehrperson Elektro + eine Person aus einem Lehrbetrieb |
| D3 | Zielberuf und Lehrjahr? Mapping auf alten oder neuen Bildungsplan? | M2 | beides führen, neuer Bildungsplan massgebend für Lehrbeginn ab 2026 |
| D4 | Was darf die Spielfigur in Mission 03 selbst ausführen (V3)? | vor WP-13 | Freischalten unter Aufsicht nach ausdrücklicher Berechtigung; fachlich bestätigen lassen |
| D5 | Wer produziert die Grafik? Budget? | M2 | siehe `ASSET_STRATEGY.md` §5 |
| D6 | Repository öffentlich oder privat? | vor erstem Asset-Kauf | privat bis Pilot |
| D7 | Hosting und Datenschutz: Schulserver? Wer ist verantwortlich? | vor M6 | Hosting an der Schule, Abstimmung mit Schulleitung |
| D8 | Playtest-Zugang: welche Klasse, wann? | M2 | Termin für M3 früh fixieren |

## Validierungsstatus Fachinhalte

Siehe `CURRICULUM_MAPPING.md` §5. Stand: V1–V11 offen.

## Protokoll

| Datum | Eintrag |
|---|---|
| 2026-12-04 | Lehrmittel (Kapitel 1, 16 Seiten) und Projektauftrag analysiert. Planungsdokumente, 9 ADRs und 19 Arbeitspakete erstellt. |
| 2026-12-04 | **WP-00** umgesetzt: pnpm-Workspace (`apps/game`, `apps/dashboard`, `packages/core`, `packages/schema`, `content/`, `assets/`, `tools/`), TS strict, ESLint mit Typinfo + Prettier, Vite + Phaser 4.2 + React 19-Overlay, Vitest, Playwright-Smoke, GitHub-Actions-Workflow. Lokal grün: lint, typecheck, test (12), build, e2e. Entscheide in ADR-0010. |
| 2026-12-04 | Abweichungen WP-00: (1) TypeScript 6.0 statt 7, weil `typescript-eslint` nur `< 6.1` unterstützt. (2) Core-Grenze zusätzlich über `tsconfig` (ohne DOM-Lib) und ESLint-Sperre für `Math.random`, `Date.now`, `new Date()`, `node:*` (auf Wunsch schon jetzt statt in WP-02). (3) `phaser` liefert KI-Agenten-Skills mit; pnpm-Installation dafür abgelehnt (`pnpm-workspace.yaml`). (4) CI-Lauf noch nicht nachgewiesen – kein Git-Remote. (5) Lokale Umgebung: Node 26 und pnpm 12 via Homebrew. |
