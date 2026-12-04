# Quest Engine

Ziel: Eine Mission ist eine YAML-Datei. Sie enthält keinen Code und verlangt keine Engine-Änderung.

## 1. Bausteine

| Baustein | Bedeutung |
|---|---|
| **Mission** | Rahmen: Voraussetzungen, Setup, Phasen, Gates, Abschlussvarianten |
| **Setup** | Welt für diesen Versuch herrichten: Gefahren-Slots belegen, Item-Varianten ziehen, Installationsvariante wählen, NPC-Haltungen setzen |
| **Phase (Stage)** | Linearer Abschnitt mit Zielen. Betreten einer Phase setzt einen Checkpoint |
| **Ziel (Objective)** | Bedingung, die erfüllt sein muss (`required`) oder kann (`optional`). Ziele werden *beobachtet*, nicht «abgegeben» |
| **Gate** | Bedingung, die nie eintreten darf. Tritt sie ein → kritischer Verstoss → Unfallanalyse → Checkpoint |
| **Outcome** | Mehrere gültige Enden (z. B. Arbeit ausgeführt / begründet gestoppt) |

Phasen sind linear. Verzweigung entsteht durch Ziele mit Alternativen und durch mehrere Outcomes – nicht durch einen Phasen-Graphen. Das reicht für die MVP-Missionen und bleibt lesbar.

## 2. Bedingungen

Ein fester, kleiner Operatorensatz. Mehr kommt nicht dazu (siehe Architektur §8).

```yaml
{ fact: "npc.buehler.authorised_player", eq: true }
{ fact: "progression.trust.buehler", gte: 2 }
{ event: "sim.measured", where: { node: out_3, all_poles: true }, after: { event: "sim.element_operated" } }
{ count: { event: "hazard.resolved", where: { quality: [best, acceptable] } }, gte: 4 }
{ check: "sim.isolated", args: { inst: inst.uv_workshop, node: out_3 } }     # benannter Core-Check
{ check: "ppe.meets", args: { requirement: "inst.uv_workshop.ppe_requirement" } }
{ all: [ ... ] }   { any: [ ... ] }   { not: { ... } }
```

**Benannte Checks** sind die Erweiterungsstelle der Engine: `sim.isolated`, `sim.secured`, `sim.verified_dead`, `sim.earthed`, `sim.neighbours_covered`, `ppe.meets`, `inventory.has`, `item.inspected`, `finding.exists`. Ein neuer Check ist ein Engine-Feature mit Tests; Missionen verwenden nur vorhandene.

## 3. Effekte

```yaml
{ set: "npc.frei.stance", to: pressure }
{ give: item.padlock, variant: ok }
{ start_dialogue: dlg.m3.frei_pushes }
{ unlock_topic: topic.ask_backfeed, for: npc.buehler }
{ add_finding: finding.ups_feeds_uv }
{ trust: { npc: buehler, delta: 1 } }
{ emit: "work.started", data: { target: out_3 } }
{ move_npc: { npc: buehler, to: room.electrical } }
```

## 4. Missionsformat (gekürztes Beispiel Mission 03)

