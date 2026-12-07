# ADR-0013: Wissen und Wahrheit getrennt; Ansichten im Core

**Status:** vorgeschlagen · **Datum:** 2026-12-04

## Kontext

Mit WP-04 bekommen Weltobjekte einen verborgenen Zustand (Variante, z. B. «gerissene Sprosse») und prüfbare Stellen. Der Spieler soll Defekte durch Untersuchen erkennen, nicht durch Hinweise aus Weltsprite, Verb-Menü, Journal oder Nahansicht. Gleichzeitig müssen Gates (WP-07) und Evidenzregeln (WP-09) den wahren Zustand kennen, z. B. «Arbeit mit defektem Mittel» oder «Gefahr vorhanden, aber nicht geprüft».

## Entscheid

1. **Wahrheit und Wissen liegen getrennt im State:** `objects[ref].variant` (Wahrheit) und `objects[ref].inspected[point]` (Wissen, erst nach einer Prüfung). Die Variante ist über `readFact` nicht lesbar.
2. **Zwei Auswertungskontexte für Bedingungen:**
   - **`knowledge`:** sieht Fakten, Befunde und `inspected` (Checks `object.inspected`, `object.observed`, `finding.exists`). Gilt für **Verb-`when`, Darstellungsregeln, Journal und später Dialog-Themen**.
   - **`truth`:** darf zusätzlich Checks mit `scope: truth` nutzen, derzeit `object.actual {target, point?, state}`. **Nur für Gates und Evidenzregeln.**
   - Jeder benannte Check deklariert seinen Kontext. Ein Truth-Check im Knowledge-Kontext wirft zur Laufzeit (`ContentError`) und wird schon **beim Laden des Contents** abgelehnt (`assertScope`); Tests belegen das für Verb-`when` und Darstellungsregeln.
3. Der einzige Ort, an dem der Core die Variante für den Spieler liest, ist die Antwort auf eine Prüfung, die der Spieler ausführt (`inspect {target, point}` → `object.inspected`).
4. **Ansichten sind Core-State:** `player.view = null | { kind: verbs | inspect | journal, target }`; `inputMode` wird daraus abgeleitet. Öffnen und Schliessen sind Commands (`open_verbs`, `inspect`, `open_journal`, `close_view`) mit Events (`view.opened`, `view.closed`). Phaser und React tauschen sich so nur über den Core aus.
5. **Objekttypen sind Daten** (`content/objects/*.yaml`): Prüfstellen mit Zuständen, Varianten, Verben (`when`, `effects`), Darstellungsregeln. In Bedingungen, Effekten und Befund-IDs bindet `{ref}` an die Instanz (einziger Platzhalter, unbekannte werfen).
6. **Nahansicht ohne Liste:** freier Prüf-Cursor, keine Hotspot-Elemente, keine Markierung. Jedes sichtbare Bauteil ist eine Prüfstelle mit grosser Trefferfläche und liefert auch im Gutzustand ein Ergebnis; «Hier fällt dir nichts auf» nur auf dem Hintergrund. Die Content-Prüfung verlangt, dass die Prüfstellen zusammen mindestens 75 % der Objektfläche abdecken.

## Konsequenzen

- (+) Weltsprite, Verb-Verfügbarkeit, Journal und Nahansicht können den Defekt strukturell nicht verraten (WP-04, Kriterien 2 und 5).
- (+) Gates und Evidenzregeln können ehrlich bewerten («Defekt vorhanden, nicht geprüft»), ohne dass dieselbe Ausdrucksstärke ins Spielerlebnis durchsickert.
- (+) Neue Objekte entstehen ohne Code: YAML + Bild + Tiled-Objekt.
- (−) Content-Autoren müssen den Kontext kennen; der Lader meldet Verstösse mit Dateiname.
- (−) Der Spielstand enthält die Wahrheit (lokal lesbar). Für ein Lernspiel ohne Wettbewerb akzeptiert (vgl. ADR-0006, ADR-0012).

## Alternativen

- **Variante als Fakt (`<ref>.variant`):** einfach, aber jede Bedingung könnte sie lesen – Hinweise wären nur per Disziplin vermeidbar. Verworfen.
- **Variante ausserhalb des States:** Gates und Evidenzregeln bräuchten eine zweite Datenquelle; Replay und Snapshot würden unvollständig. Verworfen.
- **Tab-Navigation über Prüfstellen:** tastaturfreundlich, verrät aber Anzahl und Ort der Stellen (eine versteckte Liste). Verworfen zugunsten des freien Cursors.

## Nachtrag 2026-12-07 (ADR-0015, ADR-0016)

In Entscheid 4 steht für die View jetzt die 3D-Ansicht (Three.js) statt Phaser. Die Trennung gilt unverändert auch für die 3D-Darstellung: Die Welt zeigt Modellteile nur im Kontext knowledge, Defektteile erscheinen nur in der Nahansicht (WP-20, WP-22).
