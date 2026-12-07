# Technical Architecture

## 1. Kritische Würdigung des vorgeschlagenen Stacks

| Vorschlag | Urteil | Begründung |
|---|---|---|
| Phaser.js | **ersetzt durch Three.js** (2026-12-07, ADR-0015) | Zunächst Phaser 4 (ADR-0002, bis WP-04 umgesetzt). Mit dem Entscheid für Low-Poly-3D (ADR-0016) rendert Three.js die Welt; Kollision ist eine eigene reine Funktion statt Arcade Physics. Godot/Unity weiterhin verworfen (Web-Export schwerer, kein TS-Core-Sharing). |
| TypeScript, Vite | behalten | Strict Mode. Core und Content-Schemas teilen Typen. |
| React | **behalten, aber klar begrenzt** | Für Dashboard und für das UI-Overlay im Spiel (Dialog, Inventar, Journal). Nicht für Spielwelt. Siehe ADR-0002. |
| Tiled | behalten | Räume, Kollision, Objekt-Layer mit IDs, die auf Content verweisen. |
| FastAPI + PostgreSQL | **behalten, aber spät** | Für den Prototyp unnötig. Spiel läuft bis M5 vollständig im Browser (localStorage). Backend ab M6. Siehe ADR-0003. |
| Docker Compose | behalten | Drei Container: `web` (statische Builds via Caddy/nginx), `api`, `db`. |
| JSON oder YAML | **YAML schreiben, JSON ausliefern** | YAML ist für Dialoge/Missionen lesbarer; Build validiert und kompiliert. Siehe ADR-0004. |
| «Modulare Game Engine» mit 14 getrennten Systemen | **reduzieren** | Die Liste ist als Verantwortlichkeiten sinnvoll, als 14 Pakete Overengineering. Es gibt *eine* harte Grenze (Core ↔ View) und innerhalb des Cores Module als Ordner. |

### Wo der Auftrag zu viel will

1. **Engine-Generalität vor dem ersten Spiel.** Eine themenneutrale Engine lässt sich nicht am Reissbrett entwerfen. Regel: Mission 01 wird gegen eine dünne Engine gebaut; alles, was Mission 02/03 zusätzlich brauchen, muss als Daten oder als allgemeines Engine-Feature kommen. Die Wiederverwendbarkeit für Chemie/ICT wird dadurch *geprüft*, nicht behauptet.
2. **Assessment auf Server und Client.** Zwei Implementierungen (TS und Python) derselben Regeln driften. Entscheidung: Assessment läuft nur im TS-Core; der Server speichert Events und Ergebnisse (ADR-0006).
3. **Learning-Analytics-Standard.** Ein vollständiger xAPI-LRS ist für eine Schule Ballast. Eigenes, xAPI-ähnliches Eventformat mit späterem Export.
4. **Progressionssysteme.** Budget, Arbeitsqualität, fünf Karrierestufen: im MVP gestrichen bzw. kosmetisch (siehe `GAME_DESIGN.md` §4).

## 2. Die eine wichtige Entscheidung: Headless Core

```
┌──────────────────────── Browser ────────────────────────┐
│                                                          │
│  apps/game                                               │
│  ┌──────────────┐   Commands    ┌─────────────────────┐  │
│  │ 3D-Ansicht   │──────────────▶│   packages/core     │  │
│  │ (Three.js,   │               │                     │  │
│  │  Input)      │               │                     │  │
│  ├──────────────┤◀──────────────│  State + Reducer    │  │
│  │ React Overlay│  State/Events │  quest · dialogue   │  │
│  │ (HUD, Dialog,│               │  inventory · sim    │  │
│  │  Inventar)   │               │  hazards · events   │  │
│  └──────────────┘               │  assessment · rng   │  │
│                                 └──────────┬──────────┘  │
│                                   Events   │  Snapshots  │
│                              ┌─────────────▼──────────┐  │
│                              │ Persistence Adapter    │  │
│                              │ localStorage │ API     │  │
│                              └─────────────┬──────────┘  │
└────────────────────────────────────────────┼─────────────┘
                                             │ HTTPS (ab M6)
                                   ┌─────────▼─────────┐
                                   │ FastAPI           │──▶ PostgreSQL
                                   └─────────▲─────────┘
                                   ┌─────────┴─────────┐
                                   │ apps/dashboard    │
                                   └───────────────────┘
```

`packages/core` ist reines TypeScript ohne Abhängigkeit zu Three.js, React oder DOM:

```ts
type Step = (state: GameState, cmd: Command, content: Content) =>
  { state: GameState; events: GameEvent[] };
```

Folgen:

- **Testbarkeit:** Eine Mission lässt sich als Liste von Commands in Vitest durchspielen (Golden Path, Fehlerpfade) – ohne Browser. Das ist die wichtigste Qualitätssicherung des Projekts.
- **Determinismus:** Seed-RNG im State → jeder Versuch ist reproduzierbar; Bugreports = Seed + Command-Log.
- **Assessment gratis:** Evidenzregeln lesen denselben Event-Strom, den auch das Dashboard erhält.
- **Themenwechsel:** Ein anderes Fach tauscht Content und Views, nicht den Core.

