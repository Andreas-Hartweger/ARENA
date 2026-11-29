import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import process from 'node:process';
import { setInterval, clearInterval } from 'node:timers';
import { performance } from 'node:perf_hooks';
import { sha, hashJSON, matrixHash } from './manifest.mjs';
import { digest } from '../evolution-runtime.mjs';
import { nodeComputePort } from '../node-compute-port.mjs';
const { readGenome } = await import('../../src/storage/checkpoint.ts');
const { object, decode } = await import('../../src/storage/objects.ts');
const { preflight } = await import('../../src/runtime/runConfig.ts');
const { scenario } = await import('../../src/training/episode.ts');
const { sameAssignment } = await import('../../src/runtime/compute.ts');
const { canonical } = await import('../../src/ai/schema.ts');

const sourceHashes = new Map();
function evaluationSources(race = false) {
  if (!sourceHashes.has(race))
    sourceHashes.set(
      race,
      sha(
        execFileSync('git', [
          'ls-tree',
          '-r',
          'HEAD',
          '--',
          'src/ai',
          'src/physics',
          'src/collision',
          'src/vehicles',
          'src/tracks',
          'src/core',
          'src/input',
          'src/game',
          'src/training',
          ...(race
            ? ['src/racing', 'scripts/research/evaluate-panel.mjs']
            : []),
          'src/runtime/compute.ts',
          'src/runtime/simulationWorker.ts',
          'scripts/episode-worker.mjs',
          'scripts/node-compute-port.mjs',
        ]),
      ),
    );
  return sourceHashes.get(race);
}
export function loadCandidate(directory, experimentId, role = 'champion') {
  if (!/^[\w-]+$/.test(experimentId)) throw Error('Invalid experiment ID');
  const folder = join(directory, 'experiments', experimentId),
    report = JSON.parse(readFileSync(join(folder, 'experiment.json'), 'utf8'));
  if (
    report.schema !== 'arena.experiment.v1' ||
    report.entry?.definition?.experimentId !== experimentId ||
    report.entry.definition.matrixHash !== matrixHash ||
    hashJSON(report.entry.definition) !== report.entry.hash ||
    !/^[\da-f]{40}$/.test(report.runtime?.sha ?? '')
  )
    throw Error('Missing or changed experiment provenance');
  const ref = report.models[role];
  if (!ref || !/^[a-f0-9]{64}\.f64le$/.test(ref.file))
    throw Error('Model unavailable');
  const snapshot = new DatabaseSync(join(directory, 'research.sqlite'), {
    readOnly: true,
  });
  try {
    snapshot.exec('BEGIN');
    const recorded = snapshot.prepare(
      'SELECT hash,data FROM manifests WHERE id=?',
    );
    const entry = recorded.get('experiment:' + experimentId);
    if (
      !entry ||
      hashJSON(JSON.parse(entry.data)) !== entry.hash ||
      entry.hash !== hashJSON(report.entry)
    )
      throw Error('Experiment does not match its committed definition');
    if (report.state === 'reused-historical') {
      const origin = recorded.get('historical-reference');
      if (
        !origin ||
        origin.hash !== hashJSON(report) ||
        report.provenance?.original !== report.runtime.sha
      )
        throw Error('Historical archive has no matching provenance');
    } else {
      const query = snapshot.prepare(
        'SELECT meta,bytes FROM objects WHERE space=? AND id=?',
      );
      const get = (id) => {
        const o = query.get(experimentId, id);
        if (!o) throw Error('Missing model checkpoint');
        return decode({ meta: JSON.parse(o.meta), bytes: o.bytes });
      };
      const index = get('run:' + experimentId);
      if (!index.terminal || index.latest !== report.checkpoint)
        throw Error('Model has no committed terminal checkpoint');
      const cp = get(index.latest);
      const prefix = recorded.get('prefix:' + experimentId);
      if (prefix && hashJSON(JSON.parse(prefix.data)) !== prefix.hash)
        throw Error('Damaged prefix evidence');
      const roles = {
        champion: cp.champion?.genome,
        generationBest: cp.generationBest,
        fastest: cp.lapRecords?.[0]?.genome,
        prefixChampion: prefix ? JSON.parse(prefix.data).champion : null,
      };
      if (
        roles[role] !== ref.id ||
        cp.counters.logicalEpisodes !== report.regularEpisodes ||
        cp.counters.globalGeneration !== report.completed
      )
        throw Error('Model does not belong to the published checkpoint role');
    }
  } finally {
    snapshot.close();
  }
  const bytes = readFileSync(join(folder, ref.file));
  if (sha(bytes) !== ref.sha256 || bytes.length !== ref.size)
    throw Error('Model artifact damaged');
  const draft = report.entry.definition.draft,
    { m } = preflight(draft, digest, 64);
  const genome = readGenome(object('genome', ref.id, bytes), m);
  if (ref.file !== genome.hash + '.f64le')
    throw Error('Model filename differs from fingerprint');
  return { genome, draft, report, experimentId, role };
}
export function loadPanel(directory, name, ledger) {
  const commitments = ledger.readManifest('frozen-panels');
  if (!commitments || !Object.hasOwn(commitments, name))
    throw Error('Unknown validation panel');
  const bytes = readFileSync(join(directory, 'panels', name + '.json')),
    panel = JSON.parse(bytes);
  if (
    sha(bytes) !== commitments[name].sha256 ||
    digest(canonical(panel.cases)) !== commitments[name].contentHash ||
    panel.name !== name
  )
    throw Error('Frozen panel changed');
  return panel;
}
export function standardPanel(multi = false) {
  return {
    name: multi ? 'standard-endurance' : 'standard',
    cases: [
      {
        id: multi ? 'standard-3' : 'standard',
        group: 0,
        effective: hashJSON({
          track: 'academy',
          stationM: -8,
          lateralM: 0,
          headingRad: 0,
          speedMps: 0,
        }),
        scenario: multi ? { task: { laps: 3, maxTicks: 21600 } } : {},
      },
    ],
  };
}
export async function evaluatePanel(
  ledger,
  clock,
  panel,
  candidate,
  workers,
  { traceCases = [], portFactory = nodeComputePort } = {},
) {
  const final = panel.name !== 'development',
    scope = final ? 'validation' : 'research',
    genome = candidate.genome,
    m = genome.model;
  const frozen = ledger.readManifest('final-candidates');
  if (final && !frozen?.candidates?.some((c) => c.genome === genome.hash))
    throw Error('Model has not been frozen for final validation');
  const rows = new Array(panel.cases.length),
    spec = {
      signature: m.signature,
      hidden: m.hidden,
      activation: m.activation,
      weightLimit: m.weightLimit,
      biasLimit: m.biasLimit,
    };
  if (!Number.isSafeInteger(workers) || workers < 1)
    throw Error('Invalid evaluation worker count');
  const pending = [];
  for (const [slot, c] of panel.cases.entries()) {
    clock.pulse();
    const options = { ...candidate.draft.scenarios[0], ...c.scenario };
    const s = scenario(digest, options);
    if (s.modelSignature !== m.signature)
      throw Error('Validation and model signatures differ');
    const tracing = traceCases.includes(c.id);
    const cache =
      'case:' +
      hashJSON([
        scope,
        panel.name,
        c.effective,
        s.key,
        genome.hash,
        process.version,
        evaluationSources(!!s.race),
        tracing,
      ]);
    const existing = ledger.readManifest(cache);
    if (existing) {
      if (
        existing.genome !== genome.hash ||
        existing.effective !== c.effective ||
        existing.id !== c.id ||
        existing.contract !== s.key
      )
        throw Error('Cached assignment differs');
      rows[slot] = existing;
    } else {
      if (!final && frozen)
        throw Error('Development dispatch closed after candidate freeze');
      const trace = tracing
        ? { everyTicks: 12, maxSamples: 1801, dynamics: true }
        : undefined;
      pending.push({ slot, c, options, s, cache, trace });
    }
  }
  let next = 0,
    stopped = false,
    clockError;
  async function lane() {
    let worker, current, reply, fail, ready;
    // A live but silent port must still account real time and release its reservation.
    async function waitForPort(response, timeoutMs) {
      const start = performance.now();
      let timer;
      try {
        const watchdog = new Promise((_, reject) => {
          timer = setInterval(() => {
            try {
              if (clockError) throw clockError;
              try {
                clock.pulse();
              } catch (e) {
                stopped = true;
                clockError = e;
                throw e;
              }
              if (performance.now() - start >= timeoutMs)
                throw Object.assign(Error('Panel worker response timed out'), {
                  transient: true,
                });
            } catch (e) {
              reject(e);
            }
          }, 1000);
        });
        return await Promise.race([response, watchdog]);
      } finally {
        clearInterval(timer);
      }
    }
    function connect() {
      const port = portFactory();
      worker = port;
      ready = new Promise((ok, bad) => {
        reply = ok;
        fail = bad;
      });
      port.listen(
        (event) => {
          if (worker !== port) return;
          if (event.type === 'ready' && !current) {
            if (event.protocolVersion === 1) reply();
            else fail(Error('Incompatible panel worker protocol'));
            return;
          }
          if (!current || !event.key || !sameAssignment(current, event.key))
            return;
          if (event.type === 'result') {
            port.send({ type: 'ack', key: current });
            reply(event.result);
          } else if (event.type === 'fault')
            fail(
              Object.assign(Error(event.message), {
                transient: event.transient,
              }),
            );
        },
        (error) => {
          if (worker === port) fail(Object.assign(error, { transient: true }));
        },
      );
    }
    async function ensureReady() {
      if (worker) return;
      current = undefined;
      for (let connection = 0; connection < 2; connection++) {
        try {
          connect();
          await waitForPort(ready, 60000);
          return;
        } catch (error) {
          worker?.close();
          worker = undefined;
          if (clockError || !error.transient || connection === 1) throw error;
        }
      }
    }
    try {
      while (!stopped && next < pending.length) {
        clock.pulse();
        const { slot, c, options, s, cache, trace } = pending[next++];
        const runId = candidate.experimentId,
          sessionId = ledger.token,
          jobId = randomUUID(),
          field = s.race?.vehicles.length ?? 1,
          max = s.task.maxTicks * field;
        const context = {
          experimentId: runId,
          panel: panel.name,
          caseId: c.id,
          runId,
          sessionId,
          segment: 0,
          generation: 0,
          slot,
          scenario: slot,
          jobId,
          attempt: 0,
        };
        const hold = 'panel-hold:' + jobId;
        const attemptId = (n) => 'panel-attempt:' + cache + ':' + n;
        let first = 0;
        while (
          first < 2 &&
          ledger.readManifest('reservation:' + attemptId(first))
        )
          first++;
        const makeRow = (result) => ({
          id: c.id,
          group: c.group,
          effective: c.effective,
          genome: genome.hash,
          contract: s.key,
          seed: s.seed,
          result,
        });
        if (first === 2) {
          // Both grants are durable. Lost receipts cannot authorize a third observation.
          const row = makeRow({
            ok: false,
            reason: 'infrastructureFault',
            tick: 0,
            ticksUnknown: true,
            transient: false,
            contract: s.key,
            seed: s.seed,
            modelSignature: m.signature,
            message: 'Panel receipts lost after both authorized attempts',
          });
          ledger.transaction(() => {
            ledger.assertLease();
            ledger.manifest(cache, row);
          });
          rows[slot] = row;
          continue;
        }
        ledger.reserve(hold, scope, context, {
          ms: 0,
          ticks: (2 - first) * max,
          episodes: 0,
        });
        try {
          for (let attempt = first; attempt <= 1; attempt++) {
            const id = attemptId(attempt);
            await ensureReady();
            const assignment = {
              protocolVersion: 1,
              runId,
              sessionId,
              segmentId: 0,
              generation: 0,
              slot,
              scenarioIndex: slot,
              jobId,
              attempt,
              workerLease: randomUUID(),
              contractId: s.key,
              modelKey: m.key,
              genomeHash: genome.hash,
              scenarioSeed: s.seed,
            };
            let spent,
              last,
              uncertain = false;
            const parameters = genome.parameters();
            ledger.reserve(
              id,
              scope,
              { ...context, attempt, cache },
              { ms: 0, ticks: max, episodes: 0 },
              hold,
            );
            try {
              current = assignment;
              const result = new Promise((ok, bad) => {
                reply = ok;
                fail = bad;
              });
              worker.send(
                {
                  type: 'assign',
                  rate: 'max',
                  job: {
                    key: current,
                    model: spec,
                    scenario: { ...options, seed: s.seed },
                    parameters,
                    trace,
                  },
                },
                [parameters.buffer],
              );
              last = await waitForPort(
                result,
                Math.max(60000, (1000 * max) / 200),
              );
              if (
                !Number.isSafeInteger(last.tick) ||
                last.tick < 0 ||
                last.tick > s.task.maxTicks
              )
                throw Error('Invalid measured ticks');
              spent =
                last.ok && s.race ? last.race?.vehicleTicks : last.tick * field;
              if (
                !Number.isSafeInteger(spent) ||
                spent < 0 ||
                spent > max ||
                (s.race &&
                  last.ok &&
                  (spent !== max || last.race?.effective !== c.effective))
              )
                throw Error('Invalid measured vehicle work');
            } catch (error) {
              worker?.close();
              worker = undefined;
              uncertain = true;
              spent = max;
              last = {
                ok: false,
                reason: 'infrastructureFault',
                tick: 0,
                ticksUnknown: true,
                transient: error.transient === true,
                contract: s.key,
                seed: s.seed,
                modelSignature: m.signature,
                message: String(error),
              };
            }
            const complete =
              last.ok ||
              !last.transient ||
              last.reason !== 'infrastructureFault' ||
              attempt === 1;
            const value = makeRow(last);
            ledger.transaction(() => {
              ledger.assertLease();
              ledger.closeReservation(
                ledger.token,
                id,
                { ms: 0, ticks: spent, episodes: 0 },
                last.ok ? 'evaluated' : 'measurement-failed',
              );
              ledger.event(
                ledger.token,
                'measurement-attempt',
                scope,
                {
                  ...context,
                  attempt,
                  workerLease: assignment.workerLease,
                  result: last.reason,
                  ticks: uncertain ? null : last.tick,
                  chargedTicks: spent,
                  uncertain,
                  ...(!last.ok ? { failure: last.message } : {}),
                },
                { ms: 0, ticks: 0, episodes: 0 },
                { ms: 0, ticks: 0, episodes: 0 },
              );
              if (complete && !clockError) ledger.manifest(cache, value);
            });
            current = undefined;
            if (complete || clockError) {
              rows[slot] = value;
              break;
            }
          }
        } finally {
          ledger.settle(
            hold,
            { ms: 0, ticks: 0, episodes: 0 },
            'panel-hold-released',
          );
        }
      }
    } catch (error) {
      stopped = true;
      throw error;
    } finally {
      worker?.close();
    }
  }
  const lanes = await Promise.allSettled(
    Array.from({ length: Math.min(workers, pending.length) }, () => lane()),
  );
  const failed = lanes.find((r) => r.status === 'rejected');
  if (clockError) throw clockError;
  if (failed) throw failed.reason;
  return {
    expected: panel.cases.map(({ id, group, effective }) => ({
      id,
      group,
      effective,
    })),
    actual: rows,
  };
}
