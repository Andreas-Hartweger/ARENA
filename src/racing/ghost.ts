import { interpolateAngle, normalizeAngle } from '../core/math';
import { sha256 } from '../runtime/fingerprint';

export const ghostLimits = { regular: 120000, bytes: 8 * 1024 * 1024 } as const;
const stride = 41,
  blockRows = 256,
  overhead = 65536;
export type GhostSample = {
  t: number;
  x: number;
  y: number;
  heading: number;
  progress: number;
  continuous: boolean;
};
export interface GhostInfo {
  schema: 'arena.race.ghost.v1';
  interpolation: 'linear-shortest-arc.v1';
  clock: 'seconds-from-certified-start';
  session: string;
  config: string;
  context: string;
  driver: string;
  lap: number;
  duration: number;
  originSeconds: number;
  length: number;
  count: number;
  byteLength: number;
  sha256: string;
}
export type GhostData = { info: GhostInfo; bytes: Uint8Array };
function encode(v: DataView, offset: number, s: GhostSample) {
  v.setFloat64(offset, s.t, true);
  v.setFloat64(offset + 8, s.x, true);
  v.setFloat64(offset + 16, s.y, true);
  v.setFloat64(offset + 24, normalizeAngle(s.heading), true);
  v.setFloat64(offset + 32, s.progress, true);
  v.setUint8(offset + 40, Number(s.continuous));
}
function sample(v: DataView, i: number): GhostSample {
  const o = i * stride;
  return {
    t: v.getFloat64(o, true),
    x: v.getFloat64(o + 8, true),
    y: v.getFloat64(o + 16, true),
    heading: v.getFloat64(o + 24, true),
    progress: v.getFloat64(o + 32, true),
    continuous: v.getUint8(o + 40) === 1,
  };
}
export class GhostWriter {
  #blocks: DataView[] = [];
  #count = 0;
  #last = -1;
  #regular = 0;
  #overflow = false;
  readonly available: number;
  constructor(available: number = ghostLimits.bytes) {
    this.available = available;
  }
  append(s: GhostSample, boundary = false) {
    if (this.#overflow) return;
    if (s.t === this.#last) return;
    if (
      !Number.isFinite(s.t) ||
      s.t < 0 ||
      s.t < this.#last ||
      ![s.x, s.y, s.heading, s.progress].every(Number.isFinite)
    )
      throw Error('Invalid ghost sample');
    const i = this.#count % blockRows;
    // Charge packed result, chunk storage and worst-case crossing index before extending.
    if (
      (!boundary && ++this.#regular > ghostLimits.regular) ||
      this.#count >= ghostLimits.regular + 2 ||
      Math.ceil((this.#count + 1) / blockRows) * blockRows * stride +
        (this.#count + 1) * (stride + 4) +
        overhead >
        this.available
    ) {
      this.#blocks = [];
      this.#overflow = true;
      return;
    }
    if (i === 0)
      this.#blocks.push(new DataView(new ArrayBuffer(blockRows * stride)));
    encode(this.#blocks.at(-1)!, i * stride, s);
    this.#count++;
    this.#last = s.t;
  }
  finish(
    meta: Pick<
      GhostInfo,
      | 'session'
      | 'config'
      | 'context'
      | 'driver'
      | 'lap'
      | 'duration'
      | 'originSeconds'
      | 'length'
    >,
  ): GhostData | null {
    if (this.#overflow || this.#count < 2) return null;
    const bytes = new Uint8Array(this.#count * stride);
    let copied = 0;
    for (const b of this.#blocks) {
      const size = Math.min(bytes.length - copied, b.byteLength);
      bytes.set(new Uint8Array(b.buffer, 0, size), copied);
      copied += size;
    }
    this.#blocks = [];
    return {
      info: {
        ...meta,
        schema: 'arena.race.ghost.v1',
        interpolation: 'linear-shortest-arc.v1',
        clock: 'seconds-from-certified-start',
        count: this.#count,
        byteLength: bytes.length,
        sha256: sha256(bytes),
      },
      bytes,
    };
  }
}
export class GhostPlayback {
  readonly #view: DataView;
  readonly #forwardRuns: Uint32Array;
  readonly #size: number;
  readonly data: GhostData;
  constructor(data: GhostData, context: string) {
    this.data = data;
    const { info: m, bytes } = data;
    if (
      !m ||
      m.schema !== 'arena.race.ghost.v1' ||
      m.clock !== 'seconds-from-certified-start' ||
      m.interpolation !== 'linear-shortest-arc.v1' ||
      !/^[a-f0-9-]{36}$/.test(m.session) ||
      !m.driver ||
      !Number.isSafeInteger(m.lap) ||
      m.lap < 1 ||
      !/^[a-f0-9]{64}$/.test(m.config) ||
      !/^[a-f0-9]{64}$/.test(context) ||
      m.context !== context ||
      !Number.isInteger(m.count) ||
      m.count < 2 ||
      m.count > ghostLimits.regular + 2 ||
      m.byteLength !== m.count * stride ||
      bytes.length !== m.byteLength ||
      bytes.length + m.count * 4 + overhead > ghostLimits.bytes ||
      !Number.isFinite(m.originSeconds) ||
      m.originSeconds < 0 ||
      !Number.isFinite(m.duration) ||
      m.duration <= 0 ||
      !Number.isFinite(m.length) ||
      m.length <= 0 ||
      sha256(bytes) !== m.sha256
    )
      throw Error('Incompatible or damaged ghost');
    this.#view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.#forwardRuns = new Uint32Array(m.count);
    let prev: GhostSample | undefined,
      n = 0;
    for (let i = 0; i < m.count; i++) {
      const s = sample(this.#view, i);
      if (
        ![s.t, s.x, s.y, s.heading, s.progress].every(Number.isFinite) ||
        s.t < 0 ||
        s.t > m.duration ||
        s.progress < 0 ||
        s.progress > m.length ||
        s.heading < -Math.PI ||
        s.heading >= Math.PI ||
        this.#view.getUint8(i * stride + 40) > 1 ||
        Math.abs(s.x) > 2 * m.length ||
        Math.abs(s.y) > 2 * m.length ||
        (i > 0 &&
          i < m.count - 1 &&
          Math.abs(
            (m.originSeconds + s.t) * 30 -
              Math.round((m.originSeconds + s.t) * 30),
          ) > 1e-7) ||
        (prev && (s.t <= prev.t || s.t - prev.t > 1 / 30 + 1e-8)) ||
        (!i && (s.t !== 0 || s.progress !== 0)) ||
        (i === m.count - 1 && (s.t !== m.duration || s.progress !== m.length))
      )
        throw Error('Invalid ghost sample bounds');
      if (prev && s.continuous && s.progress > prev.progress) {
        // Separate forward runs have disjoint sample pairs, even around jumps and reversals.
        if (n > 0 && this.#forwardRuns[n - 1] === i - 1)
          this.#forwardRuns[n - 1] = i;
        else {
          this.#forwardRuns[n++] = i - 1;
          this.#forwardRuns[n++] = i;
        }
      }
      prev = s;
    }
    this.#size = n;
  }
  at(t: number): GhostSample | null {
    if (!Number.isFinite(t) || t < 0 || t > this.data.info.duration)
      return null;
    const i = this.#lower(
      this.data.info.count,
      (j) => sample(this.#view, j).t >= t,
    );
    const b = sample(this.#view, i);
    if (b.t === t) return b;
    if (!b.continuous || i === 0) return null;
    const a = sample(this.#view, i - 1),
      f = (t - a.t) / (b.t - a.t);
    return {
      t,
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      heading: interpolateAngle(a.heading, b.heading, f),
      progress: a.progress + (b.progress - a.progress) * f,
      continuous: true,
    };
  }
  delta(
    elapsed: number,
    progress: number,
    valid: boolean,
    forward: boolean,
  ): number | null {
    if (
      !valid ||
      !forward ||
      !Number.isFinite(elapsed) ||
      elapsed < 0 ||
      !Number.isFinite(progress) ||
      progress < 0 ||
      progress > this.data.info.length
    )
      return null;
    if (progress === 0) return elapsed;
    for (let run = 0; run < this.#size; run += 2) {
      const first = this.#forwardRuns[run],
        last = this.#forwardRuns[run + 1];
      if (progress < this.#progress(first) || progress > this.#progress(last))
        continue;
      const offset = this.#lower(
        last - first,
        (k) => this.#progress(first + k + 1) >= progress,
      );
      const i = first + offset + 1,
        a = sample(this.#view, i - 1),
        b = sample(this.#view, i);
      return (
        elapsed -
        (a.t +
          ((b.t - a.t) * (progress - a.progress)) / (b.progress - a.progress))
      );
    }
    return null;
  }
  #progress(i: number) {
    return this.#view.getFloat64(i * stride + 32, true);
  }
  #lower(n: number, match: (i: number) => boolean) {
    let lo = 0,
      hi = n;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (match(mid)) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  }
}
