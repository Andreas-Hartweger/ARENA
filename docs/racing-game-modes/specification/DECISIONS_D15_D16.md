# 192 bestätigte Entscheidungen D15/D16
Konsolidierte Vertragsfassung (nicht wörtliches Chattranskript). Alle D-Optionen bestätigt am 28.11.2026. Detailpräzisierungen in den Modulverträgen; ältere Verträge gelten weiter.

### D15.1.1 · Race Session System — D
Versionierte Session mit immutable config, eigener ID, gemeinsamer Engine; keine Modus-Sonderphysik.

### D15.1.2 · Race State Machine — D
Explizit Preflight, Ready, Countdown, Racing, Finishing, Completed sowie Pause als kontrollierter Zustand und Cancel/Fault; keine illegalen Übergänge.

### D15.1.3 · Deterministischer Start — D
Gemeinsames GO am Tickübergang, stehender Start; Darstellung unabhängig, vor GO kein Vorteil.

### D15.1.4 · Race Objective System — D
Runden- und Zeitrennen als versionierte Ziele; später Punkt-zu-Punkt, Ausdauer, Turniere.

### D15.1.5 · Race Finish System — D
Erster regulärer Zielerfolg löst Finishing aus; Ergebnis je Fahrer einfrieren; 120 sim s Finishing-Frist, lapped separat.

### D15.1.6 · Lifecycle Management — D
Pause hält Simulationszeit, Restart neue ID und komplette Initialisierung, Cancel kein offizieller Abschluss.

### D15.1.7 · Participant Lifecycle — D
Sportlicher Status, physische Anwesenheit und Fehlerursache getrennt; DNS/DNF/DSQ/Finished/Fault.

### D15.1.8 · Race Contract — D
Versionen, Seeds, Modelle, Eingaben, Ereignisse und Ergebnisdigest speichern; Reproduzierbarkeit innerhalb Runtime.

### D15.2.1 · Skalierbare Teilnehmer — D
Standard acht, Ziel bis 16 insgesamt nur validierte Geometrie und Leistung; spätere größere Felder.

### D15.2.2 · Participant System — D
Human, neural AI, klar markierte Test-Fixtures; spätere Netzwerkcontroller; Ghost getrennt.

### D15.2.3 · Getrennte Fahrerzustände — D
Unveränderliche Gewichte gemeinsam nutzbar; Speicher, Adapter, Sensorzustand und RNG pro Instanz separat.

### D15.2.4 · Geometrisch validiertes Grid — D
Vorhandene Academy-Startkonvention schützen; Grid-Kandidaten vollständig auf gültiger Fläche, kollisionsfrei und vor Startlinie; kein stiller Versatz.

### D15.2.5 · Grid Assignment — D
Manuell, seedbasierter Zufall, Rotation; später Qualifying; eindeutige Startslot-IDs.

### D15.2.6 · Vehicle Assignment — D
Kompatible Fahrzeug-, Physik- und Modellversionen; GT-01 Foundation; ungleiche Fahrzeuge eigener Kontext.

### D15.2.7 · Participant Profile — D
Instanz-ID, Name, Farbe, Startnummer, Modellversion getrennt; UI-Metadaten ändern keine Physik.

### D15.2.8 · Atomare Preflight — D
Roster, Modelle, Ressourcen, Regeln, Track, Grid vollständig validieren vor Zustandserzeugung.

### D15.2.9 · Festes Roster — D
Keine Join/Swap nach Start in regulärer Foundation; dynamische Sessions später eigener Vertrag.

### D15.3.1 · Race Classification — D
Rang aus gültigen Runden und aktuellem zertifiziertem Fortschritt; High-Water nur Fitness; kein geometrischer Shortcut.

### D15.3.2 · Certified Lap — D
D10/FD Gatevertrag, erste gültige Startüberfahrt öffnet Runde, vollständige geordnete Tore und nächste gültige Überfahrt schließen.

### D15.3.3 · Lap Validity — D
Ungültige Runde mit Grund kennzeichnen; legitime Wiedereröffnung nach Vertrag; historische gültige Runden unverändert.

### D15.3.4 · Race Timing — D
60 Hz gemeinsame Sim-Zeit, interpolierte zertifizierte Überfahrten; interne Präzision vor Anzeige-Rundung.

### D15.3.5 · Sector Timing — D
Academy drei Sektoren mit validierten Grenzen; Sektorbestzeiten erst nach gültiger Runde übernehmen.

