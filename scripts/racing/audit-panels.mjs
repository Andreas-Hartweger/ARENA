import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { ResearchLedger, campaign } from '../research/ledger.mjs';
import { hashJSON, sha } from '../research/manifest.mjs';
import { frozenModels } from './models.mjs';
import { expandCase, verifySplit } from './panels.mjs';
import { publicEvidence, matrixHash } from './campaign.mjs';
import { digest } from '../evolution-runtime.mjs';
const { scenario } = await import('../../src/training/episode.ts');
const sealed = process.argv[2];
if (!sealed) throw Error('Sealed manifest path required');
const reference = JSON.parse(
  readFileSync(join(publicEvidence, 'race-commitments.json')),
);
const quota = { ms: 0, ticks: 0, episodes: 0 };
const ledger = new ResearchLedger(
  ':memory:',
  campaign(
    'audit',
    matrixHash,
    '0'.repeat(40),
    [{ id: 'audit', total: quota, training: quota }],
    '03a',
  ),
  'audit',
);
ledger.claim();
try {
  const models = await frozenModels(ledger, 'audit'),
    panels = [];
  for (const group of ['training', 'development', 'final']) {
    const bytes = readFileSync(
      group === 'final'
        ? sealed
        : join(publicEvidence, 'panel-' + group + '.json'),
    );
    const panel = JSON.parse(bytes),
      { hash, ...payload } = panel,
      expected = reference.panels[group];
    assert.equal(sha(bytes), expected.sha256);
    assert.equal(hashJSON(payload), expected.hash);
    assert.equal(hash, expected.hash);
    assert.equal(panel.group, group);
    assert.equal(panel.cases.length, group === 'training' ? 6 : 24);
    for (const row of panel.cases) {
      const compiled = scenario(digest, expandCase(row, models));
      assert.equal(compiled.race.effective, row.effective);
      assert.equal(compiled.key, row.evaluation);
      assert.equal(
        row.purpose,
        group === 'training'
          ? 'training'
          : group === 'development'
            ? 'validation'
            : 'test',
      );
    }
    panels.push(panel);
  }
  verifySplit(panels);
  process.stdout.write(
    '54 distinct effective physical scenarios. Both panels: 12 duels, 12 fields; 6 starts per duel slot, 3 starts per field slot. All hashes and version bindings verified.\n',
  );
} finally {
  ledger.release();
  ledger.close();
}
