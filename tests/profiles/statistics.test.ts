import { expect, it } from 'vitest';
import {
  summarizePlayerActivity,
  type PlayerRaceFact,
} from '../../src/profiles/statistics';

it('keeps abandoned races in the denominator and excludes technical faults', () => {
  const outcomes = [
    ['finished', 1],
    ['finished', 1],
    ['finished', 2],
    ['finished', 3],
    ['dnf', null],
    ['dnf', null],
    ['dsq', null],
    ['abandoned', null],
    ['fault', null],
    ['fault', null],
  ] as const;
  const facts = outcomes.map(([verdict, rank], i): PlayerRaceFact => ({
    session: String(i),
    category: 'race',
    verdict,
    rank,
    started: true,
    eligible: true,
    validLaps: 0,
    contactClusters: 0,
    overtakes: 0,
  }));
  expect(summarizePlayerActivity(facts)).toMatchObject({
    starts: 10,
    eligibleStarts: 8,
    wins: 2,
    completions: 4,
    winRate: 2 / 8,
    completionRate: 4 / 8,
    dnf: 2,
    dsq: 1,
    abandoned: 1,
    faults: 2,
    simulatedSeconds: null,
    humanDistanceM: null,
    realSeconds: null,
  });
  expect(summarizePlayerActivity([])).toMatchObject({
    winRate: null,
    completionRate: null,
  });
});

it('keeps a measured standstill distinct from legacy measurements that are missing', () => {
  const activity = {
    schema: 'arena.human-driving.v1',
    started: true,
    ticks: 120,
    distanceM: 0,
    invalidLaps: 0,
  } as const;
  expect(
    summarizePlayerActivity([
      {
        session: 'free',
        category: 'drive',
        verdict: 'finished',
        rank: null,
        started: true,
        eligible: false,
        activity,
        validLaps: 0,
        contactClusters: 0,
        overtakes: 0,
      },
    ]),
  ).toMatchObject({
    simulatedSeconds: 2,
    humanDistanceM: 0,
    measuredSessions: 1,
    winRate: null,
  });
});
