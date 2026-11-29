# Abschlussbericht · Batch 02D · Integration, Training und Validierung

**Technical Gate und Model Readiness sind freigegeben.** Auftraggeber A nahm die vorgelegten Ergebnisse zu PR #8 im Auftragschat ab. S17-42 ist der offizielle Starter. S21-43 erfüllt ebenfalls die Starterkriterien. Die Modellvoraussetzung für First Release ist erfüllt. [Abnahmeentscheidung](evidence/acceptance-decision.json) · [Browserprüfung](evidence/browser-official-starter.json)

## Auftrag und technische Grundlage

Der Auftrag umfasst die 70 Entscheidungen D14.1–D14.7, 14 Arbeitspakete und 158 geplante Prüfpunkte. Die Originale des Pakets v0.11, die Entscheidungstabelle und der Masterplan sind im Repository archiviert. Die Prüfpunkte werden im Abnahmeregister einzeln geführt. [Spezifikationen](specification/README.md) · [Arbeitspakete](specification/tasks.csv) · [Abnahmeregister](ACCEPTANCE_RESULTS.csv)

Für PRE-D01 prüfte A den Stand von PR #7 und übernahm den administrativen Abschluss des unterbrochenen 02C-Langzeittests. Die gemessenen Abschnitte sind im Übergabeprotokoll ausgewiesen. Der 02C-Merge `e6a95a92b6241a750ba7fff599ff2dac123c3149` bestand die CI auf `main`, lokal alle 233 Tests und die Kalibrierung. [PRE-D01 und Prüfbelege](PRE-D01.md) · [CI auf main](https://github.com/Andreas-Hartweger/ARENA/actions/runs/46073023305)

Die Forschungs-CLI verwendet den 02C-Controller, dieselben Worker, den D13-Speicher und die vorhandenen Checkpoints. Die Academy-Fahrten rechnen mit 60-Hz-Physik, den 248 vereinbarten Eingaben und Float64. Die vier historischen Modellrollen aus G0, G31 und G99 wurden aus 12.800 Originalrecords rekonstruiert. Sie verteilen sich auf drei unterschiedliche Genome. Alle drei importierten Modelle reproduzierten ihren historischen Fahrtrecord über zusammen 11.776 Fahrzeugticks. [Schnittstellen und Betrieb](RESEARCH_EXECUTION.md) · [Historische Modelle und Prüfsummen](evidence/historical/roles.json)

## Welche Varianten die nächste Stufe erreichten

Die sechs Baselines verglichen Evolution und Zufallssuche mit derselben Anfangspopulation. Evolution erzielte auf den Seeds 42, 43 und 44 jeweils 664, 834 und 1.218 gültige Runden in 12.800 Episoden. Die Zufallssuche erzielte auf diesen drei Seeds keine. Beim ursprünglichen Seed 42 erschien der erste Erfolg in G31. Der beste Baseline-Champion schaffte 21 der 40 Entwicklungsfälle. [Baselines](evidence/baselines.json) · [Einzelmodelle auf Entwicklungsfällen](evidence/baseline-development.json)

32 Evolutionsvarianten und 15 Architektur-, Frequenz- oder Fitnessvarianten fuhren mit den gepaarten Seeds 42 und 43 je 8.192 Episoden. Die Auswahl wertete 97 Modellplätze und 90 unterschiedliche Genome auf dem vorab fixierten Entwicklungs-Panel aus. S01 mit Population 32 erhielt trotz Rang 21 den geschützten Bestätigungsplatz. Auf Seed 102 erzielte S01 seinen ersten Erfolg erst in G402. Ein Abbruch bei 8.192 Episoden hätte diesen Erfolg übersehen. [Evolutions-Screening](evidence/screening-evolution.csv) · [Architektur- und Fitness-Screening](evidence/screening-architecture.csv) · [Auswahl der Bestätigungsläufe](evidence/selection-confirmation.json)

