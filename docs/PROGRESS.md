# Progress

Laufendes Protokoll. Nach jedem Arbeitspaket aktualisieren: Status, Datum, Abweichungen, nächster Schritt.

## Stand

**Phase:** M1 Walking Skeleton – WP-00, WP-02, WP-03 fertig (WP-03: fps-Messung auf Referenzgerät offen), WP-01 offen.
**Nächster Schritt:** WP-04 (Interaktion und Nahansicht) ‖ WP-06 (Content-Pipeline). Parallel WP-01 anstossen (D1, D2); Referenzgerät festlegen (T4).

## Meilensteine

| # | Meilenstein | Status |
|---|---|---|
| M0 | Fundament | in Arbeit (WP-00 fertig, WP-01 offen) |
| M1 | Walking Skeleton | in Arbeit (WP-02, WP-03 fertig; WP-04 offen) |
| M2 | Mission 01 spielbar | offen |
| M3 | Playtest 1 – Go/No-Go | offen |
| M4 | Mission 02 | offen |
| M5 | Mission 03 | offen |
| M6 | Backend und Dashboard | offen |
| M7 | Pilot | offen |

## Arbeitspakete

| WP | Titel | Status | Abgeschlossen |
|---|---|---|---|
| 00 | Repo, Tooling, CI | fertig | 2026-12-04 |
| 01 | Fachvalidierung und Rechteklärung | offen | |
| 02 | Core: State, Commands, Events, Save | fertig | 2026-12-04 |
| 03 | Welt und Rendering | fertig, fps auf Referenzgerät offen (T4) | 2026-12-04 |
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

## Offene technische Punkte

| # | Punkt | Bis |
|---|---|---|
| T1 | Debug-Zugang (`window.safevolt`, `?debug`) für den Pilot-Build abschalten: `VITE_ENABLE_DEBUG=false` setzen und prüfen. | M7 |
| T2 | Grösse des Event-Archivs in localStorage beobachten (ca. 5 MB Grenze); ab M6 übernimmt die API. | M6 |
| T3 | Spielstand beim Laden nur auf Hülle und Versionen geprüft; vollständige Zod-Validierung des States mit den Schemas aus WP-06. | WP-06 |
| T4 | Referenzgerät festlegen (Auftraggeber) und dort 60 fps messen; danach WP-03-Kriterium abhaken. | M3 |
| T5 | Maps einmal in Tiled öffnen und prüfen (Startstand wurde per Skript erzeugt, nicht in der Tiled-Oberfläche). | WP-04 |
| T6 | Verriegelte Tür ist nur sichtbar verriegelt; ob sie passierbar ist, entscheidet künftig der Core (Interaktion/Content). | WP-04/07 |
| T7 | Objekttypen (Darstellung) und Raumliste liegen als Platzhalter in `apps/game/src/devContent.ts`; Umzug nach `content/`. | WP-06 |

## Validierungsstatus Fachinhalte

Siehe `CURRICULUM_MAPPING.md` §5. Stand: V1–V11 offen.

## Protokoll

