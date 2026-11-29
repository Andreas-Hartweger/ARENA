import { compileWalls, wallCandidates } from '../collision/broadphase';
import { bounds, sat } from '../collision/contact';
import type { Track } from '../tracks/track';
import { corners, type Footprint } from '../tracks/grid';
export function validateGrid(track: Track, grid: readonly Footprint[]) {
  const walls = compileWalls(track.barriers);
  const shapes = grid.map(corners);
  for (const [i, shape] of shapes.entries()) {
    const station = track.project(grid[i].position, 0).s;
    if (
      shape.some(
        (p) =>
          track.surfaceQuery(p) !== 'asphalt' ||
          track.project(p, station).s >= 0,
      ) ||
      wallCandidates(walls, bounds(shape)).some(
        (k) => sat(shape, walls[k].shape) !== null,
      ) ||
      shapes.slice(0, i).some((other) => sat(shape, other) !== null)
    )
      throw Error('Illegal grid footprint at slot ' + i);
  }
}
