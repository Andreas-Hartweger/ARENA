import { canonical } from '../ai/schema';
import { normalizeAngle } from '../core/math';
import type { Track } from '../tracks/track';
import { GT_01 } from '../vehicles/vehicleDefinition';
import type { VehicleOptions } from '../vehicles/vehicle';
import { model, Genome } from '../training/genome';
import { bounded } from '../training/fitness';
import { startState, type ScenarioStart } from '../training/scenarioStart';
import type { Digest } from '../training/episode';
import type { Activation, Brain } from '../ai/network';
import type { DriveWorld, DriverCommand, Racer } from '../game/world';
import { validateGrid } from './grid';

export type OpponentScript = {
  kind: 'pace-v1';
  speedMps: number;
  laneM?: number;
  delayTicks: number;
  brakeTick: number;
  brakeDuration: number;
};
export type OpponentModel = {
  kind: 'neural-v1';
  version: string;
  genome: string;
  hidden: number[];
  activation: Activation;
  weights: number[];
  weightLimit: number;
  biasLimit: number;
};
export interface RaceScenarioSpec {
  schema: 'arena.race.scenario.v1';
  scoring: 'd10' | 'race-v1';
  focal: number;
  starts: ScenarioStart[];
  opponents: (OpponentScript | OpponentModel)[];
}
export function compileRaceScenario(
  source: RaceScenarioSpec,
  track: Track,
  signature: string,
  digest: Digest,
) {
  if (
    source.schema !== 'arena.race.scenario.v1' ||
    !['race-v1', 'd10'].includes(source.scoring) ||
    ![2, 4].includes(source.starts.length) ||
    source.opponents.length !== source.starts.length - 1
  )
    throw Error('Invalid race scenario');
  bounded(source.focal, 0, source.starts.length - 1, 'focal slot', true);
  const states = source.starts.map((start) => {
    if (start.kind !== 'road') throw Error('Race start must be on legal road');
    return startState(track, start);
  });
  validateGrid(
    track,
    states.map((s) => ({
      position: s.positionM,
      heading: s.headingRad,
      lengthM: GT_01.lengthM,
      widthM: GT_01.widthM,
    })),
  );
  const vehicles: VehicleOptions[] = states.map((initialState, slot) => ({
    id: slot === source.focal ? 'candidate' : 'opponent-' + slot,
    startNumber: slot,
    initialState,
  }));
  const brains = new Map<string, Brain>(),
    scripts = new Map<string, OpponentScript>();
  let index = 0;
  const controllers = vehicles.map((v) => {
    if (v.id === 'candidate') return { kind: 'focal' };
    const o = source.opponents[index++];
    if (o.kind === 'pace-v1') {
      bounded(o.speedMps, 0, 25, 'fixture speed');
      bounded(o.delayTicks, 0, 7200, 'fixture delay', true);
      bounded(o.brakeTick, 0, 7200, 'fixture brake boundary', true);
      bounded(o.brakeDuration, 0, 7200, 'braking duration', true);
      const laneM = bounded(o.laneM ?? 0, -2.5, 2.5, 'fixture lateral target');
      const fixture = {
        kind: o.kind,
        speedMps: o.speedMps,
        laneM,
        delayTicks: o.delayTicks,
        brakeTick: o.brakeTick,
        brakeDuration: o.brakeDuration,
      };
      scripts.set(v.id, fixture);
      return fixture;
    }
    if (o.kind !== 'neural-v1' || !o.version?.trim())
      throw Error('Invalid opponent controller');
    const m = model(
      signature,
      o.hidden,
      o.activation,
      o.weightLimit,
      o.biasLimit,
    );
    const genome = new Genome(m, Float64Array.from(o.weights), digest);
    if (genome.hash !== o.genome) throw Error('Opponent genome mismatch');
    brains.set(v.id, genome.brain());
    return { kind: o.kind, genome: o.genome };
  });
  const {
    schema,
    id,
    origin,
    heading,
    pieces,
    width,
    runoff,
    barrierThickness,
    startDistance,
    gateCount,
  } = track.def;
  const effective = digest(
    canonical({
      schema: source.schema,
      track: {
        schema,
        id,
        origin,
        heading,
        pieces,
        width,
        runoff,
        barrierThickness,
        startDistance,
        gateCount,
      },
      physics: 'first-drive.v1',
      world: 'arena.race.world.v1',
      observation: signature,
      states,
      controllers,
    }),
  );
  return {
    effective,
    scoring: source.scoring,
    vehicles,
    drivers: () => new Map([...brains].map(([id, brain]) => [id, { brain }])),
    commands(world: DriveWorld) {
      const result = new Map<string, DriverCommand>();
      for (const car of world.frame.cars) {
        const s = scripts.get(car.id);
        if (s)
          result.set(car.id, paceCommand(track, car, s, world.frame.index));
      }
      return result;
    },
  };
}
// This marked fixture follows Academy geometry. Neural participants receive only D08/D09.
export function paceCommand(
  track: Track,
  car: Racer,
  script: OpponentScript,
  tick: number,
): DriverCommand {
  const state = car.state,
    velocity = Math.hypot(state.velocityMps.x, state.velocityMps.y);
  const point = track.sample(
    car.lap.s + Math.max(6, velocity * 0.6),
    script.laneM ?? 0,
  ).position;
  const angle = normalizeAngle(
    Math.atan2(point.y - state.positionM.y, point.x - state.positionM.x) -
      state.headingRad,
  );
  const target =
    tick < script.delayTicks ||
    (tick >= script.brakeTick && tick < script.brakeTick + script.brakeDuration)
      ? 0
      : script.speedMps;
  return {
    command: {
      kind: 'target',
      request: {
        throttle: Math.max(0, Math.min(1, (target - velocity) * 0.22)),
        brake: Math.max(0, Math.min(1, (velocity - target) * 0.4)),
        steering: Math.max(-1, Math.min(1, -angle * 1.35)),
        direction: 'forward',
      },
    },
  };
}
