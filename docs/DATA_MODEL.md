# Data Model

Drei Datenarten, strikt getrennt:

1. **Content** (statisch, versioniert in Git): was es in der Welt gibt und was Missionen verlangen.
2. **GameState** (pro Spieler, im Browser, als Snapshot gespeichert): was gerade der Fall ist.
3. **Events / Observations** (append-only): was passiert ist und was daraus über Kompetenzen folgt.

Schemas werden in `packages/schema` mit Zod definiert; daraus entstehen TS-Typen und JSON Schema (Editor-Autocomplete für YAML).

## 1. Content

```
content/
  rooms.yaml                      Räume (id, Name, Tiled-Map, Startraum)       ← Schema seit WP-06
  curriculum/objectives.yaml      Lernziele LZ-xx, mit Abdeckungsstatus        ← Schema seit WP-06
  curriculum/competencies.yaml    Kompetenzen K-xx                              ← Schema seit WP-06
  curriculum/misconceptions.yaml  Fehlvorstellungen MC-xx                       ← Schema seit WP-06
  npcs/*.yaml
  items/*.yaml                    Item-Typen
  objects/*.yaml                  Weltobjekt-Typen (inkl. Nahansichten)         ← Schema seit WP-06
  hazards/*.yaml                  Gefahren-Definitionen
  installations/*.yaml            Schaltnetze
  dialogues/*.yaml
  missions/*.yaml
  events/*.yaml                   dynamische Ereignisse
  texts/de.yaml                   UI-Texte                                      ← Schema seit WP-06
```

### Gemeinsame Felder für Fachinhalte

```yaml
source: "Lehrmittel 2019, S. 1.9"      # oder externe Quelle
validation: draft                       # draft | reviewed | approved
validated_by: null
validated_at: null
```

### Item-Typ

```yaml
id: item.voltage_tester
name: Spannungsprüfer zweipolig
slot: tool                    # tool | ppe.head | ppe.hands | ppe.body | ppe.feet | ppe.ears | ppe.breath | lockout | document
purpose: [measure.voltage]
protection: []                # z. B. [arc.level1] für PSA
inspect:
  view: inspect.voltage_tester
  points: [leads, tips, housing, display]
variants:                     # mögliche Zustände einer Instanz
  - id: ok
  - id: dead_battery
    condition: defect
    reveals_at: display       # an welcher Prüfstelle erkennbar
    sim: { reads_zero: true } # Wirkung in der Simulation
  - id: damaged_lead
    condition: defect
    reveals_at: leads
```

Item-**Instanzen** (`tester_01`, `tester_02`) entstehen im GameState mit einer per Seed gewählten Variante.

### Weltobjekt, Gefahr, Slot

```yaml
# hazards/blocked_escape_route.yaml
id: hazard.blocked_escape_route
category: escape_route         # shock | arc | secondary | fire | escape_route | signage | ppe | tool
severity: major                # minor | major | critical
competencies: [K5, K10]
appearance: { object: obj.pallet_stack, state: blocking }
resolutions:
  - verb: fix                  # → technisch
    measure: technical
    quality: best
    effects: [{ set: "{slot}.state", to: clear }]
  - verb: report
    to_role: kopas             # → organisatorisch
    measure: organisational
    quality: acceptable
  - verb: ignore
    quality: miss
```

Tiled-Objekt: `{ "slot": "workshop.s3" }`. Die Mission legt fest, welche Gefahren in welche Slots dürfen.

### Installation (Schaltnetz)

```yaml
id: inst.uv_workshop
nodes:   [grid, busbar_main, uv_in, uv_bus, out_3, ups_out]
sources:
  - { id: grid, node: grid, active: true }
  - { id: ups,  node: ups_out, active: "{variant.ups_present}" }
elements:
  - { id: q1,  type: main_switch, between: [grid, busbar_main], state: closed, lockable: true }
  - { id: f12, type: nh_fuse,     between: [busbar_main, uv_in], state: closed, removable: true, rating_a: 63 }
  - { id: q5,  type: mcb,         between: [uv_bus, out_3], state: closed, lockable: true }
  - { id: q9,  type: mcb,         between: [ups_out, uv_bus], state: closed, lockable: true }
work_site: { node: out_3, neighbours: [uv_bus] }
ppe_requirement: { ref: ppe.level_by_upstream, validation: draft }   # V1
variants:
  - { id: single_feed, ups_present: false }
  - { id: double_feed, ups_present: true }
```

Mission, Dialog, Evidenzregel: siehe `QUEST_ENGINE.md` und `ASSESSMENT_ENGINE.md`.

## 2. GameState

```ts
interface GameState {
  meta: { saveVersion: number; contentVersion: string; sessionId: string; learnerId?: string };  // sessionId: UUID aus der View (ADR-0011)
  rng:  { seed: number; cursor: number };
  clock: { tick: number; dayPhase: 'morning' | 'noon' | 'evening' };  // tick = Anzahl Commands, keine Echtzeit
  player: { room: string; view: { kind: 'verbs' | 'inspect' | 'journal'; target: string | null } | null };  // neues Spiel: Startraum aus dem Content; inputMode wird aus view abgeleitet
  objects: Record<ObjectRef, { variant: string; inspected: Record<PointId, StateId> }>;  // variant = verborgene Wahrheit, inspected = Wissen (ADR-0013)
  facts: Record<string, Scalar>;                 // "workshop.s3.state": "blocking"
  inventory: { case: ItemInstanceId[]; worn: Partial<Record<PpeSlot, ItemInstanceId>> };
  items: Record<ItemInstanceId, { type: string; variant: string; inspected: string[]; tagged?: 'defect'; location: string }>;
  installations: Record<string, InstallationState>;   // Elementzustände, Schlösser, Erdung, Abdeckungen
  findings: Finding[];                           // was der Spieler untersucht/festgestellt hat (Journal, Themen, STOPP-Begründung)
  quests: Record<string, QuestState>;            // Phase, Zielstatus, Checkpoint-Snapshot
  dialogue?: { id: string; node: string };
  npcs: Record<string, { room: string; stance: string; trust: number }>;
  progression: { xp: number; careerLevel: number; achievements: string[]; operationalSafety: number };
  attempt: { id: string; missionId: string; number: number; startedTick: number } | null;
  attemptCounts: Record<string, number>;        // gestartete Versuche pro Mission → attempt.number
  log: { attemptId: string | null; events: GameEvent[] };  // Log des laufenden Versuchs (null = Session vor dem ersten Versuch)
}
```