### D15.3.6 · Race Gap — D
Zeitabstand nur aus vergleichbaren Messpunkten; Rundenrückstand getrennt; fehlender Wert null statt erfunden.

### D15.3.7 · Lapping System — D
Sportlicher Rang unabhängig vom lokalen Verkehr; Überrundung/Rücküberrundung getrennt.

### D15.3.8 · Final Classification — D
Reguläre Finisher nach gültigen Runden und Wertungszeit, DNF danach nach Fortschritt, DNS/DSQ ohne sportlichen Rang; echte Gleichstände.

### D15.3.9 · Race Telemetry Feed — D
Snapshots mit Rang, Zeiten, Laps, Gaps, Ereignissen; HUD kompakt/erweitert; nur bestätigter Zustand.

### D15.3.10 · Route Timing Framework — D
Stabile Route/Gate/Segment/Level-IDs; Foundation Rundkurs, spätere Graph-Routen und Ebenen getrennt.

### D15.4.1 · Shared Race World — D
Alle Controller beobachten denselben bestätigten Zustand; gemeinsame Bewegung und Kontaktlösung; keine unabhängigen Welten als physisches Rennen.

### D15.4.2 · Collision Dynamics — D
Bestehende Impuls-/Reibungs-/Rotationsphysik schützen; realistische planare Reaktionen und Geschwindigkeitsverlust testen.

### D15.4.3 · High-Speed Verification — D
Konservative swept Broadphase, bestehende Substep/OBB-Grenzen prüfen; kein Versprechen voller CCD; bei unsicherer Numerik fail closed.

### D15.4.4 · Multi-Contact Solver — D
Deterministische kanonische Paare/Iterationen, stabile Kettenkontakte, symmetrische Fairnessdiagnose; keine willkürliche Reihenfolgebevorzugung.

### D15.4.5 · Interaction Policy — D
Physische Rennen, getrennte kontaktfreie Varianten; reine Replay-Ghosts ohne Physik/Sensorwirkung; keine vermischten Rekorde.

### D15.4.6 · Damage System — D
Foundation ohne permanente Schäden; physikalische Reaktion jetzt; später Mechanik/Verformung separat.

### D15.4.7 · Multiplayer Perception — D
D08/D09 248 Inputs, 16 Strahlen, bis vier Objekte, fahrerrelative Sicht; keine versteckten Gegnerinfos.

### D15.4.8 · Post-Finish Policy — D
Fertige Fahrer physisch aktiv in Finishing, sportliches Resultat eingefroren; Withdraw/DSQ kontrollierte Entfernung.

### D15.4.9 · Incident Evidence — D
Kontaktpartner, normaler Annäherungsspeed, Tick, Cluster, Folgen; objektive Fakten getrennt von Schuld.

### D15.4.10 · Movement Integrity — D
Nur tatsächliche akzeptierte Bewegung darf Gates/Fortschritt auslösen; keine Solver-Korrektur oder Recovery als Fahrt.

### D15.4.11 · Collision Scaling — D
Konservative räumliche Suche, Benchmark 1/2/4/8/16; keine verlorenen Paare.

### D15.4.12 · Physics Fault — D
Nichtfinite/unzulässige Zustände stoppen Session atomar; keine Teilwelt/erfundene Klassifikation.

### D15.5.1 · Racing Intelligence — D
Vorhandene Modelle zuerst testen, bei Bedarf geschützte Klone gezielt weitertrainieren; Solo-Zertifikat ≠ Rennzertifikat.

### D15.5.2 · Race Perception — D
Nur D08/D09 Beobachtung; keine Rangliste, Gegnersteuerbefehle oder privilegierte Karte; spätere Sensorforschung eigener Vertrag.

### D15.5.3 · Race Start Capability — D
Faire GO-Reaktion aus verschiedenen Gridplätzen, keine vorprogrammierte versteckte Starthilfe.

### D15.5.4 · Following Intelligence — D
Abstand/Relativgeschwindigkeit/Kontakte diagnostizieren; keine starre Abstandsvorschrift; später Lernvarianten.

### D15.5.5 · Overtaking Intelligence — D
Echter relativer Positionswechsel aktiver Fahrer; kein Reset/DNF/Shortcut; gezielte Manövertests.

### D15.5.6 · Defensive Intelligence — D
Regelkonformes Positionhalten, kein Belohnen absichtlicher Kollision; spätere Steward-Regeln.

