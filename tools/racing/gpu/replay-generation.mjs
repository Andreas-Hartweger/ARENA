import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { log } from 'node:console';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { DatabaseSync } from 'node:sqlite';
import { parseArgs } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { GpuInference, gpuSourceHashes } from './inference.mjs';
import { digest, environment } from '../../../scripts/evolution-runtime.mjs';
import { data } from '../../../scripts/racing/campaign.mjs';

const { preflight } = await import('../../../src/runtime/runConfig.ts');
const { decode } = await import('../../../src/storage/objects.ts');
const { readGenome } = await import('../../../src/storage/checkpoint.ts');
const { stepEpisode, evaluate } =
  await import('../../../src/training/episode.ts');
const { observe } = await import('../../../src/ai/perception.ts');
const { wallIndex, obstacle } = await import('../../../src/ai/geometry.ts');
const { registry } = await import('../../../src/ai/schema.ts');
const { DriveWorld } = await import('../../../src/game/world.ts');
const { createVehicle } = await import('../../../src/vehicles/vehicle.ts');

const { values: options } = parseArgs({
  options: {
    run: { type: 'string' },
    generation: { type: 'string' },
    output: { type: 'string' },
    database: { type: 'string', default: join(data, 'research.sqlite') },
    scenario: { type: 'string' },
    ticks: { type: 'string', default: '7200' },
  },
});
function integer(text, minimum, maximum, name) {
  if (!/^\d+$/.test(text ?? '')) throw Error('Invalid ' + name);
  const number = Number(text);
  if (!Number.isSafeInteger(number) || number < minimum || number > maximum)
    throw Error('Out of range: ' + name);
  return number;
}
if (
  !/^R[1-4]-(?:[AB]-)?\d+$/.test(options.run ?? '') ||
  !/^[a-z0-9][a-z0-9-]{0,63}$/.test(options.output ?? '')
) {
  throw Error(
    'Expected --run R1-301 --generation 12 --output NEW-ID [--scenario 0|1] [--ticks N] [--database SNAPSHOT]',
  );
}
const generation = integer(
  options.generation,
  0,
  Number.MAX_SAFE_INTEGER,
  'generation',
);
const ticks = integer(options.ticks, 1, 7200, 'ticks');
const selected =
  options.scenario === undefined
    ? null
    : integer(options.scenario, 0, 1, 'scenario');
const runtime = environment();
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

function publishedPopulation() {
  const db = new DatabaseSync(resolve(options.database), { readOnly: true });
  try {
    db.exec('BEGIN');
    const chunk = db
      .prepare(
        'SELECT checksum,bytes FROM chunks WHERE experiment=? AND generation=?',
      )
      .get(options.run, generation);
    if (!chunk || sha(chunk.bytes) !== chunk.checksum)
      throw Error('Missing or damaged completed generation');
    const archive = gunzipSync(chunk.bytes)
      .toString()
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line))
      .sort((a, b) => a.slot - b.slot);
    function loadObject(id) {
      const row = db
        .prepare('SELECT meta,bytes FROM objects WHERE space=? AND id=?')
        .get(options.run, id);
      if (!row) throw Error('Missing stored object ' + id);
      const meta = JSON.parse(row.meta);
      if (sha(row.bytes) !== meta.checksum)
        throw Error('Object hash differs for ' + id);
      return { meta, bytes: row.bytes };
    }
    const ids = db
      .prepare(
        "SELECT id FROM objects WHERE space=? AND id LIKE 'checkpoint:%'",
      )
      .all(options.run);
    for (const { id } of ids) {
      const cp = decode(loadObject(id));
      if (
        cp.phase !== 'readyToEvaluate' ||
        cp.counters.globalGeneration !== generation ||
        cp.population.length !== 64
      )
        continue;
      if (
        archive.length !== 64 ||
        !archive.every(
          (r, i) =>
            r.slot === i &&
            r.id === cp.population[i].id &&
            r.generation === generation,
        )
      )
        continue;
      const config = preflight(cp.draft, digest, runtime.logicalCpus);
      const matches = archive.every(
        (row) =>
          row.episodes.length === config.scenarios.length &&
          row.episodes.every(
            (e, i) =>
              e.scenario === i &&
              e.contract === config.scenarios[i].key &&
              e.seed === config.scenarios[i].seed,
          ),
      );
      if (!matches) continue;
      const genomes = cp.population.map((member) =>
        readGenome(loadObject(member.genome), config.m),
      );
      if (genomes.some((g, i) => g.hash !== archive[i].hash)) continue;
      return {
        archive,
        genomes,
        scenarios: config.scenarios,
        checkpoint: id,
        chunkSHA256: chunk.checksum,
      };
    }
    throw Error('The matching pre-generation checkpoint is unavailable');
  } finally {
    db.close();
  }
}
function checkReceipt(result, envelope, scenario, index) {
  const {
    contract,
    seed,
    scenario: ordinal,
    attempt,
    ...archivedResult
  } = envelope;
  assert.equal(contract, scenario.key);
  assert.equal(seed, scenario.seed);
  assert.equal(ordinal, index);
  assert(Number.isSafeInteger(attempt) && attempt >= 0);
  // The archive uses JSON numbers and intentionally stores negative zero as zero.
  assert.deepEqual(JSON.parse(JSON.stringify(result)), archivedResult);
  return sha(JSON.stringify(archivedResult));
}

