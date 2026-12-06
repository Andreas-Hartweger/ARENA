# 141 bestätigte Entscheidungen D17/D18

### D17.1.1 · Local Player Profile System
Auswahl D – Bestätigt. Mehrere lokale Profile mit stabiler ID; Standardprofil bei Erststart.

Abnahme: Zwei Profile erstellen; getrennte Ergebnisse und Einstellungen.

Task: PF-001

### D17.1.2 · Player Identity System
Auswahl D – Bestätigt. Name, optional Avatar, Erstellungsdatum und Metadaten; stabile ID unabhängig vom Namen.

Abnahme: Umbenennen ändert keine Referenzen.

Task: PF-001

### D17.1.3 · Human and AI Identity Framework
Auswahl D – Bestätigt. Human-, AI- und Fixture-Identitäten getrennt; Besitzer ist nicht Fahrer.

Abnahme: KI-Sieg zählt nicht als menschlicher Sieg.

Task: PF-001

### D17.1.4 · Model Ownership and Sharing System
Auswahl D – Bestätigt. Eigene Modelle profilgebunden, offizielle installationsweit unveränderlich; freigegebene gemeinsame Referenzen.

Abnahme: Gemeinsame Gewichte, getrennte Zustände und Eigentümer.

Task: PF-001

### D17.1.5 · Profile Session Ownership System
Auswahl D – Bestätigt. Aktive Session behält ursprüngliche Besitzer-ID; Wechsel erst sicher bzw. andere Session nicht umhängen.

Abnahme: Profilwechsel während Training ändert keine Zuordnung.

Task: PF-006

### D17.1.6 · Scoped Settings Registry
Auswahl D – Bestätigt. Geräte-, Profil-, Modus- und Session-Einstellungen getrennt; eingefrorene Sessionkonfiguration.

Abnahme: Geräteworker beim Import neu validieren; Profileinstellungen isoliert.

Task: PF-001

### D17.1.7 · Guest Access Contract
Auswahl D – Bestätigt. Gast ohne implizite dauerhafte persönliche Historie; explizite Übernahme nur geeigneter Daten.

Abnahme: Gastfahrt verändert keine fremden Rekorde.

Task: PF-001

### D17.1.8 · Profile Lifecycle System
Auswahl D – Bestätigt. Umbenennen, Archiv, Papierkorb, referenzgeprüfte Löschung; geschützte Inhalte behalten.

Abnahme: Löschvorschau zeigt gemeinsame Abhängigkeiten.

Task: PF-006

### D17.1.9 · Player Progression Extension Framework
Auswahl D – Bestätigt. Stabile Meilenstein-/Progressionsreferenzen, später Levels, Karriere und Story; kein XP-Zwang jetzt.

Abnahme: Keine erfundenen Fortschritte; Extension-Schema versioniert.

Task: PF-001

### D17.1.10 · Local-to-Network Identity Framework
Auswahl D – Bestätigt. Lokale ID ist keine authentifizierte GRID-Identität; spätere Zuordnung ausdrücklich.

Abnahme: Import erzeugt keine Online-Verifizierung.

Task: PF-001

### D17.2.1 · ARENA Data Architecture Framework
Auswahl D – Bestätigt. Gemeinsame D13-Speicherarchitektur für Profile, Gameplay, Rekorde und Modelle; keine zweite Autorität.

Abnahme: Referenzen konsistent über Registry und API.

Task: PF-002

### D17.2.2 · Derived Statistics Architecture
Auswahl D – Bestätigt. Resultate autoritativ; Statistiken ableitbar und reproduzierbar, Indizes rebuildbar.

Abnahme: Rebuild aus gleichen Resultaten ergibt gleiche Werte.

Task: PF-002

### D17.2.3 · Gameplay Persistence Contract
Auswahl D – Bestätigt. Atomare dauerhaft bestätigte Resultate und idempotente Writes; Fence gegen konkurrierende Schreiber.

Abnahme: Crash vor Commit kein Teilergebnis, nach Commit genau einmal.

Task: PF-002

### D17.2.4 · Configuration and Preset Registry
Auswahl D – Bestätigt. Versionierte Vorlagen mit Scope, Snapshot und validierten Referenzen.

Abnahme: Änderung einer Vorlage ändert keine alte Session.

Task: PF-002

### D17.2.5 · Schema Evolution and Migration Contract
Auswahl D – Bestätigt. Versionierte Migration mit Vorprüfung, Wiederanlauf und Schutz älterer Nachweise.

Abnahme: Unterbrechung und erneuter Start ohne Doppelzählung.

Task: PF-002

### D17.2.6 · Storage Budget and Retention Framework
Auswahl D – Bestätigt. D13-Budgets/Quota schützen; getrennte Detaildaten und kompakte Resultate; keine stille Erweiterung.

Abnahme: Quota-Fehler ohne Verlust geschützter Daten.

Task: PF-002

### D17.2.7 · Profile Data Namespace Contract
Auswahl D – Bestätigt. Profilbezogene Abfragen, IDs und Schreibrechte; gemeinsame Inhalte referenziert.

Abnahme: Cross-profile Zugriffe ohne Freigabe zurückweisen.

Task: PF-002

### D17.2.8 · Data Integrity and Quarantine System
Auswahl D – Bestätigt. Beschädigte/fehlende Records isolieren; keine erfundenen Ersatzwerte.

Abnahme: Beschädigter Ghost lässt gültigen Rekord getrennt erhalten.

Task: PF-002

### D17.2.9 · Installation and User Data Separation Framework
Auswahl D – Bestätigt. Spielordner unabhängig vom stabilen lokalen Origin/Benutzerspeicher; Export für Transfer.

Abnahme: Kopie des Spielordners nicht als Backup deklarieren.

Task: PF-002

### D17.2.10 · Profile and Gameplay Data API
Auswahl D – Bestätigt. Typisierte Data API, transaktionale Writes und seitenweise Queries; Simulation nicht UI-Speicherlogik.

