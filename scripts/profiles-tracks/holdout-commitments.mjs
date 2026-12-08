import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import process from 'node:process';
import { environment } from '../evolution-runtime.mjs';
import { hashJSON, sha } from '../research/manifest.mjs';
import { publishJSON } from '../research/campaign.mjs';

const { strictJson } = await import('../../src/storage/archive.ts');
const { createTrack } = await import('../../src/tracks/track.ts');
const { geometryFingerprint } = await import('../../src/tracks/registry.ts');
const { tangentFillets } = await import('../../src/tracks/fillets.ts');
const { startGrid } = await import('../../src/tracks/grid.ts');
const { DriveWorld } = await import('../../src/game/world.ts');
const { paceCommand } = await import('../../src/racing/scenario.ts');
const { measure, wallIndex } = await import('../../src/ai/geometry.ts');

const [first, second, destination] = process.argv.slice(2);
assert(
  first &&
    second &&
    destination &&
    [first, second, destination].every(isAbsolute),
);
const runtime = environment();
assert.equal(
  runtime.sourceDiff,
  '',
  'Run the independent proof from a clean checkout.',
);

function witness(file, role) {
  const raw = readFileSync(file);
  const source = strictJson(raw);
  assert(source.schema === 'arena.holdout-source.v1' && source.role === role);
  assert(
    Array.isArray(source.corners) &&
      source.corners.length >= 5 &&
      source.corners.length <= 24,
  );
  assert(
    source.corners.every(
      (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite),
    ),
  );
  assert(source.corridor && source.gateFractions && source.sectorFractions);
  const route = role.toLowerCase() + '.forward.v1';
  const geometry = createTrack({
    schema: 1,
    id: role.toLowerCase(),
    name: role,
    ...tangentFillets(source.corners),
    width: 12,
    runoff: 8,
    barrierThickness: 0.3,
    startDistance: source.startDistance,
    gateCount: source.gateFractions.length,
    corridor: source.corridor,
    gateFractions: source.gateFractions,
    sectorFractions: source.sectorFractions,
    grid: { behind: 8, columnGap: 4, rowGap: 10, stagger: 5 },
    colors: { grass: 0, asphalt: 0, curb: 0 },
  });
  assert(
    geometry.length >= 500 && geometry.length <= 900,
    'Private geometry must be 500–900 m.',
  );
  const index = wallIndex(geometry);
  for (let i = 0; i < 32; i++) {
    const { position, normal } = geometry.sample((i * geometry.length) / 32);
    const ray = { origin: position, direction: normal, range: 40 };
    assert.deepEqual(
      measure(geometry, index, ray, []),
      measure(geometry, index, ray, [], true),
    );
  }
  assert.equal(startGrid(geometry, 8, 4.5, 1.95).length, 8);
  const spawn = startGrid(geometry, 1, 4.5, 1.95)[0];
  const world = new DriveWorld(
    geometry,
    [
      {
        id: 'fixture',
        startNumber: 1,
        initialState: { positionM: spawn.position, headingRad: spawn.heading },
      },
    ],
    false,
    undefined,
    true,
    true,
  );
  let contacts = 0;
  const pace = {
    kind: 'pace-v1',
    speedMps: 8,
    delayTicks: 0,
    brakeTick: 0,
    brakeDuration: 0,
  };
  for (let tick = 0; tick < 180 * 60 && !world.frame.cars[0].lap.laps; tick++) {
    const frame = world.step(
      new Map([
        ['fixture', paceCommand(geometry, world.frame.cars[0], pace, tick)],
      ]),
    );
    contacts += frame.events.length;
  }
  assert.equal(world.frame.cars[0].lap.laps, 1);
  assert.equal(contacts, 0);
  const pieces = geometry.def.pieces.map((p) =>
    p.kind === 'line'
      ? ['line', Math.round(p.length * 1000)]
      : [
          'arc',
          Math.round(p.radius * 1000),
          Math.round(Math.abs(p.turnRad) * 1e6),
        ],
  );
  const variants = [pieces, [...pieces].reverse()].flatMap((side) =>
    side.map((_, i) => JSON.stringify([...side.slice(i), ...side.slice(0, i)])),
  );
  return {
    structure: hashJSON(variants.sort()[0]),
    report: {
      role,
      sha256: sha(raw),
      geometryHash: geometryFingerprint(
        geometry,
        route,
        'arena.filleted-corridor.v1',
      ),
      lengthBand: true,
      grid: 8,
      sensorOracleSamples: 32,
      validTechnicalLaps: 1,
      contacts,
    },
  };
}

const h1 = witness(first, 'H1');
const h2 = witness(second, 'H2');
assert.notEqual(
  h1.structure,
  h2.structure,
  'Two independently designed layouts are required.',
);
publishJSON(destination, {
  schema: 'arena.holdout-commitments.v1',
  source: runtime.sha,
  checkedUtc: new Date().toISOString(),
  tracks: [h1.report, h2.report],
  layoutsDistinct: true,
});
