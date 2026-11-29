# Ergebnisse der 03A-Rennforschung

Für jeden aufgeführten Lauf liegt die Auswertung des letzten Champions auf denselben 24 vorab gebundenen Entwicklungsfällen vor. Bei gleichem Genom und Fallvertrag verwendet der Prüfer die bereits gemessenen Einzelergebnisse wieder. Der unveränderte Solo-Starter S17-42 ist die Referenz mit 12/24 Erfolgen, davon 8/12 im Duell und 4/12 im Viererfeld, einem schweren Kontaktfall, zehn sauberen Erfolgen, null sauberen Siegen und einer Medianrunde von 65,490 s. Die Stoppuhr einer erfolgreichen Runde beginnt an der zertifizierten Startüberfahrt. [R0-Einzelfälle](evidence/r0-s17-42.json) · [Auswahlregel](RESEARCH_PROTOCOL.md)

| Lauf                                           | Verfahren | Generationen | Duell / Viererfeld | Erfolge | Schwer | Sauber | Medianrunde | Siege | Überholungen |
| ---------------------------------------------- | --------- | -----------: | -----------------: | ------: | -----: | -----: | ----------: | ----: | -----------: |
| [R1-301](evidence/development-r1-301.json)     | R1        |           13 |              0 / 1 |    1/24 |     15 |      0 |    76,997 s |     0 |            0 |
| [R1-302](evidence/development-r1-302.json)     | R1        |           13 |              1 / 0 |    1/24 |      8 |      0 |    86,171 s |     0 |            0 |
| [R2-301](evidence/development-r2-301.json)     | R2        |           13 |              0 / 1 |    1/24 |     15 |      0 |    76,997 s |     0 |            0 |
| [R2-302](evidence/development-r2-302.json)     | R2        |           13 |              8 / 3 |   11/24 |      2 |      8 |    83,798 s |     0 |            0 |
| [R3-301](evidence/development-r3-301.json)     | R3        |           13 |              7 / 2 |    9/24 |      6 |      6 |    77,693 s |     1 |            0 |
| [R3-302](evidence/development-r3-302.json)     | R3        |           13 |              6 / 4 |   10/24 |      3 |      4 |    72,270 s |     0 |            1 |
| [R4-A-401](evidence/development-r4-a-401.json) | R3        |            3 |              7 / 4 |   11/24 |      2 |      5 |    71,947 s |     0 |            4 |
| [R4-A-402](evidence/development-r4-a-402.json) | R3        |            3 |              3 / 1 |    4/24 |      1 |      3 |    85,265 s |     0 |            0 |
| [R4-B-401](evidence/development-r4-b-401.json) | R2        |            3 |              4 / 2 |    6/24 |      8 |      2 |    68,624 s |     0 |            2 |
| [R4-B-402](evidence/development-r4-b-402.json) | R2        |            3 |              1 / 1 |    2/24 |     10 |      1 |    77,114 s |     0 |            1 |

Schwer zählt Fälle mit fokalem Anprall ab 10 m/s im gesamten Horizont. Sauber zählt erfolgreiche Aufgaben ohne fokalen Fahrzeugkontaktcluster bis zum Ziel. Ein sauberer Sieg verlangt die spätere gültige Ankunft sämtlicher zugewiesener Gegner.

## Gepaarter Vergleich mit S17-42

Neu und verloren zählen dieselben effektiven Startzustände gegenüber der Referenz. Das Zeitdelta ist der Median der einzelnen Rundendifferenzen auf den von beiden bewältigten Fällen. Ein negatives Vorzeichen bedeutet eine schnellere Runde des trainierten Fahrers.

