import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { availableParallelism } from 'node:os';
import { performance } from 'node:perf_hooks';
import process from 'node:process';
import { environment } from '../evolution-runtime.mjs';
import { ActiveTime, publishJSON } from '../research/campaign.mjs';
import { hashJSON, sha } from '../research/manifest.mjs';
import { evaluatePanel } from '../research/evaluate-panel.mjs';
import { openRaceCampaign, publicEvidence, data } from './campaign.mjs';
import { frozenModels } from './models.mjs';
import { expandCase } from './panels.mjs';
const { resources } = await import('../../src/runtime/compute.ts');
const { racePerformance, rankRaceDevelopment } =
  await import('../../src/racing/capability.ts');
const runtime = environment(),
  t = performance.now();
if (runtime.sourceDiff)
  throw Error('Commit the baseline runner before dispatch');
const workers = Number(process.argv[2]);
resources(availableParallelism(), 'Custom', { workers, managedMiB: 1024 });
const ledger = openRaceCampaign({
  recover: process.argv.includes('--recover'),
});
const clock = new ActiveTime(
  ledger,
  { experimentId: 'R0' },
  'research',
  120000,
  t,
);
try {
  const models = await frozenModels(ledger, 'frozen-opponents'),
    bytes = readFileSync(join(data, 'inputs/development.json'));
  const committed = ledger.readManifest('race-panels');
  if (sha(bytes) !== committed.panels.development.sha256)
    throw Error('Changed dev panel');
  const { cases, hash } = JSON.parse(bytes);
  const panel = {
    name: 'development',
    cases: cases.map((c) => ({
      ...c,
      group: c.starts.length,
      scenario: expandCase(c, models),
    })),
  };
  const summary = [];
  for (const candidate of models.values()) {
    clock.pulse();
    const measured = await evaluatePanel(
      ledger,
      clock,
      panel,
      {
        genome: candidate.genome,
        draft: { scenarios: [{}] },
        experimentId: 'R0-' + candidate.id,
      },
      workers,
    );
    const stats = racePerformance(measured, candidate.hash);
    const row = {
      sha: runtime.sha,
      panel: hash,
      source: candidate.id,
      version: candidate.version,
      genome: candidate.hash,
      workers,
      stats,
      measured,
    };
    const destination = 'r0-' + candidate.id.toLowerCase() + '.json';
    const previous = ledger.readManifest('R0:' + candidate.hash);
    if (
      previous &&
      (hashJSON(measured) !== previous.measurement ||
        sha(readFileSync(join(publicEvidence, destination))) !==
          previous.sha256)
    )
      throw Error('Published R0 output differs');
    if (!previous) {
      publishJSON(join(publicEvidence, destination), row);
      ledger.transaction(() => {
        ledger.assertLease();
        ledger.manifest('R0:' + candidate.hash, {
          sha256: sha(readFileSync(join(publicEvidence, destination))),
          measurement: hashJSON(measured),
          destination,
        });
      });
    }
    summary.push({
      id: candidate.id,
      version: candidate.version,
      stats,
      destination,
    });
    process.stdout.write(
      JSON.stringify({
        id: candidate.id,
        success: stats.success,
        severe: stats.severe,
        clean: stats.clean,
        groups: stats.groups,
      }) + '\n',
    );
  }
  summary.sort((a, b) => rankRaceDevelopment(a.stats, b.stats));
  const report = { schema: 'arena.race.r0.v1', panel: hash, summary };
  ledger.transaction(() => {
    ledger.assertLease();
    ledger.manifest('R0-summary', report);
  });
  publishJSON(join(publicEvidence, 'r0-summary.json'), report);
} finally {
  try {
    clock.finish();
    ledger.release();
  } finally {
    ledger.close();
  }
}
