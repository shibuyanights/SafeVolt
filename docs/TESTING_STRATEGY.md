# Testing Strategy

Vier Dinge können falsch sein: der Code, der Content, die Fachinhalte, das Spielerlebnis. Jedes braucht eine eigene Prüfung.

## 1. Übersicht

| Ebene | Werkzeug | Prüft | Läuft |
|---|---|---|---|
| Core-Unit | Vitest | Reducer, Bedingungen, Effekte, Simulation, Evidenzregeln | bei jedem Commit |
| Content-Validierung | `tools/content-validator` | Schema, Referenzen, Erreichbarkeit, Validierungsstatus | bei jedem Commit |
| Playthrough (headless) | Vitest + `tools/playthrough-runner` | Missionen als Command-Skripte gegen den Core | bei jedem Commit |
| View-Smoke | Playwright | Spiel startet, Bewegung, eine Interaktion, Speichern/Laden | vor Merge |
| API | pytest + Testcontainer-Postgres | Auth, Event-Batch idempotent, Aggregations-Views | ab M6 |
| Fachvalidierung | Review durch Fachperson | Regeln, Grenzwerte, Evidenzregeln | je Mission, vor Pilot |
| Playtest | Beobachtung + Kurzinterview | Verständlichkeit, Spass, Lernhandlungen | M3, M5, M7 |

Bewusste Verteilung: viel im Core (schnell, deterministisch), wenig im Browser (langsam, fragil). Die Headless-Architektur existiert genau dafür.

## 2. Core-Tests

- **Simulation:** tabellengetriebene Tests – Netz, Schaltzustände → erwartete Spannung je Knoten. Pflichtfälle: Doppeleinspeisung, Wiedereinschalten trotz Schloss (muss scheitern), Messung mit defektem Prüfer zeigt 0 an spannungsführendem Knoten, Messung nur einpolig.
- **Bedingungs-DSL:** jeder Operator, inkl. `sequence`, `after/before`, `count`.
- **Determinismus:** gleicher Seed + gleiche Commands → identischer State-Hash und Event-Log (Property-Test).
- **Snapshot/Restore:** Checkpoint laden ergibt denselben Zustand wie Neu-Durchspielen bis dorthin.

## 3. Content-Validierung (`pnpm content:check`)

1. Alle YAML-Dateien gegen Zod-Schemas.
2. Referenzen: jede ID existiert; jedes Tiled-`ref`/`slot` hat Content; jeder Slot einer Mission existiert in der Karte.
3. Jedes Lernziel trägt einen Abdeckungsstatus (`assessed`, `partial`, `not_assessable`, CURRICULUM_MAPPING §4): `assessed`/`partial` sind mindestens einer Kompetenz zugeordnet, `partial`/`not_assessable` begründet. Zuordnung zu Missionen und Kriterien prüft der Validator, sobald es Missionen und Evidenzregeln gibt (WP-07, WP-09).
4. Jede Textreferenz existiert in `texts/de.yaml`; kein «ß».
5. `--release`: jede von MVP-Missionen referenzierte Fachdatei hat `validation: approved`.

## 4. Playthrough-Tests

Pro Mission liegen Skripte in `content/missions/__playthroughs__/`:

```yaml
mission: mission.m03_dangerous_job
seed: 1042                      # double_feed, tester_01 = dead_battery, buehler available
commands:
  - { type: talk, npc: keller }
  - { type: choose_topic, topic: topic.who_is_responsible }
  # …
expect:
  outcome: completed
  observations:
    - { criterion: K7.verify_dead, outcome: shown }
    - { criterion: K3.defect_tagged, outcome: shown }
  no_events: [violation.critical]
```

Pflicht pro Mission:

| Skript | Erwartung |
|---|---|
| Golden Path je Variante | Outcome `completed`, alle Kriterien `shown` |
| Je Gate ein Fehlerpfad | `violation.critical`, Rücksprung zum Checkpoint, passende Fehlvorstellung |
| Minimalpfad | Nur `required`-Ziele → Abschluss möglich, aber `missed`-Observations vorhanden |
| «Abkürzung lohnt nicht» | Für jede auslassbare Sicherheitsmassnahme: XP/Vertrauen/Fortschritt sind nie höher als im Golden Path |
| Begründetes STOPP | wo vorgesehen: Outcome `stopped_justified` |
| Seed-Sweep | 200 Seeds: jede Mission ist lösbar, kein Zustand ohne Ausweg |

Der Test «Abkürzung lohnt nicht» ist die automatisierte Form der zentralen Anforderung aus dem Projektauftrag.

## 5. Evidenzregeln

Jede Regel hat Fixtures: Event-Sequenz → erwartete Observations. Mindestens: korrekt, je Teilfehler einzeln, Kombination, nicht anwendbar. Regeln ohne Fixtures lassen `content:check` scheitern.

## 6. Fachvalidierung

- Reviewer: mindestens eine Fachperson (Berufsfachschullehrperson Elektro oder Sicherheitsfachperson), idealerweise zusätzlich jemand aus einem Lehrbetrieb.
- Gegenstand: Validierungsliste V1–V11, alle Evidenzregeln, alle Feedback-Textbausteine, Unfallszenen.
- Verfahren: Review-Dokument je Mission (aus Content generiert: «Das Spiel behauptet Folgendes…»), Freigabe setzt `validation: approved` mit Name und Datum.
- Änderungen an freigegebenen Dateien setzen den Status automatisch auf `reviewed` zurück (CI-Check über Git-Diff).

## 7. Playtests

| Zeitpunkt | Wer | Fragen |
|---|---|---|
| M3 (nach Mission 01) | 3–5 Lernende, 1 Lehrperson | Verstehen sie ohne Erklärung, was zu tun ist? Untersuchen sie von sich aus? Fragen sie nach? Nennen sie es ein Spiel? **Go/No-Go für das Themen-Dialogsystem und die Nahansicht.** |
| M5 (nach Mission 03) | 5–8 Lernende | Wird die Sicherheitsregel-Sequenz verstanden oder erraten? Wie wird die Unfallanalyse aufgenommen? Hält der Druck von Frei? |
| M7 (Pilot) | eine Klasse, eine Doppellektion | Betrieb im Schulnetz, Dashboard-Nutzen, Spielzeit, zweiter Versuch besser als erster? |

Methode: Bildschirm + lautes Denken, keine Hilfe ausser dem Hinweis-System, fünf Fragen danach. Auswertung als kurze Befundliste in `docs/playtests/`.

## 8. Nichtfunktional

- **Performance:** mindestens 30 fps auf der Qualitätsstufe «leicht» am Referenzgerät (WP-21, T4; Stufe «voll» wird mitgemessen); Bundle < 15 MB; Start < 5 s im LAN.
- **Browser:** aktuelle Chrome/Edge/Firefox/Safari, Desktop. Kein Mobile.
- **Zugänglichkeit (Minimum):** vollständig per Tastatur spielbar; Sicherheitsinformation nie nur über Farbe (Form + Symbol); Schriftgrösse einstellbar; Blitz-Effekt der Unfallszene abschaltbar.
- **Robustheit:** Tab schliessen und wieder öffnen → Fortsetzung am Checkpoint; Offline-Spiel mit späterem Sync (ab M6).
