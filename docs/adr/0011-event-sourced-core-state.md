# ADR-0011: Zustand ändert sich nur durch Events

**Status:** vorgeschlagen · **Datum:** 2026-12-04

## Kontext

WP-02 verlangt einen deterministischen Reducer, bei dem jede Zustandsänderung durch ein Event belegt ist, sowie Snapshot/Restore und einen lückenlosen Event-Log pro Versuch. Assessment und Analytics lesen ausschliesslich Events (CLAUDE.md). Würden Command-Handler den State direkt verändern und Events «zusätzlich» erzeugen, liesse sich die Belegpflicht nur per Disziplin und Review sichern.

## Entscheid

1. **Events sind der einzige Schreibweg.** Command-Handler und Effekte erhalten eine Transaktion (`Tx`) mit `emit`, `random`, `evaluate`, `applyEffects` – aber keinen schreibbaren State. Jedes Event wird sofort über `applyEvent` angewendet; nur Core-Events (`player.room_entered`, `fact.changed`, `finding.added`, `rng.drawn`, `attempt.started`) haben einen Applier. Domänen-Events aus Content (`emit`) ändern ausser Log und Tick nichts; Core-Event-Typen darf Content nicht emittieren.
2. **Prüfbar:** `replayEvents(vorher, events)` muss exakt den Folgezustand ergeben. Property-Tests prüfen das für zufällige Seeds und Command-Folgen; alle Zwischenzustände sind eingefroren (`Object.freeze`), versteckte Mutation wirft.
3. **Event-Log im State:** `state.log` enthält die Events des laufenden Versuchs (vor dem ersten Versuch: Session-Log), weil Bedingungen (`event`, `count`, `after/before`) synchron und deterministisch darauf zugreifen. `start_attempt` beginnt ein neues Log mit `seq = 0` und setzt den RNG-Seed neu.
4. **Archiv getrennt vom Snapshot:** Die von `step` zurückgegebenen Events speichert die App append-only pro Log (`PersistenceAdapter.appendEvents`), damit Logs früherer Versuche `start_attempt` und spätere Checkpoint-Rücksprünge überleben. Reihenfolge: erst Snapshot, dann Events; scheitert der Snapshot, werden keine Events geschrieben (Archiv nie vor dem Snapshot). Nicht geschriebene Events bleiben im Rückstau und werden nachgeholt; beim Laden wird das Archiv aus dem Snapshot-Log ergänzt.
5. **Deterministische Event-IDs:** `id = "<attemptId | sessionId>:<seq>"` statt ULID. Die ID ist ab M6 der Idempotenz-Schlüssel für den Upload.
6. **Anforderung an die View:** `sessionId` (bei `createInitialState`) und `attemptId` (bei `start_attempt`) sind **UUIDs, die die View erzeugt** (`crypto.randomUUID()`). Der Core prüft das Format und lehnt Wiederverwendung der laufenden IDs ab. Nur so bleiben Event-IDs über Lernende und Geräte hinweg eindeutig. Ebenso liefert die View den Seed. Nicht-Determinismus gelangt nur über Command-Daten in den Core.
7. **Tick:** zählt angenommene Commands. Ein angenommener Command muss mindestens ein Event erzeugen. `command.rejected` wird geloggt, ändert sonst nichts und erhöht den Tick **nicht**.
8. **Abgeleitete Fakten:** `player.room`, `player.inputMode`, `finding.<id>` werden aus dem strukturierten State gelesen, nicht doppelt im Faktenspeicher geführt. `set` auf reservierte Präfixe (`player.`, `finding.`, `clock.`, `rng.`, `attempt.`, `meta.`) ist ein Content-Fehler.
9. **Unbekannte Checks und Effekte werfen** (`ContentError`) statt still `false` bzw. nichts zu tun – ein vertipptes Gate darf nicht unbemerkt nie auslösen.
10. **`after`/`before` in strenger Lesart:** «X before Y» = ein X liegt vor dem *ersten* Y, und Y ist eingetreten; «X after Y» = ein X liegt nach dem ersten Y. Fehlt Y, ist die Bedingung falsch.

## Konsequenzen

- (+) Belegpflicht gilt per Konstruktion; der Test erkennt jeden Verstoss.
- (+) Snapshot und Replay sind gleichwertig; Bugreport = Seed + Command-Log.
- (+) Neue Module (Quest, Inventar, Simulation) ändern State nur über eigene Event-Typen mit Applier – die Grenze bleibt dieselbe.
- (−) Jede neue Zustandsart braucht einen Event-Typ und einen Applier. Gewollt, aber mehr Code als direkte Zuweisung.
- (−) Der Log wird bei jedem Event kopiert (O(n) pro Event). Bei einigen hundert Events pro Versuch unkritisch; bei Bedarf strukturelles Teilen nachrüsten.
- (−) Das Archiv in localStorage wächst mit jedem Versuch (Grenze ca. 5 MB). Ab M6 übernimmt die API; bis dahin beobachten.

## Alternativen

- **Direkte Mutation plus manuelles Event:** einfacher zu schreiben, Belegpflicht aber nicht durchsetzbar. Verworfen.
- **Reines Event-Sourcing ohne Snapshot (State nur aus Log):** Laden würde mit der Spielzeit langsamer, Checkpoints komplizierter. Verworfen; Snapshot plus Archiv genügt.
- **ULID als Event-ID:** braucht Zeit und Zufall im Core, bricht Determinismus. Verworfen.
