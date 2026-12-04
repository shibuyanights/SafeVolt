# WP-07 – Quest Engine

**Meilenstein:** M2 · **Abhängigkeiten:** WP-02, WP-06

## Ziel
Missionen laufen vollständig aus YAML: Setup, Phasen, Ziele, Gates, Checkpoints, Outcomes (`QUEST_ENGINE.md`).

## Umfang
- Core-Modul `quest`: Missionsstart (Setup anwenden, Versuch anlegen), Phasenfortschritt, Zielbeobachtung nach jedem Command, `advance_when`, Outcomes.
- Gates: Auswertung nach jedem Command; bei Auslösung `violation.critical`, Aftermath-Szene (Referenz), Rücksprung zum Checkpoint; der Versuch zählt als `failed_critical`, ein neuer Versuch beginnt am Checkpoint.
- Checkpoint = Snapshot beim Phaseneintritt.
- `pick`-Auflösung über Seed-RNG; `first_seed`.
- Hinweis-System (`ask_hint`, drei Stufen je Phase).
- HUD-Zielzeile (`goal_text`), Journal-Seite «Aufträge».
- Nachbesprechung: Start des `debrief`-Dialogs nach Outcome.
- `tools/playthrough-runner`: führt Playthrough-Skripte gegen den Core aus, prüft `expect`; Seed-Sweep-Modus.

## Nicht im Umfang
Gefahren-Slots (WP-11), Missionsauswahl-UI über eine Auftragstafel hinaus, parallele Missionen.

## Akzeptanzkriterien
- [ ] Eine Testmission (nur aus YAML) ist im Runner und im Browser durchspielbar.
- [ ] Ein Gate bricht ab und setzt exakt auf den Checkpoint-Zustand zurück.
- [ ] Optionale Ziele blockieren den Fortschritt nicht.
- [ ] Mehrere Outcomes funktionieren, inkl. `stopped_justified`.
- [ ] `git diff packages/core` ist leer, wenn eine zweite Testmission hinzugefügt wird.
- [ ] Seed-Sweep über 200 Seeds endet ohne Sackgasse.

## Tests
Unit: Phasenlogik, Gates, Checkpoint-Roundtrip, `pick`-Verteilung. Playthrough: Testmission Golden Path + Gate-Pfad.
