import { expect, it } from 'vitest';
import {
  eligibleLaps,
  recordContext,
  summarizeLaps,
} from '../../src/racing/results';
import {
  raceContracts,
  type RaceConfig,
  type RaceResult,
} from '../../src/racing/contracts';
import {
  readBestLap,
  allBestLaps,
  prepareBestLaps,
} from '../../src/racing/bestLaps';
import {
  jsonObject,
  type StorePort,
  type StoredObject,
} from '../../src/storage/objects';
import { prepareRaceConfig } from '../../src/racing/config';
import { RaceSession } from '../../src/racing/session';
const racer = {
  id: 'p',
  slot: 0,
  name: 'Driver',
  number: 7,
  color: '#aaccee',
  driver: { kind: 'human' as const },
};
const config: RaceConfig = {
  mode: 'continuousTrial',
  contracts: raceContracts,
  execution: 'live',
  objective: { kind: 'open' },
  interaction: 'physical',
  rules: 'standard',
  roster: [racer],
  seed: 0,
};
it('compares laps only within an explicit approach, model, interaction and physics contract', () => {
  const current = recordContext(config, racer, 1);
  expect(recordContext(config, racer, 2)).not.toBe(current);
  expect(
    recordContext({ ...config, interaction: 'isolated' }, racer, 1),
  ).not.toBe(current);
  expect(
    recordContext(
      {
        ...config,
        contracts: {
          ...raceContracts,
          physics: 'diagnostic-v2',
        } as unknown as typeof raceContracts,
      },
      racer,
      1,
    ),
  ).not.toBe(current);
  const neural = {
    ...racer,
    driver: {
      kind: 'neural' as const,
      version: 'version:one',
      genome: 'd'.repeat(64),
    },
  };
  expect(recordContext(config, neural, 1)).not.toBe(
    recordContext(
      config,
      { ...neural, driver: { ...neural.driver, version: 'version:two' } },
      1,
    ),
  );
  expect(summarizeLaps([])).toEqual({
    count: 0,
    median: null,
    spread: null,
    best: null,
  });
  expect(summarizeLaps([9, 8, 12, 8])).toEqual({
    count: 4,
    median: 8.5,
    spread: 4,
    best: 8,
  });
});
it('recovers pre-index lap and sector records and separates identical model slots without rewriting old witnesses', async () => {
  const session = new RaceSession(config);
  session.command({
    session: session.id,
    sequence: 1,
    action: { kind: 'start' },
  });
  for (let i = 0; i < 180; i++) session.tick();
  session.command({
    session: session.id,
    sequence: 2,
    action: { kind: 'finish' },
  });
  const base = session.result!;
  const driver = {
    kind: 'neural' as const,
    version: 'version:test',
    genome: 'a'.repeat(64),
  };
  const field = prepareRaceConfig({
    ...config,
    mode: 'aiRace',
    objective: { kind: 'laps', laps: 1 },
    roster: [0, 1].map((slot) => ({
      ...racer,
      driver,
      slot,
      id: 'ai-' + slot,
    })),
  });
  const prior: RaceResult = {
    ...base,
    elapsedSeconds: 100,
    work: { worldTicks: 6000, vehicleTicks: 12000 },
    config: field.config,
    configDigest: field.digest,
    drivers: field.config.roster.map((p, i) => ({
      ...base.drivers[0],
      id: p.id,
      history: [
        {
          lap: 1,
          seconds: 60 + 6 * i,
          sectors: [20 + i, 20 + 2 * i, 20 + 3 * i],
        },
      ],
    })),
    standings: field.config.roster.map((p, i) => ({
      ...base.standings[0],
      id: p.id,
      status: 'finished',
      rank: i + 1,
      laps: 1,
      rawTime: 60 + 6 * i,
      correctedTime: 60 + 6 * i,
    })),
  };
  const records = new Map<string, StoredObject>(),
    db: StorePort = {
      async get(id) {
        return records.get(id);
      },
      async list() {
        return [...records.values()].map((v) => v.meta);
      },
      async commit(rows) {
        for (const v of rows) records.set(v.meta.id, v);
        return 1;
      },
    };
  const parent = 'record:race:' + prior.session;
  await db.commit([
    jsonObject('record', parent, prior, [driver.version], true),
  ]);
  const laps = eligibleLaps(prior),
    oldKey = recordContext(
      field.config,
      field.config.roster[0],
      1,
      undefined,
      true,
    );
  for (const lap of laps)
    await db.commit([
      jsonObject(
        'record',
        parent + ':' + lap.driver + ':1',
        { ...lap, context: oldKey },
        [parent],
        true,
      ),
    ]);
  const before = await allBestLaps(db);
  expect(before.map((p) => p.seconds)).toEqual([60, 66]);
  expect(new Set(before.map((p) => p.context)).size).toBe(2);
  const slower = {
    ...laps[0],
    session: crypto.randomUUID(),
    seconds: 70,
    sectors: [25, 25, 20],
  };
  const update = await prepareBestLaps(db, [slower], null);
  await db.commit(update.values, update.options);
  expect((await readBestLap(db, laps[0].context))?.seconds).toBe(60);
  expect(
    (await readBestLap(db, laps[1].context))?.sectors.map((s) => s?.seconds),
  ).toEqual([21, 22, 23]);
  expect(await readBestLap(db, oldKey)).toBeNull();
  expect((await allBestLaps(db)).sort((a, b) => a.seconds - b.seconds)).toEqual(
    before,
  );
});
it('retains completed laps for a classified DNF, excludes DSQ/Practice and has no record after Cancel', () => {
  const s = new RaceSession(config);
  s.command({ session: s.id, sequence: 1, action: { kind: 'start' } });
  for (let i = 0; i < 180; i++) s.tick();
  s.command({ session: s.id, sequence: 2, action: { kind: 'finish' } });
  const real = s.result!,
    demo: RaceResult = {
      ...real,
      drivers: [
        {
          ...real.drivers[0],
          history: [{ lap: 1, seconds: 70, sectors: [20, 30, 20] }],
        },
      ],
      standings: [
        {
          ...real.standings[0],
          status: 'dnf',
          laps: 1,
          rawTime: null,
          correctedTime: null,
        },
      ],
    };
  expect(eligibleLaps(demo)).toHaveLength(1);
  expect(
    eligibleLaps({
      ...demo,
      standings: [{ ...demo.standings[0], status: 'dsq' }],
    }),
  ).toEqual([]);
  expect(
    eligibleLaps({ ...demo, config: { ...config, mode: 'practice' } }),
  ).toEqual([]);
  const discarded = new RaceSession(config);
  discarded.command({
    session: discarded.id,
    sequence: 1,
    action: { kind: 'cancel' },
  });
  expect(discarded.result).toBeNull();
});
