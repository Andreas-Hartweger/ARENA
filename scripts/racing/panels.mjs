import { digest } from '../evolution-runtime.mjs';
import { hashJSON } from '../research/manifest.mjs';
const { SeededRandom } = await import('../../src/core/random.ts');
const { scenario, standardTask } =
  await import('../../src/training/episode.ts');
const { startGrid } = await import('../../src/tracks/grid.ts');
const { createTrack } = await import('../../src/tracks/track.ts');
const { GT_01 } = await import('../../src/vehicles/vehicleDefinition.ts');
const track = createTrack();
export function expandCase(row, models, scoring = 'race-v1') {
  const { focal, starts, opponents } = row;
  const controllers = opponents.map((o) => {
    if (o.kind === 'pace-v1') return { ...o };
    const m = models.get(o.genome);
    if (!m || m.version !== o.version) throw Error('Missing frozen opponent');
    return m.controller;
  });
  return {
    id: row.id,
    seed: row.seed,
    purpose: row.purpose,
    task: { ...standardTask },
    race: {
      schema: 'arena.race.scenario.v1',
      scoring,
      focal,
      starts,
      opponents: controllers,
    },
  };
}
function ref(m) {
  return { kind: 'neural-v1', version: m.version, genome: m.hash };
}
function pace(speedMps, delayTicks = 0, brakeTick = 0, brakeDuration = 0) {
  return { kind: 'pace-v1', speedMps, delayTicks, brakeTick, brakeDuration };
}
export function buildRacePanel(group, root, models) {
  if (!['training', 'development', 'final'].includes(group))
    throw Error('Invalid panel');
  const rng = new SeededRandom(root),
    roster = [...models.values()],
    training = group === 'training';
  const cases = [];
  const names = [
    'T-FOLLOW',
    'T-PASS',
    'T-DUEL',
    'T-FIELD',
    'T-LEAD',
    'T-BRAKE',
  ];
  for (let i = 0; i < (training ? names.length : 24); i++) {
    const count = (training ? i === 3 : i >= 12) ? 4 : 2;
    const focal = training
      ? [1, 1, 0, 2, 0, 1][i]
      : count === 2
        ? i % 2
        : (i - 12) % 4;
    const geometry = startGrid(track, count, GT_01.lengthM, GT_01.widthM);
    const follow = training ? [0, 1, 4, 5].includes(i) : i % 6 === 0;
    const startSpeed = training ? 0 : i % 3 === 0 ? 0 : 3 * rng.next();
    const mirror = training ? 1 : i % 4 < 2 ? 1 : -1;
    const longitudinal = training ? 0 : rng.next() * 6;
    const starts = geometry.map((g, j) => {
      const loc = track.project(g.position, 0);
      return {
        version: 1,
        kind: 'road',
        stationM: loc.s - longitudinal - (follow ? j * 2 : 0),
        lateralM: follow
          ? training && i === 1
            ? j === 0
              ? 1.4
              : -1.4
            : 0
          : mirror * loc.lateral + (training ? 0 : rng.next() * 0.8 - 0.4),
        headingRad: training ? 0 : (rng.next() - 0.5) * 0.06,
        speedMps: startSpeed,
      };
    });
    const opponents = [];
    for (let j = 0; j < count; j++)
      if (j !== focal) {
        if (training) {
          const fixture =
            i === 0
              ? pace(10)
              : i === 1
                ? { ...pace(8), laneM: 1.4 }
                : i === 4
                  ? pace(14, 20)
                  : i === 5
                    ? pace(12, 0, 170, 45)
                    : null;
          opponents.push(fixture ?? ref(roster[(i + j) % roster.length]));
        } else {
          const variant = (i + j) % 6;
          opponents.push(
            variant < 3
              ? ref(roster[variant])
              : pace(
                  8 + rng.next() * 6,
                  variant === 3 ? 24 : 0,
                  variant === 4 ? 150 : 0,
                  variant === 4 ? 36 : 0,
                ),
          );
        }
      }
    const row = {
      id: training
        ? names[i]
        : (group === 'development' ? 'D-RACE-' : 'H-RACE-') +
          String(i + 1).padStart(2, '0'),
      class: training
        ? names[i].slice(2).toLowerCase()
        : follow
          ? 'following'
          : count === 2
            ? 'duel'
            : 'field',
      seed: Math.floor(rng.next() * 2 ** 32),
      purpose: training
        ? 'training'
        : group === 'development'
          ? 'validation'
          : 'test',
      focal,
      starts,
      opponents,
    };
    const s = scenario(digest, expandCase(row, models));
    cases.push({ ...row, effective: s.race.effective, evaluation: s.key });
  }
  const manifest = {
    schema: 'arena.race.panel.v1',
    group,
    root,
    contracts: {
      track: 'academy.v1',
      physics: 'first-drive.v1',
      world: 'arena.race.world.v1',
      sensorHz: 30,
      decisionHz: 30,
      physicsHz: 60,
      task: standardTask,
      precision: 'float64',
      terminal: 'certified-goal-before-timeout-before-no-progress',
      postFinish: 'active-through-common-horizon',
    },
    cases,
  };
  return { ...manifest, hash: hashJSON(manifest) };
}
export function verifySplit(panels) {
  const all = panels.flatMap((p) => p.cases);
  if (new Set(all.map((c) => c.effective)).size !== all.length)
    throw Error('Duplicate effective race case');
  for (const p of panels.filter((p) => p.group !== 'training')) {
    for (const n of [2, 4]) {
      const fields = p.cases.filter((c) => c.starts.length === n);
      if (
        fields.length !== 12 ||
        Array.from(
          { length: n },
          (_, i) => fields.filter((c) => c.focal === i).length,
        ).some((v) => v !== 12 / n)
      )
        throw Error('Unbalanced field');
    }
  }
}
