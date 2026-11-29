import process from 'node:process';
import { performance } from 'node:perf_hooks';
import { availableParallelism, cpus, totalmem } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { raceExperiment } from './experiment.mjs';
import { openRaceCampaign, publicEvidence } from './campaign.mjs';
import { runExperiment } from '../research/coordinator.mjs';
import { ActiveTime, publishJSON } from '../research/campaign.mjs';
import { environment } from '../evolution-runtime.mjs';
import { hashJSON, sha } from '../research/manifest.mjs';
const runtime = environment(),
  hardware = availableParallelism(),
  stamp = performance.now();
if (runtime.sourceDiff)
  throw Error('Commit the worker benchmark before dispatch');
const ledger = openRaceCampaign({
    recover: process.argv.includes('--recover'),
  }),
  clock = new ActiveTime(
    ledger,
    { experimentId: '03a-worker-scaling' },
    'research',
    120000,
    stamp,
  );
try {
  const prefix = 'worker-benchmark-' + runtime.sha.slice(0, 12),
    rows = [];
  const counts = [1, 4, 8].filter((n) => n <= Math.max(1, hardware - 2));
  for (const repeat of [-1, 0, 1, 2])
    for (const workers of repeat % 2 === 1 ? [...counts].reverse() : counts) {
      const id =
          prefix + '-' + workers + '-' + (repeat < 0 ? 'warmup' : repeat),
        previous = ledger.readManifest('measured:' + id);
      if (previous) {
        rows.push(previous);
        continue;
      }
      const { entry } = await raceExperiment(ledger, {
        id,
        arm: 'R2',
        seed: 301,
        generations: 1,
        population: 8,
        workers,
        benchmark: true,
      });
      const begin = performance.now(),
        state = await runExperiment(ledger, entry, clock, {
          hardware,
          regular: false,
        });
      if (state.phase !== 'Completed')
        throw Error(
          'Incomplete worker measurement ' +
            id +
            ': ' +
            state.phase +
            ' ' +
            state.error,
        );
      const chunk = ledger.db
        .prepare(
          'SELECT bytes,summary FROM chunks WHERE experiment=? AND generation=0',
        )
        .get(id);
      const stats = JSON.parse(chunk.summary),
        raw = gunzipSync(chunk.bytes)
          .toString()
          .trim()
          .split('\n')
          .map((s) => JSON.parse(s));
      const parity = hashJSON(
        raw.map((r) => [r.slot, r.hash, r.score, r.episodes]),
      );
      const ms = state.reused ? stats.durationMs : performance.now() - begin,
        ticks = stats.actualOrConservativelyChargedTicks;
      if (
        ticks !== 8 * 6 * 7200 ||
        stats.evaluations !== 16 ||
        stats.attempts !== 16 ||
        stats.durationMs < 5000
      )
        throw Error('Unequal/incomplete measurement ' + id);
      const row = {
        id,
        repeat,
        workers,
        ticks,
        worldTicks: 16 * 7200,
        ms,
        generationMs: stats.durationMs,
        vehicleTicksPerSecond: (1000 * ticks) / stats.durationMs,
        parity,
        chunk: sha(chunk.bytes),
        memory: stats.memory,
        cpu: stats.cpu,
        managedBytes: state.managedEstimate ?? null,
        saveMs: state.saveMs ?? null,
      };
      ledger.transaction(() => ledger.manifest('measured:' + id, row));
      rows.push(row);
      process.stdout.write(
        JSON.stringify({
          repeat,
          workers,
          rate: Math.round(row.vehicleTicksPerSecond),
        }) + '\n',
      );
      clock.pulse();
    }
  if (rows.some((r) => r.parity !== rows[0].parity))
    throw Error('Serial/parallel generation differs');
  const stats = counts.map((workers) => {
    const values = rows
      .filter((r) => r.repeat >= 0 && r.workers === workers)
      .map((r) => r.vehicleTicksPerSecond)
      .sort((a, b) => a - b);
    return { workers, min: values[0], median: values[1], max: values[2] };
  });
  const best = Math.max(...stats.map((s) => s.median));
  const chosen = stats.find((s) => s.median >= 0.95 * best);
  const report = {
    schema: 'arena.race.worker-scaling.v1',
    runtime,
    hardware,
    cpu: cpus()[0].model,
    ram: totalmem(),
    chosen,
    stats,
    rows,
    policy: 'lowest tested worker count within 5% of fastest median',
    load: 'single research coordinator on assigned workstation; no simultaneous simulation/build benchmark',
  };
  ledger.transaction(() =>
    ledger.manifest('race-worker-scaling:' + runtime.sha, report),
  );
  publishJSON(join(publicEvidence, 'worker-scaling.json'), report);
} finally {
  try {
    clock.finish();
    ledger.release();
  } finally {
    ledger.close();
  }
}
