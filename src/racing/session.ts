import type { PlayerPreferences } from '../profiles/playerStore';
import { TrialCapture } from './trialCapture';
import type { DrivingActivity } from '../profiles/statistics';
import {
  captureSessionOwner,
  type OwnerRef,
  type SessionOwner,
} from '../profiles/ownership';
import { canonical } from '../ai/schema';
import { TICKS_PER_SECOND } from '../core/ticks';
import type { DriverCommand, WorldFrame } from '../game/world';
import { neutralControl } from '../input/controlInput';
import { freezeTree, type TickCommand } from '../physics/vehicleTick';
import { fingerprint } from '../runtime/fingerprint';
import { createRaceWorld, type RaceModels } from './roster';
import { RaceIncidents } from './incidents';
import { RaceDirector } from './director';
import { classify } from './timing';
import type {
  RaceAction,
  RaceCommand,
  RaceConfig,
  RaceEvent,
  RaceEventData,
  RacePhase,
  RaceResult,
  RaceSnapshot,
} from './contracts';

const countdown = 3 * TICKS_PER_SECOND;
const historyCapacity = 4096;
export class RaceSession {
  readonly #source;
  readonly #models;
  readonly #runtime;
  readonly #director;
  readonly #incidents;
  #trial: TrialCapture | null;
  readonly owner?: SessionOwner;
  readonly preferences?: PlayerPreferences;
  readonly id = crypto.randomUUID();
  #phase: RacePhase = 'ready';
  #paused = false;
  #remaining = countdown;
  #vehicleTicks = 0;
  #humanDriver?: string;
  #timingActive = false;
  #activity: DrivingActivity = {
    schema: 'arena.human-driving.v1',
    started: false,
    ticks: 0,
    distanceM: 0,
    invalidLaps: 0,
  };
  #eventSeq = 0;
  #commandSeq = 0;
  #events: RaceEvent[] = [];
  #eventDigest = '';
  #input = new Map<string, TickCommand>();
  #resetKeys = false;
  #published: RaceSnapshot;
  #result: RaceResult | null = null;
  constructor(
    source: RaceConfig,
    models: RaceModels = new Map(),
    owner?: OwnerRef,
    preferences?: PlayerPreferences,
  ) {
    this.#runtime = createRaceWorld(source, models);
    this.#models = new Map(models);
    this.#source = this.#runtime.config;
    if (
      preferences &&
      (owner?.kind !== 'profile' || owner.id !== preferences.player)
    )
      throw Error('Fahreinstellungen gehören zu einem anderen Profil.');
    if (preferences)
      this.preferences = freezeTree(structuredClone(preferences));
    if (owner) {
      this.#humanDriver = this.#source.roster.find(
        (p) => p.driver.kind === 'human',
      )?.id;
      const actor = this.#source.roster.some((p) => p.driver.kind === 'human')
        ? 'human'
        : this.#source.roster.some((p) => p.driver.kind === 'neural')
          ? 'ai'
          : 'fixture';
      this.owner = captureSessionOwner(
        owner,
        actor,
        this.id,
        this.#runtime.digest,
      );
    }
    const { world, track } = this.#runtime;
    this.#trial = ['singleTrial', 'continuousTrial'].includes(this.#source.mode)
      ? new TrialCapture(
          this.id,
          this.#runtime.digest,
          this.#source,
          track.length,
        )
      : null;
    this.#director = new RaceDirector(
      this.#source,
      world.frame,
      track.length,
      track.gates.length,
      track.gateStations,
      track.sectorStations,
      this.#runtime.lapDeadline,
    );
    this.#incidents = new RaceIncidents(this.#director.drivers.values(), track);
    this.#published = this.#snapshot(world.frame);
  }
  #snapshot(frame: WorldFrame): RaceSnapshot {
    const snapshot = freezeTree({
      session: this.id,
      configDigest: this.#runtime.digest,
      phase: this.#phase,
      paused: this.#paused,
      tick: frame.index,
      countdownTicks: this.#remaining,
      frame,
      standings: classify(this.#director.drivers.values()),
      lastEvent: this.#eventSeq,
    });
    this.#trimEvents();
    return snapshot;
  }
  #trimEvents() {
    if (this.#events.length > historyCapacity)
      this.#events.splice(0, this.#events.length - historyCapacity);
  }
  get trial() {
    return this.#trial;
  }
  get snapshot() {
    return this.#published;
  }
  get result() {
    return this.#result;
  }
  get activity() {
    return this.owner && this.#humanDriver ? { ...this.#activity } : undefined;
  }
  get config() {
    return this.#source;
  }
  eventsSince(sequence: number) {
    if (
      !Number.isSafeInteger(sequence) ||
      sequence < Math.max(0, this.#eventSeq - historyCapacity) ||
      sequence > this.#eventSeq
    )
      throw Error('Unavailable race event cursor');
    return this.#events.filter((e) => e.sequence > sequence);
  }
  #emit(seconds: number, data: RaceEventData) {
    const t = seconds * TICKS_PER_SECOND,
      tick = Math.floor(t),
      fraction = t - tick;
    const next = freezeTree({
      session: this.id,
      sequence: this.#eventSeq + 1,
      tick,
      fraction,
      data,
    });
    this.#eventDigest = fingerprint(
      canonical([this.#eventDigest, next.sequence, tick, fraction, data]),
    );
    this.#eventSeq++;
    this.#events.push(next);
  }
  #transition(next: RacePhase) {
    this.#phase = next;
    this.#emit(this.#runtime.world.timeSeconds, { kind: 'phase', phase: next });
  }
  #complete() {
    this.#director.close();
    this.#transition('completed');
    this.#result = freezeTree({
      schema: 'arena.race.result.v1' as const,
      session: this.id,
      config: this.#source,
      configDigest: this.#runtime.digest,
      elapsedSeconds: this.#runtime.world.timeSeconds,
      ...(this.activity ? { activity: this.activity } : {}),
      work: {
        worldTicks: this.#runtime.world.frame.index,
        vehicleTicks: this.#vehicleTicks,
      },
      standings: classify(this.#director.drivers.values()),
      eventDigest: this.#eventDigest,
      drivers: Array.from(this.#director.drivers.values(), (d) => ({
        id: d.id,
        distanceM: d.distanceM,
        metrics: this.#incidents.metrics(d.id),
        history: d.retainedLaps(),
        bestSectors: d.bestSectors ? [...d.bestSectors] : null,
      })),
    });
  }
  #active() {
    return this.#phase === 'racing' || this.#phase === 'finishing';
  }
  #dispatch(action: RaceAction): RaceSession | null {
    const { world } = this.#runtime;
    switch (action.kind) {
      case 'restart':
        return new RaceSession(
          this.#source,
          this.#models,
          this.owner?.owner,
          this.preferences,
        );
      case 'start':
        if (this.#phase !== 'ready') break;
        this.#transition('countdown');
        return null;
      case 'pause':
        if (this.#paused || (!this.#active() && this.#phase !== 'countdown'))
          break;
        this.#paused = true;
        this.#resetKeys = true;
        this.#input.clear();
        this.#emit(world.timeSeconds, { kind: 'pause' });
        return null;
      case 'resume':
        if (!this.#paused) break;
        this.#paused = false;
        this.#emit(world.timeSeconds, { kind: 'resume' });
        return null;
      case 'cancel':
        if (['completed', 'fault', 'cancelled'].includes(this.#phase)) break;
        this.#input.clear();
        this.#paused = false;
        this.#transition('cancelled');
        return null;
      case 'step':
        if (
          !this.#paused ||
          !this.#active() ||
          this.#source.roster.some((p) => p.driver.kind === 'human')
        )
          break;
        this.#advance();
        return null;
      case 'finish':
        if (
          !this.#active() ||
          this.#paused ||
          !['free', 'practice', 'continuousTrial'].includes(this.#source.mode)
        )
          break;
        for (const d of this.#director.drivers.values())
          if (d.status === 'running') d.finish(world.timeSeconds);
        this.#complete();
        return null;
      case 'keyboard':
      case 'input': {
        if (
          !this.#active() ||
          this.#paused ||
          action.tick !== world.frame.index + 1 ||
          this.#source.roster.find((p) => p.id === action.driver)?.driver
            .kind !== 'human' ||
          !world.frame.cars.some((c) => c.id === action.driver)
        )
          break;
        if (action.kind === 'keyboard') {
          const sample = action.sample;
          if (
            !sample?.buttons ||
            ![
              sample.buttons.forward,
              sample.buttons.reverse,
              sample.buttons.left,
              sample.buttons.right,
            ].every((v) => typeof v === 'boolean') ||
            ![sample.suspended, sample.reset, sample.holdInterrupted].every(
              (v) => v === undefined || typeof v === 'boolean',
            )
          )
            break;
          this.#input.set(action.driver, {
            kind: 'keyboard',
            ...(this.preferences
              ? { sensitivity: this.preferences.steeringSensitivity }
              : {}),
            sample: {
              ...sample,
              buttons: { ...sample.buttons },
              reset: this.#resetKeys || sample.reset,
            },
          });
          return null;
        }
        const input = action.input;
        if (
          ![input.throttle, input.brake, input.steering].every(
            Number.isFinite,
          ) ||
          input.throttle < 0 ||
          input.throttle > 1 ||
          input.brake < 0 ||
          input.brake > 1 ||
          Math.abs(input.steering) > 1 ||
          !['forward', 'reverse'].includes(input.direction)
        )
          break;
        this.#input.set(action.driver, {
          kind: 'target',
          request: { ...input },
        });
        return null;
      }
      case 'recover': {
        const d = this.#director.drivers.get(action.driver);
        if (
          !this.#active() ||
          this.#paused ||
          !d ||
          d.status !== 'running' ||
          ['singleTrial', 'continuousTrial'].includes(this.#source.mode) ||
          (this.#source.rules === 'standard' &&
            !['free', 'practice'].includes(this.#source.mode))
        )
          break;
        if (!world.recoverAtBoundary(d.id, d.laps * d.length + d.progressM))
          break;
        this.#input.delete(d.id);
        this.#incidents.discontinuity(d.id, true);
        d.invalidate('recovery');
        this.#emit(world.timeSeconds, { kind: 'recovery', driver: d.id });
        return null;
      }
      case 'withdraw': {
        const d = this.#director.drivers.get(action.driver);
        if (
          !this.#active() ||
          this.#paused ||
          !d ||
          d.status !== 'running' ||
          !world.removeAtBoundary(d.id)
        )
          break;
        this.#incidents.discontinuity(d.id, false);
        d.status = 'dnf';
        this.#input.delete(d.id);
        this.#emit(world.timeSeconds, { kind: 'withdraw', driver: d.id });
        if (
          ![...this.#director.drivers.values()].some(
            (x) => x.status === 'running',
          )
        )
          this.#complete();
        return null;
      }
    }
    throw Error('Race command rejected: ' + action.kind);
  }
  command(command: RaceCommand) {
    if (
      command.session !== this.id ||
      command.sequence !== this.#commandSeq + 1
    )
      throw Error('Stale race command');
    const restart = this.#dispatch(command.action);
    this.#commandSeq = command.sequence;
    if (restart && !['completed', 'fault', 'cancelled'].includes(this.#phase)) {
      this.#paused = false;
      this.#transition('cancelled');
    }
    if (this.#phase !== 'fault')
      this.#published = this.#snapshot(this.#runtime.world.frame);
    return { sequence: command.sequence, restart };
  }
  #measureHuman(frame: WorldFrame) {
    if (!this.#humanDriver || !frame.evaluation) return;
    const index = frame.cars.findIndex((car) => car.id === this.#humanDriver);
    if (index < 0) return;
    let { distanceM, invalidLaps } = this.#activity;
    for (const fact of frame.evaluation[index].travel) {
      if (fact.kind === 'move') distanceM += fact.distance;
      if (fact.kind === 'start') this.#timingActive = true;
      if (fact.kind === 'finish') this.#timingActive = false;
      if (fact.kind === 'invalidate') {
        distanceM += fact.uncreditedDistance ?? 0;
        if (this.#timingActive) invalidLaps++;
        this.#timingActive = false;
      }
    }
    this.#activity = {
      ...this.#activity,
      ticks: this.#activity.ticks + 1,
      distanceM,
      invalidLaps,
    };
  }
  #advance() {
    const { world } = this.#runtime;
    const committedDigest = this.#eventDigest;
    const committedLength = this.#events.length;
    const priorActivity = this.#activity,
      priorTiming = this.#timingActive;
    try {
      const commands = new Map<string, DriverCommand>();
      for (const [id, command] of this.#input) {
        commands.set(id, { command });
        if (command.kind === 'keyboard') {
          this.#resetKeys = false;
          this.#input.delete(id);
        }
      }
      const frame = world.step(commands);
      this.#vehicleTicks += frame.cars.length;
      const events: { time: number; data: RaceEventData }[] = [];
      const at = (time: number, data: RaceEventData) => {
        events.push({ time, data });
      };
      for (const car of frame.cars) {
        if (
          this.#source.roster.find((p) => p.id === car.id)?.driver.kind ===
          'human'
        ) {
          const prior =
            this.#published.frame.cars.find((p) => p.id === car.id)?.input ??
            neutralControl('forward');
          if (canonical(prior) !== canonical(car.input))
            at((frame.index - 1) / 60, {
              kind: 'control',
              driver: car.id,
              input: car.input,
            });
        }
      }
      this.#director.advance(frame, at);
      if (this.trial)
        this.trial.update(
          this.#published.frame,
          frame,
          this.#director.drivers.get(this.#source.roster[0].id)!,
          this.#published.standings[0].laps,
        );
      this.#incidents.accept(frame, this.#director.drivers, (event) =>
        at(world.timeSeconds, event),
      );
      for (const impact of frame.events)
        at(world.timeSeconds, { kind: 'contact', impact });
      for (const e of events.sort((a, b) => a.time - b.time)) {
        this.#emit(e.time, e.data);
        if (e.data.kind === 'phase') this.#phase = e.data.phase;
      }
      this.#measureHuman(frame);
      if (this.#director.completed) this.#complete();
      this.#published = this.#snapshot(frame);
    } catch (error) {
      // Keep the last complete boundary even if a result or event fails late in the tick.
      this.#events.length = committedLength;
      this.#eventSeq = this.#published.lastEvent;
      this.#eventDigest = committedDigest;
      this.#activity = priorActivity;
      this.#timingActive = priorTiming;
      this.#trial = null;
      this.#phase = 'fault';
      this.#paused = false;
      this.#result = null;
      this.#emit(this.#published.tick / 60, {
        kind: 'fault',
        message: String(error),
      });
      this.#trimEvents();
      this.#published = freezeTree({
        ...this.#published,
        phase: this.#phase,
        paused: false,
        lastEvent: this.#eventSeq,
      });
    }
  }
  tick() {
    if (this.#paused) return this.#published;
    if (this.#phase === 'countdown') {
      this.#remaining--;
      if (this.#remaining === 0) {
        this.#transition('racing');
        this.#activity = { ...this.#activity, started: true };
      }
      this.#published = this.#snapshot(this.#runtime.world.frame);
    } else if (this.#active()) this.#advance();
    return this.#published;
  }
}
