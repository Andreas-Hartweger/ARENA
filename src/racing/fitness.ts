import { bounded } from '../training/fitness';

export function raceFitness(
  N: number,
  L: number,
  success: boolean,
  P: number,
  A: number,
  K: number,
  Q: number,
  ownFinish: number | null,
  vehicleContacts: number,
  opponents: readonly (number | null)[],
) {
  bounded(N, 1, 1000000, 'task laps', true);
  bounded(L, 0, N, 'completed laps', true);
  if (success !== (L === N) || success !== (ownFinish !== null))
    throw Error('Inconsistent terminal race result');
  for (const part of [P, A, K, Q]) bounded(part, 0, 1, 'race component');
  if (success && P !== 1) throw Error('Incomplete certified progress');
  if (ownFinish !== null) bounded(ownFinish, 0, 120, 'focal time');
  for (const x of opponents)
    if (x !== null) bounded(x, 0, 120, 'opponent time');
  bounded(
    vehicleContacts,
    0,
    Number.MAX_SAFE_INTEGER,
    'vehicle contacts',
    true,
  );
  const C =
    ownFinish === null || vehicleContacts > 0 || !opponents.length
      ? 0
      : opponents.filter((other) => other !== null && other > ownFinish)
          .length / opponents.length;
  const R = 800 * P + 10 * A + 15 * K + 75 * P * Q + 100 * P * C;
  return { C, R, F: 1100 * ((N + 1) * Number(success) + L) + R };
}
