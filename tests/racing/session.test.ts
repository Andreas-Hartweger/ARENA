import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { expect, it, vi } from 'vitest';
import { DriveWorld } from '../../src/game/world';
import { TrialCapture } from '../../src/racing/trialCapture';
import { RaceIncidents } from '../../src/racing/incidents';
import { RaceSession } from '../../src/racing/session';
import {
  raceContracts,
  type RaceConfig,
  type RaceAction,
} from '../../src/racing/contracts';
import { RaceDirector } from '../../src/racing/director';
import { classify, DriverTiming, gapSeconds } from '../../src/racing/timing';
import type { WorldFrame } from '../../src/game/world';
import type { TravelFact } from '../../src/tracks/progress';
import { createRaceWorld } from '../../src/racing/roster';
import { FixedStepClock } from '../../src/core/fixedStepClock';
import { releaseCatalog } from '../../src/storage/releaseCatalog';
import { installReleasedModel } from '../../src/storage/releasedModels';
import { readVersion } from '../../src/storage/library';

const human = {
  id: 'player',
  slot: 0,
  driver: { kind: 'human' as const },
  name: 'Fahrer',
  color: '#ff0000',
  number: 7,
};
const fixture = {
  ...human,
  id: 'parked',
  slot: 1,
  number: 2,
  driver: { kind: 'fixture' as const, fixture: 'arena.fixture.parked.v1' },
};
const setup: RaceConfig = {
  contracts: raceContracts,
  seed: 3,
  mode: 'playerRace',
  roster: [human, fixture],
  objective: { kind: 'laps', laps: 1 },
  interaction: 'physical',
  rules: 'standard',
  execution: 'live',
};
const input = {
  throttle: 1,
  brake: 0,
  direction: 'forward' as const,
  steering: 0,
};
function commands(s: RaceSession) {
  let sequence = 0;
  return (action: RaceAction) => {
    const ack = s.command({ session: s.id, sequence: sequence + 1, action });
    sequence++;
    return ack;
  };
}
it('holds human and AI at a common GO tick and replays at 30/60/144 FPS', () => {
  function run(fps: number) {
    const s = new RaceSession(setup),
      send = commands(s),
      initial = s.snapshot.frame;
    send({ kind: 'start' });
    expect(() => send({ kind: 'start' })).toThrow();
    const clock = new FixedStepClock();
    for (let i = 0; i <= 4 * fps; i++)
      clock.advanceFrame(i / fps, () => {
        if (s.snapshot.phase === 'countdown') {
          expect(s.snapshot.frame).toBe(initial);
          expect(() =>
            send({ kind: 'input', driver: 'player', tick: 1, input }),
          ).toThrow();
        } else if (!s.snapshot.tick)
          send({ kind: 'input', driver: 'player', tick: 1, input });
        s.tick();
      });
    expect(s.snapshot.tick).toBe(60);
    return {
      frame: s.snapshot.frame,
      events: s
        .eventsSince(0)
        .map((e) => [e.sequence, e.tick, e.fraction, e.data]),
    };
  }
  expect(run(30)).toEqual(run(60));
  expect(run(144)).toEqual(run(60));
});
it.each(['world', 'timing', 'ghost', 'incidents', 'result'])(
  'only exposes the prior committed frame and one fault after a %s failure',
  (stage) => {
    const s = new RaceSession({
      ...setup,
      mode: 'singleTrial',
      roster: [human],
    });
    commands(s)({ kind: 'start' });
    for (let t = 0; t < 180; t++) s.tick();
    const before = s.snapshot;
    const fail = () => {
      throw Error(stage);
    };
    try {
      if (stage === 'world')
        vi.spyOn(DriveWorld.prototype, 'step').mockImplementationOnce(fail);
      if (stage === 'timing')
        vi.spyOn(RaceDirector.prototype, 'advance').mockImplementationOnce(
          fail,
        );
      if (stage === 'ghost')
        vi.spyOn(TrialCapture.prototype, 'update').mockImplementationOnce(fail);
      if (stage === 'incidents')
        vi.spyOn(RaceIncidents.prototype, 'accept').mockImplementationOnce(
          fail,
        );
      if (stage === 'result') {
        vi.spyOn(RaceDirector.prototype, 'advance').mockImplementationOnce(
          function (this: RaceDirector, frame, emit) {
            emit(frame.index / 60, { kind: 'finish', driver: 'player' });
            this.completed = true;
          },
        );
        vi.spyOn(RaceIncidents.prototype, 'metrics').mockImplementationOnce(
          fail,
        );
      }
      const fault = s.tick();
      expect(fault.phase).toBe('fault');
      expect(fault.tick).toBe(before.tick);
      expect(fault.standings).toBe(before.standings);
      expect(fault.frame).toBe(before.frame);
      expect(s.eventsSince(before.lastEvent).map((e) => e.data.kind)).toEqual([
        'fault',
      ]);
      expect(s.trial).toBeNull();
      expect(s.result).toBeNull();
      expect(s.tick()).toBe(fault);
    } finally {
      vi.restoreAllMocks();
    }
  },
);