Abnahme: UI und Headless nutzen dieselben autoritativen Datenverträge.

Task: PF-002

### D17.2.11 · Scalable ARENA Data Platform Framework
Auswahl D – Bestätigt. IndexedDB Foundation; spätere OPFS/SQLite/Binär/Cloud nur geprüft und versioniert.

Abnahme: Adaptergrenzen dokumentiert; keine zusätzliche DB ohne Bedarf.

Task: PF-002

### D17.3.1 · Player Performance Registry
Auswahl D – Bestätigt. Starts, Abschlüsse, Siege, Podien, Platzierung, Zeit, Distanz, Runden, Überholungen, Kontakte, Recovery nur tatsächlich gemessen.

Abnahme: Fixture mit bekannten Ereignissen liefert exakte Kennzahlen.

Task: PF-003

### D17.3.2 · Statistical Eligibility and Denominator Contract
Auswahl D – Bestätigt. Starts, klassifiziert, DNF, DSQ, freiwillig abgebrochen, technische Fehler getrennt; Nenner explizit, null bei leer.

Abnahme: 10 Starts mit gemischten Status; technische Fehler keine Niederlage.

Task: PF-003

### D17.3.3 · Activity Time and Distance Accounting
Auswahl D – Bestätigt. Simulierte menschliche Fahrzeit, reale Nutzung, KI-Beobachtung, Training und Distanz getrennt; Pause/Teleport nicht zählen.

Abnahme: Pause, Beschleunigung, KI-Handover und Recovery erzeugen keine fiktive Distanz.

Task: PF-003

### D17.3.4 · Profile Record and Compatibility System
Auswahl D – Bestätigt. D15/D16 Rekordregistry nach Profil und kompatiblen Verträgen; keine zweite Rekorddatenbank.

Abnahme: Unterschiedliche Physik/Route/Assistenz getrennt.

Task: PF-004

### D17.3.5 · Player Performance History System
Auswahl D – Bestätigt. Zeitfenster, Median/Bests und Trends unter vergleichbaren Bedingungen; fehlende Werte explizit.

Abnahme: Fahrzeugwechsel erzeugt keinen falschen Verbesserungstrend.

Task: PF-004

### D17.3.6 · Session History and Query System
Auswahl D – Bestätigt. Kompakte Resultate langfristig gemäß Budget, Filter und Paging; Trace getrennte Retention.

Abnahme: 1000 Fixtures seitenweise, entfernte Traces als fehlend.

Task: PF-004

### D17.3.7 · Player AI Engineering Performance System
Auswahl D – Bestätigt. Eigene Modellversionen, reale Trainingsläufe, Maschinenzeit/Ticks und KI-Fähigkeiten separat; Import keine eigene Trainingsleistung.

Abnahme: Reimport zählt keine Episoden erneut.

Task: PF-003

### D17.3.8 · Milestone and Achievement Framework
Auswahl D – Bestätigt. Kleine Foundation: erste gültige Runde, regulärer Sieg, eigenes trainiertes Modell mit gültiger Runde; idempotente Events.

Abnahme: Doppelter Commit vergibt Auszeichnung einmal.

Task: PF-004

### D17.3.9 · Personal Goal and Progression Framework
Auswahl D – Bestätigt. D16 Challenges und reale Fortschritte; freier Zielplaner optional, Karriere/XP später.

Abnahme: Challenge-Status aus Evidenz statt erfundenem Level.

Task: PF-004

### D17.3.10 · Local Performance Comparison System
Auswahl D – Bestätigt. Lokale kompatible Bestenliste; keine globale verifizierte Rangliste.

Abnahme: Zwei Profile nur gleiche Rekordkategorie vergleichen.

Task: PF-004

### D17.3.11 · Legacy Profile Attribution Contract
Auswahl D – Bestätigt. Eindeutige Altidentität einmalig Standardprofil zuordnen; unklare Daten unassigned, Forschung getrennt.

Abnahme: Migration zweimal; gleiche IDs und Statistiken.

Task: PF-003

### D17.3.12 · Driver Intelligence and Analytics Framework
Auswahl D – Bestätigt. Später Coaching, Fahrkompetenz, Wetter, Verkehr und Karriere; keine erfundene Intelligenzpunktzahl.

Abnahme: Roadmap und Messdatenherkunft dokumentiert.

Task: PF-003

### D17.4.1 · Selective and Full Backup System
Auswahl D – Bestätigt. D13 Backup um Profile, Gameplay, Ghosts, Vorlagen und CP erweitern; Installationsdateien nicht unnötig kopieren.

Abnahme: Voll- und selektiver Export/Import in isoliertem Speicher.

Task: PF-005

### D17.4.2 · Backup Scheduling and Safety System
Auswahl D – Bestätigt. Manuelle Backups und sichere interne Punkte vor riskanten Aktionen; externe Automatik nur mit tatsächlicher Berechtigung.

Abnahme: Fehlende Quota blockiert riskante Migration; kein falsches externes Backup.

Task: PF-005

### D17.4.3 · Backup Dependency Closure Contract
Auswahl D – Bestätigt. Enthaltene, referenzierte, fehlende Abhängigkeiten im Manifest; keine Ersatzdaten.

Abnahme: Selektives Profil mit fehlendem Modell meldet Referenzzustand.

Task: PF-005

### D17.4.4 · Backup Integrity and Import Security Contract
Auswahl D – Bestätigt. D13 Format, SHA256, Limits, strikte Typen, keine Pfadtraversal/Code/Archive; Hash keine Urheberauthentizität.

Abnahme: Manipulierte Prüfsumme, Pfad, Größenlimit und unbekannte Typen ablehnen.

Task: PF-005

### D17.4.5 · Restore Preflight and Impact Preview
Auswahl D – Bestätigt. Vor Commit Umfang, Konflikte, Kompatibilität, Bedarf, Abhängigkeiten und Nutzerbestätigung.

