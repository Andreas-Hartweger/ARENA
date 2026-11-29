import { DatabaseSync, backup } from 'node:sqlite';
import { availableParallelism, hostname } from 'node:os';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { strict as assert } from 'node:assert';
import { environment } from '../evolution-runtime.mjs';
import { data } from './campaign.mjs';
import { declarePlan, primaryArms } from './campaign-plan.mjs';
import { raceExperiment } from './experiment.mjs';
import { ResearchLedger } from '../research/ledger.mjs';
import { NodeStore } from '../research/store.mjs';
import { hashJSON, sha } from '../research/manifest.mjs';
import { publishJSON } from '../research/campaign.mjs';
const { decode } = await import('../../src/storage/objects.ts');
const { restore } = await import('../../src/storage/checkpoint.ts');
const dest = process.argv[2],
  runtime = environment();
if (!dest || runtime.sourceDiff)
  throw Error('Expected a new isolated backup directory and committed sources');
mkdirSync(dest);
const src = new DatabaseSync(join(data, 'research.sqlite'), { readOnly: true });
try {
  await backup(src, join(dest, 'copy.sqlite'));
} finally {
  src.close();
}
const { definition } = JSON.parse(readFileSync(join(data, 'assignment.json')));
const ledger = new ResearchLedger(
  join(dest, 'copy.sqlite'),
  definition,
  hostname(),
);
ledger.claim();
try {
  const before = ledger.usage('research');
  assert.equal(before.reserved.ticks, 0);
  const plan = declarePlan(ledger, 'primary', primaryArms);
  assert.equal(plan.runs.length, 6);
  const setups = [];
  for (const run of plan.runs) {
    const { entry } = await raceExperiment(ledger, {
      ...run,
      workers: plan.workers,
    });
    const d = entry.definition;
    assert.equal(d.draft.options.n, 64);
    assert.equal(d.episodeBudget, 128 * run.generations);
    assert.equal(d.keys.length, run.arm === 'R3' ? 4 : 1);
    setups.push({
      id: run.id,
      config: d.configHash,
      definition: entry.hash,
      scoring: d.scoring,
      source: d.source,
      stages: d.keys.map((pair) =>
        pair.map((s) => ({
          id: s.scenario,
          seed: s.assignmentSeed,
          key: s.key,
          effective: s.effective,
        })),
      ),
    });
  }
  const measured = ledger.readManifest('race-worker-scaling:' + plan.benchmark);
  const id = measured.rows.find(
    (r) => r.workers === plan.workers && r.repeat === 0,
  ).id;
  const store = new NodeStore(ledger, id),
    index = decode(store.get('run:' + id));
  assert(index.terminal && index.globalGeneration === 1);
  const checkpoints = [];
  for (const key of new Set([...index.automatic, index.latest])) {
    const raw = store.get(key),
      { cp, evolution } = await restore(
        store,
        key,
        'node:' + process.version,
        availableParallelism(),
      );
    checkpoints.push({
      id: key,
      sha256: raw.meta.checksum,
      phase: cp.phase,
      complete: cp.counters.globalGeneration,
      regularLogical: cp.counters.logicalEpisodes,
      population: evolution.population.length,
      champion: cp.champion?.genome ?? null,
    });
  }
  assert(
    checkpoints.some((c) => c.complete === 0 && c.population === 8) &&
      checkpoints.some(
        (c) => c.phase === 'terminal' && c.complete === 1 && c.champion,
      ),
  );
  const chunk = ledger.db
    .prepare(
      'SELECT checksum,bytes FROM chunks WHERE experiment=? AND generation=0',
    )
    .get(id);
  assert.equal(sha(chunk.bytes), chunk.checksum);
  assert.deepEqual(ledger.usage('research'), before);
  publishJSON(join(dest, 'proof.json'), {
    schema: 'arena.race.restore-proof.v1',
    runtime,
    backup: 'SQLite online backup',
    namespace: id,
    checkpoints,
    chunk: chunk.checksum,
    plan,
    setups,
    sourceUsage: before,
    planFingerprint: hashJSON(plan),
  });
} finally {
  ledger.release();
  ledger.close();
}
