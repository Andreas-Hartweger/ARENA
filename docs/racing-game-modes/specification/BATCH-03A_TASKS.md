# Arbeitspakete (Abhängigkeiten verbindlich)

## PRE-A01 – 02D-Abnahme & Basis
Voraussetzung: —. Ergebnis: Read-only Review, Pflichtnachweise 158, 02C Ausnahme getrennt, genehmigter Merge/CI, finaler SHA und API-Diff, historische Nachweise sichern. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## RA-001 – Architektur & Contracts
Voraussetzung: PRE-A01. Ergebnis: Typisierte Registry/Session/Commands/Events/Result/Fingerprint; Versionen und Fixture-Konvention, Integrationsplan. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## RA-002 – Shared World & Collision
Voraussetzung: RA-001. Ergebnis: Gemeinsame Tick-Pipeline, Broadphase, Multi-Contact, atomare Fehler, Solo-Parität. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## RA-003 – Roster, Grid & Perception
Voraussetzung: RA-002. Ergebnis: Geometrie, Instanzen, Modellkompatibilität, Sensor-/Controller-Trennung, Preflight. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## RA-004 – Race Session & Objectives
Voraussetzung: RA-003. Ergebnis: Start/Countdown/GO, State Machine, lap/timed objectives, pause/cancel/restart/finish/deadlines. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## RA-005 – Progress, Timing & Classification
Voraussetzung: RA-004. Ergebnis: Certified gates, legal movement, lap/sector/time/gap, lapping, finish ties. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## RA-006 – Rules, Incidents & Recovery
Voraussetzung: RA-005. Ergebnis: Rulesets, warning, contact evidence, penalty model, retire, safe recovery, deadline priorities. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## RA-007 – Results, Records & Metrics
Voraussetzung: RA-006. Ergebnis: Classification, typed metrics, records eligibility, sector PB, actual overtakes, export. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## RA-008 – Persistence & Runtime API
Voraussetzung: RA-007. Ergebnis: D13 storage/fence/transaction, idempotency, commands, snapshots, stale events, quota. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## AI-001 – Competitive Scenarios & Opponents
Voraussetzung: RA-006. Ergebnis: Versionierte Szenarien, gefrorene Gegner, R0, dev/holdout commitments, Tests zu Follow/Start/Hazard. Zeitfenster: Tag / kurze Runs. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## AI-002 – Race Fitness & Evaluation
Voraussetzung: AI-001 RA-007. Ergebnis: D10/D15 alternative Fitness, bestehende Evolution/worker/coordinator, budgets, re-eval, parity. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## AI-003 – Rennforschung & Budget
Voraussetzung: AI-002 QA-A01. Ergebnis: R0–R5, benchmarkbasierte Planung, Ledger, geschützte Reserve, Rohdaten und negative Ergebnisse. Zeitfenster: Nacht bevorzugt. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## AI-004 – Freeze & Capability Promotion
Voraussetzung: AI-003. Ergebnis: Max2 Kandidaten, neue Solo-Nachweise falls nötig, final24 + optional12, Modellregistry, getrennte Gates. Zeitfenster: Abend / Nacht falls lang. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## GM-001 – Mode Registry & Navigation
Voraussetzung: RA-004 RA-008. Ergebnis: Mode definitions, presets, session arbitration, funktionale UI, capability/eligibility. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## GM-002 – Free Drive & Practice
Voraussetzung: GM-001 AI-001. Ergebnis: Human input, camera, practice scenario/reset, diagnostics, AI practice, result. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## GM-003 – Time Trial & Ghosts
Voraussetzung: GM-002 RA-005 RA-008. Ergebnis: Single/Continuous, finalization, PB, Ghost format, delta, sectors, history. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## GM-004 – Player vs AI
Voraussetzung: GM-001 RA-008. Ergebnis: Quick race, opponents, HUD, rematch, experimental eligibility, no rubber banding. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## GM-005 – AI vs AI & Spectator
Voraussetzung: GM-004 AI-002. Ergebnis: Roster, duel/series, headless/accelerated, stepping, inspector, comparison. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## GM-006 – Custom Race & Presets
Voraussetzung: GM-005. Ergebnis: Standard/Advanced, limits, seed, content, validation, versioned transfer. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## GM-007 – Difficulty & Challenges
Voraussetzung: GM-006 GM-003. Ergebnis: Calibrated tiers, measured style, challenge objectives and achievements; blocked labels honest. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## QA-A01 – Core parity & Benchmarks
Voraussetzung: RA-008 AI-002. Ergebnis: Protected solo references, multi-car collision, 1/2/4/8/16 capacity, worker parity; research path ready. Zeitfenster: Tag / kontrollierte Last. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## QA-A02 – Full mode and data matrix
Voraussetzung: GM-002 GM-003 GM-004 GM-005 GM-006 GM-007 QA-A01. Ergebnis: All functional modes, replay ghosts, storage/fault, imports, regression, reference 8-car FPS. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## QA-A03 – Endurance and reuse evidence
Voraussetzung: QA-A02. Ergebnis: 20min real visible, 2h real headless, separate legacy 02C coverage as needed; final impact check. Zeitfenster: Abend / Nacht. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

## REL-A01 – Review & Handover
Voraussetzung: QA-A03 AI-004. Ergebnis: All mandatory evidence, model gate separately, scope review, PR/CI, reports/archives, await next A prompt. Zeitfenster: Tag. Owner B, unabhängiges Review A/delegierter unabhängiger Prüfer.

AI-003 kann nach QA-A01 parallel zu unabhängigen GM-Arbeiten laufen, sofern TR Ressourcen/Isolation eingehalten. AI-004 wird nicht auf bereits geöffnetem Holdout nachoptimiert. QA-A03 auf finalem relevanten Pfad; REL-A01 erst nach allen Pflichtnachweisen und dokumentiertem Model Gate.
