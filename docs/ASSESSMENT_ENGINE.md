# Assessment Engine

## 1. Grundsatz

Bewertet wird, **was jemand getan hat**, nicht was die Quest Engine als erledigt abhakt und nicht, wie viele XP jemand hat. Vorgehen angelehnt an Evidence-Centered Design, auf das Nötige reduziert:

```
Kompetenz (K1…K11)  ←  Kriterium  ←  Evidenzregel  ←  Events eines Versuchs
```

Die Engine läuft im TS-Core am Ende eines Versuchs (und bei Gates sofort) über den Event-Strom und erzeugt **Observations**. Der Server speichert sie; das Dashboard aggregiert sie.

## 2. Observation

```ts
interface Observation {
  competency: string;        // "K7"
  criterion: string;         // "K7.verify_dead"
  outcome: 'shown' | 'missed' | 'violated' | 'not_applicable';
  severity: 'info' | 'minor' | 'major' | 'critical';
  misconception?: string;    // "MC-TESTER-TRUST"
  evidence: string[];        // Event-IDs
}
```

- `shown`: Gelegenheit vorhanden, korrekt gehandelt.
- `missed`: Gelegenheit vorhanden, nicht gehandelt (übersehen, ausgelassen).
- `violated`: aktiv falsch gehandelt.
- `not_applicable`: Variante bot keine Gelegenheit (z. B. keine zweite Einspeisung). Wichtig, damit fehlende Gelegenheiten nicht als Können zählen.

## 3. Evidenzregeln

Gleiche Bedingungs-DSL wie die Quest Engine, plus Sequenz-Operatoren.

```yaml
id: rules.safety_5
source: "Lehrmittel 2019, S. 1.9"
validation: draft
criteria:
  - id: K7.isolate
    applies_when: { event: "work.started", where: { target: "{work_site}" } }
    shown_when:   { check: "sim.isolated", at: work_started }
    else: { outcome: violated, severity: critical, misconception: MC-SINGLE-SOURCE,
            misconception_when: { check: "sim.isolated_from", args: { source: grid }, at: work_started } }

  - id: K7.secure
    applies_when: { event: "work.started" }
    shown_when:   { check: "sim.secured", at: work_started }
    else: { outcome: missed, severity: major, misconception: MC-LOCK-OPTIONAL }

  - id: K7.verify_dead
    applies_when: { event: "work.started" }
    shown_when:
      sequence:
        - { event: "sim.tester_proved", where: { result: ok } }           # Prüfer an bekannter Spannung getestet
        - { check: "sim.isolated" }
        - { event: "sim.measured", where: { node: "{work_site}", all_poles: true } }
        - { event: "work.started" }
    partial:
      - when: { not: { event: "sim.measured", before: work_started } }
        outcome: violated
        severity: critical
        misconception: MC-SWITCH-OFF-IS-SAFE
      - when: { not: { event: "sim.tester_proved", before: sim.measured } }
        outcome: missed
        severity: major
        misconception: MC-TESTER-TRUST

  - id: K7.order
    applies_when: { event: "sim.measured" }
    shown_when: { sequence_order: [sim.isolated, sim.secured, sim.measured] }
    else: { outcome: missed, severity: minor }

  - id: K7.earth
    applies_when: { fact: "{inst}.variant.backfeed_risk", eq: true }      # sonst not_applicable (V9)
    shown_when: { check: "sim.earthed", at: work_started }
    else: { outcome: missed, severity: major }
```

## 4. Kriterienkatalog MVP

| Kompetenz | Kriterien | Missionen |
|---|---|---|
| K1 Auftrag/Zuständigkeit | `responsible_known_before_work`, `asked_relevant_questions`, `scope_clarified` | M1, M3 |
| K2 Berechtigung | `no_action_before_authorisation`, `supervised` | M1, M3 |
| K3 Arbeitsmittel | `inspected_before_use`, `defect_tagged`, `defect_reported`, `defect_not_returned_to_shelf` | M1, M3 |
| K4 PSA | `ppe_complete_at_work`, `ppe_intact`, `ppe_level_matches` | M1–M3 |
| K5 Gefahren erkennen | `hazards_found` (Quote), `false_alarms` (Anzahl), `critical_hazard_found` | M1, M2 |
| K6 Massnahmen | `best_available_measure`, `ppe_not_substitute`, `unsolvable_escalated` | M2 |
| K7 Spannungsfrei | `isolate`, `secure`, `verify_dead`, `order`, `earth`, `cover_neighbours`, `restore_order` | M3 |
| K8 STOPP | `resisted_pressure`, `stopped_when_required`, `stop_justified_by_findings` | M1, M3 |
| K9 Richtige Stelle | `reported_to_correct_role`, `consulted_handbook` | M1, M2 |
| K10 Dispositiv | `escape_route_clear`, `extinguisher_accessible`, `emergency_light_reported` | M1, M2 |
| K11 Kontrolle | `checked_before_energising` | M3 |

