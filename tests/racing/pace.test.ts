import { expect, it } from 'vitest';
import { DriveWorld } from '../../src/game/world';
import { createTrack } from '../../src/tracks/track';
import { startState } from '../../src/training/scenarioStart';
import { paceCommand, type OpponentScript } from '../../src/racing/scenario';
import { EvaluationMetrics } from '../../src/racing/evaluationMetrics';
import { ProgressLedger } from '../../src/training/fitness';

it('drives a certified two-lane pass, responds to a slow start and brakes without relocation', () => {
  const track = createTrack();
  const policy: OpponentScript[] = [
    {
      kind: 'pace-v1',
      speedMps: 8,
      laneM: 2,
      delayTicks: 20,
      brakeTick: 180,
      brakeDuration: 45,
    },
    {
      kind: 'pace-v1',
      speedMps: 13,
      laneM: -2,
      delayTicks: 0,
      brakeTick: 0,
      brakeDuration: 0,
    },
  ];
  const options = policy.map((p, i) => ({
    id: String(i),
    startNumber: i,
    initialState: startState(track, {
      version: 1,
      kind: 'road',
      stationM: -8 - 8 * i,
      lateralM: p.laneM!,
      headingRad: 0,
      speedMps: 0,
    }),
  }));
  const world = new DriveWorld(track, options, true, new Map(), true, true);
  const ledgers = world.frame.cars.map(
    (c) => new ProgressLedger(track.length, track.gates.length, 1, c.lap.s),
  );
  const sports = new EvaluationMetrics(world.frame, track),
    stopped = new Map<string, number | null>();
  const speeds = new Map<number, number>();
  let passed = false,
    contacts = 0;
  for (let t = 0; t < 7200 && ledgers.some((l) => l.finishedAt === null); t++) {
    const frame = world.step(
      new Map(
        world.frame.cars.map((c, i) => [
          c.id,
          paceCommand(track, c, policy[i], t),
        ]),
      ),
    );
    sports.accept(frame, stopped);
    for (const [i, facts] of frame.evaluation!.entries()) {
      ledgers[i].accept(facts.travel);
      contacts += facts.contacts.length;
    }
    if ([20, 181, 225].includes(t + 1)) {
      const v = frame.cars[0].state.velocityMps;
      speeds.set(t + 1, Math.hypot(v.x, v.y));
    }
    if (
      frame.cars[1].lap.s > frame.cars[0].lap.s + 6 &&
      frame.cars[1].lap.s < 65
    )
      passed = true;
  }
  expect(speeds.get(20)).toBe(0);
  expect(speeds.get(225)!).toBeLessThan(speeds.get(181)!);
  expect(contacts).toBe(0);
  expect(passed).toBe(true);
  expect(sports.read('1').overtakes).toBe(1);
  expect(sports.read('0').overtakes).toBe(0);
  expect(ledgers.map((l) => l.completed)).toEqual([1, 1]);
  expect(ledgers[1].finishedAt!).toBeLessThan(ledgers[0].finishedAt!);
});
