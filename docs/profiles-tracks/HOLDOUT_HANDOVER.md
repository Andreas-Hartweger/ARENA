# TRK-005 · Übergabe zur unabhängigen H1/H2-Prüfung

A übernimmt die unabhängige Verwahrung und Finalprüfung. Die privaten Streckendefinitionen und späteren Finalfälle bleiben bei A außerhalb des Entwicklungsrepos, der Runner-Datenverzeichnisse und des 03B-Hauptchats. B erhält für TRK-005 das erzeugte Prüfprotokoll mit den beiden Rohdatei- und Geometriehashes sowie As Bestätigung der unabhängigen Verwahrung. Der Geometrievertrag verlangt zwei eigenständige Strecken zwischen 500 und 900 m. [Vorgaben](specification/TECHNICAL_SPEC.md) · [Prüfplan](specification/BATCH-03B_TESTS.md)

## Eingabe auf As Prüfgerät

Für jede Strecke legt A eine eigene JSON-Datei nach Schema `arena.holdout-source.v1` an. Die Felder heißen `schema`, `role` (`H1` bzw. `H2`), `corners` (geordnete Tripel `[x, y, radius]` in Metern), `startDistance` in Metern, `corridor`, `gateFractions` und `sectorFractions`. Der Korridor erhält geordnete Knoten mit `at` zwischen 0 und 1 sowie positiven Halbbereiten und Auslaufbreiten in `left`, `right`, `leftRunoff` und `rightRunoff`. Die Knoten bei 0 und 1 haben dieselben Maße. Die Torliste beginnt bei 0, steigt streng und endet unter 1. Zwei streng steigende Sektorgrenzen liegen zwischen 0 und 1. H1 ist flüssig und asymmetrisch. H2 hat einen technischen Verlauf und variable Breite.

Auf dem sauberen Git-Checkout mit dem Validator aus dieser Übergabe führt A in Node.js 24 aus.

```powershell
node scripts/profiles-tracks/holdout-commitments.mjs '<absoluter privater H1-Pfad>' '<absoluter privater H2-Pfad>' '<absoluter Pfad zu commitments.json>'
```

Der Validator prüft Längenband, Verschiedenheit, Achtergrid, Vergleich des indizierten Raycasts mit der vollständigen Suche und je eine kontaktfreie technische Runde. `commitments.json` enthält den Quell-SHA und keine Streckendaten. A hält die beiden Eingabefassungen ab diesem Nachweis stabil. Das spätere Finalpanel und der Kandidaten-Freeze haben eigene Nachweise. [Validator](../../scripts/profiles-tracks/holdout-commitments.mjs)

## Übergabestatus

Offen sind As Prüfergebnis und die Bestätigung, dass B keinen Zugriff auf die Geometriedateien und privaten Fallparameter hat. Damit bleiben TRK-005 und der davon abhängige öffentliche technische Freeze offen. Die Tests des Prüfwerkzeugs verwenden ausschließlich technische Beispieldaten.
