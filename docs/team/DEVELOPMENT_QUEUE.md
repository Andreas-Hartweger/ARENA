# Entwicklungswarteschlange

## Aktiver Arbeitsschritt · 03A

**AI-003 läuft seit 13:37 MEZ.** Der lokale Supervisor 49964 fährt R1-301 mit acht Workern auf Benjamins-Yoga. Um 13:39:56 waren zwei vollständige Generationen, 256 reguläre Bewertungen und 5.529.600 Trainingsticks publiziert. Letzter Checkpoint zu diesem Zeitpunkt `checkpoint:78a3168a-3ffc-4c8d-bba4-8256f7f51da5`, SHA-256 des Generationsblocks beginnt mit `f30115c4ed37`. Die Endreserve ist unberührt. Der sichtbare Endlauf ist nach 495,040 aktiven Sekunden mit zwei gespeicherten Rennen abgebrochen. AC-A222 ist für den aktuellen Stand wieder offen. [Forschung und Ressourcen](../racing-game-modes/NIGHT_RUN.md) · [Sichtbare Prüfung](../racing-game-modes/VISIBLE_QA.md)

## Batch 02D · Abgenommen

A hat die 14 Arbeitspakete und sämtliche 158 Prüfpunkte von 02D abgenommen. Der aktive Starter ist S17-42. Der Merge von PR #8 ist nach grüner CI gesondert freigegeben. [Abnahmeentscheidung](../intelligence-validation/evidence/acceptance-decision.json) · [Abschlussbericht](../intelligence-validation/BATCH-02D_COMPLETION_REPORT.md) · [PR #8](https://github.com/Andreas-Hartweger/ARENA/pull/8)

## Batch 02C

02C ist als `e6a95a9` in `main` integriert. A bestätigte den geprüften Stand und den administrativen Abschluss von SYS-03. Der Abschlussbericht dokumentiert die gemessenen Laufzeiten. Die Prüfmatrix ordnet 210 Abnahmepunkte und 96 Entscheidungen den 18 Arbeitspaketen zu. [02C-Abschlussbericht](../training-management/BATCH-02C_COMPLETION_REPORT.md) · [Prüfmatrix](../training-management/ACCEPTANCE_RESULTS.md) · [Merge und CI](../intelligence-validation/PRE-D01.md)

## Frühere Arbeitspakete

Batch 02A ist abgeschlossen. [PR #5](https://github.com/Andreas-Hartweger/ARENA/pull/5) wurde am 25.11.2026 als `b2af946` in `main` gemergt. Die [CI auf `main`](https://github.com/Andreas-Hartweger/ARENA/actions/runs/45670859286) war erfolgreich.

| Umfang          | Owner               | Freigabe / Status | Ergebnis und Abhängigkeiten                                                                                                                                                                                     |
| --------------- | ------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRE-01          | A und B             | Abgeschlossen     | D00/G07 gemeinsam bestätigt, Alt+Tab manuell gemeldet                                                                                                                                                           |
| PRE-02/03       | B                   | Abgeschlossen     | Handover 002, HUD-Prüfungen PRE-003–005                                                                                                                                                                         |
| FI-001–012      | B, Review durch A/B | Abgeschlossen     | [Paketabhängigkeiten](../first-intelligence/BATCH-02A_TASKS.md), [Ergebnisse je Paket](../first-intelligence/BATCH-02A_COMPLETION_REPORT.md), [PR #5 und CI](https://github.com/Andreas-Hartweger/ARENA/pull/5) |
| 02C–D, Batch 03 | Planung A           | In Planung        | Neuer Planungsauftrag und ausdrückliche Freigabe erforderlich                                                                                                                                                   |

## Batch 02B · Stand vom 27.11.2026

PRE-B01 und EV-001–013 sind abgeschlossen. A delegierte die ausstehenden technischen Review- und Abnahmeschritte und erteilte die Merge-Freigabe. PR #6 wurde als `c74ab27` integriert. [CI auf main](https://github.com/Andreas-Hartweger/ARENA/actions/runs/46009031010)

| Paket   | Ergebnis                                                                                                    | Stand                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| PRE-B01 | Gemeinsame 02A-Abnahme, SHA-Abgleich, Installation, 160 Basistests und Kalibrierung                         | 61cd54a                                                           |
| EV-001  | Paket v0.9 archiviert, Anweisungen und Teamworkflow begrenzt freigegeben                                    | 62accac                                                           |
| EV-002  | Atomare akzeptierte Weg-, Tor- und Kontaktfakten aus dem Solver und Rundenprüfer                            | fbce904, 0da4604                                                  |
| EV-003  | Fitnessprofile, Fortschrittsledger und Belastungen einschließlich Korrekturüberlappung und Rundenzahlgrenze | 0da4604, 44c100c                                                  |
| EV-004  | Frische Episoden, Prioritäten der Zeitgrenzen, Zielinterpolation und Fehlerherkunft                         | fbce904, 1768651, bb9d721                                         |
| EV-005  | Modellverträge, unveränderliche Genome, Identitäten und getrennte RNG-Streams                               | fbce904, 44c100c                                                  |
| EV-006  | Tournament, Eliten, Uniform- und neuronweiser Crossover                                                     | fbce904, 29376ab                                                  |
| EV-007  | Gemischte Gauß-Mutation, Schichtschutz und Detailstatistik                                                  | fbce904, 0da4604                                                  |
| EV-008  | Initialisierung, Bewertung ganzer Populationen, Budgetende und Champion                                     | fbce904, 44c100c                                                  |
| EV-009  | Diversity, Stagnation, Adaption, Immigrants und Rescue                                                      | fbce904, ae3a2a7                                                  |
| EV-010  | Atomare Generationen, Evaluator-Isolation, Fehlerstatus und Reproduktion                                    | 44c100c, bb9d721, cd3d343                                         |
| EV-011  | Kompakte Snapshots, begrenzte echte Traces und Herkunft                                                     | 0da4604, 44c100c, 1768651                                         |
| EV-012  | 213 Tests, Kalibrierung, Browser, Benchmarks und 12.800 echte Evaluationen                                  | [Referenzaudit](../first-evolution/evidence/reference-audit.json) |
| EV-013  | Bericht, 103 Entscheidungen, 128 Abnahmepunkte und ein gemeinsamer PR. REL-003 offen                        | [PR #6](https://github.com/Andreas-Hartweger/ARENA/pull/6)        |

[Abschlussbericht](../first-evolution/BATCH-02B_COMPLETION_REPORT.md) · [Abnahmematrix](../first-evolution/ACCEPTANCE_RESULTS.md)

Der anschließend freigegebene Auftrag ist Batch 02C gemäß v0.10.
