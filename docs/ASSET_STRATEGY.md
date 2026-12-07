# Asset Strategy

Die Grafik ist ein grosses Produktionsrisiko des Projekts. Code lässt sich mit KI-Unterstützung schnell erzeugen, kohärente Grafik nicht.

Seit dem Entscheid für Low-Poly-3D mit Cel-Shading (ADR-0016, 2026-12-07; ersetzt die 16-px-Pixel-Art aus ADR-0008) entsteht die Grafik überwiegend durch **Auswahl und Umfärben** von CC0-Modellen und durch **eigene Requisiten als Daten**, nicht durch Zeichnen. Eigenproduktion liegt dort, wo sie didaktisch zählt: Elektro- und Sicherheitsobjekte und ihre Nahansichten.

## 1. Art Direction

| Aspekt | Festlegung |
|---|---|
| Welt | Low-Poly-3D, feste orthografische Kamera schräg von oben (nur geneigt, nicht gedreht). Räume als «Puppenhaus»: Wände auf der Kameraseite abgeschnitten. |
| Shading | Toon-Material (`MeshToonMaterial`) mit 3 Lichtstufen, **keine Umrisslinien**. Weiches Licht: Halbkugel-Licht plus gerichtetes Licht. |
| Palette | eine feste, benannte Palette (`assets/models/palette.yaml`), warm und zurückhaltend (Ausgangspunkt: Spike `spike/3d-view`). Fremde Modelle werden über eine Material→Palette-Zuordnung umgefärbt. Signalfarben (Gelb, Rot, Grün) **ausschliesslich** für Sicherheitsrelevantes (Warnzeichen, PSA, Sperrmittel); `content:check` prüft das. |
| Ton | sachlich, leicht warm; nicht niedlich, nicht düster |
| Figuren | animierte CC0-Figuren aus einem Paket (Quaternius); NPCs unterscheidbar durch Modell, Kleidungsfarbe **und** Accessoire; Stimmungssymbol über der Figur |
| Fokus | Das fokussierte Objekt wird aufgehellt; nie ein Hinweis, *ob* etwas gefährlich ist |
| Nahansichten | dasselbe 3D-Modell, nähere feste Kamera; Prüfstellen und Defekte sind Modellteile (WP-22) |
| Qualitätsstufen | «voll» mit echten Schatten; «leicht» mit weichem Schattenfleck unter Figuren und Möbeln (WP-21) |
| Tageszeit | Lichtfarbe und Sonnenstand (Morgen/Mittag/Abend), keine eigenen Modelle |
| UI | eigener Oberflächenstil passend zur 3D-Welt, ohne Pixel-Look (WP-23); kein UI-Kit, keine Glassmorphism-Effekte |
| Sicherheitszeichen | eigene Fassungen nach den genormten Formen und Farben (Rettungszeichen grün, Verbot rot, Warnung gelb) als `parts` oder eigene Textur; keine Kopien aus Lehrmittel oder Suva-Unterlagen |

Warum Nahansichten bleiben: Die Lernhandlung ist das Beurteilen eines Details (Isolationsschaden, Plakette, Sprosse). Das braucht Nähe, aber nur am untersuchten Objekt. Feine Details und Beschriftungen sind in der Welt bewusst nicht lesbar.

## 2. Bedarf MVP (Grössenordnung)

| Kategorie | Menge | Quelle |
|---|---|---|
| Möbel und Innenräume (Regale, Schränke, Pulte, Stühle, PCs, Türen) | ca. 30 Modelle | CC0 (Kenney Furniture Kit), umgefärbt |
| Werkstatt/Elektro (Werkbank, Verteilung, Kabelkanal, Leitern, Kabelrollen, Maschinen) | ca. 25 Requisiten | **Eigenproduktion als `parts`**; Komplexes als glTF (CC0 oder eigen) |
| Figuren | 5 (Spieler + 4 NPCs), je Idle/Walk, ggf. Interagieren | CC0 (Quaternius), umgefärbt, Accessoires als `parts` |
| Porträts für Dialoge | 4 | aus den Figurenmodellen gerendert (WP-17) |
| Nahansichten | ca. 15 Objekte, je 2–4 Zustände | dieselben Modelle; Defekte als Modellteile (WP-22) |
| Anlagenansicht (Verteilung, Schaltgeräte, Schlösser, Schilder, Prüfer) | 1 Ansicht, ca. 30 Elemente | **Eigenproduktion** als `parts`/glTF (WP-12) |
| Icons (Items, PSA, Verben) | ca. 50 | aus Modellen gerendert oder eigene Vektorgrafik |
| Schrift | 1 | OFL, mit Umlauten (WP-23) |
| Sound | ca. 25 Effekte, 2–3 Musikstücke | CC0 / eigene |

## 3. Quellen und Lizenzen

**Regeln:**

