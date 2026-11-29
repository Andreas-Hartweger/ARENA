import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { availableParallelism } from 'node:os';
import { data, matrixHash } from './campaign.mjs';
import { hashJSON, sha } from '../research/manifest.mjs';
import { frozenModels } from './models.mjs';
import { expandCase } from './panels.mjs';
import { NodeStore } from '../research/store.mjs';
import { digest } from '../evolution-runtime.mjs';
const { preflight } = await import('../../src/runtime/runConfig.ts');
const { readVersion } = await import('../../src/storage/library.ts');
export const stages = [
  ['T-FOLLOW', 'T-LEAD'],
  ['T-FOLLOW', 'T-PASS'],
  ['T-PASS', 'T-DUEL'],
  ['T-DUEL', 'T-FIELD'],
];
export async function raceExperiment(
  ledger,
  {
    id,
    arm,
    seed,
    workers,
    generations,
    population = 64,
    benchmark = false,
    scratch = false,
  },
) {
  const source = await frozenModels(ledger, id),
    starter = [...source.values()].find((m) => m.id === 'S17-42');
  const store = new NodeStore(ledger, id),
    original = await readVersion(store, starter.version);
  const input = readFileSync(join(data, 'inputs/training.json'));
  if (sha(input) !== ledger.readManifest('race-panels').panels.training.sha256)
    throw Error('Training panel differs');
  const cases = JSON.parse(input).cases;
  const scoring = arm === 'R1' ? 'd10' : 'race-v1';
  const contracts = (arm === 'R3' ? stages : [stages[3]]).map((pair) =>
    pair.map((id) => {
      const row = cases.find((c) => c.id === id);
      if (!row) throw Error('Frozen case missing');
      const s = expandCase(row, source, scoring);
      // Geometry and opponents are explicit. D11 supplies the assignment seed for this segment and slot.
      delete s.seed;
      return s;
    }),
  );
  const draft = globalThis.structuredClone(original.manifest.draft);
  Object.assign(draft, {
    scenarios: contracts[0],
    weights: [0.5, 0.5],
    profile: 'Custom',
    custom: { workers, managedMiB: 1024 },
    mode: 'headless',
    rate: 'max',
    autosave: 1,
    volatile: false,
  });
  delete draft.time;
  delete draft.goal;
  if (scratch) delete draft.sourceVersion;
  else draft.sourceVersion = starter.version;
  draft.options = {
    ...draft.options,
    n: population,
    generations,
    master: seed,
    budget: population * 2 * generations,
    randomFraction: 0.25,
  };
  delete draft.options.runId;
  delete draft.options.segment;
  const hardware = availableParallelism();
  const keys = contracts.map((specs, segment) =>
    preflight(
      { ...draft, options: { ...draft.options, segment }, scenarios: specs },
      digest,
      hardware,
    ).scenarios.map((v) => {
      const row = cases.find((c) => c.id === v.id);
      if (v.race.effective !== row.effective)
        throw Error('Effective training world differs from approved panel');
      return {
        scenario: v.id,
        key: v.key,
        assignmentSeed: v.seed,
        layoutSeed: row.seed,
        effective: row.effective,
      };
    }),
  );
  const definition = {
    version: 1,
    campaignId: ledger.definition.id,
    matrixHash,
    experimentId: id,
    phase: benchmark ? 'worker-benchmark' : arm,
    masterSeed: seed,
    source: scratch ? null : starter.hash,
    sourceVersion: scratch ? null : starter.version,
    scoring,
    keys,
    stages: arm === 'R3' ? [4, 8, 12] : [],
    episodeBudget: draft.options.budget,
    configHash: hashJSON(draft),
    draft,
  };
  const entry = { definition, hash: hashJSON(definition) };
  const queued = new Set();
  function onState(s, controller) {
    if (
      s.phase !== 'Running' ||
      arm !== 'R3' ||
      s.segment >= contracts.length - 1
    )
      return;
    if (
      s.generation === 4 * (s.segment + 1) - 1 &&
      s.generation + 1 < generations &&
      !queued.has(s.segment)
    ) {
      queued.add(s.segment);
      controller.revise(undefined, contracts[s.segment + 1]);
    }
  }
  return { entry, onState, store, starter, source };
}
