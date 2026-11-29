import { expect, it } from 'vitest';
import { raceFitness } from '../../src/racing/fitness';
import type { RaceScenarioSpec } from '../../src/racing/scenario';
import { createTrack } from '../../src/tracks/track';
import {
  recordTravel,
  initialLap,
  type TravelFact,
} from '../../src/tracks/progress';
import {
  ProgressLedger,
  scoreFitness,
  normalized,
  profiles,
} from '../../src/training/fitness';
import {
  scenario,
  scenarioSet,
  evaluate,
  type ScenarioOptions,
} from '../../src/training/episode';
import { fingerprint } from '../../src/runtime/fingerprint';
import { Genome, model } from '../../src/training/genome';
import { Evolution } from '../../src/training/evolution';
import { WorkerPool } from '../../src/runtime/workerPool';
import type { ComputePort } from '../../src/runtime/compute';
import { defaultDraft, preflight } from '../../src/runtime/runConfig';
import { boundary, restore } from '../../src/storage/checkpoint';
import type { StoredObject } from '../../src/storage/objects';
const race: RaceScenarioSpec = {
  schema: 'arena.race.scenario.v1',
  focal: 1,
  scoring: 'race-v1',
  starts: [0, 1].map((i) => ({
    version: 1,
    kind: 'road',
    stationM: -8 - 6 * i,
    lateralM: i ? 2 : -2,
    headingRad: 0,
    speedMps: 0,
  })),
  opponents: [
    {
      kind: 'pace-v1',
      speedMps: 10,
      delayTicks: 4,
      brakeTick: 12,
      brakeDuration: 8,
    },
  ],
};
it('enforces D10 and race-v1 boundaries, penalizes no missing opponent and freezes terminal Q', () => {
  expect(raceFitness(1, 1, true, 1, 1, 1, 0, 60, 0, []).F).toBe(4125);
  const same = scoreFitness(
    1,
    1,
    true,
    1,
    1,
    1,
    120,
    120,
    [1, 1, 1, 1, 1, 1],
    normalized(profiles.Balanced),
  );
  expect(same.F).toBe(4225);
  expect(
    raceFitness(1, 1, true, 1, 1, 1, 0.8, 60, 0, [60, 60.00001, null, 59]),
  ).toEqual({ C: 0.25, R: 910, F: 4210 });
  expect(raceFitness(1, 1, true, 1, 1, 1, 0.8, 60, 1, [61]).C).toBe(0);
  expect(
    raceFitness(1, 0, false, 1, 1, 1, 1, null, 0, [61]).F,
  ).toBeLessThanOrEqual(1000);
  expect(() => raceFitness(1, 1, true, 1, 1, 1, 1.1, 60, 0, [])).toThrow();
});
it('certifies the entire Academy lap while excluding correction-only approach distance', () => {
  const track = createTrack(),
    ledger = new ProgressLedger(track.length, track.gates.length, 1, -8);
  let lap = initialLap(-8),
    t = 0;
  function travel(from: number, to: number) {
    const facts: TravelFact[] = [];
    lap = recordTravel(
      track,
      lap,
      {
        from: track.sample(from).position,
        to: track.sample(to).position,
        startTime: t,
        endTime: t + 0.1,
      },
      facts,
    );
    ledger.accept(facts);
    t += 0.1;
  }
  travel(-8, -4);
  // Two metres of contact separation never appeared in accepted travel.
  travel(-2, 1);
  for (let s = 1; s < track.length + 2; s += 2) travel(s, s + 2);
  expect(ledger.completed).toBe(1);
  const { P, A, K } = ledger.fractions;
  expect(A).toBeCloseTo(0.75, 10);
  expect([P, K]).toEqual([1, 1]);
  expect(
    raceFitness(1, 1, true, P, A, K, 0, ledger.finishedAt, 1, [null]).F,
  ).toBeCloseTo(4122.5, 10);
  expect(
    scoreFitness(
      1,
      1,
      true,
      P,
      A,
      K,
      120,
      120,
      [1, 1, 1, 1, 1, 1],
      profiles.Balanced,
    ).F,
  ).toBeCloseTo(4222.5, 10);
});
it('binds frozen opponent weights and effective geometry independently of seed, labels and scorer', () => {
  const opt = { race },
    a = scenario(fingerprint, opt);
  const b = scenario(fingerprint, {
    race: { ...race, scoring: 'd10' },
    seed: 42,
    id: 'other',
  });
  expect(a.race!.effective).toBe(b.race!.effective);
  expect(a.key).not.toBe(b.key);
  const m = model(a.modelSignature, [4]),
    g = Genome.initialize(m, 7, fingerprint);
  const rival = {
    kind: 'neural-v1' as const,
    version: 'version:peer',
    genome: g.hash,
    weights: Array.from(g.parameters()),
    hidden: [4],
    activation: 'tanh' as const,
    weightLimit: 8,
    biasLimit: 4,
  };
  const neu = scenario(fingerprint, { race: { ...race, opponents: [rival] } });
  const frozen = neu.race!.effective;
  rival.weights[0] += 0.01;
  expect(() =>
    scenario(fingerprint, { race: { ...race, opponents: [rival] } }),
  ).toThrow(/genome/);
  expect(neu.race!.effective).toBe(frozen);
});
it('continues the shared horizon after focal no-progress and preserves scored Q and own terminal time', () => {
  const opt: ScenarioOptions = {
    race,
    task: { maxTicks: 60, graceTicks: 0, noProgressTicks: 3 },
  };
  const s = scenario(fingerprint, opt),
    m = model(s.modelSignature, [4]),
    genome = new Genome(m, new Float64Array(m.count), fingerprint);
  const result = evaluate(s, genome.brain());
  expect(result.ok).toBe(true);
  if (!result.ok) throw Error(result.message);
  expect(result.reason).toBe('noProgress');
  expect(result.tick).toBe(3);
  expect(result.race).toMatchObject({
    worldTicks: 60,
    vehicleTicks: 120,
    C: 0,
    opponents: [null],
  });
  const d = evaluate(
    scenario(fingerprint, { ...opt, race: { ...race, scoring: 'd10' } }),
    genome.brain(),
  );
  expect(d.ok && d.fitness.Q).toBe(result.fitness.Q);
});
it('commits identical genomes and race scores after parallel transient retry and D13 boundary restore', async () => {
  const module = '../../scripts/node-compute-port.mjs';
  const { nodeComputePort } = await import(module);
  const draft = defaultDraft();
  draft.hidden = [4];
  draft.options = { n: 8, generations: 2, runId: 'race-parity', master: 301 };
  draft.scenarios = [race, { ...race, focal: 0 }].map((r) => ({
    race: r,
    task: { maxTicks: 24, graceTicks: 0, noProgressTicks: 12 },
  }));
  const { m, scenarios } = preflight(draft, fingerprint, 8),
    serial = new Evolution(m, scenarios, fingerprint, draft.options);
  let concurrent = new Evolution(m, scenarios, fingerprint, draft.options),
    failed = false;
  const factory = (): ComputePort => {
    const worker: ComputePort = nodeComputePort();
    let lost: (e: Error) => void;
    return {
      listen: (onEvent, onFault) => {
        lost = onFault;
        worker.listen(onEvent, onFault);
      },
      close: () => worker.close(),
      send: (cmd, transfer) => {
        if (cmd.type === 'assign' && !failed) {
          failed = true;
          queueMicrotask(() => lost(Error('diagnostic worker loss')));
          return;
        }
        worker.send(cmd, transfer);
      },
    };
  };
  const pool = new WorkerPool(factory, 2, 'race-test'),
    values = new Map<string, StoredObject>();
  const db = {
    get: async (id: string) => values.get(id),
    list: async () => [...values.values()].map((v) => v.meta),
    commit: async (rows: readonly StoredObject[]) => {
      for (const v of rows) values.set(v.meta.id, v);
      return 1;
    },
  };
  const counts = {
    segment: 0,
    globalGeneration: 0,
    logicalEpisodes: 0,
    activeMs: 0,
    goalStreak: 0,
    revision: 0,
    previousSegments: [],
  };
  try {
    expect(
      scenarioSet(fingerprint, 301, 0, draft.scenarios).map((s) => s.key),
    ).toEqual(scenarios.map((s) => s.key));
    const first = await pool.evaluate(concurrent, draft.scenarios);
    expect(first.some((r) => r.attempt === 1)).toBe(true);
    const stage = concurrent.prepare(first),
      ref = serial.commit(serial.collect());
    expect(stage.snapshot.summary.records.map((r) => r.score)).toEqual(
      ref.records.map((r) => r.score),
    );
    const cp = boundary(
      concurrent,
      stage,
      draft,
      draft,
      { ...counts, globalGeneration: 1, logicalEpisodes: 16 },
      'race-test',
      null,
      [],
    );
    await db.commit(cp.objects);
    stage.publish();
    concurrent = (await restore(db, cp.checkpoint.id, 'race-test', 8))
      .evolution;
    expect(concurrent.population.map((p) => p.genome.hash)).toEqual(
      serial.population.map((p) => p.genome.hash),
    );
    const rows = await pool.evaluate(concurrent, draft.scenarios),
      reference = serial.collect();
    expect(rows.map((r) => r.result)).toEqual(reference.map((r) => r.result));
    expect(concurrent.commit(rows).fitness).toEqual(
      serial.commit(reference).fitness,
    );
  } finally {
    pool.close();
  }
}, 30000);
