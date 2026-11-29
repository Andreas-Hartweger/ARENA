# Ressourcen und Auswahl für R1 bis R6

Der Worker-Vergleich am 29.11.2026 verwendete den gemeinsamen 7200-Tick-Horizont, T-DUEL und T-FIELD, acht Kandidaten mit identischem Genomstart und Seed 301. Je Workerzahl wurde eine ganze Generation aufgewärmt und dreimal gemessen. Alle zwölf Prüfungen ergaben denselben Fingerabdruck für Slots, Genome, Fitness und Einzelresultate. Die CPU war ein Core Ultra 7 255H mit 16 logischen Prozessoren, Node v24.22.3. Die zwölf realen Generationen kosteten 4.147.200 Fahrzeug-Ticks. Die Leistungsversorgung war unkontrolliert. [Messprotokoll](evidence/worker-scaling.json)

| Worker | Minimum | Median | Maximum Fahrzeug-Ticks/s |
| -----: | ------: | -----: | -----------------------: |
|      1 |    4327 |   4566 |                     5104 |
|      4 |    9719 |  13364 |                    16033 |
|      8 |   12606 |  15626 |                    19223 |

Kleinste gemessene Konfiguration innerhalb 5 % des schnellsten Medians sind acht Worker. Nach Vorbereitung, R0 und Skalierung stehen im gewöhnlichen Konto 234.196.800 Ticks, 33.854.967 ms und 24.000 reguläre Episoden zur Verfügung. Verbucht sind insgesamt 705.033 ms, 5.803.200 Ticks und null reguläre Episoden. Der erste Bootstrap-Versuch endete vor einer Fahrzeugbewertung. Die Endreserve von 60 Mio. Ticks und 2,4 h ist vollständig verfügbar.

## Vor der ersten regulären Bewertung festgelegte Zuteilung

R1, R2 und R3 erhalten je Seed 301 und 302 und dieselbe Zahl ganzer Generationen. 13 Generationen je Lauf erlauben bei R3 mindestens eine vollständige Auswertung unter dem letzten Vertrag. Für alle sechs Läufe ergeben sich 78 Generationen, 9984 reguläre Episoden und 193.536.000 Fahrzeug-Ticks. Weitere 3.110.400 Ticks entfallen auf die sechs Entwicklungspanels, wenn jeweils alle Fälle neu gemessen werden. Gleiche geprüfte Genom-/Fallkombinationen sind im passenden Vertrags- und Quellkontext wiederverwendbar. Der rechnerische Zeitbedarf liegt einschließlich Panels bei 3 h 30 min zum Median der acht Worker und 5 h 47 min bei 9454 Ticks/s (75 % des langsamsten gemessenen Durchlaufs). Die nominellen 16 Generationen in allen elf Matrixzeilen überschreiten das Tickbudget.

Je Lauf kommt der gespeicherte Champion des letzten aktiven Segments ins unveränderte Entwicklungspanel. Die Auswahl der zwei R4-Verfahren vergleicht zuerst den schwächeren der beiden Startseeds je Verfahren nach der vorab festgelegten fachlichen Entwicklungsrangfolge, dann den stärkeren. Erst bei fachlichem Gleichstand entscheidet die Arm-ID. Für die vier Replikationen auf 401/402 gilt die größte für alle vier gemeinsam finanzierbare Anzahl vollständiger Generationen bis zur nominellen Obergrenze 16. Die Rechnung reserviert die Panels, zwei große Generationen Puffer, 256 Episoden und eine Minute je Lauf zusätzlich zur konservativen Zeitrechnung. Frühe R3-Replikationen decken nur die im Budget erreichten Curriculumstufen ab. Die Abnahme berichtet die tatsächlichen Laufgrenzen. Der einzelne optionale From-Scratch-Seed R5 bleibt zurückgestellt.

Ein einziger regulärer Kandidat aus R0 und den ausgeführten Matrixzeilen wird nach vollständigem Entwicklungspanel, Sicherheit, Erfolgen, schwächerer Feldgruppe, kontaktfreien Erfolgen, Rundenmedian, legitimen Siegen und stabilem Genomfingerabdruck gewählt. Der einmalige Freeze bindet Genom, Herkunft, gegebenenfalls Terminalcheckpoint und alle Panelzusagen vor R6. Nach dem Freeze ist keine neue Entwicklungsauswertung zulässig. Der Spezialist und das optionale Überholpanel werden nicht beansprucht. Eine Promotion setzt zusätzlich den D14-Nachweis genau dieses Genoms voraus.
