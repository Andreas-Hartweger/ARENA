import { validPlayerId, type PlayerId } from '../profiles/ownership';
import { canonical } from '../ai/schema';
import { fingerprint } from '../runtime/fingerprint';
import { decode, jsonObject, type StorePort } from '../storage/objects';
import { prepareRaceConfig } from './config';
import type { RaceConfig, RaceDriver, RaceResult } from './contracts';
import { summarizeLaps } from './results';
export interface RaceSeries {
  schema: 'arena.race.series.v1';
  id: string;
  planHash: string;
  plan: RaceConfig[];
  results: string[];
  owner?: PlayerId;
}
export function createSeries(
  base: RaceConfig,
  count: number,
  owner?: PlayerId,
): RaceSeries {
  if (
    base.mode !== 'aiRace' ||
    !Number.isInteger(count) ||
    count < 2 ||
    count > 32
  )
    throw Error('KI-Serie benötigt 2 bis 32 Rennen.');
  const size = base.roster.length;
  const plan = Array.from(
    { length: count },
    (_, i) =>
      prepareRaceConfig({
        ...base,
        seed: (base.seed + Math.floor(i / size)) >>> 0,
        roster: base.roster.map((p) => ({ ...p, slot: (p.slot + i) % size })),
      }).config,
  );
  return {
    schema: 'arena.race.series.v1',
    id: 'series:race:' + crypto.randomUUID(),
    planHash: fingerprint(canonical(plan)),
    plan,
    results: [],
    ...(owner ? { owner } : {}),
  };
}
export function seriesObject(s: RaceSeries) {
  const refs = s.plan[0].roster.flatMap((p) =>
    p.driver.kind === 'neural' ? [p.driver.version] : [],
  );
  return jsonObject(
    'series',
    s.id,
    s,
    [...refs, ...s.results, ...(s.owner ? ['settings:' + s.owner] : [])],
    true,
  );
}
export async function readSeries(db: Pick<StorePort, 'get'>, id: string) {
  const obj = await db.get(id);
  if (
    !obj ||
    obj.meta.kind !== 'series' ||
    obj.meta.imported ||
    !/^series:race:[a-f0-9-]{36}$/.test(id)
  )
    throw Error('Lokale Vergleichsserie fehlt.');
  const s = decode<RaceSeries>(obj);
  if (
    s.schema !== 'arena.race.series.v1' ||
    s.id !== id ||
    (s.owner !== undefined &&
      (!validPlayerId(s.owner) ||
        !obj.meta.refs.includes('settings:' + s.owner))) ||
    !Array.isArray(s.plan) ||
    s.plan.length < 2 ||
    s.plan.length > 32 ||
    !Array.isArray(s.results) ||
    s.results.length > s.plan.length ||
    new Set(s.results).size !== s.results.length ||
    fingerprint(canonical(s.plan)) !== s.planHash
  )
    throw Error('Beschädigter Serienplan.');
  for (const c of s.plan)
    if (prepareRaceConfig(c).config.mode !== 'aiRace')
      throw Error('Ungültiger Serienmodus.');
  for (const [i, key] of s.results.entries()) {
    const r = await db.get(key);
    if (!r || r.meta.imported || !obj.meta.refs.includes(key))
      throw Error('Einzelergebnis der Serie fehlt.');
    const result = decode<RaceResult>(r);
    if (
      key !== 'record:race:' + result.session ||
      canonical(result.config) !== canonical(s.plan[i])
    )
      throw Error('Einzelergebnis passt nicht zum Serienplan.');
  }
  return s;
}
export function advanceSeries(s: RaceSeries, result: RaceResult) {
  const id = 'record:race:' + result.session,
    existing = s.results.indexOf(id);
  if (existing !== -1) {
    if (canonical(result.config) !== canonical(s.plan[existing]))
      throw Error('Serienkonflikt.');
    return s;
  }
  if (
    s.results.length >= s.plan.length ||
    canonical(result.config) !== canonical(s.plan[s.results.length])
  )
    throw Error('Rennen passt nicht zum nächsten Serienplatz.');
  return { ...s, results: [...s.results, id] };
}
function modelKey(driver: Extract<RaceDriver, { kind: 'neural' }>) {
  return driver.version + '|' + driver.genome;
}
export function seriesStatistics(
  s: RaceSeries,
  records: readonly RaceResult[],
) {
  const byId = new Map(records.map((r) => ['record:race:' + r.session, r]));
  const rows = new Map<
    string,
    {
      starts: number;
      completions: number;
      wins: number;
      contacts: number;
      overtakes: number;
      slots: number[];
      times: number[];
      ranks: number[];
      opponents: Set<string>;
    }
  >();
  for (const id of s.results) {
    const r = byId.get(id);
    if (!r) throw Error('Serienauswertung unvollständig.');
    for (const p of r.config.roster) {
      if (p.driver.kind !== 'neural') continue;
      const key = modelKey(p.driver),
        row = rows.get(key) ?? {
          starts: 0,
          completions: 0,
          wins: 0,
          contacts: 0,
          overtakes: 0,
          slots: [],
          times: [],
          ranks: [],
          opponents: new Set<string>(),
        };
      const d = r.drivers.find((d) => d.id === p.id)!,
        stand = r.standings.find((s) => s.id === p.id)!;
      row.starts++;
      row.slots.push(p.slot);
      row.completions += Number(stand.status === 'finished');
      row.wins += Number(stand.rank === 1 && stand.status === 'finished');
      if (stand.rank !== null) row.ranks.push(stand.rank);
      row.contacts += d.metrics.vehicleClusters;
      row.overtakes += d.metrics.overtakes;
      row.times.push(...d.history.map((l) => l.seconds));
      for (const o of r.config.roster)
        if (o.id !== p.id && o.driver.kind === 'neural')
          row.opponents.add(modelKey(o.driver));
      rows.set(key, row);
    }
  }
  return [...rows].map(([model, r]) => ({
    model,
    starts: r.starts,
    completions: r.completions,
    wins: r.wins,
    contactsPerStart: r.contacts / r.starts,
    overtakes: r.overtakes,
    slots: r.slots,
    ranks: r.ranks,
    opponents: [...r.opponents],
    laps: summarizeLaps(r.times),
  }));
}