Abnahme: Abbruch der Vorschau hinterlässt Original unverändert.

Task: PF-005

### D17.4.6 · Identity Conflict and Restore Merge Protocol
Auswahl D – Bestätigt. Identisch idempotent; gleiche ID mit anderem Inhalt Konflikt; Kopie neue ID und konsistente Referenzen.

Abnahme: Doppelt importieren und abweichenden Hash testen.

Task: PF-005

### D17.4.7 · Data Lifecycle and Deletion System
Auswahl D – Bestätigt. Archiv vs Papierkorb vs endgültig; D13 standardmäßig 30 Tage wo anwendbar; Referenzprüfung.

Abnahme: Archiv bleibt wiederherstellbar, endgültig gelöscht nicht vortäuschen.

Task: PF-005

### D17.4.8 · Storage Protection and Garbage Collection Contract
Auswahl D – Bestätigt. Geschützte Modelle/CP/Rekorde behalten; nur geeignete Detaildaten und Indizes bereinigen; bei Quota explizit blockieren.

Abnahme: GC unter Speicherdruck schützt Champion und aktiven CP.

Task: PF-005

### D17.4.9 · Crash Recovery and Durable State Contract
Auswahl D – Bestätigt. Training ab letztem dauerhaftem kompatiblen CP; unvollständiges Rennen unterbrochen; kein ungefragter Neustart.

Abnahme: Crash vor/nach Generations- und Resultatcommit isoliert prüfen.

Task: PF-005

### D17.4.10 · Cross-Installation Data Transfer System
Auswahl D – Bestätigt. Versionierte kompatible Exporte; Geräteparameter neu prüfen; Fortsetzung nur nach Runtime-Vertragsprüfung.

Abnahme: Restore auf isoliertem Origin, andere Workerzahl, unveränderte Genome.

Task: PF-005

### D17.4.11 · ARENA Data Management Center
Auswahl D – Bestätigt. Funktionale Speicherdiagnose, Schutzstatus, Export/Import/Archiv/GC; tatsächliche Größen und Browserquota unterscheiden.

Abnahme: Externe Download-Datei nicht als erreichbares Backup ausgeben.

Task: PF-006

### D17.4.12 · Backup Migration and Data Recovery Acceptance Gate
Auswahl D – Bestätigt. Roundtrip, Fehler, Referenzen, idempotente Statistiken, bytegleiche geschützte Genome und CP; Impact-Reuse.

Abnahme: Vollständiger Restore-Audit mit Hashes und Fehlerfällen.

Task: PF-005

### D18.1.1 · Drei hochwertige und grundlegend unterschiedliche Rennstrecken
Auswahl D – Bestätigt. First Release Academy, Velocity, Apex; keine dauerhafte Streckenobergrenze.

Abnahme: Registry genau drei öffentliche Foundation-Strecken, H1/H2 intern.

Task: TRK-001

### D18.1.2 · Historical Track Reference Contract
Auswahl D – Bestätigt. Academy ca.659.91148575m, 12m, bisherige Geometrie, Material, Start, Gates und Verhalten geschützt.

Abnahme: Historische Referenzvektoren vor/nach Integration gleich.

Task: TRK-001

### D18.1.3 · Track and Route Registry
Auswahl D – Bestätigt. Stabile Track-ID, immutable Version/Route/Fingerprint, gemeinsame autoritative Geometrie für alle Verbraucher.

Abnahme: Identische Registry-Referenz in Physik/Render/Sensor/Timing.

Task: TRK-001

### D18.1.4 · Track Geometry Framework
Auswahl D – Bestätigt. Geraden, Bögen, Übergänge, asymmetrische ebene geschlossene Rundkurse ohne Selbstkreuzung; spätere Netze.

Abnahme: Neue Kurvenkombinationen validieren; kein versteckter Academy-Umbau.

Task: TRK-002

### D18.1.5 · World Scale and Track Dimensions Contract
Auswahl D – Bestätigt. SI; Bogenlänge, Weltgrenzen, Breite getrennt; spätere Streaming-Welten.

Abnahme: Skalierung ändert physische Länge nachvollziehbar; kein Pixelmaß.

Task: TRK-001

### D18.1.6 · Variable Track Width System
Auswahl D – Bestätigt. Velocity/Apex variable stetige Breite, Academy konstant; gemeinsame Kanten.

Abnahme: Breitenübergang in Render/Sensor/Material gleich.

Task: TRK-002

### D18.1.7 · Route Certification and Sector Layout System
Auswahl D – Bestätigt. Geordnete gerichtete Gates, individuelle Anzahl, drei Sektoren; Sektoren nicht Gates gleichsetzen.

Abnahme: Abkürzungen und nahe Segmente ohne Fortschrittsgewinn.

Task: TRK-002

### D18.1.8 · Track-Specific Grid and Capacity Contract
Auswahl D – Bestätigt. 8 Standardziel, 16 Erweiterungsziel nach Geometrie/Performance; D15 Grid.

Abnahme: Alle Start-OBBs gültig; 16 nur bei Beleg, 8 Pflichtziel nicht still senken.

Task: TRK-007

### D18.1.9 · Track Selection and Capability System
Auswahl D – Bestätigt. Vorschau, Länge, Richtung, Breite, Charakteristik, Modus/Modellverfügbarkeit und Rekorde aus Registry.

Abnahme: Inkompatibles Modell sichtbar gesperrt; keine erfundene Difficulty.

Task: TRK-007

### D18.1.10 · Track Intelligence Compatibility and Capability System
Auswahl D – Bestätigt. Technische Ausführbarkeit getrennt von tatsächlicher Solo-/Race-Zertifizierung; experimentell zulassen.

Abnahme: Academy-Zertifikat gibt keinen Velocity-Race-Status.

Task: TRK-007

### D18.1.11 · Track Environment and Boundary System
Auswahl D – Bestätigt. Asphalt/Gras und physische Barrieren, visuelle Dekoration separat; spätere Materialien/Hindernisse.

