# Roadmap

Grundsatz: **früh spielbar, spät Infrastruktur.** Bis und mit M5 läuft alles im Browser ohne Backend. Aufwände sind grobe Schätzungen für eine Person mit KI-Coding-Unterstützung in Teilzeit; die Grafikproduktion (siehe `ASSET_STRATEGY.md`) ist darin nur teilweise enthalten.

## Meilensteine

| # | Meilenstein | Überprüfbares Ergebnis | Arbeitspakete | Schätzung |
|---|---|---|---|---|
| M0 | Fundament | Repo, CI, `pnpm dev` zeigt leere Phaser-Scene; Fachvalidierung und Rechteklärung angestossen | WP-00, WP-01 (Start) | 1 Woche |
| M1 | Walking Skeleton | Figur läuft durch zwei Räume, kollidiert, spricht mit einem NPC, untersucht ein Objekt; Stand überlebt Reload | WP-02, WP-03, WP-04; WP-05 (Basis) nach M2 verschoben, nach dem Umbau 3D | 2 Wochen |
| M2 | Mission 01 spielbar | Welt in 3D (Three.js, ADR-0015/0016) mit Modellen, Figuren, Qualitätsstufen und Nahansichten aus Modellen; danach Mission 01 von Auftrag bis Nachbesprechung, aus YAML geladen; Golden-Path- und Gate-Test grün | WP-06, **WP-19, WP-20, WP-21, WP-22**, WP-05, WP-08, WP-07, WP-09 (Basis), WP-10 | 3 Wochen + 2–3 Wochen Umbau 3D |
| M3 | Playtest 1 – Go/No-Go | Oberflächenstil fertig (Stilprobe); 3–5 Lernende spielen Mission 01; Befundliste; Entscheid über Dialog-/Untersuchungsmechanik | WP-23, WP-18a | 1–2 Wochen |
| M4 | Mission 02 | Audit mit Seed-Varianten; **kein Mission-01-Code geändert**; Nachbesprechung ordnet Massnahmen ein | WP-11, WP-09 (Ausbau) | 3 Wochen |
| M5 | Mission 03 | Schaltnetz-Simulation; Doppeleinspeisung übersehbar; Unfallanalyse; Playtest 2 | WP-12, WP-13, WP-14, WP-18b | 4 Wochen |
| M6 | Backend und Dashboard | `docker compose up`; Klassencode-Login; Fortschritt serverseitig; Dashboard zeigt Klassen-Fehlvorstellungen | WP-15, WP-16 | 3 Wochen |
| M7 | Pilot | Zielgrafik und Audio; alle MVP-Inhalte `approved`; Einsatz in einer Klasse; Auswertung | WP-17, WP-01 (Abschluss), WP-18c | 3 Wochen |

Summe: rund 23 Wochen (davon 3–4 Wochen durch den Umbau auf 3D, Entscheid 2026-12-07). Der kritische Pfad ist nicht der Code, sondern **WP-01 (Fachvalidierung)** und **WP-17 (Grafik)** – beide laufen ab M0 parallel.

## Abhängigkeiten

Reihenfolge seit dem 3D-Entscheid: **WP-19 → WP-20 → WP-21 → WP-22 → WP-05 → WP-08 → WP-07 → WP-09 → WP-10 → WP-23 → Playtest M3 (WP-18a).**

```
WP-00 ─┬─▶ WP-02 ─┬─▶ WP-04 ─┐
       ├─▶ WP-03 ─┘ (2D,     │
       │   ersetzt durch 19) │
       └─▶ WP-06 ────────────┴─▶ WP-19 ─▶ WP-20 ─▶ WP-21 ─▶ WP-22 ─┐   (Umbau 3D)
                                                                  ▼
            WP-05 ─▶ WP-08 ─▶ WP-07 ─▶ WP-09 ─▶ WP-10 (M01) ─▶ WP-23 ─▶ WP-18a ─┬─▶ WP-11 (M02) ─┐
                                                                                 │                ├─▶ WP-13 (M03) ─▶ WP-18b
                                                                                 └─▶ WP-12 (Sim) ─┘        │
                                                                                           WP-14 ──────────┤
                                                                                                           ▼
WP-01 (Fach/Recht) ═══════════════ parallel ═══════════════════════════════════════════▶   WP-15 ─▶ WP-16 ─▶ WP-18c
WP-17 (Grafik/Audio) ═════════════ parallel (Formate aus WP-20) ═══════════════════════▶
```

WP-12 kann nach WP-22 jederzeit beginnen (Anlagenansicht nach demselben Ansatz wie die Nahansichten).

## Entscheidungspunkte