### D15.5.7 · Traffic Intelligence — D
2–4 Fahrzeuge kontrolliert testen; vorhandene Objektplätze, später Attention/GNN.

### D15.5.8 · Hazard Response — D
Stehende/langsame Gegner, Bremsen/Ausweichen/Self-Recovery; Hilfscontroller klar gekennzeichnet.

### D15.5.9 · Racing Curriculum — D
Solo→Following→Overtake→Duel→kleines Feld; Klone schützen, segment re-eval, Solo-Regression.

### D15.5.10 · Race Fitness — D
D10 Referenz plus neue versionierte Variante, Erfolgshierarchie geschützt; siehe Fitnessvertrag.

### D15.5.11 · Opponent Library — D
Frozen Modelle und gekennzeichnete programmierte Fixtures; feste Gegneridentitäten pro Versuch.

### D15.5.12 · Competitive Learning — D
Fokaler Kandidat gegen eingefrorene Gegner; historische Self-Play-Phasen später, Koevolution nicht Pflicht.

### D15.5.13 · Competitive Benchmark — D
Paarung, ausgewogene Gridplätze, feste Bedingungen, gemeinsame Welt als Beobachtungseinheit.

### D15.5.14 · Driving Style — D
Gemessenes Verhalten, Schwierigkeit, Fähigkeit und Ziel getrennt; keine künstlichen Fehler.

### D15.5.15 · Race Capability Gate — D
24 finale Fälle: 12 Zweier/12 Vierer; >=18/24, >=8/12 je, 120s; schwere Kontakte >=10m/s null, >=80% erfolgreiche kontaktclusterfrei; Solo-Nachweis; optional 8/12 Überholen.

### D15.5.16 · Research Budget — D
12 summierte Maschinenstunden, 24000 reguläre fokale Auswertungen, 300M Fahrzeugticks; 20% Zeit/Tickreserve.

### D15.5.17 · Super-KI Racing — D
Langfristig universelle adaptive Fahrkompetenz, Gedächtnis, Planung, Wetter, Verkehr, Hindernisse; keine dauerhafte Architekturgrenze.

### D15.6.1 · Race Ruleset — D
Standard, Casual, Custom; eingefroren und rekordrelevant; Standard keine externe Recovery.

### D15.6.2 · Track Limits — D
Zertifizierte Gültigkeit schützen; Gras allein nicht ungültig; spätere Track-Limits eigener Vertrag.

### D15.6.3 · Incident Evaluation — D
Physische Fakten ≠ sportliche Schuld; konservatives KI-Gate unabhängig.

### D15.6.4 · Penalty System — D
Warnung, ungültige Runde, Zeitstrafe/DSQ Datenmodell; nur geprüfte Auslöser aktiv; Rohzeit getrennt.

### D15.6.5 · Race Signals — D
GO, Zielflagge, Wrong-Way, informative Gelb/Blau; keine versteckte KI-Flageingabe.

### D15.6.6 · Start Integrity — D
Vor GO kein Fortschritt und kein aufgeladener Controller; spätere echte Frühstarts separat.

### D15.6.7 · Wrong-Way/Inactivity — D
Warnung >2s bei Streckenbewegung rückwärts >1m/s; 15s ohne Fortschritt Hinweis; keine automatische Trainings-NoProgress-Strafe.

### D15.6.8 · Recovery Permission — D
Free Drive/Practice/Casual/Custom ausdrücklich; Standard/Time Trial/Holdout extern verboten.

### D15.6.9 · Safe Recovery — D
Kollisionsfreie gültige Position ohne Fortschrittsgewinn, Controllerreset, Runde ungültig, frühere Runden schützen; bei keiner Position ablehnen.

### D15.6.10 · Retirement — D
Withdraw/DSQ am Tickübergang aus aktiver Physik/Sensorik; Resultat erhalten; Fault gemeinsam fail closed.

### D15.6.11 · Deadlines — D
Academy Hauptfrist 120s*N+120s; danach kein regulärer Sieger falls keiner fertig; Finishing max120s; Zeitrennen Sollzeit plus max120s für Führenden, dann max120s Finishing.

### D15.6.12 · Steward Intelligence — D
Objektive Ereignisse jetzt, spätere begründete Schuld-/Flaggenanalyse und Unsicherheit.

