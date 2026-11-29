# Rennforschung 03A · Abschluss und Modellreife

**Die reguläre Forschungsreihe ist vollständig ausgewertet. Die Rennfreigabe wurde verfehlt.** S17-42 blieb in der vorab festgelegten Entwicklungsrangfolge auf Platz eins. Er allein fuhr das unabhängige R6-Feld. Seine 02D-Soloqualifikation gilt für denselben Genomhash. Die Rennregistry enthält weiterhin keine offizielle Kombination aus Version und Rennnachweis. [R6 mit allen Einzelrennen](evidence/race-final.json) · [Registry](../../src/racing/releases.ts)

## Auswahl und beobachtete Fähigkeiten

Die sechs gepaarten Primärläufe führten auf 301 und 302 jeweils 13 volle Generationen aus. R1 und R2 verwendeten dieselben festen Welten mit D10 bzw. race-v1. R3 durchlief vier Verträge. Für R4 qualifizierten sich R3 und R2 anhand ihrer vollständigen Seedpaare. Auf den beiden neuen Seeds erhielt jeder Ansatz drei ganze Generationen. R4-A deckte damit die erste Curriculumstufe ab. Der einzelne optionale Scratch-Lauf R5 blieb gemäß Zuteilung zurückgestellt.

S17-42 erreichte auf den Entwicklungsbedingungen 12/24 Erfolge, zehn kontaktfreie Erfolge und einen schweren Kontaktfall. Unter den trainierten Fahrern erreichten R2-302 und R4-A-401 jeweils 11/24. R2-302 schaffte zwei Fälle, an denen S17-42 scheiterte, und verlor drei Erfolge der Referenz. R4-A-401 absolvierte vier regelgültige Überholvorgänge, endete bei fünf kontaktfreien Erfolgen und zwei schweren Kontaktfällen. R3-301 gewann ein Duell ohne Fahrzeugkontakt gegen einen tatsächlich angekommenen Gegner. Diese Teilfähigkeiten reichten bei keinem trainierten Fahrer für die vorab festgelegte Gesamtqualifikation. [Alle zehn Läufe mit Zeiten, Arbeitsmenge und Einzelvergleichen](RESEARCH_RESULTS.md) · [Curriculumgrenzen](SCENARIO_PANELS.md)

Der Koordinator band am 29.11.2026 um 16:01:34,018 MEZ genau S17-42 mit Genom `db2a795efa0c550640bc7e3047b4fe0e93d71632a6c920cbcf69defc8a5d06bc`. Alle 13 Einträge der Rangliste hatten ein vollständiges Entwicklungspanel und mindestens einen schweren Kontaktfall. Unter dieser Bedingung entschied die Zahl der Erfolge für S17-42. Der kanonische Auswahlhash ist `8f4744ae27e7e36c3b6cf3b5835dc4054b6bc784337c4d76e2af7e23d8de48a1`. Die erste Finalfallreservierung erfolgte um 16:01:36,937 MEZ. Alle 24 Abschlussfälle gehören demselben Kandidaten. Forschung und Validierung endeten regulär mit Exitcode 0. [Fixierte Auswahl](evidence/race-selection.json) · [Ereignis- und Hashabgleich](evidence/race-accounting-audit.json)

## R6 und bestehendes D14-Gate

| Kriterium                                             |             Soll | Tatsächlich |
| ----------------------------------------------------- | ---------------: | ----------: |
| Gültige Erfolge                                       | mindestens 18/24 |       13/24 |
| Duelle                                                |  mindestens 8/12 |       10/12 |
| Viererfelder                                          |  mindestens 8/12 |        3/12 |
| Fälle mit schwerem Kontakt über den gesamten Horizont |                0 |           4 |
| Kontaktfreie erfolgreiche Fahrten                     | mindestens 11/13 |        9/13 |

Die Medianrunde der 13 Erfolge betrug 63,076 s, die schnellste gültige Runde 53,877 s. R6 zählte drei Überholvorgänge und null kontaktfreie Siege. Entwicklung und Finale verwenden absichtlich verschiedene Startbedingungen. Ihre Zeit- und Erfolgsunterschiede sind kein gepaarter Trainingsgewinn. Das D14-Gate prüfte die historische Validierung zur exakten Version `version:eee46ea9-9ead-4ee5-8d9d-688e87b46462` und demselben Genom. Der 02D-Stand weist 58/60 erfolgreiche Solofälle aus. Die für veränderte Genome vorab reservierten Solopanels wurden für diesen unveränderten Fahrer nicht neu gefahren. Eine Rennzertifizierung und die First-Release-Modellvoraussetzung bleiben offen. Die Auswahl blieb nach R6 geschlossen. [R6 und D14-Prüfsumme](evidence/race-final.json) · [Historischer Entscheid](../intelligence-validation/evidence/acceptance-decision.json) · [Prüfung der Schwellen und eines falschen Modellhashes](../../tests/racing/capability.test.ts)