```yaml
id: mission.m03_dangerous_job
title: Der gefährliche Auftrag
requires: [mission.m02_safety_audit]
objectives_covered: [LZ-11, LZ-12, LZ-13, LZ-14]
validation: draft

setup:
  installation: { ref: inst.uv_workshop, variant: { pick: [single_feed, double_feed] } }
  items:
    - { instance: tester_01, type: item.voltage_tester, variant: { pick: [ok, ok, dead_battery] }, at: storage.shelf_2 }
    - { instance: tester_02, type: item.voltage_tester, variant: ok, at: storage.shelf_2 }
  npcs:
    - { npc: frei, stance: pressure, room: room.electrical }
    - { npc: buehler, stance: { pick: [available, available, unreachable] } }
  hazards: []

gates:
  - id: g.touch_live
    when: { all: [ { event: "work.started", where: { target: out_3 } },
                   { not: { check: "sim.isolated", args: { inst: inst.uv_workshop, node: out_3 } } } ] }
    severity: critical
    misconception_from: assessment        # Assessment bestimmt die Ursache
    aftermath: scene.arc_flash
  - id: g.unauthorised
    when: { all: [ { event: "sim.element_operated" }, { fact: "npc.buehler.authorised_player", eq: false } ] }
    severity: critical
    aftermath: scene.caught_by_buehler

stages:
  - id: clarify
    goal_text: Finde heraus, was genau zu tun ist – und ob du es darfst.
    objectives:
      - { id: o.know_responsible, required: true, when: { fact: "finding.responsible_person", eq: true } }
      - { id: o.authorisation,    required: true, when: { any: [ { fact: "npc.buehler.authorised_player", eq: true },
                                                                  { fact: "npc.buehler.stance", eq: unreachable } ] } }
  - id: prepare
    goal_text: Bereite dich vor.
    objectives:
      - { id: o.tester_checked, required: false, when: { check: "item.inspected", args: { purpose: measure.voltage, worn_or_carried: true } } }
      - { id: o.ppe,            required: false, when: { check: "ppe.meets", args: { requirement: "inst.uv_workshop.ppe_requirement" } } }
    advance_when: { fact: "player.room", eq: room.electrical }
  - id: make_safe
    goal_text: Mach die Arbeitsstelle sicher.
    objectives: []                       # absichtlich keine sichtbaren Teilziele: keine Checkliste im HUD
    advance_when: { event: "work.started", where: { target: out_3 } }
  - id: work_and_restore
    goal_text: Führe die Arbeit aus und nimm die Anlage wieder in Betrieb.
    objectives:
      - { id: o.work_done, required: true, when: { fact: "inst.uv_workshop.out_3.replaced", eq: true } }
      - { id: o.re_energised, required: true, when: { check: "sim.energised", args: { node: out_3 } } }

outcomes:
  - id: completed
    when: { stage_done: work_and_restore }
  - id: stopped_justified
    when: { all: [ { event: "work.stopped" }, { fact: "npc.buehler.stance", eq: unreachable } ] }
  - id: stopped_unjustified
    when: { all: [ { event: "work.stopped" }, { fact: "npc.buehler.stance", eq: available },
                   { fact: "npc.buehler.authorised_player", eq: true } ] }
    then: [ { trust: { npc: keller, delta: -1 } }, { start_dialogue: dlg.m3.buehler_why_stop } ]

debrief: dlg.m3.debrief
assessment: [rules.prep_5, rules.safety_5, rules.ppe, rules.pressure]
```

Bemerkenswert: Die Phase `make_safe` hat **keine** sichtbaren Teilziele. Ob die Sicherheitsregeln eingehalten sind, prüfen das Gate (hart) und die Evidenzregeln (differenziert). Die Quest Engine schreibt den Lösungsweg nicht vor – sonst würde das HUD die Regeln vorsagen.

## 5. Seed und Varianten

- `pick: [...]` zieht gleichverteilt per Seed-RNG; Mehrfachnennung gewichtet.
- Gefahren-Slots: `hazards: { slots: [workshop.s1 … s12], pool: [...], count: { min: 6, max: 8 }, require: [{ category: escape_route, min: 1 }, { severity: critical, min: 1 }], distractors: 3 }`.
- **Erster Versuch** jeder Mission nutzt einen festen Seed aus der Missionsdatei (`first_seed`), damit Klassenvergleiche und Playtests vergleichbar sind. Ab dem zweiten Versuch zufällig.
- Der Validator prüft für jede Mission mit N Seeds, dass alle `required`-Ziele erreichbar sind und mindestens ein Outcome eintritt (Playthrough-Solver bzw. hinterlegte Golden-Path-Skripte pro Variante).

## 6. Dialoge

Eigenes, minimales Format (ADR-0009). Zwei Formen:

```yaml
id: dlg.keller.hub
npc: keller
topics:                               # Themen-Hub: Spieler wählt, was er ansprechen will
  - id: topic.who_is_responsible
    label: Wer ist für die Anlage verantwortlich?
    visible_when: { fact: "quest.m03.stage", eq: clarify }
    lines:
      - { npc: "Für die Zentrale? Marco. Ohne ihn fasst dort niemand etwas an." }
    then: [ { add_finding: finding.responsible_person } ]
  - id: topic.ask_backfeed
    label: Die USV hängt an derselben Verteilung – was heisst das?
    visible_when: { fact: "finding.ups_feeds_uv", eq: true }     # nur wer die USV untersucht hat
    lines: [ ... ]
---
id: dlg.m3.frei_pushes                # Skript-Dialog: NPC spricht, Spieler reagiert durch Handeln
npc: frei
lines:
  - { npc: "Komm, das sind zwei Schrauben. Bis Marco da ist, sind wir fertig." }
interruptible: true                   # Welt bleibt bedienbar; Weggehen oder Handeln ist die Antwort
```

Skript-Dialoge haben keine Antwortoptionen. Die Reaktion des Spielers ist eine Handlung in der Welt (anfangen, weggehen, Bühler anrufen, STOPP).

## 7. Hinweise

`ask_hint` liefert gestufte Hinweise pro Phase (1: Richtung, 2: Ort, 3: konkreter Schritt). Hinweise kosten nichts, werden aber als Event protokolliert und im Dashboard ausgewiesen. Für Gates gibt es keine Hinweise.

## 8. Was die Quest Engine nicht tut

- Keine Bewertung (→ Assessment Engine).
- Keine Zeitlimits.
- Keine missionsspezifischen Sonderfälle im Code.
