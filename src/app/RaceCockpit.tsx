import { useEffect, useRef, useState } from 'react';
import type { RaceSession } from '../racing/session';
import { RaceResultTable, raceTime } from './RaceResults';
import { raceClient } from './raceClient';
import { FixedStepClock } from '../core/fixedStepClock';
import { attachBrowserKeyboard } from '../input/browserKeyboard';
import { raceView } from '../rendering/raceView';
import type { CameraMode } from '../rendering/camera';
import { challengeVerdict } from '../racing/challenges';
import { modeRegistry } from '../racing/modes';

export function RaceCockpit({
  session,
  onExit,
  onRematch,
  onRepeat,
  onNext,
  onNewGrid,
}: {
  session: RaceSession;
  onExit: () => void;
  onRematch: () => void;
  onRepeat: () => void;
  onNext: () => void;
  onNewGrid: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [snap, setSnap] = useState(session.snapshot),
    [camera, setCamera] = useState<CameraMode>(
      session.preferences?.camera ?? 'Übersicht',
    ),
    [selected, setSelected] = useState(session.config.roster[0].id),
    [rate, setRate] = useState(
      session.config.execution === 'accelerated' ? 5 : 1,
    ),
    [inspect, setInspect] = useState(false),
    [fps, setFps] = useState(0),
    [actualSpeed, setActualSpeed] = useState(0),
    [store, setStore] = useState(raceClient.committed ? 'Gespeichert' : ''),
    [error, setError] = useState('');
  const terminal = ['completed', 'cancelled', 'fault'].includes(snap.phase);
  const [comparisons, setComparisons] = useState<string[]>([]);
  const [showGhost, setShowGhost] = useState(true);
  const live = useRef({ camera, selected, rate, showGhost });
  useEffect(() => {
    live.current = { camera, selected, rate, showGhost };
  }, [camera, selected, rate, showGhost]);
  const human = session.config.roster.find(
    (d) => d.driver.kind === 'human',
  )?.id;
  useEffect(() => {
    const headless = session.config.execution === 'headless';
    let view: ReturnType<typeof raceView> | undefined;
    try {
      if (!headless)
        view = raceView(
          canvas.current!,
          session.config,
          session.preferences?.reducedMotion,
        );
    } catch (e) {
      setError(String(e));
      return;
    }
    const clock = new FixedStepClock();
    let request = 0,
      timer = 0,
      closed = false,
      last = 0,
      reported = 0,
      frames = 0,
      acceleratedRemainder = 0,
      reportedTick = session.snapshot.tick,
      previous = session.snapshot.frame;
    const keys = attachBrowserKeyboard(window, document, (paused) => {
      const s = session.snapshot;
      if (
        ['racing', 'finishing', 'countdown'].includes(s.phase) &&
        s.paused !== paused
      ) {
        raceClient.send({ kind: paused ? 'pause' : 'resume' });
        setSnap(session.snapshot);
      }
    });
    const tick = () => {
      const s = session.snapshot;
      if (s.paused || !['countdown', 'racing', 'finishing'].includes(s.phase))
        return;
      previous = s.frame;
      if (
        human &&
        s.phase !== 'countdown' &&
        s.frame.cars.some((c) => c.id === human)
      ) {
        raceClient.send({
          kind: 'keyboard',
          driver: human,
          tick: s.tick + 1,
          sample: keys.readSample(),
        });
      }
      session.tick();
    };
    function frame(ms: number) {
      if (closed) return;
      try {
        const current = session.snapshot;
        keys.setPaused(current.paused);
        if (current.paused) {
          clock.pause();
          acceleratedRemainder = 0;
        } else clock.resume();
        let alpha = 1;
        if (headless) {
          if (!current.paused) {
            const end = performance.now() + 10;
            do {
              tick();
            } while (
              performance.now() < end &&
              ['racing', 'finishing', 'countdown'].includes(
                session.snapshot.phase,
              )
            );
          }
        } else if (
          session.config.execution === 'accelerated' &&
          !current.paused
        ) {
          const speed = live.current.rate,
            end = performance.now() + 10;
          const due =
            acceleratedRemainder +
            Math.min(250, last ? ms - last : 0) * 0.06 * speed;
          const steps = speed === 0 ? Infinity : Math.floor(due);
          acceleratedRemainder = due - Math.floor(due);
          for (let n = 0; n < steps && performance.now() < end; n++) {
            if (
              !['countdown', 'racing', 'finishing'].includes(
                session.snapshot.phase,
              )
            )
              break;
            tick();
          }
          alpha = speed === 0 ? 1 : acceleratedRemainder;
        } else alpha = clock.advanceFrame(ms / 1000, tick).alpha;
        const s = session.snapshot;
        const focus =
          live.current.selected === 'leader'
            ? s.standings[0].id
            : live.current.selected;
        view?.setCamera(live.current.camera);
        view?.draw(
          previous,
          s.frame,
          alpha,
          focus,
          last ? Math.min(0.25, (ms - last) / 1000) : 0,
          live.current.showGhost && session.trial?.origin != null
            ? raceClient.references
                .get(session.trial.context)
                ?.ghost?.at((s.tick - 1 + alpha) / 60 - session.trial.origin)
            : null,
        );
        frames++;
        last = ms;
        const ended = ['completed', 'cancelled', 'fault'].includes(s.phase);
        if (ended || ms - reported >= 100) {
          setSnap(s);
          setActualSpeed(
            (((s.tick - reportedTick) / 60) * 1000) /
              Math.max(1, ms - reported),
          );
          reportedTick = s.tick;
          setFps(headless ? 0 : (1000 * frames) / Math.max(1, ms - reported));
          reported = ms;
          frames = 0;
        }
        if (ended) return;
        if (headless)
          timer = window.setTimeout(
            () => frame(performance.now()),
            current.paused ? 100 : 0,
          );
        else request = requestAnimationFrame(frame);
      } catch (e) {
        setError(String(e));
        setSnap(session.snapshot);
      }
    }
    const lost = (e: Event) => {
      e.preventDefault();
      if (
        !session.snapshot.paused &&
        ['countdown', 'racing', 'finishing'].includes(session.snapshot.phase)
      )
        raceClient.send({ kind: 'pause' });
      setError('Grafikkontext verloren. Die Sitzung wurde angehalten.');
    };
    const el = canvas.current;
    el?.addEventListener('webglcontextlost', lost);
    if (headless) frame(performance.now());
    else request = requestAnimationFrame(frame);
    return () => {
      closed = true;
      cancelAnimationFrame(request);
      clearTimeout(timer);
      keys.dispose();
      view?.dispose();
      el?.removeEventListener('webglcontextlost', lost);
      if (
        raceClient.session === session &&
        !location.hash.startsWith('#/racing') &&
        !session.snapshot.paused &&
        ['countdown', 'racing', 'finishing'].includes(session.snapshot.phase)
      )
        raceClient.send({ kind: 'pause' });
    };
  }, [session, human]);
  useEffect(() => {
    if (snap.phase !== 'completed' || raceClient.committed) return;
    let here = true;
    setStore('Speicherung läuft …');
    raceClient.save().then(
      () => {
        if (here)
          setStore(
            session.owner?.owner.kind === 'guest'
              ? 'Gastfahrt abgeschlossen'
              : 'Gespeichert',
          );
      },
      (e) => {
        if (here) {
          setStore('Vorläufig · Speichern fehlgeschlagen');
          setError(String(e));
        }
      },
    );
    return () => {
      here = false;
    };
  }, [snap.phase, session.owner?.owner.kind]);
  const driver = selected === 'leader' ? snap.standings[0].id : selected,
    car = snap.frame.cars.find((c) => c.id === driver);
  const send = (kind: 'pause' | 'resume' | 'step' | 'finish' | 'recover') => {
    try {
      if (kind === 'recover') {
        if (!car) return;
        raceClient.send({ kind, driver: car.id });
      } else raceClient.send({ kind });
      setSnap(session.snapshot);
    } catch (e) {
      setError(String(e));
    }
  };
  const trial = session.trial,
    reference = trial ? raceClient.references.get(trial.context) : null;
  const lapElapsed =
    trial?.origin != null ? snap.tick / 60 - trial.origin : null;
  const delta =
    lapElapsed !== null && trial
      ? reference?.ghost?.delta(
          lapElapsed,
          snap.standings[0].progressM,
          snap.standings[0].validLap,
          trial.forward,
        )
      : null;
  const leave = async () => {
    try {
      await raceClient.discard();
      onExit();
    } catch (e) {
      setError(String(e));
    }
  };
  return (
    <section className="race-cockpit">
      <header>
        <h1>{modeRegistry[session.config.mode].title}</h1>
        <output aria-live="polite">
          {snap.phase === 'countdown'
            ? 'Start in ' + Math.ceil(snap.countdownTicks / 60)
            : snap.paused
              ? 'Pause'
              : snap.phase === 'finishing'
                ? 'Zielflagge'
                : snap.phase === 'completed'
                  ? 'Abgeschlossen'
                  : snap.phase === 'fault'
                    ? 'Technischer Fehler'
                    : 'Auf der Strecke'}
        </output>
      </header>
      {error && <p role="alert">{error}</p>}
      {session.config.execution !== 'headless' && (
        <canvas ref={canvas} aria-label="Academy-Rennstrecke" />
      )}
      <div className="race-actions">
        <label>
          Fahrer{' '}
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            <option value="leader">Führung</option>
            {session.config.roster.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        {session.config.execution !== 'headless' && (
          <label>
            Kamera{' '}
            <select
              value={camera}
              onChange={(e) => setCamera(e.target.value as CameraMode)}
            >
              {(['Follow', 'Frei', 'Übersicht'] as const).map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
        )}
        {!human && session.config.execution === 'accelerated' && (
          <label>
            Tempo{' '}
            <select
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
            >
              {[1, 2, 5, 10, 25, 50, 0].map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? 'Max' : n + '×'}
                </option>
              ))}
            </select>
          </label>
        )}
        {!terminal && (
          <button onClick={() => send(snap.paused ? 'resume' : 'pause')}>
            {snap.paused ? 'Fortsetzen' : 'Pause'}
          </button>
        )}
        {snap.paused && !human && snap.phase !== 'countdown' && (
          <button onClick={() => send('step')}>Ein Tick</button>
        )}
        {!terminal &&
          ['free', 'practice', 'continuousTrial'].includes(
            session.config.mode,
          ) &&
          !snap.paused &&
          snap.phase !== 'countdown' && (
            <button onClick={() => send('finish')}>Fahrt abschließen</button>
          )}
        {!terminal &&
          !snap.paused &&
          snap.phase !== 'countdown' &&
          (session.config.mode === 'free' ||
            session.config.mode === 'practice' ||
            session.config.rules === 'casual') && (
            <button onClick={() => send('recover')}>Fahrzeug bergen</button>
          )}
        {!terminal && session.config.mode === 'practice' && (
          <button onClick={onRepeat}>Übung wiederholen</button>
        )}
        <button onClick={() => void leave()}>
          {terminal ? 'Zur Moduswahl' : 'Fahrt verwerfen'}
        </button>
      </div>
      <p>
        Simulationszeit {raceTime(snap.tick / 60)} · Tick {snap.tick} ·{' '}
        {actualSpeed.toFixed(2)}× Echtzeit
        {session.config.execution !== 'headless'
          ? ' · ' + fps.toFixed(0) + ' FPS'
          : ''}
        {car
          ? ' · ' +
            (
              Math.hypot(car.state.velocityMps.x, car.state.velocityMps.y) * 3.6
            ).toFixed(1) +
            ' km/h'
          : ''}
      </p>
      {trial && (
        <section aria-label="Zeitmessung">
          <p>
            Laufende Runde {raceTime(lapElapsed)} · Bestzeit im Startkontext{' '}
            {raceTime(reference?.pb?.seconds ?? null)} · Delta{' '}
            {delta == null
              ? '—'
              : (delta >= 0 ? '+' : '') + delta.toFixed(3) + ' s'}
          </p>
          {reference?.comparison && (
            <p>
              Vergleich · {reference.comparison} ·{' '}
              {raceTime(reference.ghost?.data.info.duration ?? null)}
            </p>
          )}
          {session.config.rules === 'standard' &&
            snap.phase !== 'fault' &&
            snap.phase !== 'cancelled' &&
            [...trial.best].map(([context, lap]) => {
              const old = raceClient.references.get(context)?.pb;
              return (
                (!old || lap.seconds < old.seconds) && (
                  <p key={context}>
                    {raceClient.committed
                      ? 'Gespeicherte Bestzeit'
                      : 'Vorläufige Bestzeit'}{' '}
                    · Runde {lap.lap} · {raceTime(lap.seconds)}
                  </p>
                )
              );
            })}
          <label>
            <input
              type="checkbox"
              checked={showGhost}
              onChange={(e) => setShowGhost(e.target.checked)}
            />{' '}
            Referenz-Ghost anzeigen
          </label>
          {raceClient.referenceError && <p>{raceClient.referenceError}</p>}
        </section>
      )}
      {human && !terminal && (
        <p>
          W/S oder ↑/↓ zum Fahren und Bremsen · A/D oder ←/→ zum Lenken · Esc
          für Pause
        </p>
      )}
      {car && (
        <p>
          {car.id} · Gas {(100 * car.input.throttle).toFixed(0)} % · Bremse{' '}
          {(100 * car.input.brake).toFixed(0)} % · Lenkwinkel{' '}
          {((car.state.steeringAngleRad * 180) / Math.PI).toFixed(1)}°
        </p>
      )}
      <div className="race-scroll">
        <table>
          <thead>
            <tr>
              {['Rang', 'Fahrer', 'Runden', 'Beste Runde', 'Abstand'].map(
                (c) => (
                  <th key={c}>{c}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {snap.standings.map((s) => (
              <tr key={s.id}>
                <td>{s.rank ?? '—'}</td>
                <th scope="row">
                  {session.config.roster.find((d) => d.id === s.id)?.name}
                </th>
                <td>{s.laps}</td>
                <td>{raceTime(s.bestLap)}</td>
                <td>
                  {s.lapsBehind
                    ? s.lapsBehind + ' Rd.'
                    : s.gapSeconds === null
                      ? '—'
                      : s.gapSeconds.toFixed(3) + ' s'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {snap.phase === 'racing' &&
        session
          .eventsSince(Math.max(0, session.snapshot.lastEvent - 32))
          .filter(
            (e) =>
              e.data.kind === 'signal' &&
              snap.tick >= e.tick &&
              snap.tick - e.tick < 180,
          )
          .slice(-2)
          .map(
            (e) =>
              e.data.kind === 'signal' && (
                <p key={e.sequence}>
                  {
                    {
                      blue: 'Blaue Flagge',
                      yellow: 'Gelbe Flagge',
                      wrongWay: 'Falsche Fahrtrichtung',
                      inactive: 'Inaktiv',
                    }[e.data.signal]
                  }{' '}
                  · {e.data.driver}
                </p>
              ),
          )}
      {car?.ai && (
        <>
          <button aria-expanded={inspect} onClick={() => setInspect(!inspect)}>
            Fahrerinspektor
          </button>
          {inspect && (
            <p>
              {car.id} · Beobachtungstick {car.ai.inputTick} · Entscheidungstick{' '}
              {car.ai.decisionTick} · Eingaben{' '}
              {car.ai.observation.values.length} · Ausgabe{' '}
              {car.ai.output.map((v) => v.toFixed(4)).join(' / ')}
            </p>
          )}
          {inspect && (
            <fieldset>
              <legend>Vergleichsfahrer (bis zu zwei)</legend>
              {snap.frame.cars
                .filter((c) => c.id !== car.id && c.ai)
                .map((c) => (
                  <label key={c.id}>
                    <input
                      type="checkbox"
                      checked={comparisons.includes(c.id)}
                      disabled={
                        comparisons.length >= 2 && !comparisons.includes(c.id)
                      }
                      onChange={(e) =>
                        setComparisons((ids) =>
                          e.target.checked
                            ? [...ids, c.id]
                            : ids.filter((x) => x !== c.id),
                        )
                      }
                    />
                    {c.id}
                  </label>
                ))}
              {snap.frame.cars
                .filter(
                  (c) => c.id !== car.id && c.ai && comparisons.includes(c.id),
                )
                .map((c) => (
                  <p key={c.id}>
                    {c.id} · Tick {c.ai!.decisionTick} ·{' '}
                    {(
                      Math.hypot(c.state.velocityMps.x, c.state.velocityMps.y) *
                      3.6
                    ).toFixed(1)}{' '}
                    km/h · Ausgabe{' '}
                    {c.ai!.output.map((v) => v.toFixed(3)).join(' / ')}
                  </p>
                ))}
            </fieldset>
          )}
        </>
      )}
      {session.result && (
        <>
          <p role="status">{store || 'Vorläufig'}</p>
          {raceClient.challenge && (
            <p>
              Herausforderung ·{' '}
              {
                { pass: 'Erfüllt', fail: 'Verfehlt', invalid: 'Ungültig' }[
                  challengeVerdict(raceClient.challenge, session.result)
                ]
              }
            </p>
          )}
          <RaceResultTable result={session.result} />
          {!raceClient.committed && (
            <button
              onClick={() =>
                void raceClient.save().then(
                  () => {
                    setStore('Gespeichert');
                    setError('');
                  },
                  (e) => setError(String(e)),
                )
              }
            >
              Ergebnis speichern
            </button>
          )}
          {raceClient.committed &&
            raceClient.series &&
            raceClient.series.results.length <
              raceClient.series.plan.length && (
              <button onClick={onNext}>Nächsten Serienlauf starten</button>
            )}
          {raceClient.committed && session.config.roster.length > 1 && (
            <button onClick={onNewGrid}>Neues Startfeld fahren</button>
          )}
          {raceClient.committed && (
            <button onClick={onRematch}>Gleiches Setup erneut fahren</button>
          )}
        </>
      )}
    </section>
  );
}