## Arbeitsmenge und Budgetabschluss

Die nominale Matrix umfasst 11 × 16 × 128 = 22.528 reguläre fokale Bewertungen einschließlich des optionalen R5. Gefahren wurden 90 vollständige Generationen mit 64 Kandidaten und zwei Szenarien, insgesamt 11.520 Bewertungen in genau 11.520 Trainingsversuchen. Die zehn Läufe enthalten 221.184.000 Trainingsticks. Hinzu kommen im gewöhnlichen Konto 4.147.200 Skalierungsticks, 100.800 physische Referenzticks und 6.220.800 Entwicklungsticks für 288 tatsächlich gefahrene Fälle. Das identische Genom von R1-301 und R2-301 verwendete die bereits belegten 24 Entwicklungsfälle wieder.

| Konto                 | Verbrauch                                                            | Rest nach Abschluss                                                                       |
| --------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Gewöhnliche Forschung | 9.366.462 ms, 231.652.800 Fahrzeugticks, 11.520 reguläre Bewertungen | 25.193.538 ms, 8.347.200 Fahrzeugticks, 12.480 Bewertungen bis zur gemeinsamen Obergrenze |
| Finalvalidierung      | 20.213 ms, 518.400 Fahrzeugticks                                     | 8.619.787 ms, 59.481.600 Fahrzeugticks                                                    |
| Summe                 | 2 h 36 min 26,675 s und 232.171.200 Fahrzeugticks                    | 9 h 23 min 33,325 s und 67.828.800 Fahrzeugticks                                          |

Bei Abschluss waren sämtliche Reservierungen und Besitzansprüche freigegeben. Die erste Berichtsgrenze von drei aktiven Maschinenstunden wurde nicht erreicht. Entwicklungsberichte pro Lauf, Negativergebnisse, Checkpoints, Trials und Restquoten sind archiviert. Der Datensatz enthält die zehn vollständigen Läufe und die einmal benutzten Finalbedingungen. Die technischen Dauertests und GPU-Vergleiche haben eigene Belege. [Archivmanifest mit SHA-256](evidence/research-archive.json) · [Generationen, Modellbytes, Einzelbelege und Ledger](evidence/research-review.zip) · [Buchungsabgleich](evidence/race-accounting-audit.json)

## Unabhängiges Forschungsabschlussreview

Der Prüfer arbeitete lesend im separaten Review-Worktree auf `78b1c0f`. Er bestätigte AC-A048, AC-A178 bis AC-A181, AC-A190 und AC-A208 im Forschungsumfang. Alle 72 archivierten Nutzdateien, 90 Generationsblock-Hashes, 5760 Kandidatenscores und 11.520 fokalen Trainingsaufträge waren nachvollziehbar. Für die 17 exportierten Modelldateien reproduzierten sich die Genomfingerabdrücke. Bei jedem der sechs Curriculumwechsel waren die 64 Genomhashes vor und nach dem Wechsel als Menge identisch. Die 128 neuen Bewertungen ließen sich slotweise dem neuen Vertrag zuordnen.

Die unabhängige Nachrechnung bestätigte die 13 Entwicklungsrangplätze, den gewählten Kandidaten und die 2,919 s zwischen Freeze und erster Finalfallreservierung. Der Prüfer summierte 25.394 Ledger-Ereignisse und bestätigte geschützte Reserve, Verbrauch und vollständige Freigabe der Vorhaltungen. Er reproduzierte 13/24, 10/12 und 3/12, die vier schweren Fälle und die neun kontaktfreien Erfolge. Das Forschungsreview bestätigt die negative Rennentscheidung und den gültigen Solonachweis. Der technische Abschluss verwendet zusätzlich die eigenen Dauerprüfungen. [Geprüfte Rohdaten](evidence/research-review.zip) · [Hash und Abrechnung](evidence/research-archive.json)
