# ADR-0010: Monorepo-Tooling und CI

**Status:** vorgeschlagen · **Datum:** 2026-12-04

## Kontext

WP-00 legt Workspace, Typprüfung, Lint, Tests und CI fest. Das Projekt wird von einer Person gebaut; Werkzeuge sollen wenig Pflege brauchen. Die Core-Grenze (ADR-0001) und die Determinismus-Regel (kein `Math.random()`, kein `Date.now()` im Core) sollen maschinell und nicht nur im Review geprüft werden.

## Entscheid

1. **pnpm-Workspace ohne Build-Orchestrator** (kein Turborepo/Nx). Root-Skripte rufen `pnpm -r` bzw. `pnpm --filter` auf. Pakete `core` und `schema` werden als TypeScript-Quelle konsumiert (kein eigener Build-Schritt); Vite übersetzt sie im Spiel mit.
2. **Versionen:** Node 26 (`.nvmrc`, `engines`), pnpm über das Feld `packageManager` fixiert. **TypeScript 6.0**, nicht 7: `typescript-eslint` unterstützt derzeit nur `< 6.1`. Neu bewerten, sobald `typescript-eslint` TypeScript 7 unterstützt.
3. **Core-Grenze doppelt abgesichert:**
   - ESLint für `packages/core/**`: `no-restricted-imports` (`phaser`, `react`, `react-dom` inkl. Unterpfade, `node:*`), `no-restricted-properties` (`Math.random`, `Date.now`), `no-restricted-syntax` (`new Date()` ohne Argument).
   - `packages/core/tsconfig.json` ohne `DOM`-Lib und mit `types: []`: `window`, `document`, `process`, `setTimeout` existieren dort nicht. Tests haben eine eigene `test/tsconfig.json`, weil Vitest Node-Typen mitbringt.
   - `tools/lint/core-boundary.test.ts` prüft die Regeln selbst, damit sie nicht unbemerkt verschwinden.
4. **Lint mit Typinformation** (`typescript-eslint` `recommendedTypeChecked`, `projectService`), Prettier-Check als Teil von `pnpm lint`. Planungsdokumente in `docs/` sind von Prettier ausgenommen.
5. **CI: GitHub Actions** (`.github/workflows/ci.yml`): Job `check` (lint, typecheck, test, build), danach Job `e2e` (Playwright-Smoke, nur Chromium, gegen den Produktions-Build via `vite preview`).
6. **Statischer Build** mit `base: './'`, damit `apps/game/dist` unter beliebigem Pfad (Schulserver) läuft.
7. pnpm-Berechtigung: Die von `phaser` mitgelieferten KI-Agenten-«Skills» werden nicht installiert (`permissions.phaser.skills: false` in `pnpm-workspace.yaml`).

## Konsequenzen

- (+) Verstösse gegen die Core-Grenze scheitern lokal und in CI, bevor ein Review nötig ist.
- (+) Kein Build-Schritt zwischen Paketen; Änderungen im Core sind im Dev-Server sofort sichtbar.
- (−) Ohne Orchestrator kein Task-Caching; bei der aktuellen Grösse irrelevant.
- (−) TypeScript 6 statt 7: langsamere Typprüfung, bis `typescript-eslint` nachzieht.
- (−) Wechsel auf schuleigenes GitLab (D6/D7) erfordert eine zweite CI-Definition; die Schritte sind reine `pnpm`-Befehle und damit übertragbar.

## Alternativen

- **Turborepo / Nx:** Caching und Task-Graph lohnen sich erst bei vielen Paketen. Verworfen (CLAUDE.md: nichts «auf Vorrat»).
- **TypeScript 7 (nativ) nur für `tsc`, TS 6 für ESLint:** zwei Compiler mit potenziell abweichenden Diagnosen. Verworfen.
- **Nur ESLint für die Core-Grenze:** fängt globale DOM-Zugriffe (`window.…`) nicht zuverlässig ab. Darum zusätzlich die `lib`-Einschränkung.

## Nachtrag 2026-12-07: Core-Grenze nach dem Wechsel auf Three.js (ADR-0015)

Mit WP-19 wird Phaser entfernt. Entscheid 3 gilt dann sinngemäss: Die ESLint-Sperre für `packages/core/**` erfasst `three` (inkl. Unterpfade) statt `phaser`, `tools/lint/core-boundary.test.ts` prüft einen absichtlichen `three`-Import. Dieselbe Sperre gilt für die reinen Funktionen der View (`apps/game/src/world/`). Die pnpm-Berechtigung zu den Phaser-«Skills» (Entscheid 7) entfällt mit der Abhängigkeit.
