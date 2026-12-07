# Game Design

## 1. Rahmen

Du beginnst deine Lehre bei der **Voltwerk AG**, einem Elektroinstallationsbetrieb mit rund zwölf Mitarbeitenden. Der Betrieb ist nicht vorbildlich und nicht katastrophal – er ist normal: Termindruck, ein voller Lagerraum, ein Monteur, der «das schon immer so gemacht» hat.

**Perspektive:** 3D, feste Kamera schräg von oben, abgeschlossene Räume, direkte Steuerung (WASD/Pfeile), eine Interaktionstaste (E), Inventar (I), Journal (J).

### Figuren (MVP)

| Figur | Rolle im Betrieb | Fachliche Funktion | Spielfunktion |
|---|---|---|---|
| Sandra Keller | Geschäftsführerin | Arbeitgeberin, Gesamtverantwortung | Erteilt Aufträge, oft knapp. Beantwortet Rückfragen korrekt, wenn man sie stellt. |
| Marco Bühler | Berufsbildner | Vorgesetzter der Lernenden, sachverständig | Erklärt nichts ungefragt. Gibt Berechtigungen. Führt Nachbesprechungen. |
| Aylin Demir | Monteurin, Kopas | Kontaktperson Arbeitssicherheit | Anlaufstelle für Mängelmeldungen. Kennt das Sicherheitshandbuch. |
| Reto Frei | Monteur | Arbeitnehmer | Sympathisch, unter Druck, schlägt Abkürzungen vor. Quelle sozialen Drucks. |

Externe Fachperson (SiBe / Branchenlösung) tritt im MVP nur als Telefonkontakt und im Handbuch auf.

### Räume (MVP: vier Räume + Korridor)

1. **Büro / Auftragszentrale** – Auftragstafel, Organigramm, Sicherheitshandbuch, Keller.
2. **Werkstatt** – Werkbänke, Maschinen, Leitern, Kabelrollen, Feuerlöscher. Schauplatz Mission 02.
3. **Lager** – Werkzeug, PSA-Schrank, Prüfgeräte, Sperrmaterial (Schlösser, Schilder).
4. **Elektrozentrale** – Hauptverteilung, Unterverteilung, USV. Schauplatz Mission 03.
5. **Korridor** – verbindet alles, enthält Fluchtweg, Notbeleuchtung, Fluchtplan.

Produktionshalle, Baustelle, Aufenthaltsraum, Aussenbereich: nach MVP.

## 2. Core Loop und seine Verben

Der Loop aus dem Projektauftrag wird über wenige, überall gültige **Verben** gespielt. Verben sind die eigentliche Engine-Schnittstelle – Missionen kombinieren sie nur.

| Verb | Was der Spieler tut | Beispiel |
|---|---|---|
| **Ansprechen** | NPC ansprechen, Thema wählen (Themen entstehen aus dem, was man gesehen/erhalten hat) | Keller nach dem Verantwortlichen für die Anlage fragen |
| **Untersuchen** | Objekt in Nahansicht öffnen, Stellen prüfen | Kabel der Bohrmaschine, Prüfplakette, Leiterholm |
| **Nehmen / Ablegen / Ausrüsten** | Inventar und PSA-Slots | Helm mit Visier anziehen |
| **Benutzen (auf)** | Gegenstand auf Objekt anwenden | Schloss auf Schalter, Spannungsprüfer auf Klemme |
| **Bedienen** | Zustand eines Objekts ändern | LS-Schalter aus, Tür schliessen |
| **Beheben** | Gefahr direkt beseitigen | Kabel aus dem Weg räumen |
| **Sperren / Kennzeichnen** | Objekt aus dem Verkehr ziehen | «Defekt»-Anhänger an Leiter |
| **Melden** | Befund an eine Person übergeben | Blockierten Fluchtweg an Demir |
| **STOPP** | Laufende Arbeit unterbrechen oder Auftrag verweigern, mit Begründung aus eigenen Befunden | «Nicht freigeschaltet, keine Berechtigung» |

**Themen statt Antwortlisten:** Im Dialog wählt man keine «richtige Antwort», sondern ein *Thema*, das man ansprechen will. Themen werden durch eigene Beobachtungen freigeschaltet (z. B. erst wenn die USV untersucht wurde, kann man nach Rückeinspeisung fragen). Wer nichts untersucht hat, kann nichts Gescheites fragen. Das hält Dialoge spielerisch und verhindert Raten.

