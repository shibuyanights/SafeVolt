# WP-14 – Ereignisse und Progression

**Meilenstein:** M5 · **Abhängigkeiten:** WP-07, WP-10

## Ziel
Die Welt reagiert zwischen und während Missionen; Fortschritt ist sichtbar, ohne Tempo oder Abkürzungen zu belohnen.

## Umfang – Dynamische Ereignisse
- Core-Modul `events`: Regeln `when` (Bedingung) → `chance` → `effects`, ausgewertet bei Phasenwechseln und Raumwechseln, per Seed.
- Zwei Ereignisse im MVP:
  - **Defektes Arbeitsmittel:** Variante einer Item-Instanz wechselt zwischen Versuchen.
  - **Personalausfall:** ein NPC ist abwesend → Zuständigkeit muss neu geklärt werden; Auftragstafel zeigt verschobene Termine (LZ-02).
- Ereignisse sind pro Mission zugelassen oder gesperrt (`allowed_events`).

## Umfang – Progression
- Vertrauen je NPC (ganzzahlig, klein), steuert Themen und Berechtigungen.
- Betriebssicherheit als abgeleiteter Wert aus offenen Gefahren-Fakten.
- Karrierestufe 1–2 (Schwelle über abgeschlossene Missionen, nicht über Tempo); Anrede/Badge ändern sich.
- XP nur als interne Schwelle; Vergabe je Outcome, identisch für `completed` und `stopped_justified`.
- 5–8 Achievements für Verhalten («Hat nachgefragt», «STOPP gesagt», «Prüfer geprüft»); keine für Tempo, keine für Unfälle.
- Journal-Seite «Rückmeldung» (Sätze statt Zahlen).
- Auftragstafel im Büro als Missionsauswahl (inkl. Wiederholen mit neuem Seed).

## Nicht im Umfang
Budget, Arbeitsqualität, Karrierestufen 3–5, Brandalarm, Stromausfall, Rangliste.

## Akzeptanzkriterien
- [ ] Ereignisse sind deterministisch je Seed und in Playthroughs testbar.
- [ ] Kein Ereignis kann eine Mission unlösbar machen (Seed-Sweep).
- [ ] Automatisierter Test: für jede Mission gilt XP(Abkürzungspfad) ≤ XP(Golden Path) und Vertrauen(Abkürzung) ≤ Vertrauen(Golden Path).
- [ ] Kein UI-Element zeigt eine Zeitmessung oder einen Vergleich mit anderen.
- [ ] Wiederholen einer Mission erzeugt einen neuen Versuch mit neuem Seed.

## Tests
Unit: Ereignisregeln, Schwellen. Playthroughs mit erzwungenen Ereignissen. Monotonie-Test (oben).
