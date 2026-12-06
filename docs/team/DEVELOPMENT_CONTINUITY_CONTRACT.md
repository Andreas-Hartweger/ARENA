# Kontinuität bei Entwicklung und Training

- **TR-01** A entscheidet über Änderungen bestätigter Funktionen, mathematischer Verträge und Abnahmepunkte. Technische Optimierungen brauchen einen Vergleich mit der Referenz.
- **TR-02** Der freigegebene Hauptauftrag und der dokumentierte Arbeitsstand gelten während zusätzlicher Erklärungen, Vorführungen und Testfahrten weiter.
- **TR-03** Nebenaufgaben verwenden lesende Snapshots, kopierte Modelle, eigene Prozesse und getrennte Speicherorte.
- **TR-04** Vor riskanten Eingriffen den letzten verifizierten Stand sichern. Laufende Trainings und fremde Prozesse schützen. Den tatsächlich vorhandenen Speicherstand dokumentieren.
- **TR-05** Der Hauptauftrag hat Vorrang bei CPU und RAM. Nebenaufgaben erhalten ein begrenztes Budget oder warten auf eine sichere Grenze.
- **TR-06** Nach einer Nebenaufgabe am dokumentierten Arbeitspaket fortsetzen. Befehle, Ergebnisse und bestätigte Generation festhalten.
- **TR-07** Fehler beheben oder mit Belegen melden. Abnahmebedingungen erhalten und das unabhängige Review gesondert ausweisen.
- **TR-08** Erfordert ein Konflikt eine Produktentscheidung, ID, Reproduktion, Ursache, Optionen, Empfehlung, Auswirkung und Commit in den Decision Requests dokumentieren. Unabhängige freigegebene Arbeit fortsetzen. Bei ernstem Fehler den betroffenen Vorgang sicher anhalten.

[Bestätigter Originalvertrag](../training-management/specification/DEVELOPMENT_CONTINUITY_CONTRACT.md)

## Teststrategie für Batch 02C

Während der Entwicklung prüfen kurze Funktionsfälle gezielt den geänderten Pfad und seine Grenzen. Für die Endabnahme werden vorhandene Belege anhand von Quellstand, Laufvertrag, Arbeitsmenge, Runtime und Änderungen seit der Messung zugeordnet. Ein reiner Dokumentations- oder Auswertungswechsel erfordert keine neue Simulation. Berühren Änderungen Physik, Seedfolge, Worker-Zuteilung, Persistenz oder Ressourcenverhalten, wird der davon betroffene Beleg erneut geprüft.

Für einen freigegebenen zweistündigen Headless-Abnahmelauf genügt ein vollständiger Lauf am geprüften Stand. Eine Wiederholung braucht eine Änderung, die den bisherigen Nachweis entwertet. Währenddessen können unabhängige Reviews, Dokumentation und ressourcenschonende Prüfungen weiterlaufen. Für 02C hat A den Headless-Prüfpunkt nach Abbruch geschlossen. [Decision Request und Ergebnis](DECISION_REQUESTS.md)

## Bedingter Übergang von 02C zu 02D

A hat mit v0.11 den Merge des Vorgängerbatches bedingt freigegeben. B prüft den freigegebenen Codestand, sämtliche Pflichtnachweise und die unabhängige Bewertung durch A/B. Sobald diese Bedingungen erfüllt sind, gilt die erteilte Mergefreigabe. Der Folgebranch beginnt auf dem geprüften Mergecommit mit grüner Main-CI. Forschungsarbeit und ihre Verbrauchszähler beginnen erst im freigegebenen Kampagnenkontext. [PRE-D01](../intelligence-validation/PRE-D01.md)

## Compute- und Nachtlaufplanung

Vor einem neuen Langlauf dokumentiert B im Repository den Zweck, die offene Prüf- oder Forschungsfrage, den Quellstand und die vorhandenen Belege. Die Laufzeitspanne ergibt sich aus der vorgesehenen Arbeitsmenge und dem gemessenen Durchsatz auf dem freigegebenen Rechner. Feldgröße, Workerzahl, aktive Maschinenzeit, Ein-/Ausgabe und bekannte Unsicherheiten gehören zur Schätzung. Ein langsamerer Lauf verbraucht weiterhin nur das für den Batch genehmigte Budget.

