# Ergebnisse der 03A-Rennforschung

Jeder aufgeführte Lauf hat seinen letzten Champion auf denselben 24 vorab gebundenen Entwicklungsfällen gemessen. Der unveränderte Solo-Starter S17-42 ist die Referenz mit 12/24 Erfolgen, davon 8/12 im Duell und 4/12 im Viererfeld, einem schweren Kontaktfall, zehn sauberen Erfolgen, null sauberen Siegen und einer Medianrunde von 65,490 s. Die Stoppuhr einer erfolgreichen Runde beginnt an der zertifizierten Startüberfahrt. [R0-Einzelfälle](evidence/r0-s17-42.json) · [Auswahlregel](RESEARCH_PROTOCOL.md)

| Lauf                                       | Verfahren | Generationen | Duell / Viererfeld | Erfolge | Schwer | Sauber | Medianrunde | Siege | Überholungen |
| ------------------------------------------ | --------- | -----------: | -----------------: | ------: | -----: | -----: | ----------: | ----: | -----------: |
| [R1-301](evidence/development-r1-301.json) | R1        |           13 |              0 / 1 |    1/24 |     15 |      0 |    76,997 s |     0 |            0 |
| [R1-302](evidence/development-r1-302.json) | R1        |           13 |              1 / 0 |    1/24 |      8 |      0 |    86,171 s |     0 |            0 |

Schwer zählt Fälle mit fokalem Anprall ab 10 m/s im gesamten Horizont. Sauber zählt erfolgreiche Aufgaben ohne fokalen Fahrzeugkontaktcluster bis zum Ziel. Ein sauberer Sieg verlangt die spätere gültige Ankunft sämtlicher zugewiesener Gegner.

## Gepaarter Vergleich mit S17-42

Neu und verloren zählen dieselben effektiven Startzustände gegenüber der Referenz. Das Zeitdelta ist der Median der einzelnen Rundendifferenzen auf den von beiden bewältigten Fällen. Ein negatives Vorzeichen bedeutet eine schnellere Runde des trainierten Fahrers.

| Lauf   | Neu erfolgreich | Erfolg verloren | Beidseits erfolgreich | Paardifferenz in s | Genom SHA-256                                                      |
| ------ | --------------: | --------------: | --------------------: | -----------------: | ------------------------------------------------------------------ |
| R1-301 |               0 |              11 |                     1 |              3,713 | `2baa5b694bd3370922d08a414fe4c6d279509bc91041d7978a7e27a23fceaec9` |
| R1-302 |               0 |              11 |                     1 |             12,415 | `bbcf18e79c026b332315770579699bb38fd0a08455ed40b96194dfd2c41b1e5c` |

## Arbeitsmenge und Dauer

Die Segmentspalte nennt die vollständig veröffentlichten Generationen in jeder tatsächlich gefahrenen Stufe. Die Durchsatzspalte verwendet gebuchte Fahrzeugticks und gemessene Generationszeit. Die Wandzeit bis zum Entwicklungsresultat schließt das Exportieren und das Panel ein. Die mittlere CPU-Belegung ergibt sich aus der aufsummierten Nutzer- und Kernel-CPU-Zeit geteilt durch die Generationswandzeit. Das Speichermaximum stammt aus dem Prozessarbeitssatz an den Generationsgrenzen.

| Lauf   | Generationen je Segment | Bewertungen / Versuche | Trainingsticks | Generationszeit | Fahrzeugticks/s | Bis Entwicklungsergebnis | Logische Kerne | Peak MiB |
| ------ | ----------------------: | ---------------------: | -------------: | --------------: | --------------: | -----------------------: | -------------: | -------: |
| R1-301 |                      13 |          1.664 / 1.664 |     35.942.400 |       16,88 min |          35.485 |                17,18 min |           7,52 |  1.428,1 |
| R1-302 |                      13 |          1.664 / 1.664 |     35.942.400 |       26,41 min |          22.686 |                26,86 min |           6,58 |  1.409,0 |

## Gewöhnliches Konto je Abschluss

Alle Dreiergruppen sind Maschinenmillisekunden, Fahrzeugticks und reguläre fokale Episoden. Der gewöhnliche Rest zieht aktive Vorhaltungen ab. Das Zeitfenster der noch laufenden Maschinenzeituhr erscheint bis zur Schlussbuchung unter reserviert. Die Finalreserve beträgt 2,4 h und 60 Mio. Fahrzeugticks.

| Lauf   |                     Verbraucht |      Reserviert |                         Verfügbar |
| ------ | -----------------------------: | --------------: | --------------------------------: |
| R1-301 | 1.729.980 / 42.264.000 / 1.664 | 120.000 / 0 / 0 | 32.710.020 / 197.736.000 / 22.336 |
| R1-302 | 3.302.685 / 78.724.800 / 3.328 | 120.000 / 0 / 0 | 31.137.315 / 161.275.200 / 20.672 |

## Dauerhafte Modellgrenzen

- R1-301, Seed 301, 8 Worker. Terminalcheckpoint `checkpoint:04ad2d0d-ec1d-4c52-ae1e-0f8b65d649bd`, Objekt-SHA-256 `d8d06cec998db4810da25075939c608345ca7d0576ed63c54d172662787274c2`. Quellstand `b90763e7d61088f438b8e9c4f2c60c64c7c5acc5`. [Fall- und Artefaktnachweis](evidence/development-r1-301.json)
- R1-302, Seed 302, 8 Worker. Terminalcheckpoint `checkpoint:d53b322e-c0bf-4d0f-8a3f-2f48a9380324`, Objekt-SHA-256 `a9457a7b0e8dd0c7ec4d29188ead263f280c959d088b7a2b721aa1a3e637c52f`. Quellstand `b90763e7d61088f438b8e9c4f2c60c64c7c5acc5`. [Fall- und Artefaktnachweis](evidence/development-r1-302.json)
