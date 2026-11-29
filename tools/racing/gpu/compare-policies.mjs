import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { log } from 'node:console';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { DatabaseSync } from 'node:sqlite';
import { parseArgs } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { GpuInference, gpuSourceHashes } from './inference.mjs';
import { digest, environment } from '../../../scripts/evolution-runtime.mjs';
import {
  data,
  matrixHash,
  publicEvidence,
} from '../../../scripts/racing/campaign.mjs';
import { frozenModels } from '../../../scripts/racing/models.mjs';
import { ResearchLedger, campaign } from '../../../scripts/research/ledger.mjs';
const { decode } = await import('../../../src/storage/objects.ts');
const { readGenome } = await import('../../../src/storage/checkpoint.ts');
const { preflight } = await import('../../../src/runtime/runConfig.ts');
const { targets } = await import('../../../src/ai/driver.ts');

const { values, positionals: runs } = parseArgs({
  allowPositionals: true,
  options: {
    output: { type: 'string' },
    'verify-all': { type: 'boolean', default: false },
  },
});
if (
  !/^[a-z0-9][a-z0-9-]{0,63}$/.test(values.output ?? '') ||
  !runs.length ||
  runs.length > 63 ||
  new Set(runs).size !== runs.length ||
  !runs.every((r) => /^R[1-4]-(?:[AB]-)?\d+$/.test(r))
)
  throw Error(
    'Expected --output NEW-ID [--verify-all] R1-301 [next published run]',
  );
const runtime = environment();
const runnerSHA256 = gpuSourceHashes(import.meta.url);
const sha = (b) => createHash('sha256').update(b).digest('hex');
const rawManifest = readFileSync(join(publicEvidence, 'gpu-observations.json'));
const bank = JSON.parse(rawManifest);
if (
  bank.scenario !== 'T-FIELD' ||
  bank.channels !== 248 ||
  bank.rows !== 3600 ||
  bank.file !== 'gpu-observations.f64.gz'
)
  throw Error('Unexpected recorded training corpus');
const packed = readFileSync(join(publicEvidence, bank.file));
assert.equal(sha(packed), bank.gzipSHA256);
const raw = gunzipSync(packed);
assert.equal(sha(raw), bank.sha256);
assert.equal(raw.byteLength, bank.channels * bank.rows * 8);
const observations = new Float64Array(bank.channels * bank.rows);
new Uint8Array(observations.buffer).set(raw);

const zero = { ms: 0, episodes: 0, ticks: 0 };
const memory = new ResearchLedger(
  ':memory:',
  campaign(
    'gpu-reference',
    matrixHash,
    runtime.sha,
    [{ id: 'local', total: zero, training: zero }],
    '03a',
  ),
  'local',
);
memory.claim();
let starter;
try {
  starter = [...(await frozenModels(memory, 'reference')).values()].find(
    (m) => m.id === 'S17-42',
  );
  assert(starter);
} finally {
  memory.release();
  memory.close();
}
const models = [{ id: starter.id, genome: starter.genome, checkpoint: null }];
const db = new DatabaseSync(join(data, 'research.sqlite'), { readOnly: true });
try {
  db.exec('BEGIN');
  for (const run of runs) {
    const manifest = db
      .prepare('SELECT data FROM manifests WHERE id=?')
      .get('race-development:' + run);
    if (!manifest)
      throw Error('Missing completed development panel for ' + run);
    const published = JSON.parse(manifest.data);
    assert.equal(published.path, 'development-' + run.toLowerCase() + '.json');
    const report = readFileSync(join(publicEvidence, published.path));
    assert.equal(sha(report), published.sha256);
    const { checkpoint, stats } = JSON.parse(report);
    function load(id) {
      const row = db
        .prepare('SELECT meta,bytes FROM objects WHERE space=? AND id=?')
        .get(run, id);
      assert(row);
      const meta = JSON.parse(row.meta);
      assert.equal(sha(row.bytes), meta.checksum);
      return { meta, bytes: row.bytes };
    }
    const cp = decode(load(checkpoint));
    assert.equal(cp.phase, 'terminal');
    const { m } = preflight(cp.draft, digest, runtime.logicalCpus);
    const genome = readGenome(load(cp.champion.genome), m);
    assert.equal(genome.hash, stats.genome);
    assert.equal(genome.hash, published.stats.genome);
    models.push({ id: run, genome, checkpoint });
  }
} finally {
  db.close();
}

