# WP-11 – Gefahrensystem und Mission 02: Das Sicherheitsaudit

**Meilenstein:** M4 · **Abhängigkeiten:** WP-10, Entscheid aus Playtest 1 (WP-18a)

## Ziel
Ein allgemeines, seed-basiertes Gefahrensystem und die Audit-Mission, die es ausreizt. **Probe für die Engine:** Mission 02 entsteht ohne Änderung an Mission-01-Content und ohne Sonderfälle im Core.

## Lernziele / Kompetenzen
LZ-01, LZ-05, LZ-08, LZ-09, LZ-10, LZ-15 · K5, K6, K9, K10

## Umfang – Engine
- Core-Modul `hazards`: Slots (aus Tiled), Pools, `count`, `require`-Constraints, Ablenker; Belegung per Seed beim Missions-Setup.
- Gefahren-Definition mit `resolutions` (Verb, Massnahmenart T/O/P, Qualität `best | acceptable | weak | miss`).
- Events `hazard.noticed` (untersucht), `hazard.resolved` (Verb, Qualität), `hazard.false_alarm`.
- Klemmbrett (Audit-Protokoll): füllt sich automatisch aus eigenen Handlungen; kein Formular.
- «Betriebssicherheit»: behobene Gefahren bleiben behoben; übersehene bleiben als Fakt bestehen.
- Mission 01 auf das Slot-System umstellen (nur Content).

## Umfang – Content
- Map Werkstatt mit 12 Slots.
- Pool von ca. 15 Gefahren über alle Kategorien (Stolperstelle, beschädigte Leitung, defekte Schutzvorrichtung, blockierter Fluchtweg, zugestellter Feuerlöscher, defekte Notleuchte, fehlende Kennzeichnung, ungeeignete/defekte PSA am Arbeitsplatz, defekte Leiter, überlastete Steckdosenleiste …) – Liste mit der Fachperson abstimmen.
- 5–6 Ablenker.
- Sicherheitshandbuch als benutzbarer Gegenstand (eigene Formulierungen).
- Dialoge Demir (Auftrag, Meldungen, Nachbesprechung mit T/O/P-Einordnung der eigenen Handlungen), Keller (Zuständigkeit für Investitionen), Telefon externe Fachperson.
- Gates: Maschine mit defekter Schutzvorrichtung einschalten; erfassten blockierten Fluchtweg bis Abschluss ignorieren.
- Evidenzregeln K5, K6, K9, K10 mit Fixtures; Fehlvorstellungen MC-PSA-FIRST, MC-MESSY-IS-DANGEROUS, MC-NOT-MY-JOB.
- Playthroughs: Golden Path für 3 Seeds, «alles melden»-Pfad (Fehlalarme), «nur PSA»-Pfad, Gate-Pfade.

## Akzeptanzkriterien
- [ ] Zwei Versuche mit verschiedenen Seeds haben erkennbar verschiedene Gefahrenbilder.
- [ ] Jede Belegung erfüllt die `require`-Constraints (Seed-Sweep).
- [ ] «Alles melden» führt zu schlechterer Rückmeldung als gezieltes Vorgehen.
- [ ] Die Massnahmenart wird nirgends abgefragt; sie erscheint erst in der Nachbesprechung.
- [ ] `git diff packages/core -- ':!hazards'` enthält keine missionsspezifischen Verzweigungen.
- [ ] Spielzeit 12–18 Minuten.

## Tests
Unit: Belegungsalgorithmus, Constraints, Determinismus. Regel-Fixtures. Playthroughs wie oben. Seed-Sweep 200.
