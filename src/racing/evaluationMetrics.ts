import type { WorldFrame } from '../game/world';
import type { Track } from '../tracks/track';
import { RaceIncidents } from './incidents';
import { DriverTiming } from './timing';

// Sport diagnostics use the same legal passages and physical clearance as an ordinary race.
// They do not contribute to either fitness formula.
export class EvaluationMetrics {
  readonly #timings: Map<string, DriverTiming>;
  readonly #incidents: RaceIncidents;
  constructor(frame: WorldFrame, track: Track) {
    this.#timings = new Map(
      frame.cars.map((c) => [
        c.id,
        new DriverTiming(
          c.id,
          c.lap.s,
          track.length,
          track.gates.length,
          track.gateStations,
          track.sectorStations,
        ),
      ]),
    );
    this.#incidents = new RaceIncidents(this.#timings.values(), track);
  }
  accept(frame: WorldFrame, stopped: ReadonlyMap<string, number | null>) {
    for (const [i, c] of frame.cars.entries()) {
      const d = this.#timings.get(c.id)!;
      if (d.status !== 'running') continue;
      let previous = (frame.index - 1) / 60;
      for (const f of frame.evaluation![i].travel) {
        d.accept(f, previous);
        previous = f.time;
        if (f.kind === 'finish') {
          d.finish(f.time);
          break;
        }
      }
      if (d.status === 'running' && stopped.has(c.id)) {
        d.status = 'dnf';
        d.stoppedAt = frame.index / 60;
      }
    }
    this.#incidents.accept(frame, this.#timings, () => {});
  }
  read(id: string) {
    return this.#incidents.metrics(id);
  }
}
