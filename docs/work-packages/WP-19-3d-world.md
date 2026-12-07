# WP-19 – 3D-Welt: Ansicht, Kamera, Kollision, Raumwechsel

**Meilenstein:** M2 (Umbau 3D, vor WP-05) · **Abhängigkeiten:** WP-04, WP-06 · **Ersetzt:** WP-03 · **Grundlage:** ADR-0015, ADR-0016, Spike `spike/3d-view`

## Ziel
Die Phaser-Welt ist durch eine Three.js-Ansicht ersetzt. Alles, was heute in 2D geht, geht in 3D:
- alle drei Räume begehen, Kollision, Türen und Raumwechsel;
- Fokus, E, Verb-Menü, Nahansicht, Journal.

Der Core bleibt unverändert. Objekte und Möbel sind in diesem Paket noch einfache Blöcke; die Modelle kommen mit WP-20.

## Umfang
- **Ansicht** (`apps/game/src/world3d/` o. ä.):
  - Three.js-Renderer, Szene, Bildschleife;
  - `BootScene`/`WorldScene` und die Abhängigkeit `phaser` werden entfernt, ebenso der Phaser-Eintrag in `pnpm-workspace.yaml`.
  - Die ESLint-Sperre für `packages/core` und für `apps/game/src/world/` erfasst `three` statt `phaser`; der Grenztest (`tools/lint/core-boundary.test.ts`) prüft einen `three`-Import (ADR-0010, Nachtrag).
  - Der Code wird sauber neu geschrieben; der Spike dient nur als Referenz.
- **Kamera:** fest, orthografisch, **nur geneigt** (keine seitliche Drehung), Neigung als Darstellungseinstellung.
  - Bildausschnitt pro Raum so, dass der ganze Raum sichtbar ist.
  - Reagiert auf Fenstergrösse; Pixelverhältnis begrenzt (höchstens 2).
- **Kollision als reine Funktion** (`apps/game/src/world/collision.ts`), ohne Three.js- und DOM-Import:
  - Fuss-Hitbox 10 × 6 px in Map-Pixeln gegen die `collision`-Kacheln;
  - achsengetrennte Bewegung, Kartenrand ist fest.
  - Ersetzt Arcade Physics.
- **Bewegung** entlang der Kartenachsen mit `velocityFor`, `facingFor` und `cornerAssist`; gleiche Geschwindigkeit wie bisher.
- **Raumhülle aus Tiled** (Konvention unverändert, Wandregel neu und in `assets/maps/README.md` dokumentiert):
  - **Boden:** nur Kacheln aus `ground`, die keine Wand sind.
  - **Wände:** dünne Wandscheiben an den Kanten von `walls`-Kacheln, die an Boden grenzen.
  - **Abgeschnittene Wände:** Wände, die zwischen Kamera und Boden liegen (Boden nördlich der Wand), sind niedrig abgeschnitten.
- **Türen:**
  - Tür-Objekte mit Raumwechsel über `enter_room` und Überblendung; Rückweisung durch den Core wie bisher.
  - **Türen in abgeschnittenen Wänden** bekommen ein zusätzliches Erkennungszeichen: deutliche Schwelle **und** eine Bodenmarkierung vor der Tür (Matte oder Streifen, keine Signalfarbe).
  - Die Türstummel sind wie die Wand abgeschnitten.
- **Weltobjekte und Möbel vorläufig:**
  - `ref`-Objekte und `decor`-Bereiche erscheinen als neutrale Blöcke in Objektgrösse.
  - Der Darstellungszustand wird weiter generisch aus Core-Fakten berechnet (`entityAppearance`) und in der Debug-Probe gemeldet.
  - Die sichtbare Wirkung pro Zustand kommt mit den Modellteilen in WP-20.
- **Spielfigur vorläufig:** Kapsel oder Block, dreht sich in Bewegungsrichtung.
- **Stil:**
  - `MeshToonMaterial` mit 3 Lichtstufen, warme Palette als Darstellungseinstellung, keine Umrisslinien;
  - Halbkugel-Licht und gerichtetes Licht.
  - Tageszeit (`clock.dayPhase`) als Lichtfarbe statt Farbfläche.
- **Fokus:** `pickFocus` wie bisher; das fokussierte Objekt wird **aufgehellt** (kein Umriss). E und J mit dem bestehenden Schutz (ADR-0015, Punkt 6).
- **Qualitätsschalter (Vorstufe von WP-21):**
  - Ansichtseinstellung `quality = voll | leicht`, per URL-Parameter `?quality=` setzbar.
  - In diesem Paket wirkt sie nur auf echte Schatten (an/aus); Schattenfleck und automatische Wahl folgen in WP-21.
- **Overlay:** deckt das Fenster ab; die bestehende Oberfläche bleibt bis WP-23 unverändert.
- **Debug-Probe** `window.safevolt.world()`:
  - behält Raum, Spielerposition in Map-Pixeln, Blickrichtung, Objektzustände, Fokus, fps und `transitioning`;
  - `zoom` wird durch `quality` ersetzt.
- **E2E-Tests:**
  - **In CI:** Stufe «leicht» und kleine Auflösung (z. B. 640 × 360).
  - Pixel-Schärfe-Tests (ganzzahliger Zoom) werden durch Bildausschnitt-Tests ersetzt.

