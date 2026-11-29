import { bounds, overlaps, wallShape } from './contact';
import type { Barrier } from '../tracks/track';

type Box = ReturnType<typeof bounds>;
interface CompiledWall {
  id: string;
  shape: ReturnType<typeof wallShape>;
  box: Box;
}
export type Walls = readonly CompiledWall[];
// Sorted interval ends bound the search without assumptions about barrier length.
const indices = new WeakMap<Walls, { order: number[]; right: number[] }>();
export function compileWalls(barriers: readonly Barrier[]) {
  const walls = barriers.map((w) => {
    const shape = wallShape(w);
    return { id: w.id, shape, box: bounds(shape) };
  });
  const order = walls
    .map((_, i) => i)
    .sort((a, b) => walls[a].box.minX - walls[b].box.minX);
  let rightmost = -Infinity;
  const right = order.map(
    (i) => (rightmost = Math.max(rightmost, walls[i].box.maxX)),
  );
  indices.set(walls, { order, right });
  return walls;
}
export function wallCandidates(walls: Walls, box: Box) {
  const index = indices.get(walls);
  if (!index)
    return walls.flatMap((wall, i) => (overlaps(wall.box, box) ? [i] : []));
  const hits: number[] = [];
  let lo = 0,
    hi = index.order.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (index.right[mid] < box.minX) lo = mid + 1;
    else hi = mid;
  }
  for (let k = lo; k < index.order.length; k++) {
    const i = index.order[k],
      wall = walls[i].box;
    if (wall.minX > box.maxX) break;
    if (overlaps(box, wall)) hits.push(i);
  }
  return hits.sort((a, b) => a - b);
}
