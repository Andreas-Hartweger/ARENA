import { distribution } from '../training/evolution';
import type { CaseResult, ExpectedCase } from '../research/validation';

export function racePerformance(
  panel: { expected: readonly ExpectedCase[]; actual: readonly CaseResult[] },
  genome: string,
) {
  const { expected, actual } = panel;
  const complete =
    expected.length === 24 &&
    actual.length === 24 &&
    new Set(expected.map((c) => c.effective)).size === 24 &&
    new Set(expected.map((c) => c.id)).size === 24 &&
    new Set(actual.map((c) => c.id)).size === 24 &&
    [2, 4].every((n) => expected.filter((c) => c.group === n).length === 12) &&
    expected.every((e) => {
      const c = actual.find((r) => r.id === e.id);
      if (
        !c ||
        c.genome !== genome ||
        c.effective !== e.effective ||
        c.group !== e.group ||
        !c.result.ok
      )
        return false;
      const r = c.result,
        m = r.race;
      return (
        !!m &&
        m.effective === e.effective &&
        m.worldTicks === 7200 &&
        m.vehicleTicks === 7200 * e.group &&
        m.opponents.length === e.group - 1 &&
        m.opponents.every(
          (t) => t === null || (Number.isFinite(t) && t > 0 && t <= 120),
        ) &&
        [m.vehicleClusters, m.overtakes, m.lapsPassed, m.lapsRegained].every(
          (x) => Number.isSafeInteger(x) && x >= 0,
        ) &&
        Number.isFinite(m.peakApproach) &&
        m.peakApproach >= 0 &&
        Number.isFinite(m.C) &&
        m.C >= 0 &&
        m.C <= 1 &&
        ['completed', 'timeout', 'noProgress'].includes(r.reason) &&
        Number.isSafeInteger(r.tick) &&
        r.tick >= 1 &&
        r.tick <= 7200 &&
        Number.isFinite(r.duration) &&
        r.duration > 0 &&
        r.duration <= r.tick / 60 + 1e-9 &&
        (r.reason === 'completed'
          ? r.lapTimes.length === 1 &&
            r.lapTimes[0] > 0 &&
            r.lapTimes[0] <= r.duration
          : r.lapTimes.length === 0)
      );
    });
  const all = actual.flatMap((c) =>
    c.result.ok && c.result.race
      ? [{ field: c.group, r: c.result, metrics: c.result.race }]
      : [],
  );
  const successes = all.filter((c) => c.r.reason === 'completed');
  const groups = [2, 4].map(
    (n) => successes.filter((c) => c.field === n).length,
  );
  const severe = all.filter((c) => c.metrics.peakApproach >= 10).length;
  const clean = successes.filter((c) => c.metrics.vehicleClusters === 0).length;
  const times = successes.length
    ? distribution(successes.map((c) => c.r.lapTimes[0]))
    : null;
  const lap = times
    ? {
        median: times.median,
        mean: times.mean,
        fastest: times.worst,
        slowest: times.best,
      }
    : null;
  const wins = successes.filter((c) => c.metrics.C === 1).length;
  return {
    genome,
    complete,
    success: successes.length,
    groups,
    minGroup: Math.min(...groups),
    severe,
    clean,
    cleanFraction: successes.length ? clean / successes.length : null,
    lap,
    wins,
    overtakes: all.reduce((sum, c) => sum + c.metrics.overtakes, 0),
    raceQualified:
      complete &&
      successes.length >= 18 &&
      groups.every((n) => n >= 8) &&
      severe === 0 &&
      clean >= Math.ceil(0.8 * successes.length),
  };
}
export function rankRaceDevelopment(
  a: ReturnType<typeof racePerformance>,
  b: ReturnType<typeof racePerformance>,
) {
  const A = [
    Number(!a.complete),
    Number(a.severe > 0),
    -a.success,
    -a.minGroup,
    -a.clean,
    a.lap?.median ?? Infinity,
    -a.wins,
  ];
  const B = [
    Number(!b.complete),
    Number(b.severe > 0),
    -b.success,
    -b.minGroup,
    -b.clean,
    b.lap?.median ?? Infinity,
    -b.wins,
  ];
  for (let i = 0; i < A.length; i++)
    if (A[i] !== B[i]) return A[i] < B[i] ? -1 : 1;
  return a.genome < b.genome ? -1 : a.genome > b.genome ? 1 : 0;
}