Abnahme: Deko ohne Collider verändert Sensorik/Physik nicht.

Task: TRK-002

### D18.1.12 · Track Compute Architecture
Auswahl D – Bestätigt. Räumliche Indizes und lokale Abfragen mit korrekter konservativer Kandidatensuche; Benchmarks.

Abnahme: Vergleich gegen vollständige Referenz, kein verlorener Treffer.

Task: TRK-002

### D18.1.13 · Procedural Worlds and Road Network Framework
Auswahl D – Bestätigt. Später versionierte Seeds, Weltgröße, Straßengraph, Breiten, Höhen, Brücken/Tunnel/Kreuzungen, Verkehr; keine Generatorpflicht jetzt.

Abnahme: Erweiterungsschnittstellen und Roadmap statt Fake-Features.

Task: TRK-001

### D18.2.1 · High-Speed Technical Circuit
Auswahl D – Bestätigt. Velocity asymmetrisch, lange Geraden, schnelle Kurven, harte Bremszonen und S-Kombination.

Abnahme: Validierte Strecke weist alle Charakterelemente auf.

Task: TRK-003

### D18.2.2 · Zielwert 1200 Meter
Auswahl D – Bestätigt. Entwurfsbereich 1140–1260m; echte Bogenlänge messen.

Abnahme: Länge im Bereich oder DR; nicht künstlich skalieren.

Task: TRK-003

### D18.2.3 · Asymmetrischer sektorbasierter Velocity-Entwurf
Auswahl D – Bestätigt. Hauptgerade, schneller Bogen, S-Abschnitt, zweite Gerade, Bremskurve, technische Rückführung.

Abnahme: Geschlossener kreativer Entwurf, keine Selbstkreuzung.

Task: TRK-003

### D18.2.4 · High-Speed Straight Layout
Auswahl D – Bestätigt. Hauptgerade ca.300–350m (320 Ziel), zweite ca.120–180m; Höchstgeschwindigkeit messen.

Abnahme: Geradenlänge und tatsächliche Referenzgeschwindigkeit belegen.

Task: TRK-003

### D18.2.5 · Velocity Corner and Braking Layout
Auswahl D – Bestätigt. Schnell ca.45–90m Radius, mittel 30–50m, eng 25–35m; Entwurf gemeinsam validieren.

Abnahme: Kurvenradien, Übergänge und Bremsfahrt dokumentieren.

Task: TRK-003

### D18.2.6 · Velocity Width Profile
Auswahl D – Bestätigt. 12–14m; 14m Überholzone, 12m technisch, stetige Übergänge.

Abnahme: Breitenfunktion und Offset-Prüfung.

Task: TRK-003

### D18.2.7 · Velocity Racing Interaction Layout
Auswahl D – Bestätigt. Natürliche Überholgelegenheiten auf Gerade, Bremsbereich und Beschleunigung; keine KI-Hinweiskoordinaten.

Abnahme: Mehrfahrzeugfixture mit physisch möglichen Linien.

Task: TRK-003

### D18.2.8 · Velocity Starting Grid Contract
Auswahl D – Bestätigt. Ca.120m vor und >=180m nach Startlinie als Ziel; gestaffeltes Grid, 8/16 nach Nachweis.

Abnahme: Jede OBB samt Abstand gültig; keine Overlap.

Task: TRK-003

### D18.2.9 · Velocity Runoff and Collision Boundary Layout
Auswahl D – Bestätigt. Gras ca.8m normal, 12–18m ausgewählte schnelle Außenbereiche; Barrieren physisch, Spielmaß.

Abnahme: High-speed schräger Kontakt und Wandreiben prüfen.

Task: TRK-003

### D18.2.10 · Velocity Timing and Route Integrity Layout
Auswahl D – Bestätigt. Ca.12–16 Gates inkl. Start, 3 Sektoren, tatsächliche Zwischentorzahl normalisieren.

Abnahme: Gates/Route/Sektorzeiten auch bei schneller Überfahrt gültig.

Task: TRK-003

### D18.2.11 · Track Direction and Route Variant Framework
Auswahl D – Bestätigt. Eine geprüfte Standardrichtung; Free Drive je Modus Gegenrichtung; Reverse später eigene Route/Gates/Grid.

Abnahme: Reverse nicht als normale gültige Runde zählen.

Task: TRK-003

### D18.2.12 · Velocity Generalization and Transfer Research Program
Auswahl D – Bestätigt. Erst eingefrorene 02D/03A Genome, dann kontrollierter Transfer mit Academy-Regression.

Abnahme: Zero-shot Hash vor/nach identisch, Lernlinie getrennt.

Task: AI-B01

### D18.2.13 · Velocity Track Acceptance and Freeze Gate
Auswahl D – Bestätigt. Geometrie, Fahrbarkeit, Sensorik, Fortschritt, Grid, Performance vor Freeze; KI-Gate separat.

Abnahme: Technische Referenzfahrt und Manifest, kein unbewiesenes Modelllabel.

Task: TRK-006

### D18.3.1 · Technical Precision Circuit
Auswahl D – Bestätigt. Apex asymmetrisch und flüssig, enge/schnelle Kurven, Schikanen, Wechselradien.

Abnahme: Technische Charakterelemente nachweisen.

Task: TRK-004

### D18.3.2 · Zielwert 950 Meter
Auswahl D – Bestätigt. 900–1000m Entwurfsbereich; tatsächliche Länge speichern.

Abnahme: Bogenlänge im Bereich oder DR.

Task: TRK-004

### D18.3.3 · Apex Technical Circuit
Auswahl D – Bestätigt. Startgerade, Doppelkurve, Schikane, Haarnadel, wechselnde Radien, flüssiger Schluss.

Abnahme: Layout geschlossen, unterscheidet sich grundlegend von Academy/Velocity.

Task: TRK-004

