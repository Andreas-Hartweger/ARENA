import { canonical } from '../ai/schema';
import { freezeTree } from '../physics/vehicleTick';
import { fingerprint } from '../runtime/fingerprint';
import { bounded } from '../training/fitness';
import {
  raceContracts,
  type RaceConfig,
  type RaceContracts,
} from './contracts';
import { getPublicTrack } from '../tracks/registry';

function fields(value: object, keys: string[]) {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== keys.length ||
    !keys.every((k) => Object.hasOwn(value, k))
  )
    throw Error('Unknown or missing race configuration field');
}

export function contractsForTrack(
  version: string,
  route: string,
): RaceContracts {
  const track = getPublicTrack(version, route);
  if (version === raceContracts.track) return raceContracts;
  return Object.freeze({
    ...raceContracts,
    schema: 'arena.race.config.v2',
    track: version,
    route,
    geometryHash: track.geometryHash,
  });
}
export function prepareRaceConfig(source: RaceConfig) {
  const config = structuredClone(source);
  fields(config, [
    'contracts',
    'seed',
    'mode',
    'roster',
    'objective',
    'interaction',
    'rules',
    'execution',
    ...(Object.hasOwn(config, 'practiceStart') ? ['practiceStart'] : []),
  ]);
  const expected = contractsForTrack(
    config.contracts?.track,
    config.contracts?.route,
  );
  if (canonical(config.contracts) !== canonical(expected))
    throw Error('Unsupported race contract');
  bounded(config.seed, 0, 0xffffffff, 'race seed', true);
  if (
    !['physical', 'isolated'].includes(config.interaction) ||
    !['standard', 'casual'].includes(config.rules) ||
    !['live', 'accelerated', 'headless'].includes(config.execution) ||
    ![
      'free',
      'practice',
      'singleTrial',
      'continuousTrial',
      'playerRace',
      'aiRace',
      'custom',
    ].includes(config.mode)
  )
    throw Error('Unsupported race setting');
  const objective = config.objective;
  fields(
    objective,
    objective.kind === 'laps'
      ? ['kind', 'laps']
      : objective.kind === 'timed'
        ? ['kind', 'minutes']
        : ['kind'],
  );
  switch (objective.kind) {
    case 'laps':
      bounded(objective.laps, 1, 100, 'race laps', true);
      break;
    case 'timed':
      bounded(objective.minutes, 1, 60, 'race minutes', true);
      break;
    case 'open':
      break;
    default:
      throw Error('Unknown objective');
  }
  const roster = config.roster;
  bounded(roster.length, 1, 16, 'race field', true);
  if (
    new Set(roster.map((p) => p.id)).size !== roster.length ||
    new Set(roster.map((p) => p.slot)).size !== roster.length
  )
    throw Error('Duplicate driver or grid slot');
  for (const p of roster) {
    fields(p, ['id', 'name', 'color', 'number', 'slot', 'driver']);
    fields(
      p.driver,
      p.driver.kind === 'neural'
        ? ['kind', 'version', 'genome']
        : p.driver.kind === 'fixture'
          ? ['kind', 'fixture']
          : ['kind'],
    );
    bounded(p.slot, 0, roster.length - 1, 'grid slot', true);
    if (
      typeof p.id !== 'string' ||
      !/^[a-zA-Z0-9_-]{1,64}$/.test(p.id) ||
      p.id.startsWith('wall-') ||
      typeof p.name !== 'string' ||
      p.name.length > 64 ||
      !p.name?.trim() ||
      !/^#[a-f0-9]{6}$/i.test(p.color) ||
      !Number.isSafeInteger(p.number) ||
      p.number < 0
    )
      throw Error('Invalid participant');
    switch (p.driver.kind) {
      case 'human':
        break;
      case 'neural':
        if (
          !/^version:[A-Za-z0-9_.:-]{1,160}$/.test(p.driver.version) ||
          !/^[a-f0-9]{64}$/.test(p.driver.genome)
        )
          throw Error('Invalid model reference');
        break;
      case 'fixture':
        if (!p.driver.fixture?.trim()) throw Error('Invalid fixture reference');
        break;
      default:
        throw Error('Unknown driver');
    }
  }
  if (
    Object.hasOwn(config, 'practiceStart') &&
    (config.mode !== 'practice' ||
      !['rolling', 'parked'].includes(config.practiceStart!) ||
      (config.practiceStart === 'parked' &&
        (roster.length !== 2 ||
          roster.filter(
            (p) =>
              p.driver.kind === 'fixture' &&
              p.driver.fixture === 'arena.fixture.parked.v1' &&
              p.slot === 0,
          ).length !== 1)))
  )
    throw Error('Invalid practice scenario');
  const human = roster.filter((p) => p.driver.kind === 'human').length;
  if (
    human > 1 ||
    (human > 0 && config.execution !== 'live') ||
    (config.mode === 'free' &&
      (human !== 1 || roster.length !== 1 || objective.kind !== 'open')) ||
    (config.mode === 'playerRace' && (human !== 1 || roster.length < 2)) ||
    (config.mode === 'aiRace' && (human !== 0 || roster.length < 2)) ||
    (['singleTrial', 'continuousTrial'].includes(config.mode) &&
      roster.length !== 1) ||
    (config.mode === 'singleTrial' &&
      (objective.kind !== 'laps' || objective.laps !== 1)) ||
    (config.mode === 'continuousTrial' && objective.kind !== 'open') ||
    (['aiRace', 'playerRace', 'custom'].includes(config.mode) &&
      objective.kind === 'open')
  )
    throw Error('Incompatible mode, controllers or objective');
  // Only the effective sporting setup enters replay identity.
  const digest = fingerprint(
    canonical({
      contracts: config.contracts,
      mode: config.mode,
      seed: config.seed,
      ...(config.practiceStart ? { practiceStart: config.practiceStart } : {}),
      objective,
      rules: config.rules,
      interaction: config.interaction,
      roster: roster
        .map(({ id, slot, driver }) => ({ id, slot, driver }))
        .sort((a, b) => a.slot - b.slot),
    }),
  );
  return freezeTree({ config, digest });
}