Was **nicht** im Core liegt: Position der Spielfigur pro Frame, Kollision, Animation, Kamera. Der Core kennt nur diskrete Fakten («Spieler ist in Raum X», «Spieler interagiert mit Objekt Y»). Die View meldet Raumwechsel und Interaktionen als Commands.

## 3. Module im Core

| Modul | Aufgabe | Zuordnung zu den Systemen im Auftrag |
|---|---|---|
| `state` | GameState, Faktenspeicher, Snapshots, Migration | World/Entity Management (logisch) |
| `commands` | Command-Typen, Dispatcher, Validierung | Interaction System |
| `conditions` | Prädikat-DSL über Fakten und Events | – (Querschnitt) |
| `effects` | Effekt-DSL (Fakt setzen, Item geben, Dialog starten …) | – (Querschnitt) |
| `quest` | Missionen, Phasen, Ziele, Gates, Checkpoints | Quest Engine |
| `dialogue` | Knoten, Themen, Bedingungen | Dialogue Engine |
| `inventory` | Koffer, PSA-Slots, Item-Instanzen | Inventory System |
| `hazards` | Slots, Pools, Seed-Belegung | – |
| `sim` | Schaltnetz-Graph, Spannungszustand, Messung | Simulation Engine |
| `events` | Dynamische Ereignisse (Regeln) | Event System |
| `assessment` | Evidenzregeln → Beobachtungen → Kompetenzprofil | Assessment Engine |
| `progression` | Vertrauen, Betriebssicherheit, Karrierestufe, Achievements | Progression System |

Rendering, physisches World-/Entity-Management und Input liegen in `apps/game` (Three.js-Ansicht, Kollision als reine Funktion). Learning Analytics liegt in `services/api` + `apps/dashboard`. Content Definitions in `content/` + `packages/schema`.

## 4. View-Schicht (`apps/game`)

Stand seit dem 3D-Entscheid (ADR-0015, ADR-0016; Umsetzung WP-19 bis WP-23).

- **3D-Weltansicht (Three.js):**
  - **Eine Ansicht für alle Räume;** ein Raum entsteht aus seiner Tiled-Map, der Wechsel läuft über Türobjekte.
  - **Kamera:** fest, orthografisch, nur geneigt, nicht seitlich gedreht. Bildschirmachsen = Kartenachsen; keine Kamerasteuerung.
  - **Licht und Stil:** Toon-Material ohne Umrisslinien, Halbkugel-Licht und gerichtetes Licht; die Tageszeit ist eine Lichtfarbe.
  - **Gezeigter Raum:** immer `state.player.room`. Türen *fragen* den Core nur (`enter_room`).
- **Bewegung, Kollision, Fokus:**
  - Reine Funktionen in `apps/game/src/world/` ohne Three.js- und DOM-Import: `velocityFor`, `cornerAssist`, Kollision gegen die `collision`-Kacheln, `pickFocus`.
  - Die Spielerposition wird in Map-Pixeln geführt (Fuss-Hitbox 10 × 6 px); die Ansicht stellt sie nur dar.
  - Das fokussierte Objekt wird aufgehellt.
- **Tiled-Konvention (3D):**
  - Layer `ground`, `walls`, `collision`, Objekt-Layer `entities`.
  - Wände entstehen nach der Wandregel aus `walls`: dünne Scheiben an Kanten zum Boden; Wände auf der Kameraseite sind abgeschnitten, Türen darin haben Schwelle und Bodenmarkierung.
  - Objekte im Layer `entities`:
    - Möbel als Objekte mit `model` und `rotation`;
    - Weltobjekte mit `ref` (Content-ID) oder `slot` (Gefahren-Slot-ID);
    - NPC-Standorte mit `npc`.
  - Die Karte enthält keine Logik. Details: `assets/maps/README.md`.
- **Modelle:**
  - Katalog `assets/models/catalog.yaml` mit glTF-Einträgen (nur CC0, umgefärbt über eine Material→Palette-Zuordnung, nur benötigte Animationen) und `parts`-Einträgen (eigene Requisiten aus wenigen Grundkörpern).
  - Zustände schalten benannte Teile ein oder aus; Defekte sind nur in der Nahansicht sichtbar (Kontext knowledge, ADR-0013).
- **Qualitätsstufen:**
  - «voll» mit echten Schatten, «leicht» mit weichem Schattenfleck unter Figuren und Möbeln.
  - Automatisch nach gemessener Bildrate gewählt, manuell umstellbar.
  - Eine Ansichtseinstellung: nicht im Core, keine Events.
