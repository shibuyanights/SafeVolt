# WP-05 – Dialogue Engine

**Meilenstein:** M1 (Basis), M2 (YAML) · **Abhängigkeiten:** WP-02, WP-06 für das Laden aus YAML

## Ziel
NPCs sprechen in zwei Formen: Themen-Hub und Skript-Dialog (ADR-0009, `QUEST_ENGINE.md` §6).

## Umfang
- Core-Modul `dialogue`: Themen mit `visible_when`, Zeilenfolgen, `then`-Effekte; Skript-Dialoge mit `interruptible`.
- Themen-Sichtbarkeit aus Fakten und Befunden; bereits besprochene Themen markiert.
- Effekt `start_dialogue`, `unlock_topic`.
- Overlay: Dialogfenster, Porträt-Slot, Themenliste, Text-Einblendung (überspringbar).
- Skript-Dialoge als nicht-modale Einblendung (Welt bleibt bedienbar).
- STOPP-Dialog: Auswahl von Begründungen aus `findings` (Mehrfachauswahl), erzeugt `work.stopped` mit Finding-IDs.
- `tools/dialogue-runner`: Dialog im Terminal durchgehen.

## Nicht im Umfang
Antwortbäume mit «richtiger» Option, Sprachausgabe, NPC-Gedächtnis über Fakten hinaus.

## Akzeptanzkriterien
- [ ] Ein Thema, dessen Bedingung nicht erfüllt ist, erscheint nicht – auch nicht ausgegraut.
- [ ] Ein Befund aus der Nahansicht schaltet ein Thema frei (End-to-End).
- [ ] Skript-Dialog blockiert die Steuerung nicht.
- [ ] STOPP ohne Befunde ist möglich, wird aber als unbegründet protokolliert.
- [ ] Alle Texte kommen aus Content-Dateien.

## Tests
Core: Sichtbarkeit, Effekte, Event-Erzeugung. Schema-Tests: ein Dialog mit Antwortoptionen, die Punkte vergeben, ist nicht ausdrückbar (Negativtest gegen das Schema).
