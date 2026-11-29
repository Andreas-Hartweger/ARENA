import { decode, jsonObject, type StorePort } from '../storage/objects';
import type { RaceConfig, RaceResult } from './contracts';
import { eligibleLaps, recordContext } from './results';

export type Challenge =
  | { kind: 'laps'; laps: number }
  | { kind: 'duel' }
  | { kind: 'time'; record: string; context: string; seconds: number };
export function checkChallenge(c: Challenge, config: RaceConfig) {
  const human = config.roster.find((p) => p.driver.kind === 'human');
  if (
    !human ||
    config.rules !== 'standard' ||
    config.interaction !== 'physical' ||
    config.execution !== 'live'
  )
    throw Error('Ziel benötigt reguläre menschliche Steuerung.');
  if (c.kind === 'time') {
    if (
      config.mode !== 'singleTrial' ||
      !(Number.isFinite(c.seconds) && c.seconds > 0) ||
      recordContext(config, human, 1) !== c.context
    )
      throw Error('Keine kompatible Zeitreferenz für diese Aufgabe.');
  } else if (c.kind === 'laps') {
    if (
      !Number.isInteger(c.laps) ||
      c.laps < 1 ||
      c.laps > 100 ||
      config.mode !== 'custom' ||
      config.roster.length !== 1 ||
      config.objective.kind !== 'laps' ||
      config.objective.laps !== c.laps
    )
      throw Error('Ungültiges Rundenziel.');
  } else if (
    c.kind !== 'duel' ||
    config.mode !== 'playerRace' ||
    config.roster.length !== 2
  )
    throw Error('Das Duell benötigt einen regulären Renngegner.');
}
export async function validateChallengeSource(
  db: Pick<StorePort, 'get'>,
  c: Challenge,
  config: RaceConfig,
) {
  checkChallenge(c, config);
  if (c.kind !== 'time') return;
  const src = await db.get(c.record);
  if (!src || src.meta.imported || src.meta.refs.length !== 1)
    throw Error('Lokale Referenzrunde fehlt.');
  const parent = await db.get(src.meta.refs[0]);
  if (!parent || parent.meta.imported)
    throw Error('Lokaler Sitzungsbeleg fehlt.');
  const laps = eligibleLaps(decode<RaceResult>(parent));
  if (
    !laps.some(
      (l) =>
        l.context === c.context &&
        l.seconds === c.seconds &&
        'record:race:' + l.session + ':' + l.driver + ':' + l.lap === c.record,
    )
  )
    throw Error('Unbestätigtes Zeitziel.');
}
export function challengeVerdict(c: Challenge, result: RaceResult) {
  checkChallenge(c, result.config);
  const person = result.config.roster.find((p) => p.driver.kind === 'human')!,
    r = result.standings.find((d) => d.id === person.id)!;
  if (r.status === 'dsq' || r.status === 'dns') return 'invalid';
  if (c.kind === 'time') {
    const laps = eligibleLaps(result).filter(
      (l) => l.driver === person.id && l.context === c.context,
    );
    return !laps.length
      ? 'invalid'
      : laps.some((l) => l.seconds <= c.seconds)
        ? 'pass'
        : 'fail';
  }
  if (c.kind === 'duel')
    return r.status === 'finished' &&
      r.rank === 1 &&
      result.standings.every(
        (s) =>
          s.id === person.id ||
          (s.status === 'finished' && s.correctedTime! > r.correctedTime!),
      )
      ? 'pass'
      : 'fail';
  return r.laps >= c.laps && r.status === 'finished' ? 'pass' : 'fail';
}
export function challengeObject(c: Challenge, result: RaceResult) {
  return jsonObject(
    'settings',
    'settings:race-challenge:' + result.session,
    {
      schema: 'arena.race.challenge-result.v1',
      challenge: c,
      session: result.session,
      verdict: challengeVerdict(c, result),
    },
    ['record:race:' + result.session, ...(c.kind === 'time' ? [c.record] : [])],
    true,
  );
}
