# ADR-0007: Pseudonymer Zugang über Klassencode

**Status:** vorgeschlagen · **Datum:** 2026-12-04

## Kontext

Das System speichert Verhaltensdaten teils minderjähriger Lernender und zeigt sie Lehrpersonen. Es soll an Schulen self-hosted laufen, ohne E-Mail-Versand oder externe Identitätsdienste. Die datenschutzrechtliche Einordnung (Schule als Verantwortliche, kantonale Vorgaben) muss die Schule vornehmen; die Architektur soll sie leicht machen.

## Entscheid

1. Lehrpersonen legen eine **Klasse** an und erhalten einen **Klassencode**.
2. Lernende treten mit Klassencode bei und wählen ein **Pseudonym** und eine kurze **PIN**. Keine Namen, keine E-Mail-Adressen, keine Geburtsdaten.
3. Die Zuordnung Pseudonym ↔ Person führt die Lehrperson ausserhalb des Systems (oder gar nicht).
4. Lehrpersonen melden sich mit E-Mail und Passwort an (argon2); Konten werden von einem Admin per CLI angelegt.
5. PIN vergessen → Lehrperson setzt sie im Dashboard zurück.
6. Löschen einer Klasse entfernt alle zugehörigen Daten. Aufbewahrungsfrist für Events konfigurierbar.
7. Keine Drittanbieter-Requests (Fonts, Analytics, CDNs) aus Spiel oder Dashboard.

## Konsequenzen

- (+) Minimale Personendaten; ein Datenabfluss enthält keine direkten Identifikatoren.
- (+) Kein Mailserver, kein SSO nötig.
- (−) Pseudonyme sind in kleinen Klassen faktisch personenbeziehbar – das System ist datenschutzfreundlich, nicht anonym. In der Betriebsdokumentation klarstellen.
- (−) Kein Self-Service für vergessene Zugänge.
- (−) Unpassende Pseudonyme möglich. Gegenmassnahme: Lehrperson kann umbenennen; optional Auswahl aus generierten Namen.

## Alternativen

- **Schul-SSO (z. B. edulog, Microsoft):** komfortabel, aber externe Abhängigkeit und Personendaten im System. Später als optionaler Adapter.
- **Ganz ohne Login (nur lokaler Speicher):** kein Dashboard möglich.
- **E-Mail-Registrierung:** unnötige Personendaten, Mailversand.