### D18.3.4 · Multi-Radius Corner System
Auswahl D – Bestätigt. Eng ca.20–28m, mittel 28–45m, schnell 45–65m; gemeinsam mit Kanten validieren.

Abnahme: Innenoffset bleibt regulär; Testfahrt.

Task: TRK-004

### D18.3.5 · Apex Chicane and Transition Layout
Auswahl D – Bestätigt. Mindestens eine ausgeprägte Schikane und weiterer S-Abschnitt; Lenkgeschwindigkeit/Grip berücksichtigen.

Abnahme: Kontrollierte Richtungswechsel ohne unmögliche Manöver.

Task: TRK-004

### D18.3.6 · Apex Variable Width Profile
Auswahl D – Bestätigt. 9–12m, breite Start-/Überholzonen, 9–10m technische Abschnitte; stetige Breite.

Abnahme: Engstelle geometrisch korrekt und sensorisch vorhersehbar.

Task: TRK-004

### D18.3.7 · Apex Acceleration Layout
Auswahl D – Bestätigt. Hauptgerade ca.180–220m, weitere ca.40–100m soweit realisierbar.

Abnahme: Geraden und Beschleunigungs-/Bremsmöglichkeiten belegen.

Task: TRK-004

### D18.3.8 · Technical Race Interaction Layout
Auswahl D – Bestätigt. Mindestens zwei natürliche Überholmöglichkeiten, keine versteckten Linien; enge Abschnitte Abstand/Geduld.

Abnahme: Kontrollierte Begegnung auf geeigneten Abschnitten.

Task: TRK-004

### D18.3.9 · Apex Grid Contract
Auswahl D – Bestätigt. 8 Standard, 16 nach Beleg; ca.100m vor und >=80m nach Linie als Entwurfsziel.

Abnahme: Grid-OBBs, Abstände und Starts validiert.

Task: TRK-004

### D18.3.10 · Apex Runoff and Contact Layout
Auswahl D – Bestätigt. Gras ca.6–10m, 10–14m ausgewählte Bremsbereiche; Innenradius/Barriere prüfen.

Abnahme: Kein unzulässiger Offset, Recovery sicher.

Task: TRK-004

### D18.3.11 · Apex Timing and Route Integrity Layout
Auswahl D – Bestätigt. Ca.12–16 Gates inkl. Start, drei Sektoren; lokale Projektion bei nahen Abschnitten.

Abnahme: Kein Shortcut durch Haarnadel oder Gras.

Task: TRK-004

### D18.3.12 · Apex Precision and Generalization Research Program
Auswahl D – Bestätigt. Zero-shot, Lenk-/Brems-/Stabilitäts-/Recoverydiagnostik; gemischte Aufgaben ohne Academy-Verlust.

Abnahme: Unveränderte Modelle vergleichen und Regression ausweisen.

Task: AI-B01

### D18.3.13 · Apex Track Acceptance and Freeze Gate
Auswahl D – Bestätigt. Gleiche technische Freigabe wie Velocity; getrennte Modellfähigkeit.

Abnahme: Geometrie- und Fahrbarkeitsnachweis vor Freeze.

Task: TRK-006

### D18.4.1 · Parametric Track Geometry Contract
Auswahl D – Bestätigt. Bogenlängenparametrische Mittellinie, Geraden/Bögen/Übergänge, einheitliche Ableitungen; historischer Academy-Pfad geschützt.

Abnahme: Analytische Referenz für Länge/Tangente/Krümmung.

Task: TRK-002

### D18.4.2 · Geometric Continuity and Transition Contract
Auswahl D – Bestätigt. G1 verbindlich für neue Geometrie, G2 wo geeignet; Starttoleranzen 1e-6m und 1e-6rad; Academy exempt.

Abnahme: Verbindungs- und Nahttests positiv/negativ.

Task: TRK-002

### D18.4.3 · Adaptive Geometry Tessellation Contract
Auswahl D – Bestätigt. Max1m Segment, max0.02m Sehnenabweichung an relevanten Grenzen; adaptive Verfeinerung, Render-LOD getrennt.

Abnahme: Worst-case Grenze inklusive Breitenübergang prüfen.

Task: TRK-002

### D18.4.4 · Track Offset and Width Function Contract
Auswahl D – Bestätigt. C(s) +/- wL/R(s)n(s), Foundation symmetrisch, separate Seiten möglich; stetige Breiten und lokale Gültigkeit.

Abnahme: Offset- und Breitenfunktion einschließlich Naht prüfen.

Task: TRK-002

### D18.4.5 · Track Topology and Clearance Validation System
Auswahl D – Bestätigt. Vollständige Kanten/Barrieren/Runoff, nicht benachbarte Abstände und keine unbeabsichtigten Verbindungen.

Abnahme: Überlappende Straße oder Barriere wird abgewiesen.

Task: TRK-002

### D18.4.6 · Route-Aware Projection and Localization Contract
Auswahl D – Bestätigt. Lokale bewegungskonsistente Route und geordnete Tore; globale Diagnose nicht Fortschritt.

Abnahme: Haarnadel, rückwärts, Seam, Teleport und Mehrdeutigkeit testen.

Task: TRK-002

### D18.4.7 · Directed Gate and Swept Crossing Contract
Auswahl D – Bestätigt. Gerichtete Swept-Crossings aus akzeptierter Bewegung, interpolierte gemeinsame Zeitbasis.

Abnahme: Schnelle Querung, Rückwärtsquerung und Solver-Korrektur testen.

Task: TRK-002

### D18.4.8 · Track-Normalized Evaluation Contract
Auswahl D – Bestätigt. D10 Hierarchie beibehalten; reale L, Gateanzahl und Startannäherung; neue Fristen separat.

Abnahme: Academy F unverändert, andere Route korrekt normiert.

Task: TRK-002

### D18.4.9 · Track Material and Tire Contact Contract
Auswahl D – Bestätigt. Achsbezogen Asphalt μ1.25, Gras μ0.45, bestehende Übergänge; Kerbs visuell.

