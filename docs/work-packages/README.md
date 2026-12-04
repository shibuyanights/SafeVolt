# Arbeitspakete

Jedes Paket ist so geschnitten, dass es in einer bis wenigen Coding-Sessions abschliessbar und für sich überprüfbar ist. Aufbau: Ziel · Abhängigkeiten · Umfang · Nicht im Umfang · Akzeptanzkriterien · Tests.

| WP | Titel | Meilenstein | Hängt ab von |
|---|---|---|---|
| [00](WP-00-repo-tooling.md) | Repo, Tooling, CI | M0 | – |
| [01](WP-01-fachvalidierung-rechte.md) | Fachvalidierung und Rechteklärung | M0 → M7 | – |
| [02](WP-02-core-state.md) | Core: State, Commands, Events, Save | M1 | 00 |
| [03](WP-03-world-rendering.md) | Welt und Rendering | M1 | 00 |
| [04](WP-04-interaction-inspect.md) | Interaktion und Nahansicht | M1 | 02, 03 |
| [05](WP-05-dialogue.md) | Dialogue Engine | M1/M2 | 02, 06 (für YAML) |
| [06](WP-06-content-pipeline.md) | Content-Pipeline | M2 | 00 |
| [07](WP-07-quest-engine.md) | Quest Engine | M2 | 02, 06 |
| [08](WP-08-inventory.md) | Inventar und Items | M2 | 02, 04, 06 |
| [09](WP-09-assessment.md) | Assessment Engine | M2 (Basis), M4 (Ausbau) | 02, 06 |
| [10](WP-10-mission-01.md) | Mission 01 – Der erste Arbeitstag | M2 | 04, 05, 07, 08, 09 |
| [11](WP-11-hazards-mission-02.md) | Gefahrensystem und Mission 02 | M4 | 10, 18a |
| [12](WP-12-simulation.md) | Simulation Engine | M5 | 02, 06 |
| [13](WP-13-mission-03.md) | Mission 03 – Der gefährliche Auftrag | M5 | 11, 12, 01 (V1–V4, V9) |
| [14](WP-14-events-progression.md) | Ereignisse und Progression | M5 | 07, 10 |
| [15](WP-15-backend.md) | Backend, Auth, Persistenz | M6 | 13 |
| [16](WP-16-dashboard.md) | Lehrpersonen-Dashboard | M6 | 09, 15 |
| [17](WP-17-art-audio.md) | Grafik, Audio, UI-Feinschliff | M0 → M7 | 03 (Format), sonst parallel |
| [18](WP-18-playtests-pilot.md) | Playtests und Pilot | M3, M5, M7 | 10 / 13 / 16 |

**Parallelisierbar:** 02 ‖ 03 ‖ 06 nach 00. 12 kann nach 06 jederzeit beginnen. 01 und 17 laufen durchgehend.
