import type { RaceMetrics } from './incidents';
import type { DrivingActivity } from '../profiles/statistics';
import type { LapTime } from './timing';
import type { KeyboardSample } from '../input/keyboardControls';
import type { ControlInput } from '../input/controlInput';
import type { CollisionEvent } from '../collision/solver';
import type { WorldFrame } from '../game/world';

// A change to sporting semantics needs a new ID, even when the data shape fits.
export const raceContracts = Object.freeze({
  schema: 'arena.race.config.v1',
  world: 'arena.race.world.v1',
  track: 'academy.v1',
  route: 'academy.forward.v1',
  vehicle: 'gt-01.v1',
  physics: 'first-drive.v1',
  observation: 'arena.observation.standard.v1',
  controller: 'arena.target.v1',
  timing: 'arena.race.timing.v1',
  rules: 'arena.race.rules.v1',
  interaction: 'arena.race.interaction.v1',
  eligibility: 'arena.race.eligibility.v1',
} as const);

export type RaceDriver =
  | { kind: 'human' }
  | { kind: 'neural'; version: string; genome: string }
  | { kind: 'fixture'; fixture: string };
export interface Participant {
  readonly id: string;
  readonly slot: number;
  readonly driver: RaceDriver;
  readonly name: string;
  readonly color: string;
  readonly number: number;
}
export type Objective =
  | { kind: 'laps'; laps: number }
  | { kind: 'timed'; minutes: number }
  | { kind: 'open' };
export type RaceMode =
  | 'free'
  | 'practice'
  | 'singleTrial'
  | 'continuousTrial'
  | 'playerRace'
  | 'aiRace'
  | 'custom';
export type RaceContracts =
  | typeof raceContracts
  | (Omit<typeof raceContracts, 'schema' | 'track' | 'route'> & {
      readonly schema: 'arena.race.config.v2';
      readonly track: string;
      readonly route: string;
      readonly geometryHash: string;
    });
export interface RaceConfig {
  readonly contracts: RaceContracts;
  readonly seed: number;
  readonly mode: RaceMode;
  readonly roster: readonly Participant[];
  readonly objective: Objective;
  readonly interaction: 'physical' | 'isolated';
  readonly rules: 'standard' | 'casual';
  readonly practiceStart?: 'rolling' | 'parked';
  readonly execution: 'live' | 'accelerated' | 'headless';
}
export type RacePhase =
  | 'ready'
  | 'countdown'
  | 'racing'
  | 'finishing'
  | 'completed'
  | 'cancelled'
  | 'fault';
export type RaceAction =
  | {
      kind:
        'start' | 'pause' | 'resume' | 'cancel' | 'finish' | 'step' | 'restart';
    }
  | { kind: 'recover' | 'withdraw'; driver: string }
  | { kind: 'keyboard'; driver: string; tick: number; sample: KeyboardSample }
  | { kind: 'input'; driver: string; tick: number; input: ControlInput };
export interface RaceCommand {
  readonly session: string;
  readonly sequence: number;
  readonly action: RaceAction;
}
export type RaceEventData =
  | { kind: 'phase'; phase: RacePhase }
  | { kind: 'contact'; impact: CollisionEvent }
  | { kind: 'control'; driver: string; input: ControlInput }
  | {
      kind: 'pass';
      maneuver: 'lap' | 'unlap' | 'overtake';
      driver: string;
      other: string;
    }
  | {
      kind: 'signal';
      signal: 'blue' | 'yellow' | 'wrongWay' | 'inactive';
      driver: string;
    }
  | { kind: 'pause' | 'resume' }
  | {
      kind: 'lap' | 'finish' | 'invalidLap' | 'recovery' | 'withdraw';
      driver: string;
    }
  | { kind: 'fault'; message: string };
export interface RaceEvent {
  readonly session: string;
  readonly sequence: number;
  readonly tick: number;
  readonly fraction: number;
  readonly data: RaceEventData;
}
export type DriverStatus = 'running' | 'finished' | 'dnf' | 'dns' | 'dsq';
export interface RaceStanding {
  readonly id: string;
  readonly status: DriverStatus;
  readonly rank: number | null;
  readonly laps: number;
  readonly progressM: number;
  readonly rawTime: number | null;
  readonly correctedTime: number | null;
  readonly gapSeconds: number | null;
  readonly lapsBehind: number;
  readonly bestLap: number | null;
  readonly validLap: boolean;
}
export interface RaceSnapshot {
  readonly session: string;
  readonly configDigest: string;
  readonly phase: RacePhase;
  readonly paused: boolean;
  readonly tick: number;
  readonly countdownTicks: number;
  readonly frame: WorldFrame;
  readonly standings: readonly RaceStanding[];
  readonly lastEvent: number;
}
export interface RaceResult {
  readonly schema: 'arena.race.result.v1';
  readonly session: string;
  readonly config: RaceConfig;
  readonly configDigest: string;
  readonly elapsedSeconds: number;
  readonly activity?: DrivingActivity;
  readonly work?: { worldTicks: number; vehicleTicks: number };
  readonly standings: readonly RaceStanding[];
  readonly eventDigest: string;
  readonly drivers: readonly {
    id: string;
    distanceM: number;
    metrics: RaceMetrics;
    history: readonly LapTime[];
    bestSectors: readonly number[] | null;
  }[];
}
