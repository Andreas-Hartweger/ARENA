import { TICKS_PER_SECOND } from '../core/ticks';
import type { WorldFrame } from '../game/world';
import type { RaceConfig, RaceEventData } from './contracts';
import { classify, DriverTiming } from './timing';

export type EmitEvent = (seconds: number, data: RaceEventData) => void;
export class RaceDirector {
  readonly drivers: Map<string, DriverTiming>;
  readonly #mainDeadline: number;
  readonly #targetTime: number | null;
  #leaders: Set<string> | null = null;
  flagTime: number | null = null;
  completed = false;
  readonly config: RaceConfig;
  constructor(
    config: RaceConfig,
    frame: WorldFrame,
    length: number,
    gates: number,
    gateStations?: readonly number[],
    sectorStations?: readonly number[],
    lapDeadline = 120,
  ) {
    this.config = config;
    this.drivers = new Map(
      frame.cars.map((c) => [
        c.id,
        new DriverTiming(
          c.id,
          c.lap.s,
          length,
          gates,
          gateStations,
          sectorStations,
        ),
      ]),
    );
    this.#targetTime =
      config.objective.kind === 'timed' ? config.objective.minutes * 60 : null;
    this.#mainDeadline =
      config.mode === 'singleTrial'
        ? lapDeadline
        : config.objective.kind === 'laps'
          ? lapDeadline * config.objective.laps + lapDeadline
          : this.#targetTime === null
            ? Infinity
            : this.#targetTime + 120;
  }
  get deadline() {
    return this.flagTime === null ? this.#mainDeadline : this.flagTime + 120;
  }
  advance(frame: WorldFrame, emit: EmitEvent) {
    if (!frame.evaluation || frame.cars.length !== frame.evaluation.length)
      throw Error('Missing certified race facts');
    const start = (frame.index - 1) / TICKS_PER_SECOND,
      end = frame.index / TICKS_PER_SECOND;
    const facts = frame.cars
      .flatMap((car, i) => {
        let previous = start;
        return frame.evaluation![i].travel.map((f) => {
          const record = { id: car.id, f, previous };
          previous = f.time;
          return record;
        });
      })
      .sort((a, b) => a.f.time - b.f.time);
    // Resolve equal-time passages as a group. A lapped car crossing on the
    // flag boundary must receive the same decision in either instance order.
    for (let first = 0; first < facts.length;) {
      const time = facts[first].f.time;
      if (time > this.deadline) break;
      let last = first + 1;
      while (last < facts.length && facts[last].f.time === time) last++;
      const crossings = new Set<DriverTiming>();
      const reopened: typeof facts = [];
      for (let i = first; i < last; i++) {
        const { id, f, previous } = facts[i],
          d = this.drivers.get(id)!;
        if (d.status !== 'running') continue;
        if (f.kind === 'start' && crossings.has(d)) {
          reopened.push(facts[i]);
          continue;
        }
        const priorValid = d.valid;
        d.accept(f, previous);
        if (f.kind === 'invalidate' && priorValid)
          emit(time, { kind: 'invalidLap', driver: id });
        if (f.kind === 'finish') {
          crossings.add(d);
          emit(time, { kind: 'lap', driver: id });
        }
      }
      const objective = this.config.objective;
      if (
        this.flagTime === null &&
        [...crossings].some(
          (d) =>
            (objective.kind === 'laps' && d.laps >= objective.laps) ||
            (this.#targetTime !== null &&
              time > this.#targetTime &&
              this.#leaders?.has(d.id)),
        )
      ) {
        this.flagTime = time;
        emit(time, { kind: 'phase', phase: 'finishing' });
      }
      if (this.flagTime !== null)
        for (const d of crossings) {
          d.finish(time);
          emit(time, { kind: 'finish', driver: d.id });
        }
      for (const { id, f, previous } of reopened)
        this.drivers.get(id)!.accept(f, previous);
      first = last;
    }
    if (
      this.#targetTime !== null &&
      end >= this.#targetTime &&
      !this.#leaders
    ) {
      const ranks = classify(this.drivers.values()).filter(
        (r) => r.status === 'running' && r.rank === 1,
      );
      this.#leaders = new Set(ranks.map((r) => r.id));
    }
    if (
      end >= this.deadline ||
      ![...this.drivers.values()].some((d) => d.status === 'running')
    )
      this.close(Math.min(end, this.deadline));
  }
  close(time?: number) {
    for (const d of this.drivers.values())
      if (d.status === 'running') {
        d.status = 'dnf';
        d.stoppedAt = time ?? null;
      }
    this.completed = true;
  }
}
