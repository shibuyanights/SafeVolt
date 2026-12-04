# ADR-0001: Headless Core als deterministischer Reducer

**Status:** vorgeschlagen · **Datum:** 2026-12-04

## Kontext

Der Auftrag verlangt eine erweiterbare Engine, deklarative Missionen, handlungsbasiertes Assessment und Wiederverwendung für andere Fächer. Gleichzeitig soll früh ein Prototyp stehen, und das Projekt wird von einer Person mit KI-Unterstützung gebaut. Spiellogik in Phaser-Scenes ist schwer testbar und koppelt Fachlogik an Rendering.

## Entscheid

Alle spielrelevante Logik liegt in `packages/core` als reine Funktion
`step(state, command, content) → { state, events }`.
Kein Import von Phaser, React oder DOM. Zufall nur über einen Seed-RNG im State, keine Echtzeit. Phaser und React sind Views, die Commands senden und State darstellen.

Kontinuierliches (Position pro Frame, Kollision, Animation) bleibt in Phaser und erreicht den Core nur als diskrete Commands (`enter_room`, `inspect`, `use` …).

## Konsequenzen

- (+) Missionen sind headless durchspielbar → Golden-Path- und Fehlerpfad-Tests in Millisekunden.
- (+) Reproduzierbarkeit: Seed + Command-Log = exakter Spielverlauf.
- (+) Assessment und Analytics lesen einen einzigen Event-Strom.
- (+) Engine-Wechsel oder Themenwechsel betreffen den Core nicht.
- (−) Disziplin nötig: jede «schnelle» Logik in einer Scene verletzt die Grenze. Absicherung über ESLint-Regel (`no-restricted-imports` in `packages/core`) und Review.
- (−) Zwei Zustandswelten (Phaser-Objekte, Core-State) müssen synchron bleiben. Lösung: Phaser-Objekte lesen ihren Zustand bei jedem State-Wechsel neu aus dem Core.
- (−) Echtzeit-Mechaniken (Geschicklichkeit, Timer) sind unbequem. Für dieses Spiel gewollt.

## Alternativen

- **Logik in Phaser-Scenes:** schnellster Start, aber nicht testbar und nicht wiederverwendbar. Verworfen.
- **ECS (bitECS o. Ä.):** löst ein Performance-Problem, das ein Spiel mit < 200 Entitäten nicht hat. Verworfen.
- **State-Library (Redux, XState):** Der Reducer ist klein genug für eine eigene Implementierung; XState für Quests würde Missionen an ein Bibliotheksformat binden. Verworfen, neu bewerten falls Statecharts nötig werden.