mkdirSync(join(data, 'gpu-verification'), { recursive: true });
const dir = join(data, 'gpu-verification', values.output);
mkdirSync(dir);
const started = new Date().toISOString(),
  begin = performance.now();
const brains = models.map((x) => x.genome.brain());
const perModel = brains.map(() => new Float64Array(bank.rows * 3));
const batchRows = Math.floor(4096 / models.length);
let kernelMs = 0,
  hostMs = 0,
  dispatches = 0,
  verified = 0;
const gpu = await GpuInference.open(brains, dir);
try {
  for (let base = 0; base < bank.rows; base += batchRows) {
    const count = Math.min(batchRows, bank.rows - base);
    const samples = observations.subarray(base * 248, (base + count) * 248);
    const batch = await gpu.evaluate(samples, { sharedObservations: true });
    kernelMs += batch.kernelMs;
    hostMs += batch.elapsedMs;
    dispatches++;
    for (let i = 0; i < count; i++) {
      const row = base + i;
      for (let m = 0; m < models.length; m++) {
        const index = 3 * (i * models.length + m);
        const output = batch.output.subarray(index, index + 3);
        perModel[m].set(output, row * 3);
        if (values['verify-all'] || row % 127 === 0 || row === bank.rows - 1) {
          const cpu = brains[m].evaluate(
            observations.subarray(row * 248, row * 248 + 248),
          ).output;
          for (let j = 0; j < 3; j++)
            assert(Object.is(cpu[j], output[j]), 'Different control output');
          verified++;
        }
      }
    }
  }
} finally {
  await gpu.close();
}
const stats = perModel.map((outputs, m) => {
  let throttle = 0,
    brake = 0,
    steeringChange = 0,
    pedalChanges = 0;
  for (let i = 0; i < bank.rows; i++) {
    const start = i * 3;
    const here = targets(Array.from(outputs.subarray(start, start + 3)));
    const reference = targets(
      Array.from(perModel[0].subarray(start, start + 3)),
    );
    throttle += here.throttle;
    brake += here.brake;
    steeringChange += Math.abs(here.steering - reference.steering);
    if (
      Math.sign(here.throttle - here.brake) !==
      Math.sign(reference.throttle - reference.brake)
    )
      pedalChanges++;
  }
  const outputSHA256 = sha(Buffer.from(outputs.buffer));
  if (models[m].genome.hash === bank.recordingGenome)
    assert.equal(outputSHA256, bank.recordingOutputSHA256);
  return {
    id: models[m].id,
    genome: models[m].genome.hash,
    checkpoint: models[m].checkpoint,
    outputSHA256,
    meanThrottle: throttle / bank.rows,
    meanBrake: brake / bank.rows,
    meanAbsoluteSteeringDifferenceFromS17: steeringChange / bank.rows,
    pedalSignChangesFromS17: pedalChanges,
  };
});
const result = {
  started,
  ended: new Date().toISOString(),
  runtime,
  runnerSHA256,
  scenario: bank.scenario,
  observations: bank.rows,
  bankSHA256: bank.sha256,
  newVehicleTicks: 0,
  models: stats,
  dispatches,
  devicePredictions: models.length * bank.rows,
  verifiedPredictions: verified,
  kernelMs,
  hybridMs: hostMs,
  wallIncludingDriverAndValidationMs: performance.now() - begin,
};
writeFileSync(join(dir, 'end.json'), JSON.stringify(result, null, 2) + '\n', {
  flag: 'wx',
});
log(
  JSON.stringify({
    models: stats.map((s) => s.id),
    predictions: result.devicePredictions,
    verified,
    kernelMs,
  }),
);