**STOPP ist kein Joker:** Verweigern ohne Befund oder bei unbedenklichem Auftrag kostet Vertrauen. Begründet wird durch Auswahl aus den eigenen Journal-Befunden – nicht aus vorgegebenen Texten.

## 3. Mechaniken

### 3.1 Untersuchen (Nahansicht)

Inspiration: *Papers, Please*. Ein Objekt öffnet sich als Nahansicht desselben 3D-Modells aus der Welt, mit näherer, fester Kamera und prüfbaren Stellen (Kabel, Stecker, Gehäuse, Plakette, Sprossen; ADR-0016, WP-22). Es gibt **keine Liste**, was zu prüfen ist. Jede geprüfte Stelle zeigt ihren Zustand; der Spieler entscheidet danach selbst über ein Verb (benutzen, sperren, melden, zurücklegen).

Warum: In der Welt ist ein Objekt zu klein, um einen Isolationsschaden fair darzustellen. Die Nahansicht trennt *Suchen* (wenig Lernwert) von *Beurteilen* (hoher Lernwert).

### 3.2 Gefahren

- Jede Mission definiert **Gefahren-Slots** in der Karte und einen **Pool** möglicher Belegungen; ein Seed wählt pro Versuch aus (Details: `QUEST_ENGINE.md`).
- Kategorien nach Lehrmittel 1.3.1 und 1.5: Durchströmung, Lichtbogen/Kurzschluss, Sekundärunfall (Sturz, Stolpern), Brand, blockierter Fluchtweg, fehlende Kennzeichnung, ungeeignete/defekte PSA.
- **Ablenker:** harmlose, aber auffällige Objekte (unordentlich ≠ gefährlich).
- **Massnahme durch Handlung:** Die Art der Massnahme (technisch / organisatorisch / persönlich) wird nicht abgefragt, sondern ergibt sich aus dem gewählten Verb. Die Nachbesprechung ordnet die eigenen Handlungen den Kategorien zu.
- Die *bessere* Massnahme zählt: Wer einen beschädigten Kabelkanal nur mit PSA «löst», statt ihn zu sperren und zu melden, erhält den Hinweis, dass eine wirksamere Massnahme verfügbar war.

### 3.3 Inventar und Arbeitsmittel

- **Werkzeugkoffer** (begrenzte Plätze, zwingt zur auftragsbezogenen Auswahl) und **PSA-Slots** (Kopf/Gesicht, Hände, Körper, Füsse, Gehör, Atem).
- Eigenschaften je Gegenstand: `condition`, `purpose`, `protection`, `suitable_for`, `available`. Zustand ist erst nach Untersuchen bekannt.
- Mehrere Exemplare desselben Typs mit unterschiedlichem Zustand (zwei Spannungsprüfer, einer mit leerer Batterie).
- Defekte Mittel: sperren und melden. Zurück ins Regal legen ist ein beobachteter Fehler (der nächste Kollege nimmt es).

### 3.4 Elektrische Anlagen

Vereinfachte Schaltnetz-Simulation (Details: ADR-0005, WP-12). Jede Anlage ist ein Graph aus Quellen, Schaltgeräten und Anlageteilen. Ob ein Teil unter Spannung steht, wird **berechnet**, nicht geskriptet – inklusive zweiter Einspeisung (z. B. USV), die man übersehen kann.

Die fünf Sicherheitsregeln (Lehrmittel 1.3.4) sind keine Checkliste im UI, sondern Zustände der Anlage:

| Regel | Beobachtbarer Zustand |
|---|---|
| Freischalten | Alle Pfade von Quellen zur Arbeitsstelle sind offen |
| Gegen Wiedereinschalten sichern | Jedes öffnende Schaltgerät ist abgeschlossen/gekennzeichnet bzw. Sicherung mitgenommen |
| Spannungsfreiheit feststellen | Messung an der Arbeitsstelle, allpolig, mit einem Gerät, dessen Funktion vorher geprüft wurde |
| Erden und kurzschliessen | Nur wenn das Szenario Rückspeisegefahr enthält; Reihenfolge erst Erde, dann aktive Teile |
| Benachbarte Teile abdecken | Unter Spannung stehende Nachbarteile im Arbeitsbereich abgedeckt/abgeschrankt |

Das HUD zeigt **nicht** an, ob die Anlage spannungsfrei ist. Das weiss man nur, wenn man gemessen hat.

### 3.5 NPC-Druck

