import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { defaultDraft, preflight } from '../../src/runtime/runConfig';
import { fingerprint } from '../../src/runtime/fingerprint';
import { raceContracts, type RaceConfig } from '../../src/racing/contracts';
import { prepareRaceConfig } from '../../src/racing/config';

const reference = JSON.parse(
  readFileSync(
    'docs/first-evolution/evidence/reference-release/run.json',
    'utf8',
  ),
);
it('loads the archived D10/D11 reference via the D12 v1 preflight with its historical D08/D09 signature', () => {
  const draft = defaultDraft();
  draft.options = reference.config;
  draft.scenarios = [{ seed: reference.scenarioSeed }];
  const { m, c, scenarios } = preflight(draft, fingerprint, 16);
  expect(scenarios[0].key).toBe(reference.scenario);
  expect(fingerprint(m.key)).toBe(reference.model);
  expect(c).toEqual(reference.config);
  expect(JSON.parse(m.signature)).toMatchObject({
    schema: 'arena.observation.standard.v1',
    controller: 'arena.target.v1',
    decisionHz: 30,
  });
  expect(() =>
    preflight({ ...draft, version: 2 as 1 }, fingerprint, 16),
  ).toThrow();
});

export const solo = (): RaceConfig => ({
  contracts: raceContracts,
  seed: 42,
  mode: 'practice',
  objective: { kind: 'open' },
  rules: 'casual',
  interaction: 'physical',
  execution: 'live',
  roster: [
    {
      id: 'p',
      slot: 0,
      driver: { kind: 'human' },
      name: 'Driver',
      color: '#0000ff',
      number: 1,
    },
  ],
});
it('binds the sporting setup, owns its immutable copy and rejects unknown versions', () => {
  const src = solo(),
    original = prepareRaceConfig(src);
  const recolored = {
    ...src,
    roster: src.roster.map((p) => ({ ...p, color: '#00ff00', name: 'Other' })),
  };
  expect(prepareRaceConfig(recolored).digest).toBe(original.digest);
  expect(prepareRaceConfig({ ...src, seed: 41 }).digest).not.toBe(
    original.digest,
  );
  expect(
    prepareRaceConfig({ ...src, interaction: 'isolated' }).digest,
  ).not.toBe(original.digest);
  expect(Object.isFrozen(original.config.roster[0].driver)).toBe(true);
  expect(Object.isFrozen(src.roster[0])).toBe(false);
  expect(() =>
    prepareRaceConfig({
      ...src,
      contracts: {
        ...raceContracts,
        route: 'unknown',
      } as unknown as typeof raceContracts,
    }),
  ).toThrow(/contract/);
});