it('applies tick-stamped keyboard edges and clears pedals on the first resumed tick', () => {
  const s = new RaceSession(setup),
    send = commands(s);
  send({ kind: 'start' });
  for (let i = 0; i < 180; i++) s.tick();
  const key = (forward: boolean, reverse: boolean, holdInterrupted = false) => {
    send({
      kind: 'keyboard',
      driver: 'player',
      tick: s.snapshot.tick + 1,
      sample: {
        buttons: { forward, reverse, left: false, right: false },
        holdInterrupted,
      },
    });
    return s.tick().frame.cars.find((c) => c.id === 'player')!;
  };
  for (let i = 0; i < 17; i++) key(false, true);
  expect(key(false, true, true).state.drive).toMatchObject({
    direction: 'forward',
    oppositeHeldTicks: 1,
  });
  for (let i = 0; i < 17; i++) key(false, true);
  expect(
    s.snapshot.frame.cars.find((c) => c.id === 'player')!.state.drive.direction,
  ).toBe('reverse');
  for (let i = 0; i < 16; i++) key(false, true);
  expect(
    s.snapshot.frame.cars.find((c) => c.id === 'player')!.input.throttle,
  ).toBe(1);
  send({ kind: 'pause' });
  send({ kind: 'resume' });
  expect(key(false, false).input.throttle).toBe(0);
});
it('pauses the clock, cancels without results and restarts with a clean identity', () => {
  const s = new RaceSession(setup),
    send = commands(s);
  send({ kind: 'start' });
  s.tick();
  send({ kind: 'pause' });
  const paused = s.snapshot;
  expect(s.tick()).toBe(paused);
  send({ kind: 'resume' });
  for (let i = 0; i < 180; i++) s.tick();
  const before = s.snapshot;
  expect(() => send({ kind: 'recover', driver: 'player' })).toThrow();
  expect(s.snapshot).toBe(before);
  send({ kind: 'withdraw', driver: 'parked' });
  expect(s.snapshot.frame.cars.map((c) => c.id)).toEqual(['player']);
  expect(s.snapshot.standings.find((c) => c.id === 'parked')?.status).toBe(
    'dnf',
  );
  send({ kind: 'cancel' });
  expect(s.result).toBeNull();
  const other = send({ kind: 'restart' }).restart!;
  expect(other.id).not.toBe(s.id);
  expect(other.snapshot).toMatchObject({
    phase: 'ready',
    tick: 0,
    configDigest: s.snapshot.configDigest,
  });
  expect(() =>
    other.command({ session: s.id, sequence: 1, action: { kind: 'start' } }),
  ).toThrow(/Stale/);
});
it('drives the released S17-42 from its original binary package to a certified solo finish', async () => {
  const ledgerModule = '../..' + '/scripts/research/ledger.mjs',
    storeModule = '../..' + '/scripts/research/store.mjs';
  const { ResearchLedger, campaign } = await import(ledgerModule),
    { NodeStore } = await import(storeModule);
  const cap = { ms: 1000, ticks: 1000, episodes: 10 },
    ledger = new ResearchLedger(
      ':memory:',
      campaign('fixture', 'f'.repeat(64), '1'.repeat(40), [
        { id: 'test', total: cap, training: cap },
      ]),
      'test',
    );
  ledger.claim();
  try {
    const db = new NodeStore(ledger, 'race-legacy-load'),
      release = releaseCatalog.Starter!;
    const read = async (url: string) =>
      new Uint8Array(readFileSync('src/storage/releases/' + basename(url)));
    await installReleasedModel(db, 'Starter', release, read);
    const version = await readVersion(db, release.freeze.version);
    expect(version.genome.hash).toBe(release.freeze.genome);
    const driver = {
      kind: 'neural' as const,
      version: version.version.id,
      genome: version.genome.hash,
    };
    const s = new RaceSession(
      {
        ...setup,
        mode: 'singleTrial',
        roster: [{ ...human, driver }],
        execution: 'headless',
      },
      new Map([[driver.version, version.genome]]),
    );
    const send = commands(s);
    send({ kind: 'start' });
    for (let i = 0; i < 7380 && s.snapshot.phase !== 'completed'; i++) s.tick();
    expect(s.result?.standings[0]).toMatchObject({
      status: 'finished',
      laps: 1,
      rank: 1,
    });
    const archive = JSON.parse(
      readFileSync(
        'src/storage/releases/' + driver.genome + '.validation.json',
        'utf8',
      ),
    );
    const historical = archive.standard.actual[0].result;
    expect(s.result!.standings[0].rawTime).toBe(historical.duration);
    expect(s.result!.standings[0].bestLap).toBe(historical.lapTimes[0]);
    expect(
      s.result!.drivers[0].bestSectors?.reduce((sum, v) => sum + v, 0),
    ).toBeCloseTo(historical.lapTimes[0], 12);
    expect(
      s.eventsSince(0).filter((e) => e.data.kind === 'finish'),
    ).toHaveLength(1);
    const shared = new RaceSession(
      {
        ...setup,
        mode: 'aiRace',
        execution: 'headless',
        roster: [{ ...human, driver }, fixture],
      },
      new Map([[driver.version, version.genome]]),
    );
    const sharedSend = commands(shared);
    sharedSend({ kind: 'start' });
    for (
      let i = 0;
      i < 14580 &&
      shared.snapshot.phase !== 'finishing' &&
      shared.snapshot.phase !== 'completed';
      i++
    )
      shared.tick();
    expect(shared.snapshot.phase).toBe('finishing');
    const row = () => shared.snapshot.standings.find((p) => p.id === human.id)!;
    const pose = () =>
      shared.snapshot.frame.cars.find((p) => p.id === human.id)!.state
        .positionM;
    const before = row(),
      position = pose();
    for (let i = 0; i < 90; i++) shared.tick();
    expect(row()).toEqual(before);
    expect(pose()).not.toEqual(position);
    sharedSend({ kind: 'withdraw', driver: fixture.id });
    expect(
      shared.result!.standings.find((p) => p.id === human.id),
    ).toMatchObject({ rawTime: before.rawTime, laps: before.laps });
    expect(shared.snapshot.frame.cars.map((c) => c.id)).toEqual([human.id]);
  } finally {
    ledger.release();
    ledger.close();
  }
}, 30000);

