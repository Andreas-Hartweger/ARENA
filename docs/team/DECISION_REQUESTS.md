## Entscheidungen

### DR-03A-001 · entschieden am 29.11.2026 · Reichweite von AC-A205

Bezugsstand `9f19216213ebe8ed3d13121fd3322d38375adcba`. Der historische D10-Vertrag definiert 4225 als Untergrenze bei vollständiger Anfahrt und ausdrücklich 4215 bei P=K=1 und A=0. Die Formel in v0.12 definiert weiterhin A als Anteil der gültigen Anfahrt und nennt 4125 bei P=A=K=1. Die Kurzfassung AC-A205 nennt das Erfolgsminimum ohne diese Bedingung. [D10 §1 und §3](../first-evolution/specification/FITNESS_ENGINE_SPEC.md) · [Rennfitness](../racing-game-modes/specification/RACE_FITNESS_RESEARCH_SPEC.md) · [AC-A205](../racing-game-modes/specification/BATCH-03A_TESTS.md)

Reproduktion mit `node_modules/.bin/vitest.cmd run tests/racing/evaluation.test.ts` im Test „certifies the entire Academy lap“. Der Weg von −8 bis −4 m ist akzeptiert, eine simulierte reine Kontaktkorrektur überbrückt 2 m. Ab −2 m führt der Prüffall echte Streckenprojektionen durch das Starttor und sämtliche Academy-Tore bis ins Ziel aus. Das Ledger bestätigt eine Runde, P=K=1 und A=0,75. An der zulässigen Rechengrenze Q=C=0 folgen 4122,5 bzw. 4222,5. Q=0 ist hier eine Prüfung der Formelgrenze. Die tatsächliche Fahrqualität eines Trainingsmodells wurde dabei nicht gemessen.

A delegierte die Entscheidung im Hauptchat („Musst du wissen“). B legt AC-A205 gemäß dem ausgeschriebenen Vertrag aus. Für P=K=A=1 beträgt die Untergrenze 4125, bei P=K=1 und A=0 beträgt sie 4115. D10 bleibt bei 4225 und 4215 unter denselben Bedingungen. Der vollständige Rundenerfolg dominiert weiterhin den Fehlversuch. Die Formel, die tatsächlich gutgeschriebenen Meter und der gepaarte R1/R2-Vergleich bleiben unverändert. Der Regressionstest auf `97e8662` prüft beide vollen Anfahrten sowie den korrigierten Fall. Alle 280 Tests und der Produktionsbuild bestanden.

### DR-02B-001 · FIT-001 / EV-003 · entschieden am 27.11.2026

Reproduktion auf `0da4604`: Bei N = 9.007.199.254.740.991, S = 0, L = N−3 bzw. N−2, A = 1, P = K = L/N und fehlerfreier Balanced-Fahrt liefert JavaScript für beide Stufen denselben Float64-Gesamtwert. Die Schrittweite der Darstellung übersteigt dort den rechnerischen Abstand einiger benachbarter Stufen.

A wurde die Wahl zwischen einer begrenzten Rundenzahl, einer erweiterten Vergleichsdarstellung und einer offenen Einschränkung vorgelegt. Der Auftraggeber delegierte die Entscheidung ausdrücklich. B setzt den vorgeschlagenen Bereich 1–1.000.000 für Aufgabenvertrag, Ledger und Fitness-API ein. Beim größten Erfolg bleibt F unter 2,21 Milliarden. Die Float64-Schrittweite beträgt dort weniger als 0,000001 gegenüber dem garantierten Stufenabstand von mindestens 100. Größere Aufgaben werden vor der Auswertung abgewiesen. Referenzlauf, Gewichte und Formel bleiben identisch. Die Entscheidung präzisiert D10.4.1 und D10.6.1 gegenüber den unveränderten Paketoriginalen.

25.11.2026 · PRE-01 · Entschieden durch A und B. Gemeinsame D00/G07-Abnahme und Freigabe von Batch 02A laut Rückmeldung im Übergabelog.

### FI-003 · Anschluss unter der Fahrzeugnase · entschieden am 25.11.2026

Auf der Mittellinie liegt der lokale Anker 2,20 m hinter dem Frontsensor. Eine strikte Front-Halbraumprüfung schon am Anker würde auch auf der freien Geraden sämtliche Vorschaupunkte verwerfen. Der Auftraggeber delegierte die Entscheidung zur lokalen Verbindung ausdrücklich an die Umsetzung. Der Anschluss darf innerhalb der eigenen nachgewiesenen Fahrzeugkontur liegen und muss sowohl vom lokalen Ursprung als auch von der Frontmitte frei von Verdeckung sein. Jeder ausgegebene Punkt muss separat die frontale Sicht- und Reichweitenprüfung bestehen. Die Sichtbeweise für den übrigen Verlauf bleiben erforderlich. Umsetzung und Messbasis: `b1995a3`.

## 27.11.2026 · SYS-03, Headless-Dauerprüfung

A hat den Prüfpunkt mit einer Soll-Dauer von **2 Stunden** ausdrücklich als erledigt geschlossen und den zuletzt gestarteten Endabnahmelauf abbrechen lassen. Dessen letzte Stichprobe erfasste 50,08 s. Die beiden Vorläufe sind mit 96 min 7 s und 58 min 48 s getrennt protokolliert. Es besteht kein offener Antrag auf eine Änderung der Produktfunktionen. [Protokoll beim Ende der Läufe](../training-management/evidence/endurance/end.json)

## DR-02D-001 · PRE-D01 und SYS-03 · Durch A entschieden

Prüfstand `9d6baff2e9d5fa4b4861f387107e2412fec84de1`. A schloss SYS-03 in 02C nach Abbruch. Die Einzelmessungen betragen 96 min 7 s, 58 min 48 s und 50,08 s. Das v0.11-Gate verlangt belegte Pflichtprüfungen einschließlich Endurance. Die längere kalendarische Laufzeit des Referenzvergleichs enthält eine Rechnerunterbrechung und verwendet einen anderen Messaufbau.

A bestätigte im Auftragschat den geprüften Stand von PR #7 und die Übernahme des administrativen SYS-03-Abschlusses. PR #7 wurde als `e6a95a92b6241a750ba7fff599ff2dac123c3149` gemergt. Die [CI auf main](https://github.com/Andreas-Hartweger/ARENA/actions/runs/46073023305) sowie lokal `npm ci`, `npm run check` (233 Tests) und `npm run calibrate` bestanden. Die Kalibrierwerte stimmen mit der 02B-Referenz überein.
