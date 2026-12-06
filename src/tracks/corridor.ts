import type { Vector2 } from '../core/math';

export interface CorridorKnot {
  readonly at: number;
  readonly left: number;
  readonly right: number;
  readonly leftRunoff: number;
  readonly rightRunoff: number;
}

export type CorridorDimensions = Omit<CorridorKnot, 'at'>;
export type BoundaryLine = readonly [Vector2, Vector2];

const measures = ['left', 'right', 'leftRunoff', 'rightRunoff'] as const;

export function prepareCorridor(
  knots: readonly CorridorKnot[] | undefined,
  length: number,
  width: number,
  runoff: number,
) {
  const constant = {
    left: width / 2,
    right: width / 2,
    leftRunoff: runoff,
    rightRunoff: runoff,
  };
  if (!knots)
    return {
      boundaries: [] as number[],
      maxOuter: width / 2 + runoff,
      slope: 0,
      at: () => constant,
    };
  if (
    knots.length < 2 ||
    knots.length > 256 ||
    knots[0].at !== 0 ||
    knots.at(-1)?.at !== 1 ||
    knots.some(
      (k, i) =>
        !Number.isFinite(k.at) ||
        (i > 0 && k.at <= knots[i - 1].at) ||
        measures.some((m) => !Number.isFinite(k[m]) || k[m] <= 0),
    ) ||
    measures.some((m) => knots[0][m] !== knots.at(-1)![m])
  )
    throw Error('Invalid periodic road corridor');
  let slope = 0;
  let maxOuter = 0;
  for (const [i, k] of knots.entries()) {
    maxOuter = Math.max(
      maxOuter,
      k.left + k.leftRunoff,
      k.right + k.rightRunoff,
    );
    if (i === 0) continue;
    const prev = knots[i - 1];
    const ds = (k.at - prev.at) * length;
    slope = Math.max(
      slope,
      (Math.abs(k.left - prev.left) +
        Math.abs(k.leftRunoff - prev.leftRunoff)) /
        ds,
      (Math.abs(k.right - prev.right) +
        Math.abs(k.rightRunoff - prev.rightRunoff)) /
        ds,
    );
  }
  return {
    boundaries: knots.map((k) => k.at * length),
    maxOuter,
    slope,
    at(station: number): CorridorDimensions {
      const t = station / length;
      const i = knots.findIndex((k) => k.at > t);
      if (i < 1) return knots[0];
      const a = knots[i - 1],
        b = knots[i];
      const f = (t - a.at) / (b.at - a.at);
      const blend = (key: (typeof measures)[number]) =>
        a[key] + (b[key] - a[key]) * f;
      return {
        left: blend('left'),
        right: blend('right'),
        leftRunoff: blend('leftRunoff'),
        rightRunoff: blend('rightRunoff'),
      };
    },
  };
}

export function sidesAt(corridor: CorridorDimensions, lateral: number) {
  return lateral < 0
    ? { edge: corridor.right, limit: corridor.right + corridor.rightRunoff }
    : { edge: corridor.left, limit: corridor.left + corridor.leftRunoff };
}

export function ringLines(points: readonly Vector2[]): BoundaryLine[] {
  return points.map((a, i) => [a, points[(i + 1) % points.length]]);
}

// Edge buckets cover each horizontal band touched by a segment. A
// half-open crossing rule avoids counting the same shared vertex twice.
export function asphaltFromBoundaries(edges: readonly BoundaryLine[]) {
  const size = 8;
  const buckets = new Map<number, BoundaryLine[]>();
  for (const line of edges) {
    const [a, b] = line;
    const lo = Math.floor((Math.min(a.y, b.y) - 1e-9) / size);
    const hi = Math.floor((Math.max(a.y, b.y) + 1e-9) / size);
    for (let bin = lo; bin <= hi; bin++) {
      const slot = buckets.get(bin);
      if (slot) slot.push(line);
      else buckets.set(bin, [line]);
    }
  }
  return (p: Vector2) => {
    let inside = false;
    for (const [a, b] of buckets.get(Math.floor(p.y / size)) ?? []) {
      const d = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
      if (
        Math.abs(d) <= 1e-9 &&
        p.x >= Math.min(a.x, b.x) - 1e-9 &&
        p.x <= Math.max(a.x, b.x) + 1e-9 &&
        p.y >= Math.min(a.y, b.y) - 1e-9 &&
        p.y <= Math.max(a.y, b.y) + 1e-9
      )
        return true;
      if (
        a.y > p.y !== b.y > p.y &&
        p.x < a.x + ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y)
      )
        inside = !inside;
    }
    return inside;
  };
}
