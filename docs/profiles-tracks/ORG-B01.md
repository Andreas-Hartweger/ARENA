# ORG-B01 · Organisation und Rechenprüfung

B führt die Integration im Hauptchat und ist für die gemeinsamen Schnittstellen verantwortlich. Die 23 Arbeitspakete bilden einen azyklischen Graphen. Aufgabenregister und Prüfregister stimmen für jede Aufgabe überein. PRE-03B01 und ORG-B01 stehen am Anfang. TR-09 bis TR-16 waren in den aktiven Teamregeln frei und ergänzen TR-01 bis TR-08. [Arbeitsplan](specification/BATCH-03B_TASKS.md) · [Teamregeln](../team/DEVELOPMENT_CONTINUITY_CONTRACT.md)

| Verantwortung      | Umfang                                                                                  |
| ------------------ | --------------------------------------------------------------------------------------- |
| B Integration      | Gemeinsame Vertragsgrenzen, Abhängigkeiten, Teststand und Übergabe                      |
| Profile            | D13-Eigentum, Sitzungsbindung, Migration, Statistik, Rekorde und Datencenter            |
| Strecken           | Registry, Geometrie, Material, Sensoren, Render- und Rennanbindung                      |
| Forschung          | Wiederverwendeter Evaluator, Checkpoints, Budgetledger und Entwicklungsfälle            |
| A / unabhängige QA | H1/H2-Verwahrung, unabhängige Finalauswertung und Review des exakten Integrationsstands |

Ein Codex-Hauptchat bearbeitet die Umsetzung. Die Kurzprüfung verwendet zusätzlich zwei abgetrennte Worktrees auf eingefrorenem Commit `56a9cf94f0fa27b48503dd04214de90e80a3ee88`. Der Runner schreibt ausschließlich unter seine Lauf-ID in `Documents/ARENA-Research/Batch-03B`. Der zweite Prüf-Worktree führt die definierte Begleitlast mit eigenem `node_modules` und `dist` aus. Die Node-Messung benötigt keinen Browserport. Produkt-, Forschungs- und Holdout-Daten bleiben außerhalb dieses technischen Laufs. [Runner](../../scripts/profiles-tracks/standalone.mjs) · [Messskript](../../scripts/profiles-tracks/organization-benchmark.mjs)

## Messbedingungen

Der technische Lauf verwendet eine getrennte SQLite-Datenbank und den vorhandenen Koordinator. Die geplante Messreihe vergleicht 6, 8 und 14 Worker mit jeweils drei Wiederholungen und derselben Academy-Arbeitsmenge. Jede Wiederholung hat einen Sololauf und einen Lauf mit begrenzter Begleitlast. Die Begleitlast besteht aus Produktionsbuild und zwei kurzen Testdateien mit einem Prüfworker. Sie verwendet einen Rayon- und einen libuv-Poolthread. Die Messung erfasst Kandidatenresultate, Ticks, Dauer, CPU-Zeit, RSS, freien RAM und freien Datenträgerplatz. Die Maschine meldet 16 logische CPUs und rund 31,5 GiB RAM. Die abgefragte Windows-Thermalzone meldet 0 und stellt für diesen Lauf keinen verwertbaren Temperaturwert bereit.

Der Supervisor hat nach Ende des startenden Exec-Prozesses weitergerechnet. Der Status war aus einer neuen Exec-Sitzung lesbar. Für den Wiederanlauf verwendet der technische Vorlauf eine frische DB und die vorhandene Prüffolge. Diese unterbricht einen isolierten Prozess nach der bestätigten Generation und vergleicht den vollständigen Wiederanlauf einschließlich Ledger mit der seriellen Referenz. Die Ablaufprotokolle und ein kompakter Ergebnisbericht sind die Evidenz für den Abschluss.

Der technische Lauf hat eine Obergrenze von 30 Minuten, 110 Millionen Ticks und 12.000 Episoden. Er verbraucht kein 03B-Forschungsbudget. Durchsatz und Laufzeitspanne für die späteren 03B-Versuche werden am tatsächlichen Mehrstreckenvertrag nach der technischen Eingangsprüfung gemessen. Für diesen Stand liegt kein vergleichbarer Wert zur Nutzung von Modell-Tokens vor.

## Ergebnis

| Worker | Solo, Ticks/s | Mit Build und Tests, Ticks/s | Build + Tests, Sekunden |
| ------ | ------------: | ---------------------------: | ----------------------: |
| 6      |         20446 |                        20495 |                    2.67 |
| 8      |         22638 |                        22209 |                    2.91 |
| 14     |         25620 |                        24944 |                    4.79 |

Alle 18 Messungen verarbeiteten je 384 Episoden und 495.735 Fahrzeugticks und lieferten denselben Ergebnis-Digest `6dd6b6ce2ce9f9549f103e5f87c41ea8c1d0f09584712f29c3c4541a965077e4`. Der höchste Runner-RSS betrug 2536 MiB. Der kleinste beobachtete freie RAM betrug 11.7 GiB. Der Ressourcenvergleich stützt 8 Worker bei paralleler Entwicklung und bis zu 14 Worker im isolierten Fenster für diese Academy-Aufgabe. Die genaue 03B-Zuteilung wird anhand des späteren Mehrstreckenpfads festgelegt.

Der Supervisor beendete den Lauf mit Exitcode 0. Der Startprozess war bei der Wiederverbindung beendet. Ein abweichender Quell-SHA und ein bereits benutzter Ausgabepfad wurden jeweils mit Exitcode 1 abgewiesen. Die Wiederanlaufprüfung bestätigte drei serielle und drei wiederhergestellte Generationsgrenzen sowie identische Würfe und Ergebnisse. Das Temperaturregister lieferte keinen verwendbaren Wert. In 12 Stichproben meldete der Prozessorzähler 100–100 Prozent Leistungsgrenze und Flags [0]. Die Lebensdauerprüfung betraf den Start-Task und die Wiederverbindung mit dem lokalen OS-Prozess. Eine Beendigung des gesamten Desktop-Clients wurde dabei nicht durchgeführt. [Komprimierter Messbeleg](evidence/org-b01.zip)

SHA-256 des Belegs `2d88bb85c52cac1cdc0fab8f315cadd957808426599a1e032005aa9450806c8d`.