### D15.7.1 · Final Result — D
Finisher nach Runden/Wertungszeit, DNF nach gültigen Runden/Fortschritt, DNS/DSQ ohne sportlichen Rang; Fault nicht offiziell.

### D15.7.2 · Results Dashboard — D
Rang, Start, Fahrer, Fahrzeug, Runden, Status, Zeit/Gap, beste gültige Runde; Details optional.

### D15.7.3 · Lap/Sector Performance — D
Kompakte Historie, Bestzeit, Median, Streuung; Bestsektoren gültiger Runden; theoretische Idealzeit gekennzeichnet.

### D15.7.4 · Record Compatibility — D
Track/Route, Fahrzeug, Physik, Regeln, Timing, Interaktion, Hilfen, Startkontext; Modellvertrag als Herkunft.

### D15.7.5 · Statistics Registry — D
Position, Distanz, Geschwindigkeit, Kontakte, Gras, Recovery; echtes Überholen mit stabiler neuer Reihenfolge >=1s, keine DNF/Reset-Gewinne.

### D15.7.6 · Player Performance — D
Stabile lokale Identität, Daten für D17, Quoten mit definiertem Nenner; freie Fahrt nicht als Rennen zählen.

### D15.7.7 · AI Performance Registry — D
Modellversionsgebunden, Training/Validierung/Spiel getrennt, Ressourcen separat.

### D15.7.8 · Record Eligibility — D
Reguläre technisch gültige Session, gültige Runde; DNF kann vorherige gültige Runde behalten; DSQ/Cancel/Fault keine neuen regulären Rekorde.

### D15.7.9 · Result Storage — D
D13 atomar/idempotent; eindeutige Session-ID, Ergebnis berechnet vs gespeichert; keine geschützten Artefakte löschen.

### D15.7.10 · Evidence Export — D
CSV und versioniertes JSON, sichere Formelfelder, Import keine ungeprüften Rekorde; kein vollständiger Replay-Anspruch.

### D15.7.11 · Competition Framework — D
Stabile IDs für spätere Karriere, Ligen, Ratings, Meisterschaften, Online-Anti-Cheat.

### D15.8.1 · Shared Simulation Architecture — D
Ein Core für Race/Training/Free Drive, keine zweite Physik; Solo-Referenzen schützen.

### D15.8.2 · Atomic Tick Pipeline — D
Befehle, gleiche Snapshot-Wahrnehmung, Controller, Physik, Gates/Timing, Regeln, Commit; 60Hz/30Hz.

### D15.8.3 · Execution Modes — D
Mensch Echtzeit; AI Live/Accelerated/Headless 1/2/5/10/25/50/Max; tatsächliche Rate anzeigen.

### D15.8.4 · Rendering Separation — D
Interpolation, max8 Catch-up als Ausgangspunkt; 60FPS Ziel, 30 Mindestziel definiert; keine Ticks heimlich überspringen.

### D15.8.5 · Session Ownership — D
Eine aktive Simulation inkl. RAM-pausiertem Training; Wechsel nur nach sicherem Stop/Suspend; read-only Ansichten.

### D15.8.6 · Compute Strategy — D
Profiling, konservative Broadphase, Float64, gemeinsame Gewichte; SIMD/GPU später mit Nachweisen.

### D15.8.7 · Resource Capability — D
D12 Worker/RAM-Profile; Grafik getrennt; 8 Standard/16 Ziel, ehrliche verfügbare Kapazität.

### D15.8.8 · Benchmark Protocol — D
1/2/4/8/16, warmup, >=3 Wiederholungen >=5s, normal/dicht/Kontakte; >15% Regression untersuchen.

### D15.8.9 · Reproducibility — D
Same runtime exakt; Node/Browser numerisch nach altem Vertrag plus Ergebnisprüfung; Eingaben tickbezogen.

### D15.8.10 · Long-Run Strategy — D
20 reale min sichtbar, 2h headless neuer Rennpfad; kurze Tests tagsüber, Nachweisreuse nur Impact-geprüft.

### D15.8.11 · Competitive Evaluation — D
02C/02D Coordinator/Evolution reuse, fokaler Kandidat pro Welt, feste Gegner, kanonischer Commit.

### D15.8.12 · Runtime Integration — D
Typisierte Sessionbefehle, IDs, Snapshot/Ereignisse, Modellregistry, atomare Ergebnisse; bounded Trace.

