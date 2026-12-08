import { compileRaceScenario, type RaceScenarioSpec } from '../racing/scenario';
import { EvaluationMetrics } from '../racing/evaluationMetrics';
import { raceFitness } from '../racing/fitness';
import { startState, type ScenarioStart } from './scenarioStart';
import { RecoveryProof } from './recovery';
import { Brain } from '../ai/network';
import { profile, standardProfile, period } from '../ai/profile';
import { canonical, signature } from '../ai/schema';
import { dot } from '../core/math';
import { DriveWorld } from '../game/world';
import { freezeTree } from '../physics/vehicleTick';
import type { PhysicsDiagnostics } from '../physics/vehicleDynamics';
import { startGrid } from '../tracks/grid';
import { createTrack, type TrackDefinition } from '../tracks/track';
import { getPublicTrack } from '../tracks/registry';
import { createVehicle } from '../vehicles/vehicle';
import { GT_01 } from '../vehicles/vehicleDefinition';
import {
  ProgressLedger,
  MAX_TASK_LAPS,
  bounded,
  normalized,
  profiles,
  scoreFitness,
} from './fitness';
import { Penalties } from './penalties';
import type { ContactInterval } from '../collision/solver';
import type { TravelFact } from '../tracks/progress';
import { derivedSeed } from './random';

