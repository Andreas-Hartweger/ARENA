import { expect, it } from 'vitest';
import {
  defaultSetup,
  modeConfig,
  personalRaceStatistics,
} from '../../src/racing/modes';
import { certifiedRaceModels, gameFieldLimit } from '../../src/racing/releases';
import { prepareRaceConfig } from '../../src/racing/config';
import { RaceSession } from '../../src/racing/session';
import type { RaceAction } from '../../src/racing/contracts';
const source = {
  name: 'Solo-Fahrer',
  version: 'version:fixture',
  genome: 'a'.repeat(64),
};
const config = (setup: ReturnType<typeof defaultSetup>, models = [source]) =>
  modeConfig(setup, models, certifiedRaceModels, gameFieldLimit);
function go(s: RaceSession) {
  let seq = 0;
  const send = (action: RaceAction) =>
    s.command({ session: s.id, sequence: ++seq, action });
  send({ kind: 'start' });
  for (let i = 0; i < 180; i++) s.tick();
  return send;
}
it('preflights quick race, experimental roster, capacity and visible ghosts', () => {
  const quick = defaultSetup('playerRace');
  expect(quick).toMatchObject({
    field: 8,
    grid: 'seeded',
    objective: { kind: 'laps', laps: 5 },
  });
  expect(() => config(quick)).toThrow(/Solo- und Rennnachweis/);
  expect(() => config({ ...defaultSetup('custom'), field: 9 })).toThrow();
  expect(() => config(defaultSetup('aiRace'), [])).toThrow(/Modellversion/);
  const custom = config({
    ...defaultSetup('custom'),
    grid: 'rotation',
    rotation: 2,
  });
  expect(custom.roster.filter((p) => p.driver.kind === 'neural')).toHaveLength(
    3,
  );
  expect(new Set(custom.roster.map((p) => p.id)).size).toBe(4);
  expect(() =>
    prepareRaceConfig({
      ...config(defaultSetup('singleTrial')),
      roster: custom.roster,
    }),
  ).toThrow();
  expect(
    () =>
      new RaceSession({
        ...config(defaultSetup('singleTrial')),
        roster: [
          {
            ...custom.roster[0],
            slot: 0,
            driver: { kind: 'fixture', fixture: 'ghost' },
          },
        ],
      }),
  ).toThrow();
});
it('reproduces mixed frozen opponents, rejects hidden assistance and refuses a live controller handover', () => {
  const second = { ...source, version: 'version:two', genome: 'b'.repeat(64) };
  const setup = {
    ...defaultSetup('custom'),
    field: 6,
    grid: 'seeded' as const,
  };
  const field = config(setup, [source, second]);
  expect(config(setup, [source, second])).toEqual(field);
  expect(
    field.roster.map((p) =>
      p.driver.kind === 'neural' ? p.driver.version : 'human',
    ),
  ).toEqual([
    source.version,
    second.version,
    source.version,
    second.version,
    source.version,
    'human',
  ]);
  expect(() =>
    prepareRaceConfig(Object.assign({}, field, { assistance: 'steering' })),
  ).toThrow();
  expect(() =>
    prepareRaceConfig({
      ...field,
      roster: field.roster.map((p) => ({ ...p, horsepower: 300 })),
    }),
  ).toThrow();
  const s = new RaceSession(config(defaultSetup('singleTrial'), []));
  const send = go(s),
    before = s.snapshot;
  expect(() =>
    send({
      kind: 'handover',
      driver: 'player',
      version: source.version,
    } as unknown as RaceAction),
  ).toThrow();
  expect(s.snapshot).toBe(before);
  expect(s.config.roster[0].driver.kind).toBe('human');
});
it('restores the same legal moving or parked practice and rejects the same preset outside practice', () => {
  const rolling = config({
    ...defaultSetup('practice'),
    practiceStart: 'rolling',
  });
  const s = new RaceSession(rolling);
  const v = s.snapshot.frame.cars[0].state.velocityMps;
  expect(Math.hypot(v.x, v.y)).toBeCloseTo(6, 10);
  const again = go(s)({ kind: 'restart' }).restart!;
  expect(again.snapshot.frame).toEqual(new RaceSession(rolling).snapshot.frame);
  expect(again.id).not.toBe(s.id);
  expect(() => prepareRaceConfig({ ...rolling, mode: 'free' })).toThrow();
  const stop = config(
    { ...defaultSetup('practice'), field: 2, practiceStart: 'parked' },
    [],
  );
  const parked = new RaceSession(stop);
  const send = go(parked);
  for (let i = 0; i < 120; i++) parked.tick();
  expect(
    parked.snapshot.frame.cars.find((c) => c.id === 'parked')?.state
      .velocityMps,
  ).toEqual({ x: 0, y: 0 });
  expect(() =>
    send({
      kind: 'input',
      driver: 'parked',
      tick: 121,
      input: { direction: 'forward', throttle: 1, steering: 0, brake: 0 },
    }),
  ).toThrow();
});
it('drives free and practice through the same world, survives 120 s idle and excludes both from player loss statistics', () => {
  const sessions = (['free', 'practice'] as const).map(
    (mode) => new RaceSession(config(defaultSetup(mode), [])),
  );
  for (const s of sessions) {
    const send = go(s);
    for (let i = 0; i < 8; i++) {
      send({
        kind: 'input',
        tick: i + 1,
        driver: 'player',
        input: { direction: 'forward', throttle: 1, brake: 0, steering: 0 },
      });
      s.tick();
    }
    send({
      kind: 'input',
      tick: 9,
      driver: 'player',
      input: { direction: 'forward', throttle: 0, brake: 1, steering: 0 },
    });
    for (let i = 0; i < 7201; i++) s.tick();
    expect(s.snapshot.phase).toBe('racing');
    send({ kind: 'finish' });
  }
  expect(sessions[0].snapshot.frame).toEqual(sessions[1].snapshot.frame);
  expect(personalRaceStatistics(sessions.map((s) => s.result!))).toMatchObject({
    starts: 0,
    finishes: 0,
    wins: 0,
    winFraction: null,
  });
});