| Lauf     | Neu erfolgreich | Erfolg verloren | Beidseits erfolgreich | Paardifferenz in s | Genom SHA-256                                                      |
| -------- | --------------: | --------------: | --------------------: | -----------------: | ------------------------------------------------------------------ |
| R1-301   |               0 |              11 |                     1 |              3,713 | `2baa5b694bd3370922d08a414fe4c6d279509bc91041d7978a7e27a23fceaec9` |
| R1-302   |               0 |              11 |                     1 |             12,415 | `bbcf18e79c026b332315770579699bb38fd0a08455ed40b96194dfd2c41b1e5c` |
| R2-301   |               0 |              11 |                     1 |              3,713 | `2baa5b694bd3370922d08a414fe4c6d279509bc91041d7978a7e27a23fceaec9` |
| R2-302   |               2 |               3 |                     9 |             17,690 | `b4d2bfd87ea0817881d38702e8e7cf6615fd7a0cb740ad58f91b04bcdb08b761` |
| R3-301   |               3 |               6 |                     6 |             17,726 | `676ad76b725dc04ae5aa42a667a6b7737ec20a5d20f023e647f772511e9980ba` |
| R3-302   |               3 |               5 |                     7 |             11,131 | `efe0c30d7a493ddbb92996edb36abbe096a02badd07fc9d1881b86635b47e90f` |
| R4-A-401 |               3 |               4 |                     8 |              8,504 | `7d9017305b133b7cb012ee067e4e499834d23aee19494ec8d5ba078bee9ea0ae` |
| R4-A-402 |               0 |               8 |                     4 |             22,209 | `acedf86eb6e15d16c478fb6e72ff019b25931a48ed00f34f6dcb2dd6b9ef6c93` |
| R4-B-401 |               2 |               8 |                     4 |              4,544 | `e2f4f939f6c7f50ded3a0910633b29352fbf534a1aae3a01d441f84537ec5b84` |
| R4-B-402 |               1 |              11 |                     1 |              6,733 | `b0a9bc26ed90e73ee1665daf3ad106506734db7344c1ca1183e0ea040153b44d` |

## Arbeitsmenge und Dauer

Die Segmentspalte nennt die vollständig veröffentlichten Generationen in jeder tatsächlich gefahrenen Stufe. Die Durchsatzspalte verwendet gebuchte Fahrzeugticks und gemessene Generationszeit. Die Wandzeit bis zum Entwicklungsresultat schließt das Exportieren und das Panel ein. Die mittlere CPU-Belegung ergibt sich aus der aufsummierten Nutzer- und Kernel-CPU-Zeit geteilt durch die Generationswandzeit. Das Speichermaximum stammt aus dem Prozessarbeitssatz an den Generationsgrenzen.

| Lauf     | Generationen je Segment | Bewertungen / Versuche | Trainingsticks | Generationszeit | Fahrzeugticks/s | Bis Entwicklungsergebnis | Logische Kerne | Peak MiB |
| -------- | ----------------------: | ---------------------: | -------------: | --------------: | --------------: | -----------------------: | -------------: | -------: |
| R1-301   |                      13 |          1.664 / 1.664 |     35.942.400 |       16,88 min |          35.485 |                17,18 min |           7,52 |  1.428,1 |
| R1-302   |                      13 |          1.664 / 1.664 |     35.942.400 |       26,41 min |          22.686 |                26,86 min |           6,58 |  1.409,0 |
| R2-301   |                      13 |          1.664 / 1.664 |     35.942.400 |       27,89 min |          21.478 |                27,94 min |           6,32 |  1.411,1 |
| R2-302   |                      13 |          1.664 / 1.664 |     35.942.400 |       27,54 min |          21.750 |                27,97 min |           5,44 |  1.426,2 |
| R3-301   |           4 / 4 / 4 / 1 |          1.664 / 1.664 |     24.883.200 |       12,42 min |          33.388 |                12,78 min |           6,02 |  1.475,9 |
| R3-302   |           4 / 4 / 4 / 1 |          1.664 / 1.664 |     24.883.200 |       13,43 min |          30.885 |                13,77 min |           5,39 |  1.433,4 |
| R4-A-401 |                       3 |              384 / 384 |      5.529.600 |        2,47 min |          37.361 |                 2,81 min |           6,13 |  1.466,3 |
| R4-A-402 |                       3 |              384 / 384 |      5.529.600 |        2,45 min |          37.686 |                 2,72 min |           6,19 |  1.476,1 |
| R4-B-401 |                       3 |              384 / 384 |      8.294.400 |        5,64 min |          24.497 |                 6,00 min |           6,21 |  1.404,6 |
| R4-B-402 |                       3 |              384 / 384 |      8.294.400 |        5,77 min |          23.948 |                 6,10 min |           6,19 |  1.479,8 |

## Gewöhnliches Konto je Abschluss

Alle Dreiergruppen sind Maschinenmillisekunden, Fahrzeugticks und reguläre fokale Episoden. Der gewöhnliche Rest zieht aktive Vorhaltungen ab. Das Zeitfenster der noch laufenden Maschinenzeituhr erscheint bis zur Schlussbuchung unter reserviert. Die Finalreserve beträgt 2,4 h und 60 Mio. Fahrzeugticks.

