import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import { Blob } from 'node:buffer';
import { environment, digest } from '../evolution-runtime.mjs';
import { campaign, ResearchLedger } from '../research/ledger.mjs';
import { NodeStore } from '../research/store.mjs';
import { sha } from '../research/manifest.mjs';
import { publishJSON } from '../research/campaign.mjs';
const { historicalBenchmarks } =
  await import('../../src/racing/historicalModels.ts');
const { defaultSetup, modeConfig } = await import('../../src/racing/modes.ts');
const { RaceSession } = await import('../../src/racing/session.ts');
const { previewPackage, importPackage } =
  await import('../../src/storage/transfer.ts');
const { readVersion } = await import('../../src/storage/library.ts');
const { scenario, evaluate } = await import('../../src/training/episode.ts');
const runtime = environment();
if (!process.argv[2] || runtime.sourceDiff)
  throw Error('Provide a destination and commit the measured source');
const zero = { ms: 0, ticks: 0, episodes: 0 };
const ledger = new ResearchLedger(
  ':memory:',
  campaign('historical-qa', '0'.repeat(64), runtime.sha, [
    { id: 'local', total: zero, training: zero },
  ]),
  'local',
);
ledger.claim();
try {
  const db = new NodeStore(ledger, 'isolated-model-check');
  const original = JSON.parse(
    readFileSync('docs/intelligence-validation/evidence/historical/roles.json'),
  );
  const measured = [];
  for (const model of historicalBenchmarks) {
    const archived = original.measured.find((r) => r.version === model.version);
    assert.equal(archived.source, 'verified-reconstruction');
    const bytes = readFileSync(fileURLToPath(model.url));
    assert.equal(sha(bytes), model.checksum);
    assert.equal(model.checksum, archived.packageSHA256);
    await importPackage(db, await previewPackage(db, new Blob([bytes])));
    const { genome } = await readVersion(db, model.version);
    assert.equal(genome.hash, archived.fingerprint);
    const solo = evaluate(scenario(digest), genome.brain());
    const config = modeConfig(
      { ...defaultSetup('singleTrial'), human: false, execution: 'headless' },
      [model],
      new Set(),
      8,
    );
    const race = new RaceSession(config, new Map([[model.version, genome]]));
    race.command({ session: race.id, sequence: 1, action: { kind: 'start' } });
    for (let t = 0; !race.result && t < 7380; t++) race.tick();
    assert.equal(solo.reason, 'completed');
    assert.equal(race.result?.work.worldTicks, solo.tick);
    assert.equal(race.result.standings[0].rawTime, solo.duration);
    assert.equal(race.result.standings[0].bestLap, solo.lapTimes[0]);
    measured.push({
      version: model.version,
      genome: genome.hash,
      packageSHA256: model.checksum,
      archived: archived.redrive.lapTimes[0],
      duration: solo.duration,
      lap: solo.lapTimes[0],
      ticks: solo.tick,
      deltaFromArchiveSeconds: solo.lapTimes[0] - archived.redrive.lapTimes[0],
    });
  }
  publishJSON(process.argv[2], {
    runtime,
    historicalSource: original.originalSHA,
    measured,
  });
} finally {
  ledger.release();
  ledger.close();
}
