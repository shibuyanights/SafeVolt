# WP-12 – Simulation Engine

**Meilenstein:** M5 · **Abhängigkeiten:** WP-02, WP-06, WP-22 (Ansicht; Core-Teil kann parallel zu WP-10/11 laufen)

## Ziel
Schaltnetz-Simulation gemäss ADR-0005 als Core-Modul mit Anlagenansicht.

## Umfang – Core
- Modul `sim`: Graph aus Knoten, Quellen, Elementen; abgeleitete Grössen `energised`, `isolated`, `secured`, `earthed`, `neighbours_covered`.
- Commands (über `operate`/`use`): Element öffnen/schliessen/entfernen/einsetzen; Schloss und Schild anbringen/entfernen; Prüfer an Knoten anwenden (`all_poles`); Prüfer an bekannter Spannung testen; Erdungsgarnitur anbringen (Reihenfolge Erde → aktive Teile); Abdeckung anbringen; Tür/Abdeckung der Anlage öffnen.
- Regeln: verriegelte Elemente nicht schaltbar; entfernte Sicherung liegt im Inventar; defekter Prüfer verfälscht die Anzeige gemäss Variante.
- NPC-Schalthandlungen als Effekte (für «Reto schaltet wieder ein»).
- Events: `sim.element_operated`, `sim.locked`, `sim.tagged`, `sim.tester_proved`, `sim.measured` (mit `displayed`, `actual`), `sim.earthed`, `sim.covered`, `sim.door_opened`.
- Benannte Checks für Quests und Assessment.
- Varianten einer Installation (z. B. zweite Einspeisung).

## Umfang – View
- **Anlagenansicht** nach dem Ansatz der Nahansichten (WP-22, ADR-0016):
  - Frontansicht der Verteilung als 3D-Ansicht desselben Modells im DOM-Overlay, feste Kamera.
  - Schaltgeräte, Schlösser und Schilder sind benannte Modellteile, bedienbar per Auswahl mit Tastatur oder Maus (Raycast).
  - Inventargegenstände werden per Auswahl plus Klick/Taste angewendet.
  - Das Schema an der Tür ist ein untersuchbares Objekt.
- Ersetzt die frühere `InstallationScene` (Phaser, ADR-0002 → ADR-0015).
- Keine Anzeige des Spannungszustands ausser über den Prüfer.

## Nicht im Umfang
Ströme, Spannungswerte, mehrpolige Knoten, Schutzorgan-Auslösung, Prüfmessungen nach NIN.

## Akzeptanzkriterien
- [ ] Doppeleinspeisung: Arbeitsstelle bleibt `energised`, solange nur das Netz freigeschaltet ist.
- [ ] Ein abgeschlossenes Element kann weder vom Spieler noch per NPC-Effekt geschaltet werden.
- [ ] Defekter Prüfer zeigt 0 an spannungsführendem Knoten; nach `tester_proved` an bekannter Spannung ist der Defekt für den Spieler erkennbar.
- [ ] Eine neue Anlage (anderer Graph) funktioniert ohne Codeänderung.
- [ ] Modell von der Fachperson gesichtet (WP-01, Punkt 6); Vereinfachungen dokumentiert.
- [ ] Vollständig per Tastatur bedienbar.

## Tests
Tabellengetriebene Unit-Tests (Netz × Schaltzustand → Knotenstatus), mind. 30 Fälle inkl. Ringe und Mehrfachquellen. Property-Test: Öffnen eines Elements macht nie einen Knoten spannungsführend. Fixtures für alle Checks.