Der Faktenspeicher ist bewusst flach (`"entity.property": value`). Bedingungen und Effekte adressieren Fakten über diese Schlüssel; strukturierte Teile (Inventar, Installationen) sind zusätzlich über benannte Checks erreichbar.

Umgesetzt ab WP-02: `meta`, `rng`, `clock`, `player`, `facts`, `findings`, `attempt`, `attemptCounts`, `log`. Die übrigen Teile kommen mit ihren Arbeitspaketen. Der State ändert sich nur durch Events (ADR-0011). `player.*` und `finding.<id>` sind als Fakten lesbar, werden aber aus dem strukturierten State abgeleitet; `set` auf reservierte Präfixe ist ein Content-Fehler.

Ab WP-04: `objects` (Wahrheit `variant` und Wissen `inspected` getrennt) und `player.view`. Bedingungen werden im Kontext `knowledge` (Verben, Darstellung, Journal, Dialog) oder `truth` (Gates, Evidenzregeln) ausgewertet; nur `truth` darf `object.actual` nutzen (ADR-0013). Objekttypen (`content/objects/*.yaml`) bilden Prüfstellen, Varianten, Verben und Darstellung ab; Objektinstanzen stammen aus den Tiled-Maps.

## 3. Commands

```ts
type Command =
  | { type: 'enter_room'; room: string }
  | { type: 'talk'; npc: string }
  | { type: 'choose_topic'; topic: string }
  | { type: 'open_verbs'; target: string }                    // Ansichten (WP-04, ADR-0013)
  | { type: 'open_journal' }
  | { type: 'close_view' }
  | { type: 'inspect'; target: string; point?: string }       // ohne point: Nahansicht öffnen
  | { type: 'take' | 'drop' | 'equip' | 'unequip'; item: ItemInstanceId; where?: string }
  | { type: 'use'; item: ItemInstanceId; on: string }
  | { type: 'operate'; target: string; action: string }      // z. B. q5 → open
  | { type: 'fix' | 'tag'; target: string }
  | { type: 'report'; finding: string; to: string }
  | { type: 'stop_work'; reasons: string[] }                  // finding-IDs
  | { type: 'ask_hint' }
  | { type: 'restart_checkpoint' };
```

## 4. Events

xAPI-ähnlich (Akteur implizit, Verb, Objekt, Kontext), aber eigenes Format:

```ts
interface GameEvent {
  id: string;               // "<attemptId | sessionId>:<seq>", deterministisch → idempotenter Upload (ADR-0011)
  attemptId: string | null; // null = Session-Log vor dem ersten Versuch
  seq: number;              // lückenlos pro Versuch
  tick: number;
  type: string;             // "item.inspected", "sim.element_operated", "sim.measured", "hazard.resolved", "work.started", "work.stopped", "dialogue.topic_chosen", "hint.requested", "violation.critical", "quest.stage_entered", "attempt.completed" …
  data: Record<string, Scalar | Scalar[]>;
  wallTime?: string;        // nur für Analytics, nie für Spiellogik
}
```

## 5. Datenbank (ab M6)

```
teacher(id, email, password_hash, created_at)
class(id, teacher_id, name, join_code, created_at, archived_at)
learner(id, class_id, pseudonym, pin_hash, created_at)          -- kein Name, keine E-Mail
save(learner_id, slot, content_version, snapshot JSONB, updated_at)
attempt(id, learner_id, mission_id, number, seed, content_version,
        started_at, ended_at, outcome)                            -- completed | completed_with_findings | failed_critical | stopped_justified | abandoned
event(id, attempt_id, seq, tick, type, data JSONB, wall_time)     -- UNIQUE(attempt_id, seq)
observation(id, attempt_id, competency_id, criterion_id, outcome, -- shown | missed | violated
            severity, misconception_id NULL, evidence_event_ids UUID[])
```

Indizes: `event(attempt_id, seq)`, `observation(competency_id)`, `attempt(learner_id, mission_id)`.

Dashboard-Abfragen sind Views über `observation`/`attempt` (z. B. `v_class_competency`, `v_class_misconception`, `v_learner_progress`).

### Datenschutz

- Lernende erscheinen nur als Pseudonym; die Zuordnung Pseudonym ↔ Person führt die Lehrperson ausserhalb des Systems.
- Löschen: Klasse archivieren/löschen entfernt Lernende, Saves, Versuche, Events kaskadierend.
- Optionaler Export (CSV/JSON) pro Klasse für Unterrichtsauswertung oder Evaluation; für Forschungsnutzung separates Einwilligungs-Flag pro Klasse, standardmässig aus.
- Aufbewahrung: Events standardmässig 24 Monate, konfigurierbar.
