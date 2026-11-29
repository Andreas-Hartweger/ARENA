import process from 'node:process';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { environment, digest } from '../evolution-runtime.mjs';
import { ActiveTime, publishJSON } from '../research/campaign.mjs';
import { exportExperiment, spaceCheck } from '../research/evidence.mjs';
import { evaluatePanel } from '../research/evaluate-panel.mjs';
import { runExperiment } from '../research/coordinator.mjs';
import { hashJSON, sha } from '../research/manifest.mjs';
import { raceExperiment } from './experiment.mjs';
import { primaryArms, declarePlan } from './campaign-plan.mjs';
import { frozenModels } from './models.mjs';
import { expandCase } from './panels.mjs';
import { data, publicEvidence, openRaceCampaign } from './campaign.mjs';

const { racePerformance, rankRaceDevelopment } =
  await import('../../src/racing/capability.ts');
const { preflight } = await import('../../src/runtime/runConfig.ts');
const { readGenome } = await import('../../src/storage/checkpoint.ts');
const { decode } = await import('../../src/storage/objects.ts');
const { validatePromotionReview } =
  await import('../../src/storage/capabilities.ts');
const { releaseCatalog } = await import('../../src/storage/releaseCatalog.ts');
function soloEvidence(genome) {
  const entry = releaseCatalog.Starter;
  if (
    !entry ||
    genome.hash !== entry.freeze.genome ||
    genome.model.key !== entry.freeze.modelKey
  )
    return { status: 'fresh-independent-D14-required', genome: genome.hash };
  const bytes = readFileSync(fileURLToPath(entry.evidenceUrl));
  if (sha(bytes) !== entry.evidenceSHA256)
    throw Error('Historical D14 evidence changed');
  const validationHash = validatePromotionReview(
    'Starter',
    entry.freeze,
    JSON.parse(bytes),
    entry.review,
  );
  return {
    status: 'passed',
    version: entry.freeze.version,
    genome: genome.hash,
    validationHash,
    source: entry.review.implementationSHA,
  };
}
const runtime = environment(),
  hardware = availableParallelism();
if (runtime.sourceDiff)
  throw Error('Commit the campaign source before dispatch');
