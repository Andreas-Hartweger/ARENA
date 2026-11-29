# Integration der Rennverträge

Der Spielstand entsteht in der bestehenden `DriveWorld`. Rennregeln konsumieren ausschließlich bestätigte Frames mit akzeptierten Bewegungen, Kontaktintervallen und geordneten Torfakten. UI und Worker erhalten Kopien oder unveränderliche Snapshots. Operative Sitzungs-ID und Befehlssequenz identifizieren die laufende Sitzung. Der Fingerprint bindet den effektiven sportlichen Vertrag, Startslots, Instanz-IDs, Controller und Modellversionen. Name, Startnummer, Farbe und Ausführungstempo dienen der Darstellung bzw. Ausführung.

| Pakete                | Übergabepunkt im Code                                                                                           | Nachweis                                                                                         |
| --------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| RA-001–003            | `src/racing/contracts.ts` und `config.ts`, `DriveWorld`, bestehender Kontaktlöser, Academy-Grid, D08/D09-Fahrer | Identischer historischer Modell- und Szenarioschlüssel, Permutation, Kontakt- und Geometriefälle |
| RA-004–007            | Sitzung verarbeitet einen vollständigen 60-Hz-Welttick, danach sportlicher Reducer über geordnete Ereignisse    | GO, Zielinterpolation, Fristen, sichere Recovery und getrennte Roh-/Wertungszeit                 |
| RA-008                | D13-Store, Schreibsperre, unveränderliche Ergebnis-ID                                                           | Abbruch, Wiederöffnung, Konflikt und Retry                                                       |
| AI-001/002 und QA-A01 | Gefrorene Gegner und Szenarien im gemeinsamen Kern, Erweiterung des bestehenden Evaluators und Worker-Pools     | Parität, reale Mehrfahrzeugleistung, Vergleich zur Soloreferenz                                  |
| AI-003/004            | Bestehender Koordinator und dauerhafte Generationsgrenzen                                                       | Reservierung, Wiederanlauf, Entwicklungsdaten, Freeze und unabhängige Finalprüfung               |
| GM-001–007            | Modusregistry, Sitzungsbesitz und D13-Modellbibliothek                                                          | Jeder Modus im echten Bedienpfad, gespeicherte Ergebnisse und begrenzte Wiedergabe               |
| QA-A02/03 und REL-A01 | Abnahmematrix und Rohmessungen am identifizierten Stand                                                         | Reale Dauerläufe, technisches Gate, separates Modellgate, unabhängiges Review                    |

## Historische Kompatibilität

`tests/racing/contracts.test.ts` lädt die Originalkonfiguration und Schlüssel aus `first-evolution/evidence/reference-release/run.json` in den D12-Preflight v1. Er rekonstruiert D08/D09-Signatur, D10-Evaluation und D11-Modellschlüssel. Die vorhandenen Speicher- und D14-Freigabetests laden das ausgelieferte binäre Modellpaket mit Prüfsummen, validieren die Nachweise für denselben Genomhash und prüfen Wiederholung und Wiederherstellung. Neue Race-IDs liegen in einem eigenen Namensraum. Unbekannte Vertragsversionen führen zum Abbruch vor einem Start.

## Prüfkonvention

Jede Fixture nennt den betroffenen Vertrag. Historische Originaldateien werden lesend geladen. Ein technischer Fixture-Fahrer hat eine eigene versionierte Kennung und einen deterministischen Steuerungsverlauf. Er darf nur reguläre Fahrzeugeingaben liefern. Die Modellreferenz besteht aus unveränderlicher D13-Version und Genomhash. Ein sportlicher Rang oder ein vergleichbarer Rekord braucht den vollständigen gültigen Laufkontext.

`python scripts/verify-race-plan.py` prüft Azyklizität, eindeutige IDs, Aufgabenverantwortung und beide Richtungen der Verknüpfungen zwischen 24 Arbeitspaketen, 192 Entscheidungen und 226 Prüfungen. AC-A203, AC-A212, AC-A221 und AC-A225 prüfen eine Entscheidung in einem weiteren Paket. Für jeden Prüfpunkt gilt die Zuordnung in `tests.csv`. Das Arbeitsregister bewahrt die ursprüngliche Beschreibung und Kennung.