| Lauf     |                       Verbraucht |      Reserviert |                         Verfügbar |
| -------- | -------------------------------: | --------------: | --------------------------------: |
| R1-301   |   1.729.980 / 42.264.000 / 1.664 | 120.000 / 0 / 0 | 32.710.020 / 197.736.000 / 22.336 |
| R1-302   |   3.302.685 / 78.724.800 / 3.328 | 120.000 / 0 / 0 | 31.137.315 / 161.275.200 / 20.672 |
| R2-301   |  4.994.037 / 114.667.200 / 4.992 | 120.000 / 0 / 0 | 29.445.963 / 125.332.800 / 19.008 |
| R2-302   |  6.685.664 / 151.128.000 / 6.656 | 120.000 / 0 / 0 |  27.754.336 / 88.872.000 / 17.344 |
| R3-301   |  7.469.048 / 176.529.600 / 8.320 | 120.000 / 0 / 0 |  26.970.952 / 63.470.400 / 15.680 |
| R3-302   |  8.253.850 / 201.931.200 / 9.984 | 120.000 / 0 / 0 |  26.186.150 / 38.068.800 / 14.016 |
| R4-A-401 | 8.435.041 / 207.979.200 / 10.368 | 120.000 / 0 / 0 |  26.004.959 / 32.020.800 / 13.632 |
| R4-A-402 | 8.615.575 / 214.027.200 / 10.752 | 120.000 / 0 / 0 |  25.824.425 / 25.972.800 / 13.248 |
| R4-B-401 | 8.978.164 / 222.840.000 / 11.136 | 120.000 / 0 / 0 |  25.461.836 / 17.160.000 / 12.864 |
| R4-B-402 | 9.340.211 / 231.652.800 / 11.520 | 120.000 / 0 / 0 |   25.099.789 / 8.347.200 / 12.480 |

## Dauerhafte Modellgrenzen

- R1-301, Seed 301, 8 Worker. Terminalcheckpoint `checkpoint:04ad2d0d-ec1d-4c52-ae1e-0f8b65d649bd`, Objekt-SHA-256 `d8d06cec998db4810da25075939c608345ca7d0576ed63c54d172662787274c2`. Quellstand `b90763e7d61088f438b8e9c4f2c60c64c7c5acc5`. [Fall- und Artefaktnachweis](evidence/development-r1-301.json)
- R1-302, Seed 302, 8 Worker. Terminalcheckpoint `checkpoint:d53b322e-c0bf-4d0f-8a3f-2f48a9380324`, Objekt-SHA-256 `a9457a7b0e8dd0c7ec4d29188ead263f280c959d088b7a2b721aa1a3e637c52f`. Quellstand `b90763e7d61088f438b8e9c4f2c60c64c7c5acc5`. [Fall- und Artefaktnachweis](evidence/development-r1-302.json)
- R2-301, Seed 301, 8 Worker. Terminalcheckpoint `checkpoint:26f959cf-138b-4a25-a5ec-cad43694d97d`, Objekt-SHA-256 `d9b34649ea09f02333a6c6fc6734ab3c9f706e6ba0820d4fa387c50e74927747`. Quellstand `b90763e7d61088f438b8e9c4f2c60c64c7c5acc5`. [Fall- und Artefaktnachweis](evidence/development-r2-301.json)
- R2-302, Seed 302, 8 Worker. Terminalcheckpoint `checkpoint:9c87dae8-d8b9-47a6-aaab-d85f1f683a79`, Objekt-SHA-256 `b10ebeb60e063cb11fe97c83778d69b71c9c0319599bbbfa31a2c698de705100`. Quellstand `b90763e7d61088f438b8e9c4f2c60c64c7c5acc5`. [Fall- und Artefaktnachweis](evidence/development-r2-302.json)
- R3-301, Seed 301, 8 Worker. Terminalcheckpoint `checkpoint:f712b301-aa31-4a6b-b571-fe17d69bfd94`, Objekt-SHA-256 `afe96873540732f8d8ca956e0e0dbc8b47ce2ce1a3e472f2c80548f0377b6091`. Quellstand `b90763e7d61088f438b8e9c4f2c60c64c7c5acc5`. [Fall- und Artefaktnachweis](evidence/development-r3-301.json)
- R3-302, Seed 302, 8 Worker. Terminalcheckpoint `checkpoint:c1a4c52a-9ac3-4b40-8fb3-49cf83d5836d`, Objekt-SHA-256 `30821f95dcf0f2e67ebae8a8d98b8f9bcb3f01e28a0004edc8a754756517717e`. Quellstand `b90763e7d61088f438b8e9c4f2c60c64c7c5acc5`. [Fall- und Artefaktnachweis](evidence/development-r3-302.json)
- R4-A-401, Seed 401, 8 Worker. Terminalcheckpoint `checkpoint:b5327699-ee04-4116-bfb8-028d62cd73c8`, Objekt-SHA-256 `d2d151c23037b16b6b8ec07b36627fc9d1f247dd6dc75f21ba84883c751b3bfe`. Quellstand `b90763e7d61088f438b8e9c4f2c60c64c7c5acc5`. [Fall- und Artefaktnachweis](evidence/development-r4-a-401.json)
- R4-A-402, Seed 402, 8 Worker. Terminalcheckpoint `checkpoint:77bbad8b-4b7d-4b31-8683-1c99febf25d1`, Objekt-SHA-256 `b50b66040349a457cc8a199c1b069976e377df1770e00e0ed331ee43c104ee69`. Quellstand `b90763e7d61088f438b8e9c4f2c60c64c7c5acc5`. [Fall- und Artefaktnachweis](evidence/development-r4-a-402.json)
- R4-B-401, Seed 401, 8 Worker. Terminalcheckpoint `checkpoint:1454112d-6dbf-46af-8c43-512ecd3fdee8`, Objekt-SHA-256 `ea1fec31dc3c5552b2d3d40a8c4c2076f065152b2ae3103b8e41697f85a0719b`. Quellstand `b90763e7d61088f438b8e9c4f2c60c64c7c5acc5`. [Fall- und Artefaktnachweis](evidence/development-r4-b-401.json)
- R4-B-402, Seed 402, 8 Worker. Terminalcheckpoint `checkpoint:9997cd29-c341-4b58-b3fd-71867fd4c0a8`, Objekt-SHA-256 `e5f011624febb621ff3c12b8dccea5a9c002e83ee73a7e8e223ef720b2a84517`. Quellstand `b90763e7d61088f438b8e9c4f2c60c64c7c5acc5`. [Fall- und Artefaktnachweis](evidence/development-r4-b-402.json)

