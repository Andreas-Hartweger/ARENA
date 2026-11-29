import { expect, it } from 'vitest';
import {
  GhostWriter,
  GhostPlayback,
  ghostLimits,
} from '../../src/racing/ghost';
import { sha256 } from '../../src/runtime/fingerprint';
import { DriverTiming } from '../../src/racing/timing';
const meta = {
  config: 'a'.repeat(64),
  context: 'b'.repeat(64),
  session: 'ed7d04ed-1519-4ab8-8419-b7abf8a7c1a3',
  driver: 'player',
  lap: 1,
  duration: 0.252,
  originSeconds: 0,
  length: 12,
};
const s = (t: number, progress: number, heading = -3.1, continuous = true) => ({
  t,
  x: t,
  y: 0,
  heading,
  progress,
  continuous,
});
it('interpolates a wrapped heading at exact sub-tick boundaries and indexes first forward travel', () => {
  const w = new GhostWriter();
  w.append(s(0, 0, 3.1), true);
  [1, 3, 2, 4, 6, 3, 9].forEach((p, i) =>
    w.append(s((i + 1) / 30, p, -3.1, i !== 4)),
  );
  w.append(s(meta.duration, 12), true);
  const data = w.finish(meta)!;
  const play = new GhostPlayback(data, meta.context);
  expect(play.at(-0.1)).toBeNull();
  expect(play.at(2.435001)).toBeNull();
  expect(Math.abs(play.at(1 / 60)!.heading)).toBeCloseTo(Math.PI, 9);
  expect(play.at(0.15)).toBeNull();
  expect(play.at(meta.duration)!.t).toBe(meta.duration);
  expect(play.delta(0.04, 2, true, true)).toBeCloseTo(-0.01);
  expect(play.delta(0.07, 2, true, true)).toBeCloseTo(0.02);
  // The discontinuous 4->6 skips 5; the later legal 3->9 supplies its first passage.
  expect(play.delta(1, 5, true, true)).toBeCloseTo(1 - 19 / 90, 12);
  expect(play.delta(1, 4, true, true)).toBeCloseTo(1 - 4 / 30, 12);
  expect(play.delta(1, 2, true, false)).toBeNull();
  expect(play.delta(1, 2, false, true)).toBeNull();
  expect(() => new GhostPlayback(data, 'c'.repeat(64))).toThrow();
  for (const value of [NaN, -0.01, 2.5, 0]) {
    const bytes = data.bytes.slice();
    new DataView(bytes.buffer).setFloat64(41, value, true);
    expect(
      () =>
        new GhostPlayback(
          { ...data, bytes, info: { ...data.info, sha256: sha256(bytes) } },
          meta.context,
        ),
    ).toThrow();
  }
  const bytes = data.bytes.slice();
  bytes[23] ^= 1;
  expect(() => new GhostPlayback({ ...data, bytes }, meta.context)).toThrow();
  expect(
    () =>
      new GhostPlayback(
        { ...data, info: { ...data.info, count: ghostLimits.regular + 3 } },
        meta.context,
      ),
  ).toThrow();
});
it('leaves untraversed progress gaps open and uses the earliest certified forward segment', () => {
  const w = new GhostWriter();
  w.append(s(0, 0), true);
  [2, 8, 10, 7, 9, 9, 11].forEach((p, i) =>
    w.append(s((i + 1) / 30, p, 0, i !== 1)),
  );
  w.append(s(meta.duration, 12), true);
  const play = new GhostPlayback(w.finish(meta)!, meta.context);
  expect(play.delta(1, 4, true, true)).toBeNull();
  expect(play.delta(1, 7.5, true, true)).toBeCloseTo(1 - 4.25 / 30, 12);
  expect(play.delta(1, 9, true, true)).toBeCloseTo(1 - 2.5 / 30, 12);
  expect(play.delta(1, 0, true, true)).toBe(1);
  expect(play.delta(1, 12, true, true)).toBeCloseTo(1 - meta.duration, 12);
});
it('reserves managed capture memory before growth and retains timing after trace exhaustion', () => {
  const w = new GhostWriter(80 * 1024);
  for (let i = 0; i < 5000; i++) w.append(s(i / 30, i));
  expect(w.finish(meta)).toBeNull();
  const d = new DriverTiming('driver', -8, 12, 4);
  for (let i = 0; i < 1010; i++) {
    const t = i * 4;
    d.accept({ kind: 'start', time: t, station: 0 }, t);
    d.accept(
      { kind: 'finish', time: t + 1 + (i % 3), lapTime: 1 + (i % 3) },
      t,
    );
  }
  const retained = d.retainedLaps();
  expect(retained).toHaveLength(1000);
  expect(retained[0].lap).toBe(1);
  expect(retained.some((r) => r.lap === 4)).toBe(true);
  expect(retained.at(-1)?.lap).toBe(1010);
});
