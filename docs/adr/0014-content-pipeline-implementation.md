# ADR-0014: Umsetzung der Content-Pipeline

**Status:** vorgeschlagen · **Datum:** 2026-12-07

## Kontext

ADR-0004 legt YAML, Zod und ein versioniertes JSON-Bundle fest. Offen war, wie Prüfung, Build und Spiel zusammenhängen, ohne dass Regeln doppelt existieren (in WP-04 gab es eine handgeschriebene Prüfung in der App), und wie Werkzeuge in einem TypeScript-Monorepo ohne eigenen Build-Schritt ausgeführt werden.

## Entscheid

1. **Ein Prüfkern** (`tools/content`, `checkContent`) für drei Wege: `pnpm content:check` (CI, ohne `--release`), `pnpm content:build` (`content/dist/content.<hash>.json`) und das Spiel. Das Spiel bindet das Bundle über das Vite-Plugin `virtual:safevolt-content` ein; derselbe Kern baut es beim Build und im Dev-Modus. Content-Fehler stoppen den Build bzw. erscheinen im Vite-Fehler-Overlay, Änderungen unter `content/` und `assets/` laden das Spiel neu.
2. **Schemas** in `packages/schema` sind an die Core-Typen annotiert (`z.ZodType<Condition>` ohne Cast): Driften Schema und Engine auseinander, kompiliert das Paket nicht. Optionale Felder mit `exactOptional()` (passend zu `exactOptionalPropertyTypes`).
3. **Regeln mit stabilem Fehlercode** (`E_SCHEMA`, `E_UNKNOWN_REF`, `E_SCOPE`, `E_COVERAGE` …) und Ort `Datei:Zeile:Spalte`; unbekannte IDs mit Vorschlag («meinten Sie …?»). Jeder Code hat einen Fixture-Fall in `tools/content/fixtures/cases/`.
4. **Content-Version = Hash** des Bundles. Produktions-Build: Spielstände anderer Content-Versionen werden verworfen. Dev-Modus: angeglichen (`adaptSaveToContent`) mit Konsolenwarnung – ausserhalb des Event-Logs und nur für die Entwicklung.
5. **Workspace-Pakete laufen direkt unter Node** (Type Stripping, Node ≥ 22.18): `core`, `schema` und `tools/content` importieren relativ mit `.ts`-Endung und nutzen nur löschbare TypeScript-Syntax (`erasableSyntaxOnly`). So laden Vite- und Vitest-Konfiguration den Prüfkern ohne veralteten Config-Loader, und die CLI braucht weder Build-Schritt noch `tsx`.
6. **Editor-Unterstützung** über generierte JSON-Schemas (`content/schemas/`, eingecheckt, CI prüft Aktualität) und `.vscode/settings.json` (Red-Hat-YAML-Erweiterung). Strukturregeln im Editor, übergreifende Regeln (Referenzen, Abdeckung, Kontext) nur in `content:check`.
7. **`--release`** verlangt bis WP-07 `approved` für jede Datei mit `validation`; mit Missionen wird es auf deren Referenzen eingeschränkt.

## Konsequenzen

- (+) Eine Regel existiert genau einmal; App und CI können nicht unterschiedlich urteilen.
- (+) Das Spielbundle enthält kein Zod; validiert wird zur Build-Zeit.
- (+) Keine Build-Schritte zwischen Workspace-Paketen, auch nicht für Werkzeuge.
- (−) `.ts`-Endungen und `erasableSyntaxOnly` sind eine Konvention für drei Pakete (der Typcheck erzwingt sie).
- (−) Im Dev-Modus kann ein angeglichener Spielstand Zustände enthalten, die ein frisches Spiel so nicht hätte. Für Entwicklung akzeptiert; Produktion verwirft.

## Alternativen

- **`tsx` bzw. Vites `runner`-Config-Loader:** funktionierte, der `runner`-Loader ist aber veraltet (Warnung beim Start, Entfall in Vite 9). Verworfen zugunsten von Node Type Stripping.
- **Werkzeuge vorkompilieren:** zusätzlicher Build-Schritt und veraltete Artefakte möglich. Verworfen.
- **Laufzeitvalidierung im Spiel mit Zod:** grösseres Bundle, Fehler erst beim Spielen. Verworfen.