| Datum | Eintrag |
|---|---|
| 2026-12-04 | Lehrmittel (Kapitel 1, 16 Seiten) und Projektauftrag analysiert. Planungsdokumente, 9 ADRs und 19 Arbeitspakete erstellt. |
| 2026-12-04 | **WP-00** umgesetzt: pnpm-Workspace (`apps/game`, `apps/dashboard`, `packages/core`, `packages/schema`, `content/`, `assets/`, `tools/`), TS strict, ESLint mit Typinfo + Prettier, Vite + Phaser 4.2 + React 19-Overlay, Vitest, Playwright-Smoke, GitHub-Actions-Workflow. Lokal grün: lint, typecheck, test (12), build, e2e. Entscheide in ADR-0010. |
| 2026-12-04 | Abweichungen WP-00: (1) TypeScript 6.0 statt 7, weil `typescript-eslint` nur `< 6.1` unterstützt. (2) Core-Grenze zusätzlich über `tsconfig` (ohne DOM-Lib) und ESLint-Sperre für `Math.random`, `Date.now`, `new Date()`, `node:*` (auf Wunsch schon jetzt statt in WP-02). (3) `phaser` liefert KI-Agenten-Skills mit; pnpm-Installation dafür abgelehnt (`pnpm-workspace.yaml`). (4) CI-Lauf noch nicht nachgewiesen – kein Git-Remote. (5) Lokale Umgebung: Node 26 und pnpm 12 via Homebrew. |
| 2026-12-04 | WP-00: CI auf GitHub Actions grün, letztes Kriterium abgehakt. |
| 2026-12-04 | **WP-02** umgesetzt: headless Core mit `step(state, command, content)`, Zustand nur über Events (ADR-0011), mulberry32-RNG mit Cursor, Bedingungs-DSL (`fact` eq/neq/gte/lte/in, `all/any/not`, `event`+`where`, `after/before`, `count`, `check`), Effekt-DSL (`set`, `add_finding`, `emit`) mit Registries, Snapshot/Restore mit `saveVersion`/`contentVersion`, Store (`subscribe/getSnapshot/dispatch`). App: `PersistenceAdapter` + `LocalStorageAdapter` (Snapshot und append-only Event-Archiv pro Log), `useGameState`, Debug-Zugang hinter `VITE_ENABLE_DEBUG`. 141 Unit-/Property-Tests, 3 E2E-Tests grün. |
| 2026-12-04 | Entscheide und Abweichungen WP-02: (1) Event-Log des laufenden Versuchs liegt im State (`log`), Archiv aller Logs separat über `appendEvents` (Anpassung Auftraggeber). (2) Event-IDs deterministisch `<attemptId|sessionId>:<seq>` statt ULID; `sessionId`/`attemptId` sind UUIDs aus der View. (3) Neue State-Felder `meta.sessionId`, `attemptCounts`; `player.room` initial `null` – DATA_MODEL §2/§4 nachgeführt. (4) `command.rejected` wird geloggt, erhöht den Tick nicht. (5) `after/before` in strenger Lesart (erstes Referenz-Event). (6) Commands in WP-02 nur `enter_room` und `start_attempt`; übrige folgen mit ihren WPs. (7) Raumliste als Platzhalter `apps/game/src/devContent.ts` (`TODO(WP-06)`). (8) Beim Testen gefunden und behoben: ein einmal gescheiterter Schreibvorgang hätte das Event-Archiv bis zum Reload blockiert → Rückstau mit Nachholen. |
| 2026-12-04 | **WP-03** umgesetzt: drei Tiled-Maps (Büro, Korridor, Lager) mit dokumentierter Konvention (`assets/maps/README.md`), `BootScene` + `WorldScene` (Arcade-Kollision mit Fuss-Hitbox, Ecken-Hilfe, Kamera folgt, Raumwechsel über Türen mit Fade – der Raum folgt immer `player.room` im Core), 4-Richtungs-Animation, ganzzahlige Skalierung in Geräte-Pixeln mit deckungsgleichem DOM-Overlay, Darstellung von Weltobjekten aus Core-Fakten (`<ref>.<flag>`), Tageszeit-Farbton aus `clock.dayPhase`. Phaser 4 bestätigt (ADR-0002). Debug-Zugang und `debug.set_fact` (ADR-0012). 72 App-Unit-Tests, 109 Core-Tests, 14 E2E-Tests grün; headless 57–60 fps. |
| 2026-12-04 | Entscheide und Abweichungen WP-03: (1) Startraum aus dem Content (`rooms: { id, start }[]`), gesetzt in `createInitialState` – Core-Änderung, `player.room` nie mehr `null`, `SAVE_VERSION` 2 (alte Entwicklungs-Spielstände werden verworfen). (2) `debug.set_fact`-Events tragen `data.debug = true`; die App erweitert die Registry nur um Debug-Commands (ADR-0012). (3) Platzhalter-Grafik per Wegwerf-Generator (`tools/placeholder-art`), keine Fremd-Assets. (4) Maps einmalig aus ASCII-Skizzen erzeugt, seither Quelle (T5). (5) Verriegelte Tür nur sichtbar (T6). (6) 60-fps-Kriterium offen bis Referenzgerät (T4). (7) Map-Prüfung als App-Test (`world/config.test.ts`); vollständiger Map-Validator bleibt WP-06. |
