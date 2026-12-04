# ADR-0003: Client-first; Backend erst nach dem Prototyp

**Status:** vorgeschlagen · **Datum:** 2026-12-04

## Kontext

Der Auftrag priorisiert einen frühen spielbaren Prototyp vor Backend-Infrastruktur, nennt aber FastAPI, PostgreSQL und Docker Compose als Stack sowie persistenten Fortschritt und ein Dashboard als MVP-Bestandteile.

## Entscheid

1. Bis und mit Meilenstein M5 gibt es **kein Backend**. Snapshot und Event-Log liegen in `localStorage` hinter einem `PersistenceAdapter`-Interface.
2. Ab M6 kommt `services/api` (FastAPI, SQLAlchemy 2, Alembic) mit **PostgreSQL** dazu. Der Client bleibt offline-fähig: Events werden lokal gepuffert und als idempotente Batches gesendet.
3. Der Server enthält **keine Spiellogik**. Er authentifiziert, speichert und aggregiert.
4. PostgreSQL wird beibehalten (nicht SQLite): JSONB für Snapshots/Events, parallele Schreibzugriffe einer Klasse, und es entspricht dem gewünschten Stack. Der Mehraufwand gegenüber SQLite ist mit Docker Compose gering.

## Konsequenzen

- (+) Der Prototyp ist eine statische Website – per Link oder USB-Stick testbar.
- (+) Datenmodell und Events sind durch drei gespielte Missionen erprobt, bevor ein Schema in der Datenbank fixiert wird.
- (−) Bis M6 kein geräteübergreifender Fortschritt und kein Dashboard. Für Playtests ausreichend (Event-Log als JSON exportierbar).
- (−) Clientseitige Logik ist manipulierbar. Für formative Zwecke akzeptiert (ADR-0006).

## Alternativen

- **Backend von Anfang an:** verzögert den ersten Playtest um Wochen und fixiert ein ungetestetes Schema. Verworfen.
- **SQLite:** betrieblich am einfachsten und für eine Schule ausreichend. Bleibt die Rückfalloption, falls der Betrieb von PostgreSQL an der Schule ein Hindernis ist; SQLAlchemy hält den Wechsel billig, solange JSONB-spezifische Abfragen in Views gekapselt sind.
- **Backend-as-a-Service:** widerspricht Self-Hosting und «keine externen Dienste».
