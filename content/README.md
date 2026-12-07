# content/

Fachinhalte und Spieltexte als YAML (ADR-0004, ADR-0014). Geprüft mit `pnpm content:check`, gebaut mit `pnpm content:build` (`content/dist/content.<hash>.json`, nicht eingecheckt). Das Spiel bindet dasselbe Bundle beim Build ein; im Dev-Modus lädt es bei Änderungen neu.

| Datei | Inhalt | Schema |
|---|---|---|
| `rooms.yaml` | Räume: `id`, `name`, `map` (in `assets/maps/`), genau ein `start: true` | `rooms.schema.json` |
| `objects/<id>.yaml` | Objekttypen (siehe unten) | `object-type.schema.json` |
| `texts/de.yaml` | UI-Texte | `texts.schema.json` |
| `curriculum/objectives.yaml` | Lernziele mit Abdeckungsstatus `assessed` / `partial` / `not_assessable` (+ `note`) | `objectives.schema.json` |
| `curriculum/competencies.yaml` | Kompetenzen mit zugeordneten Lernzielen | `competencies.schema.json` |
| `curriculum/misconceptions.yaml` | Fehlvorstellungen (Assessment-Tags) | `misconceptions.schema.json` |

Schemas für Missionen, Dialoge, Items, Gefahren, Installationen, NPCs und Evidenzregeln kommen mit ihren Arbeitspaketen.

**Editor:** VS Code mit der Erweiterung «YAML» (Red Hat) zeigt Autocomplete und Fehler; die Zuordnung steht in `.vscode/settings.json`, die Schemas in `content/schemas/` (nach Schema-Änderungen `pnpm content:schemas`).

**Prüfungen** (`pnpm content:check`, Fehler mit Code und `Datei:Zeile:Spalte`): Schema; Referenzen (IDs mit Vorschlag bei Tippfehlern, Bilder, Tiled-`ref`/`door_to`/Spawns, Startraum); Objekttyp-Regeln (Kontext *knowledge* für Verben und Darstellung, nur `{ref}` als Platzhalter, Varianten vollständig, Prüfstellen-Abdeckung ≥ 75 %, Frames vorhanden); Curriculum-Abdeckung; Stil (kein «ß», keine leeren Texte). `--release` verlangt zusätzlich `validation: approved` (CI läuft ohne).

### Objekttyp (`objects/<id>.yaml`)

| Feld | Inhalt |
|---|---|
| `id`, `source`, `validation`, `name` | ID = Dateiname; Herkunft; `draft \| reviewed \| approved`; Anzeigename |
| `world` | `frame` im Weltsprite-Blatt; `states`: Darstellungsregeln (`flag` oder `when`, Kontext *knowledge*). Defekt-Varianten haben **nie** einen eigenen Frame. |
| `inspect` | `image` (aus `assets/inspect/`), `area` (Objektfläche), `points` mit `label`, `areas` (grosse Trefferflächen) und `states` (je `text`, optional `overlay`, `finding`). Prüfstellen decken mindestens 75 % der Objektfläche ab; jedes sichtbare Bauteil ist eine Prüfstelle. |
| `variants`, `default_variant` | verborgene Wahrheit: Zustand je Prüfstelle |
| `verbs` | `verb` (`operate` mit `action`/`label`, `fix`, `tag`), `when` (Kontext *knowledge*), `effects`; `{ref}` bindet an die Instanz |

Eine Instanz entsteht durch ein Tiled-Objekt mit `ref: <id>.<name>` (siehe `assets/maps/README.md`).

Weitere Ordner folgen mit ihren Arbeitspaketen:

`missions/`, `dialogues/`, `items/`, `npcs/`, `hazards/`, `installations/`, `events/`

Jede Fachdatei trägt `source` und `validation` (`draft | reviewed | approved`). Keine Fachwerte im Code.
