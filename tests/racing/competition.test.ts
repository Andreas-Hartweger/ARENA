import { expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RaceRecords } from '../../src/app/RaceResults';
import { defaultSetup, modeConfig } from '../../src/racing/modes';
import {
  makePreset,
  parsePreset,
  missingModels,
} from '../../src/racing/presets';
import {
  createSeries,
  advanceSeries,
  seriesObject,
  readSeries,
  seriesStatistics,
} from '../../src/racing/series';
import { challengeVerdict } from '../../src/racing/challenges';
import { RaceSession } from '../../src/racing/session';
import { recordContext } from '../../src/racing/results';
import { prepareRaceConfig } from '../../src/racing/config';
import { saveRace } from '../../src/racing/persistence';
import type { RaceConfig, RaceResult } from '../../src/racing/contracts';
const m = { name: 'A', version: 'version:one', genome: 'a'.repeat(64) };
const config = modeConfig(defaultSetup('custom'), [m], new Set(), 8),
  enc = new TextEncoder();
it('validates complete presets, diagnoses immutable dependencies and preserves advanced roster edits', () => {
  const changed = {
    ...config,
    roster: config.roster.map((p, i) => ({
      ...p,
      color: '#444444',
      slot: (i + 1) % config.roster.length,
    })),
  };
  const p = makePreset('Viererfeld', changed),
    bytes = enc.encode(JSON.stringify(p));
  expect(parsePreset(bytes)).toEqual(p);
  expect(missingModels(p.config, [m])).toEqual([]);
  expect(missingModels(p.config, [{ ...m, installed: false }])).toHaveLength(3);
  expect(
    missingModels(config, [{ ...m, genome: 'f'.repeat(64) }]),
  ).toHaveLength(3);
  for (const text of [
    JSON.stringify({ ...p, schema: 'v2' }),
    JSON.stringify({ ...p, checksum: 'f'.repeat(64) }),
    JSON.stringify({ ...p, script: 'skipGate' }),
    JSON.stringify({ ...p, name: '../setup' }),
    '{"name":"A","name":"B"}',
  ])
    expect(() => parsePreset(enc.encode(text))).toThrow();
  expect(() => makePreset('<script>', config)).toThrow();
  expect(() => parsePreset(new Uint8Array(8 * 1024 ** 2 + 1))).toThrow();
  expect(() =>
    makePreset('x', {
      ...config,
      roster: config.roster.map((p) => ({ ...p, slot: 0 })),
    }),
  ).toThrow();
  expect(() =>
    prepareRaceConfig({ ...config, execution: 'headless' }),
  ).toThrow();
  for (const [kind, limit] of [
    ['laps', 100],
    ['timed', 60],
  ] as const) {
    for (const n of [0, 1, limit, limit + 1]) {
      const run = () =>
        prepareRaceConfig({
          ...config,
          objective: kind === 'laps' ? { kind, laps: n } : { kind, minutes: n },
        });
      if (n >= 1 && n <= limit) expect(run).not.toThrow();
      else expect(run).toThrow();
    }
  }
});
it('runs paired grids and keeps the prior durable series boundary after a third-session fault', async () => {
  const ledgerModule = '../..' + '/scripts/research/ledger.mjs',
    storeModule = '../..' + '/scripts/research/store.mjs';
  const { ResearchLedger, campaign } = await import(ledgerModule),
    { NodeStore } = await import(storeModule);
  const caps = { ms: 1000, ticks: 1000, episodes: 10 },
    ledger = new ResearchLedger(
      ':memory:',
      campaign('series-test', '1'.repeat(64), '2'.repeat(40), [
        { id: 'test', total: caps, training: caps },
      ]),
      'test',
    );
  ledger.claim();
  try {
    const base = modeConfig(
      {
        ...defaultSetup('aiRace'),
        objective: { kind: 'timed', minutes: 1 },
        execution: 'headless',
      },
      [m],
      new Set(),
      8,
    );
    const fixture: RaceConfig = {
      ...base,
      roster: base.roster.map((p) => ({
        ...p,
        driver: { kind: 'fixture', fixture: 'arena.fixture.parked.v1' },
      })),
    };
    expect(() => createSeries(fixture, 33)).toThrow();
    const series = createSeries(fixture, 4),
      db = new NodeStore(ledger, 'race-series');
    await db.commit([seriesObject(series)]);
    expect(series.plan.map((c) => c.roster[0].slot)).toEqual([0, 1, 0, 1]);
    expect(series.plan.map((c) => c.seed)).toEqual([42, 42, 43, 43]);
    const results: RaceResult[] = [];
    for (const [i, c] of series.plan.entries()) {
      const s = new RaceSession(c);
      s.command({ session: s.id, sequence: 1, action: { kind: 'start' } });
      // Withdraw the two physical research fixtures through the ordinary sport API.
      for (let t = 0; t < 181; t++) s.tick();
      let seq = 1;
      for (const p of c.roster)
        s.command({
          session: s.id,
          sequence: ++seq,
          action: { kind: 'withdraw', driver: p.id },
        });
      if (!s.result) s.tick();
      expect(s.result).toBeTruthy();
      if (i === 2) {
        await expect(
          saveRace(
            {
              get: (id) => db.get(id),
              list: () => db.list(),
              commit: async () => {
                throw Error('quota');
              },
            },
            s,
            series.id,
          ),
        ).rejects.toThrow('quota');
        expect((await readSeries(db, series.id)).results).toEqual(
          results.map((r) => 'record:race:' + r.session),
        );
        expect(db.get('record:race:' + s.id)).toBeUndefined();
      }
      await saveRace(db, s, series.id);
      await saveRace(db, s, series.id);
      results.push(s.result!);
    }
    const done = await readSeries(db, series.id);
    expect(done.results).toHaveLength(4);
    expect(advanceSeries(done, results[0])).toEqual(done);
    expect(seriesStatistics(done, results)).toEqual([]);
    // Reuse the stored field outcomes to compare two version identities with identical weights.
    const versions = ['version:original', 'version:clone'];
    const paired = results.map((r) => ({
      ...r,
      config: {
        ...r.config,
        roster: r.config.roster.map((p, i) => ({
          ...p,
          driver: {
            kind: 'neural' as const,
            version: versions[i],
            genome: m.genome,
          },
        })),
      },
    }));
    const cloneSeries = paired.reduce(
      advanceSeries,
      createSeries(paired[0].config, paired.length),
    );
    const comparisons = seriesStatistics(cloneSeries, paired);
    expect(comparisons).toHaveLength(2);
    for (const [i, row] of comparisons.entries()) {
      expect(row.model).toBe(versions[i] + '|' + m.genome);
      expect(row.opponents).toEqual([versions[1 - i] + '|' + m.genome]);
    }
    const html = renderToStaticMarkup(
      createElement(RaceRecords, {
        results: paired,
        bests: [],
        series: [cloneSeries],
      }),
    );
    for (const v of versions) {
      expect(html).toContain(
        'Modell ' + v + ' (Genom ' + m.genome.slice(0, 12) + ')',
      );
      expect(html).toContain(
        'Gegner ' + v + ' (Genom ' + m.genome.slice(0, 12) + ')',
      );
    }
  } finally {
    ledger.release();
    ledger.close();
  }
});
it('uses valid lap evidence for awards and keeps absence, disqualification and time misses distinct', () => {
  const c = modeConfig(defaultSetup('singleTrial'), [], new Set(), 8),
    context = recordContext(c, c.roster[0], 1),
    challenge = {
      kind: 'time' as const,
      context,
      record: 'record:race:fixture',
      seconds: 70,
    };
  const s = new RaceSession(c);
  s.command({ session: s.id, sequence: 1, action: { kind: 'start' } });
  for (let t = 0; t < 7380; t++) s.tick();
  const missed = s.result!;
  expect(challengeVerdict(challenge, missed)).toBe('invalid');
  const lap = (n: number): RaceResult => ({
    ...missed,
    drivers: missed.drivers.map((d) => ({
      ...d,
      history: [{ lap: 1, seconds: n, sectors: null }],
    })),
  });
  expect(challengeVerdict(challenge, lap(70))).toBe('pass');
  expect(challengeVerdict(challenge, lap(71))).toBe('fail');
  expect(
    challengeVerdict(challenge, {
      ...lap(1),
      standings: missed.standings.map((r) => ({ ...r, status: 'dsq' })),
    }),
  ).toBe('invalid');
  expect(() =>
    challengeVerdict(challenge, {
      ...lap(70),
      config: { ...c, rules: 'casual' },
    }),
  ).toThrow();
});
