import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { availableParallelism, freemem } from 'node:os';
import { mkdirSync, statfsSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import process from 'node:process';
import { setInterval, clearInterval } from 'node:timers';
import { setTimeout as wait } from 'node:timers/promises';
import { gunzipSync } from 'node:zlib';
import { ActiveTime, publishJSON } from '../research/campaign.mjs';
import { runExperiment } from '../research/coordinator.mjs';
import { campaign, ResearchLedger } from '../research/ledger.mjs';
import { experiment, hashJSON, matrixHash } from '../research/manifest.mjs';
import { environment } from '../evolution-runtime.mjs';

const [output, development, count = '3'] = process.argv.slice(2);
const repetitions = Number(count);
const runtime = environment();
const hardware = availableParallelism();
const workerCounts = [6, 8, 14].filter((n) => n <= Math.min(16, hardware - 2));
assert(
  workerCounts.length &&
    Number.isSafeInteger(repetitions) &&
    repetitions > 0 &&
    repetitions <= 3,
);
assert(!runtime.sourceDiff);
assert.notEqual(development, process.cwd());
const recoverPath = join(output, 'recovery');
mkdirSync(recoverPath);

async function node(args, cwd = process.cwd(), accepted = 0) {
  const started = performance.now();
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, RAYON_NUM_THREADS: '1', UV_THREADPOOL_SIZE: '1' },
    stdio: ['ignore', 'inherit', 'inherit'],
    windowsHide: true,
  });
  const result = await new Promise((ok, fail) => {
    child.once('error', fail);
    child.once('close', (code, signal) => ok({ code, signal }));
  });
  assert.equal(result.code, accepted, JSON.stringify({ args, ...result }));
  return performance.now() - started;
}

// A reconnect can observe the detached process before any fixture runs.
await wait(8000);
await node(['scripts/research/check-resume.mjs', recoverPath, 'serial', '03a']);
await node(
  ['scripts/research/check-resume.mjs', recoverPath, 'crash', '03a'],
  process.cwd(),
  73,
);
await node(['scripts/research/check-resume.mjs', recoverPath, 'resume', '03a']);
publishJSON(join(output, 'recovery.json'), {
  serial: 0,
  fencedAfterDurableGeneration: 73,
  resume: 0,
});

const quota = { ms: 1_800_000, ticks: 110_000_000, episodes: 12_000 };
const definition = campaign('org-b01', matrixHash, runtime.sha, [
  { id: 'technical', total: quota, training: quota },
]);
const ledger = new ResearchLedger(
  join(output, 'benchmark.sqlite'),
  definition,
  'technical',
);
ledger.claim();
const clock = new ActiveTime(ledger, { experimentId: 'org-b01' });
const rows = [];
try {
  for (let repeat = 0; repeat < repetitions; repeat++) {
    for (const workers of repeat % 2
      ? [...workerCounts].reverse()
      : workerCounts) {
      for (const load of repeat % 2 ? ['paired', 'solo'] : ['solo', 'paired']) {
        const id = `org-${repeat}-${workers}-${load}`;
        const def = globalThis.structuredClone(
          experiment('B-evolution-42', definition.id, workers, hardware)
            .definition,
        );
        const population = 128;
        Object.assign(def, {
          experimentId: id,
          phase: 'benchmark',
          episodeBudget: population * 3,
        });
        Object.assign(def.draft.options, {
          n: population,
          generations: 3,
          budget: def.episodeBudget,
        });
        def.configHash = hashJSON(def.draft.options);
        const sideTask = async () => {
          const buildMs = await node(
            ['node_modules/vite/bin/vite.js', 'build'],
            development,
          );
          const testMs = await node(
            [
              'node_modules/vitest/vitest.mjs',
              'run',
              '--maxWorkers=1',
              'tests/training/fitness.test.ts',
              'tests/racing/contracts.test.ts',
            ],
            development,
          );
          return { buildMs, testMs };
        };
        const before = performance.now();
        const cpu = process.cpuUsage();
        let lowestFreeBytes = freemem();
        let highestRss = process.memoryUsage.rss();
        const monitor = setInterval(() => {
          lowestFreeBytes = Math.min(lowestFreeBytes, freemem());
          highestRss = Math.max(highestRss, process.memoryUsage.rss());
        }, 250);
        let state, developmentTimes, raceMs;
        try {
          const measure = runExperiment(
            ledger,
            { definition: def, hash: hashJSON(def) },
            clock,
            {
              hardware,
              regular: false,
            },
          ).then((s) => {
            raceMs = performance.now() - before;
            return s;
          });
          [state, developmentTimes] = await Promise.all([
            measure,
            load === 'paired' ? sideTask() : null,
          ]);
        } finally {
          clearInterval(monitor);
        }
        assert.equal(state.phase, 'Completed', state.error);
        assert(!state.reused);
        const chunks = ledger.db
          .prepare(
            'SELECT bytes,summary,checkpoint FROM chunks WHERE experiment=? ORDER BY generation',
          )
          .all(id);
        assert.equal(chunks.length, 3);
        const stats = chunks.map((c) => JSON.parse(c.summary));
        const digest = hashJSON(
          chunks.map((c) =>
            gunzipSync(c.bytes)
              .toString()
              .trim()
              .split('\n')
              .map((line) => {
                const r = JSON.parse(line);
                return [r.slot, r.hash, r.score, r.episodes];
              }),
          ),
        );
        const ticks = stats.reduce(
          (sum, s) => sum + s.actualOrConservativelyChargedTicks,
          0,
        );
        const episodes = stats.reduce((sum, s) => sum + s.evaluations, 0);
        assert.equal(episodes, population * 3);
        assert(
          !rows.length ||
            (digest === rows[0].digest && ticks === rows[0].ticks),
        );
        const free = statfsSync(output);
        const row = {
          id,
          workers,
          load,
          repeat,
          raceMs,
          pairWallMs: performance.now() - before,
          developmentTimes,
          cpu: process.cpuUsage(cpu),
          highestRss,
          lowestFreeBytes,
          managedBytes: state.managedEstimate,
          freeDiskBytes: free.bavail * free.bsize,
          ticks,
          episodes,
          ticksPerSecond: (ticks * 1000) / raceMs,
          digest,
          checkpoint: chunks.at(-1).checkpoint,
        };
        rows.push(row);
        publishJSON(join(output, id + '.json'), row);
        process.stdout.write(
          JSON.stringify({ id, ticks, raceMs, digest }) + '\n',
        );
        clock.pulse();
      }
    }
  }
  publishJSON(join(output, 'organization.json'), {
    runtime,
    hardware,
    workerCounts,
    repetitions,
    rows,
  });
} finally {
  try {
    clock.finish();
    ledger.release();
  } finally {
    ledger.close();
  }
}