- **Nahansicht und Anlagenansicht:** eigene 3D-Ansicht desselben Modells im DOM-Overlay mit fester Kamera, freiem Prüf-Cursor und Raycast auf Modellteile (WP-22, WP-12). Die Welt läuft dahinter weiter.
- **Bridge:** Ein dünner Store (`useSyncExternalStore`) macht den Core-State für React lesbar. React und die 3D-Ansicht sprechen nie direkt miteinander, nur über Commands/State.
- **UI-Overlay in React/DOM:** Dialog, Inventar, Journal, HUD, Nahansicht-Rahmen.
  - Begründung: viel deutscher Text, Umlaute, Skalierung, Tastaturbedienung – im DOM billig, im WebGL-Canvas teuer.
  - Risiko «EdTech-Look»: wird über den Oberflächenstil (WP-23) und die Art Direction (`ASSET_STRATEGY.md` §1) gelöst; kein UI-Kit.

## 5. Persistenz

| Phase | Speicher | Inhalt |
|---|---|---|
| M1–M5 | localStorage | Snapshot (GameState) + Event-Log pro Versuch |
| ab M6 | API + localStorage als Puffer | Events werden gebündelt gesendet (Batch, idempotent per `event_id`); Snapshot beim Checkpoint. Offline spielbar, Sync bei Verbindung |

Der Persistence Adapter ist ein Interface mit zwei Implementierungen; der Core kennt es nicht.

## 6. Backend (ab M6)

- **Endpunkte (Auswahl):** `POST /auth/join` (Klassencode + Pseudonym + PIN), `POST /auth/teacher`, `PUT /saves/{slot}`, `GET /saves/{slot}`, `POST /events:batch`, `POST /attempts/{id}/result`, `GET /classes/{id}/overview`, `GET /classes/{id}/learners/{id}`, `GET /classes/{id}/misconceptions`.
- **Auth:** Session-Cookie (HttpOnly). Lernende ohne E-Mail (ADR-0007). Lehrpersonen mit Passwort (argon2).
- **Aggregation:** SQL-Views über `observations`; kein separates Analytics-System.
- **Kein** WebSocket, kein Message Broker, kein Redis, kein Object Storage.

## 7. Deployment

`docker-compose.yml` mit `web` (Caddy, liefert `apps/game` unter `/` und `apps/dashboard` unter `/teacher`, Reverse Proxy auf `/api`), `api`, `db` (Volume). Eine `.env`. Backup = `pg_dump` per Cron-Container oder Host. Ein Befehl zum Starten, einer zum Aktualisieren – dokumentiert in WP-15.

## 8. Technische Herausforderungen

| Thema | Problem | Ansatz |
|---|---|---|
| 3D-Leistung auf Schulgeräten | Bei schwacher Grafik sinkt die Bildrate deutlich (Spike: 21–45 fps bei Software-Rendering, 2D 60 fps) | Qualitätsstufen «voll»/«leicht» mit automatischer Wahl, keine Umrisslinien, zusammengeführte Geometrie, komprimierte Modelle; ≥ 30 fps auf «leicht» auf dem Referenzgerät als Akzeptanzkriterium (WP-21, T4) |
| Verdeckung in 3D | Wände und hohe Möbel verdecken Figur und Boden | Wände auf der Kameraseite abgeschnitten; Türen darin mit Schwelle und Bodenmarkierung (WP-19); Raumgestaltung ohne hohe Möbel vor der Kamera |
| Zwei Renderwelten (Canvas + DOM) | Fokus/Input-Konflikte | Input-Modus im State (`world`, `dialogue`, `inspect`, `menu`); die 3D-Ansicht nimmt Tasten nur an, wenn der Weltmodus beim Tastendruck schon aktiv war (ADR-0015) |
| WebGL in CI | Headless-Browser rendern in Software, E2E werden langsam | E2E in CI auf Stufe «leicht» und kleiner Auflösung; Laufzeit in `PROGRESS.md` beobachten (WP-19) |
| Content-Fehler | Tippfehler in IDs brechen Missionen zur Laufzeit | `content:check` prüft Schema **und** Referenzen (jede ID existiert, jedes Tiled-`ref` hat Content, jede Mission ist per Playthrough lösbar) |
| Save-Kompatibilität | Content-Änderung macht Saves ungültig | `content_version` (Content-Hash) im Snapshot; im Produktions-Build bei Bruch Neustart statt Migration (MVP). Im Dev-Modus wird der Spielstand an den Content angeglichen und eine Warnung ausgegeben, weil jede Content-Änderung den Hash ändert (WP-06) |
| Bedingungs-DSL wuchert | Wird zur Programmiersprache | Fester, kleiner Operatorensatz; was nicht ausdrückbar ist, wird ein benannter Core-Check (z. B. `sim.isolated(node)`), kein neuer Operator |
| Schulnetz | Proxy, alte Geräte, kein Audio | Keine externen Requests, Bundle < 15 MB (Modelle komprimiert), WebGL-2-Check beim Start, Audio optional |
| Datenschutz | Minderjährige, Verhaltensdaten | Pseudonyme, Datenminimierung, Löschfunktion pro Klasse, Hosting an der Schule (ADR-0007) |

## 9. Bewusst nicht gebaut

ECS, generisches Plugin-System, Scripting-Sprache für Missionen, serverseitige Spiellogik, Content-Editor, i18n-Framework (nur Textauslagerung in Content), Echtzeit-Dashboard.
