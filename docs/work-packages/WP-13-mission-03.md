# WP-13 – Mission 03: Der gefährliche Auftrag

**Meilenstein:** M5 · **Abhängigkeiten:** WP-11, WP-12, WP-01 (V1–V4, V9 geklärt)

## Ziel
Die Mission, in der alles zusammenkommt: Auftrag unter Druck beurteilen, Berechtigung klären, vorbereiten, spannungsfreien Zustand herstellen, arbeiten, kontrolliert wieder in Betrieb nehmen – oder stoppen.

## Lernziele / Kompetenzen
LZ-11, LZ-12, LZ-13, LZ-14 · K1, K2, K3, K4, K7, K8, K11

## Umfang
- Map Elektrozentrale; Installation `inst.uv_workshop` mit Varianten `single_feed` / `double_feed`.
- Missionsdatei gemäss Beispiel in `QUEST_ENGINE.md` §4; Varianten: Prüfer defekt/intakt, Bühler erreichbar/nicht erreichbar, Sperrschloss vorhanden/fehlt im Lager.
- PSA-Anforderung der Anlage aus Content (nach V1 freigegebene Werte); PSA-Schrank mit passender, zu schwacher und beschädigter Ausrüstung.
- Dialoge: Keller (Kundendruck), Frei (schlägt Arbeit unter Spannung vor, will später wieder einschalten), Bühler (Berechtigung, Aufsicht, Nachbesprechung).
- Gates: Arbeit an spannungsführender Arbeitsstelle; Schalthandlung ohne Berechtigung; Wiedereinschalten während laufender Arbeit.
- Unfallszene (nüchtern, kurz, Blitzeffekt abschaltbar) und Unfallanalyse mit Folgen im Betrieb.
- Arbeitsschritt selbst: eine einfache Interaktion (Abgang ersetzen), kein Minispiel.
- Wiederinbetriebnahme: Kontrolle/Dokumentation als eigener Schritt; Rückbau der Massnahmen.
- Evidenzregeln K7 (alle Kriterien), K4 (`ppe_level_matches`), K8, K11 mit Fixtures; Fehlvorstellungen MC-AUTHORITY, MC-SWITCH-OFF-IS-SAFE, MC-TESTER-TRUST, MC-SINGLE-SOURCE, MC-LOCK-OPTIONAL.
- Playthroughs: Golden Path je Variantenkombination (mind. 4), je Gate ein Pfad, je auslassbare Regel ein «Abkürzung lohnt nicht»-Pfad, STOPP-Pfad (Bühler nicht erreichbar), unbegründetes STOPP.

## Akzeptanzkriterien
- [ ] Das HUD zeigt in der Phase «sicher machen» keine Teilschritte.
- [ ] In `double_feed` führt Freischalten nur des Netzes + Arbeitsbeginn zum Gate; die Unfallanalyse zeigt die übersehene Einspeisung.
- [ ] In der Variante «Bühler nicht erreichbar» ist STOPP der einzige erfolgreiche Abschluss und gleich viel wert wie `completed`.
- [ ] Reto kann eine korrekt gesicherte Anlage nicht einschalten; eine ungesicherte schon.
- [ ] Kein Pfad, auf dem das Auslassen einer Massnahme XP, Vertrauen oder Fortschritt erhöht.
- [ ] Alle Fachinhalte `approved`; Hinweis «keine Befähigung für reale Arbeiten» in der Nachbesprechung.
- [ ] Spielzeit 15–20 Minuten.

## Tests
Playthroughs wie oben; Regel-Fixtures; Seed-Sweep 200; Playwright-Smoke der Anlagenansicht.

## Risiko
Fachliche Korrektheit der Abläufe (V3!). Ohne Freigabe kein Start dieses Pakets über Platzhalterwerte hinaus.
