# QA-A01 · Messung am Simulationskern und R0-Schätzung

Der lokale Core Ultra 7 255H (16 logische Prozessoren, 33.820.106.752 Byte RAM) führte unter Windows 11 Pro, Höchstleistung, Node 24.22.3 die 15 Fälle auf `76dfb948e146f471f5baa92d23a66b1cc7af8286` aus. Je Fall 500 ms Aufwärmen und drei Messungen von mindestens 5000 ms, dazu 64 Ticks unabhängige deterministische Wiederholung je Fall. Die Reihenfolge der Messfälle steht im Rohprotokoll. Reale 248er-Beobachtungen und S17-42-Inferenz laufen mit 30 Hz je aktivem Fahrzeug, Physik mit 60 Hz. Alle 15 Gleichheitsprüfungen bestanden. Die Messreihe dauerte 235,14 s. Sie wurde als technische Prüfung geführt. [Rohdaten, CPU, Speicher und Ticklatenzen](evidence/core-benchmark-76dfb948.json)

| Feld | Normal, Fahrzeugticks/s | Dicht, Fahrzeugticks/s | Kontakt, Fahrzeugticks/s | Schlechteste normale p95-Ticklatenz |
| ---: | ----------------------: | ---------------------: | -----------------------: | ----------------------------------: |
|    1 |                    7171 |                   4330 |                    10071 |                            0,491 ms |
|    2 |                    7329 |                   7446 |                     5099 |                            0,976 ms |
|    4 |                    7044 |                   8482 |                     5893 |                            1,537 ms |
|    8 |                    6462 |                   8499 |                     6868 |                            3,156 ms |
|   16 |                    6751 |                   8382 |                     6702 |                            5,345 ms |

Die Durchsätze sind die Mediane der drei Wiederholungen. Die Kontaktszenen erzeugten in jedem Messfenster tatsächliche Kollisionen. Die 8er-Normalmessung entspricht rund 808 Weltticks/s auf einem Node-Thread. Der Nachweis für acht Fahrzeuge mit gerendertem Fenster, HUD, Framezeiten und tatsächlicher 60-Hz-Simulationszeit ist ein eigener ausstehender Prüfpunkt. Die 16er-Erweiterung bleibt bis zur dafür vorgesehenen Kapazitätsentscheidung offen.

## R0 vor Start

Für drei unveränderte Kandidaten sind 1.555.200 Fahrzeugticks bzw. 72 einzelne fokale Entwicklungsfälle vorgesehen. Bei den Zwei- und Vierer-Messwerten von rund 5100–8500 Fahrzeugticks/s beträgt die reine Kernzeit 3,1–5,1 Minuten. Mit Workerstart, zusätzlichen Sportmetriken, Szenariopreflight, D13-Import und SQLite-Sicherung werden **4–8 Minuten** geplant. Ein Node-Worker plus Koordinator auf dem lokalen Rechner, D12-Custom-Grenze 1024 MiB. Es gibt einen verifizierten Wiederanlauf pro abgeschlossenem Entwicklungsfall. Dies ist keine Trainingsgeneration. Die normale Restquote vor R0 beträgt 239.899.200 Fahrzeugticks und 9 h 35 min 52,215 s. Die Abschlussreserve von 60 Mio. Ticks und 2,4 Maschinenstunden ist vollständig verfügbar. Das Wiederholen eines verlorenen Auftrags wird zusätzlich verrechnet. [Auswahlprotokoll](RESEARCH_PROTOCOL.md)