Abnahme: Geteilte Vorder-/Hinterachs-Materialwerte und Übergang prüfen.

Task: TRK-002

### D18.4.10 · Cross-Track Perception Integrity Contract
Auswahl D – Bestätigt. D08 248 Inputs, Reichweiten/Masken/Vorschau/relative Zustände geschützt; keine Track-ID.

Abnahme: Ray-Referenz, Route-Preview, Occlusion und Masken testen.

Task: TRK-002

### D18.4.11 · Spatial Query and Geometry Acceleration System
Auswahl D – Bestätigt. Konservative Indexabfrage, stabiler Tie-break, vollständige Referenz, Benchmark.

Abnahme: Identische Treffer und Reihenfolge über Fixture-Stichprobe.

Task: TRK-002

### D18.4.12 · Cross-Track Vehicle Dynamics and Collision Verification System
Auswahl D – Bestätigt. GT01/03A gemeinsame Physik, Bremsung, Wandreiben, schräge Kontakte, Spin, kein künstlicher Energie-/Fortschrittsgewinn; keine Schäden/3D jetzt.

Abnahme: Grenzfälle bei maximal freigegebener Geschwindigkeit prüfen.

Task: TRK-006

### D18.4.13 · Track Geometry and Physical Driveability Acceptance Suite
Auswahl D – Bestätigt. Positive/negative Geometrie, Projektion, Gates, Material, Grid, Referenzfahrt; privilegierte Fixture nicht KI.

Abnahme: Konstruktionsfehler zurückweisen; gültige vollständige Referenzrunde.

Task: TRK-006

### D18.4.14 · Track Fingerprint Provenance and Compatibility Contract
Auswahl D – Bestätigt. SHA256 kanonischer autoritativer Geometrie/Ableitungen/Route/Material/Grid/Gates; Algorithmusversion; visuell getrennt.

Abnahme: Änderung physischer Kante ändert Identität; reine Deko nicht.

Task: TRK-002

### D18.4.15 · Layered Road Network and Elevation Geometry Framework
Auswahl D – Bestätigt. Später Straßengraph, same-level Verbindung vs grade-separated, echte Höhenphysik/3D; Foundation planar.

Abnahme: Roadmap und versionierte Erweiterungsgrenzen, keine Fake-3D.

Task: TRK-002

### D18.5.1 · General Driving Intelligence Research Program
Auswahl D – Bestätigt. Ein unverändertes Genom möglichst auf allen öffentlichen und unbekannten Strecken; Spezialisten optional.

Abnahme: Getrennte Capability-Evidenz, keine Universalbehauptung.

Task: AI-B02

### D18.5.2 · Anti-Memorization and Generalization Protocol
Auswahl D – Bestätigt. Fahrerrelative Sensorik; keine Track-ID/absolute Position/ideale Befehle; unabhängige Geometrien und Zustände.

Abnahme: Feature-Audit und disjunkte Holdouts.

Task: AI-B02

### D18.5.3 · Zero-Shot Baseline and Historical Model Protocol
Auswahl D – Bestätigt. Max8 verschiedene kompatible Genome G0/G31/champ/fastest plus 02D/03A; Standard +12 Dev je Strecke; identische Evidence reuse.

Abnahme: Hash vor/nach gleich, alle Fälle einschließlich Fehler dokumentiert.

Task: AI-B01

### D18.5.4 · Multi-Track Dataset and Geometry Split Contract
Auswahl D – Bestätigt. Train/Dev/Final Zustände disjunkt; H1/H2 Geometrien ausschließlich final, kein Tuning.

Abnahme: Manifeste, effektive Zustands-/Geometriehashes und Zugriffstest.

Task: AI-B02

### D18.5.5 · Unseen Geometry Holdout Suite
Auswahl D – Bestätigt. Zwei interne 500–900m Geometrien flüssig/technisch; fahrbar und vor Auswahl eingefroren; nicht öffentliche Strecken.

Abnahme: Separater Custody-Nachweis und keine Train-Zugriffe.

Task: TRK-005

### D18.5.6 · Multi-Track Scenario Diversity System
Auswahl D – Bestätigt. Leicht/mittel/schwer, gültige Position/Heading/Speed; Kurven-/Recovery-Aufgaben getrennt, effektive Zustände statt nur Seeds.

Abnahme: Deduplizierung und gültige OBB/Route/Materialzustände.

Task: AI-B02

### D18.5.7 · Track-Specific Task Deadline Contract
Auswahl D – Bestätigt. Academy120s/7200ticks, Velocity220s/13200, Apex180s/10800; 3lap360/660/540s; neue Ziele vor Optimierung prüfen.

Abnahme: Timeout/NoProgress und Referenzfahrt; keine nachträgliche Verlängerung.

Task: AI-B02

### D18.5.8 · Model Transfer and Lineage Contract
Auswahl D – Bestätigt. Geschützte Originale, D13 Starter-Klon und neue Linie, gepaarte gleiche Population je Seed; Architekturwechsel separat.

Abnahme: Originalhash erhalten, neue IDs und Herkunft.

Task: AI-B02

### D18.5.9 · Balanced Multi-Track Evaluation System
Auswahl D – Bestätigt. Pop64, 3 Episoden je Kandidat, identische Aufgaben pro Gen, kanonische Reduktion; gemischt A/V/X.

Abnahme: 192 Episoden pro vollständiger Gen, Worker-Parität.

Task: AI-B02

### D18.5.10 · Balanced Generalization Fitness Contract
Auswahl D – Bestätigt. D10 Einrunden F/4300, je Strecke Mittel, 70% gleichgewichteter Track-Mittelwert +30% Minimum; getrennte Gates.

Abnahme: Referenzvektoren und fehlender Fall fail closed.

Task: AI-B02

### D18.5.11 · Progressive Multi-Track Curriculum Contract
Auswahl D – Bestätigt. 8 Gen 2Academy+1Velocity, 8 Gen A/V/X; Segmentwechsel volle Neubewertung innerhalb Budget, keine gemischten Scores.

