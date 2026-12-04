# WP-09 – Assessment Engine

**Meilenstein:** M2 (Basis), M4 (Ausbau) · **Abhängigkeiten:** WP-02, WP-06

## Ziel
Aus dem Event-Log eines Versuchs entstehen Observations und daraus Feedback und Kompetenzstatus (`ASSESSMENT_ENGINE.md`, ADR-0006).

## Umfang – Basis (M2)
- Core-Modul `assessment`: Regel-Interpreter (`applies_when`, `shown_when`, `else`, `partial`), Sequenz-Operatoren (`sequence`, `sequence_order`, `at`).
- Observation-Erzeugung am Versuchsende und bei Gates.
- Feedback-Bausteine: Auswahl und Reihenfolge für die Nachbesprechung (max. 4 Sätze: Stärke, wichtigster Punkt, Frage).
- Evidenzregeln für Mission 01 (K1, K2, K3, K4, K8, K10).
- Fixture-Format und Runner für Regeltests.
- Export des Versuchs (Events + Observations) als JSON-Download für Playtests.

## Umfang – Ausbau (M4/M5)
- Unfallanalyse: Zeitleiste aus Events, Markierung der ersten ursächlichen Abweichung.
- Kompetenzstatus über Versuche (Schwellen aus Content), Journal-Seite «Rückmeldung».
- `not_applicable`-Behandlung für Varianten.
- Regeln für Mission 02 (K5, K6, K9, K10) und 03 (K4, K7, K8, K11).
- «Warm-up»-Ausschluss: Events vor dem ersten Phasenwechsel von Mission 01 werden nicht gewertet.

## Nicht im Umfang
Serverseitige Auswertung, probabilistische Modelle, Noten.

## Akzeptanzkriterien
- [ ] Jede Regel hat Fixtures für: korrekt, jeder Teilfehler, nicht anwendbar.
- [ ] Jede Observation verweist auf Beleg-Events.
- [ ] Gleiche Events ⇒ gleiche Observations (deterministisch).
- [ ] Nachbesprechung nennt nie mehr als einen Hauptkritikpunkt.
- [ ] XP-Vergabe liest keine Zeit- oder Tick-Werte.
- [ ] Regeln ohne Fixtures lassen `content:check` scheitern.

## Tests
Regel-Fixtures; Playthrough-Erwartungen (`expect.observations`); Test «Abkürzung lohnt nicht» (siehe `TESTING_STRATEGY.md` §4).
