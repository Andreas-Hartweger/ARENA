import { canonical } from '../ai/schema';
import { fingerprint } from '../runtime/fingerprint';
import type { RaceConfig, Participant, RaceResult } from './contracts';

export function recordContext(
  config: RaceConfig,
  driver: Participant,
  lap: number,
  start?: 'first-after-grid' | 'flying',
  legacy = false,
) {
  const { contracts, objective, interaction, rules, mode } = config;
  return fingerprint(
    canonical({
      contracts,
      objective,
      interaction,
      rules,
      mode,
      control: driver.driver,
      ...(!legacy &&
      config.roster.some(
        (p) =>
          p.id !== driver.id &&
          canonical(p.driver) === canonical(driver.driver),
      )
        ? { slot: driver.slot }
        : {}),
      start: start ?? (lap === 1 ? 'first-after-grid' : 'flying'),
      field: config.roster
        .map((p) => ({ slot: p.slot, controller: p.driver }))
        .sort((a, b) => a.slot - b.slot),
    }),
  );
}
// For a visual comparison only. Records still use the actual human or model identity.
export function comparisonContext(
  config: RaceConfig,
  model: { version: string; genome: string },
  lap: number,
) {
  if (
    !['singleTrial', 'continuousTrial'].includes(config.mode) ||
    config.roster.length !== 1 ||
    config.roster[0].driver.kind !== 'human'
  )
    throw Error('Vergleichsrunde erfordert ein menschliches Solo-Zeitfahren.');
  const other: Participant = {
    ...config.roster[0],
    driver: { kind: 'neural', version: model.version, genome: model.genome },
  };
  return recordContext({ ...config, roster: [other] }, other, lap);
}
export function eligibleLaps(result: RaceResult) {
  const config = result.config;
  if (
    ![
      'singleTrial',
      'continuousTrial',
      'aiRace',
      'playerRace',
      'custom',
    ].includes(config.mode) ||
    config.rules !== 'standard' ||
    config.roster.some((p) => p.driver.kind === 'fixture')
  )
    return [];
  return result.drivers.flatMap((d) => {
    const row = result.standings.find((r) => r.id === d.id)!,
      driver = config.roster.find((p) => p.id === d.id)!;
    if (row.status === 'dns' || row.status === 'dsq') return [];
    return d.history.map((lap) => ({
      session: result.session,
      driver: d.id,
      version: driver.driver.kind === 'neural' ? driver.driver.version : null,
      lap: lap.lap,
      seconds: lap.seconds,
      sectors: lap.sectors,
      context: recordContext(config, driver, lap.lap, lap.start),
    }));
  });
}
export function summarizeLaps(times: readonly number[]) {
  if (!times.length)
    return { count: 0, median: null, spread: null, best: null };
  const sorted = [...times].sort((a, b) => a - b),
    mid = Math.floor(sorted.length / 2);
  return {
    count: times.length,
    median:
      sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
    spread: sorted.at(-1)! - sorted[0],
    best: sorted[0],
  };
}
function csvField(value: string | number | null) {
  if (value === null) return '';
  if (typeof value === 'number') return String(value);
  const safe = /^\s*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}
export function exportStandings(result: RaceResult) {
  const header =
    'session,driver,name,slot,status,rank,laps,rawSeconds,correctedSeconds,bestLapSeconds';
  const rows = result.standings.map((s) => {
    const p = result.config.roster.find((p) => p.id === s.id)!;
    return [
      result.session,
      s.id,
      p.name,
      p.slot,
      s.status,
      s.rank,
      s.laps,
      s.rawTime,
      s.correctedTime,
      s.bestLap,
    ]
      .map(csvField)
      .join(',');
  });
  return [header, ...rows].join('\r\n') + '\r\n';
}
