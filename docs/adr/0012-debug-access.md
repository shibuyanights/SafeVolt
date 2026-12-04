# ADR-0012: Debug-Zugang und Debug-Commands

**Status:** vorgeschlagen · **Datum:** 2026-12-04

## Kontext

End-to-End-Tests und die Entwicklung brauchen Zugriff auf den Spielzustand im Browser: Commands absetzen, Zustand lesen, einen Fakt setzen (z. B. `door.storage.locked`), bevor es dafür Spielmechaniken gibt. Gleichzeitig darf daraus kein Weg entstehen, Spiellogik an der Engine vorbei in die App zu legen, und Versuche mit Eingriffen dürfen die Auswertung nicht verfälschen.

## Entscheid

1. **`window.safevolt`** (`dispatch`, `getState`, `world()`) gibt es nur, wenn das Build-Flag `VITE_ENABLE_DEBUG` nicht `false` ist **und** der Dev-Modus läuft oder die URL `?debug` enthält. Standard: an. Für den Pilot wird das Flag abgeschaltet (PROGRESS.md, T1).
2. **Die App erweitert die Command-Registry der Engine ausschliesslich um Debug-Commands** (Präfix `debug.`), nur wenn der Debug-Zugang aktiv ist, und **nie für Spiellogik**. Spiellogik gehört in den Core bzw. in Content.
3. **Debug-Commands markieren ihre Events** mit `data.debug = true`. Assessment und Analytics können Versuche mit solchen Events erkennen und ausschliessen.
4. Erster Debug-Command: `debug.set_fact { key, value }` – setzt einen nicht reservierten Fakt; lehnt reservierte Schlüssel, ungültige Werte und Nicht-Änderungen ab.

## Konsequenzen

- (+) Tests können Zustände herstellen, ohne Spiellogik in Scenes oder Tests zu duplizieren.
- (+) Debug-Eingriffe sind im Event-Log sichtbar.
- (−) Normale Commands, die über `window.safevolt.dispatch` abgesetzt werden, sind von Spielerhandlungen nicht unterscheidbar. Für Tests unschädlich; im Pilot ist der Zugang abgeschaltet.
- (−) Wer die Entwicklerwerkzeuge des Browsers nutzt, kann im Client ohnehin eingreifen (ADR-0006: Assessment läuft im Client). Das Flag senkt die Hürde, ersetzt aber keine Sicherheitsgrenze.

## Alternativen

- **Eigener E2E-Build:** Tests würden nicht den ausgelieferten Build prüfen. Verworfen.
- **Debug-Commands im Core:** würden in jedem Build existieren. Verworfen.
