import { signature } from '../ai/schema';
import type { DriverOptions } from '../ai/driver';
import { compileWalls, wallCandidates } from '../collision/broadphase';
import { bounds, sat } from '../collision/contact';
import { SeededRandom } from '../core/random';
import { DriveWorld } from '../game/world';
import { createTrack, type Track } from '../tracks/track';
import { corners, startGrid, type Footprint } from '../tracks/grid';
import { GT_01 } from '../vehicles/vehicleDefinition';
import { createVehicle } from '../vehicles/vehicle';
import type { Genome } from '../training/genome';
import { permutation } from '../training/random';
import { bounded } from '../training/fitness';
import { fingerprint } from '../runtime/fingerprint';
import { prepareRaceConfig } from './config';
import type { Participant, RaceConfig } from './contracts';

export function assignGrid(
  roster: readonly Participant[],
  assignment: 'manual' | 'seeded' | 'rotation',
  seed: number,
  round = 0,
) {
  bounded(seed, 0, 0xffffffff, 'grid seed', true);
  bounded(round, 0, Number.MAX_SAFE_INTEGER, 'grid rotation', true);
  const sorted = [...roster].sort((a, b) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  );
  if (assignment === 'manual') return sorted;
  const order =
    assignment === 'seeded'
      ? permutation(
          new SeededRandom(
            parseInt(fingerprint('arena.race.grid.v1|' + seed).slice(0, 8), 16),
          ),
          sorted.length,
        )
      : sorted.map((_, i) => (i + (round % sorted.length)) % sorted.length);
  return sorted.map((p, i) => ({ ...p, slot: order[i] }));
}

export function validateGrid(track: Track, grid: readonly Footprint[]) {
  const walls = compileWalls(track.barriers);
  const shapes = grid.map(corners);
  for (const [i, shape] of shapes.entries()) {
    const station = track.project(grid[i].position, 0).s;
    if (
      shape.some(
        (p) =>
          track.surfaceQuery(p) !== 'asphalt' ||
          track.project(p, station).s >= 0,
      ) ||
      wallCandidates(walls, bounds(shape)).some(
        (k) => sat(shape, walls[k].shape) !== null,
      ) ||
      shapes.slice(0, i).some((other) => sat(shape, other) !== null)
    )
      throw Error('Illegal grid footprint at slot ' + i);
  }
}
export type RaceModels = ReadonlyMap<string, Genome>;
export function createRaceWorld(
  source: RaceConfig,
  models: RaceModels = new Map(),
) {
  const { config, digest } = prepareRaceConfig(source);
  const track = createTrack();
  const grid = startGrid(
    track,
    config.roster.length,
    GT_01.lengthM,
    GT_01.widthM,
  );
  validateGrid(track, grid);
  const drivers = new Map<string, DriverOptions>();
  const options = config.roster.map((p) => {
    const pose = grid[p.slot];
    const vehicle = {
      id: p.id,
      startNumber: p.number,
      color: p.color,
      initialState: { positionM: pose.position, headingRad: pose.heading },
    };
    if (p.driver.kind === 'neural') {
      const genome = models.get(p.driver.version);
      if (
        !genome ||
        genome.hash !== p.driver.genome ||
        genome.model.signature !== signature(createVehicle(vehicle))
      )
        throw Error('Missing or incompatible race model for ' + p.id);
      drivers.set(p.id, { brain: genome.brain() });
    } else if (
      p.driver.kind === 'fixture' &&
      p.driver.fixture !== 'arena.fixture.parked.v1'
    ) {
      throw Error('Unknown race fixture for ' + p.id);
    }
    return vehicle;
  });
  const world = new DriveWorld(
    track,
    options,
    config.interaction === 'physical',
    drivers,
    true,
    true,
  );
  return { config, digest, track, world };
}
