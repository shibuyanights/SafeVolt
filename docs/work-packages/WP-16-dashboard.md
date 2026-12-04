# WP-16 – Lehrpersonen-Dashboard

**Meilenstein:** M6 · **Abhängigkeiten:** WP-09, WP-15

## Ziel
Eine Lehrperson erkennt nach einer Lektion in zwei Minuten, was die Klasse noch nicht verstanden hat und wer Unterstützung braucht.

## Umfang
- `apps/dashboard` (React), ausgeliefert unter `/teacher`. Hier ist nüchterne, klare Darstellung richtig – das Verbot von Dashboard-Ästhetik gilt für das Spiel, nicht für dieses Werkzeug.
- SQL-Views und Endpunkte: `v_class_misconception`, `v_class_competency`, `v_learner_progress`, `v_attempts`.
- **Ansicht Klasse (Startseite):**
  - «Das sollten Sie besprechen»: Top-3-Fehlvorstellungen mit Anzahl Betroffener, typischer Spielsituation und Besprechungsvorschlag (Text aus Content).
  - Kompetenzraster Lernende × K1–K11 mit Status (nicht beobachtet / kritisch / unsicher / im Aufbau / gefestigt) – Form **und** Farbe.
  - Missionsstand, Versuche, Hinweise, kritische Verstösse je Mission.
- **Ansicht Lernende/r:** Kompetenzverlauf, Versuche mit Outcome, Liste der Beobachtungen mit Beleg (lesbare Ereignisfolge), Hinweise.
- **Lernziele:** Abdeckung LZ-01…15; LZ-04…09 als «im Spiel nicht belegbar» ausgewiesen.
- Klassenverwaltung: anlegen, Code anzeigen, PIN zurücksetzen, Pseudonym ändern, löschen.
- Export CSV/JSON je Klasse.
- Erläuterungstexte: Bedeutung der Status, Grenzen der Aussagekraft, «formativ, keine Note».

## Nicht im Umfang
Echtzeit-Ansicht, Notenvorschläge, Vergleich zwischen Klassen/Schulen, Eltern-/Betriebszugang, Diagramm-Bibliothek über einfache Balken hinaus.

## Akzeptanzkriterien
- [ ] Jede der zehn Anforderungen aus dem Auftrag (individueller Fortschritt … klassenweite Schwierigkeiten) ist einer sichtbaren Stelle zugeordnet (Tabelle in `ASSESSMENT_ENGINE.md` §7 abgehakt).
- [ ] XP und Spielzeit erscheinen nirgends als Leistungsindikator.
- [ ] Jeder Status ist bis zur Ereignisfolge nachvollziehbar (Drill-down).
- [ ] Eine Lehrperson findet im Test ohne Einführung die zwei häufigsten Fehlvorstellungen der Klasse.
- [ ] Lehrperson sieht ausschliesslich eigene Klassen.
- [ ] Benutzbar auf Laptop und Beamer (Schriftgrösse, Kontrast).

## Tests
pytest für Views mit Seed-Daten (bekannte Events → erwartete Aggregate). Playwright: Login, Klassenübersicht, Drill-down, Export. Usability-Test mit einer Lehrperson (Teil von WP-18c).