const final = process.argv.includes('--final');
const ledger = openRaceCampaign({
  recover: process.argv.includes('--recover'),
});
let clock;
const stamp = performance.now();
function keep(id, value) {
  ledger.transaction(() => {
    ledger.assertLease();
    ledger.manifest(id, value);
  });
  return value;
}
function log(row) {
  process.stdout.write(
    JSON.stringify({ utc: new Date().toISOString(), ...row }) + '\n',
  );
}
function panel(name, models) {
  if (name === 'final' && !ledger.readManifest('final-candidates'))
    throw Error('Unfrozen selection');
  const b = readFileSync(
    join(data, name === 'final' ? 'sealed' : 'inputs', name + '.json'),
  );
  const ref = ledger.readManifest('race-panels').panels[name];
  if (sha(b) !== ref.sha256) throw Error('Changed frozen panel');
  const p = JSON.parse(b);
  if (p.group !== name || p.hash !== ref.hash) throw Error('Wrong panel');
  return {
    name,
    cases: p.cases.map((c) => ({
      ...c,
      group: c.starts.length,
      scenario: expandCase(c, models),
    })),
  };
}
function ordinaryClock() {
  return {
    pulse() {
      clock.pulse();
      if (
        ledger.machine.training.ms -
          ledger.usage('research').charged.ms -
          clock.elapsed() <
        120000
      )
        throw Error(
          'Budget boundary: two minutes reserved for closing the campaign',
        );
    },
  };
}
async function candidateFrom(run, workers) {
  const { entry, store, onState } = await raceExperiment(ledger, {
    ...run,
    workers,
  });
  if (!final) {
    log({
      run: run.id,
      event: 'start-or-resume',
      generations: run.generations,
      usage: ledger.usage('research'),
    });
    let checked = -1;
    const plan = ledger.readManifest(
      'race-plan:' + (run.id.startsWith('R4-') ? 'replication' : 'primary'),
    );
    const state = await runExperiment(ledger, entry, ordinaryClock(), {
      hardware,
      onState(s, controller) {
        if (
          s.phase === 'Running' &&
          checked !== s.generation &&
          s.generation === s.durableGeneration
        ) {
          checked = s.generation;
          const { charged, reserved } = ledger.usage('research'),
            caps = ledger.machine.training;
          const ticks =
            64 * 7200 * (run.arm === 'R3' && s.generation < 12 ? 4 : 6);
          if (
            caps.ticks - charged.ticks - reserved.ticks < 2 * ticks + 518400 ||
            caps.episodes - charged.episodes - reserved.episodes < 256 ||
            caps.ms - charged.ms - clock.elapsed() <
              120000 + (1000 * (ticks + 518400)) / plan.rate
          ) {
            controller.detach(
              'Budget boundary: insufficient headroom for a full generation, retry and development panel',
            );
            return;
          }
        }
        onState(s, controller);
      },
    });
    if (state.phase !== 'Completed')
      throw Error(run.id + ' ' + state.phase + ' ' + (state.error ?? ''));
    const report = await exportExperiment(
      ledger,
      data,
      entry,
      state,
      ledger.readManifest('race-campaign-runtime'),
    );
    if (
      report.completed !== run.generations ||
      report.regularEpisodes !== 128 * run.generations
    )
      throw Error('Incomplete generation archive');
  }
  if (hashJSON(ledger.readManifest('experiment:' + run.id)) !== hashJSON(entry))
    throw Error('Changed experiment definition');
  const index = decode(store.get('run:' + run.id)),
    cp = decode(store.get(index.latest));
  if (
    !index.terminal ||
    cp.counters.globalGeneration !== run.generations ||
    !cp.champion
  )
    throw Error('Missing terminal champion');
  const genome = readGenome(
    store.get(cp.champion.genome),
    preflight(cp.draft, digest, hardware).m,
  );
  return {
    genome,
    draft: { scenarios: [{}] },
    experimentId: run.id,
    checkpoint: index.latest,
  };
}
async function runPhase(plan, devPanel) {
  const rows = [];
  for (const run of plan.runs) {
    const key = 'race-development:' + run.id;
    let row = ledger.readManifest(key);
    if (!row) {
      if (ledger.readManifest('race-budget-stop')) break;
      let c, measured;
      try {
        c = await candidateFrom(run, plan.workers);
        measured = await evaluatePanel(
          ledger,
          ordinaryClock(),
          devPanel,
          c,
          plan.workers,
        );
      } catch (error) {
        if (
          !/Budget boundary:|Budget exhausted: research|Time budget exhausted before safe dispatch/i.test(
            String(error),
          )
        )
          throw error;
        const chunks = ledger.db
          .prepare(
            'SELECT segment,generation,checksum,checkpoint,summary FROM chunks WHERE experiment=? ORDER BY generation',
          )
          .all(run.id)
          .map(({ summary, ...r }) => ({
            ...r,
            evaluations: JSON.parse(summary).regularEpisodes,
          }));
        const stop = keep('race-budget-stop', {
          phase: plan.phase,
          id: run.id,
          error: String(error),
          chunks,
          usage: ledger.usage('research'),
          deferred: plan.runs
            .slice(plan.runs.indexOf(run) + 1)
            .map((r) => r.id),
        });
        log({ event: 'budget-stop', ...stop });
        break;
      }
      const stats = racePerformance(measured, c.genome.hash);
      const audit = JSON.parse(
        readFileSync(join(data, 'experiments', run.id, 'experiment.json')),
      );
      const generations = readFileSync(
        join(data, 'experiments', run.id, 'generations.ndjson'),
        'utf8',
      )
        .trim()
        .split('\n')
        .map((s) => JSON.parse(s));
      const work = {
        evaluations: generations.reduce((n, g) => n + g.evaluations, 0),
        attempts: generations.reduce((n, g) => n + g.attempts, 0),
        ticks: generations.reduce(
          (n, g) => n + g.actualOrConservativelyChargedTicks,
          0,
        ),
        generationMs: generations.reduce((n, g) => n + g.durationMs, 0),
        peakCoordinatorRSS: Math.max(...generations.map((g) => g.memory.rss)),
      };
      const out = {
        source: audit.runtime.sha,
        definition: audit.entry.hash,
        artifacts: audit.artifacts,
        work,
        run,
        workers: plan.workers,
        checkpoint: c.checkpoint,
        measured,
        stats,
      };
      const path = 'development-' + run.id.toLowerCase() + '.json';
      publishJSON(join(publicEvidence, path), out);
      row = keep(key, {
        id: run.id,
        run,
        workers: plan.workers,
        checkpoint: c.checkpoint,
        stats,
        path,
        sha256: sha(readFileSync(join(publicEvidence, path))),
        definition: audit.entry.hash,
        work,
        usage: ledger.usage('research'),
      });
      log({ event: 'development', ...row });
    } else if (sha(readFileSync(join(publicEvidence, row.path))) !== row.sha256)
      throw Error('Changed development evidence');
    rows.push(row);
    clock.pulse();
  }
  return rows;
}
function rankedArms(rows) {
  const compare = (a, b) =>
    rankRaceDevelopment({ ...a, genome: '' }, { ...b, genome: '' });
  const pairs = primaryArms.map((arm) => ({
    arm,
    pair: rows
      .filter((r) => r.run.arm === arm)
      .map((r) => r.stats)
      .sort((a, b) => compare(b, a)),
  }));
  const eligible = pairs.filter(
    (p) => p.pair.length === 2 && p.pair.every((s) => s.complete),
  );
  if (eligible.length < 2) return [];
  return eligible
    .sort(
      (a, b) =>
        compare(a.pair[0], b.pair[0]) ||
        compare(a.pair[1], b.pair[1]) ||
        a.arm.localeCompare(b.arm),
    )
    .slice(0, 2)
    .map((p) => p.arm);
}
try {
  clock = new ActiveTime(
    ledger,
    { experimentId: final ? 'R6' : '03A-regular' },
    final ? 'validation' : 'research',
    120000,
    stamp,
  );
  const originalRuntime = ledger.readManifest('race-campaign-runtime');
  if (!originalRuntime) keep('race-campaign-runtime', runtime);
  else if (
    originalRuntime.node !== runtime.node ||
    execFileSync(
      'git',
      [
        'diff',
        '--name-only',
        originalRuntime.sha,
        runtime.sha,
        '--',
        'src',
        'scripts',
        'package-lock.json',
      ],
      { encoding: 'utf8' },
    ).trim()
  )
    throw Error('Resume from the frozen runner SHA and Node runtime');
  spaceCheck(data, 1024 ** 3);
  const models = await frozenModels(ledger, 'frozen-opponents');
  if (!final) {
    if (ledger.readManifest('final-candidates')) {
      log({ event: 'already-frozen' });
    } else {
      const dev = panel('development', models),
        primary = declarePlan(ledger, 'primary', primaryArms);
      log({ event: 'primary-plan', primary });
      const screen = await runPhase(primary, dev);
      const arms = ledger.readManifest('race-budget-stop')
        ? []
        : rankedArms(screen);
      const replication = arms.length
        ? declarePlan(ledger, 'replication', arms)
        : {
            runs: [],
            reason: 'Insufficient complete paired approaches or binding budget',
          };
      log({ event: 'replication-plan', replication });
      const repeats = await runPhase(replication, dev);
      const r0 = ledger
        .readManifest('R0-summary')
        .summary.map((r) => ({ id: r.id, version: r.version, stats: r.stats }));
      const ranked = [...r0, ...screen, ...repeats].sort(
        (a, b) =>
          rankRaceDevelopment(a.stats, b.stats) || a.id.localeCompare(b.id),
      );
      if (!ranked[0].stats.complete)
        throw Error('No complete development panel');
      const choice = ranked[0];
      const selection = {
        schema: 'arena.race.freeze.v1',
        source: runtime.sha,
        panels: ledger.readManifest('race-panels'),
        ranked,
        budgetStop: ledger.readManifest('race-budget-stop') ?? null,
        primary,
        replication,
        optionalScratch: 'deferred: single seed without matched comparison',
        candidates: [
          { ...choice, genome: choice.stats.genome, role: 'regular' },
        ],
      };
      keep('final-candidates', selection);
      publishJSON(join(publicEvidence, 'race-selection.json'), selection);
      log({ event: 'frozen', id: choice.id, genome: choice.stats.genome });
    }
  } else {
    const frozen = ledger.readManifest('final-candidates');
    if (!frozen || frozen.candidates.length !== 1)
      throw Error('Missing immutable regular candidate');
    publishJSON(join(publicEvidence, 'race-selection.json'), frozen);
    const choice = frozen.candidates[0];
    const c = choice.run
      ? await candidateFrom(choice.run, choice.workers)
      : {
          genome: models.get(choice.genome)?.genome,
          draft: { scenarios: [{}] },
          experimentId: 'R6-' + choice.id,
        };
    if (
      c.genome?.hash !== choice.genome ||
      (choice.checkpoint && c.checkpoint !== choice.checkpoint)
    )
      throw Error('Final checkpoint differs');
    const measured = await evaluatePanel(
      ledger,
      clock,
      panel('final', models),
      c,
      frozen.primary.workers,
    );
    const stats = racePerformance(measured, c.genome.hash);
    const solo = soloEvidence(c.genome);
    const report = {
      schema: 'arena.race.final.v1',
      gates: {
        solo,
        race: stats.raceQualified ? 'passed' : 'failed',
        eligibleForIndependentReview:
          stats.raceQualified && solo.status === 'passed',
        issued: false,
      },
      selection: hashJSON(frozen),
      id: choice.id,
      source: runtime.sha,
      stats,
      measured,
    };
    keep('R6-result', report);
    publishJSON(join(publicEvidence, 'race-final.json'), report);
    log({ event: 'final', stats });
  }
} finally {
  try {
    try {
      clock?.finish();
    } finally {
      log({
        event: 'accounting',
        research: ledger.usage('research'),
        validation: ledger.usage('validation'),
      });
      ledger.release();
    }
  } finally {
    ledger.close();
  }
}