Abnahme: G8 re-eval unter neuer Segment-ID ohne zusätzliche Gen.

Task: AI-B02

### D18.5.12 · Continual Learning and Regression Prevention Contract
Auswahl D – Bestätigt. Paarweise Dev-Regression Ausgangsmodell; >5pp Erfolg oder >5% Medianzeit warnen; CP/Genome geschützt.

Abnahme: Verlorene/gewonnene Fälle, Zeit gemeinsamer Erfolge ausweisen.

Task: AI-B03

### D18.5.13 · Multi-Track Research Matrix
Auswahl D – Bestätigt. 4 Arme ×2×3072=24576, bis2×2×3072=12288 Confirm, optional3840 Scratch; nominal40704.

Abnahme: Matrix summiert, disjunkte Seeds und vorab Aufgaben.

Task: AI-B03

### D18.5.14 · Multi-Track Research Budget
Auswahl D – Bestätigt. 12 summierte Maschinenstunden, 40960 reguläre Trainingsepisoden, 450M tatsächliche Fahrzeugticks; Reserve25% Zeit/Ticks.

Abnahme: Ledger vor Dispatch, 9h/337.5M Dev, 3h/112.5M Reserve.

Task: AI-B03

### D18.5.15 · Multi-Track Compute Scheduling Protocol
Auswahl D – Bestätigt. Kurzbenchmarks, Prognose, lange Jobs bevorzugt Nacht, sichere Grenzen, keine unnötige Unterbrechung.

Abnahme: Runner-Status, ETA-Band, sichere Stop/Resume und Quoten.

Task: ORG-B01

### D18.5.16 · Multi-Track Candidate Selection and Freeze Contract
Auswahl D – Bestätigt. Max2 verschiedene finale Genome, Starter und optional Performance; Dev schwächste Strecke, Erfolg, Qualität, Zeit, Regression; Freeze vor Final.

Abnahme: Hash und Auswahlregel vor Holdout; kein Ersatz auf aufgedecktem Panel.

Task: AI-B04

### D18.5.17 · Multi-Track Solo Capability Gate
Auswahl D – Bestätigt. Academy vollständiges D14; V/X je30 Final, >=27 und >=8/10 je Band; 0 schwere Kontakte, >=90% kontaktfreie Erfolge; Zeitziele V140/X110; je6 Drei-Lap >=5 plus Standard.

Abnahme: Je Track gleiche eingefrorene Identität, Rohbelege und getrennte Zeit/Qualität.

Task: AI-B04

### D18.5.18 · Unseen Geometry Generalization Gate
Auswahl D – Bestätigt. H1/H2 je12, >=8/12 je und >=18/24 gesamt, 0 schwere Kontakte, >=90% kontaktfreie Erfolge; keine Gewichtsänderung.

Abnahme: Unbekannt-Gate getrennt; kein Universalbeweis.

Task: AI-B04

### D18.5.19 · Multi-Track Competitive Capability Gate
Auswahl D – Bestätigt. V/X je24 finale Rennfälle 12 Zweier/12 Vierer, >=18/24 und >=8/12 je; 03A 0 schwer und >=80% kontaktfreie Erfolge; Overtake separat.

Abnahme: Same-genome und Track/Vehicle/Rules/Perception/Controller-Bindung.

Task: AI-B04

### D18.5.20 · Research Completion and Model Readiness Separation Gate
Auswahl D – Bestätigt. Technik fertig bei Pflichtnachweisen und ehrlich abgeschlossenem Budget; fehlende Modelle offen, keine Gateabsenkung.

Abnahme: Keine Ersatz-KI oder Budgeterhöhung; First Release Coverage erforderlich.

Task: AI-B05

### D18.5.21 · Universal Driving and Adaptive Intelligence Research Framework
Auswahl D – Bestätigt. Später generierte Welten, Fahrzeuge, Wetter, Verkehr, Hindernisse, Höhen/Brücken/Tunnel; ES/RL/Selfplay/Imitation/Memory/Planning/GPU etc. offen.

Abnahme: Roadmap ohne permanente Netzgrößengrenze oder Alleskönner-Garantie.

Task: REL-B01

### D18.6.1 · Batch Preflight and Dependency Contract
Auswahl D – Bestätigt. 03A Pflichtnachweise, unabhängiges Review, CI, bedingter Merge, grüne main-CI; Model Gate separat.

Abnahme: Kein 03B-Code vor autorisiertem Gate; 02D nicht unterbrechen.

Task: PRE-03B01

### D18.6.2 · Dependency-Driven Implementation Plan
Auswahl D – Bestätigt. Profil- und Track-Bereiche parallel nach gemeinsamen Verträgen; Forschung erst nach Geometriefreeze.

Abnahme: Azyklische Abhängigkeiten, Eigentümer und Queue.

Task: ORG-B01

### D18.6.3 · Parallel Development and Agent Ownership Contract
Auswahl D – Bestätigt. Max2 aktive Codex-Aufgaben initial, eigenständiger Runner; gemeinsame Dateien eindeutiger Owner.

Abnahme: Agenten ändern getrennte Pfade; kein Selbstreview.

Task: ORG-B01

### D18.6.4 · Worktree Runtime and Data Isolation Contract
Auswahl D – Bestätigt. Separate Worktrees/Branches/DB/Build/Ports/CP, Runner auf eingefrorenem Commit.

Abnahme: Gleichzeitige Jobs ohne gegenseitiges Überschreiben.

Task: ORG-B01

### D18.6.5 · Standalone Research Runner and Supervision Contract
Auswahl D – Bestätigt. 02D Coordinator wiederverwenden; Manifest, PID, SHA, Log, Status, Budget, CP; kurze Lebensdauerprüfung außerhalb Codex.

Abnahme: Prozess läuft nach Task-Ende weiter oder Capability ehrlich blockiert; Stop/Resume prüfen.

Task: ORG-B01

