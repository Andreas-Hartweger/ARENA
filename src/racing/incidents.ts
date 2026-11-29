import { dot, headingAxes } from '../core/math';
import { difference, type Track } from '../tracks/track';
import type { WorldFrame } from '../game/world';
import type { RaceEventData } from './contracts';
import type { DriverTiming } from './timing';
import { GT_01 } from '../vehicles/vehicleDefinition';

export interface RaceMetrics {
  vehicleClusters: number;
  contactClusters: number;
  peakApproach: number;
  grassSeconds: number;
  maxSpeed: number;
  recoveries: number;
  overtakes: number;
  lapsPassed: number;
  lapsRegained: number;
}
interface DriverMonitor {
  metrics: RaceMetrics;
  contactEnd: number;
  vehicleEnd: number;
  wrongTicks: number;
  idleTicks: number;
  lastProgress: number;
}
interface Encounter {
  order: number;
  pending: number;
  since: number;
  lapDifference: number;
}
export class RaceIncidents {
  readonly #monitors = new Map<string, DriverMonitor>();
  readonly #pairs = new Map<string, Encounter>();
  readonly #track: Track;
  constructor(starts: Iterable<DriverTiming>, track: Track) {
    this.#track = track;
    for (const d of starts)
      this.#monitors.set(d.id, {
        metrics: {
          vehicleClusters: 0,
          contactClusters: 0,
          peakApproach: 0,
          grassSeconds: 0,
          maxSpeed: 0,
          recoveries: 0,
          overtakes: 0,
          lapsPassed: 0,
          lapsRegained: 0,
        },
        contactEnd: -Infinity,
        vehicleEnd: -Infinity,
        wrongTicks: 0,
        idleTicks: 0,
        lastProgress: d.progressM,
      });
  }
  metrics(id: string) {
    return { ...this.#monitors.get(id)!.metrics };
  }
  discontinuity(id: string, recovery: boolean) {
    if (recovery) this.#monitors.get(id)!.metrics.recoveries++;
    for (const key of this.#pairs.keys())
      if (key.split('|').includes(id)) this.#pairs.delete(key);
  }
  accept(
    frame: WorldFrame,
    drivers: ReadonlyMap<string, DriverTiming>,
    emit: (data: RaceEventData) => void,
  ) {
    const active: DriverTiming[] = [];
    for (const [i, car] of frame.cars.entries()) {
      const d = drivers.get(car.id)!,
        m = this.#monitors.get(car.id)!,
        r = m.metrics;
      const start = (frame.index - 1) / 60,
        end = Math.min(frame.index / 60, d.stoppedAt ?? Infinity);
      if (end <= start || (d.status !== 'running' && d.stoppedAt === null))
        continue;
      const sample = frame.evaluation![i],
        before = m.lastProgress,
        now = d.laps * d.length + d.progressM;
      const delta = sample.travel.reduce(
        (sum, f) => (f.kind === 'move' ? sum + f.delta : sum),
        0,
      );
      m.lastProgress = now;
      m.wrongTicks = delta * 60 < -1 ? m.wrongTicks + 1 : 0;
      m.idleTicks = now <= before + 1e-8 ? m.idleTicks + 1 : 0;
      if (
        d.status === 'running' &&
        (m.wrongTicks === 121 || m.idleTicks === 901)
      )
        emit({
          kind: 'signal',
          signal: m.wrongTicks === 121 ? 'wrongWay' : 'inactive',
          driver: d.id,
        });
      const state = car.state;
      r.maxSpeed = Math.max(
        r.maxSpeed,
        Math.hypot(state.velocityMps.x, state.velocityMps.y),
      );
      const axles = car.physics;
      if (axles)
        r.grassSeconds +=
          ((end - start) *
            (Number(axles.front.surface.surface === 'grass') +
              Number(axles.rear.surface.surface === 'grass'))) /
          2;
      for (const c of sample.contacts) {
        if (Math.min(c.end, end) <= Math.max(start, c.start)) continue;
        if (c.start >= m.contactEnd + 0.25) {
          r.contactClusters++;
          emit({ kind: 'signal', signal: 'yellow', driver: d.id });
        }
        m.contactEnd = Math.max(m.contactEnd, c.end);
        r.peakApproach = Math.max(r.peakApproach, c.approach);
        if (c.partners.some((id) => drivers.has(id))) {
          if (c.start >= m.vehicleEnd + 0.25) r.vehicleClusters++;
          m.vehicleEnd = Math.max(m.vehicleEnd, c.end);
        }
      }
      if (d.status === 'running' && d.valid && d.forward) active.push(d);
      else this.discontinuity(d.id, false);
    }
    for (let i = 0; i < active.length; i++)
      for (let j = i + 1; j < active.length; j++)
        this.#compare(active[i], active[j], frame, emit);
  }
  #compare(
    a: DriverTiming,
    b: DriverTiming,
    frame: WorldFrame,
    emit: (event: RaceEventData) => void,
  ) {
    const tick = frame.index;
    const key = a.id + '|' + b.id,
      delta = (a.laps - b.laps) * a.length + a.progressM - b.progressM;
    const order = Math.sign(delta),
      lapDifference = Math.trunc(delta / a.length);
    const p = this.#pairs.get(key);
    if (!p) {
      this.#pairs.set(key, { order, pending: 0, since: tick, lapDifference });
      return;
    }
    if (lapDifference !== p.lapDifference) {
      const driver = lapDifference > p.lapDifference ? a.id : b.id;
      const passed = Math.abs(lapDifference) > Math.abs(p.lapDifference);
      const metric = this.#monitors.get(driver)!.metrics;
      if (passed) metric.lapsPassed++;
      else metric.lapsRegained++;
      emit({
        kind: 'pass',
        maneuver: passed ? 'lap' : 'unlap',
        driver,
        other: driver === a.id ? b.id : a.id,
      });
      if (passed)
        emit({
          kind: 'signal',
          signal: 'blue',
          driver: driver === a.id ? b.id : a.id,
        });
      p.lapDifference = lapDifference;
      p.pending = 0;
      p.order = order;
      return;
    }
    if (a.laps !== b.laps || !order) {
      p.pending = 0;
      return;
    }
    if (order === p.order) {
      p.pending = 0;
      return;
    }
    if (p.order === 0) {
      p.order = order;
      return;
    }
    if (p.pending !== order) {
      p.pending = order;
      p.since = tick;
    }
    if (tick - p.since < 60 || Math.abs(delta) < GT_01.lengthM + 1) return;
    const driver = order > 0 ? a.id : b.id;
    const leader = frame.cars.find((c) => c.id === driver)!;
    const follower = frame.cars.find(
      (c) => c.id === (order > 0 ? b.id : a.id),
    )!;
    const tangent = this.#track.sample(follower.lap.s).tangent;
    const halfExtent = (angle: number) => {
      const axes = headingAxes(angle);
      return (
        (GT_01.lengthM * Math.abs(dot(axes.forward, tangent)) +
          GT_01.widthM * Math.abs(dot(axes.left, tangent))) /
        2
      );
    };
    const clearance =
      dot(
        difference(leader.state.positionM, follower.state.positionM),
        tangent,
      ) -
      halfExtent(leader.state.headingRad) -
      halfExtent(follower.state.headingRad);
    if (clearance < 1) return;
    this.#monitors.get(driver)!.metrics.overtakes++;
    emit({
      kind: 'pass',
      maneuver: 'overtake',
      driver,
      other: driver === a.id ? b.id : a.id,
    });
    p.order = order;
    p.pending = 0;
  }
}
