import type { RaceResult } from '../racing/contracts';
import { exportStandings } from '../racing/results';
import { exportResult } from '../racing/persistence';
import { seriesStatistics, type RaceSeries } from '../racing/series';
import type { BestLap } from '../racing/bestLaps';
import { modeRegistry, personalRaceStatistics } from '../racing/modes';
import { download } from './labData';
export function raceTime(seconds: number | null) {
  if (seconds === null) return '—';
  const ms = Math.round(seconds * 1000);
  return (
    Math.floor(ms / 60000) +
    ':' +
    String(Math.floor((ms % 60000) / 1000)).padStart(2, '0') +
    ',' +
    String(ms % 1000).padStart(3, '0')
  );
}
const statusNames = {
  running: 'Im Rennen',
  finished: 'Im Ziel',
  dnf: 'DNF',
  dns: 'DNS',
  dsq: 'DSQ',
};
export function RaceResultTable({ result }: { result: RaceResult }) {
  return (
    <section className="race-results" aria-label="Rennergebnis">
      <h2>Ergebnis</h2>
      {result.work && (
        <p>
          {result.work.worldTicks} Weltticks · {result.work.vehicleTicks}{' '}
          Fahrzeugticks
        </p>
      )}
      <div className="race-scroll">
        <table>
          <thead>
            <tr>
              {[
                'Rang',
                'Fahrer',
                'Status',
                'Runden',
                'Zielzeit',
                'Wertungszeit',
                'Beste Runde',
                'Kontakte',
                'Überholungen',
              ].map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.standings.map((s) => {
              const m = result.drivers.find((d) => d.id === s.id)!.metrics;
              return (
                <tr key={s.id}>
                  <td>{s.rank ?? '—'}</td>
                  <th scope="row">
                    {result.config.roster.find((d) => d.id === s.id)?.name}
                  </th>
                  <td>{statusNames[s.status]}</td>
                  <td>{s.laps}</td>
                  <td>{raceTime(s.rawTime)}</td>
                  <td>{raceTime(s.correctedTime)}</td>
                  <td>{raceTime(s.bestLap)}</td>
                  <td>{m.contactClusters}</td>
                  <td>{m.overtakes}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="race-actions">
        <button
          onClick={() =>
            download(
              new Blob([exportResult(result)], { type: 'application/json' }),
              result.session + '.json',
            )
          }
        >
          JSON exportieren
        </button>
        <button
          onClick={() =>
            download(
              new Blob([exportStandings(result)], {
                type: 'text/csv;charset=utf-8',
              }),
              result.session + '.csv',
            )
          }
        >
          CSV exportieren
        </button>
      </div>
    </section>
  );
}
function seriesModelLabel(key: string) {
  const [version, genome] = key.split('|');
  return version + ' (Genom ' + genome.slice(0, 12) + ')';
}
export function RaceRecords({
  results,
  bests,
  series,
}: {
  results: RaceResult[];
  bests: BestLap[];
  series: RaceSeries[];
}) {
  const stats = personalRaceStatistics(results);
  const byId = new Map(results.map((r) => ['record:race:' + r.session, r]));
  return (
    <section>
      <h1>Ergebnisse</h1>
      <p>
        Reguläre Spielerstarts {stats.starts} · Zielankünfte {stats.finishes} ·
        Siege einschließlich Gleichständen {stats.wins}
      </p>
      {!results.length && (
        <p>Noch keine lokal abgeschlossene Fahrt gespeichert.</p>
      )}
      {series.length > 0 && (
        <section>
          <h2>Serienvergleich</h2>
          {series.map((s) => {
            const races = s.results.map((id) => byId.get(id));
            const work = races.map((r) => r?.work);
            const total =
              work.length && work.every((w) => w !== undefined)
                ? work.reduce(
                    (sum, w) => ({
                      worldTicks: sum.worldTicks + w.worldTicks,
                      vehicleTicks: sum.vehicleTicks + w.vehicleTicks,
                    }),
                    { worldTicks: 0, vehicleTicks: 0 },
                  )
                : undefined;
            return (
              <details key={s.id}>
                <summary>
                  {s.results.length}/{s.plan.length} Rennen · {s.id.slice(-8)}
                </summary>
                <p>
                  Rotierende Startplätze · {s.plan[0].roster.length} Fahrzeuge ·
                  erster Seed {s.plan[0].seed}
                </p>
                {s.results.length > 0 && (
                  <p>
                    {total
                      ? `${total.worldTicks} Weltticks · ${total.vehicleTicks} Fahrzeugticks`
                      : 'Rechenaufwand unbekannt'}
                  </p>
                )}
                {races.every((r) => r !== undefined) &&
                  seriesStatistics(s, results).map((r) => (
                    <p key={r.model}>
                      Modell {seriesModelLabel(r.model)} · {r.starts} Starts ·{' '}
                      {r.completions} Ziele · {r.wins} Siege einschließlich
                      Gleichständen · {r.contactsPerStart.toFixed(2)}{' '}
                      Fahrzeugkontakte je Start · {r.overtakes} Überholungen ·
                      Medianrunde {raceTime(r.laps.median)} · Spannweite{' '}
                      {raceTime(r.laps.spread)} · Startplätze{' '}
                      {r.slots.map((x) => x + 1).join(', ')} · Ränge{' '}
                      {r.ranks.join(', ') || '—'} · Gegner{' '}
                      {r.opponents.map(seriesModelLabel).join(', ') || '—'}
                    </p>
                  ))}
              </details>
            );
          })}
        </section>
      )}
      {bests.length > 0 && (
        <section>
          <h2>Bestzeiten nach Fahrbedingungen</h2>
          {bests.map((pb) => {
            const r = results.find((v) =>
              pb.record.startsWith('record:race:' + v.session + ':'),
            );
            const match = r?.drivers
              .flatMap((d) => d.history.map((l) => ({ d, l })))
              .find(
                ({ d, l }) =>
                  pb.record ===
                  'record:race:' + r!.session + ':' + d.id + ':' + l.lap,
              );
            if (!r || !match) return null;
            const { d, l } = match,
              p = r.config.roster.find((p) => p.id === d.id)!;
            const potential = pb.sectors.every((s) => s !== null)
              ? pb.sectors.reduce((t, s) => t + s!.seconds, 0)
              : null;
            return (
              <details key={pb.context}>
                <summary>
                  {modeRegistry[r.config.mode].title} · {p.name} ·{' '}
                  {l.start === 'flying' || l.lap > 1
                    ? 'Fliegende Runde'
                    : 'Erste Runde nach Start'}{' '}
                  · {raceTime(pb.seconds)}
                </summary>
                <p>
                  Runde {l.lap} · {r.config.rules} · {r.config.interaction} ·
                  Kontext {pb.context.slice(0, 12)}
                </p>
                <p>
                  Bestsektoren{' '}
                  {pb.sectors
                    .map((s) => raceTime(s?.seconds ?? null))
                    .join(' / ')}{' '}
                  · Theoretische Summe {raceTime(potential)}
                </p>
                <p>
                  {pb.ghost
                    ? 'Referenz-Ghost gespeichert'
                    : 'Referenz-Ghost nicht verfügbar'}
                </p>
              </details>
            );
          })}
        </section>
      )}
      {results.map((r) => (
        <details key={r.session}>
          <summary>
            {modeRegistry[r.config.mode].title} · {raceTime(r.elapsedSeconds)} ·{' '}
            {r.session.slice(0, 8)}
          </summary>
          <RaceResultTable result={r} />
        </details>
      ))}
    </section>
  );
}
