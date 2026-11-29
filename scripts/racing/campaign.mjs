import { hostname } from 'node:os';
import { join, resolve } from 'node:path';
import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { URL, fileURLToPath } from 'node:url';
import { environment } from '../evolution-runtime.mjs';
import { sha } from '../research/manifest.mjs';
import { ResearchLedger, campaign } from '../research/ledger.mjs';
import { publishJSON } from '../research/campaign.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
export const data = resolve(root, 'race-runs/03a');
export const publicEvidence = resolve(root, 'docs/racing-game-modes/evidence');
export const matrixHash = sha(
  readFileSync(
    join(root, 'docs/racing-game-modes/specification/experiments.csv'),
  ),
);
export const total = { ms: 12 * 3600000, ticks: 300000000, episodes: 24000 };
export const research = {
  ms: 9.6 * 3600000,
  ticks: 240000000,
  episodes: 24000,
};
export function openRaceCampaign({ initialise = false, recover = false } = {}) {
  mkdirSync(data, { recursive: true });
  const header = join(data, 'assignment.json'),
    machine = hostname();
  if (initialise && !existsSync(header)) {
    const runtime = environment();
    if (runtime.sourceDiff)
      throw Error('Commit the race runtime before campaign initialization');
    const definition = campaign(
      'ARENA-03A',
      matrixHash,
      runtime.sha,
      [{ id: machine, total, training: research }],
      '03a',
    );
    publishJSON(header, {
      definition,
      runtime,
      started: new Date().toISOString(),
    });
  }
  const { definition } = JSON.parse(readFileSync(header, 'utf8'));
  if (definition.matrixHash !== matrixHash || definition.contract !== '03a')
    throw Error('Race campaign mismatch');
  const ledger = new ResearchLedger(
    join(data, 'research.sqlite'),
    definition,
    machine,
  );
  try {
    ledger.claim({ recover });
    return ledger;
  } catch (e) {
    ledger.close();
    throw e;
  }
}