export const standardTask = Object.freeze({
  laps: 1,
  maxTicks: 7200,
  graceTicks: 300,
  noProgressTicks: 900,
  progressM: 2,
});
export type Task = { [K in keyof typeof standardTask]: number };
export function deadline(
  task: Task,
  tick: number,
  H: number,
  state: { anchor: number; last: number },
  success: boolean,
) {
  if (
    tick === task.graceTicks ||
    (tick > task.graceTicks && H - state.anchor >= task.progressM)
  ) {
    state.anchor = H;
    state.last = tick;
  }
  const stalled =
    tick >= task.graceTicks && tick - state.last >= task.noProgressTicks;
  return {
    reason: success
      ? ('completed' as const)
      : tick >= task.maxTicks
        ? ('timeout' as const)
        : stalled
          ? ('noProgress' as const)
          : null,
    stalled,
  };
}
export interface ScenarioOptions {
  race?: RaceScenarioSpec;
  start?: ScenarioStart;
  id?: string;
  seed?: number;
  track?: TrackDefinition;
  task?: Partial<Task>;
  sensorHz?: number;
  decisionHz?: number;
  fitness?: keyof typeof profiles | readonly number[];
  purpose?: 'training' | 'validation' | 'test';
}
export type Digest = (header: string, parameters?: Float64Array) => string;
export function scenario(digest: Digest, options: ScenarioOptions = {}) {
  const task = { ...standardTask, ...options.task };
  bounded(task.laps, 1, MAX_TASK_LAPS, 'task laps', true);
  bounded(task.maxTicks, 1, Number.MAX_SAFE_INTEGER, 'max ticks', true);
  bounded(task.graceTicks, 0, task.maxTicks - 1, 'grace ticks', true);
  bounded(
    task.noProgressTicks,
    1,
    Number.MAX_SAFE_INTEGER,
    'progress ticks',
    true,
  );
  if (!(Number.isFinite(task.progressM) && task.progressM > 0))
    throw Error('Invalid progress threshold');
  if (options.track && /^h[12](?:$|[-.])/i.test(options.track.id))
    throw Error(
      'Independent holdout geometry is unavailable to the regular evaluator',
    );
  const track = options.track
    ? createTrack(options.track)
    : getPublicTrack().geometry;
  let initialState;
  if (options.start) {
    initialState = startState(track, options.start);
  } else {
    const pose = startGrid(track, 1, GT_01.lengthM, GT_01.widthM)[0];
    initialState = { positionM: pose.position, headingRad: pose.heading };
  }
  const vehicle = {
    id: 'candidate',
    startNumber: 0,
    initialState,
  };
  const sensor = profile(standardProfile.rays, options.sensorHz ?? 30),
    decisionHz = options.decisionHz ?? 30;
  period(decisionHz);
  const car = createVehicle(vehicle),
    modelSignature = signature(car, sensor, decisionHz);
  const race = options.race
    ? compileRaceScenario(options.race, track, modelSignature, digest)
    : undefined;
  if (
    race &&
    (options.start ||
      task.laps !== 1 ||
      task.maxTicks > 7200 ||
      sensor.hz !== 30 ||
      decisionHz !== 30)
  )
    throw Error('Invalid shared race evaluation contract');
  const fitness = options.fitness ?? 'Balanced',
    weights = normalized(
      typeof fitness === 'string' ? profiles[fitness] : fitness,
    );
  if (weights.length !== 7) throw Error('Expected seven fitness weights');
  const seed = bounded(
      options.seed ?? derivedSeed(42, 'scenario'),
      0,
      0xffffffff,
      'scenario seed',
      true,
    ),
    id = options.id ?? 'academy-grid',
    purpose = options.purpose ?? 'training';
  if (!id || !['training', 'validation', 'test'].includes(purpose))
    throw Error('Invalid scenario identity');
  const recovery = options.start?.kind === 'recovery';
  if (
    recovery &&
    (purpose === 'training' ||
      task.maxTicks !== 1500 ||
      task.noProgressTicks < 1500 ||
      task.laps !== 1)
  )
    throw Error(
      'Recovery certification requires its own validation task and full 1200 + 300 ticks',
    );
  const structure = digest(
    canonical({
      version: race ? 'arena.race.evaluation.v1' : 'arena.evaluation.v1',
      ...(race ? { scoring: race.scoring, world: 'arena.race.world.v1' } : {}),
      ...(recovery ? { objective: 'arena.recovery.v1' } : {}),
      physics: 'first-drive.v1',
      task,
      fitness,
      weights,
      modelSignature,
      definition: car.definition,
      setup: car.setup,
    }),
  );
  const key = digest(
    canonical({
      structure,
      ...(race ? { race: race.effective } : {}),
      track: track.def,
      vehicle,
      id,
      seed,
      purpose,
      ...(options.start ? { start: options.start } : {}),
    }),
  );
  // Track compilation is shared read-only. Every call to evaluate starts a fresh world and driver.
  return freezeTree({
    ...(race ? { race } : {}),
    ...(options.start ? { start: { ...options.start } } : {}),
    track,
    vehicle,
    sensor,
    decisionHz,
    weights,
    modelSignature,
    task,
    key,
    structure,
    id,
    seed,
    purpose,
  });
}
export type Scenario = ReturnType<typeof scenario>;
export function scenarioSet(
  digest: Digest,
  master = 42,
  segment = 0,
  options: readonly ScenarioOptions[] = [{}],
) {
  return Object.freeze(
    options.map((s, i) =>
      scenario(digest, {
        ...s,
        seed: s.seed ?? derivedSeed(master, 'scenario', 0, segment, i),
      }),
    ),
  );
}
export interface TraceOptions {
  maxSamples: number;
  everyTicks: number;
  dynamics?: boolean;
}
export interface TraceSample {
  tick: number;
  position: { x: number; y: number };
  observationTick: number;
  values: readonly number[];
  decisionTick: number;
  layers: ReturnType<Brain['evaluate']>['layers'];
  input: {
    throttle: number;
    brake: number;
    steering: number;
    direction: string;
  };
  travel: readonly TravelFact[];
  contacts: readonly ContactInterval[];
  terminalTime: number;
  dynamics?: {
    stationM: number;
    lateralM: number;
    curvaturePerM: number;
    physics: PhysicsDiagnostics;
  };
}
export interface EpisodeFailure {
  ok: false;
  contract?: string;
  seed?: number;
  modelSignature?: string;
  reason:
    | 'externalReset'
    | 'cancelled'
    | 'modelFault'
    | 'simulationFault'
    | 'infrastructureFault';
  tick: number;
  message: string;
  transient?: boolean;
}
// Each yield is one fully committed nonterminal tick. Holding the iterator keeps
// the same world, driver caches, penalty integrators and progress deadline.
export function* stepEpisode(
  s: Scenario,
  brain: Brain,
  trace?: TraceOptions,
  stop?: () => 'cancelled' | 'externalReset' | undefined,
  inspect?: () => boolean,
) {
  let tick = 0;
  try {
    if (brain.signature !== s.modelSignature)
      throw Error('Incompatible AI model');
    if (trace) {
      bounded(trace.maxSamples, 0, 100000, 'trace budget', true);
      bounded(
        trace.everyTicks,
        1,
        Number.MAX_SAFE_INTEGER,
        'trace stride',
        true,
      );
    }
    const race = s.race,
      drivers = new Map<string, import('../ai/driver').DriverOptions>(
        race?.drivers(),
      );
    drivers.set(s.vehicle.id, {
      brain,
      profile: s.sensor,
      decisionHz: s.decisionHz,
    });
    const world = new DriveWorld(
      s.track,
      race?.vehicles ?? [s.vehicle],
      !!race,
      drivers,
      true,
      !!race,
    );
    const opponentFinishes = new Map<string, number | null>(),
      opponentClocks = new Map<
        string,
        {
          ledger: ProgressLedger;
          clock: { anchor: number; last: number };
          done: boolean;
        }
      >();
    for (const car of world.frame.cars.slice(1)) {
      opponentFinishes.set(car.id, null);
      opponentClocks.set(car.id, {
        ledger: new ProgressLedger(
          s.track.length,
          s.track.gates.length,
          1,
          car.lap.s,
        ),
        clock: { anchor: 0, last: s.task.graceTicks },
        done: false,
      });
    }
    const sports = race ? new EvaluationMetrics(world.frame, s.track) : null;
    const terminalOpponents = new Map<string, number | null>();
    let severeApproach = 0;
    const ledger = new ProgressLedger(
        s.track.length,
        s.track.gates.length,
        s.task.laps,
        world.frame.cars[0].lap.s,
      ),
      penalty = new Penalties();
    const recovery = s.start?.kind === 'recovery' ? new RecoveryProof() : null;
    const clock = { anchor: 0, last: s.task.graceTicks },
      commands = new Map(),
      samples: TraceSample[] = [];
    let truncated = false;
    for (tick = 1; tick <= s.task.maxTicks; tick++) {
      const interruption = stop?.();
      if (interruption)
        return Object.freeze({
          ok: false,
          reason: interruption,
          tick: tick - 1,
          message: 'Episode interrupted',
          contract: s.key,
          seed: s.seed,
          modelSignature: brain.signature,
        } satisfies EpisodeFailure);
      const sampled = !!trace && (tick - 1) % trace.everyTicks === 0;
      const record = sampled && samples.length < trace!.maxSamples;
      world.trace = record || (inspect?.() ?? false);
      const frame = world.step(race?.commands(world) ?? commands),
        car = frame.cars[0],
        p = car.physics!,
        facts = frame.evaluation![0],
        before = ledger.highwater;
      ledger.accept(facts.travel);
      if (race) {
        observeOpponents(frame);
        sports!.accept(frame, terminalOpponents);
        for (const c of facts.contacts) {
          severeApproach = Math.max(severeApproach, c.approach);
        }
      }
      const end = ledger.finishedAt ?? tick / 60;
      const speed = Math.hypot(p.velocityMps.x, p.velocityMps.y);
      const tangent = s.track.sample(car.lap.s).tangent;
      const local = s.track.project(car.state.positionM, car.lap.s);
      const tangential =
        local.distance <=
        s.track.lateralLimits(local.s, local.lateral).limit + 1e-7
          ? dot(p.velocityMps, tangent)
          : null;
      penalty.accept(
        tick,
        end,
        {
          speed,
          longitudinal: p.longitudinalMps,
          lateral: p.lateralMps,
          tangential,
          grassAxles:
            Number(p.front.surface.surface === 'grass') +
            Number(p.rear.surface.surface === 'grass'),
          reverse: car.input.direction === 'reverse',
          steering: car.input.steering,
          pedal: car.input.throttle - car.input.brake,
          fallback: frame.fallback,
        },
        facts.contacts,
        ledger.highwater - before,
      );
      if (recovery)
        recovery.accept(
          tick,
          s.track,
          {
            position: car.state.positionM,
            heading: car.state.headingRad,
            lengthM: GT_01.lengthM,
            widthM: GT_01.widthM,
          },
          car.lap.s,
          p.longitudinalMps,
          facts.travel,
          facts.contacts,
        );
      if (sampled) {
        if (record)
          samples.push({
            tick,
            position: car.state.positionM,
            observationTick: car.ai!.observation.index,
            values: car.ai!.observation.values,
            decisionTick: car.ai!.decisionTick,
            layers: car.ai!.layers,
            input: car.input,
            travel: facts.travel,
            contacts: facts.contacts,
            terminalTime: end,
            ...(trace?.dynamics
              ? {
                  dynamics: {
                    stationM: local.s,
                    lateralM: local.lateral,
                    curvaturePerM: local.curvature,
                    physics: p,
                  },
                }
              : {}),
          });
        else truncated = true;
      }
      const { reason, stalled } = deadline(
        s.task,
        tick,
        ledger.highwater,
        clock,
        ledger.finishedAt !== null,
      );
      if (reason) {
        const { P, A, K } = ledger.fractions,
          errors = penalty.errors;
        const fitness = scoreFitness(
          s.task.laps,
          ledger.completed,
          reason === 'completed',
          P,
          A,
          K,
          end,
          s.task.maxTicks / 60,
          errors,
          s.weights,
        );
        const terminalTick = tick;
        const racingMetrics = sports?.read(s.vehicle.id),
          focalClusters = racingMetrics?.vehicleClusters ?? 0;
        if (race) {
          // Keep every physical driver active until the common horizon. The focal
          // ledger, penalties, Q and trace above have already reached their terminal.
          while (tick < s.task.maxTicks) {
            yield world.frame;
            const interrupted = stop?.();
            if (interrupted)
              return Object.freeze({
                ok: false,
                reason: interrupted,
                tick,
                message: 'Race horizon interrupted',
                contract: s.key,
                seed: s.seed,
                modelSignature: brain.signature,
              } satisfies EpisodeFailure);
            tick++;
            const later = world.step(race.commands(world));
            observeOpponents(later);
            for (const c of later.evaluation![0].contacts)
              severeApproach = Math.max(severeApproach, c.approach);
          }
        }
        const opponents = [...opponentFinishes.values()];
        const competition = race
          ? raceFitness(
              s.task.laps,
              ledger.completed,
              reason === 'completed',
              P,
              A,
              K,
              fitness.Q,
              ledger.finishedAt,
              focalClusters,
              opponents,
            )
          : null;
        return freezeTree({
          ok: true as const,
          reason,
          tick: terminalTick,
          duration: end,
          stalled,
          fitness:
            race?.scoring === 'race-v1' && competition
              ? { ...fitness, ...competition }
              : fitness,
          ...(race && competition
            ? {
                race: {
                  worldTicks: tick,
                  vehicleTicks: tick * world.frame.cars.length,
                  opponents,
                  vehicleClusters: focalClusters,
                  overtakes: racingMetrics!.overtakes,
                  lapsPassed: racingMetrics!.lapsPassed,
                  lapsRegained: racingMetrics!.lapsRegained,
                  peakApproach: severeApproach,
                  C: competition.C,
                  effective: race.effective,
                },
              }
            : {}),
          errors,
          raw: {
            ...penalty.raw,
            distance: ledger.distance,
            approach: ledger.approach,
            progress: ledger.highwater,
            partial: ledger.partial,
            meanSpeed: end ? penalty.raw.speedIntegral / end : null,
            productiveMps: end ? ledger.highwater / end : null,
          },
          lapTimes: ledger.lapTimes,
          ...(recovery ? { recovery: recovery.result } : {}),
          ...(trace ? { trace: { samples, truncated } } : {}),
        });
      }
      yield frame;
    }
    throw Error('Episode exceeded tick limit');
    function observeOpponents(frame: import('../game/world').WorldFrame) {
      for (let i = 1; i < frame.cars.length; i++) {
        const car = frame.cars[i],
          op = opponentClocks.get(car.id)!;
        if (op.done) continue;
        op.ledger.accept(frame.evaluation![i].travel);
        const finish = op.ledger.finishedAt;
        const verdict = deadline(
          s.task,
          frame.index,
          op.ledger.highwater,
          op.clock,
          finish !== null,
        );
        if (verdict.reason) {
          op.done = true;
          opponentFinishes.set(car.id, finish);
          terminalOpponents.set(car.id, finish);
        }
      }
    }
  } catch (error) {
    const message = String(error);
    return Object.freeze({
      ok: false,
      reason: /AI |model/i.test(message) ? 'modelFault' : 'simulationFault',
      tick,
      message,
      contract: s.key,
      seed: s.seed,
      modelSignature: brain.signature,
    } satisfies EpisodeFailure);
  }
}
export function evaluate(
  s: Scenario,
  brain: Brain,
  trace?: TraceOptions,
  stop?: () => 'cancelled' | 'externalReset' | undefined,
) {
  const steps = stepEpisode(s, brain, trace, stop);
  let current = steps.next();
  while (!current.done) current = steps.next();
  return current.value;
}
export type EpisodeResult = ReturnType<typeof evaluate> | EpisodeFailure;
export type ScoredEpisode = Extract<EpisodeResult, { ok: true }>;