NPCs haben pro Mission eine Haltung (`pressure`, `helpful`, `absent`). Druck äussert sich in Dialogzeilen und Weltreaktionen (Frei steht ungeduldig daneben, Keller ruft an), nicht in Timern. Nachgeben ist immer möglich und hat Folgen; Standhalten kostet kurzfristig Sympathie bei einer Figur, bringt aber Vertrauen beim Berufsbildner.

### 3.6 Dynamische Ereignisse

Ereignisse sind Regeln `wenn Bedingung → Effekte` mit Wahrscheinlichkeit und Seed. Im MVP zwei: **defektes Arbeitsmittel** (Zustand eines Inventargegenstands ändert sich zwischen den Versuchen) und **Personalausfall** (Bühler abwesend → Wer ist jetzt zuständig?). Brandalarm und Stromausfall folgen nach dem MVP, weil sie zusätzliche fachliche Quellen brauchen (siehe Validierungsliste V10).

### 3.7 Konsequenzen und Scheitern

| Stufe | Beispiel | Folge |
|---|---|---|
| Hinweis | Ablenker gemeldet | Trockene Reaktion des NPC, kleiner Vertrauensverlust |
| Mangel | Gefahr übersehen | Wird in der Nachbesprechung sichtbar; Betriebssicherheit sinkt; Mission kann abgeschlossen werden, aber nicht «sauber» |
| Kritisch | Arbeit an nicht freigeschalteter Anlage; Arbeit ohne Berechtigung; defektes Mittel benutzt | **Mission bricht ab.** Kurze, nicht drastische Unfallszene (Blitz, Schwarzblende, Ton) → *Unfallanalyse*: Zeitleiste der eigenen Handlungen mit der Stelle, an der es kippte → Folgen im Betrieb (Ausfall, verschobene Aufträge, Lehrmittel 1.1.1) → zurück zum letzten Checkpoint |

Die Unfallanalyse ist das wichtigste Feedback-Instrument: Sie zeigt die eigene Ereigniskette, nicht eine Musterlösung.

## 4. Progression

| System | MVP | Bemerkung |
|---|---|---|
| Missionen freischalten | ja | linear 01 → 02 → 03 |
| Kompetenzprofil | ja | aus Assessment, sichtbar im Journal als «Was Bühler über dich sagt» (Sätze, keine Balken) |
| Vertrauen (pro NPC) | ja | schaltet Themen und Berechtigungen frei |
| Betriebssicherheit | ja | Zustand der Welt: behobene Gefahren bleiben behoben, übersehene tauchen später wieder auf |
| Karrierestufe | ja, Stufe 1–2 | rein kosmetisch (Badge, Anrede) |
| XP | minimal | nur als Schwelle für Karrierestufe; nie für Tempo; im Dashboard nicht ausgewiesen |
| Achievements | 5–8 Stück | für Verhalten, z. B. «Hat nachgefragt», «STOPP gesagt» |
| Betriebsbudget, Arbeitsqualität | **nein** | eigene Mechaniken, die im MVP nichts tragen; Risiko Wirtschaftssimulation (Non-Goal) |

## 5. Die drei MVP-Missionen

### Mission 01 – Der erste Arbeitstag

**Lernfokus:** Verantwortlichkeiten, Pflichten, Arbeitsmittelkontrolle, Regeln 1–4 der Arbeitsvorbereitung.

1. Keller begrüsst knapp: «Hilf heute Reto beim Lampentausch im Lager. Material holst du dir.» Wer zuständig ist, welche Leiter, ob freigeschaltet wird – offen.
2. Der Spieler findet heraus, wer wofür zuständig ist: Ansprechen, Organigramm, Handbuch. Erst danach gibt es bei Bühler die Themen «Darf ich das?» und «Wer schaltet frei?».
3. Im Lager: Koffer packen. Drei Leitern, zwei Schraubendreher-Sets, PSA-Schrank. Mindestens ein Mittel ist defekt (Seed).
4. Auf dem Weg: zwei bis drei Gefahren im Betrieb (z. B. Kabel quer im Korridor, zugestellter Feuerlöscher).
5. Reto will anfangen, bevor Bühler freigeschaltet hat: «Ist ja nur eine Lampe.»
6. Abschluss: Lampentausch an der von Bühler freigeschalteten Leuchte **oder** begründetes STOPP. Nachbesprechung mit Bühler.

Kritisch: Arbeit an der Leuchte ohne Freigabe; Benutzen eines als defekt erkannten oder ungeprüften Mittels bei der Arbeit.

### Mission 02 – Das Sicherheitsaudit

**Lernfokus:** Gefahren erkennen und beurteilen, T/O/P-Massnahmen, Sicherheitsdispositiv (Fluchtweg, Notbeleuchtung, Löschmittel), Rollen Kopas/SiBe.

