# content/

Fachinhalte und Spieltexte als YAML (ADR-0004). Bereits genutzt (WP-04): `objects/` und `texts/de.yaml`, geladen über ein kleines Vite-Plugin mit handgeschriebener Prüfung (`apps/game/src/content/`). Schemas und `pnpm content:check` folgen mit WP-06.

### Objekttyp (`objects/<id>.yaml`)

| Feld | Inhalt |
|---|---|
| `id`, `source`, `validation`, `name` | ID = Dateiname; Herkunft; `draft \| reviewed \| approved`; Anzeigename |
| `world` | `frame` im Weltsprite-Blatt; `states`: Darstellungsregeln (`flag` oder `when`, Kontext *knowledge*). Defekt-Varianten haben **nie** einen eigenen Frame. |
| `inspect` | `image` (aus `assets/inspect/`), `area` (Objektfläche), `points` mit `label`, `areas` (grosse Trefferflächen) und `states` (je `text`, optional `overlay`, `finding`). Prüfstellen decken mindestens 75 % der Objektfläche ab; jedes sichtbare Bauteil ist eine Prüfstelle. |
| `variants`, `default_variant` | verborgene Wahrheit: Zustand je Prüfstelle |
| `verbs` | `verb` (`operate` mit `action`/`label`, `fix`, `tag`), `when` (Kontext *knowledge*), `effects`; `{ref}` bindet an die Instanz |

Eine Instanz entsteht durch ein Tiled-Objekt mit `ref: <id>.<name>` (siehe `assets/maps/README.md`).

Weitere Ordner ab WP-06:

`missions/`, `dialogues/`, `items/`, `npcs/`, `hazards/`, `installations/`, `curriculum/`

Jede Fachdatei trägt `source` und `validation` (`draft | reviewed | approved`). Keine Fachwerte im Code.
