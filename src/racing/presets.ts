import { canonical } from '../ai/schema';
import { fingerprint } from '../runtime/fingerprint';
import { strictJson, archiveLimits } from '../storage/archive';
import { prepareRaceConfig } from './config';
import type { RaceConfig } from './contracts';
import type { RaceChoice } from './modes';

export interface RacePreset {
  schema: 'arena.race.preset.v1';
  name: string;
  config: RaceConfig;
  checksum: string;
}
export function makePreset(name: string, source: RaceConfig): RacePreset {
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.length > 64 ||
    /[<>\\/]/u.test(name) ||
    Array.from(name).some((c) => c.charCodeAt(0) < 32)
  )
    throw Error('Ungültiger Vorlagenname.');
  const { config } = prepareRaceConfig(source);
  if (
    config.mode !== 'custom' ||
    config.roster.some(
      (p) => p.driver.kind === 'fixture' || /[<>]/.test(p.name),
    )
  )
    throw Error('Vorlage benötigt ein gültiges eigenes Rennen.');
  return {
    schema: 'arena.race.preset.v1',
    name,
    config,
    checksum: fingerprint(canonical([name, config])),
  };
}
export function parsePreset(bytes: Uint8Array) {
  if (bytes.length > archiveLimits.json)
    throw Error('Vorlage überschreitet das D13-Dateilimit.');
  const p = strictJson(bytes) as RacePreset;
  if (
    !p ||
    Object.keys(p).sort().join(',') !== 'checksum,config,name,schema' ||
    p.schema !== 'arena.race.preset.v1'
  )
    throw Error('Unbekanntes Vorlagenformat.');
  const clean = makePreset(p.name, p.config);
  if (clean.checksum !== p.checksum)
    throw Error('Prüfsumme der Vorlage stimmt nicht.');
  return clean;
}
export function missingModels(
  config: RaceConfig,
  models: readonly RaceChoice[],
) {
  return config.roster.flatMap((p) => {
    const d = p.driver;
    return d.kind === 'neural' &&
      !models.some(
        (m) =>
          m.installed !== false &&
          m.version === d.version &&
          m.genome === d.genome,
      )
      ? [p.name + ' · ' + d.version]
      : [];
  });
}