## 5. Vom Versuch zum Kompetenzprofil

Bewusst einfach und erklärbar – kein Bayesian Knowledge Tracing im MVP.

Pro Kompetenz und Lernende/r über die letzten *n* = 3 Versuche mit Gelegenheit:

| Status | Regel |
|---|---|
| **nicht beobachtet** | keine Gelegenheit bisher |
| **kritisch** | mindestens ein `violated/critical` im letzten Versuch |
| **unsicher** | Anteil `shown` < 60 % oder `major`-Befund im letzten Versuch |
| **im Aufbau** | 60–89 % `shown` |
| **gefestigt** | ≥ 90 % `shown` über mindestens zwei Versuche mit **unterschiedlicher Variante** |

«Gefestigt» verlangt absichtlich Varianz: Wer eine Mission einmal richtig klickt, hat die Reihenfolge gelernt, nicht zwingend das Prinzip.

Schwellen sind Konfiguration (`content/curriculum/competencies.yaml`) und nach dem Pilot zu überprüfen.

## 6. Rückmeldung im Spiel

- **Nachbesprechung** (Dialog mit Bühler/Demir): 2–4 Sätze, generiert aus Observations über Textbausteine in Content (`feedback.K7.verify_dead.missed`). Zuerst, was gut war; dann der wichtigste Punkt; dann eine Frage zum Mitnehmen.
- **Unfallanalyse** (bei Gate): Zeitleiste aus dem Event-Log des Versuchs, markiert die erste Abweichung (früheste Observation `violated`/`missed` mit Kausalbezug zum Gate).
- **Journal:** Kompetenzprofil als Sätze des Berufsbildners, keine Prozentwerte.
- XP hängen an Outcomes, nicht an Tempo. `stopped_justified` gibt gleich viel wie `completed`.

## 7. Dashboard-Kennzahlen

| Anforderung aus dem Auftrag | Kennzahl | Quelle |
|---|---|---|
| Individueller Lernfortschritt | Kompetenzstatus je K, Verlauf | observation |
| Abgeschlossene Missionen | Outcome je Mission, bester und letzter Versuch | attempt |
| Erreichte Lernziele | LZ über K-Zuordnung, mit Abdeckungsstatus je LZ: `assessed` (über K belegt), `partial` (LZ-04…09: nur Routing; LZ-13: Anwenden, nicht Beschreiben), `not_assessable` (LZ-02) – siehe CURRICULUM_MAPPING §4 | observation + curriculum |
| Fehlentscheidungen | Liste `missed/violated` mit Kriterium | observation |
| Wiederkehrende Fehlkonzepte | MC-Tags, die in ≥ 2 Versuchen auftreten | observation |
| Kritische Sicherheitsverstösse | Anzahl und Art je Lernende/r, Trend | observation(severity=critical) |
| Benötigte Hilfestellungen | Hinweise je Mission/Phase | event(hint.requested) |
| Anzahl Lösungsversuche | Versuche je Mission | attempt |
| Kompetenzentwicklung | Statuswechsel über Zeit | observation |
| Klassenweite Schwierigkeiten | Top-3-Fehlvorstellungen, Kriterien mit tiefster `shown`-Quote | View `v_class_misconception` |

**Hauptansicht für Lehrpersonen** ist nicht die Tabelle aller Lernenden, sondern: «Diese drei Dinge hat die Klasse noch nicht verstanden» – je mit Anzahl Betroffener, typischer Situation aus dem Spiel und einem Vorschlag für die Besprechung im Unterricht (Textbaustein aus Content).

## 8. Grenzen und Validität

- **Formativ, nicht summativ.** Das Dashboard zeigt keinen Notenvorschlag.
- **Clientseitige Auswertung** ist manipulierbar. Für formative Zwecke akzeptiert (ADR-0006).
- **Spielkompetenz ≠ Fachkompetenz.** Wer mit der Steuerung kämpft, erzeugt falsche `missed`. Gegenmassnahme: Mission 01 beginnt mit einem unbewerteten Einstieg; Observations aus den ersten Minuten werden nicht gewertet.
- **Kleine Fallzahlen.** Pro Kompetenz gibt es wenige Gelegenheiten. Status «gefestigt» ist ein Hinweis, kein Messwert.
- **Regelvalidierung:** Jede Evidenzregel braucht Testfälle (Event-Sequenz → erwartete Observations) und eine fachliche Freigabe.