- Tagsüber haben Implementierung, kurze Tests, Reviews, Auswertung und unabhängige Entwicklung Vorrang. Läufe über etwa eine Stunde bevorzugt abends, mehrstündige Läufe bevorzugt nachts oder in einem anderen geeigneten unbeaufsichtigten Zeitfenster ausführen. Bereits laufende sinnvolle Experimente behalten ihren Ressourcenanteil.
- Lange Trainings und Headless-Prüfungen nach Möglichkeit als eigenständige lokale Runner auf einem für den Lauf freigegebenen Rechner ausführen. Vor dem Start Quellstand, Lauf-ID, Datenverzeichnis, statische CPU-/RAM-Zuteilung, Budgetrest und Logpfad vermerken. Bei der Einrichtung des Runners mit einem kurzen isolierten Lauf prüfen, ob er nach dem Ende des Codex-Chats weiterläuft. Budget für parallele Prozesse aus derselben Zuteilung reservieren.
- Für Stopps bevorzugt eine vollständig berechnete und dauerhaft veröffentlichte Generation verwenden. Checkpoint-ID, Generation, Hash, Ledgerstand und Ablage im Repository protokollieren. Den unterstützten Wiederanlauf an einer isolierten Kopie prüfen. Vor der Fortsetzung reservierte und bereits verbuchte Arbeit abgleichen.
- Je Batch führt ein eigener Hauptchat die Warteschlange. Eine zweite Aufgabe übernimmt bei Bedarf einen klar freigegebenen, unabhängigen Umfang auf einem eigenen Worktree mit eigenen Lauf- und Ausgabepfaden. Der Hauptchat dokumentiert Zuständigkeit, Fortschritt, Checkpoints und Übergabe im Repository. Der Start eines weiteren Batches setzt sein eigenes Freigabegate voraus. Während vergleichender Benchmarks bleibt die Messmaschine frei von konkurrierenden Entwicklungs- oder Simulationslasten.
- An Generations- oder Phasengrenzen Ist-Laufzeit, Maschinenstunden, Fahrzeugticks, Auswertungen, Ressourcen, Restbudget und letzten verifizierten Checkpoint dokumentieren. Fahrfähigkeiten auf vergleichbaren Fällen gegen die bisherige Referenz ausweisen, einschließlich ausbleibender Verbesserungen. Forschung und technische Abnahmeläufe getrennt abrechnen. Entwicklungsdaten und geschützten Holdout getrennt halten.
- Vor Wiederholung eines vollständigen Langtests SHA, Pfad, Konfiguration, Rohdaten und relevante Änderungen prüfen. Den betroffenen Nachweis wiederholen, wenn er fehlt oder durch eine Änderung seine Gültigkeit verloren hat.

Die geltenden Budgetobergrenzen, Qualitätskriterien, Batch-Gates und TR-01 bis TR-08 gelten weiter. [Zeitfenster und Zahlen für 03A](../racing-game-modes/PRE-A01.md)

## 03B · Ergänzende Teamregeln

- **TR-09** B führt den Batch im Hauptchat. Höchstens zwei Codex-Aufgaben laufen gleichzeitig. Eine zweite Aufgabe braucht einen abgegrenzten, freigegebenen Umfang und eine eigene Dateiverantwortung. Ein lokaler Runner zählt als Prozess.
- **TR-10** Entwicklung, Messlast und eingefrorener Runner verwenden getrennte Worktrees, Build-Verzeichnisse, Ports und mutable Datenpfade. Kampagne, Checkpoints, DB und Logs gehören einem Writer. Auch beim Abbruch bleiben fremde Dateien erhalten.
- **TR-11** Der Runner erhält ein unveränderliches Manifest mit Commit, Lockfile-Hash und absolutem Ausgabepfad. Das Protokoll erfasst PID, Startzeit, Status, Exit und Fehler. Zustandswechsel der Forschung folgen den dauerhaften Generationsgrenzen und den vorhandenen Ledger- und Checkpoint-Verträgen. Der isolierte Wiederanlauf wird vor einem Langlauf geprüft.
- **TR-12** Die statische Zuteilung berücksichtigt alle gleichzeitigen Prozesse. D12 begrenzt Worker auf `min(16, max(1, logische CPUs − 2))` und verwalteten Speicher auf höchstens 4096 MiB je anwendbarem Vertrag. RSS wird gesondert gemessen. Nebenlast und Workerwechsel folgen dem Messbefund und sicheren Grenzen.
- **TR-13** Skripte verdichten Rohlogs zu Laufstatus, Checkpoint, Zeit, Budget und Fehlerauszügen. Die Begleitung meldet wesentliche Änderungen und Entscheidungen. Nutzungsersparnisse brauchen vergleichbare Messdaten.
- **TR-14** B besitzt die gemeinsamen Verträge und integriert geprüfte Teiländerungen in der dokumentierten Abhängigkeitsreihenfolge. Gültigkeit betroffener Nachweise wird am Integrationsstand neu bewertet.
- **TR-15** Das unabhängige A-Review kennt den konkreten Commit, die Prüfevidenz und den CI-Stand. A oder eine unabhängig beauftragte QA-Stelle verwahrt die geschützten Finaldaten.
- **TR-16** Läufe über eine Stunde bevorzugen geeignete unbeaufsichtigte Zeitfenster. Geschätzte Zeitfenster ändern weder das Forschungsbudget noch den letzten bestätigten Checkpoint.

[Ergänzung v0.13](../profiles-tracks/specification/PARALLEL_CONTINUITY.md) · [Organisation und Prüfnachweise](../profiles-tracks/ORG-B01.md)