const base = createRaceWorld(setup).world.frame;
function frame(index: number, travel: TravelFact[][]): WorldFrame {
  return {
    ...base,
    index,
    evaluation: travel.map((t) => ({ travel: t, contacts: [] })),
  };
}
const init: TravelFact = { kind: 'start', time: 1, station: 0 };
function fin(time: number): TravelFact {
  return { kind: 'finish', time, lapTime: time - 1 };
}
it('orders true same-tick finishes, preserves ties and credits deadline crossings', () => {
  for (const offset of [0, 0.00001]) {
    const d = new RaceDirector(setup, base, 600, 8);
    const emit = () => {};
    d.advance(frame(60, [[init], [init]]), emit);
    d.advance(frame(14400, [[fin(240)], [fin(240 - offset)]]), emit);
    const rows = classify(d.drivers.values());
    expect(rows.map((r) => r.rank)).toEqual(offset ? [1, 2] : [1, 1]);
    expect(rows.every((r) => r.status === 'finished')).toBe(true);
    expect(rows[0].rawTime).toBe(240 - offset);
  }
});
it('preserves a ten-microsecond finish margin under 30, 60 and 144 Hz presentation', () => {
  const run = (fps: number) => {
    const d = new RaceDirector(setup, base, 600, 8);
    const clock = new FixedStepClock();
    let tick = 0;
    const finishes: [number, string][] = [];
    for (let i = 0; i <= 2 * fps; i++) {
      clock.advanceFrame(i / fps, () => {
        tick++;
        const facts =
          tick === 60
            ? [[init], [init]]
            : tick === 120
              ? [[fin(1.99999)], [fin(1.99998)]]
              : [[], []];
        d.advance(frame(tick, facts), (time, event) => {
          if (event.kind === 'finish') finishes.push([time, event.driver]);
        });
      });
    }
    expect(tick).toBe(120);
    expect(d.completed).toBe(true);
    const rows = classify(d.drivers.values());
    expect(rows.map((r) => [r.rank, r.rawTime])).toEqual([
      [1, 1.99998],
      [2, 1.99999],
    ]);
    expect(finishes).toHaveLength(2);
    return { rows, finishes };
  };
  expect(run(30)).toEqual(run(60));
  expect(run(144)).toEqual(run(60));
});
it('checks the timed leader at expiry, lapped finish and grace-period DNF', () => {
  const d = new RaceDirector(
    { ...setup, objective: { kind: 'timed', minutes: 1 } },
    base,
    600,
    8,
  );
  const emit = () => {};
  d.advance(frame(60, [[init], [init]]), emit);
  d.advance(
    frame(3600, [
      [{ kind: 'move', time: 60, fromS: 0, toS: 50, delta: 50, distance: 50 }],
      [],
    ]),
    emit,
  );
  d.advance(frame(3660, [[], [fin(61)]]), emit);
  expect(d.flagTime).toBeNull();
  d.advance(frame(3720, [[fin(62)], []]), emit);
  expect(d.flagTime).toBe(62);
  d.advance(frame(10920, [[], []]), emit);
  expect(classify(d.drivers.values()).map((r) => r.status)).toEqual([
    'finished',
    'dnf',
  ]);
});
it('keeps bounded legal movement, fractions, sector provenance and comparable gaps', () => {
  const a = new DriverTiming('a', -8, 300, 3),
    b = new DriverTiming('b', -8, 300, 3);
  expect(gapSeconds(a, b)).toBeNull();
  a.accept(init, 1);
  b.accept({ ...init, time: 1.1 }, 1.1);
  expect(gapSeconds(a, b)).toBeCloseTo(-0.1);
  a.accept(
    { kind: 'move', time: 2, fromS: 0, toS: 60, delta: 60, distance: 60 },
    1,
  );
  a.accept(
    { kind: 'move', time: 3, fromS: 65, toS: 55, delta: -10, distance: 10 },
    2,
  );
  expect(a.progressM).toBe(50);
  expect(gapSeconds(a, b)).toBeNull();
  a.accept({ kind: 'invalidate', time: 3 }, 3);
  expect(a.bestSectors).toBeNull();
  a.accept({ kind: 'start', time: 4, station: 300 }, 4);
  for (let g = 1; g <= 3; g++) {
    const fromS = 300 + (g - 1) * 100;
    a.accept(
      {
        kind: 'move',
        time: 4 + g,
        fromS,
        toS: fromS + 100,
        delta: 100,
        distance: 100,
      },
      3 + g,
    );
    if (g < 3) a.accept({ kind: 'gate', time: 4 + g, gate: g }, 4 + g);
  }
  a.accept({ kind: 'finish', time: 7, lapTime: 3 }, 7);
  expect(a.bestSectors).toEqual([1, 1, 1]);
  expect(a.bestLap).toBe(3);
});
