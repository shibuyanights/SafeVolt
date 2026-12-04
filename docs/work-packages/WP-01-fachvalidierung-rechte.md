# WP-01 – Fachvalidierung und Rechteklärung

**Meilenstein:** Start M0, Abschluss vor M7 · **Abhängigkeiten:** keine · **Art:** kein Code, kritischer Pfad

## Ziel
Alle Fachinhalte der MVP-Missionen sind gegen den aktuellen Stand geprüft und freigegeben; die Nutzung des Lehrmittels ist geklärt.

## Umfang
1. **Rechte:** Anfrage an den Verlag des Lehrmittels (Nutzung als fachliche Grundlage, Nennung, evtl. Kooperation). Grundsatz unabhängig von der Antwort: keine Übernahme von Texten oder Bildern. Gleiches für Suva-Material.
2. **Reviewer gewinnen:** mindestens eine Fachlehrperson Elektro; wünschenswert eine Person aus einem Lehrbetrieb (Kopas/SiBe).
3. **Aktuelle Quellen beschaffen** und in `docs/sources.md` verzeichnen: Suva 84042.D und 88814.D (5 + 5), ESTI-Weisung 407 in der gültigen Version, aktueller Bildungsplan Elektroinstallateur/in EFZ und Montage-Elektriker/in EFZ, Unterlagen der Branchenlösung.
4. **Validierungsliste V1–V11** (`CURRICULUM_MAPPING.md` §5) abarbeiten; Ergebnis je Punkt dokumentieren.
5. **Mapping auf den neuen Bildungsplan** (V8) als zusätzliche Spalte im Curriculum Mapping.
6. **Modellreview** der Schaltnetz-Simulation (ADR-0005) vor WP-13.
7. **Review je Mission:** generiertes Dokument «Das Spiel behauptet…» → Freigabe → `validation: approved`.
8. **Datenschutz/Betrieb:** Abstimmung mit Schulleitung zu Hosting, Pseudonymen, Aufbewahrung (Grundlage für WP-15).

## Akzeptanzkriterien
- [ ] Schriftliche Rückmeldung des Verlags liegt vor oder der Verzicht auf jede Bezugnahme ist entschieden.
- [ ] V1–V4 und V9 geklärt, bevor WP-13 beginnt.
- [ ] V3 ergibt eine klare Aussage, welche Handlungen die Spielfigur in Mission 03 ausführen darf.
- [ ] Alle in MVP-Missionen referenzierten Fachdateien stehen auf `approved` (Name, Datum).
- [ ] `pnpm content:check --release` ist grün.

## Tests
Entfällt (Review-Protokolle in `docs/reviews/`).

## Risiko
Verfügbarkeit der Fachpersonen. Früh anfragen, Reviews in kleinen Portionen (eine Mission = ca. eine Stunde).