### D15.8.13 · Race Foundation Gate — D
Regressionen, technische Pflichten, separate Model Readiness; TR und unabhängiges Review.

### D16.1.1 · Mode System — D
Free Drive, Practice, Time Trial, PvAI, AIvAI, Custom, Training Lab; Spectator Beobachtungsrolle.

### D16.1.2 · Mode Registry — D
Komposition Session/Ziel/Teilnehmer/Regeln/Interaktion/Timing/Recovery/Eligibility.

### D16.1.3 · Navigation — D
Drive, Race, Lab, Models, Records funktional; finales Design 03C; Navigation beendet kein Training.

### D16.1.4 · Presets and Setup — D
Quick/Advanced dieselbe validierte Konfiguration, fehlende Inhalte explizit.

### D16.1.5 · Shared Capabilities — D
Steuerung, Kamera, HUD, Sessionkontrolle gemeinsam; Modusberechtigungen zentral.

### D16.1.6 · Mode Eligibility — D
Regulär, assisted, experimentell anhand effektiver Regeln/Ereignisse statt Menünamen.

### D16.1.7 · AI Lifecycle — D
Erstellen/klonen/trainieren/analysieren/speichern/einsetzen; immutable offizielle Versionen.

### D16.1.8 · Availability — D
Fehlende zertifizierte Modelle sperren regulären Modus mit Grund; Custom geeignete Forschungsmodelle.

### D16.1.9 · Session Transition — D
Rematch/Edit/Results/Inspect/Clone mit neuen IDs und Speicherstatus.

### D16.1.10 · Expansion Framework — D
Spätere Welt/Traffic/Multiplayer/Karriere modular; keine Vorabimplementierung.

### D16.2.1 · Driving/Practice — D
Free Drive ohne Ziel, kompaktes HUD; Practice gezielte Messungen und Szenarien; gleiche Physik.

### D16.2.2 · Driving Setup — D
Quick GT-01/Academy, Advanced kompatible Starts/Controller/HUD/Recovery/Ziele, spätere Strecken.

### D16.2.3 · Flexible Objectives — D
Free Drive bis bewusstes Ende/Fault; Practice optional Zeit/Runden; begrenzte Puffer; kein D10-Limit.

### D16.2.4 · Human Input — D
Vorhandene Tastatur/Controller, tickgebundene Eingaben, Fokusverlust löst Tasten; Geräte später.

### D16.2.5 · Driving Cameras — D
Follow/Free/Overview, Zoom; keine Physik-/Sensoränderung.

### D16.2.6 · Practice Scenarios — D
Academy Solo unverändert; kompatible 02D Startfälle, validierter vollständiger Anfangszustand.

### D16.2.7 · Practice Reset — D
Recovery, Szenario-Wiederholung und neuer Session-Restart getrennt; Time Machine später.

### D16.2.8 · Driving Telemetry — D
Echte Soll-/Ist-Werte, vLong/vLat, Gier, Material/Kräfte nur falls simuliert; keine erfundenen Daten.

### D16.2.9 · Vehicle Test Lab — D
Vorhandene Kalibrierung, 0–100/Bremsen/geeignete Physiktests, Fixture klar; Garage später.

### D16.2.10 · AI Practice — D
Immutable Modelltest, Inspektor, ggf. Headless/Accelerated; keine Evolution/Holdout-Ersatz.

### D16.2.11 · Interactive Scenarios — D
Geeignete Mehrfahrzeugfixtures; kontrollierte Begegnung; später Hindernis-/Verkehrseditor.

### D16.2.12 · Driving Results — D
Fahrzeit, Distanz, Runden, Kontakte; Practice-Kontext, bounded Traces, keine regulären Rekorde.

### D16.3.1 · Time Trial Objectives — D
Single Lap und Continuous; keine physischen Gegner; spätere Punkt-zu-Punkt/Sektorformate.

### D16.3.2 · Start Contract — D
Erste zertifizierte Überfahrt öffnet Timing; Anfahrt separat; stehende/rollende Folgekontexte getrennt.

### D16.3.3 · Validity Gate — D
D10/D15 Gates, kein externer Reset, keine Abkürzung; Gras/Kontakt nicht automatisch ungültig.

### D16.3.4 · Finalization — D
Finish Session übernimmt vollständige gültige Runden nach Save; Cancel/Discard/Fault nicht; unvollständige Runde ignorieren.

