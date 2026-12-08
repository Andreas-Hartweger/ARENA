## 25.11.2026

PRE-01: Lokaler Node 24.22.3, 134/134 Tests in 18 Dateien, npm run check und calibrate erfolgreich. 0–100 in 3,816667 s, Spitze 248,341174 km/h, Bremsweg 31,174882 m in 2,283333 s, rückwärts 29,675641 km/h. PR #4 gemergt, main-CI 45613045498 erfolgreich. Vite meldete ein Bundle über 500 kB. Alt+Tab manuell bestätigt, gemeinsame Freigabe im Übergabelog.

PRE-02: Die Teamdateien wurden aus Handover 002 angelegt. Im Checkout, den durchsuchten lokalen Dokumenten, Downloads und Worktrees lagen keine separaten Handover-Entwürfe. Der Nutzer bestätigte, dass ihm keine weiteren Entwürfe vorliegen. Grundlage ist Handover 002.

## 25.11.2026 · Übergabe von PRE-03 und FI-001–012

PRE-02 und PRE-03 sind geprüft. Das vollständige Spezifikationspaket und die Abnahme liegen ab `b8d32cc` auf der Feature-Branch. FI-001–010 wurden in `9003d0c` integriert und in `b1995a3` mit weiteren Geometrie-, Kontroll- und Browserprüfungen abgesichert. Die gemessenen Daten für FI-011 und die Einzelzuordnung jedes Pakets stehen im [Bericht](../first-intelligence/BATCH-02A_COMPLETION_REPORT.md). FI-012 übergibt [PR #5](https://github.com/Andreas-Hartweger/ARENA/pull/5) zum menschlichen Review. Beginn und technischer Abschluss aller Pakete erfolgten am 25.11.2026. Der Bericht enthält die tatsächlich vorhandenen Belege für die menschlichen Prüfungen.

## 25.11.2026 · Technische Nachprüfung von PR #5

Fünf neue Regressionen für SEN-009, OBS-004, NN-001 und CTL-001 wurden vor der Korrektur reproduziert. B prüfte den korrigierten Sensor, die Konsistenzprüfung und die Inspector-Bedienung. Die Vorberechnung statischer Geometrie in `826e907` wurde zusätzlich auf 8192 identischen Strahlen mit der Vorversion verglichen. Zusammen mit dem zusätzlichen Tangententest bestanden 160 Tests. Die [Nachprüfung und Rohdaten](../first-intelligence/BATCH-02A_COMPLETION_REPORT.md#technische-nachprüfung-nach-übergabe-von-pr-5) ergänzen die ursprüngliche Übergabe.

## 27.11.2026 · PRE-B01 und EV-001

Arbeitsbaum vor Beginn sauber. Nach Fetch stimmen main, origin/main und ls-remote bei `61cd54a2be454915647b9089bc6da5c5d1bc16d8` überein. Gegenüber der erwarteten Basis `b2af9465976c7638b391074f8e241933dfcd53c5` änderte ein Commit nur den 02A-Bericht, die Queue und die aktuelle Übergabe. Beide main-CIs waren erfolgreich. Node 24.22.3, npm 11.19.1, npm ci erfolgreich. Der vollständige lokale Check bestand mit 160 Tests in 23 Dateien. Vite meldete ein 838,03-kB-Bundle. Kalibrierung erfolgreich: 0–100 in 229 Ticks, Spitze 248,341174 km/h, Bremsweg 31,174882 m in 137 Ticks, Rückwärtsfahrt 29,675641 km/h.

Quellreview: solveContacts hält das Wegende vor der Positionskorrektur fest und verwirft ambige Substeps. Leichte Kontakte fehlen im HUD. recordTravel entwertet certified und verarbeitet gerichtete Tore. DriveWorld projiziert die korrigierte Endposition nochmals und veröffentlicht erst nach Zustandsvalidierung. Brain kopiert Float64-Parameter, Bias folgen den Gewichten jeder Schicht. Treiber und SeededRandom bleiben Eigentümer von Inferenz und Mulberry32. Paketoriginale unter [specification](../first-evolution/specification/), SHA-256 des ZIPs `1daf8a94c346260b769167fda32937bb178ce7bec63475c0fcff5dce4a8f96e1`, des Masterplans `c22dabb0597c71879a7b76297a1be6a3de4aa46869cedb07e5dfa878ab3eff82`. Gemeinsame Abnahme siehe [Übergabelog](HANDOVER_LOG.md).

## 27.11.2026 · Batch 02B zum unabhängigen Review

PRE-B01 und EV-001–012 sind technisch abgeschlossen. EV-013 ist von B übergeben. Das unabhängige A/B-Review von 02B (REL-003) und die ausdrückliche Merge-Freigabe durch A stehen aus. Der echte Referenzlauf wertete G0–G99 mit jeweils 128 Modellen aus. 12.800 gültige Kandidatenergebnisse, 664 gültige Runden, 594 erneut geprüfte Eliten. Der lokale Check bestand 213 Tests in 29 Dateien. Die Kalibrierung entsprach PRE-B01. Die Referenz lief auf `44c100c22854793b200a104dbc358e49ea9190fa`. Stand der Fehlerbehandlung und der vollständigen automatisierten Tests ist `8f0d57eda7ffca3e855cd50825a890424056c753`. Die [Queue](DEVELOPMENT_QUEUE.md) ordnet alle 14 Pakete ihren Prüfständen zu. 207 Benchmarkfenster, ein Framevergleich mit 02A und drei Wiederholungen zu 200 kleinen Generationen belegen Laufzeit und Speicherverhalten. Das Referenzaudit prüft jeden Einzelrecord und jede Elite. [Abschlussbericht](../first-evolution/BATCH-02B_COMPLETION_REPORT.md) · [Abnahmematrix](../first-evolution/ACCEPTANCE_RESULTS.md) · [Referenzaudit](../first-evolution/evidence/reference-audit.json)

## 27.11.2026 · PRE-C01

`npm ci`, `npm run check` und `npm run calibrate` auf `c74ab27` bestanden. 213/213 Tests in 29 Dateien. Die Kalibrierung ergab 229 Ticks bis 100 km/h und 31,174882 m Bremsweg. Vite meldete 839,24 kB im JavaScript-Bundle. 26 ZIP-Einträge geprüft, darunter 96 Entscheidungen, 18 Pakete und 210 Prüfpunkte mit allen IDs im Excel-Masterplan. Beide XLSX-Fassungen haben denselben SHA-256 `d3f77841419bb6c61582ffd22df19243a3f1fdfdd2cef6a3f0d4b76bc19d5af6`.

Die 02B-Referenz und lokale Laufverzeichnisse enthalten Seed, Konfiguration, Herkunft, Genomhashes und Ergebnisdaten. Der Writer speicherte für G0, G31 und den finalen Champion keine Original-Parameterdateien. Die beiden gespeicherten Fahrlinien beruhen auf rekonstruierten Modellen. Originalbelege verbleiben in `docs/first-evolution/evidence`.

### Technischer Zwischenstand

Der gemeinsame Episodeniterator führt den bestehenden 02B-Tick aus. Der synchrone Evaluator nutzt denselben Pfad. Zwei echte Node-Worker ergaben in zwei kurzen Generationen identische Einzelergebnisse, Rangfolgen, Fitness und Folgegenome wie der serielle Lauf. SHA-256, Float64-Framing und CPU-Profile stimmen mit den unabhängigen Referenzvektoren überein. 216 Tests bestanden. Die vollständige Systemabnahme von 02C steht aus.

### 02C · Referenzvergleich und Speicherprüfung

Der isolierte Acht-Worker-Lauf auf `18839aa` wertete alle 12.800 regulären Episoden aus G0–G99 aus. Die Kandidaten-NDJSON stimmen bytegenau mit der 02B-Referenz überein. Alle 100 logischen Generationsstatistiken und der Championhash stimmen überein. Die CLI benötigte einschließlich Datei-I/O 983,43 s. [Messdaten](../training-management/evidence/node-pool-reference.json). Der Browser-Kurztest verwendete einen eigenen Coordinator-Worker und zwei Simulationsworker. Chromium bestätigte vier Generationen, drei erhaltene automatische Checkpoints und die Zurückweisung eines zweiten Writers. Der erste Testdeckaufbau verlor den ersten Befehl beim asynchronen Datenbankstart. Ein explizites Ready-Signal vor der Zustellung behebt dies.

### 02C · Integration und Dauerprüfung

Vier Laborbereiche, Erstellung und Klon von Modellen, Registry, portabler Transfer und Queue-Recovery sind auf `444d774` geprüft. `384165e` ergänzt die Messung der tatsächlich angezeigten Snapshots. Auf `1b99d13` besteht der unveränderte 02A-Weltvergleich auch im separaten Checkout. Die saubere Installation und der Projektcheck ergaben 233 bestandene Tests in 34 Dateien. Die UI absolvierte 189 Bedienzyklen während 20 min 3 s aktiver Messzeit. A beendete die Headless-Vorläufe um 19:07 Uhr und den einzelnen Endabnahmelauf um 19:14 Uhr. Der Sollwert von zwei Stunden und die tatsächlich gemessenen Zeiten stehen im Prüfprotokoll. [Prüfprotokoll](../training-management/evidence/checks.json) · [Dauerprüfung](../training-management/evidence/endurance/end.json)

Der serielle Chromium-Lauf endete bei G99. Alle 100 Generationsdaten, Folgepopulationen und der finale Champion sind identisch zum Vier-Worker-Lauf. Das unabhängige Kandidatenarchiv und die drei gespeicherten Championgewichte wurden offline nachgerechnet. [Vergleich beider Läufe](../training-management/evidence/browser-reference/end.json) · [Archivprüfung](../training-management/evidence/browser-reference/audit.json)

### 02D · PRE-D01

25 ZIP-Einträge, 24 Manifest-Prüfsummen und die separate Excel-Datei geprüft. 70 neue bestätigte Entscheidungen, 158 geplante Prüfpunkte und 122 nominale Slots gegen die CSV- und Workbookdaten abgeglichen. Die technische Prüfung des 02C-Archivs ergab erneut 100 übereinstimmende Generationen und 12.800 Datensätze. [Messdaten](../intelligence-validation/PRE-D01_EVIDENCE.json)

A bestätigte im Auftragschat den geprüften Stand von PR #7 und die Übernahme des administrativen SYS-03-Abschlusses. PR #7 wurde als `e6a95a92b6241a750ba7fff599ff2dac123c3149` gemergt. Die [CI auf main](https://github.com/Andreas-Hartweger/ARENA/actions/runs/46073023305) sowie lokal `npm ci`, `npm run check` (233 Tests) und `npm run calibrate` bestanden. Die Kalibrierwerte stimmen mit der 02B-Referenz überein.

Die 122 Experimentdefinitionen, das Budgetledger, vier historische Modellrollen und der reale Wiederanlauf sind geprüft. 14 Worker erzielten im gepaarten Vergleich den höchsten Median von 19.638 Fahrzeugticks/s. Seed 42 wurde aus den verifizierten Originaldaten übernommen. Seed 43 ist nach 100 Generationen vollständig auditiert. Die weitere Forschung läuft mit eingefrorenen Szenarien. [Forschungsstand](../intelligence-validation/RESEARCH_EXECUTION.md) · [158 Abnahmepunkte](../intelligence-validation/ACCEPTANCE_RESULTS.csv)

Alle sechs Baselines sind ausgewertet. 64.000 reguläre Episoden wurden neu gefahren, 12.800 stammen aus der verifizierten historischen Referenz. Die Entwicklungsfälle ergaben maximal 21/40 Erfolge bei Seed 44, drei schwere Kontakte traten in dessen Fehlfahrten auf. Das Screening startete auf `160db2c` mit S01-42. Die finale Validierung ist offen. [Baselines](../intelligence-validation/evidence/baselines.json) · [Entwicklungsfälle](../intelligence-validation/evidence/baseline-development.json)

Auf `4b01fac` wurden die Worker-Messung und das CPU-Profil in einer isolierten Prüfdatenbank je zweimal aus den ursprünglichen Messbelegen gelesen. Beide Ausgabedateien stimmten bytegenau mit den archivierten Berichten überein. Die Wiederverwendung verbrauchte null zusätzliche Fahrzeugticks. Der Regressionstest erzeugte außerdem vier neue Panels in einem temporären Verzeichnis, prüfte denselben Freeze beim zweiten Aufruf und erkannte eine beschädigte Entwicklungsdatei. Alle 247 Tests und die CI bestanden. [CI](https://github.com/Andreas-Hartweger/ARENA/actions/runs/46095208324) · [Regressionstest](../../scripts/research/check-evidence.mjs)

Am 28.11.2026 um 11:09 Uhr MEZ hat das Ledger den ersten 12-Stunden-Bericht versiegelt. 35 Varianten waren auf beiden Seeds abgeschlossen. Die Rechnung stimmte mit den ersten 1.324.636 Ereignissen und der unabhängigen Dateikopie auf diesem Rechner überein. [Maschinenlesbarer Stundenbericht](../intelligence-validation/evidence/budget-12h.json)

Die Auswahl für die Bestätigung ließ sich in einer isolierten Prüfdatenbank mit den 97 Entwicklungsdateien und ausschließlich dem Entwicklungs-Panel bytegleich rekonstruieren. Eine nachträglich geänderte Genomzuordnung in einer Kopie führte zum Abbruch der Auswertung. Der Abgleich benötigte null neue Fahrzeugticks. Der erste Bestätigungslauf startete mit der Referenz auf Seed 101. [Auswahlnachweis](../intelligence-validation/evidence/selection-confirmation.json)

Die ersten neun Bestätigungsläufe umfassen 230.400 Trainingsepisoden und 449.945.100 Fahrzeugticks. Alle neun Rohdaten- und Auditpakete wurden in der separaten Kopie per SHA-256 abgeglichen. S17 erreichte auf zwei Seeds mehr gültige Ziele als die Referenz, S21 auf einem Seed. Das Ledger verbuchte bis zum Abschluss von C03-103 insgesamt 1.064.448 neue Trainingsepisoden und 2.154.676.351 Fahrzeugticks. [Messwerte je Seed](../intelligence-validation/RESEARCH_EXECUTION.md)

Am 28.11.2026 um 23:09 Uhr MEZ waren alle 94 Screeningläufe und zwölf Bestätigungsläufe abgeschlossen. Die gebuchten 1.154.304 neuen Trainingsepisoden stimmten mit den gespeicherten ganzen Generationen überein. Der Prüfsummenvergleich umfasste den Originalbericht und die separate lokale Kopie. [24-Stunden-Abrechnung](../intelligence-validation/evidence/budget-24h.json)

Alle 18 Bestätigungen sind mit je 25.600 Episoden abgeschlossen. Der Abgleich der 18 Entwicklungsdateien über je 40 Fälle reproduzierte die Auswahl von S17 und S23. S01 erreichte auf Seed 102 seine erste gültige Runde jenseits des Screeningbudgets. Die vier Langzeitplätze verwenden die neuen Seeds 201 und 202. [Auswahlnachweis](../intelligence-validation/evidence/selection-long.json)

## 02D · Kampagnenabschluss und Abnahme

Am 29.11.2026 waren alle vier Langzeitläufe, der Freeze und die 222 finalen Einzelfälle abgeschlossen. 30,122 aktive Maschinenstunden und 3.128.125.013 Fahrzeugticks wurden gebucht. Die Gesamtkopie enthielt 931 Dateien. Alle 121 terminalen Checkpoints wurden wiederhergestellt. 247 Tests, die lokale Kalibrierung und der getrennte Rechenabgleich der Rollengates bestanden. [Abschlussbericht](../intelligence-validation/BATCH-02D_COMPLETION_REPORT.md) · [Abnahmeregister](../intelligence-validation/ACCEPTANCE_RESULTS.csv) · [Reviewpaket](../intelligence-validation/evidence/candidate-review.zip) · [PR #8](https://github.com/Andreas-Hartweger/ARENA/pull/8)

## 02D · Fachliche Abnahme und aktiver Starter

A bestätigte die Übergabe zu Commit `2ecd4dc` im Auftragschat und erteilte gesondert die Mergefreigabe nach grüner CI. B übernahm den vor dem Holdout erstplatzierten S17-42 aus dem geprüften Archiv in die Modellbibliothek. Die Browserprüfung bestätigte den Starterklon und den gespeicherten Modellnachweis nach dem Neuladen. [Abnahmeentscheidung](../intelligence-validation/evidence/acceptance-decision.json) · [Abschlussbericht](../intelligence-validation/BATCH-02D_COMPLETION_REPORT.md) · [PR #8](https://github.com/Andreas-Hartweger/ARENA/pull/8)

## 29.11.2026 · 03A · PRE-A01

Auf dem tatsächlichen 02D-Merge wurden die 158 Pflichtbelege zugeordnet und die von A getrennt dokumentierten technischen und Modellentscheidungen überprüft. Lokale Baseline mit 247 bestandenen Tests, erfolgreichem Build und identischer Kalibrierung. 03A-Paket archiviert und mit Manifest, separatem Prompt und Masterplan verglichen. Die 02C-Dauerprüfung ist für QA-A03 vorgemerkt. Nächste Aufgabe ist RA-001. [Messwerte, Git-Stände und lokale Prüfprotokolle](../racing-game-modes/PRE-A01.md)

## 29.11.2026 · Prüfstand 03A

RA-001 ist lokal geprüft. Der Planabgleich ergab 24 Pakete, 192 Entscheidungen und 226 Prüfpunkte. 11 Tests zu Referenzvertrag, Modellfreigabe und Speicherung bestanden. [Integrationsplan](../racing-game-modes/INTEGRATION.md) · [Compute-Plan](../racing-game-modes/PRE-A01.md) **RA-002 · Gemeinsame Welt und Kontakte** ist der nächste Arbeitsschritt.

## 29.11.2026 · Prüfstand 03A

RA-002/003 sind lokal geprüft. 58 Kurztests bestanden, einschließlich des Vergleichs zum fein aufgelösten Kontaktverlauf. Die Grid-Geometrie ist für 1/2/4/8/16 geprüft. Rechenleistung und Modellreife sind offen. Forschungsbudget vollständig verfügbar. [Nachweise](../racing-game-modes/WORLD_AND_GRID.md) **RA-004 · Rennsitzung und Ziele** ist der aktuelle Arbeitsschritt.

## 29.11.2026 · Prüfstand 03A

Die Rennsitzung, Zeitnahme, Regeln und D13-Transaktion sind lokal integriert. Der Gesamtcheck mit 274 Tests und ein echter Chromium-Speicherversuch bestanden. Der Solo-Starter reproduziert 59,664695489336495 s bis zum Ziel. Resultat-Dashboard, Spielstatistik und die Nachprüfung des weiterfahrenden Finishers bleiben im Prüfregister offen. Forschungsausgaben bisher null. [Sitzungsnachweise](../racing-game-modes/SESSION_AND_RESULTS.md) **AI-001 · Szenarien und eingefrorene Gegner** ist der aktuelle Arbeitsschritt.

## 29.11.2026 · Prüfstand 03A

Der Mehrfahrzeug-Evaluator und sein Wiederanlauf sind geprüft. Zwei reale Vergleichsläufe im technischen Testledger ergeben mit einem verlorenen Worker-Auftrag 6370 Fahrzeugticks in 49 fokalen Ausführungen. Im Rennmodus fährt der Finisher nach seiner Wertung weiter. Die Numerikfrage DR-03A-001 betrifft AC-A205. Szenarien, Moduseinstiege und technische Nachweise bleiben in Arbeit. Forschungsausgaben null. [Prüffälle](../racing-game-modes/COMPETITIVE_EVALUATION.md) **AI-001 · Szenariobelege und Commitments**

## 29.11.2026 · Prüfstand 03A

A delegierte DR-03A-001. B bestätigte die ausgeschriebene Formel und die Untergrenze bei voller Anfahrt. AC-A205 ist durch die Grenztests belegt. Der Gesamtcheck auf `97e8662` bestand mit 280 Tests. Die physische Machbarkeit der Szenarien und die disjunkten Panels sind der nächste Arbeitsstand. Forschungsausgaben null. [Entscheidung](DECISION_REQUESTS.md) **AI-001 · Szenarien und Commitments**

## 29.11.2026 · Prüfstand 03A

Sechs eingefrorene Trainingsfälle sind mit tatsächlicher Physik und Originalgegnern lösbar. Die Forschungsdiagnostik erfasst Überholungen mit geometrischem Nachweis, der Gesamtcheck bestand mit 281 Tests. Der bisherige Forschungsaufwand beträgt 7,785 s und 100.800 Fahrzeugticks, null reguläre Episoden. Offene Prüfpunkte und die unabhängige Wiedervorlage bleiben erhalten. [Szenarien und Messdaten](../racing-game-modes/SCENARIO_PANELS.md) **QA-A01 · Messung am gemeinsamen Kern**

## 29.11.2026 · Prüfstand 03A

72 Entwicklungsfälle mit 12/24, 8/24 und 1/24 gültigen Zielen. Kein Rennfahrer qualifiziert. 1.656.000 Fahrzeugticks kumuliert, 0 Trainingsepisoden, Abschlussfeld versiegelt. [Vergleich und Ledger](../racing-game-modes/R0.md) **R0 abgeschlossen · GM-001/GM-002 in Umsetzung.**

## 29.11.2026 · Prüfstand 03A

Chromium-Funktionsprüfung mit echten Bedienaktionen und D13-Daten. Freie Fahrt und Übungswiederholung geprüft, pausiertes Training gegen Rennstart geschützt. In den Forschungsfeldern erreichten 2/2, 3/4 und 0/8 das Ziel. R0 und die unveränderte Finalreserve sind dokumentiert. [Spielmodi](../racing-game-modes/DRIVING_MODES.md) **GM-003 · Zeitfahren, Bestzeiten und Ghosts.**

## 29.11.2026 · Prüfstand 03A

Zeitfahr-Ghost und Bestzeit auf sauberem Stand c6de8a1 mit Chromium geprüft. 1718 Datensätze, 57,2112652448 s gültige Runde, zeitgleiches Rematch behielt den ursprünglichen Bestzeitbeleg. [Zeitfahren und D13](../racing-game-modes/TIME_TRIAL.md) **GM-004 bis GM-007 · Vergleichsrennen, Presets und Ziele.**

## 29.11.2026 · Prüfstand 03A

Seriencursor, Vorlagen und Herausforderungen lokal umgesetzt. 290 Tests und Produktionsbuild bestanden. Der Quotenfehler im dritten Serienlauf erhielt beide Vorgänger. Die nächste Compute-Entscheidung folgt dem gemessenen Worker-Vergleich, das Modellgate ist offen. [Spielmodus-Nachweise](../racing-game-modes/COMPETITION_MODES.md) **QA-A01 · Worker-Vergleich und Vorbereitung der Rennforschung.**

## 29.11.2026 · Prüfstand 03A

Der Vergleich auf 5501e9e lieferte identische Resultate mit 1/4/8 Workern, Median 4566/13364/15626 Fahrzeug-Ticks/s. Verbraucht sind 705.033 ms, 5.803.200 Ticks und null reguläre Episoden. R0 bleibt bei maximal 12/24 Entwicklungsfällen. Der Abendrunner wird vorbereitet. Das unabhängige Review meldete sieben Befunde zu lokalen Bestzeiten, Vorlagen, Eingabe, Rennsetup, Unterbrechung und Tempo. Nachweise und offene Prüfungen unter docs/racing-game-modes/. **QA-A01 gemessen, Forschungszuteilung vor R1 festgelegt.**

## 29.11.2026 · Prüfstand 03A

Sieben Vierer-Zeitrennen liefen 1274,570 s aktiv, mit 21 Zielankünften und sieben DNF. Die Wiederherstellung auf einer Ledgerkopie bestand. Weitere 594 ms entfielen auf die D14-Panelvorbereitung. Im Forschungskonto stehen 705.627 ms, 5.803.200 Fahrzeugticks und null reguläre Trainingsepisoden. Die unabhängigen Renn- und Solofinalfälle sind versiegelt. Die Browserprüfung der Moduswechsel und die getrennten zweistündigen Headless-Nachweise werden fortgeführt. **Sichtbarer Dauertest abgeschlossen. AI-003 für den Abend vorbereitet.**

## 29.11.2026 · Prüfstand 03A

Der Node-Rennpfad reproduzierte G31/49 und G99/65 exakt. Unter Chromium betrug die G31-Abweichung vom historischen Node-Lauf 26,79 ns, im selben Browser waren Solo- und Rennzeiten identisch. Der Starter gewann im Tastatur-Fehlerfall, der Spieler erhielt DNF. Die native Acht-Wagen-Prüfung erreichte dreimal 100 Bilder/s und exakt Echtzeit. Die letzte Kernmessung war langsamer als die Vormittagsreferenz. Ein gepaarter Quellenvergleich und die Endprüfung laufen weiter. Die Wiederanlauffehler im Forscher und die Panel-Retry-Grenze sind korrigiert. Vor regulärem Nachttraining beträgt das gewöhnliche Restbudget 234.196.800 Fahrzeugticks und 33.854.373 ms. [Modusmatrix](../racing-game-modes/MODE_ACCEPTANCE.md) · [Nachtlauf](../racing-game-modes/NIGHT_RUN.md) **QA-A02 mit sieben Moduseinstiegen geprüft. Die Nachtzuteilung für AI-003 und QA-A03 ist vorbereitet.**

## 29.11.2026 · Prüfstand 03A

Auf 0cde81a bestanden 300 Tests, Kalibrierung, Build und Planprüfung. Der echte D12-Browserneustart stellte G12 mit Population und G13 mit Champion wieder her. Zwei Vierer-Rennen ergaben bei verschiedenen Tempi denselben Ereignishash. Der unabhängige Prüfer bestätigte die Abrechnung vor und nach Übergabe eines Panelauftrags. Der Nacht-Supervisor wartet als PID 46048. Das Forschungskonto führt unverändert 5.803.200 Ticks, 705.627 ms, null reguläre Episoden und null offene Reservierungen. [Prüfung](../racing-game-modes/SCOPE_AND_REGRESSIONS.md) · [Laufplan und Belege](../racing-game-modes/NIGHT_RUN.md) **AI-003 ist für 17:00 MEZ auf Benjamins-Yoga eingereiht. QA-A03 bereitet die erneute sichtbare Messung vor.**

## 29.11.2026 · Prüfstand 03A

Die gepaarten Kernmessungen ergaben für die aktuelle Version bei 15 Bedingungen maximal 3,5 % Rückgang. Das native Viererfeld läuft seit 13:06 MEZ. Der Ghost-Korrekturtest und zwei bestehende Ghost-Prüfungen bestanden. Die erste Nacht-Einreihung wurde im Wartezustand zurückgenommen. Nach den übrigen Reviewbefunden bekommt die Forschung vor 17:00 MEZ die korrigierte Quellbindung. Null reguläre Episoden und unveränderter gewöhnlicher Rest von 234.196.800 Ticks. [Kernvergleich](../racing-game-modes/CORE_PERFORMANCE.md) · [Reviewkorrektur](../racing-game-modes/TIME_TRIAL.md) · [Laufjournal](../racing-game-modes/NIGHT_RUN.md) **QA-A03 läuft sichtbar auf 0cde81a. Der im Review gefundene Fehler der Ghost-Deltazeit ist auf 2ca82eb korrigiert.**

## 29.11.2026 · Prüfstand 03A

Der vollständige lokale Check bestand mit 301 Tests. Der Browser bestätigte die gespeicherte Versions- und Gegnerangabe. Das unabhängige Nachreview schloss Ghost- und Serienbefund. Der erste neue sichtbare Lauf wurde nach 452 s beobachteter Aktivität abgebrochen. Der neue Vierer-Prüfer mit temporärer Displayanforderung hat PID 53332. Der Nacht-Supervisor 46684 wartet auf 17:00 MEZ. Seit den 5.803.200 Forschungsticks und 705.627 ms der Vorbereitung gab es keinen regulären Dispatch. [Abnahmebelege](../racing-game-modes/MODE_ACCEPTANCE.md) · [Sichtbare Prüfung](../racing-game-modes/VISIBLE_QA.md) · [Laufjournal](../racing-game-modes/NIGHT_RUN.md) **QA-A03 auf ff04c44 und Nacht-Einreihung v2 sind aktiv.**

## 29.11.2026 · Prüfstand 03A

Der lokale Supervisor 49964 fährt R1-301 mit acht Workern auf Benjamins-Yoga. Um 13:39:56 waren zwei vollständige Generationen, 256 reguläre Bewertungen und 5.529.600 Trainingsticks publiziert. Letzter Checkpoint zu diesem Zeitpunkt `checkpoint:78a3168a-3ffc-4c8d-bba4-8256f7f51da5`, SHA-256 des Generationsblocks beginnt mit `f30115c4ed37`. Die Endreserve ist unberührt. Der sichtbare Endlauf ist nach 495,040 aktiven Sekunden mit zwei gespeicherten Rennen abgebrochen. AC-A222 ist für den aktuellen Stand wieder offen. [Forschung und Ressourcen](../racing-game-modes/NIGHT_RUN.md) · [Sichtbare Prüfung](../racing-game-modes/VISIBLE_QA.md) **AI-003 läuft seit 13:37 MEZ.**

## 29.11.2026 · Prüfstand 03A

R1-301 veröffentlichte 13 Generationen, 1664 Bewertungen und 35.942.400 Trainingsticks mit 35.485 Fahrzeugticks/s. Auf den gebundenen Entwicklungsfällen erzielte sein Champion einen Erfolg von 24 und 15 schwere Kontaktfälle. S17-42 hatte zwölf Erfolge und einen schweren Fall. Die neue D12-Prüfung startete um 13:50:19 MEZ. Die GPU-Nachrechnung vergleicht die 64 Kandidaten der letzten abgeschlossenen R1-301-Generation mit den Originaldaten. Der sichtbare Lauf belegt das zweite Bildschirmfenster ab 14:02. [Fahrvergleich, Budget und Checkpoint](../racing-game-modes/RESEARCH_RESULTS.md) · [GPU und CPU](../racing-game-modes/CORE_PERFORMANCE.md) · [Sichtbare Prüfung](../racing-game-modes/VISIBLE_QA.md) **R1-301 abgeschlossen. R1-302, GPU-Abgleich und D12 laufen.**

## 29.11.2026 · Prüfstand 03A

Beide D10-Champions erreichten auf den 24 Entwicklungsfällen je einen Erfolg und null saubere Erfolge. Seed 301 hatte 15 schwere Fälle, Seed 302 acht. S17-42 bleibt auf denselben Fällen bei zwölf Erfolgen, zehn sauberen Erfolgen und einem schweren Fall. Beide Läufe publizierten 13 Generationen, zusammen 3328 reguläre Auswertungen und 71.884.800 Trainingsticks. Nach dem zweiten Panel sind gewöhnlich 161.275.200 Ticks und 20.672 Auswertungen frei. Letzter Terminalcheckpoint `checkpoint:d53b322e-c0bf-4d0f-8a3f-2f48a9380324`. R2-301 verwendet race-v1 auf derselben Szenariopaarung. [Zeit, Kosten und Prüfsummen](../racing-game-modes/RESEARCH_RESULTS.md) · [Dauertests](../racing-game-modes/NIGHT_RUN.md) **Das R1-Seedpaar ist abgeschlossen. R2-301 läuft.**

## 29.11.2026 · Prüfstand 03A

Die sichtbare Endprüfung endete um 14:24:06 MEZ mit 1274,460 aktiven Sekunden, sieben vollständigen Viererrennen, 305.592 Fahrzeugticks und null Browserfehlern. Die gespeicherten Bestände blieben nach jeder Bereinigung bei 14 Objekten und 207.764 Bytes. Das D10-Seedpaar ist mit je 1/24 Entwicklungserfolgen abgeschlossen. Der unabhängige Prüfer bestätigte die gemessenen FP64-Ausgaben und die Herkunft des separaten Populationsbelegs ist im Register präzisiert. [Sichtbarer Endlauf](../racing-game-modes/VISIBLE_QA.md) · [Rennforschung](../racing-game-modes/RESEARCH_RESULTS.md) · [GPU-Prüfung](../racing-game-modes/CORE_PERFORMANCE.md) **AC-A222 ist für den aktuellen Rennpfad belegt. R2-301 läuft.**

## 29.11.2026 · Prüfstand 03A

R2-301 fuhr 13 vollständige Generationen, 1664 Bewertungen und 35.942.400 Fahrzeugticks in 27,89 Minuten Generationszeit. Die Anfangspopulation war identisch mit R1-301. Bei 47 von 64 Slots wich die erste Trainingsbewertung ab. In der letzten Generation stimmten vier Slotgenome überein, darunter der ausgewählte Champion. Sein belegter Entwicklungsstand beträgt 1/24 Erfolge und 15 schwere Kontaktfälle gegenüber 12/24 und einem schweren Fall bei S17-42. Der unabhängige Prüfer hat die Korrekturen zur GPU-Verbrauchsbuchung und Quellherkunft auf a9d13c2 bestätigt. [Entwicklungsergebnisse](../racing-game-modes/RESEARCH_RESULTS.md) · [Technischer GPU-Vergleich](../racing-game-modes/CORE_PERFORMANCE.md) **R2-301 ist auswertbar. R2-302 läuft seit 14:49 MEZ.**

## 29.11.2026 · Prüfstand 03A

Seit 15:03:44 MEZ läuft der Vierer-Dauertest auf zwei zugeteilten logischen CPUs. Die erste vollständige Sitzung ergibt 50,386 s aktive Zeit. Der unabhängige Prüfer hat alle 128 GPU-gesteuerten Rennergebnisse bestätigt. Auf 280bca9 sind alle 301 Tests, der Build, die Kalibrierung und die Planprüfung bestanden. Der aktuelle Forschungsstand bleibt R2-301 mit demselben Entwicklungsgenom wie R1-301. [Laufplanung](../racing-game-modes/NIGHT_RUN.md) · [Forschung](../racing-game-modes/RESEARCH_RESULTS.md) · [Gesamtprüfung](../racing-game-modes/SCOPE_AND_REGRESSIONS.md) **R2-302, D12 und der Headless-Rennpfad laufen.**

## 29.11.2026 · Prüfstand 03A

Bei Seed 302 erreichte die Rennfitness 11/24 Erfolge (8 im Duell, 3 im Viererfeld), acht kontaktfreie Erfolge und zwei schwere Kontaktfälle. D10 erreichte mit demselben Startseed 1/24 und acht schwere Fälle. Gegenüber S17-42 mit 12/24 gelangen dem neuen Champion zwei zusätzliche Bedingungen, bei drei verlorenen. Auf den neun gemeinsam geschafften Fällen lag seine gepaarte Medianrunde 17,690 s höher. R2-302 verbrauchte 35.942.400 Trainingsticks. Am Abschluss waren gewöhnlich 88.872.000 Ticks frei. D12- und Headless-Dauertest laufen. [Verbrauch und Paarvergleich](../racing-game-modes/RESEARCH_RESULTS.md) · [Dauertests](../racing-game-modes/NIGHT_RUN.md) **R1 und R2 sind vollständig. Das Curriculum R3-301 läuft seit 15:17 MEZ.**

## 29.11.2026 · Prüfstand 03A

R3-301 schaffte 9/24 Entwicklungsaufgaben mit einem kontaktfreien Duellsieg und sechs schweren Kontaktfällen. Bei G4, G8 und G12 wurden je 64 Genomhashes und alle 128 frischen Episoden am neuen Vertrag geprüft. Die vollständige Nachrechnung bindet 1664 Episoden an die vier Stufen. Nach diesem Lauf waren gewöhnlich 63.470.400 Ticks verfügbar. [Curriculum und Abnahme](../racing-game-modes/SCENARIO_PANELS.md) · [Ergebnisse und Verbrauch](../racing-game-modes/RESEARCH_RESULTS.md) **Die drei tatsächlichen Curriculumwechsel von R3-301 sind belegt. R3-302 läuft seit 15:30 MEZ.**

## 29.11.2026 · Prüfstand 03A

Der zweite Curriculumfahrer erreichte 10/24 Erfolge und einen gezählten Überholvorgang. Im betreffenden Viererfeld kam es zugleich zu einem schweren Kontakt. Die sechs Primärläufe umfassen 78 vollständige Generationen, 9984 fokale Auswertungen und 193.536.000 Trainingsticks. Das Ledger ließ vier Replikationen mit je drei ganzen Generationen zu. R4-A-401 begann um 15:43:52 MEZ. [Forschung](../racing-game-modes/RESEARCH_RESULTS.md) · [Gebundener R4-Plan](../racing-game-modes/RESEARCH_ALLOCATION.md) **Alle sechs Primärläufe sind abgeschlossen. R4 repliziert R3 und R2 auf den neuen Seeds 401 und 402.**

## 29.11.2026 · Prüfstand 03A

Die erste Curriculumreplikation fuhr 384 fokale Trainingsaufgaben in drei vollständigen Generationen der ersten Stufe. Auf den 24 Entwicklungskonstellationen erreichte der Fahrer 11 Ziele, fünf kontaktfreie Erfolge und vier regelkonform gezählte Überholungen. Zwei schwere Kontaktfälle blieben. Nach dem Panel standen 32.020.800 gewöhnliche Fahrzeugticks zur Verfügung. [R4-Ergebnisse und Referenz](../racing-game-modes/RESEARCH_RESULTS.md) **R4-A-401 abgeschlossen, R4-A-402 läuft.**

## 29.11.2026 · Prüfstand 03A

Der zweite frische Seed erreichte nach drei Generationen der ersten Stufe 4/24 Entwicklungserfolge, drei kontaktfreie Erfolge und einen schweren Kontaktfall. Der erste Seed derselben Stufe erreichte 11/24 bei zwei schweren Fällen. Das gewöhnliche Konto enthielt nach acht vollständigen Läufen noch 25.972.800 Fahrzeugticks. [R4-Ergebnisse und Ressourcen](../racing-game-modes/RESEARCH_RESULTS.md) **Beide Curriculumreplikationen sind abgeschlossen. R4-B-401 misst jetzt die feste Rennfitness.**

## 29.11.2026 · Prüfstand 03A

R4-B-401 bewältigte 6/24 Entwicklungsfälle mit zwei kontaktfreien Erfolgen, acht schweren Kontaktfällen und zwei gezählten Überholvorgängen. 384 fokale Bewertungen kosteten 8.294.400 Trainingsticks. Gewöhnlich waren anschließend 17.160.000 Fahrzeugticks verfügbar. Nach dem letzten Entwicklungspanel ist genau ein fester Kandidat für R6 vorgesehen. [Ergebnisse und vollständige Kontostände](../racing-game-modes/RESEARCH_RESULTS.md) **R4-B-402 läuft als letzte reguläre Replikation.**

## 29.11.2026 · Prüfstand 03A

Auf dem einmalig geöffneten Finalfeld erreichte der eingefrorene Fahrer 13/24 Ziele, davon 10/12 im Duell und 3/12 im Viererfeld. Neun Erfolge waren kontaktfrei, vier Fälle hatten schwere Kontakte. Es wurde kein Rennmodell zertifiziert. Die Forschung kostete mit Validierung 232.171.200 Fahrzeugticks und 2 h 36 min 26,675 s. Alle 90 Generationen und der einmal geprüfte Kandidat sind archiviert. Die Dauertests und der unabhängige Abschlussabgleich laufen. [Forschungsabschluss und Modellgate](../racing-game-modes/RESEARCH_OUTCOME.md) · [Technische Prüfplanung](../racing-game-modes/NIGHT_RUN.md) **R6 abgeschlossen. S17-42 erfüllt die Soloanforderung und verfehlt die Rennfreigabe.**

## 29.11.2026 · Prüfstand 03A

Der Trainingspfad erreichte 237 vollständige Generationen und 3792 Bewertungen. Nach echtem Seitenneuladen wurden der fahrbereite G236- und der terminale G237-Checkpoint verifiziert. Die Forschungsvalidierung ist beendet. R6 verfehlte mit 13/24 und vier schweren Kontaktfällen die Rennfreigabe. Das unabhängige Forschungsabschlussreview läuft. [D12-Nachweis](../racing-game-modes/NIGHT_RUN.md) · [Modellgate](../racing-game-modes/RESEARCH_OUTCOME.md) **D12-Dauertest nach 7218,305 beobachteten aktiven Sekunden bestanden. Der Headless-Renndauertest läuft weiter.**

## 29.11.2026 · Prüfstand 03A

Der Prüfer bestätigte alle 90 Generationsblöcke, 11.520 reservierten Trainingsaufträge, 17 exportierten Modelldateien, 13 Entwicklungsrangplätze und die einmalige R6-Auswertung. Die Entscheidung zur Rennreife bleibt negativ. D12 hat seine zweistündige aktive Laufzeit und den echten Wiederanlauf belegt. [Unabhängiges Forschungsreview](../racing-game-modes/RESEARCH_OUTCOME.md) · [Dauerprüfungen](../racing-game-modes/NIGHT_RUN.md) **Unabhängiges Forschungsreview abgeschlossen. Der technische Headless-Dauertest läuft.**

## 29.11.2026 · Prüfstand 03A

Der Headless-Endbeleg umfasst 163 vollständige Viererrennen, 7240,243 s aktive Rennrechnung, 7.115.928 Fahrzeugticks und null Browserfehler. Das Register führt 221 belegte und vier bedingte Punkte. AC-A226 ist offen. Die Forschung und ihr unabhängiges Review sind abgeschlossen, die Rennfreigabe wurde mit 13/24 verfehlt. [Technischer Bericht und Modellreife](../racing-game-modes/BATCH-03A_COMPLETION_REPORT.md) · [Register](../racing-game-modes/ACCEPTANCE_RESULTS.csv) **Alle drei lokalen Dauerprüfungen sind abgeschlossen. REL-A01 wartet auf die tatsächliche 03A-PR-CI.**

## 29.11.2026 · Prüfstand 03A

Die frische Installation auf `f0f7cc7a` bestand alle 301 Tests, den Build, die Kalibrierung und die Planprüfung. Das unabhängige Endreview bestätigte die drei Dauernachweise und den Prozessübergang. Das Register führt 221 belegte und vier bedingt dokumentierte Punkte. S17-42 verfehlte mit 13/24 Finalfällen die Rennfreigabe. [Abschlussbericht und Lieferindex](../racing-game-modes/BATCH-03A_COMPLETION_REPORT.md) **03A ist lokal geprüft. Einziger offener technischer Pflichtpunkt ist die tatsächliche PR-CI (AC-A226).**

## 29.11.2026 · Prüfstand 03A

Die GitHub-CI auf `338b9f3` bestand `npm ci` und `npm run check`. AC-A226 ist belegt. Das Register schließt mit 222 belegten und vier bedingt dokumentierten Punkten. S17-42 verfehlte im Finale mit 13/24 die Rennfreigabe. 03B setzt die gesonderte bedingte Merge-Freigabe und einen eigenen Hauptchat voraus. [PR #9](https://github.com/Andreas-Hartweger/ARENA/pull/9) · [CI](https://github.com/Andreas-Hartweger/ARENA/actions/runs/46286763886) · [Abschlussbericht](../racing-game-modes/BATCH-03A_COMPLETION_REPORT.md) **03A ist technisch abgenommen. PR #9 ist offen und liegt A zur Mergeentscheidung vor.**

## 06.12.2026 · 03B-Vorprüfung

- Das v0.13-ZIP hat SHA-256 `c285757a62d3b9a957249684d1d3d1c5233ac633527a5fa82a6908f6422dcb57`. Der ZIP-Integritätstest und alle 29 Manifestprüfsummen stimmen. Separater Prompt und Masterplan sind bytegleich mit ihren ZIP-Einträgen. Der Masterplan und die CSV-Register führen 141 Entscheidungen, 23 Arbeitspakete und 195 Prüfpunkte. Das 03A-Originalarchiv, sein separater Prompt und der Masterplan stimmen mit `ORIGINALS_SHA256.txt` überein. Alle 23 archivierten 03A-Nutzdateien stimmen mit ihrem Manifest überein.
- 03A führt alle 226 geplanten Prüfpunkte mit unveränderten Sollbedingungen, davon 222 belegt und vier bedingt dokumentiert. Die Dauerbelege umfassen 1.274,460 s sichtbaren Rennbetrieb, 7.240,243 s aktiven Headless-Rennbetrieb und 7.218,305 s im separaten Trainingspfad mit Wiederanlauf. S17-42 verfehlte mit 13/24 Fällen die Rennfreigabe. [Technische Abnahme und Modellreife](../racing-game-modes/BATCH-03A_COMPLETION_REPORT.md)
- Der separate technische Prüfer bestätigte `0f55d79799b3b3687da723fb0b58cc1fa1dbec4a` im Nachreview. Die Änderung gegenüber `338b9f3` betrifft sieben Beleg- und Übergabedateien. Der ausdrücklich beauftragte Merge `07f20ce74e2f92d70772fa84b6c82a87680c3e5f` hat denselben Git-Baum wie der PR-Head. Beide CI-Läufe sind grün. Das GitHub-Reviewregister ist leer. Ein separater Nachweis für die Bewertung durch A gemäß v0.13 ist in den geprüften Quellen bislang offen. [PR #9](https://github.com/Andreas-Hartweger/ARENA/pull/9) · [PR-CI](https://github.com/Andreas-Hartweger/ARENA/actions/runs/46287006877) · [Main-CI](https://github.com/Andreas-Hartweger/ARENA/actions/runs/46294256009)
- Der API-Vergleich mit dem 02D-Merge `80f96c24` identifiziert die gemeinsame Rennwelt, `RaceSession`, Rennverträge, Ergebnisablage und Ghosts sowie die Anpassungen an Workerpool, Rundenfortschritt und Episodenauswertung. Offen sind der vollständige Vertragsabgleich und die lokale Baseline mit `npm ci`, `npm run check` und `npm run calibrate` für `PRE-03B01`. Die Prozessabfrage zeigte zum Prüfzeitpunkt keinen erkennbaren aktiven ARENA-Runner auf diesem Rechner. 03B hat noch keinen Trainingscheckpoint und keinen Forschungsbudgetverbrauch.

### Abschluss PRE-03B01

A bestätigte im 03B-Hauptchat den Abschluss der Bewertung für den nachgeprüften PR-Head `0f55d797`. Die lokale Baseline auf dem Merge `07f20ce` bestand `npm ci`, `npm run check` mit 301 Tests und `npm run calibrate` mit beiden historischen Referenzen. Der API-Abgleich und der vollständige Quell-Diff zwischen 02D und 03A sind archiviert. Der Audit meldete einen kritischen und einen niedrigen Befund in Entwicklungsabhängigkeiten. Die Prüfung ohne Entwicklungsabhängigkeiten meldete null Befunde. Der lokale 03B-Branch ist eingerichtet, der nächste eingereihte Schritt ist ORG-B01. [Prüfbericht und Archiv](../profiles-tracks/PRE-03B01.md)

### ORG-B01 · Runner und Ressourcen

Der isolierte Windows-Supervisor überstand das Ende seines Startprozesses. Der seriengleiche Wiederanlauftest prüfte sechs dauerhafte Generationsbelege. Der vollständige Benchmark lieferte 18 gleichwertige Durchläufe. Der Temperaturkanal von Windows blieb unbrauchbar. TR-09 bis TR-16 sind dokumentiert, das Abnahmeregister führt alle 195 geplanten Prüfungen. [Organisation und Messwerte](../profiles-tracks/ORG-B01.md) · [Abnahmeregister](../profiles-tracks/ACCEPTANCE_RESULTS.csv)

### Profile und Streckenkandidaten

Die getrennten Spieler- und Geräteeinstellungen, der unveränderliche Sitzungsbesitzer, atomare Rennspeicherung und die additive Altbestandmigration sind als technische Grundlagen implementiert. Die Registry kompiliert Academy unverändert und je einen Kandidaten für Velocity und Apex. Ein technischer Testfahrer absolvierte auf beiden Kandidaten gültige Runden ohne Kontakte. 312 Tests und Produktionsbuild bestanden. [Entwicklungscheckpoint](../profiles-tracks/FOUNDATION_CHECKPOINT.md)

## 08.12.2026 · Profilintegration und unabhängige Streckenprüfung

Der Datencenter-Browserlauf auf zwei getrennten Origins belegt Profilwechsel, Fahrzeiterfassung, isolierte Historie und Wiederherstellung. Der Validator ist an A übergeben. Vollständige Prüfungen und noch offene Pflichtpunkte stehen im Register. [Profilprüfungen](../profiles-tracks/PROFILE_CHECKPOINT.md) · [H1/H2-Übergabe](../profiles-tracks/HOLDOUT_HANDOVER.md)

Der anschließende lokale Stand besteht `npm run check` mit 332 Tests in 55 Dateien und Produktionsbuild. `npm run calibrate` reproduziert PRE-03B01 einschließlich 229 Beschleunigungs- und 137 Bremsticks. Die separaten Streckenversuche belegen acht Anfahrten je Strecke, Bremsung vor der ersten Kurve und ein kontaktfreies Überholmanöver. Die zwei Sicherheitsstopps auf Velocity sind als offene technische Prüfung dokumentiert. [Streckenversuche](../profiles-tracks/FOUNDATION_CHECKPOINT.md) · [Profilprüfungen](../profiles-tracks/PROFILE_CHECKPOINT.md)
