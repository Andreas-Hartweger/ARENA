import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { hashJSON } from '../research/manifest.mjs';
import { publicEvidence } from './campaign.mjs';

export const primaryArms = ['R1', 'R2', 'R3'];
export const panelTicks = 24 * 3 * 7200;
const maxGenerationTicks = 64 * 7200 * 6;

function cost(arm, generations) {
  const small = arm === 'R3' ? Math.min(generations, 12) : 0;
  return small * 64 * 4 * 7200 + (generations - small) * maxGenerationTicks;
}
function plan(ledger, arms, seeds, nominal, prefix, rate) {
  const { charged, reserved } = ledger.usage('research');
  const limits = ledger.machine.training;
  const available = Object.fromEntries(
    Object.keys(limits).map((k) => [k, limits[k] - charged[k] - reserved[k]]),
  );
  const runs = arms.flatMap((arm, n) =>
    seeds.map((seed) => ({
      id: (prefix ? 'R4-' + ['A', 'B'][n] : arm) + '-' + seed,
      arm,
      seed,
    })),
  );
  for (let g = nominal; g >= 1; g--) {
    const regularTicks = runs.reduce((n, r) => n + cost(r.arm, g), 0);
    const anticipated = regularTicks + runs.length * panelTicks;
    // Enough headroom to reserve an entire repeated generation and all panel cases.
    const ticks = anticipated + 2 * maxGenerationTicks;
    const episodes = runs.length * g * 128;
    const ms = Math.ceil((ticks / rate) * 1000) + 60000 * runs.length;
    if (
      ticks <= available.ticks &&
      episodes + 256 <= available.episodes &&
      ms <= available.ms
    )
      return {
        runs: runs.map((r) => ({ ...r, generations: g })),
        regularTicks,
        episodes,
        panelTicks: runs.length * panelTicks,
        available,
        anticipatedMs: Math.ceil((anticipated / rate) * 1000),
        reserveTicks: 2 * maxGenerationTicks,
      };
  }
  return {
    runs: [],
    reason: 'No equal whole-generation allocation fits the remaining envelope.',
    available,
  };
}
export function declarePlan(ledger, phase, arms) {
  const id = 'race-plan:' + phase;
  const saved = ledger.readManifest(id);
  if (saved) return saved;
  const bench = JSON.parse(
    readFileSync(join(publicEvidence, 'worker-scaling.json')),
  );
  const durable = ledger.readManifest(
    'race-worker-scaling:' + bench.runtime.sha,
  );
  if (!durable || hashJSON(bench) !== hashJSON(durable))
    throw Error('Worker measurement mismatch');
  const rate = Math.floor(0.75 * bench.chosen.min);
  const p = plan(
    ledger,
    arms,
    phase === 'primary' ? [301, 302] : [401, 402],
    phase === 'primary' ? 13 : 16,
    phase === 'replication',
    rate,
  );
  const result = {
    phase,
    arms,
    rate,
    workers: bench.chosen.workers,
    benchmark: bench.runtime.sha,
    ...p,
  };
  ledger.transaction(() => {
    ledger.assertLease();
    ledger.manifest(id, result);
  });
  return result;
}
