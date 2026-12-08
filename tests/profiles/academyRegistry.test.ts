import { expect, it } from 'vitest';
import { createTrack } from '../../src/tracks/track';
import { getPublicTrack } from '../../src/tracks/registry';
import { scenario } from '../../src/training/episode';
import { createRaceWorld } from '../../src/racing/roster';
import { defaultSetup, modeConfig } from '../../src/racing/modes';
import { fingerprint } from '../../src/runtime/fingerprint';

it('serves the historical Academy geometry without introducing another race or training geometry', () => {
  const historical = createTrack();
  const entry = getPublicTrack();
  expect(entry.geometry.length).toBe(historical.length);
  expect(entry.geometry.length).toBeCloseTo(659.91148575, 8);
  expect(entry.geometry.gates).toEqual(historical.gates);
  expect(entry.geometry.barriers).toEqual(historical.barriers);
  for (let i = -10; i < 250; i++) {
    const s = i * 4.25;
    expect(entry.geometry.sample(s, 2)).toEqual(historical.sample(s, 2));
  }
  const solo = scenario(fingerprint);
  const legacySolo = scenario(fingerprint, { track: historical.def });
  expect(solo.track).toBe(entry.geometry);
  expect(solo.key).toBe(legacySolo.key);
  expect(
    createRaceWorld(modeConfig(defaultSetup('free'), [], new Set(), 8)).track,
  ).toBe(entry.geometry);
  expect(() => getPublicTrack('h1.v1', 'h1.forward.v1')).toThrow();
});

it.each(['h1', 'h2', 'H1.v1'])('keeps %s out of general evaluation', (id) => {
  expect(() =>
    scenario(fingerprint, { track: { ...createTrack().def, id } }),
  ).toThrow(/holdout/);
});