| Wann | Frage | Wenn nein |
|---|---|---|
| Ende M1 | Trägt Phaser 4 (Tilemap, Skalierung, Overlay) ohne Reibung? | *erledigt: bestätigt (ADR-0002), danach durch den 3D-Entscheid abgelöst (ADR-0015)* |
| Nach WP-21 | Erreicht die 3D-Welt auf dem Referenzgerät mindestens 30 fps auf der Stufe «leicht» (T4)? | Ursachen messen (Draw Calls, Auflösung, Modelle) und optimieren, bevor Mission 01 weitergebaut wird; reicht das nicht, die Darstellung neu entscheiden – der Core ist davon nicht betroffen |
| Ende M3 | Untersuchen Lernende von sich aus? Funktionieren Themen-Dialoge? Fühlt es sich wie ein Spiel an? | Mechanik überarbeiten, **bevor** Mission 02/03 gebaut werden |
| Ende M2 | Wer produziert die Grafik? Repo öffentlich oder privat? | Platzhalter bleiben bis M7; Pilot mit reduzierter Ästhetik |
| Ende M4 | Entstand Mission 02 wirklich ohne Engine-Sonderfälle? | Engine-Schnittstellen nachziehen, bevor die Simulation dazukommt |
| Vor M7 | Sind V1–V11 geklärt? | Kein Unterrichtseinsatz; Pilot verschieben |

## Risiken

| Risiko | Art | Wahrsch. | Auswirkung | Gegenmassnahme |
|---|---|---|---|---|
| Es wird doch ein verkleidetes Quiz | didaktisch | mittel | hoch | Verben statt Antworten; Playtest M3 als hartes Gate; Leitfrage in jedem WP |
| Fachinhalte veraltet oder falsch im Spiel | fachlich | hoch | hoch | Validierungsliste, `validation`-Status, Release-Check |
| Rechte am Lehrmittel ungeklärt | rechtlich | mittel | hoch | WP-01: früh mit Verlag klären; keine Text-/Bildübernahme |
| Grafikproduktion dauert zu lange | gestalterisch | mittel | mittel | CC0-Modelle umfärben, eigene Requisiten als `parts`-YAML, Nahansichten aus denselben Modellen (ADR-0016); Entscheid «wer gestaltet» bis M2 |
| 3D läuft auf Schulgeräten nicht flüssig | technisch | mittel | hoch | Qualitätsstufen mit automatischer Wahl, keine Umrisslinien, zusammengeführte Geometrie; ≥ 30 fps auf «leicht» am Referenzgerät als Akzeptanzkriterium (WP-21) und Entscheidungspunkt |
| Engine-Abstraktion zu früh | technisch | mittel | mittel | Regel «zweite Mission erzwingt Schnittstelle»; keine Systeme auf Vorrat |
| Bedingungs-DSL wird zur Programmiersprache | technisch | mittel | mittel | fester Operatorensatz, benannte Checks |
| Simulation zu komplex oder zu simpel | technisch/didaktisch | mittel | hoch | Graph-Erreichbarkeit, keine Physik; Fachreview des Modells vor Implementierung von M3 |
| Lernende spielen auf Trial-and-Error | didaktisch | hoch | mittel | Seed-Varianten; «gefestigt» nur mit Varianz; Unfallanalyse zeigt Ursache statt Lösung |
| Unfallszenen unangemessen | didaktisch | tief | hoch | nüchtern, kurz, abschaltbarer Effekt; Review durch Lehrperson |
| Schulinfrastruktur (Proxy, alte Geräte) | technisch | mittel | mittel | keine externen Requests; Test im Zielnetz vor Pilot |
| Datenschutz Minderjährige | rechtlich | mittel | hoch | Pseudonyme, Hosting an der Schule, Löschkonzept; mit Schulleitung/Datenschutzstelle abstimmen |
| Scope-Zuwachs (8 Räume, Budget, 5 Stufen …) | Projekt | hoch | mittel | MVP-Scope in `GAME_DESIGN.md` §4 ist verbindlich; alles andere «nach MVP» |

## Nach dem MVP (nicht geplant, nur geordnet)

1. Weitere Räume (Baustelle, Produktionshalle) und Missionen 04–06 (Leitern/Sturz, Baustellenverteiler, Instandhaltung an Maschine).
2. Ereignisse Brandalarm und Stromausfall (nach V10).
3. NPC-Tagesabläufe, Tageszeiten mit Bedeutung.
4. Karrierestufen 3–5.
5. Zweites Fach als Architekturprobe (Chemie/Gefahrstoffe: GHS-Piktogramme, H-/P-Sätze – Kapitel 2 des Lehrmittels).
6. Autorenwerkzeug für Missionen.
