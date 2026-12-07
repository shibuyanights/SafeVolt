# WP-23 – Oberflächenstil

**Meilenstein:** M3 (nach WP-10, vor dem Playtest M3) · **Abhängigkeiten:** WP-10, WP-22 · **Grundlage:** ADR-0015, ADR-0016

## Ziel
Die Oberfläche verabschiedet sich vom Pixel-Stil und passt zur 3D-Welt: warm, ruhig, gut lesbar, nicht «webig» und nicht nach Lernplattform. Lernende sehen im Playtest M3 die Zielästhetik.

## Umfang
- **Skalierung:** Die ganzzahlige Pixel-Skalierung des Overlays (`--pixel-scale`, `gp()`) wird durch eine stufenlose UI-Skalierung nach Fenstergrösse ersetzt, mit Mindestschriftgrösse.
- **Gestaltung:**
  - Schrift unter OFL mit Umlauten; Rahmen, Abstände und Farben aus der Palette (ADR-0016);
  - keine Signalfarben ausser für Sicherheitsrelevantes;
  - Rahmen ohne Pixel-Look (z. B. weiche Ecken, leichte Kontur); keine Karten-Layouts, keine Fortschrittsbalken in Prozent (GAME_DESIGN §6; dort ersetzt WP-23 «Pixel-Rahmen, Bitmap-Schrift»).
- **Betroffene Teile:**
  - Verb-Menü, Nahansicht-Rahmen und Hinweiszeile;
  - Journal, Dialogfenster und Themenliste (WP-05), Inventar (WP-08);
  - Missionsanzeige (WP-07/10), Nachbesprechung (WP-09/10).
- **Einstellungen:** Qualitätsstufe (WP-21), Schriftgrösse. Lautstärke folgt mit WP-17.
- **Sichtbarer Tastaturfokus** in allen Ansichten.
- **Stilprobe für M3:** Screenshots aller Ansichten in `docs/` zur Durchsicht.

## Nicht im Umfang
Sound und Musik, Porträts, Titelbild (WP-17); neue Spielmechaniken.

## Akzeptanzkriterien
- [ ] Kein Pixel-Skalierungscode mehr im Overlay (`--pixel-scale`, `gp()` entfernt).
- [ ] Alle UI-Texte erfüllen WCAG AA (Kontrast); Mindestschriftgrösse bei 1366 × 768 eingehalten.
- [ ] Alle Ansichten sind bei 1366 × 768, 1920 × 1080 und 2560 × 1440 ohne Überlappung oder Abschneiden bedienbar.
- [ ] Der Tastaturfokus ist überall sichtbar; alles bleibt ohne Maus bedienbar.
- [ ] Signalfarben kommen in der Oberfläche nur an sicherheitsrelevanten Stellen vor.
- [ ] Der Auftraggeber hat die Stilprobe vor M3 durchgesehen.

## Tests
- E2E: Screenshots aller Ansichten bei drei Fenstergrössen (visuelle Durchsicht, kein Pixelvergleich); automatischer Kontrast-Check der Texte (z. B. axe-core).
- Die bestehenden E2E-Interaktionstests bleiben grün.
