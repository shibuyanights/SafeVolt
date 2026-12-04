# Asset Strategy

Die Grafik ist das grösste Produktionsrisiko des Projekts: Code lässt sich mit KI-Unterstützung schnell erzeugen, kohärente Pixel-Art nicht. Diese Strategie minimiert die Menge an Eigenproduktion und legt sie dorthin, wo sie didaktisch zählt.

## 1. Art Direction

| Aspekt | Festlegung |
|---|---|
| Welt | 16 × 16 px Kacheln, Figuren ca. 16 × 24 px, ganzzahlig skaliert (3× / 4×) |
| Nahansichten | eigene Illustrationen, ca. 160 × 120 px, gleiche Palette – hier steckt der Detailgrad (ADR-0008) |
| Palette | eine feste Palette (ca. 32 Farben), gedeckte Werkstatt-Töne; Signalfarben (Gelb, Rot, Grün) **ausschliesslich** für Sicherheitsrelevantes |
| Ton | sachlich, leicht warm; nicht niedlich, nicht düster |
| UI | Pixel-Rahmen (9-Slice), Bitmap-Schrift mit Umlauten, keine Schatten/Glassmorphism |
| Tageszeit | Farb-Overlay auf der Kamera (Morgen/Mittag/Abend), keine eigenen Tilesets |
| Sicherheitszeichen | eigene Pixel-Fassungen nach den genormten Formen und Farben (Rettungszeichen grün, Verbot rot, Warnung gelb) – keine Kopien aus Lehrmittel oder Suva-Unterlagen |

Warum 16 px + Nahansicht statt 32 px überall: Die Lernhandlung ist das Beurteilen eines Details (Isolationsschaden, Plakette, Sprosse). Das braucht Auflösung – aber nur am untersuchten Objekt. 32-px-Welt hiesse vierfacher Aufwand für jede Kachel ohne Lerngewinn.

## 2. Bedarf MVP (Grössenordnung)

| Kategorie | Menge | Quelle |
|---|---|---|
| Tileset Innenräume (Böden, Wände, Türen, Möbel) | 1 Set | lizenziertes Pack oder CC0, angepasst |
| Tileset Werkstatt/Elektro (Werkbank, Verteilung, Kabelkanal, Leitern, Maschinen) | ca. 60 Kacheln | **Eigenproduktion** (gibt es so nicht zu kaufen) |
| Figuren | 5 (Spieler + 4 NPCs), je 4 Richtungen × Idle/Walk | Pack-Basis + Anpassung (Arbeitskleidung) |
| Porträts für Dialoge | 4 | Eigenproduktion |
| Nahansichten | ca. 15 Objekte, je 2–4 Zustände | **Eigenproduktion** |
| Anlagenansicht (Verteilung, Schaltgeräte, Schlösser, Schilder, Prüfer) | 1 Ansicht, ca. 30 Elemente | **Eigenproduktion** |
| Icons (Items, PSA, Verben) | ca. 50 à 16 px | Eigenproduktion / CC0 |
| UI-Rahmen, Schrift | 1 Set | CC0 / OFL |
| Sound | ca. 25 Effekte, 2–3 Musikstücke | CC0 / eigene |

## 3. Quellen und Lizenzen

Regeln:

1. Jedes Asset hat einen Eintrag in `assets/LICENSES.md`: Datei/Ordner, Urheber, Quelle (URL), Lizenz, Kaufbeleg-Referenz, Bearbeitungen.
2. Zulässig: Eigenproduktion, CC0, CC BY (mit Nennung im Abspann), kommerziell lizenzierte Packs, deren Bedingungen den Einsatz in einem verteilten Web-Spiel erlauben.
3. **Nicht** zulässig: CC BY-NC (Schulkontext ist nicht automatisch «nicht kommerziell», und es blockiert spätere Nutzung), CC BY-SA für Grafik im Hauptpaket (Copyleft-Unklarheit), Assets unklarer Herkunft, Bilder aus Lehrmittel/Suva/Electrosuisse.
4. **Gekaufte Packs dürfen in der Regel nicht in ein öffentliches Repository.** Entscheidung vor dem ersten Kauf: Repo privat halten **oder** Assets in ein separates privates Repo/Storage auslagern und beim Build einbinden. Die Lizenzbedingungen jedes Packs sind vor dem Kauf konkret zu lesen und in `LICENSES.md` zu zitieren.
5. KI-generierte Grafik: nur als Skizze/Referenz für Eigenproduktion, nicht als fertiges Asset (uneinheitlicher Stil, ungeklärte Rechte). Falls doch verwendet: kennzeichnen.

Kandidaten (Lizenz jeweils vor Einsatz prüfen):

| Zweck | Kandidat | Bemerkung |
|---|---|---|
| Platzhalter/Prototyp | Kenney-Packs | CC0, sofort einsetzbar, stilistisch generisch |
| Innenräume, Figuren-Generator | kommerzielle 16-px-Interior-Packs (z. B. auf itch.io) | günstig, grosser Umfang; Weitergabe der Rohdaten meist untersagt → Regel 4 |
| Schrift | Pixel-Fonts unter OFL | auf Umlaute und ß-freie Schweizer Schreibung prüfen |
| Sound | CC0-Sammlungen (z. B. Kenney Audio, freesound mit CC0-Filter) | Lizenz pro Datei festhalten |

## 4. Vorgehen

| Phase | Grafikstand |
|---|---|
| M1–M2 | Platzhalter (CC0), farbcodierte Rechtecke für Elektro-Objekte. Kein Polishing. |
| M3 (Playtest 1) | Ein Raum und drei Nahansichten im Zielstil als **Stilprobe** – Lernende sollen auf die Zielästhetik reagieren können |
| M4–M5 | Eigenproduktion Werkstatt/Elektro-Kacheln und Nahansichten parallel zu den Missionen |
| M7 | Vereinheitlichung, Animationen, Audio |

Werkzeuge: Aseprite (Sprites, Nahansichten), Tiled (Maps). Export-Konvention: Spritesheets als PNG + JSON (Aseprite-Format), ein Atlas pro Raum/Ansicht.

## 5. Offene Entscheidungen

- **Wer zeichnet?** Eigenproduktion von ca. 15 Nahansichten und 60 Kacheln sind grob 40–80 Stunden für eine geübte Person. Optionen: selbst, Auftrag an Pixel-Artist (Budget), Kooperation mit einer Gestaltungsklasse. Entscheid bis Ende M2 nötig.
- **Repo öffentlich oder privat?** (wegen Regel 4)
- **Audio im MVP?** Empfehlung: Effekte ja (Feedback für Schalthandlungen ist spielerisch wichtig), Musik optional.
