import { decode, jsonObject, type StorePort } from '../storage/objects';
import type { RaceSession } from './session';
import type { RaceSeries } from './series';

export const pendingSession = 'settings:race-pending';
export const interruptedPrefix = 'settings:race-interrupted:';
export function startMarker(race: RaceSession, series: RaceSeries | null) {
  return jsonObject(
    'settings',
    pendingSession,
    {
      session: race.id,
      config: race.snapshot.configDigest,
      mode: race.config.mode,
      series: series?.id ?? null,
      index: series?.results.length ?? null,
      started: Date.now(),
      ...(race.owner ? { owner: race.owner } : {}),
    },
    [
      ...(series ? [series.id] : []),
      ...(race.owner?.owner.kind === 'profile'
        ? ['settings:' + race.owner.owner.id]
        : []),
    ],
    true,
  );
}
export type SessionMarker = {
  session: string;
  config: string;
  mode: string;
  series: string | null;
  index: number | null;
  started: number;
  owner?: RaceSession['owner'];
};
// Caller owns the D13 writer. Any marker left by its predecessor belongs to an abandoned session.
export async function recoverInterrupted(db: StorePort) {
  const row = await db.get(pendingSession);
  if (!row) return;
  if (row.meta.imported) throw Error('Ungültiger Sitzungsmarker.');
  const marker = decode<SessionMarker>(row);
  await db.commit(
    [
      jsonObject(
        'settings',
        interruptedPrefix + marker.session,
        marker,
        row.meta.refs,
        true,
      ),
    ],
    { remove: [pendingSession] },
  );
}
export async function closedMarker(db: StorePort, session: string) {
  const row = await db.get(pendingSession);
  return row &&
    !row.meta.imported &&
    decode<SessionMarker>(row).session === session
    ? [pendingSession]
    : [];
}
