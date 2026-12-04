# WP-00 – Repo, Tooling, CI

**Meilenstein:** M0 · **Abhängigkeiten:** keine

## Ziel
Ein Monorepo, in dem `pnpm dev` eine leere Phaser-Scene zeigt und CI jeden Commit prüft.

## Umfang
- pnpm-Workspace: `apps/game`, `apps/dashboard` (leer), `packages/core`, `packages/schema`, `content/`, `assets/`, `tools/`, `docs/`.
- TypeScript strict, ESLint (inkl. `no-restricted-imports`: `packages/core` darf weder `phaser`, `react` noch DOM-Typen importieren), Prettier.
- Vite-Setup für `apps/game` mit Phaser 4 und React 19 Overlay-Root.
- Vitest in `packages/core`; Playwright-Grundgerüst mit einem Smoke-Test.
- CI (GitHub Actions oder schuleigenes GitLab): lint, typecheck, test, build.
- `assets/LICENSES.md` (leer mit Tabellenkopf), `.editorconfig`, `.gitattributes`.

## Nicht im Umfang
Backend, Docker, Content-Schemas.

## Akzeptanzkriterien
- [x] `pnpm install && pnpm dev` startet ohne Warnungen; Canvas und DOM-Overlay sichtbar.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` laufen lokal und in CI.
  *Lokal erfüllt (2026-12-04). CI-Workflow liegt in `.github/workflows/ci.yml`, ist aber noch nie gelaufen: Das Repo hat noch keinen Remote. Abhaken nach dem ersten grünen Lauf.*
- [x] Ein absichtlicher `import Phaser` in `packages/core` lässt den Lint scheitern. *(dauerhaft geprüft durch `tools/lint/core-boundary.test.ts`)*
- [x] Build-Output ist ein statischer Ordner, per Doppelklick-Server (`pnpm preview`) lauffähig. *(`apps/game/dist`; Playwright-Smoke läuft gegen `pnpm preview`)*

## Tests
- Vitest-Dummytest im Core.
- Playwright: Seite lädt, Canvas-Element existiert.
