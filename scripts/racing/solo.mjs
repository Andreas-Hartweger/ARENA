import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { data, publicEvidence } from './campaign.mjs';
import { reviewed02DEntry } from './models.mjs';
import { standardPanel, evaluatePanel } from '../research/evaluate-panel.mjs';
import { publishJSON } from '../research/campaign.mjs';
import { digest } from '../evolution-runtime.mjs';
import { sha, hashJSON } from '../research/manifest.mjs';
const { canonical } = await import('../../src/ai/schema.ts');
const { buildPanels, panelSizes } =
  await import('../../src/research/panels.ts');
const { validateCapability } = await import('../../src/research/validation.ts');
const { releaseCatalog } = await import('../../src/storage/releaseCatalog.ts');
const { validatePromotionReview } =
  await import('../../src/storage/capabilities.ts');
const kinds = ['holdout', 'endurance'];
const soloFile = (name) => join(data, 'sealed', 'solo-' + name + '.json');

export function commitSoloPanels(ledger) {
  const prior = ledger.readManifest('race-solo-panels');
  if (prior) return prior;
  if (
    ledger.readManifest('final-candidates') ||
    ledger.usage('research').charged.episodes
  )
    throw Error('New solo panels must precede regular training');
  const rootsPath = soloFile('roots');
  if (!existsSync(rootsPath))
    publishJSON(
      rootsPath,
      Object.fromEntries(
        Object.keys(panelSizes).map((k) => [k, randomBytes(4).readUInt32LE()]),
      ),
    );
  const panels = buildPanels(digest, JSON.parse(readFileSync(rootsPath)));
  const historical = new Set(
    kinds.flatMap((k) =>
      JSON.parse(reviewed02DEntry('panels/' + k + '.json')).cases.map(
        (c) => c.effective,
      ),
    ),
  );
  const commitments = {};
  for (const name of kinds) {
    const panel = panels[name];
    if (panel.cases.some((c) => historical.has(c.effective)))
      throw Error('Solo requalification overlaps prior final conditions');
    publishJSON(soloFile(name), panel);
    commitments[name] = {
      count: panel.cases.length,
      contentHash: panel.hash,
      sha256: sha(readFileSync(soloFile(name))),
    };
  }
  ledger.transaction(() => {
    ledger.assertLease();
    ledger.manifest('race-solo-panels', commitments);
  });
  return commitments;
}

function existingSolo(genome) {
  const official = releaseCatalog.Starter;
  if (
    official &&
    genome.hash === official.freeze.genome &&
    genome.model.key === official.freeze.modelKey
  ) {
    const bytes = readFileSync(fileURLToPath(official.evidenceUrl));
    if (sha(bytes) !== official.evidenceSHA256)
      throw Error('Historical D14 release changed');
    const validationHash = validatePromotionReview(
      'Starter',
      official.freeze,
      JSON.parse(bytes),
      official.review,
    );
    return {
      status: 'passed',
      version: official.freeze.version,
      genome: genome.hash,
      validationHash,
      source: official.review.implementationSHA,
    };
  }
  const archive = JSON.parse(reviewed02DEntry('validation/results.json'));
  const row = archive.results.find(
    (r) =>
      r.candidate.genome === genome.hash &&
      r.candidate.modelKey === genome.model.key,
  );
  if (!row) return null;
  const bytes = reviewed02DEntry('validation/' + genome.hash + '.json');
  if (sha(bytes) !== row.sha256) throw Error('Original solo evidence changed');
  const gate = validateCapability('Starter', JSON.parse(bytes));
  if (
    gate.genome !== genome.hash ||
    gate.status !== row.gates.find((g) => g.role === 'Starter')?.status
  )
    throw Error('Historical gate disagrees');
  const accepted = JSON.parse(
    readFileSync(
      'docs/intelligence-validation/evidence/acceptance-decision.json',
    ),
  );
  if (
    gate.status === 'passed' &&
    !accepted.otherQualifiedStarters.some(
      (r) => r.genome === genome.hash && r.version === row.candidate.version,
    )
  )
    throw Error('No matching accepted solo qualification');
  return {
    status: gate.status,
    genome: genome.hash,
    version: row.candidate.version,
    source: accepted.reviewedCommit,
    validationSHA256: row.sha256,
  };
}
export async function finalSolo(ledger, clock, candidate, workers) {
  const frozen = ledger.readManifest('final-candidates');
  if (
    frozen?.candidates.length !== 1 ||
    frozen.candidates[0].genome !== candidate.genome.hash ||
    hashJSON(frozen.soloPanels) !==
      hashJSON(ledger.readManifest('race-solo-panels'))
  )
    throw Error('Unfrozen solo qualification');
  const prior = existingSolo(candidate.genome);
  if (prior) return prior;
  const panels = {
    standard: standardPanel(),
    standardEndurance: standardPanel(true),
  };
  for (const name of kinds) {
    const bytes = readFileSync(soloFile(name)),
      ref = frozen.soloPanels[name];
    if (sha(bytes) !== ref.sha256) throw Error('Changed solo panel file');
    const p = JSON.parse(bytes);
    if (
      p.name !== name ||
      p.cases.length !== ref.count ||
      digest(canonical(p.cases)) !== ref.contentHash
    )
      throw Error('Changed solo case contract');
    panels[name] = p;
  }
  const evidence = { genome: candidate.genome.hash };
  for (const [name, panel] of Object.entries(panels))
    evidence[name] = await evaluatePanel(
      ledger,
      clock,
      panel,
      candidate,
      workers,
    );
  const gate = validateCapability('Starter', evidence);
  const path = 'r6-solo.json';
  publishJSON(join(publicEvidence, path), {
    genome: candidate.genome.hash,
    source: frozen.source,
    panels: frozen.soloPanels,
    gate,
    evidence,
  });
  return {
    status: gate.status,
    genome: candidate.genome.hash,
    validationSHA256: sha(readFileSync(join(publicEvidence, path))),
    path,
    checks: gate.checks,
  };
}
