import { expect, it } from 'vitest';
import { DriveWorld } from '../../src/game/world';
import { createTrack } from '../../src/tracks/track';
import { startState } from '../../src/training/scenarioStart';
import { paceCommand, type OpponentScript } from '../../src/racing/scenario';
import { EvaluationMetrics } from '../../src/racing/evaluationMetrics';
import { ProgressLedger } from '../../src/training/fitness';

it.each([
  {
    section: 'straight',
    leaderSpeed: 8,
    followerSpeed: 13,
    delay: 20,
    brake: 180,
    duration: 45,
  },
  {
    section: 'curve',
    leaderSpeed: 12,
    followerSpeed: 13,
    delay: 0,
    brake: 2000,
    duration: 45,
  },
])(
  'drives a certified $section pass and excludes an opponent already classified DNF',
  ({ section, leaderSpeed, followerSpeed, delay, brake, duration }) => {
    const track = createTrack();
    const policy: OpponentScript[] = [
      {
        kind: 'pace-v1',
        speedMps: leaderSpeed,
        laneM: 2,
        delayTicks: delay,
        brakeTick: brake,
        brakeDuration: duration,
      },
      {
        kind: 'pace-v1',
        speedMps: followerSpeed,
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
    const withdrawn = new EvaluationMetrics(world.frame, track);
    const passStations: { station: number; curvature: number }[] = [];
    let passes = 0,
      contacts = 0;
    for (
      let t = 0;
      t < 7200 && ledgers.some((l) => l.finishedAt === null);
      t++
    ) {
      const frame = world.step(
        new Map(
          world.frame.cars.map((c, i) => [
            c.id,
            paceCommand(track, c, policy[i], t),
          ]),
        ),
      );
      sports.accept(frame, stopped);
      withdrawn.accept(frame, new Map([['0', 0]]));
      const observed = sports.read('1').overtakes;
      if (observed > passes) {
        const car = frame.cars[1];
        const hit = track.project(car.state.positionM, car.lap.s);
        passStations.push({ station: hit.s, curvature: hit.curvature });
        passes = observed;
      }
      for (const [i, facts] of frame.evaluation!.entries()) {
        ledgers[i].accept(facts.travel);
        contacts += facts.contacts.length;
      }
      if ([delay, brake + 1, brake + duration].includes(t + 1)) {
        const v = frame.cars[0].state.velocityMps;
        speeds.set(t + 1, Math.hypot(v.x, v.y));
      }
    }
    if (delay) expect(speeds.get(delay)).toBe(0);
    expect(speeds.get(brake + duration)!).toBeLessThan(speeds.get(brake + 1)!);
    expect(contacts).toBe(0);
    expect(
      passStations.map(({ curvature }) =>
        curvature === 0 ? 'straight' : 'curve',
      ),
      JSON.stringify(passStations),
    ).toEqual([section]);
    expect(withdrawn.read('1').overtakes).toBe(0);
    expect(sports.read('1').overtakes).toBe(1);
    expect(sports.read('0').overtakes).toBe(0);
    expect(ledgers.map((l) => l.completed)).toEqual([1, 1]);
    expect(ledgers[1].finishedAt!).toBeLessThan(ledgers[0].finishedAt!);
  },
);
