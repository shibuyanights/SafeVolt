# Progress

Laufendes Protokoll. Nach jedem Arbeitspaket aktualisieren: Status, Datum, Abweichungen, nächster Schritt.

## Stand

**Phase:** M2 Mission 01 spielbar – in Arbeit. WP-06 fertig (eingeschränkt, siehe T13). WP-01 offen. **Entscheid 2026-12-07:** Die Welt wird Low-Poly-3D mit Cel-Shading (Three.js) statt 2D-Pixel-Art (ADR-0015, ADR-0016); Umbau in WP-19 bis WP-23.
**Nächster Schritt:** WP-21 (Figuren, NPCs und Qualitätsstufen). WP-19 und WP-20 umgesetzt; offen sind die Durchsicht der Tür-Screenshots (T16) und das Öffnen/Speichern der Maps in Tiled (T5), beide beim Auftraggeber. Reihenfolge danach: WP-22 → WP-05 → WP-08 → WP-07 → WP-09 → WP-10 → WP-23 → Playtest M3. Parallel WP-01 anstossen (D1, D2); Referenzgerät festlegen (T4) – spätestens für WP-21 nötig.

## Meilensteine

| # | Meilenstein | Status |
|---|---|---|
| M0 | Fundament | in Arbeit (WP-00 fertig, WP-01 offen) |
| M1 | Walking Skeleton | erreicht (fps-Messung T4 offen) |
| M2 | Mission 01 spielbar | in Arbeit (WP-06 umgesetzt; Umbau 3D: WP-19 und WP-20 umgesetzt, WP-21–22 offen) |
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
| 03 | Welt und Rendering (2D) | fertig, **ersetzt durch WP-19** | 2026-12-04 |
| 04 | Interaktion und Nahansicht | fertig | 2026-12-04 |
| 05 | Dialogue Engine | offen | |
| 06 | Content-Pipeline | fertig (eingeschränkt, T13) | 2026-12-07 |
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
| 19 | 3D-Welt: Ansicht, Kamera, Kollision, Raumwechsel | fertig bis auf Tür-Durchsicht (T16) | 2026-12-07 |
| 20 | Modelle und Kartenkonvention 3D | fertig bis auf Tiled-Speichern (T5) | 2026-12-07 |
| 21 | Figuren, NPCs und Qualitätsstufen | offen (nächstes) | |
| 22 | Nahansichten aus 3D-Modellen | offen | |
| 23 | Oberflächenstil | offen | |

## Offene Entscheidungen (brauchen den Auftraggeber)

| # | Frage | Bis | Vorschlag |
|---|---|---|---|
| D1 | Darf das Lehrmittel als fachliche Grundlage genutzt und genannt werden? Kontakt zum Verlag? | M0 | früh anfragen; Spiel übernimmt keine Texte/Bilder |
| D2 | Wer übernimmt die Fachvalidierung (V1–V11)? | M0 | eine Fachlehrperson Elektro + eine Person aus einem Lehrbetrieb |
| D3 | Zielberuf und Lehrjahr? Mapping auf alten oder neuen Bildungsplan? | M2 | beides führen, neuer Bildungsplan massgebend für Lehrbeginn ab 2026 |
| D4 | Was darf die Spielfigur in Mission 03 selbst ausführen (V3)? | vor WP-13 | Freischalten unter Aufsicht nach ausdrücklicher Berechtigung; fachlich bestätigen lassen |
| D5 | Wer gestaltet? Budget? | M2 | seit ADR-0016 überwiegend Auswahl und Umfärben von CC0-Modellen plus `parts`-Requisiten; Aufwand nach WP-21 neu schätzen, siehe `ASSET_STRATEGY.md` §5 |
| D6 | Repository öffentlich oder privat? | vor erstem Asset-Kauf | privat bis Pilot |
| D7 | Hosting und Datenschutz: Schulserver? Wer ist verantwortlich? | vor M6 | Hosting an der Schule, Abstimmung mit Schulleitung |
| D8 | Playtest-Zugang: welche Klasse, wann? | M2 | Termin für M3 früh fixieren |

## Offene technische Punkte

