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

## Vergleich am abschließenden Produktstand

Die Einzelmessung auf a2a72a8 lag in allen normalen Feldern unter der früheren Messung. Beim Achterfeld sank der Median von 6462 auf 4250 Fahrzeugticks/s (−34,2 %). Für 1, 2, 4 und 16 Fahrzeuge ergaben sich 3696, 5266, 4153 und 4230 Fahrzeugticks/s. Beide Läufe verwendeten denselben Windows-Leistungsplan. Bei der späteren Diagnose wurde zeitweise erhebliche fremde CPU-Last beobachtet. Die Stichproben reichen zur eindeutigen Zuordnung dieser Schwankung nicht aus. [Erste Messung](evidence/core-benchmark-76dfb948.json) · [Zweite Messung](evidence/core-benchmark-a2a72a8a.json)

Am 29.11. von 12:58 bis 13:05 MEZ liefen der Originalkern aus 76dfb948 und der aktuelle Kern aus 0cde81a unter demselben Node-Prozess abwechselnd. Je 15 Bedingungen und Kern wurden drei Fenster von mindestens 5 s gemessen, nach Aufwärmen und Vergleich der ersten 64 vollständigen Frame-/Beobachtungsfingerabdrücke. In allen Bedingungen waren diese Fingerabdrücke identisch. Der Vergleich dauerte 471,36 s. Bei 14 Bedingungen lagen die Mediandifferenzen zwischen −3,5 und +3,1 %. Im normalen Achterfeld waren es 5123 gegenüber 6538 Fahrzeugticks/s (+27,6 %). Die wechselnde Rechnerlast gestattet aus diesem einzelnen positiven Ausschlag keine Prognose einer Codebeschleunigung. Bei keiner gepaarten Bedingung verlor der aktuelle Kern mehr als 15 %. [90 Einzelfenster mit Weltticks, Fahrzeugticks, Inferenz, Latenzen und Speicher](evidence/core-interleaved.json) · [Ausführbarer Vergleich und Laststichproben](evidence/core-interleaved-method.zip)

| Fahrzeuge | Normal alt / neu | Dicht alt / neu | Kontakt alt / neu |
| --------: | ---------------: | --------------: | ----------------: |
|         1 |      5476 / 5592 |     3353 / 3362 |       8012 / 8258 |
|         2 |      5362 / 5517 |     5843 / 5720 |       3858 / 3949 |
|         4 |      5258 / 5288 |     8257 / 7968 |       6016 / 6105 |
|         8 |      5123 / 6538 |     6560 / 6673 |       6758 / 6867 |
|        16 |      5383 / 5356 |     6596 / 6675 |       5286 / 5218 |

Die Werte sind Median-Fahrzeugticks je Sekunde. Die native Acht-Wagen-Prüfung erfüllte 30 Bilder/s, p95 ≤ 50 ms und ≥ 0,99 simulierte Sekunden je Echtzeitsekunde in allen drei Fenstern. Entscheidung für die Abnahme ist die belegte reguläre Feldgröße acht. Die 16er-Kernprobe allein begründet keine Erweiterung der Spielmodi. Für Forschungsprognosen gelten die Messungen des Mehrworker-Trainings mit D12 und anschließend die tatsächlichen Durchsätze je Experiment. [Native Referenz](evidence/visible-final-reference.json) · [Forschungszuteilung](RESEARCH_ALLOCATION.md)

## Echte GPU-Inferenz auf der Intel Arc 140T

