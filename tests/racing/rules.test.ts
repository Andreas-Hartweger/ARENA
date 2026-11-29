import { expect, it } from 'vitest';
import { DriveWorld } from '../../src/game/world';
import { createTrack } from '../../src/tracks/track';
import { RaceIncidents } from '../../src/racing/incidents';
import { classify, DriverTiming } from '../../src/racing/timing';
import type { RaceEventData } from '../../src/racing/contracts';
const track = createTrack(),
  opts = ['a', 'b'].map((id, i) => ({
    id,
    startNumber: i,
    initialState: { positionM: { x: -8 - 7 * i, y: 70 } },
  }));
it('rejects an occupied recovery without changing any published state, removal clears physical presence', () => {
  const world = new DriveWorld(
    track,
    [opts[0], { ...opts[1], initialState: opts[0].initialState }],
    true,
    new Map(),
    true,
    true,
  );
  const before = world.frame;
  expect(world.recoverAtBoundary('a', 0)).toBe(false);
  expect(world.frame).toBe(before);
  expect(world.timeSeconds).toBe(0);
  expect(world.removeAtBoundary('b')).toBe(true);
  expect(world.recoverAtBoundary('a', -20)).toBe(false);
  expect(world.recoverAtBoundary('a', -8)).toBe(true);
  expect(world.frame.cars[0]).toMatchObject({
    recovery: 'accepted',
    lap: { valid: false, laps: 0 },
    state: { velocityMps: { x: 0, y: 0 } },
  });
  expect(world.frame.evaluation).toBeUndefined();
  expect(world.timeSeconds).toBe(0);
});
it('separates adjusted time, unranked exclusions and frozen DNF distance', () => {
  const drivers = ['a', 'b', 'c', 'd', 'e'].map(
    (id) => new DriverTiming(id, 0, 600, 8),
  );
  const [a, b, c, d, e] = drivers;
  a.finish(30);
  b.finish(31);
  a.penaltySeconds = 2;
  c.status = 'dnf';
  d.status = 'dsq';
  e.status = 'dns';
  c.accept(
    { kind: 'move', time: 1, distance: 4, delta: 4, fromS: 0, toS: 4 },
    0,
  );
  expect(
    classify(drivers).map((r) => [r.id, r.rank, r.rawTime, r.correctedTime]),
  ).toEqual([
    ['b', 1, 31, 31],
    ['a', 2, 30, 32],
    ['c', 3, null, null],
    ['e', null, null, null],
    ['d', null, null, null],
  ]);
  expect(c.distanceM).toBe(0);
});
it('requires stable cleared passes, distinguishes lapping and reset and avoids duplicate credit', () => {
  const world = new DriveWorld(track, opts, true, new Map(), true, true),
    frame = world.step(new Map());
  const drivers = new Map(
    opts.map((v) => [v.id, new DriverTiming(v.id, -8, 600, 8)]),
  );
  const [a, b] = [...drivers.values()];
  a.valid = b.valid = true;
  b.progressM = 50;
  const log: RaceEventData[] = [];
  const incidents = new RaceIncidents(drivers.values(), track);
  function sample(index: number) {
    const cars = frame.cars.map((c) => {
      const d = drivers.get(c.id)!,
        pose = track.sample(d.progressM);
      return {
        ...c,
        lap: { ...c.lap, s: d.progressM },
        state: {
          ...c.state,
          positionM: pose.position,
          headingRad: pose.heading,
        },
      };
    });
    incidents.accept({ ...frame, index, cars }, drivers, (e) => log.push(e));
  }
  sample(1);
  a.progressM = 55;
  sample(2);
  a.progressM = 49;
  sample(3);
  a.progressM = 56;
  sample(4);
  for (let i = 5; i < 64; i++) sample(i);
  expect(incidents.metrics('a').overtakes).toBe(0);
  sample(64);
  sample(65);
  expect(incidents.metrics('a').overtakes).toBe(1);
  a.laps = 1;
  sample(66);
  a.progressM = 48;
  sample(67);
  expect(log.filter((e) => e.kind === 'pass').map((e) => e.maneuver)).toEqual([
    'overtake',
    'lap',
    'unlap',
  ]);
  incidents.discontinuity('a', true);
  a.valid = false;
  sample(68);
  a.valid = true;
  a.progressM = 58;
  sample(69);
  sample(139);
  expect(incidents.metrics('a')).toMatchObject({ overtakes: 1, recoveries: 1 });
});
it('clusters simultaneous contacts, gives neutral warnings, preserves physics and sporting status', () => {
  const world = new DriveWorld(track, opts, true, new Map(), true, true);
  const frame = world.step(new Map()),
    drivers = new Map(
      opts.map((v) => [v.id, new DriverTiming(v.id, -8, 600, 8)]),
    );
  const log: RaceEventData[] = [],
    incidents = new RaceIncidents(drivers.values(), track);
  for (let i = 1; i <= 901; i++) {
    const contact = {
      start: (i - 1) / 60,
      end: i / 60,
      approach: 11,
      partners: ['wall-0', 'b'],
    };
    const evaluation = frame.evaluation!.map((s, k) => ({
      ...s,
      contacts: i <= 2 && k === 0 ? [contact] : [],
      travel:
        i <= 121
          ? [
              {
                kind: 'move' as const,
                time: i / 60,
                delta: -0.03,
                distance: 0.03,
                fromS: 0,
                toS: -0.03,
              },
            ]
          : [],
    }));
    incidents.accept({ ...frame, index: i, evaluation }, drivers, (e) =>
      log.push(e),
    );
  }
  expect(incidents.metrics('a')).toMatchObject({
    contactClusters: 1,
    vehicleClusters: 1,
    peakApproach: 11,
  });
  expect(
    log
      .filter((e) => e.kind === 'signal' && e.driver === 'a')
      .map((e) => e.kind === 'signal' && e.signal),
  ).toEqual(['yellow', 'wrongWay', 'inactive']);
  expect(drivers.get('a')!.status).toBe('running');
});
