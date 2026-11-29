import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { Blob } from 'node:buffer';
import { sha } from '../research/manifest.mjs';
import { NodeStore } from '../research/store.mjs';
const { previewPackage, importPackage } =
  await import('../../src/storage/transfer.ts');
const { readVersion } = await import('../../src/storage/library.ts');

const archive = 'docs/intelligence-validation/evidence/candidate-review.zip';
const archiveHash =
  'dcb0b99ee16740b56f64b7442abf0d96f42d47f44d26b79259f22b7978216b61';
const selection = 'selection/freeze.json';
// Only the pre-existing selection and the three model packages enter the race training input.
function readEntry(name) {
  return execFileSync(
    'python',
    [
      '-c',
      'import sys,zipfile; sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]))',
      archive,
      name,
    ],
    { maxBuffer: 8 * 1024 * 1024 },
  );
}
export function reviewed02DEntry(name) {
  if (sha(readFileSync(archive)) !== archiveHash)
    throw Error('Unexpected 02D candidate archive');
  return readEntry(name);
}
export async function frozenModels(ledger, namespace) {
  if (sha(readFileSync(archive)) !== archiveHash)
    throw Error('Unexpected 02D candidate archive');
  const rows = JSON.parse(readEntry(selection)).candidates;
  if (rows.length !== 3 || new Set(rows.map((r) => r.genome)).size !== 3)
    throw Error('Incomplete candidate selection');
  const db = new NodeStore(ledger, namespace),
    models = new Map();
  for (const row of rows) {
    if (!/^[a-f0-9]{64}$/.test(row.genome))
      throw Error('Invalid genome digest');
    const bytes = readEntry('selection/' + row.genome + '.arena-model');
    if (sha(bytes) !== row.packageSHA256)
      throw Error('Damaged archived model package');
    const pkg = await previewPackage(db, new Blob([bytes]));
    if (
      pkg.manifest.type !== 'model' ||
      !pkg.manifest.entries.some(
        (e) => e.id === row.version && e.role === 'version',
      )
    )
      throw Error('Frozen version missing');
    await importPackage(db, pkg);
    const { genome } = await readVersion(db, row.version);
    if (genome.hash !== row.genome) throw Error('Different archived genome');
    models.set(row.genome, {
      id: row.experimentId,
      version: row.version,
      hash: row.genome,
      genome,
      controller: {
        kind: 'neural-v1',
        version: row.version,
        genome: row.genome,
        hidden: [...genome.model.hidden],
        activation: genome.model.activation,
        weightLimit: genome.model.weightLimit,
        biasLimit: genome.model.biasLimit,
        weights: Array.from(genome.parameters()),
      },
    });
  }
  return models;
}
