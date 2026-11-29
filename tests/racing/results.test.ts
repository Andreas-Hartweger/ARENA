import { expect, it } from 'vitest';
import {
  eligibleLaps,
  recordContext,
  summarizeLaps,
} from '../../src/racing/results';
import {
  raceContracts,
  type RaceConfig,
  type RaceResult,
} from '../../src/racing/contracts';
import { RaceSession } from '../../src/racing/session';
const racer = {
  id: 'p',
  slot: 0,
  name: 'Driver',
  number: 7,
  color: '#aaccee',
  driver: { kind: 'human' as const },
};
const config: RaceConfig = {
  mode: 'continuousTrial',
  contracts: raceContracts,
  execution: 'live',
  objective: { kind: 'open' },
  interaction: 'physical',
  rules: 'standard',
  roster: [racer],
  seed: 0,
};
it('compares laps only within an explicit approach, model, interaction and physics contract', () => {
  const current = recordContext(config, racer, 1);
  expect(recordContext(config, racer, 2)).not.toBe(current);
  expect(
    recordContext({ ...config, interaction: 'isolated' }, racer, 1),
  ).not.toBe(current);
  expect(
    recordContext(
      {
        ...config,
        contracts: {
          ...raceContracts,
          physics: 'diagnostic-v2',
        } as unknown as typeof raceContracts,
      },
      racer,
      1,
    ),
  ).not.toBe(current);
  const neural = {
    ...racer,
    driver: {
      kind: 'neural' as const,
      version: 'version:one',
      genome: 'd'.repeat(64),
    },
  };
  expect(recordContext(config, neural, 1)).not.toBe(
    recordContext(
      config,
      { ...neural, driver: { ...neural.driver, version: 'version:two' } },
      1,
    ),
  );
  expect(summarizeLaps([])).toEqual({
    count: 0,
    median: null,
    spread: null,
    best: null,
  });
  expect(summarizeLaps([9, 8, 12, 8])).toEqual({
    count: 4,
    median: 8.5,
    spread: 4,
    best: 8,
  });
});
it('retains completed laps for a classified DNF, excludes DSQ/Practice and has no record after Cancel', () => {
  const s = new RaceSession(config);
  s.command({ session: s.id, sequence: 1, action: { kind: 'start' } });
  for (let i = 0; i < 180; i++) s.tick();
  s.command({ session: s.id, sequence: 2, action: { kind: 'finish' } });
  const real = s.result!,
    demo: RaceResult = {
      ...real,
      drivers: [
        {
          ...real.drivers[0],
          history: [{ lap: 1, seconds: 70, sectors: [20, 30, 20] }],
        },
      ],
      standings: [
        {
          ...real.standings[0],
          status: 'dnf',
          laps: 1,
          rawTime: null,
          correctedTime: null,
        },
      ],
    };
  expect(eligibleLaps(demo)).toHaveLength(1);
  expect(
    eligibleLaps({
      ...demo,
      standings: [{ ...demo.standings[0], status: 'dsq' }],
    }),
  ).toEqual([]);
  expect(
    eligibleLaps({ ...demo, config: { ...config, mode: 'practice' } }),
  ).toEqual([]);
  const discarded = new RaceSession(config);
  discarded.command({
    session: discarded.id,
    sequence: 1,
    action: { kind: 'cancel' },
  });
  expect(discarded.result).toBeNull();
});
