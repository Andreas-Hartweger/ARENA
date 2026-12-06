import { dot, type Vector2 } from '../core/math';
import type { TrackDefinition } from './track';

type Corner = readonly [x: number, y: number, radius: number];

function direction(a: Corner, b: Corner) {
  const x = b[0] - a[0],
    y = b[1] - a[1];
  const d = Math.hypot(x, y);
  if (!Number.isFinite(d) || d <= 0)
    throw Error('Invalid circuit control polygon');
  return { x: x / d, y: y / d };
}

export function tangentFillets(corners: readonly Corner[]) {
  if (corners.length < 3) throw Error('Track needs at least three corners');
  const turns = corners.map((corner, i) => {
    const before = corners[(i + corners.length - 1) % corners.length];
    const after = corners[(i + 1) % corners.length];
    const incoming = direction(before, corner);
    const outgoing = direction(corner, after);
    const turnRad = Math.atan2(
      incoming.x * outgoing.y - incoming.y * outgoing.x,
      dot(incoming, outgoing),
    );
    const radius = corner[2];
    const cut = radius * Math.tan(Math.abs(turnRad) / 2);
    if (
      !Number.isFinite(cut) ||
      cut <= 0 ||
      Math.abs(turnRad) >= Math.PI - 1e-6
    )
      throw Error('Invalid tangent fillet');
    return { radius, turnRad, incoming, outgoing, cut };
  });
  const point = (index: number, side: 'start' | 'end'): Vector2 => {
    const turn = turns[index];
    const d = side === 'start' ? -turn.cut : turn.cut;
    const axis = side === 'start' ? turn.incoming : turn.outgoing;
    return {
      x: corners[index][0] + axis.x * d,
      y: corners[index][1] + axis.y * d,
    };
  };
  const pieces: TrackDefinition['pieces'][number][] = [];
  for (let i = 0; i < corners.length; i++) {
    const j = (i + 1) % corners.length;
    const a = point(i, 'end'),
      b = point(j, 'start');
    const length = dot({ x: b.x - a.x, y: b.y - a.y }, turns[i].outgoing);
    if (!(length > 1e-6)) throw Error('Fillets overlap on circuit straight');
    pieces.push(
      { kind: 'line', length },
      { kind: 'arc', radius: turns[j].radius, turnRad: turns[j].turnRad },
    );
  }
  return {
    origin: point(0, 'end'),
    heading: Math.atan2(turns[0].outgoing.y, turns[0].outgoing.x),
    pieces,
  };
}
