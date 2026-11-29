import type { RaceResult } from '../racing/contracts';
import { exportStandings } from '../racing/results';
import { exportResult } from '../racing/persistence';
import { personalRaceStatistics } from '../racing/modes';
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
export function RaceRecords({ results }: { results: RaceResult[] }) {
  const stats = personalRaceStatistics(results);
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
      {results.map((r) => (
        <details key={r.session}>
          <summary>
            {r.config.mode} · {raceTime(r.elapsedSeconds)} ·{' '}
            {r.session.slice(0, 8)}
          </summary>
          <RaceResultTable result={r} />
        </details>
      ))}
    </section>
  );
}
