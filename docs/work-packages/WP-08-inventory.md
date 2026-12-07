# WP-08 – Inventar und Items

**Meilenstein:** M2 · **Abhängigkeiten:** WP-02, WP-04, WP-06, WP-22 (Nahansichten aus Modellen)

## Ziel
Werkzeugkoffer und PSA-Slots mit Item-Instanzen, deren Zustand erst durch Untersuchen bekannt wird.

## Umfang
- Core-Modul `inventory`: Instanzen mit Typ, Variante, `inspected`, `tagged`, `location`; Koffer mit begrenzter Platzzahl; PSA-Slots.
- Commands `take`, `drop`, `equip`, `unequip`, `use … on …`, `tag`.
- Lagerorte in der Welt (Regal, Schrank) als Container-Objekte mit Auswahlansicht.
- Varianten-Zuweisung beim Missions-Setup per Seed.
- Benannte Checks: `inventory.has`, `item.inspected`, `ppe.meets`, `item.condition_known`.
- Events: `item.taken`, `item.returned`, `item.used` (mit `inspected: bool`, `condition`), `item.tagged`, `ppe.equipped`.
- Regel: Ablegen eines als defekt erkannten, nicht gekennzeichneten Mittels in einen Lagerort erzeugt `item.defect_returned`.
- Overlay: Koffer-Raster, PSA-Figur, Untersuchen aus dem Inventar.
- Darstellung: Jeder Item-Typ hat ein Modell im Katalog (`gltf` oder `parts`, WP-20). Welt, Lagerort und Nahansicht zeigen dasselbe Modell; die Nahansicht entsteht daraus (WP-22), es gibt keine Nahansicht-Bilder.
- Item-Typen für Mission 01 (Leitern, Schraubendreher, Spannungsprüfer, Helm, Brille, Handschuhe, Schuhe, «Defekt»-Anhänger).

## Nicht im Umfang
Haltbarkeit/Verschleiss über Zeit, Kaufen/Budget, Crafting.

## Akzeptanzkriterien
- [ ] Zwei Instanzen desselben Typs können unterschiedliche Varianten haben und sind in der Welt nicht unterscheidbar.
- [ ] Koffer voll → Aufnehmen wird abgelehnt (keine stille Erweiterung).
- [ ] `use` mit ungeprüftem Mittel ist möglich und wird im Event sichtbar.
- [ ] `ppe.meets` wertet eine Anforderung aus dem Content aus (keine Werte im Code).
- [ ] Neue Item-Typen nur per YAML + Katalogeintrag (Modell) + Icon; die Nahansicht entsteht aus dem Modell, ohne Code und ohne Bild.

## Tests
Unit: Kapazität, Slots, Varianten per Seed, `defect_returned`. Playthrough: Koffer packen, defektes Mittel kennzeichnen und melden.
