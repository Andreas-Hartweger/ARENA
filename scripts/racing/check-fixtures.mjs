import process from 'node:process';
import { performance } from 'node:perf_hooks';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { data, publicEvidence, openRaceCampaign } from './campaign.mjs';
import { expandCase } from './panels.mjs';
import { frozenModels } from './models.mjs';
import { publishJSON, ActiveTime } from '../research/campaign.mjs';
import { hashJSON, sha } from '../research/manifest.mjs';
import { environment, digest } from '../evolution-runtime.mjs';
const { scenario } = await import('../../src/training/episode.ts');
const { DriveWorld } = await import('../../src/game/world.ts');
const { ProgressLedger } = await import('../../src/training/fitness.ts');
const { paceCommand } = await import('../../src/racing/scenario.ts');
const stamp = performance.now(),
  runtime = environment();
if (runtime.sourceDiff)
  throw Error('Commit the diagnostic runner before dispatch');
const ledger = openRaceCampaign(),
  prefix = 'fixture-' + runtime.sha.slice(0, 12);
const timer = new ActiveTime(
  ledger,
  { experimentId: prefix },
  'research',
  120000,
  stamp,
);
try {
  const models = await frozenModels(ledger, 'frozen-opponents'),
    bytes = readFileSync(join(data, 'inputs/training.json'));
  if (sha(bytes) !== ledger.readManifest('race-panels').panels.training.sha256)
    throw Error('Unexpected training panel');
  const panel = JSON.parse(bytes),
    rows = [];
  // Independent reference controller. Its target lane and speed are fixed before dispatch for all six cases.
  const policies = {
    'T-FOLLOW': [9, 0],
    'T-PASS': [13, -1.75],
    'T-DUEL': [12, -2],
    'T-FIELD': [12, -2],
    'T-LEAD': [12, 0],
    'T-BRAKE': [9, 0],
  };
  for (const row of panel.cases) {
    const id = prefix + '-' + row.id,
      recorded = ledger.readManifest('proof:' + id);
    if (recorded) {
      rows.push(recorded);
      continue;
    }
    const s = scenario(digest, expandCase(row, models)),
      compiled = s.race;
    if (compiled.effective !== row.effective)
      throw Error('Unexpected effective case');
    const [speedMps, laneM] = policies[row.id],
      policy = {
        kind: 'pace-v1',
        speedMps,
        laneM,
        delayTicks: 0,
        brakeTick: 0,
        brakeDuration: 0,
      };
    const world = new DriveWorld(
      s.track,
      compiled.vehicles,
      true,
      compiled.drivers(),
      true,
      true,
    );
    const progress = world.frame.cars.map(
      (c) =>
        new ProgressLedger(s.track.length, s.track.gates.length, 1, c.lap.s),
    );
    const max = s.task.maxTicks * world.frame.cars.length,
      units = (ticks) => ({ ms: 0, ticks, episodes: 0 });
    ledger.reserve(
      id,
      'research',
      {
        experimentId: prefix,
        case: row.id,
        effective: row.effective,
        role: 'fixture-diagnostic',
      },
      units(max),
    );
    let ticks = 0,
      peak = 0,
      contacts = 0,
      clearPass = false,
      minGap = Infinity;
    const observations = [];
    try {
      while (ticks < s.task.maxTicks) {
        if (ticks % 300 === 0) timer.pulse();
        const focal = world.frame.cars[0],
          commands = compiled.commands(world);
        commands.set(focal.id, paceCommand(s.track, focal, policy, ticks));
        const frame = world.step(commands);
        ticks++;
        for (const [i, facts] of frame.evaluation.entries())
          progress[i].accept(facts.travel);
        for (const c of frame.evaluation[0].contacts) {
          peak = Math.max(peak, c.approach);
          contacts++;
        }
        const delta = frame.cars[1].lap.s - frame.cars[0].lap.s;
        if (row.focal > 0 && ticks < 300 && delta < -6) clearPass = true;
        if (ticks <= 300) minGap = Math.min(minGap, delta);
        if ([1, 20, 150, 170, 180, 215, 225, 300].includes(ticks))
          observations.push({
            tick: ticks,
            positions: frame.cars.map((c) => c.lap.s),
            speeds: frame.cars.map((c) =>
              Math.hypot(c.state.velocityMps.x, c.state.velocityMps.y),
            ),
          });
      }
      const proof = {
        case: row.id,
        effective: row.effective,
        policy,
        worldTicks: ticks,
        vehicleTicks: ticks * world.frame.cars.length,
        finish: progress[0].finishedAt,
        opponents: progress.slice(1).map((l) => l.finishedAt),
        peakApproach: peak,
        contactIntervals: contacts,
        passedFirstOpponentBySixMetresOnOpeningStraight: clearPass,
        minSignedGapFirst300: minGap,
        observations,
      };
      ledger.transaction(() => {
        ledger.assertLease();
        ledger.closeReservation(
          ledger.token,
          id,
          units(proof.vehicleTicks),
          'fixture-completed',
        );
        ledger.manifest('proof:' + id, proof);
      });
      rows.push(proof);
    } catch (e) {
      if (!ledger.readManifest('proof:' + id))
        ledger.settle(
          id,
          units(Math.min(max, (ticks + 1) * world.frame.cars.length)),
          'fixture-fault',
        );
      throw e;
    }
  }
  publishJSON(join(publicEvidence, prefix + '.json'), {
    sha: runtime.sha,
    training: panel.hash,
    role: 'technical fixture, charged once as research diagnostic',
    rows,
    proofHash: hashJSON(rows),
  });
  process.stdout.write(
    JSON.stringify(
      rows.map((r) => ({
        id: r.case,
        time: r.finish,
        peak: r.peakApproach,
        contacts: r.contactIntervals,
        passed: r.passedFirstOpponentBySixMetresOnOpeningStraight,
      })),
    ) + '\n',
  );
} finally {
  try {
    timer.finish();
    ledger.release();
  } finally {
    ledger.close();
  }
}
