import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { publicEvidence, openRaceCampaign } from './campaign.mjs';
import { commitSoloPanels } from './solo.mjs';
import { ActiveTime, publishJSON } from '../research/campaign.mjs';
import { environment } from '../evolution-runtime.mjs';

const source = environment();
if (source.sourceDiff)
  throw Error('Commit the panel generator before sealing the solo cases');
const stamp = performance.now(),
  ledger = openRaceCampaign();
let clock;
try {
  clock = new ActiveTime(
    ledger,
    { experimentId: '03A-D14-preparation' },
    'research',
    120000,
    stamp,
  );
  const commitments = commitSoloPanels(ledger);
  publishJSON(join(publicEvidence, 'solo-commitments.json'), commitments);
} finally {
  try {
    clock?.finish();
    ledger.release();
  } finally {
    ledger.close();
  }
}
