import { performance } from 'node:perf_hooks';
import process from 'node:process';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { environment } from '../evolution-runtime.mjs';
import { publicEvidence, matrixHash } from './campaign.mjs';
import { campaign, ResearchLedger } from '../research/ledger.mjs';
import { hashJSON } from '../research/manifest.mjs';
import { publishJSON } from '../research/campaign.mjs';
import { frozenModels } from './models.mjs';
const { DriveWorld } = await import('../../src/game/world.ts');
const { createTrack } = await import('../../src/tracks/track.ts');
const { startGrid } = await import('../../src/tracks/grid.ts');
const { GT_01 } = await import('../../src/vehicles/vehicleDefinition.ts');
const { headingAxes } = await import('../../src/core/math.ts');
const track = createTrack(),
  empty = new Map(),
  runtime = environment();
const smoke = process.argv.includes('--smoke');
if (!smoke && runtime.sourceDiff)
  throw Error('Commit the measured source before benchmarking');
const duration = smoke ? 60 : 5000,
  repeats = smoke ? 1 : 3;
const hardwareNote = process.env.ARENA_BENCH_LOAD;
if (!smoke && !hardwareNote)
  throw Error('Record current competing load before benchmarking');
const zero = { ms: 0, ticks: 0, episodes: 0 };
const ledger = new ResearchLedger(
  ':memory:',
  campaign(
    'technical',
    matrixHash,
    runtime.sha,
    [{ id: 'local', total: zero, training: zero }],
    '03a',
  ),
  'local',
);
ledger.claim();
const starter = [...(await frozenModels(ledger, 'benchmark')).values()].find(
  (v) => v.id === 'S17-42',
);
ledger.release();
ledger.close();
function create(count, kind) {
  const grid = startGrid(track, count, GT_01.lengthM, GT_01.widthM);
  const brains = new Map(),
    options = [];
  for (let i = 0; i < count; i++) {
    let pose = grid[i],
      speed = 0;
    if (kind === 'normal') {
      pose = track.sample((i * track.length) / count + 4);
      speed = 11;
    } else if (kind === 'contact') {
      // Initial gaps are positive. Catch-up or a lateral wall approach creates real contacts.
      pose =
        count === 1
          ? track.sample(0, 11.25)
          : track.sample(35 - i * (GT_01.lengthM + 0.09));
      if (count === 1) pose = { ...pose, heading: pose.heading + Math.PI / 2 };
      speed = count === 1 ? 11 : i % 2 ? 12 : 0;
    }
    const id = 'car-' + String(i).padStart(2, '0'),
      { forward } = headingAxes(pose.heading);
    options.push({
      id,
      startNumber: i,
      initialState: {
        positionM: pose.position,
        headingRad: pose.heading,
        velocityMps: { x: forward.x * speed, y: forward.y * speed },
      },
    });
    brains.set(id, { brain: starter.genome.brain() });
  }
  return new DriveWorld(track, options, true, brains, true, true);
}
function observation(world) {
  return {
    cars: world.frame.cars.map((c) => [
      c.id,
      c.state,
      c.lap,
      c.ai.observation.values,
      c.ai.output,
    ]),
    contacts: world.frame.events,
    travel: world.frame.evaluation,
  };
}
function parity(count, kind) {
  const a = create(count, kind),
    b = create(count, kind),
    frames = [];
  for (let i = 0; i < 64; i++) {
    a.step(empty);
    b.step(empty);
    const h = hashJSON(observation(a));
    if (h !== hashJSON(observation(b))) throw Error('Source replay diverged');
    frames.push(h);
  }
  return hashJSON(frames);
}
const quantile = (sorted, q) =>
  sorted[Math.max(0, Math.ceil(q * sorted.length) - 1)];
function measure(count, kind, ms) {
  let world = create(count, kind);
  const before = process.memoryUsage(),
    cpu = process.cpuUsage(),
    latency = [];
  let ticks = 0,
    decisions = 0,
    contacts = 0,
    resets = 0,
    elapsed;
  const start = performance.now(),
    cycle = kind === 'dense' ? 180 : kind === 'contact' ? 90 : 7200;
  do {
    if (world.frame.index === cycle) {
      world = create(count, kind);
      resets++;
    }
    const t = performance.now(),
      frame = world.step(empty);
    latency.push(performance.now() - t);
    decisions += frame.cars.filter(
      (c) => c.ai.decisionTick === frame.index - 1,
    ).length;
    contacts += frame.events.length;
    ticks++;
    elapsed = performance.now() - start;
  } while (elapsed < ms);
  latency.sort((a, b) => a - b);
  return {
    elapsedMs: elapsed,
    worldTicks: ticks,
    vehicleTicks: ticks * count,
    inferences: decisions,
    contactEvents: contacts,
    resets,
    worldPerS: (ticks * 1000) / elapsed,
    vehiclePerS: (ticks * count * 1000) / elapsed,
    inferencesPerS: (decisions * 1000) / elapsed,
    simRealRatio: ticks / 60 / (elapsed / 1000),
    medianTickMs: quantile(latency, 0.5),
    p95TickMs: quantile(latency, 0.95),
    before,
    after: process.memoryUsage(),
    cpu: process.cpuUsage(cpu),
  };
}
const rows = [],
  startUtc = new Date().toISOString();
for (const field of [1, 2, 4, 8, 16])
  for (const kind of ['normal', 'dense', 'contact']) {
    const warmup = measure(field, kind, smoke ? 20 : 500);
    const exact = parity(field, kind),
      trials = [];
    for (let repeat = 0; repeat < repeats; repeat++)
      trials.push(measure(field, kind, duration));
    if (!smoke && kind === 'contact' && trials.some((t) => !t.contactEvents))
      throw Error('Missing actual contacts');
    const rates = trials.map((t) => t.vehiclePerS).sort((a, b) => a - b);
    rows.push({
      field,
      kind,
      warmup,
      parityFirst64Ticks: exact,
      trials,
      minVehiclePerS: rates[0],
      medianVehiclePerS: quantile(rates, 0.5),
      maxVehiclePerS: rates.at(-1),
    });
    process.stdout.write(
      field +
        ' ' +
        kind +
        ' ' +
        Math.round(quantile(rates, 0.5)) +
        ' vehicle ticks/s, ' +
        trials.reduce((n, t) => n + t.contactEvents, 0) +
        ' contacts\n',
    );
  }
if (!smoke) {
  let power = 'unavailable';
  try {
    power = execFileSync('powercfg', ['/getactivescheme'], {
      encoding: 'utf8',
    }).trim();
  } catch {
    /* Non-Windows host. */
  }
  publishJSON(
    join(publicEvidence, 'core-benchmark-' + runtime.sha.slice(0, 8) + '.json'),
    {
      schema: 'arena.race.benchmark.v1',
      runtime: { ...runtime, power, backgroundLoad: hardwareNote },
      started: startUtc,
      ended: new Date().toISOString(),
      genome: starter.hash,
      track: 'academy.v1',
      engine: 'arena.race.world.v1',
      physicsHz: 60,
      sensorHz: 30,
      decisionHz: 30,
      workers: 1,
      renderer: null,
      persistence: null,
      viewport: null,
      seed: null,
      caseGeneration: 'explicit physical starts; all driver weights fixed',
      measurementMs: duration,
      repeats,
      rows,
    },
  );
}
