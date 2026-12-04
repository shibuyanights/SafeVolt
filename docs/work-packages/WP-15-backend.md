# WP-15 – Backend, Auth, Persistenz

**Meilenstein:** M6 · **Abhängigkeiten:** WP-13 (Datenmodell durch drei Missionen erprobt), WP-01 Punkt 8 (Datenschutz abgestimmt)

## Ziel
Fortschritt und Events liegen serverseitig; das System startet mit einem Befehl auf einem Schulserver (ADR-0003, ADR-0007).

## Umfang
- `services/api`: FastAPI, SQLAlchemy 2, Alembic, Pydantic-Modelle; Schema gemäss `DATA_MODEL.md` §5.
- Auth: Lernende per Klassencode + Pseudonym + PIN; Lehrpersonen per E-Mail + Passwort (argon2); Session-Cookie (HttpOnly, SameSite); Rate-Limit auf Login.
- Endpunkte: `POST /auth/join`, `POST /auth/login`, `POST /auth/teacher`, `GET/PUT /saves/{slot}`, `POST /events:batch` (idempotent über `event_id`, `UNIQUE(attempt_id, seq)`), `POST /attempts`, `POST /attempts/{id}/result` (Observations), Klassenverwaltung (anlegen, Code erneuern, PIN zurücksetzen, löschen).
- CLI: Lehrperson anlegen, Klasse exportieren, Daten älter als N Monate löschen.
- Client: `ApiPersistenceAdapter` mit lokalem Puffer, Batch-Upload, Wiederholung bei Fehlern, Konflikt = neuerer Snapshot gewinnt; Login-/Beitrittsbildschirm im Spielstil.
- Docker Compose: `web` (Caddy: statische Builds + Reverse Proxy), `api`, `db` (Volume); `.env.example`; Healthchecks.
- Betriebsdoku `docs/OPERATIONS.md`: Installation, Update, Backup/Restore, Löschen, HTTPS im Schulnetz.
- Schema-Kompatibilität TS ↔ Python: Event- und Observation-Schema als JSON Schema aus Zod exportiert und in pytest gegen Pydantic geprüft.

## Nicht im Umfang
Spiellogik oder Bewertung auf dem Server, SSO, E-Mail-Versand, Mandantenfähigkeit über mehrere Schulen, WebSockets.

## Akzeptanzkriterien
- [ ] `docker compose up` auf frischer Maschine → Spiel und Lehrpersonen-Login erreichbar.
- [ ] Spielstand auf Gerät A begonnen, auf Gerät B fortgesetzt.
- [ ] Netzwerk während einer Mission getrennt → weiterspielbar; nach Wiederverbindung sind alle Events genau einmal gespeichert.
- [ ] Doppelt gesendeter Batch erzeugt keine Duplikate.
- [ ] Klasse löschen entfernt alle abhängigen Daten (Test).
- [ ] Keine Requests an fremde Hosts (Playwright prüft Netzwerkzugriffe).
- [ ] Backup und Restore einmal real durchgeführt und dokumentiert.

## Tests
pytest mit Postgres-Container: Auth, Idempotenz, Kaskaden, Berechtigungen (Lehrperson sieht nur eigene Klassen). Playwright: Beitritt → spielen → Reload → Fortsetzung; Offline-Szenario.