- **Ergänzungen des Auftraggebers (vor der Umsetzung):**
  - Lässt sich kein WebGL-Kontext erzeugen, erscheint eine verständliche Meldung im Overlay statt einer leeren Seite.
  - Beim Raumwechsel werden Geometrien, Materialien und Texturen des alten Raums freigegeben; die Zahlen aus `renderer.info` stehen in der Debug-Probe.
  - Verliert das Fenster den Fokus oder wird der Tab verborgen, werden alle gedrückten Tasten zurückgesetzt.
  - Türmarken für **alle** Türen ausserhalb der Nordwand, nicht nur in abgeschnittenen Wänden.

## Nicht im Umfang
- Modelle, Möbel und Kartenkonvention 3D (WP-20).
- Figurenmodelle, NPCs, Schattenfleck, automatische Qualitätswahl, Messung auf dem Referenzgerät (WP-21).
- Nahansicht aus 3D (WP-22), neuer Oberflächenstil (WP-23).
- Kamerasteuerung.

## Akzeptanzkriterien
- [x] **Räume und Türen:** Büro, Korridor und Lager sind begehbar; Türen funktionieren in beide Richtungen; eine vom Core abgelehnte Tür führt zurück in den Raum. *(E2E `world.spec.ts`; Rückweisung als Unit-Test `world/doors.test.ts` mit Test-Store, weil der Core `enter_room` bei gültigem Content nie ablehnt)*
- [x] **Kollision:** kein Durchlaufen von Kollisionskacheln, kein Hängenbleiben an Türkanten. Gegenprobe: ohne Türhilfe scheitert der Türkantentest. *(Unit- und Property-Tests `world/collision.test.ts` inkl. Gegenprobe; E2E Wand- und Türkantentest)*
- [ ] **Türen erkennbar:**
  - Jede Tür ist ohne Ausprobieren als Tür erkennbar, auch in abgeschnittenen Wänden.
  - Nachweis: Screenshot jeder Tür in `docs/`, vom Auftraggeber durchgesehen.
  - *Screenshots: `docs/screenshots/wp-19/doors.png` (alle vier Türen) und je Raum `office|corridor|storage-voll|leicht.png`. Durchsicht durch den Auftraggeber offen.*
- [x] **Interaktion:** Leiter und Kabelrolle sind fokussierbar (Aufhellung); E öffnet das Verb-Menü; Nahansicht und Journal funktionieren wie bisher. *(E2E `interact.spec.ts` unverändert grün; Aufhellung im Browser geprüft)*
- [x] **Darstellungszustand:** Ein Fakt (`door.storage.locked = true`) ändert den gemeldeten Zustand der Tür ohne Code für diesen Einzelfall. *(E2E)*
- [x] **Bildausschnitt:** Der ganze Raum ist bei 4 Fenstergrössen sichtbar, auch nach Grössenänderung zur Laufzeit; das Overlay deckt das Fenster. *(E2E über `roomRect` der Probe, alle drei Räume nach Grössenänderung; Unit-Tests `world/framing.test.ts`; Pixelverhältnis höchstens 2 per E2E)*
- [x] **Abhängigkeiten:** `phaser` ist nicht mehr installiert und nicht im Bundle.
- [x] **Architektur:** Die Kollision importiert weder Three.js noch DOM-APIs (ESLint-Sperre wie beim Core). *(Sperre für `apps/game/src/world/**`, geprüft in `tools/lint/core-boundary.test.ts`)*
- [x] **WebGL fehlt:** Meldung im Overlay statt leerer Seite. *(E2E: Kontext-Erzeugung scheitert → Meldung sichtbar, keine Seitenfehler)*
- [x] **Freigabe:** Nach 20 Raumwechseln ist die Zahl der Geometrien und Texturen nicht gewachsen. *(E2E; Gegenprobe ohne Freigabe: 38 → 278 Geometrien)*
- [x] **Tasten:** Fokusverlust oder verborgener Tab setzt alle gedrückten Tasten zurück. *(Unit-Test `world/keys.test.ts`)*
- [x] **Tests:** Alle E2E-Tests sind grün, in CI auf der Stufe «leicht» mit kleiner Auflösung. Die Laufzeit der E2E-Suite in CI steht in `PROGRESS.md`. *(21 Tests, 34,9 s in CI; `PROGRESS.md` T14)*

## Tests
- **Kollision (Unit):**
  - Wand von allen vier Seiten;
  - Ecke, 1-Kachel-Lücke (Tür), Kartenrand;
  - grosser Zeitschritt (kein Tunneln);
  - ein Schritt, der genau auf der Kachelkante endet.
- **Kollision (Property-Test):** Für beliebige Eingabefolgen liegt die Hitbox nie in einer festen Kachel.
- **Raumhülle (Unit):**
  - Wandregel an kleinen Test-Maps: welche Kanten Wandscheiben bekommen, welche Wände abgeschnitten sind;
  - jede Tür in einer abgeschnittenen Wand hat Schwelle und Bodenmarkierung.
- **E2E:** bestehende Suites (Smoke, Persistenz, Welt, Interaktion) auf 3D umgestellt.
