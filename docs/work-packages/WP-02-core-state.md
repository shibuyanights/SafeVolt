# WP-02 – Core: State, Commands, Events, Save

**Meilenstein:** M1 · **Abhängigkeiten:** WP-00

## Ziel
Der headless Core existiert als deterministischer Reducer mit Faktenspeicher, Event-Erzeugung und Snapshots (ADR-0001).

## Umfang
- `GameState`-Typen gemäss `DATA_MODEL.md` §2 (zunächst: meta, rng, clock, player, facts, findings, attempt).
- `step(state, command, content) → { state, events }`; Command-Validierung (unzulässige Commands erzeugen `command.rejected`, ändern nichts).
- Seed-RNG (z. B. mulberry32) mit Cursor im State.
- Bedingungs-DSL: `fact`, `eq/neq/gte/lte/in`, `all/any/not`, `event` mit `where`, `after/before`, `count`. Registry für benannte Checks.
- Effekt-DSL: `set`, `add_finding`, `emit`; Registry für weitere Effekte.
- Event-Log pro Versuch (`seq` lückenlos).
- Snapshot/Restore, `saveVersion`, `PersistenceAdapter`-Interface + `LocalStorageAdapter` (im App-Paket, nicht im Core).
- Store-Brücke für React (`subscribe/getSnapshot`).

## Nicht im Umfang
Quest, Dialog, Inventar, Simulation (eigene Pakete, hängen sich in die Registries ein).

## Akzeptanzkriterien
- [x] Core hat keine Abhängigkeit ausser TypeScript-Standardbibliothek und Zod-Typen. *(keine Laufzeit-Abhängigkeit; ESLint-Allowlist für `packages/core/src` + Manifest-Test in `tools/lint/core-boundary.test.ts`)*
- [x] Gleicher Seed + gleiche Command-Folge ⇒ identischer State-Hash und identischer Event-Log. *(Property-Test, `packages/core/test/determinism.test.ts`)*
- [x] Snapshot → Restore → weitere Commands ergibt denselben Zustand wie ohne Unterbruch. *(Property-Test mit zufälliger Unterbruchstelle)*
- [x] Jede State-Änderung ist durch mindestens ein Event belegt (Test: State-Diff ohne Event schlägt fehl). *(State ändert sich nur über `applyEvent`, ADR-0011; Replay-Property-Test plus Negativtests; per Mutation gegengeprüft)*
- [x] Reload im Browser stellt den Zustand wieder her. *(Playwright `apps/game/e2e/persistence.spec.ts`)*

## Tests
Unit-Tests je DSL-Operator; Property-Test Determinismus; Snapshot-Roundtrip; Ablehnung ungültiger Commands.