### D16.3.5 · Personal Best — D
Stabile Spieler-ID, konkrete Runde und Kontext; nur schnellerer berechtigter Rekord ersetzt, Gleichstand behält Herkunft.

### D16.3.6 · Ghost System — D
PB-Ghost plus kompatible optionale Referenz; nur visuell, kein Collider/Neuron/Sensor.

### D16.3.7 · Ghost Recording — D
30Hz bestätigte Pose, exakte Start/Zielzeiten und Fortschrittsindex, bounded, Integrität; später Replay separat.

### D16.3.8 · Delta Timing — D
t_now minus Referenz am gleichen zertifizierten aktuellen Fortschritt; erste gültige Referenzpassage, kein High-Water des Fahrers.

### D16.3.9 · Sector Potential — D
D15.3 drei Academy-Sektoren, Bestsektoren nur aus gültigen Runden, Idealzeit hypothetisch.

### D16.3.10 · Leaderboard — D
Lokale vergleichbare Kategorien, Human/AI getrennt, historische Kontexte erhalten, keine Import-Fakes.

### D16.3.11 · Human vs AI Benchmark — D
Historische G31/schnellster/Starter nur tatsächlich verfügbare kompatible Modelle/Ghosts; keine Gewichtsänderung.

### D16.3.12 · Future Challenges — D
Seed-Challenges, Rallye, KI-Coach, Online-Ghosts und lange Routen später.

### D16.4.1 · Quick Race — D
5 Runden, 8 inkl. Human, GT-01, kompatible Strecke, seeded Grid, Standard; nur valide Modelle/Kapazität.

### D16.4.2 · Opponent Selection — D
Automatisch nach belegter Fähigkeit, manuelle Modelle/Gruppen; Mehrfachinstanz erlaubt.

### D16.4.3 · Custom Intelligence — D
Kompatible eigene/importierte Modelle in Custom/Research; offizielle Zertifizierung separat.

### D16.4.4 · Difficulty Selection — D
Nur belegte Stufen, keine künstlichen Leistungsvorteile; Details D16.7.

### D16.4.5 · Fairness — D
Gleiche Fahrzeugphysik, keine Rubber-Banding-/Hidden-Info-Tricks; asymmetrisch ausdrücklich.

### D16.4.6 · Assistance — D
Vorhandener Controller/Recovery, spätere ABS/TC/ESP/Coaching getrennt, Rekordkontext.

### D16.4.7 · Awareness HUD — D
Rang, Runden, Zeit, Gaps, Signale, Fahreridentität, Overview; echte Daten.

### D16.4.8 · Player Error — D
Physikfolgen, Gegner fahren weiter; Casual Recovery nur erlaubt; keine permanenten Schäden.

### D16.4.9 · Player Outcome — D
Auch Niederlage/DNF vollständig darstellen; PB separat bei Berechtigung.

### D16.4.10 · Rematch — D
Same Setup, New Grid, Edit; neue Session-ID; gespeicherte Ergebnisse schützen.

### D16.4.11 · Driver Handover — D
Keine Controllerwechsel im gewerteten Rennen; später experimentell/Endurance separat.

### D16.4.12 · Future Human AI — D
Rivalen, Coach, Trainingspartner, offene Welten; Zielabhängigkeit Race vs Traffic.

### D16.5.1 · AI Competition — D
1v1, Mehrfahrzeug, Runden/Zeit, bis validierte 16; freie Rennen vs Benchmark.

### D16.5.2 · Competition Roster — D
Historische/offizielle/forschende Modelle mit ID und eingefrorener Version; Kompatibilität.

### D16.5.3 · Paired Protocol — D
Mindestens 2 Duelle getauschte Starts; Rotation für Felder, mehrere Szenarien bei belastbaren Aussagen.

### D16.5.4 · Series — D
Vorlagen 2/4/8/16, max32 Sessions pro Auftrag; vorab eingefroren, Fehler stoppt, Resultate geschützt.

### D16.5.5 · Speed Control — D
1/2/5/10/25/50/Max, reale Rate separat, keine Skips.

### D16.5.6 · Render Independent — D
Live/Accelerated/Headless gemeinsamer Pfad; Live-Wechsel nur bei sicherem Nachweis, sonst getrennte Startoptionen.

### D16.5.7 · Spectator Cameras — D
Follow/Free/Overview, Fahrerwahl, Leader-Follow möglich, später Highlights.

### D16.5.8 · Competitive Inspector — D
D12 Inspektoren, 1 Detailtrace/2 kompakte Vergleiche, echte Werte, bounded.

