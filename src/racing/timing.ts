import type { TravelFact } from '../tracks/progress';
import type { DriverStatus, RaceStanding } from './contracts';

export interface LapTime {
  readonly lap: number;
  readonly seconds: number;
  readonly start?: 'first-after-grid' | 'flying';
  readonly sectors: readonly number[] | null;
}
export class DriverTiming {
  readonly id: string;
  status: DriverStatus = 'running';
  laps = 0;
  progressM: number;
  distanceM = 0;
  rawTime: number | null = null;
  stoppedAt: number | null = null;
  penaltySeconds = 0;
  valid = false;
  forward = true;
  lastInvalidation: string | null = null;
  readonly history: LapTime[] = [];
  #witnesses = new Map<string, LapTime>();
  startType: 'first-after-grid' | 'flying' = 'first-after-grid';
  bestLap: number | null = null;
  bestSectors: number[] | null = null;
  readonly passages = new Map<number, number>();
  #start: number | null = null;
  #origin = 0;
  #physicalEnd: number;
  #position: number;
  #approach = true;
  #nextGate = 1;
  #sectorEnds: number[] = [];
  readonly length: number;
  readonly gates: number;
  readonly #gateStations?: readonly number[];
  readonly #sectorStations?: readonly number[];
  constructor(
    id: string,
    startStation: number,
    length: number,
    gates: number,
    gateStations?: readonly number[],
    sectorStations?: readonly number[],
  ) {
    this.id = id;
    this.length = length;
    this.gates = gates;
    this.#gateStations = gateStations;
    this.#sectorStations = sectorStations;
    this.progressM = this.#position = this.#physicalEnd = startStation;
  }
  invalidate(reason: string) {
    this.valid = false;
    this.#approach = false;
    this.lastInvalidation = reason;
    this.#start = null;
    this.#sectorEnds = [];
    this.passages.clear();
  }
  accept(f: TravelFact, previousTime: number) {
    if (this.status !== 'running') return;
    switch (f.kind) {
      case 'invalidate':
        this.distanceM += f.uncreditedDistance ?? 0;
        this.invalidate('uncertified-travel');
        break;
      case 'start':
        this.startType = this.#approach ? 'first-after-grid' : 'flying';
        this.valid = true;
        this.#approach = false;
        this.#nextGate = 1;
        this.#start = f.time;
        this.#origin = this.#physicalEnd = f.station;
        this.#position = this.progressM = 0;
        this.#sectorEnds = [];
        this.passages.clear();
        this.passages.set(0, f.time);
        this.forward = true;
        break;
      case 'move': {
        this.distanceM += f.distance;
        this.forward = f.delta >= 0;
        if (this.valid || this.#approach) {
          // Backward corrections can expose previously credited road. Forward
          // corrections never advance the sporting position.
          this.#position += Math.min(0, f.fromS - this.#physicalEnd) + f.delta;
          this.progressM = this.#approach
            ? Math.min(0, this.#position)
            : Math.max(
                0,
                Math.min(
                  this.#gateStations?.[this.#nextGate] ??
                    (this.#nextGate * this.length) / this.gates,
                  this.#position,
                ),
              );
        }
        this.#physicalEnd = f.toS;
        if (this.valid && f.delta > 0) {
          while (this.#sectorEnds.length < 2) {
            const line =
              this.#origin +
              (this.#sectorStations?.[this.#sectorEnds.length] ??
                ((this.#sectorEnds.length + 1) * this.length) / 3);
            if (f.fromS > line || f.toS < line) break;
            this.#sectorEnds.push(
              previousTime +
                ((f.time - previousTime) * (line - f.fromS)) / f.delta,
            );
          }
        }
        break;
      }
      case 'gate':
        this.#nextGate = f.gate + 1;
        this.passages.set(f.gate, f.time);
        break;
      case 'finish': {
        if (!this.valid || this.#start === null)
          throw Error('Finish without a certified opening');
        const sectors =
          this.#sectorEnds.length === 2
            ? [
                this.#sectorEnds[0] - this.#start,
                this.#sectorEnds[1] - this.#sectorEnds[0],
                f.time - this.#sectorEnds[1],
              ]
            : null;
        this.laps++;
        this.progressM = 0;
        const lap = {
          lap: this.laps,
          seconds: f.lapTime,
          sectors,
          ...(this.laps === 1 && this.startType === 'flying'
            ? { start: this.startType }
            : {}),
        };
        const times = [lap.seconds, ...(sectors ?? [])];
        for (const [i, t] of times.entries()) {
          const key = this.startType + '-' + i,
            prior = this.#witnesses.get(key);
          if (!prior || t < (i === 0 ? prior.seconds : prior.sectors![i - 1]))
            this.#witnesses.set(key, lap);
        }
        this.history.push(lap);
        if (this.history.length > 1000) this.history.shift();
        this.bestLap = Math.min(this.bestLap ?? Infinity, f.lapTime);
        if (sectors)
          this.bestSectors = sectors.map((s, i) =>
            Math.min(s, this.bestSectors?.[i] ?? Infinity),
          );
        break;
      }
    }
  }
  retainedLaps() {
    const records = new Set(this.#witnesses.values());
    for (let i = this.history.length - 1; i >= 0 && records.size < 1000; i--)
      records.add(this.history[i]);
    return [...records].sort((a, b) => a.lap - b.lap);
  }
  finish(seconds: number) {
    this.status = 'finished';
    this.rawTime = this.stoppedAt = seconds;
  }
  get correctedTime() {
    return this.rawTime === null ? null : this.rawTime + this.penaltySeconds;
  }
  row(): RaceStanding {
    return {
      id: this.id,
      status: this.status,
      rank: null,
      laps: this.laps,
      progressM: this.progressM,
      rawTime: this.rawTime,
      correctedTime: this.correctedTime,
      gapSeconds: null,
      lapsBehind: 0,
      bestLap: this.bestLap,
      validLap: this.valid,
    };
  }
}
export function gapSeconds(a: DriverTiming, b: DriverTiming) {
  if (!a.valid || !b.valid || !a.forward || !b.forward || a.laps !== b.laps)
    return null;
  for (let gate = a.gates - 1; gate >= 0; gate--) {
    const at = a.passages.get(gate),
      bt = b.passages.get(gate);
    if (at !== undefined && bt !== undefined) return at - bt;
  }
  return null;
}
const group = { finished: 0, running: 1, dnf: 2, dns: 3, dsq: 4 };
function compare(a: RaceStanding, b: RaceStanding) {
  const status = group[a.status] - group[b.status];
  if (status) return status;
  if (a.status === 'dns' || a.status === 'dsq') return 0;
  return (
    b.laps - a.laps ||
    (a.status === 'finished'
      ? a.correctedTime! - b.correctedTime!
      : b.progressM - a.progressM)
  );
}
export function classify(drivers: Iterable<DriverTiming>): RaceStanding[] {
  const entries = new Map(Array.from(drivers, (d) => [d.id, d]));
  const sorted = Array.from(entries.values(), (d) => d.row()).sort(
    (a, b) => compare(a, b) || (a.id < b.id ? -1 : 1),
  );
  let rank = 0;
  return sorted.map((r, i) => {
    if (i === 0 || compare(r, sorted[i - 1]) !== 0) rank = i + 1;
    return {
      ...r,
      lapsBehind: Math.max(0, sorted[0].laps - r.laps),
      gapSeconds: gapSeconds(entries.get(r.id)!, entries.get(sorted[0].id)!),
      rank: r.status === 'dns' || r.status === 'dsq' ? null : rank,
    };
  });
}
