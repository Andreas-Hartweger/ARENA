import { expect, it } from 'vitest';
import { corners } from '../../src/tracks/grid';
import { createTrack, shift } from '../../src/tracks/track';
import { compileWalls, wallCandidates } from '../../src/collision/broadphase';
import {
  bounds,
  overlaps,
  respond,
  sat,
  sweptBounds,
  type Body,
} from '../../src/collision/contact';
import { solveContacts } from '../../src/collision/solver';
import { SeededRandom } from '../../src/core/random';
import { GT_01 } from '../../src/vehicles/vehicleDefinition';
import { TICK_SECONDS } from '../../src/core/ticks';

const car = (id: string, x: number, v: number, y = 0): Body => ({
  id,
  position: { x, y },
  heading: 0,
  lengthM: GT_01.lengthM,
  widthM: GT_01.widthM,
  velocity: { x: v, y: 0 },
  yaw: 0,
  invMass: 1 / GT_01.massKg,
  invInertia: 1 / GT_01.yawInertiaKgM2,
});
const wall = compileWalls([
  {
    id: 'thin',
    a: { x: 0, y: -20 },
    b: { x: 0, y: 20 },
    outerA: { x: 0.02, y: -20 },
    outerB: { x: 0.02, y: 20 },
  },
]);
const energy = (b: Body) =>
  (b.velocity.x ** 2 + b.velocity.y ** 2) / 2 / b.invMass +
  b.yaw ** 2 / 2 / b.invInertia;
it('returns the exhaustive set of swept wall pairs in canonical order', () => {
  const track = createTrack(),
    walls = compileWalls(track.barriers),
    rng = new SeededRandom(47);
  for (let i = 0; i < 600; i++) {
    const p = track.sample(track.length * rng.next(), 35 * rng.next() - 17.5);
    const b = car('a', p.position.x, 150 * rng.next() - 75, p.position.y);
    b.velocity = { ...b.velocity, y: 150 * rng.next() - 75 };
    b.yaw = 12 * rng.next() - 6;
    const box = sweptBounds(b, TICK_SECONDS);
    expect(wallCandidates(walls, box)).toEqual(
      walls.flatMap((w, k) => (overlaps(w.box, box) ? [k] : [])),
    );
  }
});
// Diagnostic integration uses 512 equal slices per physics tick and exhaustive SAT.
function fine(bodies: Body[], barrier: boolean) {
  const dt = TICK_SECONDS / 512;
  for (let k = 0; k < 512; k++) {
    for (const b of bodies) {
      b.position = shift(b.position, b.velocity, dt);
      b.heading += b.yaw * dt;
    }
    const a = bodies[0],
      b = bodies[1];
    const c = sat(corners(a), barrier ? wall[0].shape : corners(b));
    if (c) respond(a, b ?? null, c);
  }
}
for (const speed of [20, 100, 250])
  for (const angle of [0, 0.18]) {
    it(
      'sweeps thin barrier and opposed vehicles at ' +
        speed +
        ' km/h, angle ' +
        angle,
      () => {
        const v = speed / 3.6;
        for (const barrier of [true, false]) {
          const a = car('a', 0, v);
          a.heading = angle;
          a.position = {
            ...a.position,
            x: -bounds(corners(a)).maxX - (v * TICK_SECONDS) / 4,
          };
          const bodies = barrier
            ? [a]
            : [a, car('b', 2.25 + (v * TICK_SECONDS) / 4, -v)];
          const diagnostic = structuredClone(bodies),
            before = bodies.reduce((s, b) => s + energy(b), 0);
          fine(diagnostic, barrier);
          const r = solveContacts(
            bodies,
            barrier ? wall : [],
            1,
            true,
            true,
            true,
          );
          expect(
            r.fallback,
            JSON.stringify({ barrier, bodies, diagnostic, events: r.events }),
          ).toBe(false);
          expect(r.events).toHaveLength(1);
          expect(r.events[0].impulse).toBeGreaterThan(0);
          if (barrier)
            expect(bounds(corners(a)).maxX).toBeLessThanOrEqual(0.011);
          else {
            expect(a.position.x).toBeLessThan(bodies[1].position.x);
            expect(
              sat(corners(a), corners(bodies[1]))?.depth ?? 0,
            ).toBeLessThanOrEqual(0.011);
          }
          expect(bodies.reduce((s, b) => s + energy(b), 0)).toBeLessThan(
            before,
          );
          for (const [i, b] of bodies.entries()) {
            expect(
              Math.abs(b.position.x - diagnostic[i].position.x),
            ).toBeLessThan(0.12);
            expect(
              Math.abs(b.velocity.x - diagnostic[i].velocity.x),
            ).toBeLessThan(0.04 * v + 0.01);
            expect(Math.abs(b.yaw - diagnostic[i].yaw)).toBeLessThan(
              0.06 * v + 0.01,
            );
          }
          if (!barrier) {
            expect(a.velocity.x + bodies[1].velocity.x).toBeCloseTo(0, 9);
            expect(a.velocity.y + bodies[1].velocity.y).toBeCloseTo(0, 9);
          }
        }
      },
    );
  }
it('dissipates passive off-centre side contact, with friction and correct torque sign', () => {
  const a = car('a', 0, 12),
    b = car('b', 0, 0, 1.9);
  a.velocity = { ...a.velocity, y: 8 };
  const before = energy(a) + energy(b);
  const hit = respond(a, b, {
    normal: { x: 0, y: 1 },
    point: { x: 1.3, y: 0.95 },
    depth: 0.05,
  });
  expect(hit.normalSpeed).toBe(-8);
  expect(hit.impulse).toBeGreaterThan(0);
  expect(a.velocity.x).toBeLessThan(12);
  expect(a.yaw).toBeLessThan(0);
  expect(b.yaw).toBeGreaterThan(0);
  expect(energy(a) + energy(b)).toBeLessThan(before);
  expect([a.lengthM, a.widthM, a.invMass, a.invInertia]).toEqual([
    GT_01.lengthM,
    GT_01.widthM,
    1 / GT_01.massKg,
    1 / GT_01.yawInertiaKgM2,
  ]);
});
it('keeps an isolated symmetric three-body impact finite, passive and close to mirror symmetry', () => {
  const bodies = [
    car('left', -4.55, 12),
    car('middle', 0, 0),
    car('right', 4.55, -12),
  ];
  const before = bodies.reduce((s, b) => s + energy(b), 0);
  for (let i = 1; i <= 12; i++) solveContacts(bodies, [], i);
  expect(bodies.reduce((s, b) => s + energy(b), 0)).toBeLessThan(before);
  expect(bodies.reduce((s, b) => s + b.velocity.x, 0)).toBeCloseTo(0, 9);
  expect(Math.abs(bodies[1].velocity.x)).toBeLessThan(0.1);
  expect(Math.abs(bodies[1].position.x)).toBeLessThan(0.02);
});
