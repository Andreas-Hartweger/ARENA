import { raceScopeObject } from '../profiles/raceData';
import { challengeObject, type Challenge } from './challenges';
import { advanceSeries, readSeries, seriesObject } from './series';
import { closedMarker } from './sessionJournal';
import { prepareBestLaps } from './bestLaps';
import { canonical } from '../ai/schema';
import { fingerprint } from '../runtime/fingerprint';
import { jsonObject, decode, type StorePort } from '../storage/objects';
import { strictJson } from '../storage/archive';
import type { RaceResult } from './contracts';
import type { RaceSession } from './session';
import { eligibleLaps } from './results';
import { validateResult } from './resultValidation';

export async function saveRace(
  db: StorePort,
  session: RaceSession,
  seriesId?: string,
  challenge?: Challenge,
) {
  if (session.owner?.owner.kind === 'guest')
    throw Error('Gastsitzungen erzeugen keine dauerhaften Rennresultate.');
  const result = session.result;
  if (!result || session.snapshot.phase !== 'completed')
    throw Error('Race has no completed result');
  const id = 'record:race:' + session.id;
  const modelVersions = result.config.roster.flatMap((p) =>
    p.driver.kind === 'neural' ? [p.driver.version] : [],
  );
  const eligible = eligibleLaps(result);
  const player =
    session.owner?.owner.kind === 'profile'
      ? session.owner.owner.id
      : undefined;
  const human =
    player && result.config.roster.find((p) => p.driver.kind === 'human');
  const personal = player
    ? eligible.filter((lap) => lap.driver === (human && human.id))
    : eligible;
  const best = await prepareBestLaps(db, personal, session.trial, player);
  const laps = eligible.map((lap) =>
    jsonObject(
      'record',
      id + ':' + lap.driver + ':' + lap.lap,
      lap,
      [id],
      true,
    ),
  );
  const summary = jsonObject('record', id, result, modelVersions, true);
  // The existing D13 writer fences the whole transaction and verifies immutable IDs byte-for-byte.
  if (challenge) best.values.push(challengeObject(challenge, result));
  if (seriesId) {
    const next = advanceSeries(await readSeries(db, seriesId), result);
    best.values.push(seriesObject(next));
    best.options.replace.push(next.id);
  }
  best.options.remove.push(...(await closedMarker(db, session.id)));
  const scope = session.owner ? [raceScopeObject(session.owner, summary)] : [];
  await db.commit([summary, ...scope, ...laps, ...best.values], best.options);
  return id;
}
export async function readRace(db: StorePort, id: string) {
  const stored = await db.get(id);
  if (
    !stored ||
    stored.meta.imported ||
    stored.meta.kind !== 'record' ||
    !id.startsWith('record:race:')
  )
    throw Error('Missing local race result');
  const result = decode<RaceResult>(stored);
  if (
    result.schema !== 'arena.race.result.v1' ||
    id !== 'record:race:' + result.session
  )
    throw Error('Invalid local race result');
  return result;
}
export function exportResult(result: RaceResult) {
  return JSON.stringify({
    schema: 'arena.race.export.v1',
    digest: fingerprint(canonical(result)),
    result,
  });
}
export function previewResult(bytes: Uint8Array) {
  const packet = strictJson(bytes) as ReturnType<typeof JSON.parse>;
  if (
    packet?.schema !== 'arena.race.export.v1' ||
    packet.result?.schema !== 'arena.race.result.v1' ||
    fingerprint(canonical(packet.result)) !== packet.digest
  )
    throw Error('Invalid race export');
  const result: RaceResult = packet.result;
  validateResult(result);
  // A consistent external digest proves transfer integrity only.
  return {
    source: 'external' as const,
    session: result.session,
    rows: result.standings.length,
    digest: packet.digest as string,
  };
}
