# WP-21 – Figuren, NPCs und Qualitätsstufen

**Meilenstein:** M2 (Umbau 3D, vor WP-05) · **Abhängigkeiten:** WP-20 · **Grundlage:** ADR-0015, ADR-0016

## Ziel
- **Figuren:** Spielfigur und NPCs stehen als animierte, klar unterscheidbare Figuren in der Welt.
- **Leistung:** Die Darstellung wählt selbst eine Qualitätsstufe, die auf dem Gerät flüssig läuft.
- **Referenzgerät:** Auf dem Referenzgerät ist die Stufe «leicht» gemessen.

## Umfang
- **Spielfigur:**
  - Modell Quaternius «Worker» (CC0, Lizenz pro Modell geprüft) mit den Animationen Idle und Walk; alle anderen werden entfernt.
  - Dreht sich in Bewegungsrichtung (8 Richtungen, weich).
  - Fokus bleibt bei 4 Richtungen entlang der Kartenachsen (`facingFor`).
- **NPC-Aussehen als Content** (`content/npcs/<id>.yaml`, Schema in `packages/schema`):
  - Modell (Katalog-ID), Zuordnung Material → Palettenfarbe;
  - Accessoire als `parts`-Modell an einem benannten Knochen;
  - Idle-Animation.
  - WP-05 ergänzt dieselben Dateien später um die Themen.
- **NPC-Platzierung:** Tiled-Punktobjekte mit Property `npc` (NPC-ID) und Blickrichtung. `content:check` prüft, dass die ID existiert. NPCs blockieren ihren Standplatz.
- **Stimmungssymbol über NPCs:**
  - Generische Regel: Der Core-Fakt `<npc>.mood` wählt ein Symbol aus einer festen Liste (z. B. `neutral`, `zufrieden`, `ungeduldig`, `besorgt`); fehlt der Fakt, gibt es kein Symbol.
  - Die Symbole sind eigene Grafik ohne Text und ohne Signalfarben.
- **Mindestens zwei NPCs** aus GAME_DESIGN §1, z. B. Reto Frei und Sandra Keller. Unterscheidbar durch Modell, Kleidungsfarbe **und** Accessoire.
- **Qualitätsstufen** (Ansichtseinstellung, nicht im Core, keine Events):
  - **«voll»:** gerichtetes Licht mit echten Schatten.
  - **«leicht»:** keine Schattenberechnung, dafür ein weicher Schattenfleck unter Figuren und Möbeln (Grösse aus dem Grundriss).
  - **Automatische Wahl** als reine Funktion (Messreihe → Stufe). Start auf «voll»; liegt die Bildrate in den ersten Sekunden nach dem Raumaufbau im Median unter einer Schwelle, wechselt sie auf «leicht». Kein automatisches Zurückwechseln.
  - **Manuelle Wahl** über Taste und Einstellung; sie gilt vor der automatischen und bleibt nach dem Neuladen erhalten (localStorage). URL-Parameter `?quality=` für Tests.
- **Leistung:**
  - statische Geometrie pro Raum nach Material zusammenführen;
  - Modelle komprimieren (meshopt oder Draco);
  - Draw-Call-Budget pro Raum festlegen und messen.
- **fps-Anzeige im Debug-Modus** (Taste oder `?fps=1`): Bildrate, Draw Calls, Stufe.
- **Messung auf dem Referenzgerät (T4):** Anleitung (Build im lokalen Netz öffnen) und Messprotokoll in `docs/`.

## Nicht im Umfang
Gespräche mit NPCs (WP-05); NPC-Bewegung und Tagesabläufe (nach MVP); Porträts (WP-17); Nahansichten (WP-22).

## Akzeptanzkriterien
- [ ] **Spielfigur:** Sie läuft mit Gehanimation und steht mit Idle-Animation; keine ungenutzten Animationen im Bundle.
- [ ] **NPCs unterscheidbar:** Zwei NPCs sind auf einem Screenshot ohne Text unterscheidbar (Durchsicht durch den Auftraggeber).
- [ ] **Stimmungssymbol:** Ein Fakt `<npc>.mood` zeigt das passende Symbol, ohne Code für diesen Einzelfall.
- [ ] **NPC im Weg:** Ein NPC versperrt seinen Standplatz.
- [ ] **Qualitätsstufen:**
  - automatisch: Bei künstlich gedrosselter Bildrate wechselt die Ansicht auf «leicht»;
  - manuell: Die Wahl gilt vor der automatischen und bleibt nach dem Neuladen erhalten.
- [ ] **Draw Calls:** «leicht» bleibt im Lager im festgelegten Budget (Spike: 192 ohne Zusammenführung).
- [ ] **Referenzgerät:** mindestens **30 fps auf der Stufe «leicht»**, im Stand und beim Gehen, in allen drei Räumen. Messwerte für «voll» werden mitgeschrieben.
  *Bleibt offen, bis das Referenzgerät festgelegt ist (T4).*

## Tests
- **Unit:**
  - Auswahllogik der Qualitätsstufe (Schwelle, Hysterese, manuelle Wahl gewinnt);
  - Stimmungsregel (Fakt → Symbol);
  - Platzierung von NPCs aus der Map.
- **Schema:** Fehlerfälle für NPC-Aussehen (unbekanntes Modell, unbekannter Knochen, Accessoire zu tief verschachtelt) und für Tiled-`npc`-Objekte.
- **E2E:** Stufe per Taste umschalten und neu laden; NPC blockiert den Weg; Debug-Probe meldet die Stufe.
