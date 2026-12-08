# Profilintegration und Prüfnachweise

## 08.12.2026 · Browserprüfung

Edge lief in einem isolierten Playwright-Profil. Der statische Build wurde für die Quell- und Zielprüfung unter `127.0.0.1:44103` und `localhost:44103` verwendet. Diese beiden Origins haben getrennte IndexedDB-Speicher.

- Das Datencenter erzeugte das Standardprofil. Ein zweites Profil ließ sich anlegen, auswählen und mit der Kameraeinstellung „Frei“ speichern. Der Rennbildschirm zeigte das ausgewählte Profil, und das Cockpit öffnete mit „Frei“.
- Die abgeschlossene freie Fahrt wurde beim ausgewählten Profil mit 9,6 simulierten Sekunden und 0 m gespeichert. Die Ansicht des Standardprofils zeigte danach weiterhin seine eigene Kameraeinstellung und eine leere Historie.
- Das ausgewählte Profil wurde als `.arena-backup` exportiert. An der zweiten Origin zeigte die Vorschau ein Profil und vier Objekte. Nach ausdrücklicher Bestätigung erschienen die Fahrt und Kameraeinstellung im wiederhergestellten Profil. Der Konsolencheck der Ziel-Origin meldete keine Fehler.
- Der Unit-Test ergänzt wiederholten Import derselben Bytes und atomare Ablehnung eines abweichenden Inhalts bei gleicher ID. Die optionale Übernahme einer kollidierenden Sicherung als eigenständige Variante steht noch aus. [Profil- und Backupprüfungen](../../tests/profiles/playerStore.test.ts) · [Browserprotokoll](evidence/profile-browser.zip)

## Entwicklungsstand

Die Profilstatistik trennt menschliche Aktivität und Rennwertung. Das Nenner-Orakel bestätigt zwei Siege und vier reguläre Abschlüsse in acht gewerteten Starts bei zwei getrennt ausgewiesenen technischen Fehlern. Sitzungsbesitz wird beim Renn- und Trainingsstart gebunden. Die Meilensteine leiten sich aus gespeicherten Zeugen ab. Vollständige Browserfencing-, Lebenszyklus-, Altbestands-, Modus- und Restore-Grenzprüfungen stehen noch aus.

Die ältere Academy-Referenzfahrt für die zwei archivierten Genome reproduzierte in Node dieselben Rundenzeiten und Tickzahlen wie die Vergleichsbasis. Der Geometrievertrag hält H1/H2 aus dem regulären Evaluator heraus. Der Handoff-Validator lief mit zwei technischen Beispieldateien erfolgreich. As private Prüfsummen und Verwahrungsbestätigung bleiben der Eingang für TRK-005. [Academy-Beleg](evidence/academy-reference.json) · [As Prüfweg](HOLDOUT_HANDOVER.md)

Die Historienprüfung mit 1.000 Ergebnis-Fixtures bestätigt stabile Seiten und getrennte Profile. Für 100 Resultate der ersten Seite liest die Abfrage 101 Datensätze inklusive Seitenindex. Die getrennte Trace-Aufbewahrung bleibt bei AC-03B-027 offen.

`npm run check` bestand mit 319 Tests in 55 Dateien und Produktionsbuild. Vite meldete die Größenwarnung für den Fahrzeug-Chunk. Der 03B-Forschungsbudgetverbrauch beträgt weiterhin null.

SHA-256 des Browserprotokolls `4d99a318a019c5e22a22aee524438da4b1306727bc04a71286ce3864fd6e182b`.