## Ergebnisse der einzelnen Trainingsfahrten

Jede fokale Trainingsaufgabe zählt einmal. Ein zeitlicher Abbruch und das Ausbleiben zertifizierten Fortschritts sind getrennte Endgründe. Kontaktfrei zählt hier erfolgreiche Fahrten ohne Fahrzeugkontaktcluster im fokalen Wertungsintervall. Ein positiver C-Wert setzt zusätzlich mindestens einen tatsächlich später gültig angekommenen Gegner voraus. Bei D10 erscheint C nur als Diagnose. Die Entwicklungsfälle für die Modellentscheidung stehen in der ersten Tabelle.

| Lauf     | Fokale Fahrten | Erfolgreich | Ohne Fortschritt beendet | Zeit abgelaufen | Andere Endgründe | Kontaktfreie Erfolge | C > 0 |
| -------- | -------------: | ----------: | -----------------------: | --------------: | ---------------: | -------------------: | ----: |
| R1-301   |          1.664 |          74 |                    1.588 |               2 |                0 |                   70 |     1 |
| R1-302   |          1.664 |          61 |                    1.601 |               2 |                0 |                   45 |     0 |
| R2-301   |          1.664 |          76 |                    1.585 |               3 |                0 |                   70 |     5 |
| R2-302   |          1.664 |          91 |                    1.569 |               4 |                0 |                   68 |     2 |
| R3-301   |          1.664 |         206 |                    1.457 |               1 |                0 |                  106 |     0 |
| R3-302   |          1.664 |         265 |                    1.396 |               3 |                0 |                  135 |     0 |
| R4-A-401 |            384 |          34 |                      350 |               0 |                0 |                   27 |     0 |
| R4-A-402 |            384 |          34 |                      347 |               3 |                0 |                   26 |     0 |
| R4-B-401 |            384 |          11 |                      373 |               0 |                0 |                   11 |     0 |
| R4-B-402 |            384 |          12 |                      371 |               1 |                0 |                    7 |     0 |

## Trainingsvergleich D10 und race-v1

Die Slotvergleiche verwenden die Genomhashes der publizierten Generationen. Die dritte Spalte zählt unterschiedliche Trainingsscores derselben Slotposition bei der ersten Bewertung. Die letzte Spalte vergleicht die tatsächlich ausgewählten Champions beider Fitnessverfahren.

| Startseed | Gleiche Genome am Start | Abweichende Startbewertungen | Gleiche Genome im letzten Durchgang | Champion im Entwicklungspanel |
| --------- | ----------------------: | ---------------------------: | ----------------------------------: | ----------------------------- |
| 301       |                   64/64 |                        47/64 |                                4/64 | gleich                        |
| 302       |                   64/64 |                        46/64 |                                0/64 | verschieden                   |
