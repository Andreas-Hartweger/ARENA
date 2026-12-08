import { useEffect, useState } from 'react';
import type { RaceConfig, RaceMode, RaceResult } from '../racing/contracts';
import {
  defaultSetup,
  modeConfig,
  modeRegistry,
  type ModeSetup,
  type RaceChoice,
} from '../racing/modes';
import { RaceRoster, Presets } from './RaceSetupTools';
import { prepareRaceConfig } from '../racing/config';
import { comparisonContext } from '../racing/results';
import { assignGrid } from '../racing/roster';
import { canonical } from '../ai/schema';
import type { RaceSeries } from '../racing/series';
import type { Participant } from '../racing/contracts';
import { RaceChallenges } from './RaceChallenges';
import type { Challenge } from '../racing/challenges';
import { RaceCockpit } from './RaceCockpit';
import { RaceRecords } from './RaceResults';
import type { BestLap } from '../racing/bestLaps';
import {
  raceClient,
  raceChoices,
  currentRacePlayer,
  localResults,
  localInterruptions,
  localBestLaps,
  localSeries,
} from './raceClient';
import { certifiedRaceModels, gameFieldLimit } from '../racing/releases';
import '../styles/training.css';
import '../styles/racing.css';

export default function RaceHub({ route }: { route: string }) {
  const [setup, setSetup] = useState(() => defaultSetup('free')),
    [choices, setChoices] = useState<RaceChoice[]>([]),
    [selected, setSelected] = useState<string[]>([]),
    [comparisonId, setComparisonId] = useState('');
  const [guest, setGuest] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [session, setSession] = useState(raceClient.session),
    [results, setResults] = useState<RaceResult[]>([]),
    [series, setSeries] = useState<RaceSeries[]>([]),
    [count, setCount] = useState(1),
    [edited, setEdited] = useState<{ key: string; rows: Participant[] } | null>(
      null,
    ),
    [interrupted, setInterrupted] = useState<
      Awaited<ReturnType<typeof localInterruptions>>
    >([]),
    [bests, setBests] = useState<BestLap[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [extra, setExtra] = useState(false),
    [calibration, setCalibration] = useState('');
  useEffect(() => {
    let active = true;
    const update = async () => {
      const profile = await currentRacePlayer();
      if (active) setPlayerName(profile?.displayName ?? '');
      const plans = await localSeries(profile?.id);
      if (active) setSeries(plans);
      if (route === 'records') {
        const [r, b, i] = await Promise.all([
          localResults(profile?.id),
          localBestLaps(profile?.id),
          localInterruptions(profile?.id),
        ]);
        if (active) {
          setResults(r);
          setInterrupted(i);
          setBests(b);
        }
      } else {
        const c = await raceChoices(profile?.id);
        if (
          route === 'challenges' ||
          (!session && ['singleTrial', 'continuousTrial'].includes(setup.mode))
        ) {
          const b = await localBestLaps(profile?.id);
          if (active) setBests(b);
        }
        if (active) {
          setChoices(c);
          setSelected((ids) =>
            ids.length ? ids : c.slice(0, 1).map((x) => x.version),
          );
        }
      }
    };
    update().catch((e) => {
      if (active) setError(String(e));
    });
    return () => {
      active = false;
    };
  }, [route, session, setup.mode]);
  function change<K extends keyof ModeSetup>(key: K, value: ModeSetup[K]) {
    setSetup((s) => ({ ...s, [key]: value }));
    setError('');
  }
  const models = selected.flatMap((id) =>
    choices.filter((m) => m.version === id),
  );
  let base: RaceConfig | undefined;
  let config: RaceConfig | undefined,
    reason = '';
  try {
    base = modeConfig(setup, models, certifiedRaceModels, gameFieldLimit);
    config =
      setup.mode === 'custom' && edited?.key === canonical(base.roster)
        ? prepareRaceConfig({ ...base, roster: edited!.rows }).config
        : base;
  } catch (e) {
    reason = e instanceof Error ? e.message : String(e);
  }
  const ghostChoices =
    config &&
    setup.human &&
    ['singleTrial', 'continuousTrial'].includes(setup.mode)
      ? choices.filter((model) =>
          [1, 2].some((lap) => {
            const key = comparisonContext(config!, model, lap);
            return bests.some((pb) => pb.context === key && pb.ghost);
          }),
        )
      : [];
  const comparison = ghostChoices.find((c) => c.version === comparisonId);
  async function start(
    c: RaceConfig,
    seriesRequest?: number | string,
    challenge?: Challenge,
    localModelsOnly = false,
  ) {
    setBusy(true);
    setError('');
    try {
      setSession(
        await raceClient.start(
          c,
          seriesRequest,
          challenge,
          localModelsOnly,
          c.roster[0]?.driver.kind === 'human' &&
            ['singleTrial', 'continuousTrial'].includes(c.mode) &&
            !challenge
            ? comparison
            : undefined,
          guest ? { kind: 'guest' } : 'active',
        ),
      );
      if (route === 'challenges') location.hash = '/racing';
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  async function diagnose() {
    setBusy(true);
    setError('');
    let db: import('../storage/database').TrainingDatabase | undefined;
    try {
      const { TrainingDatabase } = await import('../storage/database');
      db = await TrainingDatabase.open();
      await db.acquire('diagnostic:' + crypto.randomUUID());
      const { measureVehicle } = await import('../../scripts/calibration');
      const r = measureVehicle().straight;
      setCalibration(
        '0–100 km/h in ' +
          r.accelerationSeconds.toFixed(3) +
          ' s · Bremsweg aus 100 km/h ' +
          r.brakeDistanceM.toFixed(3) +
          ' m · Höchstgeschwindigkeit ' +
          r.topSpeedKmh.toFixed(3) +
          ' km/h',
      );
    } catch (e) {
      setError(String(e));
    } finally {
      try {
        await db?.release();
      } finally {
        db?.close();
        setBusy(false);
      }
    }
  }
  const flexible = ['aiRace', 'custom', 'playerRace', 'practice'].includes(
    setup.mode,
  );
  return (
    <main className="lab-shell race-shell">
      <header className="lab-head">
        <a href="#/" className="wordmark" aria-label="ARENA First Drive">
          <i />
          ARENA
        </a>
        <span className="edition">RACING</span>
      </header>
      <nav aria-label="Rennbetrieb">
        <a
          href="#/racing"
          aria-current={route === 'racing' ? 'page' : undefined}
        >
          Spielmodi
        </a>
        <a
          href="#/records"
          aria-current={route === 'records' ? 'page' : undefined}
        >
          Ergebnisse
        </a>
        <a
          href="#/challenges"
          aria-current={route === 'challenges' ? 'page' : undefined}
        >
          Herausforderungen
        </a>
        <a href="#/models">Modelle</a>
        <a href="#/training">Trainingslabor</a>
        <a href="#/">First Drive</a>
        <a href="#/data">Datencenter</a>
      </nav>
      <div className="lab-page">
        {error && <p role="alert">{error}</p>}
        {!session && route === 'racing' ? (
          <div>
            {playerName && !guest ? (
              <span>Fahrprofil {playerName} </span>
            ) : null}
            <label>
              <input
                type="checkbox"
                checked={guest}
                onChange={(event) => setGuest(event.target.checked)}
              />{' '}
              Als Gast fahren
            </label>
          </div>
        ) : null}
        {route === 'records' ? (
          <>
            {interrupted.map((m) => (
              <p key={m.session}>
                Unterbrochene Fahrt · {m.session.slice(-8)}
                {m.index !== null ? ' · Serienlauf ' + (m.index + 1) : ''}
              </p>
            ))}
            <RaceRecords results={results} bests={bests} series={series} />
          </>
        ) : route === 'challenges' ? (
          <RaceChallenges
            choices={choices}
            bests={bests}
            start={(c, g) => void start(c, undefined, g)}
          />
        ) : session ? (
          <RaceCockpit
            key={session.id}
            session={session}
            onExit={() => setSession(null)}
            onRepeat={async () => {
              try {
                setSession(await raceClient.repeatPractice());
              } catch (e) {
                setError(String(e));
              }
            }}
            onRematch={() => void start(session.config)}
            onNext={() => {
              const s = raceClient.series;
              if (s && s.plan[s.results.length])
                void start(s.plan[s.results.length], s.id);
            }}
            onNewGrid={() => {
              const c = session.config,
                seed = (c.seed + 1) >>> 0;
              void start({
                ...c,
                seed,
                roster: assignGrid(c.roster, 'seeded', seed),
              });
            }}
          />
        ) : (
          <>
            <h1>Spielmodi</h1>
            <section className="race-setup" aria-label="Fahrsetup">
              <label>
                Modus{' '}
                <select
                  value={setup.mode}
                  onChange={(e) => {
                    setSetup(defaultSetup(e.target.value as RaceMode));
                    setError('');
                  }}
                >
                  {Object.entries(modeRegistry).map(([id, m]) => (
                    <option key={id} value={id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </label>
              <p>Academy Training Circuit · GT-01</p>
              {[
                'practice',
                'singleTrial',
                'continuousTrial',
                'custom',
              ].includes(setup.mode) && (
                <label>
                  Fahrzeugsteuerung{' '}
                  <select
                    value={setup.human ? 'human' : 'ai'}
                    onChange={(e) =>
                      setSetup((s) => ({
                        ...s,
                        human: e.target.value === 'human',
                        execution: 'live',
                      }))
                    }
                  >
                    <option value="human">Tastatur</option>
                    <option value="ai">Modellversion</option>
                  </select>
                </label>
              )}
              {ghostChoices.length > 0 && (
                <label>
                  Vergleichsrunde{' '}
                  <select
                    value={comparison?.version ?? ''}
                    onChange={(e) => setComparisonId(e.target.value)}
                  >
                    <option value="">Eigene Bestzeit</option>
                    {ghostChoices.map((c) => (
                      <option key={c.version} value={c.version}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {setup.mode === 'practice' && (
                <label>
                  Übungsszenario{' '}
                  <select
                    value={setup.practiceStart ?? 'grid'}
                    onChange={(e) =>
                      setSetup((s) => ({
                        ...s,
                        practiceStart:
                          e.target.value === 'grid'
                            ? undefined
                            : (e.target.value as ModeSetup['practiceStart']),
                        field: e.target.value === 'parked' ? 2 : 1,
                        grid: 'manual',
                      }))
                    }
                  >
                    <option value="grid">Startaufstellung</option>
                    <option value="rolling">Rollender Start · 6 m/s</option>
                    <option value="parked">Stehendes Fahrzeug voraus</option>
                  </select>
                </label>
              )}
              {flexible && setup.practiceStart !== 'parked' && (
                <label>
                  Feldgröße{' '}
                  <input
                    type="number"
                    min="1"
                    max={gameFieldLimit}
                    value={setup.field}
                    onChange={(e) => change('field', e.target.valueAsNumber)}
                  />
                </label>
              )}
              {setup.field >
                Number(setup.human) +
                  Number(setup.practiceStart === 'parked') && (
                <fieldset>
                  <legend>Modellversionen im Startfeld</legend>
                  {setup.field -
                    Number(setup.human) -
                    Number(setup.practiceStart === 'parked') ===
                  1 ? (
                    <label>
                      Modellversion{' '}
                      <select
                        value={models[0]?.version ?? ''}
                        onChange={(e) =>
                          setSelected(e.target.value ? [e.target.value] : [])
                        }
                      >
                        <option value="">Modellversion wählen</option>
                        {choices.map((c) => (
                          <option value={c.version} key={c.version}>
                            {c.name} · {c.genome.slice(0, 12)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    choices.map((c) => (
                      <label key={c.version}>
                        <input
                          type="checkbox"
                          checked={selected.includes(c.version)}
                          onChange={(e) =>
                            setSelected((ids) =>
                              e.target.checked
                                ? [...ids, c.version]
                                : ids.filter((id) => id !== c.version),
                            )
                          }
                        />
                        {c.name} · {c.genome.slice(0, 12)}
                      </label>
                    ))
                  )}
                  {setup.mode !== 'playerRace' && (
                    <p>
                      Forschungsfeld · Modellversionen ohne Rennzertifikat sind
                      zugelassen.
                    </p>
                  )}
                </fieldset>
              )}
              {flexible && (
                <>
                  <label>
                    Ziel{' '}
                    <select
                      value={setup.objective.kind}
                      onChange={(e) =>
                        change(
                          'objective',
                          e.target.value === 'laps'
                            ? { kind: 'laps', laps: 5 }
                            : e.target.value === 'timed'
                              ? { kind: 'timed', minutes: 1 }
                              : { kind: 'open' },
                        )
                      }
                    >
                      {setup.mode === 'practice' && (
                        <option value="open">Freies Ende</option>
                      )}
                      <option value="laps">Rundenzahl</option>
                      <option value="timed">Zeitrennen</option>
                    </select>
                  </label>
                  {setup.objective.kind === 'laps' && (
                    <label>
                      Runden{' '}
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={setup.objective.laps}
                        onChange={(e) =>
                          change('objective', {
                            kind: 'laps',
                            laps: e.target.valueAsNumber,
                          })
                        }
                      />
                    </label>
                  )}
                  {setup.objective.kind === 'timed' && (
                    <label>
                      Rennzeit in Minuten{' '}
                      <input
                        type="number"
                        min="1"
                        max="60"
                        value={setup.objective.minutes}
                        onChange={(e) =>
                          change('objective', {
                            kind: 'timed',
                            minutes: e.target.valueAsNumber,
                          })
                        }
                      />
                    </label>
                  )}
                </>
              )}
              {!setup.human && (
                <label>
                  Ausführung{' '}
                  <select
                    value={setup.execution}
                    onChange={(e) =>
                      change(
                        'execution',
                        e.target.value as RaceConfig['execution'],
                      )
                    }
                  >
                    <option value="live">Live</option>
                    <option value="accelerated">Beschleunigt</option>
                    <option value="headless">Headless</option>
                  </select>
                </label>
              )}
              <button aria-expanded={extra} onClick={() => setExtra(!extra)}>
                Erweiterte Einstellungen
              </button>
              {extra && (
                <fieldset>
                  <legend>Start und Regeln</legend>
                  <label>
                    Seed{' '}
                    <input
                      type="number"
                      min="0"
                      max="4294967295"
                      value={setup.seed}
                      onChange={(e) => change('seed', e.target.valueAsNumber)}
                    />
                  </label>
                  {setup.field > 1 && setup.practiceStart !== 'parked' && (
                    <label>
                      Startplätze{' '}
                      <select
                        value={setup.grid}
                        onChange={(e) =>
                          change('grid', e.target.value as ModeSetup['grid'])
                        }
                      >
                        <option value="manual">Roster-Reihenfolge</option>
                        <option value="seeded">Gelost mit Seed</option>
                        <option value="rotation">Rotation</option>
                      </select>
                    </label>
                  )}
                  {setup.grid === 'rotation' && (
                    <label>
                      Rotation{' '}
                      <input
                        type="number"
                        min="0"
                        value={setup.rotation}
                        onChange={(e) =>
                          change('rotation', e.target.valueAsNumber)
                        }
                      />
                    </label>
                  )}
                  {setup.mode === 'custom' && (
                    <>
                      <label>
                        Regeln{' '}
                        <select
                          value={setup.rules}
                          onChange={(e) =>
                            change(
                              'rules',
                              e.target.value as RaceConfig['rules'],
                            )
                          }
                        >
                          <option value="standard">Standard</option>
                          <option value="casual">
                            Casual · Bergung erlaubt
                          </option>
                        </select>
                      </label>
                      <label>
                        Interaktion{' '}
                        <select
                          value={setup.interaction}
                          onChange={(e) =>
                            change(
                              'interaction',
                              e.target.value as RaceConfig['interaction'],
                            )
                          }
                        >
                          <option value="physical">Physische Kontakte</option>
                          <option value="isolated">Isoliert</option>
                        </select>
                      </label>
                    </>
                  )}
                </fieldset>
              )}
              {setup.mode === 'custom' && extra && base && (
                <RaceRoster
                  rows={
                    edited?.key === canonical(base.roster)
                      ? edited!.rows
                      : base.roster
                  }
                  choices={choices}
                  onChange={(rows) =>
                    setEdited({ key: canonical(base.roster), rows })
                  }
                />
              )}
              {setup.mode === 'custom' && (
                <Presets
                  config={config}
                  choices={choices}
                  start={(c) => void start(c, undefined, undefined, true)}
                />
              )}
              {setup.mode === 'aiRace' && (
                <>
                  <label>
                    Serienlänge{' '}
                    <select
                      value={count}
                      onChange={(e) => setCount(Number(e.target.value))}
                    >
                      {[1, 2, 4, 8, 16, 32].map((n) => (
                        <option key={n} value={n}>
                          {n === 1 ? 'Einzelrennen' : n + ' Rennen'}
                        </option>
                      ))}
                    </select>
                  </label>
                  {series
                    .filter((s) => s.results.length < s.plan.length)
                    .map((s) => (
                      <button
                        key={s.id}
                        disabled={busy}
                        onClick={() =>
                          void start(s.plan[s.results.length], s.id)
                        }
                      >
                        Serie fortsetzen · {s.results.length}/{s.plan.length} ·{' '}
                        {s.id.slice(-8)}
                      </button>
                    ))}
                </>
              )}
              {reason && <p role="status">{reason}</p>}
              <button
                className="race-start"
                disabled={!config || busy}
                onClick={() => {
                  if (config)
                    void start(
                      config,
                      setup.mode === 'aiRace' && count > 1 ? count : undefined,
                    );
                }}
              >
                Fahrt starten
              </button>
              {setup.mode === 'playerRace' && reason && (
                <button
                  onClick={() =>
                    setSetup({
                      ...defaultSetup('custom'),
                      field: 8,
                      grid: 'seeded',
                    })
                  }
                >
                  Eigenes Rennen mit Forschungsmodellen konfigurieren
                </button>
              )}
              {setup.mode === 'practice' && (
                <div>
                  <button disabled={busy} onClick={() => void diagnose()}>
                    GT-01-Diagnose ausführen
                  </button>
                  {calibration && <p role="status">{calibration}</p>}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
