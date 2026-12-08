# Profilintegration und Prüfnachweise

## 08.12.2026 · Browserprüfung

Edge lief in einem isolierten Playwright-Profil. Der statische Build wurde für die Quell- und Zielprüfung unter `127.0.0.1:44103` und `localhost:44103` verwendet. Diese beiden Origins haben getrennte IndexedDB-Speicher.

- Das Datencenter erzeugte das Standardprofil. Ein zweites Profil ließ sich anlegen, auswählen und mit der Kameraeinstellung „Frei“ speichern. Der Rennbildschirm zeigte das ausgewählte Profil, und das Cockpit öffnete mit „Frei“.
- Die abgeschlossene freie Fahrt wurde beim ausgewählten Profil mit 9,6 simulierten Sekunden und 0 m gespeichert. Die Ansicht des Standardprofils zeigte danach weiterhin seine eigene Kameraeinstellung und eine leere Historie.
- Das ausgewählte Profil wurde als `.arena-backup` exportiert. An der zweiten Origin zeigte die Vorschau ein Profil und vier Objekte. Nach ausdrücklicher Bestätigung erschienen die Fahrt und Kameraeinstellung im wiederhergestellten Profil. Der Konsolencheck der Ziel-Origin meldete keine Fehler.
- Der Unit-Test ergänzt wiederholten Import derselben Bytes und atomare Ablehnung eines abweichenden Inhalts bei gleicher ID. Die optionale Übernahme einer kollidierenden Sicherung als eigenständige Variante steht noch aus. [Profil- und Backupprüfungen](../../tests/profiles/playerStore.test.ts) · [Browserprotokoll](evidence/profile-browser.zip)

## 08.12.2026 · Modellbesitz und Freigabe

Neue Bibliotheksmodelle und ihre Versionen schreiben die Zugriffsreferenz zusammen mit den Modellobjekten. Ein Champion eines profilgebundenen Laufs kann nur beim ursprünglichen Spielerprofil in ein eigenes Modell gespeichert werden. Historische Versionen ohne Besitzer behalten ihre Zuordnung; zum Speichern neuer Versionen in einem profilgebundenen Lauf kann ein eigener Klon angelegt werden. Installationsmodelle bleiben schreibgeschützt.

Im Edge-Prüfprofil erschien ein frisch initialisiertes Modell beim Eigentümer. Beim zweiten Profil war die Bibliothek zunächst leer. Nach der Freigabe von V1 im Datencenter erschien dieselbe Version im zweiten Profil. Nach dem Widerruf war dessen Bibliothek wieder leer. Die Browserkonsole meldete beim Freigabe- und Widerrufslauf null Fehler. Der Unit-Test bestätigt unveränderte Gewichtsreferenz und die getrennten Schreibrechte. Getrennte Laufzustände für das gemeinsam genutzte Modell und der vollständige selektive Transfer geteilter Modelle stehen noch zur Abnahme aus. [Browsernachweis](evidence/profile-model-browser.zip)

SHA-256 des Modell-Browsernachweises `6f8a98509094ba62a3412917f3537c7f98b21ba82325fb01d1ee74697b3cce3a`.

## 08.12.2026 · Löschvorschau

Das Datencenter zeigt Umfang und Referenzsperren eines Profils im Papierkorb vor der ausdrücklichen Bestätigung an. Für eine Löschung prüft der D13-Schreibvorgang die Vorschau-Revision erneut. Bestätigte Abschlüsse der eigenen Rennhistorie und dazugehörige Einstellungen können zusammen entfernt werden. Verbleibende Verweise, insbesondere geschützte Objekte und Abhängigkeiten aus Modellfreigaben, Trainingsläufen oder Serien, sperren die Löschung. Der Test belegt Archivschutz, Referenzsperre, Ablehnung einer veralteten Vorschau, erfolgreiche atomare Löschung und Erhalt fremder Ergebnisse. Im isolierten Edge-Profil ließ sich ein leeres Testprofil archivieren, reaktivieren und in den Papierkorb legen. Nach Schließen der Löschvorschau blieb es erhalten. Nach ausdrücklicher Bestätigung und Neuladen fehlte das Testprofil; das Standardprofil blieb erhalten. Die Konsole meldete null Fehler. Die Tests bestätigen zusätzlich die Sperre bei einer gemeinsamen Modellfreigabe. Die automatisierte Bereinigung blockierender Abhängigkeiten und der vollständige Lebenszyklus mit Trainingsdaten stehen aus. [Prüfung](../../tests/profiles/playerStore.test.ts) · [Browserprotokoll](evidence/profile-lifecycle-browser.zip)

SHA-256 des Lebenszyklus-Browserprotokolls `74d5c7881fe296d0038806240a485ced6184cc4e6e4ec1022c42305d5e29c0ad`.

## 08.12.2026 · Selektive Modellsicherung

Ein selektiver Export nimmt die Bibliothek für vollständig eigene private Modelle mit. Der Prüflauf stellt Profil, Modell und Gewichte in einem getrennten Speicher wieder her und bestätigt bytegleiche Parameter. Das fremde Modell bleibt außerhalb des Pakets. Der vollständige selektive Export geteilter Modellbibliotheken bleibt offen. Beim Wechsel der Historienseite lädt das Datencenter nur die gewählte Seite neu.

## Entwicklungsstand

Die Profilstatistik trennt menschliche Aktivität und Rennwertung. Das Nenner-Orakel bestätigt zwei Siege und vier reguläre Abschlüsse in acht gewerteten Starts bei zwei getrennt ausgewiesenen technischen Fehlern. Sitzungsbesitz wird beim Renn- und Trainingsstart gebunden. Die Meilensteine leiten sich aus gespeicherten Zeugen ab. Vollständige Browserfencing-, Lebenszyklus-, Altbestands-, Modus- und Restore-Grenzprüfungen stehen noch aus.

Die ältere Academy-Referenzfahrt für die zwei archivierten Genome reproduzierte in Node dieselben Rundenzeiten und Tickzahlen wie die Vergleichsbasis. Der Geometrievertrag hält H1/H2 aus dem regulären Evaluator heraus. Der Handoff-Validator lief mit zwei technischen Beispieldateien erfolgreich. As private Prüfsummen und Verwahrungsbestätigung bleiben der Eingang für TRK-005. [Academy-Beleg](evidence/academy-reference.json) · [As Prüfweg](HOLDOUT_HANDOVER.md)

Die Historienprüfung mit 1.000 Ergebnis-Fixtures bestätigt stabile Seiten und getrennte Profile. Für 100 Resultate der ersten Seite liest die Abfrage 101 Datensätze inklusive Seitenindex. Die getrennte Trace-Aufbewahrung bleibt bei AC-03B-027 offen.

`npm run check` bestand mit 332 Tests in 55 Dateien und Produktionsbuild. Vite meldete die Größenwarnung für den Fahrzeug-Chunk. Der 03B-Forschungsbudgetverbrauch beträgt weiterhin null.

SHA-256 des Browserprotokolls `4d99a318a019c5e22a22aee524438da4b1306727bc04a71286ce3864fd6e182b`.
