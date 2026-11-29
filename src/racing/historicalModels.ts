import { sha256 } from '../runtime/fingerprint';
import { previewPackage, importPackage } from '../storage/transfer';

// Original D13 packages from the verified 02D reconstruction of the 02B Node run.
export const historicalBenchmarks = [
  {
    name: 'G31 · erster Erfolg (rekonstruiert)',
    version: 'version:c010d7d8-4310-4832-92fc-f018d808b088',
    genome: '0b903d9a2cf49ba92970501b0869608c43f2e45a33feb5b538122393c6bc11d4',
    checksum:
      'ff9e59fc2172ddb3a3821be920ba0b0576fca421fce2274c3d1827372d4353e9',
    url: new URL(
      '../../docs/intelligence-validation/evidence/historical/0b903d9a2cf49ba92970501b0869608c43f2e45a33feb5b538122393c6bc11d4.arena-model',
      import.meta.url,
    ).href,
  },
  {
    name: 'G99 · schnellste 02B-Runde (rekonstruiert)',
    version: 'version:0ea0ca2d-2897-4e29-992b-3482b5524be8',
    genome: '5ea750f9d24cb861b2a901f9e325dd0b79f0b4a8f45c94a2202829ae4eb21c95',
    checksum:
      '9b683bafff417a24e4eeef8899041a7d05b96bfef7898c58002974a36ad0a8df',
    url: new URL(
      '../../docs/intelligence-validation/evidence/historical/5ea750f9d24cb861b2a901f9e325dd0b79f0b4a8f45c94a2202829ae4eb21c95.arena-model',
      import.meta.url,
    ).href,
  },
] as const;

export async function loadHistoricalBenchmark(
  db: Parameters<typeof previewPackage>[0],
  version: string,
) {
  const entry = historicalBenchmarks.find((m) => m.version === version);
  if (!entry || (await db.get(version))) return;
  const response = await fetch(entry.url);
  if (!response.ok) throw Error('Historisches Modellpaket fehlt.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (sha256(bytes) !== entry.checksum)
    throw Error('Prüfsumme des historischen Modells stimmt nicht.');
  const preview = await previewPackage(db, new Blob([bytes]));
  if (
    preview.manifest.type !== 'model' ||
    !preview.manifest.entries.some(
      (e) => e.role === 'version' && e.id === version,
    )
  )
    throw Error('Historische Modellversion fehlt im Paket.');
  await importPackage(db, preview);
}