1. Jedes Asset hat einen Eintrag in `assets/LICENSES.md`: Datei/Ordner, Urheber, Quelle (URL), Lizenz, Kaufbeleg-Referenz, Bearbeitungen. CI prüft das für `assets/models/` (WP-20).
2. **3D-Modelle von aussen: nur CC0.**
   - Die Lizenz wird **pro Modell** auf der Quellseite geprüft und mit Datum im Katalog und in `LICENSES.md` festgehalten.
   - Auf Plattformen wie Poly Pizza gibt es von denselben Urhebern auch Modelle unter CC BY. Die Lizenz eines Pakets gilt nicht automatisch für jedes Modell (im Spike gefunden: zwei Quaternius-«Worker», einer davon CC BY).
3. **Ungenutzte Animationen werden entfernt** (`pnpm models:prepare`); `content:check` lehnt Modelle mit nicht katalogisierten Animationen ab.
4. **Übrige Assets** (Sound, Schrift):
   - Zulässig: Eigenproduktion, CC0, CC BY (mit Nennung im Abspann), OFL für Schriften.
   - Kommerziell lizenzierte Packs nur, wenn die Bedingungen den Einsatz in einem verteilten Web-Spiel erlauben.
5. **Nicht zulässig:**
   - CC BY-NC (der Schulkontext ist nicht automatisch «nicht kommerziell», und es blockiert spätere Nutzung);
   - CC BY-SA für Grafik im Hauptpaket (Unklarheit beim Copyleft);
   - Assets unklarer Herkunft;
   - Bilder aus Lehrmittel/Suva/Electrosuisse.
6. **Gekaufte Packs dürfen in der Regel nicht in ein öffentliches Repository.** Vor einem Kauf ist zu entscheiden: Repo privat halten **oder** Assets in ein separates privates Repo/Storage auslagern und beim Build einbinden.
7. **KI-generierte Grafik und Modelle:** nur als Skizze oder Referenz für Eigenproduktion, nicht als fertiges Asset (uneinheitlicher Stil, ungeklärte Rechte). Falls doch verwendet: kennzeichnen.

**Kandidaten** (Lizenz jeweils pro Datei prüfen):

| Zweck | Kandidat | Bemerkung |
|---|---|---|
| Möbel, Innenräume | Kenney Furniture Kit (CC0) | über Poly Pizza als GLB beziehbar; kenney.nl blockt automatische Downloads (dann manuell) |
| Figuren | Quaternius-Figuren (CC0) | animiert; Lizenz pro Modell prüfen (siehe Regel 2) |
| Weitere Requisiten | KayKit-Pakete (CC0, itch.io) | Download nur manuell |
| Schrift | Schriften unter OFL | auf Umlaute prüfen; Schweizer Schreibung (ohne ß) |
| Sound | CC0-Sammlungen (z. B. Kenney Audio, freesound mit CC0-Filter) | Lizenz pro Datei festhalten |

## 4. Vorgehen

| Phase | Grafikstand |
|---|---|
| M2 (Umbau 3D, WP-19 bis WP-22) | Raumhülle aus Tiled, Modellkatalog und Palette, Möbel für drei Räume, Spielfigur und zwei NPCs, Qualitätsstufen, Nahansichten aus Modellen für Leiter und Kabelrolle |
| M2 (Mission 01, WP-05 bis WP-10) | Neue Gegenstände und Requisiten entstehen direkt als Katalogeinträge (Welt und Nahansicht in einem) |
| M3 (Playtest 1) | Oberflächenstil (WP-23) als **Stilprobe**: Lernende reagieren auf die Zielästhetik |
| M4–M5 | Werkstatt/Elektro-Requisiten, Nahansichten für Missionen 02/03, Anlagenansicht |
| M7 | Vereinheitlichung, Porträts, Icons, Audio |

**Werkzeuge:**
- Tiled für Maps;
- `parts`-YAML im Editor (Schema-Unterstützung über `content:schemas`);
- `pnpm models:prepare` für fremde Modelle;
- optional Blockbench für komplexere eigene glTF-Modelle.

**Export-Konvention:**
- GLB-Dateien unter `assets/models/`, komprimiert (WP-21);
- ein Katalogeintrag pro Modell.

## 5. Offene Entscheidungen

- **Wer gestaltet?** Der Bedarf an Zeichenarbeit sinkt deutlich: Möbel und Figuren entstehen durch Auswahl und Umfärben. Es bleiben eigene Requisiten (`parts`), Sicherheitszeichen, Icons und die Gesamtwirkung. Den Aufwand nach WP-21 neu schätzen. Entscheid bis Ende M2 (D5).
- **Repo öffentlich oder privat?** (wegen Regel 6; CC0-Modelle sind davon nicht betroffen)
- **Audio im MVP?** Empfehlung: Effekte ja (Feedback für Schalthandlungen ist spielerisch wichtig), Musik optional.
