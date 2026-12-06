import { describe, expect, it } from 'vitest';
import { measure, wallIndex } from '../../src/ai/geometry';
import { DriveWorld } from '../../src/game/world';
import { contractsForTrack, prepareRaceConfig } from '../../src/racing/config';
import { defaultSetup, modeConfig } from '../../src/racing/modes';
import { paceCommand } from '../../src/racing/scenario';
import { startGrid } from '../../src/tracks/grid';
import { publicTracks } from '../../src/tracks/registry';
import { createTrack } from '../../src/tracks/track';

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