| # | Punkt | Bis |
|---|---|---|
| T1 | Debug-Zugang (`window.safevolt`, `?debug`) für den Pilot-Build abschalten: `VITE_ENABLE_DEBUG=false` setzen und prüfen. | M7 |
| T2 | Grösse des Event-Archivs in localStorage beobachten (ca. 5 MB Grenze); ab M6 übernimmt die API. | M6 |
| T3 | Spielstand beim Laden nur auf Hülle und Versionen geprüft; vollständige Zod-Validierung des States mit den Schemas aus WP-06. | WP-06 |
| T4 | Referenzgerät festlegen (Auftraggeber) und dort messen: mindestens 30 fps auf der Qualitätsstufe «leicht» (Akzeptanzkriterium WP-21; ersetzt das 60-fps-Kriterium aus WP-03). | WP-21 |
| T5 | Maps einmal in Tiled öffnen und speichern. Seit WP-20 per Skript auf die 3D-Konvention umgestellt (`tools/maps/migrate-decor.ts`) und von `content:check` geprüft; das Speichern in Tiled steht aus (WP-20-Kriterium «Maps»). | Auftraggeber |
| T6 | Verriegelte Tür ist nur sichtbar verriegelt; ob sie passierbar ist, entscheidet künftig der Core (Interaktion/Content). | WP-04/07 |
| T9 | Melden (`report`) hat nur den Core-Command; Oberfläche kommt mit den NPCs. | WP-05 |
| T10 | Varianten werden heute nur per Debug-Command gesetzt; die Seed-Belegung kommt mit dem Missions-Setup (`object.variant_set`). | WP-07 |
| T13 | Schemas und Prüfregeln für Missionen, Dialoge, NPCs, Items, Gefahren (inkl. Tiled-`slot`), Installationen, Evidenzregeln, dynamische Ereignisse mit dem jeweiligen Arbeitspaket ergänzen; `--release` auf von Missionen referenzierte Dateien einschränken. | WP-05/07/08/09/11/12/14 |
| T14 | Laufzeit der E2E-Suite in CI (Stufe «leicht», kleine Auflösung) nach WP-19 hier festhalten und beobachten. Lokal (M1 Max, 2 Worker): 21 Tests in 30 s. **CI (GitHub Actions, ubuntu-latest, 2 Worker): 21 Tests in 34,9 s, Schritt `pnpm e2e` inkl. Build 36 s, Job gesamt 66 s** (Lauf `9a05e3e`). Ein früherer Lauf (`e5095ba`) brauchte 46,4 s und hatte einen unzuverlässigen Lauftest (bei Wiederholung grün); daraufhin Tastenwiederholung und Diagnose in den E2E-Hilfen, Bericht-Upload auch bei «flaky». Nach WP-20 (Modelle): **21 Tests in 58,2 s** (Lauf `b6077a4`, ohne Wiederholung) – mehr Geometrie und das Laden der GLB-Dateien in Software-Rendering. Weiter beobachten; WP-21 (zusammengeführte Geometrie, Kompression) sollte es senken. | WP-19 |
| T16 | Tür-Screenshots (`docs/screenshots/wp-19/`) vom Auftraggeber durchsehen lassen; danach WP-19-Kriterium «Türen erkennbar» abhaken. | WP-19 |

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
| 2026-12-04 | **WP-04** umgesetzt: Objekttypen als YAML (`content/objects/`, Vite-Plugin + kleine handgeschriebene Prüfung), UI-Texte in `content/texts/de.yaml`. Core: `objects` (Wahrheit `variant` / Wissen `inspected`), `player.view` statt `inputMode`, Commands `open_verbs`, `open_journal`, `close_view`, `inspect`, `operate`, `fix`, `tag`, `report`, Abfrage `availableVerbs`, Platzhalter `{ref}`, Auswertungskontexte knowledge/truth mit `object.actual` nur für truth (ADR-0013). View: Fokus mit dezentem Umriss und Taste E, Verb-Menü, Nahansicht mit freiem Prüf-Cursor (DOM, ADR-0002-Nachtrag), Journal (Taste J). Beispielobjekt Leiter (Lager). 175 Core-, 94 App-, 4 Tooling-Unit-Tests; 18 E2E-Tests grün (Interaktion 5× wiederholt stabil). |
| 2026-12-04 | Entscheide und Abweichungen WP-04: (1) Minimaler YAML-Lader schon jetzt (für Kriterium 1); Schemas bleiben WP-06 (T8). (2) Nahansicht im DOM statt Phaser-Scene (ADR-0002). (3) Zwei Auswertungskontexte nach Vorgabe des Auftraggebers; Ablehnung beim Laden getestet. (4) Freier Cursor mit Abdeckungsregel ≥ 75 % und Antwort auch im Gutzustand. (5) `report` nur im Core (T9). (6) `SAVE_VERSION` 3. (7) Gefunden und behoben: schneller Tipp auf E ging in Phaser verloren (Keydown und Keyup im selben Frame); Bestätigen mit E im Menü öffnete das Menü erneut (Phaser meldet Tasten teils synchron, teils verzögert) – Schutz über Zeitstempel und aktiven Weltmodus. (8) Darstellungsregeln können neben `flag` eine `when`-Bedingung haben (Voraussetzung für die Kontextprüfung). (9) Ein `pnpm dev` des Auftraggebers lief parallel; Tests liefen gegen den eigenen Preview-Server. (10) E2E: Playwright auf 2 Worker und 60 s pro Test begrenzt, Lauf-Hilfsfunktion korrigiert Überschiessen – die Echtzeit-Lauftests scheiterten bei Speicherknappheit des Entwicklungsrechners (Swap, Load > 30); unter normaler Last 36/36 bei doppelter Wiederholung. |
| 2026-12-06 | WP-04 Kriterium 1 belegt: Kabelrolle als zweites untersuchbares Objekt in Commit `98f67b0` – nur YAML, Bilder, Tiled-Objekt und Lizenzeintrag, keine Code-Änderung; im Browser geprüft (Nahansicht, Befund). |
| 2026-12-07 | **WP-06** umgesetzt (eingeschränkt nach Vorgabe): `packages/schema` mit Zod-Schemas für Objekttypen, Texte, Räume, Lernziele, Kompetenzen, Fehlvorstellungen, `Condition`/`Effect` (gegen die Core-Typen annotiert) und Tiled-Konvention; `tools/content` als gemeinsamer Prüfkern für `pnpm content:check` (Fehlercodes, Datei:Zeile:Spalte, Vorschläge bei Tippfehlern, Referenzen inkl. Tiled-`ref`, Kontext knowledge, Abdeckung, Curriculum, Stil, `--release`), `content:build` (Bundle mit Hash als `contentVersion`) und `content:schemas` (JSON-Schemas für VS Code). Spiel lädt das Bundle über `virtual:safevolt-content` (Hot-Reload, Fehler im Vite-Overlay); handgeschriebene Prüfung aus WP-04 entfernt (T8), Raumliste nach `content/rooms.yaml` (T7). Curriculum als Content (`content/curriculum/`). CI prüft Content und Aktualität der Editor-Schemas. 23 Fixture-Fehlerfälle; 316 Unit-Tests, 18 E2E-Tests grün. |
| 2026-12-07 | Entscheide und Abweichungen WP-06: (1) Schemas nur für bestehenden Content (T13). (2) `--release` bis WP-07 für alle Dateien mit `validation`. (3) Dev-Modus: Spielstand anderer Content-Version wird angeglichen (`adaptSaveToContent`) mit Konsolenwarnung, Produktions-Build verwirft (Vorgabe Auftraggeber; Tests für beide Fälle). (4) Statusbegriffe `assessed`/`partial`/`not_assessable` auch in CURRICULUM_MAPPING §4, ASSESSMENT_ENGINE §7 und TESTING_STRATEGY §3. (5) `core`, `schema`, `tools/content` laufen direkt unter Node (Type Stripping, `.ts`-Importe, `erasableSyntaxOnly`) – Vites `runner`-Config-Loader war veraltet und warnte beim Start; `tsx` dadurch wieder entfernt (ADR-0014). (6) Das Spielbundle enthält kein Zod (Tiled-Konstanten über `@safevolt/schema/tiled`). (7) `devContent.ts` → `worldConfig.ts` (nur noch Darstellungseinstellungen). (8) Beim Testen gefunden und behoben: ein fehlerhafter Objekttyp erzeugte in der Map-Prüfung einen verwirrenden Folgefehler «unbekannter Objekttyp». |
| 2026-12-07 | WP-06: Editor-Unterstützung in VS Code vom Auftraggeber geprüft (T11), `content:check` in CI grün (T12); Kriterien 3 und 4 abgehakt. |
| 2026-12-07 | Spike `spike/3d-view` (Wegwerfcode, nicht gemergt, Branch bleibt als Referenz): Lager als Low-Poly-3D mit Cel-Shading in Three.js, Core unverändert, Leiter-Interaktion funktioniert. Auswertung mit Messwerten und Vergleichsbildern in `docs/spikes/3d-view.md` auf dem Branch. Ergebnis: optisch deutlicher Gewinn; Hauptrisiko Leistung auf schwacher Grafik (Software-Rendering 21–45 fps, 2D 60 fps). |
| 2026-12-07 | **Entscheid Darstellung:** Low-Poly-3D mit Cel-Shading (Three.js) statt 2D-Pixel-Art (Phaser). ADR-0015 ersetzt ADR-0002, ADR-0016 ersetzt ADR-0008. Vorgaben: Kamera fest, orthografisch, nur geneigt; Bewegung, Türhilfe und Fokus entlang der Kartenachsen; Kollision als reine Funktion; keine Umrisslinien; Qualitätsstufen «voll»/«leicht» mit automatischer Wahl; Fokus durch Aufhellen; Tiled bleibt Kartenquelle mit 3D-Konvention; Modelle nur CC0 mit Prüfung pro Modell, eigene Requisiten als `parts`-YAML; Nahansichten aus denselben Modellen. Planung: WP-19 (ersetzt WP-03) bis WP-23; CLAUDE.md, ASSET_STRATEGY, TECHNICAL_ARCHITECTURE §4, ROADMAP, WP-12, WP-17, README und VISION nachgeführt (Non-Goal präzisiert: keine freie Kamera, keine offene 3D-Welt). |
| 2026-12-07 | T15 erledigt: TESTING_STRATEGY §8 (≥ 30 fps auf «leicht» am Referenzgerät), GAME_DESIGN §3.1 (Nahansicht aus 3D-Modellen) und §6 (Oberflächenstil gemäss WP-23) nachgeführt; Mechanik unverändert. Abhängigkeiten in den Paketdateien: WP-05 hängt von WP-21 ab, WP-08 von WP-22. WP-08 setzte Nahansicht-Bilder voraus und ist angepasst; WP-05 und WP-10 enthielten keine Phaser-, Scene- oder Pixel-Annahmen (WP-05 zusätzlich: NPC-Dateien aus WP-21, Ansprechen per Fokus und E). |
| 2026-12-07 | Suche nach «2D», «top-down», «Kachelwelt», «Pixel», «Phaser» in `docs/` und `CLAUDE.md`: GAME_DESIGN §1 (Perspektive) angepasst; ADR-0001, ADR-0010 und ADR-0013 mit einem Nachtrag zur 3D-Ansicht versehen (Entscheide unverändert); WP-19 um die Umstellung der Lint-Sperre von `phaser` auf `three` ergänzt. Belassen: abgeschlossene Pakete (WP-00, WP-03), Meilenstein M0 in der ROADMAP (erreichter Stand), Protokoll, als «ersetzt» markierte ADRs, «Map-Pixel» als Koordinateneinheit. |
| 2026-12-07 | **WP-19** umgesetzt: Three.js-Weltansicht (`apps/game/src/world3d/`) ersetzt Phaser (entfernt, auch aus dem Bundle). Feste Orthokamera, nur geneigt (50°); Bildausschnitt pro Raum. Reine, getestete Funktionen in `apps/game/src/world/`: Kollision (Fuss-Hitbox 10 × 6 px, Teilschritte, Property-Test), Raumhülle nach Wandregel (dünne Wandscheiben, Südwände abgeschnitten), Türen (Raumwechsel und Rückweisung), Bildausschnitt, Tastenzustand, Qualitätsstufe. Toon-Material, warme Palette, Tageszeit als Lichtfarbe, Fokus durch Aufhellen. Objekte und Möbel als Platzhalter-Blöcke bis WP-20. Ergänzungen des Auftraggebers umgesetzt: Meldung ohne WebGL, Freigabe beim Raumwechsel (E2E 20 Wechsel, Gegenprobe), Tasten-Reset bei Fokusverlust. 380 Unit-Tests, 21 E2E-Tests grün (lokal, Stufe «leicht», 640 × 360). Bundle 809 KB JS (221 KB gzip) statt ca. 1,6 MB mit Phaser. |
| 2026-12-07 | Entscheide und Abweichungen WP-19: (1) Türen in Ost-/Westwänden stehen offen (Türblatt ausserhalb quer zur Wand): Bei nur geneigter Kamera verdeckt das höhere Wandstück südlich der Tür jede Lücke; erst so ist die Tür sichtbar. Südtüren als Stummel; alle Türen ausserhalb der Nordwand mit Schwelle und Matte (Vorgabe). (2) Der Kartenleser liefert die Kachel-Raster (`RoomMap.tiles`) statt rohes Tiled-JSON und prüft 16-px-Kacheln. (3) Rückweisung durch den Core nur als Unit-Test prüfbar (gültiger Content löst sie nie aus). (4) Neuer UI-Text `ui.webgl_unavailable`. (5) Neue ESLint-Sperre für `apps/game/src/world/**` (kein Three.js, React, DOM). (6) Wandhöhe 2,2, Türhöhe 1,8 Einheiten; Sonne steiler, damit Seitenwände keinen breiten Schatten in den Raum werfen. (7) Die Darstellung des Schlosses an der verriegelten Tür ist nur in der Probe sichtbar, im Bild ab WP-20. |
| 2026-12-07 | WP-19 in CI: erster Lauf scheiterte in der Nahansicht – der Test bewegte die Lupe zeitgesteuert, und in CI rendert die 3D-Welt dahinter in Software mit tiefer Bildrate (Lupe bremst bei < 20 fps); Test jetzt positionsgesteuert. Zweiter Lauf grün mit einem unzuverlässigen Lauftest (Figur kam 10 s nicht durch die Lagertür, ohne Trace; lokal unter Last nicht nachstellbar); Verdacht Tasten-Reset durch `blur` bei Playwright ohne Tastenwiederholung – Hilfen wiederholen Tasten jetzt wie eine echte Tastatur, die Probe meldet Tasten-Resets, Zeitüberschreitungen geben den Weltzustand aus, CI lädt den Bericht auch bei «flaky» hoch. Dritter Lauf grün ohne Wiederholung, 21 Tests in 34,9 s (T14). |
| 2026-12-07 | **Kamerawinkel 40°** statt 50° (Auftraggeber, nach Vergleich 50°/40°/32° im Lager: `docs/screenshots/wp-20/camera.png`, Messwerte in WP-20). Als Konstante `CAMERA_PITCH_DEG` in `worldConfig.ts`. Neue feste Level-Design-Regel «hohe Möbel nur an die Nordwand» (Prüfung in WP-20). Ticket «verdeckende Möbel ausblenden» dokumentiert, niedrige Priorität. WP-19-Tür-Screenshots mit 40° neu aufgenommen (T16). |
| 2026-12-07 | **WP-20** umgesetzt (vier Abschnitte, je ein grüner Commit, dazu ein Nachweis-Commit nur in `assets/`): Palette `assets/models/palette.yaml` (einzige Farbquelle, Signalfarben markiert) und Modellkatalog `assets/models/catalog.yaml` (Kenney-Möbel CC0 über Poly Pizza, Lizenz pro Modell geprüft; eigene Requisiten Leiter, Kabelrolle, Türbeschläge, Kartons als `parts`); `content:check` prüft CC0 und `LICENSES.md`, Animationen, Material → Palette, `parts`-Tiefe und -Grösse, Signalfarben pro Teil, Modelldateien ohne Katalogeintrag; GLB-Leser für Höhen; `pnpm models:prepare` (gltf-transform) entfernt nicht katalogisierte Animationen. Kartenkonvention 3D: Layer `decor` entfällt, Möbel als Objekte mit `model`/`rotation`/`elevation`, Kollision unter jedem Möbel, Regel «hohe Möbel nur an die Nordwand» als Fehler; Maps per idempotentem Skript migriert. Objekttypen mit `world.model` und `show`/`hide` von Teilen; Modellfabrik in der Ansicht (glTF einmal geladen, `parts` pro Raum, alles über den Raum-Allokator freigegeben); Vorhängeschloss und Anhänger in Signalfarben. Platzhalter-Sprites `objects.png`, `player.png` entfernt. 433 Unit-Tests, 21 E2E-Tests grün. |
| 2026-12-07 | Entscheide und Abweichungen WP-20: (1) «Möbel ohne Kollision» ist ein Fehler, keine Warnung (keine Warnungsstufe in `content:check`). (2) Neue Möbel-Property `elevation`. (3) Die Regel «hohe Möbel» griff bei der Migration: Bildschirm auf dem Pult = 1,50 > Figur 1,45 → Pult an die Nordwand statt Regel lockern. (4) Das Migrationsskript gibt zuerst die Kollision der alten `decor`-Kacheln frei (sonst unsichtbare Hindernisse). (5) Zwei Commits in Abschnitt 4 (Nachweis nur `assets/` + Abschluss), weil das Kriterium einen reinen `assets/`-Commit verlangt. (6) Raumhülle nimmt ihre Farben ebenfalls aus der Palette. (7) Lücke gefunden und geschlossen: Modelldateien ohne Katalogeintrag wurden nicht erkannt. |
| 2026-12-07 | WP-20 in CI grün, aber mit einem unzuverlässigen Lauftest (Türkante: Figur lief bei langsamer CI über x = 118 hinaus). Ursache in den E2E-Hilfen aus WP-19: `holdUntil` fragte nur alle 50 ms ab. Jetzt wieder bildgenau (`waitForFunction`) mit Tastenwiederholung zwischen den Wartefenstern; der Türkanten-Test stellt die Figur per `walkTo` genau auf x = 114. Lokal 5 × wiederholt unter Last mit Software-Rendering grün. |
