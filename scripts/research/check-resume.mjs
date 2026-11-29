import assert from 'node:assert/strict';
import process from 'node:process';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import {
  caps,
  trainingCaps,
  experiment,
  matrixHash,
  hashJSON,
} from './manifest.mjs';
import { ResearchLedger, campaign } from './ledger.mjs';
import { runExperiment } from './coordinator.mjs';
import { nodeComputePort } from '../node-compute-port.mjs';
import { ActiveTime } from './campaign.mjs';
const [dir, mode, contract = '02d'] = process.argv.slice(2);
const race = contract === '03a';
const quota = race ? { ms: 600000, ticks: 200000, episodes: 200 } : undefined;
const spec = campaign(
  'qa',
  matrixHash,
  '1'.repeat(40),
  [{ id: 'test', total: quota ?? caps, training: quota ?? trainingCaps }],
  contract,
);
const db = new ResearchLedger(join(dir, 'qa.sqlite'), spec, 'test');
db.claim({ recover: mode === 'resume' });
const clock = new ActiveTime(db, { experimentId: 'technical-recovery' });
const workers = mode === 'serial' ? 1 : 2,
  id = mode === 'serial' ? 'serial' : 'resume';
const def = globalThis.structuredClone(
  experiment('B-evolution-43', 'qa', workers, 8).definition,
);
def.experimentId = id;
def.episodeBudget = 24;
Object.assign(def.draft.options, { n: 8, generations: 3, budget: 24 });
def.draft.scenarios = [{ task: { maxTicks: 65, graceTicks: 0 } }];
if (race) {
  const starts = [-8, -14].map((stationM, i) => ({
    version: 1,
    kind: 'road',
    stationM,
    lateralM: i ? 2 : -2,
    headingRad: 0,
    speedMps: 0,
  }));
  const scenario = {
    schema: 'arena.race.scenario.v1',
    scoring: 'race-v1',
    focal: 0,
    starts,
    opponents: [
      {
        kind: 'pace-v1',
        speedMps: 9,
        delayTicks: 1,
        brakeTick: 0,
        brakeDuration: 0,
      },
    ],
  };
  def.draft.scenarios[0].race = scenario;
}
def.configHash = hashJSON(def.draft);
const entry = { definition: def, hash: hashJSON(def) };
let injected = false,
  revisionQueued = false;
const factory = () => {
  const port = nodeComputePort();
  let lose = false;
  return {
    send(msg, buffers) {
      if (mode === 'resume' && !injected && msg.type === 'assign') {
        injected = true;
        lose = true;
      }
      port.send(msg, buffers);
    },
    listen(event, fault) {
      port.listen((msg) => {
        if (lose && msg.type === 'result') {
          lose = false;
          // Leave the 03A port alive after losing a measured result. The coordinator
          // must fence it, charge the work and let the existing pool retry the job.
          if (!race) fault(Error('test: lost response after real physics'));
        } else event(msg);
      }, fault);
    },
    close: () => port.close(),
  };
};
try {
  const state = await runExperiment(db, entry, clock, {
    hardware: 8,
    portFactory: factory,
    signalTimeoutMs: race && mode === 'resume' ? 2000 : 60000,
    onState: (s, controller) => {
      if (mode === 'crash' && s.generation === 1 && s.durableGeneration === 1)
        process.exit(73);
      if (
        race &&
        s.phase === 'Running' &&
        s.generation === 1 &&
        s.segment === 0 &&
        !revisionQueued
      ) {
        revisionQueued = true;
        const next = globalThis.structuredClone(def.draft.scenarios);
        next[0].race.opponents[0].speedMps = 10;
        controller.revise(undefined, next);
      }
    },
  });
  assert.equal(state.phase, 'Completed', state.error);
  const rows = db.db.prepare(
    'SELECT generation,bytes FROM chunks WHERE experiment=? ORDER BY generation',
  );
  const scores = (id) =>
    rows.all(id).map((r) =>
      gunzipSync(r.bytes)
        .toString()
        .trim()
        .split('\n')
        .map((line) => {
          const d = JSON.parse(line);
          return [
            d.hash,
            d.score,
            d.episodes.map((e) => [e.tick, e.raw, e.fitness]),
          ];
        }),
    );
  if (mode === 'resume') {
    assert.deepEqual(scores('serial'), scores('resume'));
    assert.equal(db.usage().charged.episodes, race ? 49 : 48);
    assert.equal(db.usage().charged.ticks, 49 * 65 * (race ? 2 : 1));
    assert(injected);
    if (race)
      assert.deepEqual(
        db.db
          .prepare(
            'SELECT segment FROM chunks WHERE experiment=? ORDER BY generation',
          )
          .all('resume')
          .map((r) => r.segment),
        [0, 0, 1],
      );
  }
  clock.finish();
  db.release();
} finally {
  db.close();
}
