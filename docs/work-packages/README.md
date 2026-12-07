# Arbeitspakete

Jedes Paket ist so geschnitten, dass es in einer bis wenigen Coding-Sessions abschliessbar und für sich überprüfbar ist. Aufbau: Ziel · Abhängigkeiten · Umfang · Nicht im Umfang · Akzeptanzkriterien · Tests.

| WP | Titel | Meilenstein | Hängt ab von |
|---|---|---|---|
| [00](WP-00-repo-tooling.md) | Repo, Tooling, CI | M0 | – |
| [01](WP-01-fachvalidierung-rechte.md) | Fachvalidierung und Rechteklärung | M0 → M7 | – |
| [02](WP-02-core-state.md) | Core: State, Commands, Events, Save | M1 | 00 |
| [03](WP-03-world-rendering.md) | Welt und Rendering (2D) – **ersetzt durch WP-19** | M1 | 00 |
| [04](WP-04-interaction-inspect.md) | Interaktion und Nahansicht | M1 | 02, 03 |
| [05](WP-05-dialogue.md) | Dialogue Engine | M2 | 02, 06 (für YAML), 21 |
| [06](WP-06-content-pipeline.md) | Content-Pipeline | M2 | 00 |
| [07](WP-07-quest-engine.md) | Quest Engine | M2 | 02, 06 |
| [08](WP-08-inventory.md) | Inventar und Items | M2 | 02, 04, 06, 22 |
| [09](WP-09-assessment.md) | Assessment Engine | M2 (Basis), M4 (Ausbau) | 02, 06 |
| [10](WP-10-mission-01.md) | Mission 01 – Der erste Arbeitstag | M2 | 04, 05, 07, 08, 09 |
| [11](WP-11-hazards-mission-02.md) | Gefahrensystem und Mission 02 | M4 | 10, 18a |
| [12](WP-12-simulation.md) | Simulation Engine | M5 | 02, 06 |
| [13](WP-13-mission-03.md) | Mission 03 – Der gefährliche Auftrag | M5 | 11, 12, 01 (V1–V4, V9) |
| [14](WP-14-events-progression.md) | Ereignisse und Progression | M5 | 07, 10 |
| [15](WP-15-backend.md) | Backend, Auth, Persistenz | M6 | 13 |
| [16](WP-16-dashboard.md) | Lehrpersonen-Dashboard | M6 | 09, 15 |
| [17](WP-17-art-audio.md) | Grafik, Audio, UI-Feinschliff | M0 → M7 | 20 (Formate), sonst parallel |
| [18](WP-18-playtests-pilot.md) | Playtests und Pilot | M3, M5, M7 | 10 / 13 / 16 |
| [19](WP-19-3d-world.md) | 3D-Welt: Ansicht, Kamera, Kollision, Raumwechsel | M2 (Umbau 3D) | 04, 06 |
| [20](WP-20-models-map-convention.md) | Modelle und Kartenkonvention 3D | M2 (Umbau 3D) | 19 |
| [21](WP-21-characters-quality.md) | Figuren, NPCs und Qualitätsstufen | M2 (Umbau 3D) | 20 |
| [22](WP-22-3d-closeups.md) | Nahansichten aus 3D-Modellen | M2 (Umbau 3D) | 21, 04 |
| [23](WP-23-ui-style.md) | Oberflächenstil | M3 | 10, 22 |

**Parallelisierbar:** 02 ‖ 03 ‖ 06 nach 00. 12 kann nach 06 jederzeit beginnen (Anlagenansicht nach dem Ansatz von WP-22). 01 und 17 laufen durchgehend.

**Reihenfolge seit dem 3D-Entscheid (ADR-0015, ADR-0016; 2026-12-07):** 19 → 20 → 21 → 22 → 05 → 08 → 07 → 09 → 10 → 23 → Playtest M3 (18a). WP-19 bis WP-22 sind vor WP-05 fertig: Die NPC-Interaktion entsteht direkt in 3D, NPC-Aussehen und Platzierung (WP-21) gibt es schon, und neue Gegenstände aus Inventar und Mission 01 entstehen nur einmal als Modell (WP-22).
