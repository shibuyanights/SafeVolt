# ADR-0005: Elektrosimulation als Schaltnetz-Graph

**Status:** vorgeschlagen · **Datum:** 2026-12-04

## Kontext

Die Sicherheitsregeln sollen angewendet, nicht abgefragt werden; Anlagen brauchen nachvollziehbare Zustände, die der Spieler verändert. Eine physikalisch vollständige Simulation ist Non-Goal. Ein rein geskripteter Ablauf («klicke 1, 2, 3») wäre ein Quiz mit Schaltern.

## Entscheid

Eine Anlage ist ein ungerichteter Graph:

- **Knoten:** Anlageteile (Sammelschiene, Abgang, Arbeitsstelle).
- **Quellen:** an Knoten, aktiv/inaktiv (Netz, USV, PV).
- **Elemente:** Kanten mit Zustand `closed | open | removed`, optional `lockable`, `locked`, `tagged` (LS, Hauptschalter, Sicherung, Steckverbindung).
- **Zusätze je Knoten:** `earthed`, `covered`, mehrpolig vereinfacht als ein Flag `all_poles` bei der Messung.

Abgeleitet (nie gespeichert):

- `energised(node)` = erreichbar von einer aktiven Quelle über geschlossene Elemente.
- `isolated(node)` = nicht `energised`.
- `secured(node)` = jedes offene Element auf jedem Pfad Quelle → Knoten ist `locked`/`tagged` oder `removed` und im Inventar.
- `measure(node, tester)` = `energised(node)`, ausser der Prüfer hat einen Defekt (`reads_zero`) → zeigt 0.
- `tester_proved` = Prüfer wurde an einem bekannt spannungsführenden Punkt getestet.

Schalthandlungen sind Commands (`operate`, `use padlock on q5`, `use tester on out_3`), die Events erzeugen. Verriegelte Elemente lassen sich nicht schalten. NPC-Aktionen können Elemente schalten (Reto will wieder einschalten) – scheitert am Schloss, gelingt ohne.

Keine Ströme, Spannungswerte, Impedanzen, Selektivität. Kurzschlussstrom/PSA-Stufe ist ein **Attribut** der Anlage aus dem Content (Validierung V1), kein Rechenergebnis.

## Konsequenzen

- (+) Emergentes Verhalten: eine übersehene zweite Einspeisung hält die Arbeitsstelle unter Spannung, ohne dass das jemand skriptet.
- (+) Neue Anlagen sind reine Daten.
- (+) Klein: Erreichbarkeitssuche auf < 30 Knoten, vollständig unit-testbar.
- (−) Vereinfachung kann falsche Vorstellungen fördern (z. B. Mehrpoligkeit als Flag). Gegenmassnahme: Fachreview des Modells **vor** WP-13; Vereinfachungen in der Nachbesprechung benennen.
- (−) Nicht geeignet für Mess- und Prüfaufgaben (Schleifenimpedanz, Isolationsmessung). Dafür bräuchte es ein anderes Modul – ausserhalb MVP.

## Alternativen

- **Geskriptete Schrittfolge:** billig, aber genau das verkleidete Quiz. Verworfen.
- **Netzwerkanalyse (Knotenpotenziale):** fachlich reizvoll, für Arbeitssicherheit ohne Mehrwert, hoher Aufwand. Verworfen (Non-Goal).
- **Mehrpolig explizit (L1/L2/L3/N als Knoten):** realistischer; verdreifacht Content und UI. Zurückgestellt, bis ein Lernziel es verlangt.