const { archive, genomes, scenarios, checkpoint, chunkSHA256 } =
  publishedPopulation();
const brains = genomes.map((g) => g.brain());
const directory = join(data, 'gpu-verification', options.output);
mkdirSync(join(data, 'gpu-verification'), { recursive: true });
mkdirSync(directory);
function save(name, value) {
  writeFileSync(
    join(directory, name + '.json'),
    JSON.stringify(value, null, 2) + '\n',
    { flag: 'wx' },
  );
}
async function runScenario(gpu, scenario, index) {
  const count = brains.length;
  if (
    !scenario.race ||
    scenario.sensor.hz !== 30 ||
    scenario.decisionHz !== 30 ||
    ticks > scenario.task.maxTicks
  ) {
    throw Error(
      'Expected a 03A race with matched 30 Hz observation and decision cadence',
    );
  }
  // Resolve and check the actual worker envelope before starting a long replay.
  let controlWorldTicks = 0,
    controlVehicleTicks = 0;
  if (ticks === scenario.task.maxTicks) {
    const control = evaluate(scenario, brains[0]);
    const controlHash = checkReceipt(
      control,
      archive[0].episodes[index],
      scenario,
      index,
    );
    controlWorldTicks = control.race.worldTicks;
    controlVehicleTicks = control.race.vehicleTicks;
    save('cpu-control-' + index, {
      contract: scenario.key,
      seed: scenario.seed,
      slot: 0,
      episodeSHA256: controlHash,
      vehicleTicks: control.race.vehicleTicks,
    });
  }
  const cars = new Map(
    scenario.race.vehicles.map((options) => {
      const v = createVehicle(options);
      return [v.id, v];
    }),
  );
  const focal = cars.get(scenario.vehicle.id);
  const walls = wallIndex(scenario.track);
  const channels = registry(scenario.sensor);
  const initial = new DriveWorld(scenario.track, scenario.race.vehicles).frame;
  const frames = Array(count).fill(initial),
    results = [];
  const observations = new Float64Array(count * 248);
  const pending = Array(count).fill(null);
  let decisions = 0,
    dispatches = 0,
    kernelMs = 0,
    openclMs = 0,
    inferenceMs = 0;
  const episodes = brains.map((brain, slot) =>
    stepEpisode(scenario, {
      signature: brain.signature,
      evaluate(actual, trace) {
        assert(!trace && pending[slot], 'Missing live GPU action');
        for (let i = 0; i < 248; i++) {
          if (!Object.is(actual[i], observations[slot * 248 + i]))
            throw Error('The world and GPU received different observations');
        }
        const output = pending[slot];
        pending[slot] = null;
        decisions++;
        return { output, layers: [] };
      },
    }),
  );
  const begin = performance.now();
  for (let tick = 0; tick < ticks; tick++) {
    if (tick % 2 === 0) {
      for (let slot = 0; slot < count; slot++) {
        const frame = frames[slot];
        assert.equal(frame.index, tick);
        const driver = frame.cars.find((car) => car.id === focal.id);
        const others = frame.cars
          .filter((car) => car.id !== focal.id)
          .map((car) => {
            const { lengthM, widthM } = cars.get(car.id).definition;
            return obstacle({
              id: car.id,
              position: car.state.positionM,
              heading: car.state.headingRad,
              velocity: car.state.velocityMps,
              lengthM,
              widthM,
            });
          });
        const reading = observe(
          scenario.track,
          walls,
          others,
          focal,
          driver.state,
          tick,
          scenario.sensor,
          channels,
        );
        observations.set(reading.values, slot * 248);
      }
      const response = await gpu.evaluate(observations);
      kernelMs += response.kernelMs;
      openclMs += response.openclMs;
      inferenceMs += response.elapsedMs;
      dispatches++;
      for (let slot = 0; slot < count; slot++) {
        pending[slot] = Array.from(
          response.output.subarray(slot * 3, (slot + 1) * 3),
        );
        if (ticks < scenario.task.maxTicks) {
          const cpu = brains[slot].evaluate(
            observations.subarray(slot * 248, (slot + 1) * 248),
          );
          assert.deepEqual(
            pending[slot],
            cpu.output,
            'GPU action differs from CPU reference',
          );
        }
      }
    }
    for (const [slot, episode] of episodes.entries()) {
      const step = episode.next();
      if (step.done) {
        assert.equal(
          tick + 1,
          scenario.task.maxTicks,
          JSON.stringify(step.value).slice(0, 320),
        );
        results[slot] = step.value;
      } else frames[slot] = step.value;
    }
    if ((tick + 1) % 600 === 0)
      appendFileSync(
        join(directory, 'progress.ndjson'),
        JSON.stringify({
          utc: new Date().toISOString(),
          scenario: scenario.id,
          tick: tick + 1,
          decisions,
          elapsedMs: performance.now() - begin,
        }) + '\n',
      );
  }
  const elapsedMs = performance.now() - begin;
  assert.equal(decisions, count * Math.ceil(ticks / 2));
  let verifiedEpisodes = 0;
  if (ticks === scenario.task.maxTicks) {
    assert.equal(results.length, count);
    save('episodes-' + index, results);
    for (const [slot, result] of results.entries()) {
      checkReceipt(result, archive[slot].episodes[index], scenario, index);
      verifiedEpisodes++;
    }
  }
  return {
    id: scenario.id,
    contract: scenario.key,
    verifiedEpisodes,
    ticks,
    worldTicks: count * ticks,
    vehicleTicks: count * ticks * initial.cars.length,
    controlWorldTicks,
    controlVehicleTicks,
    totalWorldTicks: count * ticks + controlWorldTicks,
    totalVehicleTicks:
      count * ticks * initial.cars.length + controlVehicleTicks,
    decisions,
    dispatches,
    elapsedMs,
    inferenceMs,
    openclMs,
    kernelMs,
  };
}
const started = new Date().toISOString();
save('start', {
  started,
  runtime,
  runnerSHA256: gpuSourceHashes(import.meta.url),
  run: options.run,
  generation,
  checkpoint,
  chunkSHA256,
  ticks,
  selected,
  genomes: genomes.map((g) => g.hash),
});
const gpu = await GpuInference.open(brains, directory);
try {
  const reports = [];
  for (const [i, scenario] of scenarios.entries()) {
    if (selected !== null && selected !== i) continue;
    const report = await runScenario(gpu, scenario, i);
    save('report-' + i, report);
    reports.push(report);
  }
  save('end', {
    ended: new Date().toISOString(),
    replayVehicleTicks: reports.reduce((sum, row) => sum + row.vehicleTicks, 0),
    controlVehicleTicks: reports.reduce(
      (sum, row) => sum + row.controlVehicleTicks,
      0,
    ),
    totalVehicleTicks: reports.reduce(
      (sum, row) => sum + row.totalVehicleTicks,
      0,
    ),
    reports,
  });
  log(JSON.stringify(reports));
} catch (error) {
  save('failure', { utc: new Date().toISOString(), error: String(error) });
  throw error;
} finally {
  await gpu.close();
}
