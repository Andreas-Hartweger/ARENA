# Spielmodi und Sitzungsbesitz

Über „Spielmodi“ in First Drive oder im Trainingslabor öffnen sich die Einstellungen für Academy und GT-01. Beide Setup-Ansichten verwenden dieselbe Funktion für die effektive Konfiguration und den Preflight. Für einen regulären Schnellstart sind fünf Runden und acht Fahrzeuge einschließlich Spieler mit gelostem Startplatz voreingestellt. Die Freigabeliste für Renngegner ist nach R0 leer. Ein eigenes Rennen mit Forschungsmodellen lässt sich ausdrücklich auswählen. 16 Fahrzeuge bleiben bis zum Kapazitätsnachweis gesperrt. Die historische Solo-Version S17-42 lädt aus dem D13-Release mit geprüftem Paket und Genom.

Der Chromium-Test öffnete den Produktionsbuild und bediente Auswahl, Tastatur, Kamera, Diagnose, Trainingslabor, Ergebnisansicht und Export. Der Fahrer betätigte Gas bis 100 %. Beim Fokusverlust pausierte die Welt, nach Fortsetzen sank die Eingabe ohne erneuten Tastendruck auf null. In der gespeicherten freien Fahrt legte der Wagen rund 0,68 m zurück. Nach Neuladen blieben Sitzungs-ID und Ergebnis erhalten, die Zahl der regulären Spielerstarts blieb null. Der Wechsel ins Modellarchiv erhielt ein tatsächlich pausiertes Training. Ein Rennstart mit belegtem D13-Schreibrecht wurde abgewiesen. Zurück im Labor zeigte derselbe Lauf weiterhin „Pausiert“ und ließ sich explizit abbrechen. [Browsermessung und Hash des Quellbaums](evidence/mode-browser.json)

| Forschungsfeld mit S17-42 | Ziel                                     | Simulationszeit | Im Ziel |
| ------------------------- | ---------------------------------------- | --------------: | ------: |
| 2 Fahrzeuge               | 1 Runde                                  |       116,333 s |       2 |
| 4 Fahrzeuge               | 1 Minute, danach Zielflagge und Nachlauf |       181,900 s |       3 |
| 8 Fahrzeuge               | 1 Runde                                  |       240,000 s |       0 |

Alle drei Headless-Sitzungen schlossen regulär mit Klassifikation und gespeichertem Ergebnis ab. Alle acht Fahrer des größten Feldes erreichten das Zeitlimit. Jede Instanz nutzte denselben Genomhash und einen eigenen Fahrzeugzustand. Diese Testläufe messen die Modusfunktion. Die referenzierte R0-Auswertung verwendet die eingefrorenen Entwicklungsfälle. [Ergebnisse je Teilnehmer](evidence/mode-browser.json) · [R0](R0.md)

Freies Fahren und Übung liefern im Vitest bei identischen Eingaben denselben Frame und bleiben nach über 120 s Stillstand aktiv. Der rollende Übungsstart besitzt ab Beginn eine zur Fahrtrichtung passende Geschwindigkeit von 6 m/s. Wiederholen erzeugt denselben Startzustand mit neuer Sitzungs-ID. Das stehende Testfahrzeug steht vor dem Spieler auf einem getrennten, validierten Startplatz. Der Browser führte die gemeinsame Fahrzeugkalibrierung aus und zeigte 3,817 s von 0 auf 100 km/h, 31,175 m Bremsweg und 248,341 km/h Spitze an. [Modustests](../../tests/racing/modes.test.ts) · [Browserablauf](../../scripts/verify-race-modes.mjs)

Für die Fahrzeugsteuerung veröffentlicht die Welt tatsächliche Gas-, Brems- und Lenksignale. Die Anzeige formatiert fehlende Zeiten und Abstände als Gedankenstrich. Kontakte, Zielstatus und Überholungen kommen aus der gemeinsamen Sitzung. Der Zuschauer kann Fahrer und Kamera wechseln. Das physische Steuerkommando prüft im Kern die Fahrerrolle und den nächsten Tick. [Sitzungsnachweise](SESSION_AND_RESULTS.md)