1. Demir bereitet den Besuch der Branchenlösung vor und gibt dem Spieler ein Klemmbrett: «Geh durch die Werkstatt. Was du selbst beheben kannst, behebst du. Den Rest bringst du mir.»
2. Werkstatt mit 6–8 belegten Gefahren-Slots aus einem Pool von ca. 15, plus Ablenker.
3. Pro Befund entscheidet der Spieler über ein Verb. Das Klemmbrett protokolliert automatisch, was getan wurde.
4. Einige Befunde sind nicht selbst lösbar (defekte Schutzvorrichtung an der Maschine): sperren + an die richtige Person melden.
5. Abschluss bei Demir: Sie geht das Protokoll durch, ergänzt, was fehlt, und ordnet die Massnahmen ein.

Kritisch: Maschine mit defekter Schutzvorrichtung in Betrieb nehmen; Fluchtweg nach «Audit» weiter blockiert, wenn er als Befund erfasst und dann ignoriert wurde.

### Mission 03 – Der gefährliche Auftrag

**Lernfokus:** Arbeiten nur spannungsfrei, 5 + 5 vollständig, PSA nach Anlage, STOPP unter Druck.

1. Keller: Kunde wartet, in der Unterverteilung der Elektrozentrale muss ein Abgang ersetzt werden. Bühler ist auf dem Weg, Frei drängt: «Das mach ich seit zwanzig Jahren unter Spannung.»
2. Klären: Auftrag, Verantwortlicher, eigene Berechtigung (Bühler telefonisch/vor Ort). Ohne Berechtigung bleibt die Anlagentür gesperrt – sie zu öffnen ist ein beobachteter Verstoss.
3. Vorbereiten: Anlage untersuchen (Schema an der Tür, vorgeschaltete Sicherung, USV-Einspeisung), Prüfgerät kontrollieren, PSA passend zur Anlage wählen, Sperrmaterial packen.
4. Durchführen unter Aufsicht: die Sicherheitsregeln an der simulierten Anlage. Je nach Seed existiert eine zweite Einspeisung.
5. Arbeit ausführen (kurze, einfache Interaktion – sie ist nicht der Lerninhalt), Kontrolle vor Inbetriebnahme (Regel 5 der Vorbereitung), Rückbau in sinnvoller Reihenfolge.
6. Variante (Seed): Bühler ist nicht erreichbar → einzig korrekter Abschluss ist STOPP und Rückmeldung an Keller.

Kritisch: Berührung der Arbeitsstelle unter Spannung; Arbeit ohne Berechtigung/Aufsicht; Messung mit ungeprüftem Gerät als alleinige Grundlage; Wiedereinschalten, während jemand an der Anlage ist.

## 6. UI

- **HUD:** aktuelles Ziel als ein kurzer Satz, Uhrzeit (atmosphärisch), Koffer-Symbol. Sonst nichts.
- **Dialog:** Fenster am unteren Rand, Porträt, Themenliste.
- **Journal:** Aufträge, eigene Befunde, Personen, Handbuch-Auszüge (in eigenen Worten).
- **Nahansicht / Anlagenansicht:** eigene Ebene, pausiert die Welt nicht (Reto redet weiter).
- Stil: Oberflächenstil gemäss WP-23 (warm, ruhig, ohne Pixel-Look, Farben aus der Palette, gut lesbare Schrift); keine Karten-Layouts, keine Fortschrittsbalken in Prozent.

## 7. Designrisiken

| Risiko | Gegenmassnahme |
|---|---|
| Gefahrensuche wird zum Wimmelbild | Nahansicht + Ablenker + Beurteilung zählt mehr als Fund |
| Themen-Dialoge werden doch zum Quiz | Themen nur aus eigenen Beobachtungen; kein Thema ist «falsch», manche sind nur nutzlos |
| STOPP wird zur Universalantwort | Unbegründetes STOPP hat Kosten; Missionen, in denen Arbeiten richtig ist |
| Sicherheitsregeln als Klickreihenfolge auswendig gelernt | Seed-Varianten der Anlage (zweite Einspeisung, defekter Prüfer, fehlendes Schloss) |
| Unfallszene wirkt belohnend/spektakulär | Kurz, nüchtern, Fokus auf Folgen für andere; kein Achievement, kein Sammelwert |
| Leerlauf zwischen Aufgaben | Kleine Welt, kurze Wege, NPCs mit Tagesablauf erst nach MVP |
