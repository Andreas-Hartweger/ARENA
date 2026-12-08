import { decode, jsonObject, type StorePort } from '../storage/objects';
import type { RaceResult } from './contracts';
import { raceScopeBelongsTo } from '../profiles/raceData';
import type { PlayerId } from '../profiles/ownership';
import { eligibleLaps } from './results';
import { validateResult, checkLapWitness } from './resultValidation';

export type Lap = ReturnType<typeof eligibleLaps>[number];
type Sector = { seconds: number; record: string };
export interface BestLap {
  schema: 'arena.race.pb.v2';
  context: string;
  record: string;
  seconds: number;
  sectors: (Sector | null)[];
  ghost: string | null;
}
export const lapId = (l: Lap) =>
  'record:race:' + l.session + ':' + l.driver + ':' + l.lap;
const prefix = 'settings:race-pb:';
const playerPrefix = (player: PlayerId) =>
  'settings:race-pb-owner:' + player + ':';
export const pointer = (context: string, player?: PlayerId) =>
  (player ? playerPrefix(player) : prefix) + context;
export const indexVersion = 'settings:race-lap-index-v2';
export function bestObject(pb: BestLap, player?: PlayerId) {
  return jsonObject(
    'settings',
    pointer(pb.context, player),
    pb,
    [
      pb.record,
      ...(player ? ['settings:' + player] : []),
      ...pb.sectors.flatMap((s) => (s ? [s.record] : [])),
      ...(pb.ghost ? [pb.ghost] : []),
    ],
    true,
  );
}
function applyLap(old: BestLap | undefined, l: Lap): BestLap {
  const record = lapId(l);
  const pb: BestLap = old ?? {
    schema: 'arena.race.pb.v2',
    context: l.context,
    record,
    seconds: l.seconds,
    sectors: [null, null, null],
    ghost: null,
  };
  if (l.seconds < pb.seconds) {
    pb.record = record;
    pb.seconds = l.seconds;
    pb.ghost = null;
  }
  l.sectors?.forEach((seconds, i) => {
    if (!pb.sectors[i] || seconds < pb.sectors[i]!.seconds)
      pb.sectors[i] = { record, seconds };
  });
  return pb;
}
// Old lap objects stay immutable. Resolve their verified parent to distinguish each clone's own grid slot.
export async function historicalBestLaps(db: StorePort, player?: PlayerId) {
  const stamp = await db.get(indexVersion);
  if (
    !player &&
    stamp &&
    !stamp.meta.imported &&
    decode<{ version: number }>(stamp).version === 2
  )
    return null;
  const index = new Map<string, BestLap>();
  const all = await db.list();
  const races = all
    .filter(
      (m) =>
        !m.imported &&
        m.kind === 'record' &&
        /^record:race:[a-f0-9-]{36}$/.test(m.id),
    )
    .sort((a, b) => a.created - b.created || a.id.localeCompare(b.id));
  for (const meta of races) {
    const result = decode<RaceResult>((await db.get(meta.id))!);
    validateResult(result);
    if (meta.id !== 'record:race:' + result.session)
      throw Error('Invalid race parent');
    if (player && !(await raceScopeBelongsTo(db, result.session, player)))
      continue;
    if (!player && (await db.get('settings:race-scope:' + result.session)))
      continue;
    const human = result.config.roster.find((p) => p.driver.kind === 'human');
    for (const l of eligibleLaps(result)) {
      if (player && l.driver !== human?.id) continue;
      const witness = await db.get(lapId(l));
      if (
        !witness ||
        (witness.meta.imported && !(player && witness.meta.restored))
      )
        continue;
      if (
        witness.meta.kind !== 'record' ||
        witness.meta.refs.length !== 1 ||
        witness.meta.refs[0] !== meta.id
      )
        throw Error('Invalid lap source');
      checkLapWitness(result, l, witness);
      index.set(l.context, applyLap(index.get(l.context), l));
    }
  }
  // An existing pointer wins an exact tie, including its ghost and sector witnesses.
  // A formerly pooled field pointer is eligible only in the witness driver's own slot.
  if (player) return index;
  for (const m of all.filter(
    (m) => !m.imported && m.kind === 'settings' && m.id.startsWith(prefix),
  )) {
    const old = decode<BestLap>((await db.get(m.id))!);
    const lookup = async (id: string) => {
      if (!m.refs.includes(id)) return;
      const src = await db.get(id);
      if (
        !src ||
        (src.meta.imported && !(player && src.meta.restored)) ||
        src.meta.refs.length !== 1
      )
        return;
      const parent = await db.get(src.meta.refs[0]);
      if (!parent || parent.meta.imported) return;
      const result = decode<RaceResult>(parent);
      const lap = eligibleLaps(result).find((l) => lapId(l) === id);
      if (!lap) return;
      checkLapWitness(result, lap, src);
      const stored = decode<Lap>(src);
      if (old.context !== stored.context && old.context !== lap.context) return;
      return lap;
    };
    const best = await lookup(old.record);
    const pb = best && index.get(best.context);
    if (
      best &&
      pb &&
      best.seconds === old.seconds &&
      pb.seconds === old.seconds
    ) {
      pb.record = old.record;
      pb.ghost = old.ghost;
    }
    for (const [i, sector] of old.sectors.entries()) {
      if (!sector) continue;
      const lap = await lookup(sector.record);
      const current = lap && index.get(lap.context);
      if (
        current &&
        lap?.sectors?.[i] === sector.seconds &&
        current.sectors[i]?.seconds === sector.seconds
      )
        current.sectors[i] = sector;
    }
  }
  return index;
}
export async function indexedBestLap(
  db: StorePort,
  context: string,
  player?: PlayerId,
) {
  const row = await db.get(pointer(context, player));
  if (!row || (row.meta.imported && !(player && row.meta.restored)))
    return null;
  const pb = decode<BestLap>(row);
  if (pb.schema !== 'arena.race.pb.v2') return null;
  if (pb.context !== context || !row.meta.refs.includes(pb.record))
    throw Error('Ungültiger Bestzeitverweis.');
  const src = await db.get(pb.record);
  if (
    !src ||
    (src.meta.imported && !(player && src.meta.restored)) ||
    src.meta.refs.length !== 1
  )
    throw Error('Bestzeitenbeleg fehlt.');
  const parent = await db.get(src.meta.refs[0]);
  if (!parent || (parent.meta.imported && !(player && parent.meta.restored)))
    throw Error('Sitzungsbeleg fehlt.');
  const race = decode<RaceResult>(parent);
  if (
    player &&
    (!row.meta.refs.includes('settings:' + player) ||
      !(await raceScopeBelongsTo(db, race.session, player)))
  )
    throw Error('Bestzeit gehört zu einem anderen Profil.');
  const lap = eligibleLaps(race).find(
    (l) =>
      lapId(l) === pb.record &&
      l.context === context &&
      l.seconds === pb.seconds,
  );
  if (!lap) throw Error('Bestzeit passt nicht zur gespeicherten Runde.');
  checkLapWitness(race, lap, src);
  return pb;
}
export async function readBestLap(
  db: StorePort,
  context: string,
  player?: PlayerId,
) {
  if (player) {
    const current = await indexedBestLap(db, context, player);
    return (
      current ?? (await historicalBestLaps(db, player))?.get(context) ?? null
    );
  }
  const old = await historicalBestLaps(db);
  return old ? (old.get(context) ?? null) : indexedBestLap(db, context);
}
export async function allBestLaps(db: StorePort, player?: PlayerId) {
  if (player) {
    const rebuilt = await historicalBestLaps(db, player);
    const results = [...(rebuilt?.values() ?? [])];
    return Promise.all(
      results.map(
        async (row) => (await indexedBestLap(db, row.context, player)) ?? row,
      ),
    );
  }
  const old = await historicalBestLaps(db);
  if (old) return [...old.values()];
  const list = (await db.list()).filter(
    (m) => !m.imported && m.kind === 'settings' && m.id.startsWith(prefix),
  );
  const rows = await Promise.all(
    list.map((m) => indexedBestLap(db, m.id.slice(prefix.length))),
  );
  return rows.filter((pb): pb is BestLap => !!pb);
}
