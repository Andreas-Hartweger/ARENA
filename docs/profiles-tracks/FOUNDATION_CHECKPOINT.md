# Profile und öffentliche Streckenkandidaten

## Profile und Datenspeicherung

Spielerprofile verwenden eigene lokale UUIDs. Einstellungen für Spieler und Geräte liegen in getrennten Objekten der bestehenden D13-Datenbank. Modellfreigaben verweisen auf eine vorhandene Version und behalten deren Gewichte und Versions-ID bei. Geschützte Versionen bleiben installationsweit verfügbar. Rennsitzungen können ihren eingefrorenen Besitzer mit dem Fahrer, der Sitzungs-ID und dem Konfigurationshash verbinden. [Profil-API](../../src/profiles/playerStore.ts) · [Sitzungsbesitzer](../../src/profiles/ownership.ts)

Die Speichertransaktion verbindet das vorhandene Rennergebnis mit seinem Eigentumsbeleg. Der alte sportliche Vertrag und die unveränderlichen Ergebnis-IDs bleiben lesbar. Die neue API prüft Profil und Beleg für einzelne Abrufe und sortiert Seiten nach Ergebnisdatum und ID. Die additive Migration publiziert Besitzerbelege und Abschlussmarker in einem Commit. Eindeutige Altzuordnung setzt eine bestätigte lokale Fahrerzuordnung voraus. Tests prüfen einen unveränderten Altbeleg, idempotenten Retry, Gast und zwei getrennte Profile. Für Browserfencing, Wiederanlauf während Staging, Datencenter, Backup und vollständige Statistik stehen die entsprechenden Abnahmen aus. [Rennspeicher](../../src/profiles/raceData.ts) · [Profilprüfungen](../../tests/profiles/playerStore.test.ts)

## Geometrie und Fahrbarkeit

Die Registry enthält genau Academy, Velocity und Apex. Academy verwendet ihre bestehende analytische Geometrie. Velocity und Apex entstehen aus getrennten Steuerpolygonen mit analytischen Tangentenbögen. Der Compiler berechnet periodische Breiten und Auslaufgrenzen, unterteilt an Breiten- und Geometrieübergängen und prüft die tessellierten Begrenzungen. Das Schrittmaß bindet die Obergrenzen von Kantenlänge und Abweichung aufgrund der Ableitungen. Variable Fahrbahnkanten dienen Materialabfrage und Raycast. Physik, Rennsitzung und Fahrer verwenden dieselben Geometrieobjekte. Neue Rennkonfigurationen binden ihre Strecke und Geometrie per Hash. Der v1-Vertrag der Academy bleibt gültig. [Registry](../../src/tracks/registry.ts) · [Layouts](../../src/tracks/publicLayouts.ts) · [Korridor](../../src/tracks/corridor.ts)

| Kandidat |       Länge | Hauptgerade | Tore | Geprüftes Grid | Gültige Runde mit markiertem Testfahrer |
| -------- | ----------: | ----------: | ---: | -------------: | --------------------------------------: |
| Academy  |   659,911 m |   150,000 m |    8 |              8 |                    Historische Referenz |
| Velocity | 1.169,197 m |   320,589 m |   14 |              8 |           85,441 s bei 14 m/s Zieltempo |
| Apex     |   950,192 m |   200,064 m |   15 |              8 |           97,045 s bei 10 m/s Zieltempo |

Beide neuen Fahrten endeten ohne Kontakte. Das geprüfte Raster betraf acht Fahrzeuge. 16 Fahrzeuge sind eine spätere Kapazitätsprüfung. Der Raycast-Test vergleicht für beide Strecken die räumlich gefilterte mit der vollständigen Suche an 32 Stationen. G1-Anschlüsse und Kanten werden geprüft. Die vollständige geometrische Abnahme einschließlich der konservativen Topologie- und Hochgeschwindigkeitsnachweise ist weiter offen. Die Modellevaluation benötigt den freigegebenen Freeze. [Streckenprüfungen](../../tests/profiles/publicTracks.test.ts) · [Abnahmeregister](ACCEPTANCE_RESULTS.csv)

`npm run check` bestand in diesem Entwicklungsstand mit 312 Tests in 54 Dateien und einem Produktionsbuild. Vite meldete die bekannte Größenwarnung für den Fahrzeug-Chunk. Der Nachweis der unabhängigen H1/H2-Verwahrung ist für TRK-005 erforderlich. [Arbeitsplan](specification/BATCH-03B_TASKS.md)

## 08.12.2026 · Technische Fahrversuche auf den Hauptgeraden

Unveränderte GT-01-Physik, 60 Hz und reale Kollisionsabfrage. Markierte Testfahrer fuhren ausschließlich die öffentlichen Kandidaten.

| Kandidat | Hauptgerade | Gemessene Spitze vor Bremsung | Abstand zum Kurvenbeginn bei Stillstand | Überholabstand nach 420 Ticks |
| -------- | ----------: | ----------------------------: | --------------------------------------: | ----------------------------: |
| Velocity |   320,589 m |                    48,038 m/s |                                10,976 m |                      20,704 m |
| Apex     |   200,064 m |                    38,748 m/s |                                19,361 m |                      20,704 m |

Beide Beschleunigungsfahrten lösten die Startzeit aus und behielten gültigen Rundenstatus bis zum Stillstand. Beide Überholversuche auf getrennten Linien blieben kontaktfrei. Acht GT-01 fuhren je Strecke gleichzeitig eine Sekunde aus dem Grid an. Jeder Wagen legte mehr als einen Meter zurück; die Kollisionsabfrage meldete keine Kontakte. Der Apex-Test begann im ersten Versuch zu spät mit der Bremsung und kam 2,460 m nach dem Ende der Hauptgeraden zum Stehen. Die dokumentierte Testfahrt bremst ab 60 Prozent der Hauptgeraden. Velocity bremst ab 68 Prozent.

Die Versuche am linken Auslauf erfassten bei Velocity einen Wandkontakt mit 44 m/s und 0,18 rad und einen flacheren mit 40 m/s und 0,07 rad. Der Solver löste in beiden Fällen seinen Sicherheitsstopp aus. Die gemessene maximale Ecküberdeckung betrug 2,35 mm und 3,28 mm. Bei Apex gab es mit 36 m/s und 0,15 rad zwei Kontakte ohne Sicherheitsstopp. Die maximale Ecküberdeckung betrug 9,83 mm. Alle drei Fälle blieben innerhalb der vom Solver bereits angewandten 11-mm-Grenze. AC-03B-067 und AC-03B-081 bleiben teilbelegt. Ein separater Diagnoselauf führt die beiden Stopps auf mehrdeutige Kollisions-Teilschritte bei Tick 22 und 67 zurück. Das Teilschrittbudget war dabei nicht ausgeschöpft. Eine robuste Behandlung dieser Fälle und die Recovery-Prüfung auf Apex bleiben offen. [Fahrversuche](../../tests/profiles/publicTracks.test.ts) · [Kollisionssolver](../../src/collision/solver.ts)

Die Messwerte lassen sich mit `$env:ARENA_TRACK_EVIDENCE='1'` und `npx vitest run tests/profiles/publicTracks.test.ts --reporter=verbose` ausgeben.
