# Vision

## Ein Satz

SafeVolt ist ein Low-Poly-3D-Spiel mit Cel-Shading und fester Kamera schräg von oben, in dem Lernende einen Berufsalltag in einem Elektrobetrieb erleben und Arbeitssicherheit dadurch lernen, dass sichere Entscheidungen die einzige Art sind, im Spiel voranzukommen.

## Problem

Arbeitssicherheit wird in der Berufsfachschule überwiegend deklarativ vermittelt: Regeln benennen, Abkürzungen zuordnen, Lücken ausfüllen. Unfälle passieren aber selten, weil jemand die fünf Sicherheitsregeln nicht aufsagen kann. Sie passieren, weil unter Zeitdruck, bei unklarem Auftrag oder gegenüber einer Autoritätsperson die Regel nicht **angewendet** wird. Genau diese Situationen lassen sich im Schulzimmer nicht üben – in einem Spiel schon.

## Zielgruppe

- **Primär:** Lernende Elektroinstallateur/in EFZ und Montage-Elektriker/in EFZ, ca. 15–20 Jahre, 1. Lehrjahr. Spielerfahrung vorhanden, geringe Toleranz für «Lernspiel»-Ästhetik.
- **Sekundär:** Lehrpersonen an Berufsfachschulen, die formative Hinweise für den Unterricht brauchen.

## Was das Spiel leisten soll

1. **Handlungskompetenz statt Abfragewissen.** Jede bewertete Kompetenz wird an einer Handlung in der Spielwelt beobachtet.
2. **STOPP sagen üben.** Aufträge hinterfragen, Zuständigkeit klären, unsichere Arbeit verweigern – auch gegen Druck von NPCs.
3. **Konsequenzen erfahrbar machen.** Fehler haben sichtbare Folgen für Personen, Betrieb und Kollegen, ohne zu schockieren.
4. **Lehrpersonen informieren.** Nicht «wie viele Punkte», sondern «welche Fehlvorstellung hat die Klasse».

## Was es bewusst nicht ist

- Kein Ersatz für Instruktion im Lehrbetrieb, üK oder das Lehrmittel. Deklaratives Wissen (z. B. Aufbau der EKAS) wird im Spiel verankert, aber nicht abschliessend geprüft – siehe `CURRICULUM_MAPPING.md`, Abschnitt «Ehrliche Grenzen».
- Keine Zertifizierung, kein summatives Prüfungsinstrument.
- Kein Simulator für reale Schalthandlungen.
- Keine freie Kamera und keine offene 3D-Welt: Die Darstellung ist 3D, die Kamera ist fest und die Welt besteht aus wenigen abgeschlossenen Räumen.

## Designprinzipien

| Prinzip | Bedeutung |
|---|---|
| Handlung vor Dialog | Kompetenz zeigt sich durch Tun (untersuchen, sperren, messen, melden, verweigern), nicht durch Auswahl einer Antwort. |
| Sicherheit ist Rahmen, nicht Ressource | Es gibt keinen Spielzustand, in dem Abkürzen sich lohnt. |
| Mehrdeutigkeit ist Absicht | NPCs geben unvollständige Aufträge. Nachfragen ist eine Spielhandlung. |
| Nicht alles ist gefährlich | Wer alles meldet, verliert Glaubwürdigkeit. Beurteilen heisst unterscheiden. |
| Fehler sind Lernmaterial | Nach einem kritischen Fehler: Konsequenz sehen, Ablauf analysieren, am Checkpoint neu ansetzen. |
| Kein Tempo-Anreiz | Zeitdruck entsteht erzählerisch durch NPCs, nie durch Timer mit Belohnung. |

## Erfolgskriterien MVP

| Kriterium | Messung |
|---|---|
| Spielbarkeit | Drei Missionen ohne Anleitung durchspielbar; Median-Spielzeit 35–50 min gesamt |
| Akzeptanz | In Playtests beschreiben ≥ 70 % der Lernenden es spontan als «Spiel» und nicht als «Lernprogramm» |
| Lernwirkung (Indikator) | Bei wiederholter Mission mit anderer Gefahrenverteilung sinkt die Zahl kritischer Verstösse |
| Nutzen für Lehrpersonen | Lehrperson kann nach einer Lektion die zwei häufigsten Fehlvorstellungen der Klasse benennen |
| Fachliche Korrektheit | Alle Inhalte der MVP-Missionen im Status `approved` durch eine Fachperson |
| Betrieb | `docker compose up` auf einem Schulserver, keine externen Abhängigkeiten |

## Langfristig

Dieselbe Engine trägt weitere Themen (Chemie/Gefahrstoffe, Brandschutz, ICT-Support, Cybersecurity), indem nur `content/`, Maps und Assets ausgetauscht werden. Dieser Anspruch wird im MVP nicht durch Abstraktion auf Vorrat eingelöst, sondern dadurch, dass Mission 02 und 03 ohne Änderung an Mission-01-Code entstehen müssen.