In der Bestätigung gewann S17 mit 20 % Mutationswahrscheinlichkeit den ersten Langzeitplatz. Die drei ausgewählten S17-Modelle schafften 0, 14 und 13 von 40 Entwicklungsfällen. S23 mit neuronweisem Crossover belegte den zweiten Platz mit 23, 3 und 1 erfolgreichen Fällen. S21 fuhr im Training auf allen drei Bestätigungsseeds einzelne Runden unter 46 s, die ausgewählten Modelle beendeten auf den Entwicklungsfällen keine Runde. Das erklärt, weshalb eine einzelne schnelle Trainingsrunde für die Auswahl wenig aussagt. [Langzeitauswahl und Einzelwerte](evidence/selection-long.json) · [15 gepaarte Startpopulationen](evidence/confirmation-initial-states.json)

## Headless-Betrieb und Wiederaufnahme

Auf dem eingesetzten Rechner ergaben drei vergleichbare Wiederholungen je Poolgröße im Median 4.528 Fahrzeugticks/s mit einem Worker und 19.638 mit 14 Workern. Zwischenmessungen mit 2, 4, 6, 8 und 12 Workern sowie identische Hashes der physischen Ergebnisse sind archiviert. Die Kampagne verwendete 14 Worker und den Headless-Max-Modus. Das Ledger reserviert Episoden je Generation und Ticks je Auftrag vor der Ausführung. Es erfasst auch Wiederholungen und verwirft unvollständige Generationen beim Commit. [Messreihe](evidence/worker-scaling.json) · [Laufzeitprofil](evidence/physics-profile.json) · [Wiederanlaufprüfung](../../tests/research-resume.test.ts)

Die zwölfte aktive Maschinenstunde wurde mit 644.736 neuen Trainingsepisoden und 1.293.958.291 Ticks überschritten, die 24. mit 1.154.304 Episoden und 2.365.952.120 Ticks. Bei beiden Berichten stand die volle Validierungsreserve zur Verfügung. [12-Stunden-Protokoll](evidence/budget-12h.json) · [24-Stunden-Protokoll](evidence/budget-24h.json)

## Verbrauch und Laufregister

| Bereich                | Aktive Maschinenstunden | Gebuchte Trainingsepisoden | Fahrzeugticks |
| ---------------------- | ----------------------- | -------------------------- | ------------- |
| Forschung              | 30,083                  | 1.499.648                  | 3.127.181.197 |
| Validierung und Archiv | 0,039                   | 0                          | 943.816       |
| Gesamt                 | 30,122                  | 1.499.648                  | 3.128.125.013 |

| Phase               | Abgeschlossen | Historisch verifiziert | Weitere Zustände |
| ------------------- | ------------- | ---------------------- | ---------------- |
| Baseline            | 5             | 1                      | –                |
| Evolution-Screen    | 64            | 0                      | –                |
| Architektur/Fitness | 30            | 0                      | –                |
| Bestätigung         | 18            | 0                      | –                |
| Langzeit            | 4             | 0                      | –                |

## Bestätigung und Langzeitläufe

| Platz | Konfiguration | Seeds           | Erfolgreiche Trainingsepisoden | Erste Erfolgsgeneration | Medianzeit erfolgreicher Runden (s) |
| ----- | ------------- | --------------- | ------------------------------ | ----------------------- | ----------------------------------- |
| C01   | Baseline      | 101 / 102 / 103 | 410 / 791 / 1.823              | 63 / 22 / 25            | 61,27 / 51,77 / 79,26               |
| C02   | S17           | 101 / 102 / 103 | 1.272 / 2.921 / 603            | 25 / 24 / 94            | 65,53 / 52,68 / 40,99               |
| C03   | S21           | 101 / 102 / 103 | 595 / 349 / 568                | 51 / 33 / 74            | 52,81 / 63,46 / 50,04               |
| C04   | S23           | 101 / 102 / 103 | 2.185 / 3.881 / 628            | 31 / 47 / 107           | 68,38 / 50,06 / 89,25               |
| C05   | S28           | 101 / 102 / 103 | 1.080 / 2.203 / 1.181          | 37 / 31 / 32            | 86,43 / 63,32 / 83,53               |
| C06   | S01           | 101 / 102 / 103 | 2.483 / 787 / 1.285            | 59 / 402 / 168          | 59,51 / 66,77 / 69,59               |
| L01   | S17           | 201 / 202       | 3.600 / 3.190                  | 22 / 49                 | 38,16 / 55,17                       |
| L02   | S23           | 201 / 202       | 7.149 / 7.557                  | 16 / 37                 | 45,49 / 59,46                       |

