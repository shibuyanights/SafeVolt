# Maps (Tiled)

Eine Map pro Raum, Tiled-JSON (Format 1.10), orthogonal, 16 × 16 px Kacheln. Die Maps enthalten keine Logik: Sie sagen, *wo* etwas ist, nicht *was* es tut.

## Konvention

### Map

| Property | Typ | Bedeutung |
|---|---|---|
| `room` | string | Raum-ID, z. B. `room.storage`. Muss in der Raumliste des Contents stehen. |

Tileset: eingebettet (Phaser liest keine externen `.tsx`/`.tsj`), Name `placeholder`, Bild `../sprites/placeholder/tiles.png`.

### Layer (Reihenfolge = Zeichenreihenfolge)

| Layer | Art | Inhalt |
|---|---|---|
| `ground` | Kachel | Boden, Türschwellen |
| `walls` | Kachel | Wände (Oberkante, Wandfront) |
| `decor` | Kachel | Möbel und Einrichtung |
| `collision` | Kachel | Jede Kachel hier ist fest. Im Spiel unsichtbar; in Tiled die violette Markierungskachel verwenden. |
| `entities` | Objekt | Objekte mit den Properties unten |

### Objekte im Layer `entities`

Jedes Objekt hat mindestens eine dieser Properties (sonst ist es ein Fehler):

| Property | Objektform | Bedeutung |
|---|---|---|
| `door_to` | Rechteck | Tür: Betreten fragt den Core nach `enter_room` in diesen Raum. Optional `spawn`: Spawn-ID im Zielraum; fehlt sie, gilt die ID des Raums, aus dem man kommt. |
| `spawn` | Punkt (ohne `door_to`) | Spawnpunkt; Position = Füsse der Figur. Jeder Raum braucht `default` (neues Spiel, Laden) und einen Spawn pro Nachbarraum (ID = Nachbarraum-ID), nicht auf der Tür, sonst löst sie sofort wieder aus. |
| `ref` | Rechteck | Weltobjekt mit Content-ID, z. B. `door.storage`. Der Objekttyp ist das erste Segment (`door`). Darstellung folgt Core-Fakten: `<ref>.<flag> = true` wählt den Frame dieses Zustands, `<ref>.hidden = true` blendet aus (Typen siehe `apps/game/src/devContent.ts`, ab WP-06 `content/objects/`). |
| `slot` | Rechteck | Gefahren-Slot (WP-11). Wird gelesen, aber noch nicht dargestellt. |

Eine Tür, deren Zustand sichtbar sein soll, trägt `door_to` **und** `ref`. Dieselbe physische Tür hat auf beiden Seiten dieselbe `ref`.

## Prüfung

`apps/game/src/world/config.test.ts` prüft: Layer vorhanden, `room` gesetzt und im Content, Spawn `default`, jedes Türziel existiert und hat den passenden Spawn, Türen in beide Richtungen, Objekttypen bekannt. Der vollständige Map-Validator folgt mit der Content-Pipeline (WP-06).

## Herkunft

Der Startstand der drei Maps (`office`, `corridor`, `storage`) wurde einmalig per Skript aus ASCII-Skizzen erzeugt. Seither sind die JSON-Dateien die Quelle und werden in Tiled bearbeitet. Prettier ist für diesen Ordner abgeschaltet (Tiled bestimmt das Format).
