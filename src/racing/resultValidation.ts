import type { RaceResult } from './contracts';
import { prepareRaceConfig } from './config';
import { eligibleLaps, recordContext } from './results';
import { canonical } from '../ai/schema';
import { bounded } from '../training/fitness';
import { decode, type StoredObject, type StorePort } from '../storage/objects';

export function validateResult(result: RaceResult) {
  if (
    result?.schema !== 'arena.race.result.v1' ||
    typeof result.session !== 'string' ||
    !/^[a-f0-9-]{36}$/.test(result.session) ||
    !/^[a-f0-9]{64}$/.test(result.eventDigest) ||
    prepareRaceConfig(result.config).digest !== result.configDigest
  )
    throw Error('Invalid race header');
  bounded(result.elapsedSeconds, 0, Number.MAX_SAFE_INTEGER, 'elapsed');
  if (result.work) {
    const ticks = result.work.worldTicks;
    bounded(ticks, 0, Number.MAX_SAFE_INTEGER, 'world ticks', true);
    bounded(
      result.work.vehicleTicks,
      ticks,
      ticks * result.config.roster.length,
      'vehicle ticks',
      true,
    );
    if (Math.abs(ticks / 60 - result.elapsedSeconds) > 1e-8)
      throw Error('Invalid race resource receipt');
  }
  if (result.activity) {
    const activity = result.activity;
    if (
      activity.schema !== 'arena.human-driving.v1' ||
      typeof activity.started !== 'boolean' ||
      !result.config.roster.some((p) => p.driver.kind === 'human') ||
      Object.keys(activity).length !== 5
    )
      throw Error('Invalid human activity receipt');
    bounded(
      activity.ticks,
      0,
      Math.round(result.elapsedSeconds * 60),
      'human ticks',
      true,
    );
    bounded(
      activity.invalidLaps,
      0,
      Number.MAX_SAFE_INTEGER,
      'invalid laps',
      true,
    );
    bounded(activity.distanceM, 0, Number.MAX_SAFE_INTEGER, 'human distance');
    if (
      !activity.started &&
      (activity.ticks || activity.distanceM || activity.invalidLaps)
    )
      throw Error('Human activity predates green light');
  }
  const ids = new Set(result.config.roster.map((p) => p.id));
  for (const rows of [result.standings, result.drivers]) {
    if (
      !Array.isArray(rows) ||
      rows.length !== ids.size ||
      new Set(rows.map((r) => r.id)).size !== ids.size ||
      rows.some((r) => !ids.has(r.id))
    )
      throw Error('Invalid result roster');
  }
  for (const r of result.standings) {
    if (
      !['finished', 'dnf', 'dns', 'dsq'].includes(r.status) ||
      (r.rawTime === null) !== (r.correctedTime === null) ||
      (r.status === 'finished') !== (r.rawTime !== null)
    )
      throw Error('Invalid classification');
    if (r.rawTime !== null)
      bounded(r.rawTime, 0, result.elapsedSeconds, 'finish');
    if (r.correctedTime !== null)
      bounded(
        r.correctedTime,
        r.rawTime!,
        Number.MAX_SAFE_INTEGER,
        'adjusted finish',
      );
    bounded(r.laps, 0, Number.MAX_SAFE_INTEGER, 'lap count', true);
    if (r.rank !== null) bounded(r.rank, 1, ids.size, 'rank', true);
  }
  for (const d of result.drivers) {
    if (!Array.isArray(d.history) || d.history.length > 1000)
      throw Error('Invalid lap history');
    bounded(d.distanceM, 0, Number.MAX_SAFE_INTEGER, 'distance');
    let prior = 0;
    for (const lap of d.history) {
      if (
        lap.start !== undefined &&
        !['first-after-grid', 'flying'].includes(lap.start)
      )
        throw Error('Invalid lap start context');
      bounded(lap.lap, prior + 1, Number.MAX_SAFE_INTEGER, 'lap number', true);
      bounded(
        lap.seconds,
        Number.EPSILON,
        result.elapsedSeconds,
        'lap seconds',
      );
      if (
        lap.sectors !== null &&
        (lap.sectors.length !== 3 ||
          lap.sectors.some((s: number) => !(Number.isFinite(s) && s > 0)) ||
          Math.abs(
            lap.sectors.reduce((a: number, b: number) => a + b, 0) -
              lap.seconds,
          ) > 1e-8)
      )
        throw Error('Invalid sector timing');
      prior = lap.lap;
    }
  }
}
export function checkLapWitness(
  result: RaceResult,
  expected: ReturnType<typeof eligibleLaps>[number],
  value: StoredObject,
) {
  const actual = decode<typeof expected>(value);
  if (canonical(expected) === canonical(actual)) return;
  const driver = result.config.roster.find((p) => p.id === expected.driver)!;
  const lap = result.drivers
    .find((p) => p.id === expected.driver)!
    .history.find((l) => l.lap === expected.lap)!;
  const context = recordContext(
    result.config,
    driver,
    expected.lap,
    lap.start,
    true,
  );
  if (canonical({ ...expected, context }) !== canonical(actual))
    throw Error('Invalid race lap record');
}
export async function checkRaceObject(
  store: Pick<StorePort, 'get'>,
  value: StoredObject,
) {
  const { id, refs } = value.meta;
  if (refs.length === 1 && refs[0].startsWith('record:race:')) {
    const parent = await store.get(refs[0]);
    if (!parent) throw Error('Missing race parent');
    const result = decode<RaceResult>(parent);
    validateResult(result);
    const expected = eligibleLaps(result).find(
      (l) => id === refs[0] + ':' + l.driver + ':' + l.lap,
    );
    if (!expected) throw Error('Invalid race lap record');
    checkLapWitness(result, expected, value);
    return;
  }
  const result = decode<RaceResult>(value);
  validateResult(result);
  const versions = new Set(
    result.config.roster.flatMap((p) =>
      p.driver.kind === 'neural' ? [p.driver.version] : [],
    ),
  );
  if (
    id !== 'record:race:' + result.session ||
    refs.length !== versions.size ||
    refs.some((ref) => !versions.has(ref))
  )
    throw Error('Invalid race references');
}
