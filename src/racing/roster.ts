import { startState } from '../training/scenarioStart';
import { validateGrid } from './grid';
import { signature } from '../ai/schema';
import type { DriverOptions } from '../ai/driver';
import { SeededRandom } from '../core/random';
import { DriveWorld } from '../game/world';
import { getPublicTrack } from '../tracks/registry';
import { startGrid } from '../tracks/grid';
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

export type RaceModels = ReadonlyMap<string, Genome>;
export function createRaceWorld(
  source: RaceConfig,
  models: RaceModels = new Map(),
) {
  const { config, digest } = prepareRaceConfig(source);
  const course = getPublicTrack(config.contracts.track, config.contracts.route);
  const track = course.geometry;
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
      initialState:
        config.practiceStart === 'rolling'
          ? startState(track, {
              version: 1,
              kind: 'road',
              stationM: track.project(pose.position, 0).s,
              lateralM: track.project(pose.position, 0).lateral,
              headingRad: 0,
              speedMps: 6,
            })
          : { positionM: pose.position, headingRad: pose.heading },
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
    config.mode === 'singleTrial' || config.mode === 'continuousTrial',
  );
  return { config, digest, track, world, lapDeadline: course.lapDeadline };
}