### D16.5.9 · Debug Step — D
Pausiertes KI-Rennen: ein vollständiger 60Hz Welt-Tick, KI nur bei fälligem 30Hz Schritt.

### D16.5.10 · Competitive Dashboard — D
Siege, Ränge, Zielankünfte, Runden, Kontakte, Überholen, Ressourcen, n/Verteilung; kein universeller Score.

### D16.5.11 · Competition Lifecycle — D
Spielrace, Benchmark, Validierung, Evolution getrennt; nur explizites Training verändert Nachkommen.

### D16.5.12 · Intelligence League — D
Später Ligen, Self-Play, Koevolution, diverse Gegner, Generalisierung, keine 03A-Pflicht.

### D16.6.1 · Advanced Configuration — D
Standard/Advanced dieselbe Config; nur implementierte Optionen; später Sandbox.

### D16.6.2 · Race Objectives — D
1–100 Runden, Zeit 1–60 sim min; Presets 1/3/5/10/20; Deadline-Vertrag; spätere längere Formate.

### D16.6.3 · Roster Builder — D
2–16 insgesamt innerhalb validierter Kapazität, max1 Human Foundation; Gruppen/Name/Farbe/Instanzen.

### D16.6.4 · Content Assignment — D
Tatsächliche Track/Route/Vehicle-Versionen; GT-01; Kompatibilität; asymmetrisch getrennt.

### D16.6.5 · Custom Grid — D
Seeded, manuell, Rotation; geometrisch geprüft.

### D16.6.6 · Ruleset Editor — D
Standard/Casual/Custom, erlaubte Limits/Recovery/Interaktion; zertifizierte Gültigkeit nicht ausschaltbar.

### D16.6.7 · Interaction Setup — D
Physisch, geeignete kontaktfreie unabhängige Fahrer, Ghost separat; externe Recovery optional.

### D16.6.8 · Seed System — D
Sessionseed plus getrennte RNG-Domänen; später World/Weather/Traffic; vollständige Konfiguration.

### D16.6.9 · Execution Setup — D
Human 1x, KI beschleunigt/headless, Profile und Zeitprognose; Forschung vs Privatspiel getrennt.

### D16.6.10 · Preset Registry — D
Benannte lokale Vorlagen, versionierter Transfer, Modell-/Content-Referenzen statt automatische Einbettung; D13-Prüfung.

### D16.6.11 · Preflight — D
Live Validation + autoritative Startprüfung, Vorschläge nicht heimlich anwenden; immutable effective config.

### D16.6.12 · World Sandbox — D
Später Weltgröße, Seed, Breiten, Routen, Höhen, Kreuzungen, Hindernisse, Wetter/Traffic/Damage; eigene Verträge.

### D16.7.1 · Difficulty Classification — D
Gemessene Rennleistung/Zuverlässigkeit/Kontakt/Tempo im Kontext, nicht nur Fitness.

### D16.7.2 · Difficulty Registry — D
Nur tatsächlich belegte Stufen; ggf. nur eine Foundation; später weitere.

### D16.7.3 · Calibration — D
Gepaarte Rennen/Startrotation; separate Entwicklungsdaten, keine Holdout-Optimierung.

### D16.7.4 · Capabilities/Style/Objectives — D
Fähigkeit, Fahrstil, Stärke, Fahrziel getrennt; Super-KI adaptiv später.

### D16.7.5 · Opponent Composition — D
Einheitlich, gemischt, individuell, tatsächliche Modelle vor Start sichtbar/frozen.

### D16.7.6 · Adaptive Challenge — D
Zunächst Empfehlungen, später zwischen Sessions optional; keine Mid-Race Manipulation.

### D16.7.7 · Asymmetric Competition — D
Explizite spätere Handicaps/Fahrzeuge/Startabstände, eigener Kontext.

### D16.7.8 · Challenge Objectives — D
Gültige Zielzeit, Duellsieg, gültige Runden; kontaktfrei/recovery nur wenn belegbar; spätere Seed/Traffic/Wetter.

### D16.7.9 · Achievements — D
Erfolg/Gültigkeit/Leistungsstufen getrennt; optionale Bronze/Silber/Gold; fehlende Daten blockieren.

### D16.7.10 · Content Access — D
Sandbox verfügbar ohne künstliche Sperren; Karriere-Level später getrennt; technische Verfügbarkeit bleibt.

