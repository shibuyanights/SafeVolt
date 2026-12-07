# Maps (Tiled)

Eine Map pro Raum, Tiled-JSON (Format 1.10), orthogonal, 16 × 16 px Kacheln (von `content:check` geprüft). Die Maps enthalten keine Logik: Sie sagen, *wo* etwas ist, nicht *was* es tut.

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
| `ref` | Rechteck | Weltobjekt mit Content-ID, z. B. `door.storage`. Der Objekttyp ist das erste Segment (`door`). Darstellung folgt Core-Fakten: `<ref>.<flag> = true` wählt den Frame dieses Zustands, `<ref>.hidden = true` blendet aus (Typen in `content/objects/<typ>.yaml`). |
| `slot` | Rechteck | Gefahren-Slot (WP-11). Wird gelesen, aber noch nicht dargestellt. |

Eine Tür, deren Zustand sichtbar sein soll, trägt `door_to` **und** `ref`. Dieselbe physische Tür hat auf beiden Seiten dieselbe `ref`.

## Darstellung in 3D (WP-19, ADR-0015)

Die Maps werden als 3D-Raum dargestellt (1 Kachel = 1 Einheit, Kamera fest, nur geneigt, Blick nach Norden). Was daraus entsteht, ist eine reine Funktion (`apps/game/src/world/roomShell.ts`):

| Was | Regel |
|---|---|
| Boden | jede Kachel in `ground`, die keine Wand ist |
| Wand | eine dünne Wandscheibe an jeder Kante einer `walls`-Kachel, die an Boden grenzt. Zwei Kacheln dicke Draufsicht-Wände (Oberkante + Front) ergeben so eine einzige Scheibe. Ecken schliessen sich. |
| abgeschnittene Wand | eine Wandscheibe, deren Kachel **nördlich** an Boden grenzt (sie steht zwischen Kamera und Raum), ist niedrig abgeschnitten |
| Türkachel | die Kachel unter einem `door_to`-Objekt zählt für die Wandregel weder als Boden noch als Wand: Die Tür schliesst die Lücke in der Wandlinie |
| Tür in der Nordwand | geschlossenes Türblatt in der Wandlinie, Sturz bis zur Wandoberkante |
| Tür in der Südwand | Türblatt als Stummel wie die abgeschnittene Wand, dazu Schwelle auf der Türkachel und Bodenmarkierung (Matte) auf der Kachel davor im Raum |
| Tür in Ost-/Westwand | Die Kamera sieht diese Wände von der Kante; die Tür steht deshalb **offen**: Türblatt ausserhalb des Raums quer zur Wand, dazu Schwelle und Bodenmarkierung |
| `decor` | Platzhalter-Blöcke, bis WP-20 Möbel als Objekte mit Modell-Referenz einführt |
| `ref`-Objekte | Platzhalter-Blöcke; Türen mit `ref` werden durch ihr Türblatt dargestellt |
| `collision` | unverändert: jede Kachel ist fest; der Kartenrand ist fest |

## Prüfung

`pnpm content:check` prüft die Konvention (`packages/schema/src/tiled.ts`): Layer vorhanden, `room` gesetzt und gleich dem Eintrag in `content/rooms.yaml`, Spawn `default`, jedes Türziel existiert und hat den passenden Spawn, jede `ref` hat einen Objekttyp in `content/objects/`. Welche Map zu welchem Raum gehört, steht in `content/rooms.yaml`. `slot`s werden gelesen, aber erst mit den Gefahren (WP-11) gegen Content geprüft.

## Herkunft

Der Startstand der drei Maps (`office`, `corridor`, `storage`) wurde einmalig per Skript aus ASCII-Skizzen erzeugt. Seither sind die JSON-Dateien die Quelle und werden in Tiled bearbeitet. Prettier ist für diesen Ordner abgeschaltet (Tiled bestimmt das Format).