### D18.6.6 · Compute Arbitration and Resource Scheduling Contract
Auswahl D – Bestätigt. 16 Threads: Tag6–8/Nacht bis14 als Benchmark-Start; D12 Cap, RAM, Thermik, Build-Zeit; keine störenden offiziellen Benchmarks.

Abnahme: Gepaarte Concurrent-Benchmarks, identische Ergebnisse.

Task: ORG-B01

### D18.6.7 · Agent Efficiency and Usage Accounting Contract
Auswahl D – Bestätigt. Normale Programme für Routine, kompakte Logs, scoped Kontext, passende Modellwahl, messbarer Verbrauch soweit verfügbar.

Abnahme: Keine Polling-Schleife durch LLM; keine behauptete Ersparnis ohne Beleg.

Task: ORG-B01

### D18.6.8 · Player Identity and Session Ownership Acceptance Gate
Auswahl D – Bestätigt. D17 Profil/Owner/Migration/Session-IDs vollständig integriert.

Abnahme: Aktive Session behält Besitzer bei Wechsel/Löschen.

Task: PF-006

### D18.6.9 · Player Statistics and Record Integrity Suite
Auswahl D – Bestätigt. Autoritative Resultate, Nenner, getrennte Zeiten, Record/Ghost-Kompatibilität, idempotent.

Abnahme: Fixture-Aggregation vor/nach Reimport und Löschung.

Task: PF-004

### D18.6.10 · Data Migration Backup and Recovery Acceptance Gate
Auswahl D – Bestätigt. Isolierte Roundtrips, fehlerhafte Archive, Quota, Referenzen, CP/Genome bytegleich.

Abnahme: Fehlerfälle lassen alte Daten intakt.

Task: PF-005

### D18.6.11 · Academy Historical Reference and Migration Gate
Auswahl D – Bestätigt. Historische Geometrie/Verhalten, exakte same-runtime Parität; vorhandene Cross-runtime-Toleranz.

Abnahme: Golden trajectories, Gates, Sensor, Fitness, Calibration vergleichen.

Task: TRK-001

### D18.6.12 · Track Construction Validation and Freeze Pipeline
Auswahl D – Bestätigt. Velocity/Apex/H1/H2 mathematisch konstruieren, alle Kanten, Fahrbarkeit, Grid, Fingerprint; keine Skizzen als echte Geometrie.

Abnahme: Validierungsbericht pro Geometrie, Freeze vor Forschung.

Task: TRK-006

### D18.6.13 · Cross-Track Physics Perception and Route Integrity Gate
Auswahl D – Bestätigt. Positive/negative Fälle für Breite, Haarnadel, Material, Kollision, Gates, Start/Ziel, 248er Sensor.

Abnahme: Vollständige Referenzabfrage und deterministische Fahrt.

Task: TRK-006

### D18.6.14 · Multi-Track Experiment Execution and Accounting Contract
Auswahl D – Bestätigt. Pop64×3×16; Kontrolle AAA, Transfer weakest×3, Mix AVX, Curriculum AAV→AVX G8; 70/30 auf enthaltene Tracks; nominal40704.

Abnahme: Vollständige Generationen, Ledger und Seeds, kein extra Curriculum-Budget.

Task: AI-B03

### D18.6.15 · Independent Holdout Custody and Promotion Protocol
Auswahl D – Bestätigt. Getrennte Custody, Freeze und Kandidatenhash vor Final, keine erneute Auswahl auf enthülltem Holdout.

Abnahme: Train loader verweigert H1/H2; Prüfprotokoll unterschieden von Dev.

Task: AI-B04

### D18.6.16 · Cross-Track and Data Performance Acceptance Protocol
Auswahl D – Bestätigt. >=3 Wiederholungen, Academy >15% untersuchen; 03A sichtbare Kapazität/Frameziele; DB/Backup/RAM/Concurrent.

Abnahme: Durchsatz, P95, FPS, Speicher und Parität mit Kontext.

Task: QA-B02

### D18.6.17 · Long-Run Evidence and Requalification Protocol
Auswahl D – Bestätigt. 03B >=20 reale min sichtbar und >=2 reale h Headless mit Streckenwechsel/Mehrfahrzeug/Resultaten; alte 02C/03A Pflichtpfade vollständig oder nachholen.

Abnahme: Aktive reale Dauer, Logs/Memory/Resultate; kein künstlicher 105x Ersatz.

Task: QA-B02

### D18.6.18 · Evidence Reuse and Change Impact Contract
Auswahl D – Bestätigt. SHA, Inputs, Abhängigkeiten, Runtime, Rohlog und Impact; alte Ausnahme bleibt Ausnahme.

Abnahme: Relevante Änderungen erzwingen betroffenen vollständigen Retest.

Task: QA-B02

### D18.6.19 · 03B Technical Release Model Readiness and Capability Gate
Auswahl D – Bestätigt. Technik/Model Readiness getrennt; öffentliche drei Tracks benötigen Solo/Race Coverage zum First Release; Multi-Track bevorzugt, H1/H2 nicht allein Releaseblocker.

Abnahme: Explizite Gate-Entscheidung und offene Modellrollen.

Task: REL-B01

### D18.6.20 · Parallel Integration and Independent Review Contract
Auswahl D – Bestätigt. TR01–08, Maincursor, kontrollierte Teilbranch-Integration, unabhängiger Review konkreter SHA, CI und bedingte Freigabe erst Folgeauftrag.

Abnahme: Kein force push, kein Selbstreview, eingefrorener Runner unverändert.

Task: REL-B01

### D18.6.21 · 03B Implementation Research and Parallel Continuity Package
Auswahl D – Bestätigt. 141 Entscheidungen, Masterplan, ZIP, Prompt, Test/Matrix/Budget/Contracts; Zukunft und alte Originale schützen.

Abnahme: IDs/Hashes/Abhängigkeiten vollständig, keine Altdatei überschrieben.

Task: REL-B01