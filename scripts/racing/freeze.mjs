import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { data, publicEvidence, openRaceCampaign } from './campaign.mjs';
import { publishJSON, ActiveTime } from '../research/campaign.mjs';
import { sha } from '../research/manifest.mjs';
import { frozenModels } from './models.mjs';
import { buildRacePanel, verifySplit } from './panels.mjs';
const started = performance.now(),
  ledger = openRaceCampaign({ initialise: true });
const clock = new ActiveTime(
  ledger,
  { experimentId: '03A-panel-preparation' },
  'research',
  120000,
  started,
);
try {
  const models = await frozenModels(ledger, 'frozen-opponents');
  const groups = ['training', 'development', 'final'];
  const protectedDir = join(data, 'sealed'),
    inputs = join(data, 'inputs');
  mkdirSync(protectedDir, { recursive: true });
  mkdirSync(inputs, { recursive: true });
  // The secret root is held only in the sealed directory. Training receives its own manifest.
  const rootsPath = join(protectedDir, 'roots.json');
  let roots;
  try {
    roots = JSON.parse(readFileSync(rootsPath, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    roots = Object.fromEntries(
      groups.map((g) => [g, randomBytes(4).readUInt32LE()]),
    );
    if (new Set(Object.values(roots)).size !== groups.length)
      throw Error('Duplicate panel roots', { cause: e });
    publishJSON(rootsPath, roots);
  }
  const panels = groups.map((g) => buildRacePanel(g, roots[g], models));
  verifySplit(panels);
  const commitments = {
    schema: 'arena.race.commitments.v1',
    source: ledger.definition.sha,
    optionalPass: false,
    panels: {},
  };
  for (const panel of panels) {
    const path = join(
      panel.group === 'final' ? protectedDir : inputs,
      panel.group + '.json',
    );
    publishJSON(path, panel);
    commitments.panels[panel.group] = {
      count: panel.cases.length,
      hash: panel.hash,
      sha256: sha(readFileSync(path)),
    };
    if (panel.group !== 'final')
      publishJSON(
        join(publicEvidence, 'panel-' + panel.group + '.json'),
        panel,
      );
  }
  ledger.transaction(() => {
    ledger.assertLease();
    ledger.manifest('race-panels', commitments);
  });
  publishJSON(join(publicEvidence, 'race-commitments.json'), commitments);
} finally {
  try {
    clock.finish();
    ledger.release();
  } finally {
    ledger.close();
  }
}
