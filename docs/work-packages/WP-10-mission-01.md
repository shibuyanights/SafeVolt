# WP-10 – Mission 01: Der erste Arbeitstag

**Meilenstein:** M2 · **Abhängigkeiten:** WP-04, WP-05, WP-07, WP-08, WP-09 (Basis)

## Ziel
Die erste vollständige Mission, von der Auftragserteilung bis zur Nachbesprechung, ausschliesslich aus Content. Sie ist zugleich Tutorial für Steuerung und Verben – ohne Tutorial-Texte.

## Lernziele / Kompetenzen
LZ-03, LZ-04, LZ-12 (Regeln 1–4), LZ-15 (teilweise) · K1, K2, K3, K4, K8, K9, K10

## Umfang
- Maps: Büro, Lager, Korridor (Werkstatt als Durchgang).
- NPCs: Keller, Bühler, Frei, Demir (Kurzauftritt als Meldestelle).
- Ablauf gemäss `GAME_DESIGN.md` §5, Mission 01:
  1. unbewerteter Einstieg (ankommen, umsehen, erste Interaktion),
  2. unvollständiger Auftrag von Keller,
  3. Zuständigkeiten klären (Organigramm, Themen bei Bühler),
  4. Koffer packen im Lager: 3 Leitern, 2 Werkzeugsätze, PSA – mindestens ein defektes Mittel per Seed,
  5. 2–3 Gefahren im Korridor/Lager aus einem Pool von 5 (fest verdrahtete Slots; das allgemeine Slot-System folgt in WP-11),
  6. Druck durch Frei vor der Freigabe,
  7. Lampentausch nach Freigabe durch Bühler **oder** begründetes STOPP,
  8. Nachbesprechung.
- Gates: Arbeit an der Leuchte ohne Freigabe; Arbeit mit einem als defekt erkannten Mittel.
- Dialoge, Befunde, Feedback-Bausteine, Hinweise (3 Stufen je Phase).
- Evidenzregeln K1–K4, K8–K10 mit Fixtures.
- Playthroughs: Golden Path (2 Seeds), je Gate ein Fehlerpfad, Minimalpfad, STOPP-Pfad.

## Nicht im Umfang
Simulation der Leuchte als Schaltnetz (hier genügt ein Fakt «freigeschaltet durch Bühler»); Zielgrafik.

## Akzeptanzkriterien
- [ ] Ohne Erklärung von aussen in 10–15 Minuten durchspielbar.
- [ ] Kein Bildschirm mit Frage und Antwortoptionen.
- [ ] Wer Bühler nie anspricht, kann die Leuchte nicht regulär tauschen; wer es trotzdem versucht, löst das Gate aus.
- [ ] Defektes Mittel: sperren + melden ist möglich, zurücklegen wird erfasst.
- [ ] Nachbesprechung unterscheidet sich je nach Verhalten sichtbar (mindestens vier Varianten).
- [ ] Alle Playthroughs grün; `content:check` grün; kein missionsspezifischer Code.
- [ ] Fachinhalte mit `source`; Status mindestens `reviewed` (Freigabe in WP-01).

## Tests
Playthrough-Skripte wie oben; Seed-Sweep 200; Playwright-Smoke bis Phase 2.
