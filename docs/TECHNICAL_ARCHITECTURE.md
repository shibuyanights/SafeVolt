# Technical Architecture

## 1. Kritische Würdigung des vorgeschlagenen Stacks

| Vorschlag | Urteil | Begründung |
|---|---|---|
| Phaser.js | **behalten, Version 4** | Phaser 4 ist seit April 2026 stabil; API weitgehend wie v3, Tiled-Support, Arcade Physics für Kollision reicht. Kein Grund für Godot/Unity (Web-Export schwerer, kein TS-Core-Sharing). |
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
│  │ Phaser Scenes│──────────────▶│   packages/core     │  │
│  │ (Welt, Input)│               │                     │  │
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

`packages/core` ist reines TypeScript ohne Abhängigkeit zu Phaser, React oder DOM:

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

Rendering, physisches World-/Entity-Management und Input liegen in `apps/game` (Phaser). Learning Analytics liegt in `services/api` + `apps/dashboard`. Content Definitions in `content/` + `packages/schema`.

## 4. View-Schicht (`apps/game`)

- **Scenes:** `BootScene` (Assets, Content laden), `WorldScene` (eine Scene für alle Räume; Räume sind Tiled-Maps, Wechsel per Türobjekt), `InspectScene` (Nahansicht), `InstallationScene` (Anlagenansicht).
- **Tiled-Konvention:** Layer `ground`, `walls`, `decor`, `collision`, Objekt-Layer `entities`. Jedes Objekt hat `ref` (Content-ID) oder `slot` (Gefahren-Slot-ID). Die Karte enthält keine Logik.
- **Bridge:** Ein dünner Store (`useSyncExternalStore`) macht den Core-State für React lesbar. React und Phaser sprechen nie direkt miteinander, nur über Commands/State.
- **UI-Overlay in React/DOM:** Dialog, Inventar, Journal, HUD. Begründung: viel deutscher Text, Umlaute, Skalierung, Tastaturbedienung – im DOM billig, in Phaser teuer. Risiko «EdTech-Look» wird über Art Direction gelöst (Pixel-Rahmen als `border-image`, Bitmap-Font, kein UI-Kit).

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
| Phaser 4 ist jung | Weniger Beispiele/Plugins als v3, Tooling teils noch v3-zentriert | Nur Kern-Features nutzen (Tilemap, Sprites, Arcade, Kamera). In WP-03 früh verifizieren; Fallback v3 ohne Core-Änderung möglich, weil der Core Phaser nicht kennt |
| Pixel-Art-Skalierung | Unscharfe Darstellung, DOM-Overlay passt nicht zur Canvas-Skalierung | Ganzzahlige Skalierung, `pixelArt: true`, Overlay skaliert über dieselbe CSS-Variable |
| Zwei Renderwelten (Canvas + DOM) | Fokus/Input-Konflikte | Input-Modus im State (`world`, `dialogue`, `inspect`, `menu`); Phaser ignoriert Tasten ausserhalb `world` |
| Content-Fehler | Tippfehler in IDs brechen Missionen zur Laufzeit | `content:check` prüft Schema **und** Referenzen (jede ID existiert, jedes Tiled-`ref` hat Content, jede Mission ist per Playthrough lösbar) |
| Save-Kompatibilität | Content-Änderung macht Saves ungültig | `content_version` (Content-Hash) im Snapshot; im Produktions-Build bei Bruch Neustart statt Migration (MVP). Im Dev-Modus wird der Spielstand an den Content angeglichen und eine Warnung ausgegeben, weil jede Content-Änderung den Hash ändert (WP-06) |
| Bedingungs-DSL wuchert | Wird zur Programmiersprache | Fester, kleiner Operatorensatz; was nicht ausdrückbar ist, wird ein benannter Core-Check (z. B. `sim.isolated(node)`), kein neuer Operator |
| Schulnetz | Proxy, alte Geräte, kein Audio | Keine externen Requests, Bundle < 15 MB, WebGL-Check beim Start, Audio optional |
| Datenschutz | Minderjährige, Verhaltensdaten | Pseudonyme, Datenminimierung, Löschfunktion pro Klasse, Hosting an der Schule (ADR-0007) |

## 9. Bewusst nicht gebaut

ECS, generisches Plugin-System, Scripting-Sprache für Missionen, serverseitige Spiellogik, Content-Editor, i18n-Framework (nur Textauslagerung in Content), Echtzeit-Dashboard.