Die Bestätigung sieht 25.600 Episoden je Platz und Seed vor, die Langzeitläufe 51.200. Das Laufregister enthält den Status und die tatsächlich abgeschlossenen Generationen. Die Vergleichstabelle verknüpft beide Seiten jedes messbaren Paars mit den Originalaudits. [Laufregister](evidence/final.json) · [Gepaarte Vergleichsdaten](evidence/final-replications.csv)

## Finale Modellprüfung

| Kandidat | Finale Einrundenfälle | Erfolg je Gruppe      | Standard (s) | Median erfolgreiche Einzelrunde (s) | Kollisionsfreie Erfolge | Fälle mit schwerem Kontakt | Gras Median / Maximum (s) | Drei Runden         | Starter   | Performance |
| -------- | --------------------- | --------------------- | ------------ | ----------------------------------- | ----------------------- | -------------------------- | ------------------------- | ------------------- | --------- | ----------- |
| S17-42   | 58/60                 | 20/20 / 19/20 / 19/20 | 57,21        | 57,01                               | 58/58                   | 0                          | 0,00 / 0,13               | 11/12, Standard 1/1 | bestanden | verfehlt    |
| S21-43   | 56/60                 | 20/20 / 18/20 / 18/20 | 58,49        | 57,27                               | 56/56                   | 0                          | 0,00 / 0,91               | 11/12, Standard 1/1 | bestanden | verfehlt    |
| S23-42   | 45/60                 | 14/20 / 19/20 / 12/20 | 48,24        | 46,84                               | 45/45                   | 4                          | 0,00 / 2,43               | 1/12, Standard 0/1  | verfehlt  | verfehlt    |

Die Einzelfalltabelle enthält 222 geplante Fälle mit Endgrund, Aufgaben- und Rundenzeit, Kontakt- und Graswerten. [Einzelfälle](evidence/final-cases.csv)

- **S17-42** mit Genom `db2a795efa0c550640bc7e3047b4fe0e93d71632a6c920cbcf69defc8a5d06bc`, Version `version:eee46ea9-9ead-4ee5-8d9d-688e87b46462` und Paket-SHA-256 `187f50905b06a8fe00995057de0b0f7e642a8c2e062e2a7cdcf383a8cfa6cc80`.
- **S21-43** mit Genom `6bd6c1d4286deca21e519dc9f6a330eb9e5aa7c447f31870fe1bebcdb5889662`, Version `version:0e76825e-d8dd-4021-bb08-05eecc005751` und Paket-SHA-256 `af5caa530981f099ee02d2dcb7d346de2590eb99596f3d8110e4e012495a7166`.
- **S23-42** mit Genom `a2982a91c7481c32100486c7845b92e65368b9dc3e61c1b316dc7b75223f42fe`, Version `version:1d462e75-520a-40b9-a3b7-4373d784a419` und Paket-SHA-256 `244b7356833b4d29291f451f5af679df92c3865011b5cfb8209d48b4f74bfc7b`.

Der Abschlussdatensatz verknüpft Kandidatenfreeze `36ad2372a384c4e1a8ea0859d7c8b35d1cd382a036c26f461b3239c5e134124e`, Validierung `2184dcc15077f79b58f1c9f1e4574ba4ac4e4087baccfa9e811663aa2b348038` und den arithmetischen Rohdatenabgleich `ee3a63700e0028bb332642c718ded93f98c02293d6dcda9ac3de7cdf52d01734`. [Messdaten und Prüfnachweise](evidence/final.json)

## Bewertung der Einzelmodelle

Die Auswahl verglich 119 Modellplätze mit 114 unterschiedlichen Genomen auf denselben 40 Entwicklungsfällen. S17-42, S21-43 und S23-42 qualifizierten sich mit 37, 36 und 31 Erfolgen. Alle drei stammen aus dem Screening. Die schnelleren Runden späterer Trainingspopulationen führten auf dem Entwicklungs-Panel zu keiner besser platzierten Einzelversion. Die Auswahlprüfung reproduzierte den Freeze allein aus den gesicherten Entwicklungsdaten. Im archivierten Ledger liegt die letzte Trainings- oder Entwicklungsmessung bei Sequenz 3.066.514 und der erste finale Messversuch bei 3.066.521. Die 40 Entwicklungs- und 60 Holdout-Startzustände sind physisch disjunkt. [Freeze](evidence/selection-freeze.json) · [Zugriffsreihenfolge](evidence/final-access-order.json)

