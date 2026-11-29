import { interpolateAngle } from '../core/math';
import type { WorldFrame } from '../game/world';
import type { RaceConfig } from './contracts';
import type { DriverTiming } from './timing';
import { GhostWriter, ghostLimits, type GhostData } from './ghost';
import { recordContext } from './results';

export class TrialCapture {
  readonly best = new Map<
    string,
    { lap: number; seconds: number; ghost: GhostData | null }
  >();
  #active: GhostWriter | null = null;
  #origin: number | null = null;
  #grid = true;
  #context = '';
  #previousStation: number | null = null;
  #continuous = true;
  referenceBytes = 0;
  forward = true;
  readonly #session: string;
  readonly #digest: string;
  readonly #config: RaceConfig;
  readonly #length: number;
  constructor(
    session: string,
    digest: string,
    config: RaceConfig,
    length: number,
  ) {
    this.#session = session;
    this.#digest = digest;
    this.#config = config;
    this.#length = length;
  }
  get origin() {
    return this.#origin;
  }
  get context() {
    return this.#context;
  }
  update(
    previous: WorldFrame,
    current: WorldFrame,
    driver: DriverTiming,
    priorLaps: number,
  ) {
    const car = current.cars[0],
      prior = previous.cars[0],
      start = (current.index - 1) / 60,
      end = current.index / 60;
    if (!car || !prior || !current.evaluation?.length) return;
    this.forward = driver.forward;
    let laps = priorLaps;
    for (const f of current.evaluation[0].travel) {
      if (f.kind === 'invalidate') {
        this.#grid = false;
        this.#active = null;
        this.#origin = null;
        this.#context = '';
        this.#previousStation = null;
      } else if (f.kind === 'move') {
        if (
          this.#previousStation !== null &&
          Math.abs(f.fromS - this.#previousStation) > 1e-7
        )
          this.#continuous = false;
        this.#previousStation = f.toS;
      } else if ((f.kind === 'start' || f.kind === 'finish') && f.point) {
        const heading = interpolateAngle(
          prior.state.headingRad,
          car.state.headingRad,
          Math.max(0, Math.min(1, (f.time - start) * 60)),
        );
        const boundary = { x: f.point.x, y: f.point.y, heading };
        if (f.kind === 'finish') {
          laps++;
          if (laps <= driver.laps && this.#active && this.#origin !== null) {
            const old = this.best.get(this.#context);
            if (!old || f.lapTime < old.seconds) {
              this.#active.append(
                {
                  ...boundary,
                  t: f.lapTime,
                  progress: this.#length,
                  continuous: this.#continuous,
                },
                true,
              );
              const ghost = this.#active.finish({
                session: this.#session,
                config: this.#digest,
                driver: car.id,
                context: this.#context,
                lap: laps,
                duration: f.lapTime,
                originSeconds: this.#origin,
                length: this.#length,
              });
              this.best.set(this.#context, {
                lap: laps,
                seconds: f.lapTime,
                ghost,
              });
            }
          }
          this.#active = null;
          this.#origin = null;
        } else if (driver.status === 'running') {
          this.#origin = f.time;
          this.#context = recordContext(
            this.#config,
            this.#config.roster[0],
            laps + 1,
            this.#grid ? 'first-after-grid' : 'flying',
          );
          const retained = [...this.best.values()].reduce(
            (n, r) => n + (r.ghost?.bytes.length ?? 0),
            0,
          );
          this.#active = new GhostWriter(
            ghostLimits.bytes - retained - this.referenceBytes,
          );
          this.#active.append(
            { ...boundary, t: 0, progress: 0, continuous: true },
            true,
          );
          this.#continuous = true;
          this.#grid = false;
          this.#previousStation = f.station;
        }
      }
    }
    if (
      this.#active &&
      this.#origin !== null &&
      driver.valid &&
      current.index % 2 === 0 &&
      end > this.#origin
    ) {
      this.#active.append({
        t: end - this.#origin,
        x: car.state.positionM.x,
        y: car.state.positionM.y,
        heading: car.state.headingRad,
        progress: driver.progressM,
        continuous: this.#continuous && !car.state.discontinuity,
      });
      this.#continuous = true;
    }
  }
}
