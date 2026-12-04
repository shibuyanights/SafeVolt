# ADR-0006: Assessment als Evidenzregeln über den Event-Log, nur im Client

**Status:** vorgeschlagen · **Datum:** 2026-12-04

## Kontext

Bewertung soll auf tatsächlichen Handlungen beruhen, Fehlvorstellungen sichtbar machen und formatives Feedback ermöglichen. Der Stack hat zwei Sprachen (TS im Client, Python im Server).

## Entscheid

1. Jede Zustandsänderung im Core erzeugt ein Event. Der Event-Log eines Versuchs ist die einzige Datengrundlage der Bewertung.
2. **Evidenzregeln** sind Content (YAML) in derselben Bedingungs-DSL wie Quests, ergänzt um Sequenz-Operatoren. Sie erzeugen **Observations** (`shown | missed | violated | not_applicable`, Schweregrad, optionale Fehlvorstellung, Beleg-Events).
3. Die Auswertung läuft **ausschliesslich im TS-Core** (Client). Der Server speichert Events und Observations und aggregiert per SQL. Es gibt keine zweite Implementierung der Regeln in Python.
4. Kompetenzstatus wird mit einer einfachen, erklärbaren Schwellenregel berechnet (siehe `ASSESSMENT_ENGINE.md` §5), nicht mit einem probabilistischen Modell.
5. Eventformat ist xAPI-ähnlich, aber eigenständig. Ein xAPI-Export ist später als Abbildung möglich.

## Konsequenzen

- (+) Eine Implementierung, eine Wahrheit; Regeln sind mit Event-Fixtures testbar.
- (+) Rohdaten bleiben erhalten: Regeln können geändert und alte Versuche neu ausgewertet werden (per Node-Skript mit dem TS-Core).
- (+) Lehrpersonen können nachvollziehen, *warum* ein Status vergeben wurde (Beleg-Events).
- (−) Manipulierbar durch technisch versierte Lernende. Akzeptiert: formatives Instrument ohne Notenrelevanz. Falls sich das ändert → Re-Evaluation serverseitig mit demselben TS-Core unter Node.
- (−) Wenige Gelegenheiten pro Kompetenz → Status ist ein Hinweis, kein Messwert. Im Dashboard so beschriftet.

## Alternativen

- **Punkte pro Mission:** einfach, sagt nichts über Fehlvorstellungen. Verworfen.
- **Serverseitige Auswertung in Python:** doppelte Regel-Engine. Verworfen.
- **xAPI + LRS:** Standardkonform, aber zusätzlicher Dienst und Datenmodell ohne Nutzen im MVP. Verworfen.
- **BKT / IRT:** braucht mehr Daten und Kalibrierung, als ein MVP hat. Nach dem Pilot neu bewerten.
