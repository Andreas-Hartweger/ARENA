import { it, expect } from 'vitest';
import type { CaseResult } from '../../src/research/validation';
import { racePerformance } from '../../src/racing/capability';
import { scenario, evaluate } from '../../src/training/episode';
import { fingerprint } from '../../src/runtime/fingerprint';
import { model, Genome } from '../../src/training/genome';

it('requires both field minima and rejects a single severe full-horizon contact even on an unsuccessful task', () => {
  const s = scenario(fingerprint, {
    task: { maxTicks: 1, graceTicks: 0 },
    race: {
      schema: 'arena.race.scenario.v1',
      scoring: 'race-v1',
      focal: 0,
      starts: [-8, -15].map((stationM, i) => ({
        version: 1,
        kind: 'road',
        stationM,
        lateralM: i ? 2 : -2,
        headingRad: 0,
        speedMps: 0,
      })),
      opponents: [
        {
          kind: 'pace-v1',
          speedMps: 8,
          delayTicks: 0,
          brakeTick: 0,
          brakeDuration: 0,
        },
      ],
    },
  });
  const g = Genome.initialize(model(s.modelSignature, [4]), 42, fingerprint),
    base = evaluate(s, g.brain());
  if (!base.ok || !base.race) throw Error('Missing diagnostic episode');
  const baseline = base;
  function check(
    duels: number,
    fields: number,
    clean: number,
    severe = false,
    wrongIdentity = false,
  ) {
    const expected = Array.from({ length: 24 }, (_, i) => ({
      id: 'fixture-' + i,
      effective: fingerprint(String(i)),
      group: i < 12 ? 2 : 4,
    }));
    let successes = 0;
    const actual: CaseResult[] = expected.map((row, i) => {
      const done = i < 12 ? i < duels : i - 12 < fields;
      if (done) successes++;
      return {
        ...row,
        genome: wrongIdentity && i === 0 ? 'other' : g.hash,
        result: {
          ...baseline,
          ok: true,
          reason: done ? 'completed' : 'timeout',
          tick: done ? 3600 : 7200,
          duration: done ? 60 : 120,
          lapTimes: done ? [58] : [],
          race: {
            ...baseline.race!,
            worldTicks: 7200,
            vehicleTicks: row.group * 7200,
            effective: row.effective,
            opponents: Array<number | null>(row.group - 1).fill(null),
            vehicleClusters: done && successes > clean ? 1 : 0,
            peakApproach: severe && i === 23 ? 10 : 0,
          },
        },
      };
    });
    return racePerformance({ expected, actual }, g.hash);
  }
  expect(check(8, 10, 15).raceQualified).toBe(true);
  expect(check(8, 9, 17).raceQualified).toBe(false);
  expect(check(7, 12, 19).raceQualified).toBe(false);
  expect(check(8, 10, 14).raceQualified).toBe(false);
  expect(check(8, 10, 18, true).raceQualified).toBe(false);
  expect(check(8, 10, 18, false, true).raceQualified).toBe(false);
});
