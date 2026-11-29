import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { performance } from 'node:perf_hooks';
import { Buffer } from 'node:buffer';
import process from 'node:process';
import { setInterval, clearInterval } from 'node:timers';
import { nodeComputePort } from '../node-compute-port.mjs';
import { NodeStore } from './store.mjs';
import { hashJSON, sha } from './manifest.mjs';
const { TrainingController } = await import('../../src/runtime/controller.ts');
const { readVersion } = await import('../../src/storage/library.ts');
const { decode } = await import('../../src/storage/objects.ts');

const units = (ticks = 0, episodes = 0) => ({ ms: 0, ticks, episodes });
const idOf = (key) =>
  [
    key.sessionId,
    key.segmentId,
    key.generation,
    key.slot,
    key.scenarioIndex,
  ].join(':');

export async function runExperiment(
  ledger,
  entry,
  clock,
  {
    hardware,
    regular = true,
    portFactory = nodeComputePort,
    signalTimeoutMs = 60000,
    onState,
    control,
  } = {},
) {
  if (hashJSON(entry.definition) !== entry.hash)
    throw Error('Invalid experiment hash');
  const def = entry.definition,
    exp = def.experimentId,
    draft = def.draft,
    scope = 'research';
  const db = ledger.db,
    store = new NodeStore(ledger, exp);
  if (
    regular &&
    ledger.machine.experiments &&
    !ledger.machine.experiments.includes(exp)
  )
    throw Error('Experiment outside static machine assignment');
  db.exec(
    `CREATE TABLE IF NOT EXISTS chunks (experiment TEXT NOT NULL,segment INTEGER NOT NULL,generation INTEGER NOT NULL,checksum TEXT NOT NULL,bytes BLOB NOT NULL,summary TEXT NOT NULL,checkpoint TEXT NOT NULL,PRIMARY KEY(experiment,segment,generation));`,
  );
  ledger.transaction(() => {
    ledger.assertLease();
    ledger.manifest('experiment:' + exp, entry);
    const started = 'start:' + exp;
    if (!ledger.readManifest(started))
      ledger.manifest(started, {
        utc: new Date().toISOString(),
        machine: ledger.machine.id,
        runtime: process.version,
      });
    const files = execFileSync(
      'git',
      [
        'ls-tree',
        '-r',
        'HEAD',
        '--',
        'src/ai',
        'src/core',
        'src/vehicles',
        'src/tracks',
        'src/collision',
        'src/input',
        'src/game',
        'src/physics',
        'src/training',
        ...(ledger.definition.contract === '03a' ? ['src/racing'] : []),
        'src/runtime/controller.ts',
        'src/runtime/workerPool.ts',
        'src/runtime/simulationWorker.ts',
        'src/runtime/compute.ts',
        'src/runtime/runConfig.ts',
        'src/storage/checkpoint.ts',
        'scripts/episode-worker.mjs',
        'scripts/research/coordinator.mjs',
      ],
      { encoding: 'utf8' },
    );
    ledger.manifest('engine:' + exp, {
      node: process.version,
      sources: hashJSON(files),
    });
  });
  const runId =
    def.masterSeed === 42 && exp === 'B-evolution-42' ? 'reference' : exp;
  const index = store.get('run:' + runId);
  if (index && decode(index).terminal) {
    const cp = decode(store.get(decode(index).latest));
    return {
      phase: cp.reason === 'budget' ? 'Completed' : 'Cancelled',
      reused: true,
      index: decode(index),
    };
  }
  const racing = ledger.definition.contract === '03a';
  const reservations = new Map(),
    attempts = new Map(),
    pending = new Map();
  const generationId = (key) =>
    [key.sessionId, key.segmentId, key.generation].join(':');
  let generationStart = performance.now(),
    generationCPU = process.cpuUsage();
  const portWatches = new Set();
  const port = () => {
    const worker = portFactory();
    let active,
      lastSignal = performance.now(),
      handshake = true,
      paused = false,
      signalFault;
    const checkSignal = () => {
      if (
        (handshake || (active && !paused)) &&
        performance.now() - lastSignal >= signalTimeoutMs
      ) {
        signalFault(
          Error(
            handshake
              ? 'Research worker handshake timed out'
              : 'Research worker heartbeat timed out',
          ),
        );
      }
    };
    function closeAttempt(ticks, state) {
      if (!active) return;
      const { key, limit } = active,
        item = attempts.get(idOf(key));
      if (!Number.isSafeInteger(ticks) || ticks < 0 || ticks > limit)
        throw Error('Invalid tick receipt');
      item.spent += ticks;
      item.receipts.push({
        slot: key.slot,
        scenario: key.scenarioIndex,
        attempt: key.attempt,
        jobId: key.jobId,
        lease: key.workerLease,
        ticks,
        state,
        elapsedMs: performance.now() - active.start,
      });
      active = undefined;
      if (state !== 'result' || key.attempt > 0)
        ledger.transaction(() => {
          ledger.assertLease();
          ledger.event(
            ledger.token,
            'attempt-' + state,
            scope,
            {
              experimentId: exp,
              runId: key.runId,
              sessionId: key.sessionId,
              segment: key.segmentId,
              generation: key.generation,
              ...item.receipts.at(-1),
            },
            units(),
            units(),
          );
        });
      if (state === 'lost' && key.attempt === 0) return;
      ledger.settle(
        item.id,
        units(item.spent, racing && regular ? item.receipts.length : 0),
        state,
      );
      attempts.delete(idOf(key));
      pending.get(generationId(key)).push(...item.receipts);
    }
    return {
      send(message, transfers) {
        if (message.type === 'assign') {
          clock.pulse();
          ledger.assertLease();
          const { job } = message,
            k = job.key,
            gid = generationId(k),
            jid = idOf(k);
          if (k.runId !== runId || active)
            throw Error('Unexpected research assignment');
          const context = {
            experimentId: exp,
            runId,
            sessionId: k.sessionId,
            segment: k.segmentId,
            generation: k.generation,
          };
          if (!reservations.has(gid)) {
            const id = 'generation:' + gid;
            const activeDraft = controller.draft;
            const episodeCount =
              activeDraft.options.n * activeDraft.scenarios.length;
            const vehicleTicks = racing
              ? activeDraft.options.n *
                activeDraft.scenarios.reduce(
                  (sum, scenario) =>
                    sum +
                    (scenario.race?.starts.length ?? 1) *
                      (scenario.task?.maxTicks ?? 7200),
                  0,
                )
              : 0;
            ledger.reserve(
              id,
              scope,
              context,
              units(
                2 * vehicleTicks,
                regular ? episodeCount * (racing ? 2 : 1) : 0,
              ),
            );
            reservations.set(gid, id);
            pending.set(gid, []);
            generationStart = performance.now();
            generationCPU = process.cpuUsage();
          }
          const field = job.scenario.race?.starts.length ?? 1;
          const limit = (job.scenario.task?.maxTicks ?? 7200) * field;
          if (k.attempt === 0) {
            const id = 'job:' + jid;
            ledger.reserve(
              id,
              scope,
              {
                ...context,
                slot: k.slot,
                scenario: k.scenarioIndex,
                contract: k.contractId,
                genome: k.genomeHash,
                seed: k.scenarioSeed,
                jobId: k.jobId,
                attempt: 0,
                lease: k.workerLease,
              },
              units(2 * limit, racing && regular ? 2 : 0),
              racing ? reservations.get(gid) : undefined,
            );
            attempts.set(jid, { id, spent: 0, receipts: [] });
          } else if (
            !attempts.has(jid) ||
            attempts.get(jid).receipts.length !== 1
          )
            throw Error('Retry without durable reservation');
          lastSignal = performance.now();
          active = { key: k, limit, field, start: lastSignal };
        }
        if (message.type === 'resume') {
          paused = false;
          lastSignal = performance.now();
        }
        worker.send(message, transfers);
      },
      listen(event, fault) {
        signalFault = fault;
        portWatches.add(checkSignal);
        worker.listen((msg) => {
          try {
            if (msg.type === 'ready') handshake = false;
            if (
              active &&
              msg.key?.sessionId === active.key.sessionId &&
              msg.key.workerLease === active.key.workerLease
            ) {
              lastSignal = performance.now();
              if (msg.type === 'paused') paused = true;
              if (
                msg.type === 'fault' ||
                (msg.type === 'result' && !msg.result.ok)
              ) {
                const k = msg.key;
                ledger.transaction(() => {
                  ledger.assertLease();
                  ledger.manifest('failed:' + idOf(k) + ':' + k.attempt, {
                    experimentId: exp,
                    runId: k.runId,
                    sessionId: k.sessionId,
                    segment: k.segmentId,
                    generation: k.generation,
                    slot: k.slot,
                    scenario: k.scenarioIndex,
                    jobId: k.jobId,
                    attempt: k.attempt,
                    lease: k.workerLease,
                    genome: k.genomeHash,
                    contract: k.contractId,
                    seed: k.scenarioSeed,
                    failure:
                      msg.type === 'result'
                        ? msg.result
                        : { message: msg.message, transient: msg.transient },
                  });
                });
              }
              if (msg.type === 'result') {
                const transient = !msg.result.ok && msg.result.transient;
                const ticks =
                  msg.result.race?.vehicleTicks ??
                  msg.result.tick * active.field;
                closeAttempt(ticks, transient ? 'lost' : 'result');
              } else if (msg.type === 'cancelled')
                closeAttempt(msg.tick * active.field, 'cancelled');
              else if (msg.type === 'fault')
                closeAttempt(
                  active.limit,
                  msg.transient ? 'lost' : 'fault-uncertain',
                );
            }
            event(msg);
          } catch (error) {
            fault(error);
          }
        }, fault);
      },
      close() {
        portWatches.delete(checkSignal);
        try {
          if (active) closeAttempt(active.limit, 'lost');
        } finally {
          worker.close();
        }
      },
    };
  };
  if (def.phase === 'Baseline')
    store.prepareObjects = (values) =>
      values.map((o) => {
        if (o.meta.kind !== 'checkpoint') return o;
        const cp = decode(o);
        if (cp.counters.logicalEpisodes !== 8192 || !cp.champion) return o;
        ledger.manifest('prefix:' + exp, {
          checkpoint: cp.id,
          champion: cp.champion.genome,
          logicalEpisodes: 8192,
        });
        return { ...o, meta: { ...o.meta, protected: true, root: true } };
      });
  store.onCommit = (objects) => {
    const boundaries = objects
      .filter((o) => o.meta.kind === 'checkpoint')
      .map((o) => decode(o));
    for (const obj of objects.filter((o) => o.meta.kind === 'history')) {
      const cp = boundaries.find((c) => c.history.at(-1) === obj.meta.id);
      if (!cp) throw Error('Generation without matching checkpoint');
      const s = decode(obj),
        generation = cp.counters.globalGeneration - 1;
      const pair = [...reservations].find(([gid]) =>
        gid.endsWith(':' + cp.counters.segment + ':' + s.generation),
      );
      if (!pair) throw Error('Generation without budget reservation');
      const [gid, rid] = pair,
        { records, ...stats } = s,
        receipts = pending.get(gid);
      const count = records.reduce((n, r) => n + r.episodes.length, 0);
      if (
        count !== cp.draft.options.n * cp.draft.scenarios.length ||
        receipts.filter((r) => r.state === 'result').length !== count
      )
        throw Error('Partial generation');
      const raw = Buffer.from(
        records
          .map((r) =>
            JSON.stringify({
              generation,
              ...r,
              attempts: receipts.filter((t) => t.slot === r.slot),
            }),
          )
          .join('\n') + '\n',
      );
      const bytes = gzipSync(raw, { level: 1 }),
        durationMs = performance.now() - generationStart;
      const summary = {
        ...stats,
        generation,
        checkpoint: cp.id,
        regularEpisodes: regular ? count : 0,
        evaluations: count,
        durationMs,
        cpu: process.cpuUsage(generationCPU),
        memory: process.memoryUsage(),
        actualOrConservativelyChargedTicks: receipts.reduce(
          (n, r) => n + r.ticks,
          0,
        ),
        attempts: receipts.length,
      };
      db.prepare('INSERT INTO chunks VALUES (?,?,?,?,?,?,?)').run(
        exp,
        cp.counters.segment,
        generation,
        sha(bytes),
        bytes,
        JSON.stringify(summary),
        cp.id,
      );
      ledger.closeReservation(
        ledger.token,
        rid,
        units(0, regular && !racing ? count : 0),
        'generation-committed',
      );
      // Clear only after COMMIT succeeds, so a storage fault can retry the same boundary.
      store.afterCommit = () => {
        reservations.delete(gid);
        pending.delete(gid);
      };
    }
  };
  const runtime = 'node:' + process.version,
    controller = new TrainingController(store, port, runtime, hardware);
  let finish;
  const done = new Promise((resolve) => {
    finish = resolve;
  });
  controller.changed = (state) => {
    onState?.(state, controller);
    if (
      ['Completed', 'Cancelled', 'Faulted', 'Recoverable'].includes(state.phase)
    )
      finish(state);
  };
  const watch = setInterval(() => {
    try {
      clock.pulse();
      for (const check of [...portWatches]) check();
    } catch (error) {
      finish({ phase: 'Faulted', error: String(error) });
    }
  }, 1000);
  try {
    if (index) {
      const cp = decode(index);
      await controller.recover(cp.latest);
      await controller.resume();
    } else
      await controller.start(
        draft,
        draft.sourceVersion
          ? (await readVersion(store, draft.sourceVersion)).genome
          : undefined,
        undefined,
        runId,
      );
    await control?.(controller);
    const state = await done;
    if (
      state.phase === 'Recoverable' ||
      (state.phase === 'Faulted' && controller.snapshot.phase === 'Running')
    )
      await controller.serialize(() =>
        controller.detach(state.error ?? 'budget or storage fault'),
      );
    return state;
  } finally {
    clearInterval(watch);
    for (const item of attempts.values())
      ledger.settle(
        item.id,
        units(item.spent, racing && regular ? item.receipts.length : 0),
        'discarded-attempt',
      );
    for (const rid of reservations.values())
      ledger.settle(rid, units(), 'discarded-generation');
  }
}