S17-42 und S21-43 erfüllten alle Starterkriterien. Beide verfehlten für Performance ausschließlich die 50-Sekunden-Grenze der Standardrunde. S23-42 fuhr sie in 48,24 s, verzeichnete auf den 60 Testfällen vier Fahrten mit schwerem Kontakt. Insgesamt beendete es 45 Fahrten. In den Gruppen 0 und 2 blieb es unter 16/20. Es schaffte einen der zwölf Drei-Runden-Fälle. Der dreirundige Standardfall endete ohne Erfolg. Der maximale Graskontakt der erfolgreichen Einrundenfälle blieb bei allen drei Kandidaten unter 2,44 s. Die Gruppenquoten beschreiben diese 60 festen Starts. Das optionale Recovery-Zertifikat gehörte zu keiner der vorab festgelegten Rollen. [Einzelfälle](evidence/final-cases.csv) · [Neuberechnung der Rollengates](evidence/final-role-arithmetic.json)

Die Untersuchung der beiden relevanten Rückgänge ergab für S23-42 gegenüber S17-42 21,67 Prozentpunkte und gegenüber S21-43 18,33 Prozentpunkte weniger Erfolge. Auf den 44 bzw. 43 beidseitig erfolgreichen Fällen war S23-42 im Median 10,24 bzw. 10,09 s schneller. Die meisten verlorenen Erfolge lagen in den Gruppen 0 und 2. Alle acht ausgewählten Trajektorien sind mitsamt Fall-ID, effektiver Startgeometrie und Sensorzeitpunkten im Reviewpaket enthalten. Bei S23-42 enthalten die Diagnosen für `holdout-0-7` und `holdout-2-16` 65 und 64 Kontaktintervalle an den aufgezeichneten Zeitpunkten. Die Bewertung schwerer Kontakte verwendet die Endrecords aller 60 Fälle. [Paarvergleiche und Regressionen](evidence/final.json) · [Reviewpaket](evidence/candidate-review.zip)

## Wiederherstellung und unabhängiges Review

Die gesamte Studie umfasst 1.512.448 reguläre Trainingsepisoden. 1.499.648 wurden neu gefahren und 12.800 aus dem historischen Referenzlauf verifiziert übernommen. Das Ledger schließt mit 30,122 aktiven Maschinenstunden und 3.128.125.013 Fahrzeugticks. Damit ist die geplante Matrix vollständig bearbeitet, die 48-Stunden-Marke wurde nicht erreicht. Für die vier Langzeitläufe wurden 1.600 vollständige Generationen und vier D13-Abschlusscheckpoints aus der Sicherung geprüft. Die beiden Konfigurationen starteten je Seed mit denselben 128 Genomen und identischen physischen Anfangsergebnissen. [Langzeit-Checkpoints](evidence/long-checkpoints.json) · [Vergleich der Startpopulationen](evidence/long-initial-states.json)

Das Rohdatenarchiv unter `C:\Users\finde\Documents\ARENA-Research-Backup\Batch-02D` umfasst 931 Dateien mit 11.486.256.017 Byte. Der Archivlauf prüfte die gespeicherten Generationsdaten und stellte die 121 terminalen Checkpoints aller neu gefahrenen Versuche wieder her. Quelle und Sicherung liegen auf demselben physischen Laufwerk. Der Datei-SHA-256 des vollständigen Archivindexes lautet `21318e666a2fc500fa66a7eafb333d5a284acfec64d1ad38399b0fc2a3cce221`, der des SQLite-Abbilds `75a4aa8a294c304d78c285ca352eb33202ac77f174d7c64889081f3d10166ce9`. Die weiteren Rohdaten bleiben außerhalb von Git. [Wiederherstellungsdaten](evidence/long-checkpoints.json)

