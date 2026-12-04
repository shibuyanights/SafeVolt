# ADR-0009: Eigenes minimales Dialogformat

**Status:** vorgeschlagen · **Datum:** 2026-12-04

## Kontext

Dialoge sollen keine Frage-Antwort-Quizze sein. Das Design sieht zwei Formen vor: **Themen-Hubs** (Spieler wählt, was er anspricht; Themen entstehen aus eigenen Befunden) und **Skript-Dialoge** (NPC spricht, der Spieler antwortet durch Handeln in der Welt). Etablierte Dialogsprachen (Ink, Yarn Spinner) sind auf verzweigte Antwortbäume optimiert und bringen eine eigene Variablen- und Bedingungssprache mit.

## Entscheid

Eigenes YAML-Format mit zwei Knotentypen (`topics`, `lines`), das für Sichtbarkeit und Folgen die **vorhandene** Bedingungs- und Effekt-DSL nutzt (siehe `QUEST_ENGINE.md` §6). Keine Variablen, keine Schleifen, keine Funktionen im Dialog.

## Konsequenzen

- (+) Eine Bedingungssprache im ganzen Projekt; Dialoge greifen direkt auf Fakten und Befunde zu.
- (+) Das Format erzwingt das Design: Antwortbäume sind schlicht nicht ausdrückbar.
- (+) Wenig Code (Parser entfällt, Zod-Schema genügt).
- (−) Kein Autorenwerkzeug, keine Vorschau. Ein einfacher Dialog-Runner im Terminal (`tools/`) reicht für den MVP.
- (−) Bei erzähllastigen späteren Themen evtl. zu karg.

## Neubewertung

Wenn mehr als ca. 40 Dialoge existieren oder Autoren ohne Entwicklerhintergrund schreiben sollen: Ink (inkjs) als Autorenformat prüfen, mit Brücke zu Fakten/Effekten.

## Alternativen

- **Ink / inkjs:** ausgereift, gutes Autorenwerkzeug; zweite Zustands- und Bedingungswelt neben dem Core, lädt zu Antwortbäumen ein.
- **Yarn Spinner:** ähnlich, JS-Laufzeit weniger etabliert.