### D16.7.11 · Accessible Racing — D
Practice/Free Drive/geeignete Gegner/klare Hinweise/Casual; spätere Hilfen sichtbar.

### D16.7.12 · Universal Challenge — D
Später unbekannte Gegner/Welten/Wetter/Fahrzeuge/Traffic/Hazards, keine garantierten Siege oder Crashfreiheit.

### D16.8.1 · Batch Preflight — D
02D Pflichtnachweise/Review/bedingter Merge/main CI; Model Readiness separat; finalen SHA/API-Diff prüfen.

### D16.8.2 · Implementation Plan — D
Abhängigkeiten: shared world, roster, lifecycle, timing, rules/results, Forschung und unabhängige Modi, QA/Release.

### D16.8.3 · Race Fitness Contract — D
D10 Referenz, Rrace=800P+10A+15K+75PQ+100PC; C nur eigene gültige Ankunft ohne Fahrzeugkontakt; gültig nachkommende Gegner / alle festen Gegner; Erfolgshierarchie unverändert.

### D16.8.4 · Scenario/Curriculum — D
Academy 2er/4er, Starts/Follow/Überholen/Bremsen; 120s fokale Frist, gültiger Umlauf, gemeinsames Ende für Bonus; neue Segmente re-eval.

### D16.8.5 · Research Matrix — D
R0 frozen, R1/R2/R3 je4096, R4 8192, R5 optional2048; Pop64, 2 Szenarien je Kandidat, Seeds301/302 und401/402, Budgetbindend.

### D16.8.6 · Candidate Freeze — D
24 separate Dev-Fälle (12/12), max2 eingefrorene Kandidaten regulär/optional Spezialist; vor Holdout fixieren.

### D16.8.7 · Promotion Gate — D
18/24, >=8/12 je, 120s, 0 schwere Kontakte >=10m/s, ceil(.8*success) kontaktfreie erfolgreiche; Solo erneut validieren bei geändertem Genom.

### D16.8.8 · Overtaking/Difficulty — D
12 separate Überholtests 4 Gerade/4 Kurve/4 Ausgang, >=8, stabile Ordnung >=1s, ausreichender Abschlussabstand; Difficulty separate Paarung.

### D16.8.9 · Physics Regression — D
FD/GT01/02B schützen, Kontakte Winkel/Tempo/Wand/Kette/Schleudern, numerische Stabilität und Movement Integrity.

### D16.8.10 · Execution Parity — D
Same-runtime exakt, Node/Browser Toleranz plus Events, Pause/Step/stale/fault atomar.

### D16.8.11 · Game Mode Matrix — D
Alle Modi, Start/Laufzeit/Berechtigung/Ende/Fault, fehlende Modelle, Spectator/Series und Trainingsregression.

### D16.8.12 · Ghost/Record Integrity — D
30Hz + genaue Grenzen + Fortschritt; max120000 reguläre Samples und 8MiB pro Aufnahme; Rekord bleibt bei Ghost-Limit.

### D16.8.13 · Data Integrity — D
D13 Storage/ID/Fingerprint/Idempotenz, Crash/Quota/Series/Preset/CSV; protected archives.

### D16.8.14 · Performance Capacity — D
1/2/4/8/16, >=3 Wiederholungen, 8er Referenz median>=30FPS, P95<=50ms, Ziel60FPS, reale Echtzeit; >15% Regression untersuchen.

### D16.8.15 · Long-Run Evidence — D
20min sichtbarer Mehrfahrzeugbetrieb, 2h real headless, alte 02C 2h nicht vollständig; gemeinsame Abdeckung nur bei tatsächlich getesteten Pfaden; Impact-Reuse.

### D16.8.16 · Compute Scheduling — D
Nachtläufe bevorzugt, Prognose/Unsicherheit, sichere CP, 12h/24k/300M summiert, technische Tests getrennt, keine doppelte Buchung.

### D16.8.17 · Two Gates and Handover — D
Technical vs Model Readiness, unabhängiges Review und bedingter Merge erst nächster A-Auftrag, TR01–08; First Release blockiert ohne geeigneten Starter.

### D16.8.18 · Continuity Package — D
192 Entscheidungen, Masterplan, Aufgaben/Testmatrix/Fitness/Research/Budget/Review, Zukunft inklusive Karriere, GRID, Traffic, Super-KI, Physik/Welten.
