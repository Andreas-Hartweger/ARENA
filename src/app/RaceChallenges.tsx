import { useState } from 'react';
import { defaultSetup, modeConfig, type RaceChoice } from '../racing/modes';
import { certifiedRaceModels, gameFieldLimit } from '../racing/releases';
import { recordContext } from '../racing/results';
import type { BestLap } from '../racing/bestLaps';
import type { Challenge } from '../racing/challenges';
import type { RaceConfig } from '../racing/contracts';
import { raceTime } from './RaceResults';

export function RaceChallenges({
  choices,
  bests,
  start,
}: {
  choices: RaceChoice[];
  bests: BestLap[];
  start: (c: RaceConfig, g: Challenge) => void;
}) {
  const [laps, setLaps] = useState(3);
  const trial = modeConfig(
      defaultSetup('singleTrial'),
      [],
      certifiedRaceModels,
      gameFieldLimit,
    ),
    pb = bests.find(
      (b) => b.context === recordContext(trial, trial.roster[0], 1),
    );
  const opponent = choices
    .filter((m) => certifiedRaceModels.has(m.version + '|' + m.genome))
    .slice(0, 1);
  return (
    <section>
      <h1>Herausforderungen</h1>
      <div className="race-setup">
        <h2>Runden abschließen</h2>
        <label>
          Gültige Runden{' '}
          <input
            type="number"
            min="1"
            max="100"
            value={laps}
            onChange={(e) => setLaps(e.target.valueAsNumber)}
          />
        </label>
        <button
          disabled={!Number.isInteger(laps) || laps < 1 || laps > 100}
          onClick={() =>
            start(
              modeConfig(
                {
                  ...defaultSetup('custom'),
                  field: 1,
                  objective: { kind: 'laps', laps },
                },
                [],
                certifiedRaceModels,
                gameFieldLimit,
              ),
              { kind: 'laps', laps },
            )
          }
        >
          Rundenziel fahren
        </button>
        <h2>Eigene Referenzzeit erreichen</h2>
        <p>
          {pb
            ? 'Zielzeit ' + raceTime(pb.seconds)
            : 'Dafür zuerst eine gültige menschliche Academy-Einzelrunde speichern.'}
        </p>
        <button
          disabled={!pb}
          onClick={() => {
            if (pb)
              start(trial, {
                kind: 'time',
                record: pb.record,
                seconds: pb.seconds,
                context: pb.context,
              });
          }}
        >
          Zeitaufgabe fahren
        </button>
        <h2>Duell gewinnen</h2>
        <p>
          {opponent.length
            ? opponent[0].name
            : 'Für das reguläre Duell fehlt ein Gegner mit Solo- und Rennfreigabe.'}
        </p>
        <button
          disabled={!opponent.length}
          onClick={() =>
            start(
              modeConfig(
                { ...defaultSetup('playerRace'), field: 2 },
                opponent,
                certifiedRaceModels,
                gameFieldLimit,
              ),
              { kind: 'duel' },
            )
          }
        >
          Duell fahren
        </button>
      </div>
    </section>
  );
}