Der installierte Intel-OpenCL-Treiber 32.0.101.8860 meldet 128 Compute Units und FP64. Die GPU berechnet für jede Entscheidung 32 geordnete Skalarprodukte mit jeweils 248 Eingabekanälen und Bias. Die Gewichte liegen transponiert im Gerätespeicher. Multiplikation und Addition bleiben getrennt. V8 führt die vorhandene tanh-Funktion und die restlichen beiden Schichten aus. Die erste Schicht entspricht 7936 von 8496 Gewichtsprodukten je Entscheidung. Als Quelle diente ausschließlich der veröffentlichte R1-301-Checkpoint mit Genom `2baa5b694bd3370922d08a414fe4c6d279509bc91041d7978a7e27a23fceaec9`. [OpenCL-FP64-Vertrag](https://registry.khronos.org/OpenCL/specs/unified/refpages/man/html/cl_khr_fp64.html) · [Quelltexte, Einzelmessungen und Genomreferenz](evidence/gpu-qualification.zip)

| Gleichzeitige Beobachtungen | CPU in ms | GPU mit Übergabe und CPU-Rest in ms | CPU-Zeit / Hybridzeit |
| --------------------------: | --------: | ----------------------------------: | --------------------: |
|                           1 |     0,099 |                               1,333 |                  0,07 |
|                           4 |     0,324 |                               0,944 |                  0,34 |
|                          16 |     1,282 |                               2,128 |                  0,60 |
|                          64 |     6,555 |                               4,085 |                  1,60 |
|                         256 |    26,407 |                               8,007 |                  3,30 |
|                        3600 |   185,983 |                              47,024 |                  3,96 |

Je Zeile wurden nach dem Aufwärmen fünf abwechselnd angeordnete Messpaare an realen T-FIELD-Beobachtungen ausgewertet. Alle drei Ausgabewerte wurden mit `Object.is` geprüft. Die Tabelle gibt die Mediane unter der tatsächlich gleichzeitig laufenden 03A-Last an. Bei zwei direkt gesteuerten 600-Tick-Episoden stimmten die vollständigen CPU- und GPU-Ergebnisobjekte überein. Im Duell waren die gemessenen 542 ms CPU bzw. 844 ms hybrid, im Viererfeld 823 ms bzw. 915 ms. Die GPU steuerte alle 300 fokalen Entscheidungen je Fahrt. Die reguläre Forschung verwendet weiterhin die eingefrorene Acht-Worker-Zuteilung. [Rohmessungen](evidence/gpu-qualification.zip)

Eine zweite Fahrprüfung verwendete die 64 unterschiedlichen Slots der gespeicherten Population. Je Entscheidungstakt berechnete ein gemeinsamer GPU-Auftrag 64 Netzantworten mit den jeweiligen individuellen Gewichten. Der 64-Tick-Kurztest über T-DUEL und T-FIELD belegte die bitgenau gleichen Ausgaben bei 4096 Entscheidungen und fuhr 24.576 Fahrzeugticks. Sechs Windows-Stichproben für den zugehörigen OpenCL-Prozess der anschließenden Vollprüfung ergaben 21, 8, 7, 31, 99 und 21 Prozent auf der Compute-Engine. Die tatsächliche Kernelzeit gehört zu jedem Einzelprotokoll. [Windows-Proben und Kurztest](evidence/gpu-qualification.zip) · [Zuteilung des vollständigen Vergleichs](NIGHT_RUN.md)

Das unabhängige Review auf ef1c181 bestätigte Rechenweg, Prüfsumme und Messmediane. Der Pilot mit einem Genom verwendet den Terminalcheckpoint `04ad2d0d-ec1d-4c52-ae1e-0f8b65d649bd`. Die Populationsprobe verwendet den fahrbereiten G12-Checkpoint `bc52f1d3-27b1-4ad1-b77f-dba867420b08`. Die Zusammenfassung führt beide Herkünfte gesondert auf. Der erste OpenCL-Pilot prüfte die konkret beobachteten Ausgaben exakt, übernahm die allgemeinen Endlichkeitsprüfungen des CPU-Pfads für Eingaben und erste Schichtsummen jedoch nur teilweise. Für den Einsatz als allgemeines Backend sind diese Fehlerfälle und der Durchsatz im vollständigen Acht-Worker-Pfad gesondert zu prüfen. [Getrennte Checkpoints und Gerätebeleg](evidence/gpu-qualification.json)

## Lokaler GPU-Werkzeugpfad für veröffentlichte Trainingsdaten

Der Windows-Prüfer verwendet die vorhandene Python-Standardbibliothek, den installierten OpenCL-Treiber und dieselbe JavaScript-Aktivierung wie der Fahrer. Eine neue lokale Ausgabe unter `race-runs/03a/gpu-verification/` enthält Geräteprotokoll, Gewichtsbank und Resultate. Prüffahrten lesen eine publizierte Generation aus SQLite. Für eine isolierte Nachrechnung kann `--database` eine separate Momentaufnahme angeben. `--ticks` begrenzt die Fahrt für einen Kurzvergleich aller ausgeführten Steuerwerte. Bei voller Dauer vergleicht der Prüfer die kompletten sportlichen Endergebnisse einschließlich Fehlern, Fitness, Kontakten und Ranginformationen mit dem ursprünglichen Worker-Auftrag. [Einstieg für die Fahrprüfung](../../tools/racing/gpu/replay-generation.mjs) · [OpenCL-Rechenweg](../../tools/racing/gpu/first-layer.cl)

```powershell
node tools/racing/gpu/replay-generation.mjs --run R1-301 --generation 12 --ticks 16 --output kurze-nachrechnung
node tools/racing/gpu/compare-policies.mjs --output entwicklungsvergleich --verify-all R1-301 R1-302
```

Die Endlichkeitsprüfungen für alle Eingaben und ersten Schichtsummen wurden ergänzt. CPU und GPU wiesen sowohl NaN als auch einen Überlauf aus endlichen Operanden zurück. Die folgende gültige Anfrage war wieder verwendbar. Auf dem zweiten Seed stimmten in einer kurzen Populationsfahrt weitere 1024 live angewandte Entscheidungen überein. Im erneuten Stapelvergleich enthalten die gemessenen Zeiten auch das Verpacken der tatsächlich üblichen JavaScript-Beobachtungen. Über fünf Messpaare waren es bei 3600 Beobachtungen im Median 143,749 ms CPU und 46,623 ms hybrid. Bei 64 waren es 1,837 bzw. 2,045 ms, bei 256 waren es 7,306 bzw. 8,570 ms. [Messwerte und Grenzfälle](evidence/gpu-checked.json) · [Einzelprotokolle](evidence/gpu-checked.zip)

Der gemeinsame Eingabevergleich verwendet eine 3600 Entscheidungen umfassende Aufzeichnung des R1-301-Champions in T-FIELD. Ihre Rekonstruktion reproduzierte den ursprünglichen Eingabe- und Ausgabehash. Auf genau diesen Eingaben bewertete die GPU S17-42 und beide R1-Champions in insgesamt 10.800 Netzvorhersagen. Alle 32.400 Ausgabewerte stimmten exakt mit der CPU überein. Das mittlere Gas lag bei 0,128 für S17-42, 0,154 für R1-301 und 0,166 für R1-302. Die mittleren Bremswerte waren 0,088, 0,070 und 0,071. Diese Zahlen beschreiben die Reaktion auf eine gemeinsame Beobachtungsfolge. Die regulären Fähigkeitswerte stammen aus den tatsächlich gefahrenen Entwicklungsrennen. Die Netzvergleiche greifen ausschließlich auf veröffentlichte Entwicklungskandidaten und diese feste Trainingsaufzeichnung zu. Pro Vergleich fallen null zusätzliche Fahrzeugticks an. Die Prüfsumme und Herkunft der Eingabedatei sind im Manifest gebunden. [Beobachtungsmanifest](evidence/gpu-observations.json) · [Gemessene Fahrergebnisse](RESEARCH_RESULTS.md)

Das unabhängige Review von `6a5c2ae` ergab eine Korrektur zum Verbrauch des damaligen 16-Tick-Tests auf R1-302. Die GPU-gesteuerten Fahrten kosteten zusammen 6144 Fahrzeugticks. Der Prüfer fuhr zusätzlich zwei vollständige CPU-Kontrollen mit 14.400 und 28.800 Fahrzeugticks. Das ergibt 49.344 technische Fahrzeugticks für diesen Aufruf. Seit der Korrektur begrenzt `--ticks` auch die Zusatzarbeit. Der erneute Kurztest fuhr 6144 Fahrzeugticks bei 1024 verglichenen Steuerentscheidungen. Bei einer Vollfahrt protokolliert der Prüfer Wiederholung, CPU-Kontrolle und Summe getrennt. Das erste Protokoll zum gemeinsamen Eingabevergleich nannte den damaligen Git-HEAD, als die Werkzeugdateien erst lokal vorlagen. Beide Einstiege binden jetzt die SHA-256-Prüfsummen ihrer vier tatsächlich benutzten Werkzeugdateien.

Auf dem eingecheckten Stand `0164e17` reproduzierte die GPU alle 32.400 Einzelwerte des ursprünglichen Eingabevergleichs. Die neue 16-Tick-Fahrt bestätigt auf R1-302 insgesamt 6144 Fahrzeugticks und null CPU-Kontrollticks. Die zur Laufzeit gebundenen Quelldateien stimmen bytegenau mit den Git-Objekten überein. [Prüfsummen und Verbrauch](evidence/gpu-review-fixes.json) · [Beide Messstände und Werkzeugquellen](evidence/gpu-review-fixes.zip)
