# Progress

Laufendes Protokoll. Nach jedem Arbeitspaket aktualisieren: Status, Datum, Abweichungen, nächster Schritt.

## Stand

**Phase:** Planung abgeschlossen, Implementierung nicht begonnen.
**Nächster Schritt:** Offene Entscheidungen unten klären → WP-00 und WP-01 starten.

## Meilensteine

| # | Meilenstein | Status |
|---|---|---|
| M0 | Fundament | offen |
| M1 | Walking Skeleton | offen |
| M2 | Mission 01 spielbar | offen |
| M3 | Playtest 1 – Go/No-Go | offen |
| M4 | Mission 02 | offen |
| M5 | Mission 03 | offen |
| M6 | Backend und Dashboard | offen |
| M7 | Pilot | offen |

## Arbeitspakete

| WP | Titel | Status | Abgeschlossen |
|---|---|---|---|
| 00 | Repo, Tooling, CI | offen | |
| 01 | Fachvalidierung und Rechteklärung | offen | |
| 02 | Core: State, Commands, Events, Save | offen | |
| 03 | Welt und Rendering | offen | |
| 04 | Interaktion und Nahansicht | offen | |
| 05 | Dialogue Engine | offen | |
| 06 | Content-Pipeline | offen | |
| 07 | Quest Engine | offen | |
| 08 | Inventar und Items | offen | |
| 09 | Assessment Engine | offen | |
| 10 | Mission 01 | offen | |
| 11 | Gefahrensystem und Mission 02 | offen | |
| 12 | Simulation Engine | offen | |
| 13 | Mission 03 | offen | |
| 14 | Ereignisse und Progression | offen | |
| 15 | Backend, Auth, Persistenz | offen | |
| 16 | Lehrpersonen-Dashboard | offen | |
| 17 | Grafik, Audio, UI-Feinschliff | offen | |
| 18 | Playtests und Pilot | offen | |

## Offene Entscheidungen (brauchen den Auftraggeber)

| # | Frage | Bis | Vorschlag |
|---|---|---|---|
| D1 | Darf das Lehrmittel als fachliche Grundlage genutzt und genannt werden? Kontakt zum Verlag? | M0 | früh anfragen; Spiel übernimmt keine Texte/Bilder |
| D2 | Wer übernimmt die Fachvalidierung (V1–V11)? | M0 | eine Fachlehrperson Elektro + eine Person aus einem Lehrbetrieb |
| D3 | Zielberuf und Lehrjahr? Mapping auf alten oder neuen Bildungsplan? | M2 | beides führen, neuer Bildungsplan massgebend für Lehrbeginn ab 2026 |
| D4 | Was darf die Spielfigur in Mission 03 selbst ausführen (V3)? | vor WP-13 | Freischalten unter Aufsicht nach ausdrücklicher Berechtigung; fachlich bestätigen lassen |
| D5 | Wer produziert die Grafik? Budget? | M2 | siehe `ASSET_STRATEGY.md` §5 |
| D6 | Repository öffentlich oder privat? | vor erstem Asset-Kauf | privat bis Pilot |
| D7 | Hosting und Datenschutz: Schulserver? Wer ist verantwortlich? | vor M6 | Hosting an der Schule, Abstimmung mit Schulleitung |
| D8 | Playtest-Zugang: welche Klasse, wann? | M2 | Termin für M3 früh fixieren |

## Validierungsstatus Fachinhalte

Siehe `CURRICULUM_MAPPING.md` §5. Stand: V1–V11 offen.

## Protokoll

| Datum | Eintrag |
|---|---|
| 2026-12-04 | Lehrmittel (Kapitel 1, 16 Seiten) und Projektauftrag analysiert. Planungsdokumente, 9 ADRs und 19 Arbeitspakete erstellt. |
