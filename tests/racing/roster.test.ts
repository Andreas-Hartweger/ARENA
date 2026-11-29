import { expect, it } from 'vitest';
import { createTrack } from '../../src/tracks/track';
import { startGrid } from '../../src/tracks/grid';
import { GT_01 } from '../../src/vehicles/vehicleDefinition';
import { scenario } from '../../src/training/episode';
import { Genome, model } from '../../src/training/genome';
import { fingerprint } from '../../src/runtime/fingerprint';
import { assignGrid, createRaceWorld } from '../../src/racing/roster';
import { validateGrid } from '../../src/racing/grid';
import { prepareRaceConfig } from '../../src/racing/config';
import { raceContracts, type RaceConfig } from '../../src/racing/contracts';
const track = createTrack();
const genome = Genome.initialize(
  model(scenario(fingerprint).modelSignature, [4]),
  2,
  fingerprint,
);
const models = new Map([['version:one', genome]]);
function setup(n: number): RaceConfig {
  return {
    contracts: raceContracts,
    seed: 43,
    mode: n === 1 ? 'practice' : 'aiRace',
    execution: 'headless',
    objective: { kind: 'laps', laps: 1 },
    interaction: 'physical',
    rules: 'standard',
    roster: Array.from({ length: n }, (_, slot) => ({
      id: 'p' + slot,
      slot,
      name: 'Same',
      number: slot,
      color: '#123456',
      driver: { kind: 'neural', version: 'version:one', genome: genome.hash },
    })),
  };
}
it('validates the complete Academy geometry for 1/2/4/8/16 and rejects occupied, barrier and crossed grid positions', () => {
  for (const n of [1, 2, 4, 8, 16]) {
    const sim = createRaceWorld(setup(n), models),
      grid = startGrid(track, n, GT_01.lengthM, GT_01.widthM);
    expect(sim.world.frame.cars).toHaveLength(n);
    expect(
      sim.world.frame.cars.find((c) => c.id === 'p0')!.state.positionM,
    ).toEqual(grid[0].position);
    if (n === 1) expect(grid[0].position).toEqual({ x: -8, y: 70 });
    expect(() => validateGrid(track, [grid[0], grid[0]])).toThrow();
    for (const pose of [track.sample(-20, 14), track.sample(-1)])
      expect(() =>
        validateGrid(track, [{ ...grid[0], position: pose.position }]),
      ).toThrow();
  }
  expect(() => createRaceWorld(setup(17), models)).toThrow();
});
it('reproduces stable seeded and rotated assignments independently of input order and UI', () => {
  const { roster } = setup(8),
    reverse = [...roster].reverse();
  const first = assignGrid(roster, 'seeded', 43);
  expect(assignGrid(reverse, 'seeded', 43)).toEqual(first);
  expect(assignGrid(roster, 'seeded', 44)).not.toEqual(first);
  expect(new Set(first.map((p) => p.slot)).size).toBe(8);
  expect(assignGrid(roster, 'rotation', 0, 1).map((p) => p.slot)).toEqual([
    1, 2, 3, 4, 5, 6, 7, 0,
  ]);
  expect(assignGrid(reverse, 'manual', 0).map((p) => p.slot)).toEqual([
    0, 1, 2, 3, 4, 5, 6, 7,
  ]);
});
it('refuses partial rosters, altered weights, unsupported schemas and player count before publication', () => {
  const src = setup(2);
  expect(() => createRaceWorld(src)).toThrow(/model/);
  expect(() =>
    createRaceWorld(
      {
        ...src,
        roster: [
          src.roster[0],
          {
            ...src.roster[1],
            driver: {
              kind: 'neural',
              version: 'version:one',
              genome: 'b'.repeat(64),
            },
          },
        ],
      },
      models,
    ),
  ).toThrow(/model/);
  expect(() =>
    createRaceWorld({ ...src, mode: 'playerRace' }, models),
  ).toThrow();
  expect(() =>
    createRaceWorld({ ...src, roster: [src.roster[0], src.roster[0]] }, models),
  ).toThrow();
  const human = { ...src.roster[0], driver: { kind: 'human' as const } };
  const mixed = {
    ...src,
    mode: 'playerRace' as const,
    execution: 'live' as const,
    roster: [human, src.roster[1]],
  };
  const prepared = createRaceWorld(mixed, models);
  mixed.roster.reverse();
  expect(prepared.config.roster[0].id).toBe('p0');
  expect(() =>
    Object.assign(prepared.config.roster[1], { driver: { kind: 'human' } }),
  ).toThrow();
  expect(prepareRaceConfig(mixed).digest).toBe(prepared.digest);
  expect(() =>
    createRaceWorld({
      ...mixed,
      roster: [human, { ...human, id: 'h', slot: 1 }],
    }),
  ).toThrow();
});
it('reads every AI from the previous committed frame, filters isolated opponents and keeps per-driver caches', () => {
  const src = setup(4),
    reverse = { ...src, roster: [...src.roster].reverse() };
  const a = createRaceWorld(src, models).world,
    b = createRaceWorld(reverse, models).world;
  const isolated = createRaceWorld(
    { ...src, interaction: 'isolated' },
    models,
  ).world;
  for (let i = 0; i < 4; i++) {
    expect(a.step(new Map())).toEqual(b.step(new Map()));
    isolated.step(new Map());
  }
  expect(
    a.frame.cars.some((c) =>
      c.ai!.observation.rays.some((r) => r.vehicle !== null),
    ),
  ).toBe(true);
  expect(
    isolated.frame.cars.every((c) =>
      c.ai!.observation.rays.every((r) => r.vehicle === null),
    ),
  ).toBe(true);
  const [first, second] = a.frame.cars;
  expect(first.ai!.observation.values).toHaveLength(248);
  expect(first.ai!.observation).not.toBe(second.ai!.observation);
  const snapshot = a.frame;
  const neutral = {
    kind: 'analog' as const,
    request: {
      throttle: 0,
      brake: 0,
      steering: 0,
      direction: 'forward' as const,
    },
  };
  a.step(new Map([[first.id, { recover: true, command: neutral }]]));
  b.step(new Map());
  expect(a.frame.cars[0].ai).toBeUndefined();
  expect(a.frame.cars[1]).toEqual(b.frame.cars[1]);
  expect(snapshot.cars[0].ai).toBeDefined();
});
