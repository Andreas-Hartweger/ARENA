import { describe, expect, it } from 'vitest';
import { measure, wallIndex } from '../../src/ai/geometry';
import { DriveWorld } from '../../src/game/world';
import { contractsForTrack, prepareRaceConfig } from '../../src/racing/config';
import { defaultSetup, modeConfig } from '../../src/racing/modes';
import { paceCommand } from '../../src/racing/scenario';
import { corners, startGrid } from '../../src/tracks/grid';
import { publicTracks } from '../../src/tracks/registry';
import { createTrack } from '../../src/tracks/track';
import { GT_01 } from '../../src/vehicles/vehicleDefinition';

describe('public track contracts', () => {
  it('registers precisely the three public routes', () => {
    expect(publicTracks.map((v) => v.id)).toEqual([
      'academy',
      'velocity',
      'apex',
    ]);
    expect(new Set(publicTracks.map((v) => v.geometryHash)).size).toBe(3);
  });

  it.each([
    {
      id: 'velocity',
      length: [1140, 1260],
      width: [12, 14],
      straight: [300, 350],
      target: 140,
      speed: 14,
    },
    {
      id: 'apex',
      length: [900, 1000],
      width: [9, 12],
      straight: [180, 220],
      target: 110,
      speed: 10,
    },
  ])(
    'binds, checks and physically drives $id',
    ({ id, length, width, straight, target, speed }) => {
      const entry = publicTracks.find((p) => p.id === id)!;
      const track = entry.geometry;
      const start = track.def.pieces[0];
      expect(start.kind).toBe('line');
      if (start.kind !== 'line')
        throw Error('Start must be on the main straight');
      expect(start.length).toBeGreaterThanOrEqual(straight[0]);
      expect(start.length).toBeLessThanOrEqual(straight[1]);
      expect(track.length).toBeGreaterThanOrEqual(length[0]);
      expect(track.length).toBeLessThanOrEqual(length[1]);
      expect(track.gates).toHaveLength(track.def.gateCount);
      expect(track.sectorStations).toHaveLength(2);
      expect(startGrid(track, 8, 4.5, 1.95)).toHaveLength(8);
      expect(
        track.barriers.every(
          ({ a, b, outerA, outerB }) =>
            Math.max(
              Math.hypot(a.x - b.x, a.y - b.y),
              Math.hypot(outerA.x - outerB.x, outerA.y - outerB.y),
            ) <=
            1 + 1e-8,
        ),
      ).toBe(true);
      const index = wallIndex(track);
      for (let i = 0; i < 32; i++) {
        const station = (i * track.length) / 32;
        const { left, right } = track.dimensions(station);
        const ray = {
          origin: track.sample(station).position,
          direction: track.sample(station).normal,
          range: 40,
        };
        expect(left + right).toBeGreaterThanOrEqual(width[0]);
        expect(left + right).toBeLessThanOrEqual(width[1]);
        expect(track.surfaceQuery(ray.origin)).toBe('asphalt');
        expect(measure(track, index, ray, [])).toEqual(
          measure(track, index, ray, [], true),
        );
      }
      const contract = contractsForTrack(entry.version, entry.route);
      const config = {
        ...modeConfig(defaultSetup('free'), [], new Set(), 8),
        contracts: contract,
      };
      expect(prepareRaceConfig(config).config.contracts).toEqual(contract);
      expect(() =>
        prepareRaceConfig({
          ...config,
          contracts: {
            ...contract,
            schema: 'arena.race.config.v2',
            geometryHash: '0'.repeat(64),
          },
        }),
      ).toThrow();

      const spawn = startGrid(track, 1, 4.5, 1.95)[0];
      const world = new DriveWorld(
        track,
        [
          {
            id: 'fixture',
            startNumber: 1,
            initialState: {
              positionM: spawn.position,
              headingRad: spawn.heading,
            },
          },
        ],
        false,
        undefined,
        true,
        true,
      );
      const script = {
        kind: 'pace-v1',
        speedMps: speed,
        delayTicks: 0,
        brakeTick: 0,
        brakeDuration: 0,
      } as const;
      let contacts = 0;
      for (
        let tick = 0;
        tick < target * 60 && !world.frame.cars[0].lap.laps;
        tick++
      ) {
        const frame = world.step(
          new Map([
            ['fixture', paceCommand(track, world.frame.cars[0], script, tick)],
          ]),
        );
        contacts += frame.events.length;
      }
      expect(world.frame.cars[0].lap.laps).toBe(1);
      expect(world.frame.cars[0].lap.last).toBeLessThan(target);
      expect(contacts).toBe(0);
    },
  );

  it.each([
    { id: 'velocity', minimumPeak: 42, brakeFraction: 0.68 },
    { id: 'apex', minimumPeak: 34, brakeFraction: 0.6 },
  ])(
    'accelerates across the start line and brakes before the first turn on $id',
    ({ id, minimumPeak, brakeFraction }) => {
      const track = publicTracks.find((entry) => entry.id === id)!.geometry;
      const straight = track.def.pieces[0];
      if (straight.kind !== 'line')
        throw Error('Start must be on the main straight');
      const lineLength = straight.length;
      const from = track.sample(5 - track.def.startDistance);
      const brakeAt = lineLength * brakeFraction - track.def.startDistance;
      const world = new DriveWorld(
        track,
        [
          {
            id: 'fixture',
            startNumber: 1,
            initialState: {
              positionM: from.position,
              headingRad: from.heading,
            },
          },
        ],
        false,
        undefined,
        true,
        true,
        true,
      );

      let peak = 0;
      let speed = 0;
      let station = 5 - track.def.startDistance;
      let contacts = 0;
      let braking = false;
      for (let tick = 0; tick < 1200 && (!braking || speed > 0.05); tick++) {
        braking ||= station >= brakeAt;
        const frame = world.step(
          new Map([
            [
              'fixture',
              {
                command: {
                  kind: 'analog',
                  request: {
                    throttle: braking ? 0 : 1,
                    brake: braking ? 1 : 0,
                    steering: 0,
                    direction: 'forward',
                  },
                },
              },
            ],
          ]),
        );
        const state = frame.cars[0].state;
        station = track.project(state.positionM, station).s;
        if (station > track.length / 2) station -= track.length;
        speed = Math.hypot(state.velocityMps.x, state.velocityMps.y);
        peak = Math.max(peak, speed);
        contacts += frame.events.length;
      }
      const lap = world.frame.cars[0].lap;
      if (process.env.ARENA_TRACK_EVIDENCE === '1')
        console.info(
          JSON.stringify({
            id,
            peak,
            speed,
            stop: station + track.def.startDistance,
            contacts,
            started: lap.started,
          }),
        );
      expect(braking).toBe(true);
      expect(peak).toBeGreaterThan(minimumPeak);
      expect(speed).toBeLessThanOrEqual(0.05);
      expect(station + track.def.startDistance).toBeLessThan(lineLength - 5);
      expect(contacts).toBe(0);
      expect(lap.started).not.toBeNull();
      expect(lap.valid).toBe(true);
    },
  );

  it.each(['velocity', 'apex'])(
    'passes a slower marked fixture in a separate lane on %s',
    (id) => {
      const track = publicTracks.find((entry) => entry.id === id)!.geometry;
      const fixtures = [
        { id: 'outside', station: -10, laneM: -2.25, speedMps: 16 },
        { id: 'inside', station: 0, laneM: 2.25, speedMps: 10 },
      ];
      const world = new DriveWorld(
        track,
        fixtures.map((fixture, index) => {
          const pose = track.sample(fixture.station, fixture.laneM);
          return {
            id: fixture.id,
            startNumber: index + 1,
            initialState: {
              positionM: pose.position,
              headingRad: pose.heading,
            },
          };
        }),
        true,
        undefined,
        true,
        true,
      );
      let touches = 0;
      for (let tick = 0; tick < 420; tick++) {
        const frame = world.step(
          new Map(
            fixtures.map((fixture) => [
              fixture.id,
              paceCommand(
                track,
                world.frame.cars.find((car) => car.id === fixture.id)!,
                {
                  kind: 'pace-v1',
                  laneM: fixture.laneM,
                  speedMps: fixture.speedMps,
                  delayTicks: 0,
                  brakeTick: 0,
                  brakeDuration: 0,
                },
                tick,
              ),
            ]),
          ),
        );
        touches += frame.events.length;
      }
      const [passing, passed] = fixtures.map(({ id }) => {
        const car = world.frame.cars.find((state) => state.id === id)!;
        return track.project(car.state.positionM, car.lap.s);
      });
      if (process.env.ARENA_TRACK_EVIDENCE === '1')
        console.info(
          JSON.stringify({ id, advance: passing.s - passed.s, touches }),
        );
      expect(passing.s - passed.s).toBeGreaterThan(5);
      expect(passing.lateral).toBeLessThan(-1.5);
      expect(passed.lateral).toBeGreaterThan(1.5);
      expect(touches).toBe(0);
    },
  );

  it.each([
    { id: 'velocity', approach: 0.18, speed: 44 },
    { id: 'velocity', approach: 0.07, speed: 40 },
    { id: 'apex', approach: 0.15, speed: 36 },
  ])(
    'keeps the GT-01 inside the runoff barrier on $id at angle $approach',
    ({ id, approach, speed }) => {
      const track = publicTracks.find((entry) => entry.id === id)!.geometry;
      const station = -38;
      const { left, leftRunoff } = track.dimensions(station);
      const start = track.sample(station, left + leftRunoff - 3.4);
      const heading = start.heading + approach;
      const world = new DriveWorld(
        track,
        [
          {
            id: 'fixture',
            startNumber: 1,
            initialState: {
              positionM: start.position,
              headingRad: heading,
              velocityMps: {
                x: speed * Math.cos(heading),
                y: speed * Math.sin(heading),
              },
            },
          },
        ],
        false,
        undefined,
        true,
        true,
      );
      let touches = 0;
      let fallback = false;
      let minimumClearance = Infinity;
      for (let tick = 0; tick < 90; tick++) {
        const frame = world.step(new Map());
        touches += frame.events.filter((event) =>
          event.b.startsWith('wall-'),
        ).length;
        fallback ||= frame.fallback;
        for (const point of corners({
          position: frame.cars[0].state.positionM,
          heading: frame.cars[0].state.headingRad,
          widthM: GT_01.widthM,
          lengthM: GT_01.lengthM,
        })) {
          const { s, lateral } = track.project(point, frame.cars[0].lap.s);
          const edge = track.dimensions(s);
          minimumClearance = Math.min(
            minimumClearance,
            edge.left + edge.leftRunoff - lateral,
          );
        }
      }
      if (process.env.ARENA_TRACK_EVIDENCE === '1')
        console.info(
          JSON.stringify({
            id,
            approach,
            speed,
            touches,
            fallback,
            minimumClearance,
          }),
        );
      expect(touches).toBeGreaterThan(0);
      // The collision solver accepts at most 11 mm of residual penetration.
      expect(minimumClearance).toBeGreaterThanOrEqual(-0.011);
    },
  );

  it.each(['velocity', 'apex'])(
    'starts eight GT-01 vehicles on %s without initial contact',
    (id) => {
      const track = publicTracks.find((entry) => entry.id === id)!.geometry;
      const grid = startGrid(track, 8, GT_01.lengthM, GT_01.widthM);
      const world = new DriveWorld(
        track,
        grid.map((slot, index) => ({
          id: 'fixture-' + index,
          startNumber: index + 1,
          initialState: { positionM: slot.position, headingRad: slot.heading },
        })),
        true,
        undefined,
        true,
        true,
      );
      const actual = world.frame.cars.map((car) => car.lap.s);
      const commands = new Map(
        world.frame.cars.map(
          (car) =>
            [
              car.id,
              {
                command: {
                  kind: 'analog',
                  request: {
                    throttle: 0.6,
                    brake: 0,
                    steering: 0,
                    direction: 'forward',
                  },
                },
              },
            ] as const,
        ),
      );
      let contacts = 0;
      for (let tick = 0; tick < 60; tick++)
        contacts += world.step(commands).events.length;
      expect(contacts).toBe(0);
      expect(
        world.frame.cars.every((car, index) => car.lap.s > actual[index] + 1),
      ).toBe(true);
    },
  );

  it('rejects discontinuous and curvature-collapsing offset profiles', () => {
    const def = publicTracks[2].geometry.def;
    const corridor = def.corridor!;
    expect(() =>
      createTrack({
        ...def,
        corridor: [{ ...corridor[0], left: 7 }, ...corridor.slice(1)],
      }),
    ).toThrow(/periodic/);
    const oversized = [
      { ...corridor[0], leftRunoff: 30 },
      ...corridor.slice(1, -1),
      { ...corridor.at(-1)!, leftRunoff: 30 },
    ];
    expect(() => createTrack({ ...def, corridor: oversized })).toThrow(
      /collapses/,
    );
  });
});
