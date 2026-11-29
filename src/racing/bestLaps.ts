import {
  decode,
  jsonObject,
  type StorePort,
  type StoredObject,
} from '../storage/objects';
import {
  GhostPlayback,
  type GhostData,
  type GhostInfo,
  ghostLimits,
} from './ghost';
import type { eligibleLaps } from './results';
import type { TrialCapture } from './trialCapture';

type Lap = ReturnType<typeof eligibleLaps>[number];
type Sector = { seconds: number; record: string };
export interface BestLap {
  schema: 'arena.race.pb.v1';
  context: string;
  record: string;
  seconds: number;
  sectors: (Sector | null)[];
  ghost: string | null;
}
const lapId = (l: Lap) =>
  'record:race:' + l.session + ':' + l.driver + ':' + l.lap;
const pointer = (context: string) => 'settings:race-pb:' + context;
function encodeGhost(data: GhostData) {
  let encoded = '';
  for (let i = 0; i < data.bytes.length; i += 12000)
    encoded += btoa(String.fromCharCode(...data.bytes.subarray(i, i + 12000)));
  return { info: data.info, encoding: 'float64le-base64.v1', samples: encoded };
}
export async function readBestLap(db: Pick<StorePort, 'get'>, context: string) {
  const row = await db.get(pointer(context));
  if (!row || row.meta.imported) return null;
  const pb = decode<BestLap>(row);
  const src = await db.get(pb.record);
  if (
    !src ||
    src.meta.imported ||
    pb.schema !== 'arena.race.pb.v1' ||
    pb.context !== context ||
    !row.meta.refs.includes(pb.record)
  )
    throw Error('Ungültiger Bestzeitverweis.');
  const lap = decode<Lap>(src);
  if (
    lap.context !== context ||
    lap.seconds !== pb.seconds ||
    lapId(lap) !== pb.record
  )
    throw Error('Bestzeit passt nicht zur gespeicherten Runde.');
  return pb;
}
export async function readGhost(db: Pick<StorePort, 'get'>, pb: BestLap) {
  if (!pb.ghost) return null;
  const row = await db.get(pb.ghost);
  if (
    !row ||
    row.meta.imported ||
    row.meta.kind !== 'trace' ||
    !row.meta.refs.includes(pb.record)
  )
    throw Error('Ghost der Referenzrunde fehlt.');
  const raw = decode<{ info: GhostInfo; encoding: string; samples: string }>(
    row,
  );
  if (
    raw.encoding !== 'float64le-base64.v1' ||
    typeof raw.samples !== 'string' ||
    raw.info.byteLength < 1 ||
    raw.info.byteLength > ghostLimits.bytes ||
    raw.samples.length !== 4 * Math.ceil(raw.info.byteLength / 3) ||
    raw.info.duration !== pb.seconds ||
    'record:race:' +
      raw.info.session +
      ':' +
      raw.info.driver +
      ':' +
      raw.info.lap !==
      pb.record
  )
    throw Error('Ghostdaten passen nicht zum Rundenbeleg.');
  const bytes = Uint8Array.from(atob(raw.samples), (s) => s.charCodeAt(0));
  return new GhostPlayback({ info: raw.info, bytes }, pb.context);
}
export async function prepareBestLaps(
  db: StorePort,
  laps: readonly Lap[],
  trial: TrialCapture | null,
) {
  const groups = new Map<string, Lap[]>();
  for (const l of laps) {
    const group = groups.get(l.context) ?? [];
    group.push(l);
    groups.set(l.context, group);
  }
  const values: StoredObject[] = [],
    replace: string[] = [],
    remove: string[] = [];
  for (const [context, group] of groups) {
    const old = await readBestLap(db, context);
    const best = group.reduce((a, b) => (b.seconds < a.seconds ? b : a)),
      improves = !old || best.seconds < old.seconds;
    const sectors = [...(old?.sectors ?? [null, null, null])];
    let changed = improves;
    for (const l of group)
      l.sectors?.forEach((s, i) => {
        if (!sectors[i] || s < sectors[i]!.seconds) {
          sectors[i] = { seconds: s, record: lapId(l) };
          changed = true;
        }
      });
    if (!changed) continue;
    let ghost = old?.ghost ?? null;
    if (improves) {
      const retained = trial?.best.get(context);
      ghost = null;
      if (
        retained?.lap === best.lap &&
        retained.ghost &&
        retained.ghost.info.driver === best.driver
      ) {
        ghost =
          'trace:race-ghost:' +
          best.session +
          ':' +
          best.driver +
          ':' +
          best.lap;
        values.push(
          jsonObject('trace', ghost, encodeGhost(retained.ghost), [
            lapId(best),
          ]),
        );
      }
      if (old?.ghost && old.ghost !== ghost) {
        const prior = await db.get(old.ghost);
        if (
          prior &&
          !prior.meta.protected &&
          !(await db.list()).some(
            (m) => m.id !== pointer(context) && m.refs.includes(old.ghost!),
          )
        )
          remove.push(old.ghost);
      }
    }
    const pb: BestLap = {
      schema: 'arena.race.pb.v1',
      context,
      record: improves ? lapId(best) : old.record,
      seconds: improves ? best.seconds : old.seconds,
      sectors,
      ghost,
    };
    const refs = [
      pb.record,
      ...sectors.flatMap((s) => (s ? [s.record] : [])),
      ...(ghost ? [ghost] : []),
    ];
    values.push(jsonObject('settings', pointer(context), pb, refs, true));
    replace.push(pointer(context));
  }
  return { values, options: { replace, remove } };
}