Das herunterladbare Reviewpaket enthält die drei importierbaren D13-Modelle, den Kandidatenfreeze, die beiden finalen Panels, alle Einzelfahrten, acht Trajektorien und den Rohdatenaudit. Es umfasst 4.146.815 Byte. Alle 14 Nutzdateien wurden nach dem Packen gegen das vollständige Archiv geprüft. Der ZIP-SHA-256 lautet `dcb0b99ee16740b56f64b7442abf0d96f42d47f44d26b79259f22b7978216b61`. Nach dem Entpacken lassen sich die drei Pakete unter `selection/` einzeln als Forschungsmodelle in die Modellbibliothek importieren. `validation/results.json` führt je Genom zur Mess- und Tracedatei. `review-manifest.json` nennt die SHA-256 aller Dateien. Die Modellpromotion bindet die Freigabe von A an Commit, Rolle, Genom, Validierung und Rohdatenaudit. [Reviewpaket](evidence/candidate-review.zip) · [D13-Rollenfreigabe](../../scripts/research/prepare-reviewed-model.mjs)

## Technik, Arbeitspakete und Übergabe

| Arbeitspakete          | Ausgeführte Prüfung                                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRE-D01                | 02C-Review und Merge, anschließende CI auf main, 233 Vorgängertests und Referenzkalibrierung.                                                           |
| RS-001, RS-003, RS-004 | Immutable Manifeste, gültige Starts, gesperrter Holdout, bestehender 02C-Controller und Worker, Reservierung und Wiederanlauf.                          |
| RS-002, RS-005         | Historische Rekonstruktion und Wiederfahrt, Vergleich der Workerzahlen mit identischen Fahrten und detaillierte Diagnose der ausgewählten Fälle.        |
| RS-006, RS-007, RS-008 | Sechs Baselines, getrennte Zufallssuche sowie gepaarte Evolutions-, Architektur-, Frequenz- und Fitnessversuche.                                        |
| RS-009                 | Alle 18 Bestätigungen und vier Langzeitläufe, gepaarte Startzustände und D13-Checkpoint-Restore.                                                        |
| RS-010, RS-011         | Drei eingefrorene Modellversionen, 222 reale Abnahmefälle, Rollengates, Export und Import. S17-42 ist als Starter im Katalog eingetragen.               |
| QA-D01, REL-D01        | Regression, Kalibrierung, Browser, Budgetgrenzen, Archiv und gesonderte Gate-Ergebnisse sind dokumentiert. A hat die vorgelegten Ergebnisse abgenommen. |

Die Baselines liefen auf `893fcb9b47d72ace062b6a818bed165d279d5773`, Screening, Bestätigungen und Langzeitläufe auf `160db2c83a2a2ee2fb26b8da8937fd3c0d0c0551`. Der lokal geprüfte Softwarestand war `e8c46f7fb281910a8997a53751caf93a01717f97`. `npm ci`, `npm run check` mit 247 bestandenen Tests in 39 Dateien sowie `npm run calibrate` bestanden. Alle Kalibrierwerte stimmen mit den gespeicherten Ergebnissen aus 02B und 02C überein. Die Referenzmessung ergab 229 Beschleunigungsticks, 248,341174 km/h Spitzengeschwindigkeit und 31,174882 m Bremsweg. Der Build meldete weiter einen JavaScript-Chunk über 500 kB. Die tatsächlichen Browserprüfungen umfassen Worker, IndexedDB, Migration, Export, Import und Modellklon. [Beleg der lokalen Prüfung](evidence/final-software-check.json) · [CI des Softwarestands](https://github.com/Andreas-Hartweger/ARENA/actions/runs/46219393129) · [Browserbelege](RESEARCH_EXECUTION.md)

Alle 158 Prüfpunkte sind belegt. A erteilte am 29.11.2026 die fachliche Freigabe zum vorgelegten Stand `2ecd4dc702633bfe39139e0316b4990fbbf4cec2` einschließlich D-058A und der acht dokumentierten Trajektorien. S17-42 hatte vor dem Holdout den ersten Freeze-Platz. Der freigegebene Katalog verwendet seine unveränderte D13-Version. Die Browserprüfung klonte den Starter in einer leeren IndexedDB und prüfte nach dem Neuladen das offizielle Genom, die Modellversion und den Validierungshash. Das Abschlussregister der Messung bewahrt seinen Stand vor dieser Freigabe. [Abnahmeentscheidung](evidence/acceptance-decision.json) · [Abnahmeregister](ACCEPTANCE_RESULTS.csv) · [PR #8](https://github.com/Andreas-Hartweger/ARENA/pull/8)

**NÄCHSTER PLANUNGSAUFTRAG ERFORDERLICH**
