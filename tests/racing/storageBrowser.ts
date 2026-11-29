import { keyboardProof } from './keyboardProof';
import { TrainingDatabase } from '../../src/storage/database';
import { defaultDraft, preflight } from '../../src/runtime/runConfig';
import { fingerprint } from '../../src/runtime/fingerprint';
import { Evolution } from '../../src/training/evolution';
import { boundary, restore } from '../../src/storage/checkpoint';
import { decode, jsonObject } from '../../src/storage/objects';
import { releaseCatalog } from '../../src/storage/releaseCatalog';
import { installReleasedModel } from '../../src/storage/releasedModels';
import { readVersion } from '../../src/storage/library';
import { RaceSession } from '../../src/racing/session';
import { raceContracts } from '../../src/racing/contracts';
import {
  exportResult,
  previewResult,
  readRace,
  saveRace,
} from '../../src/racing/persistence';
import { readBestLap, readGhost } from '../../src/racing/bestLaps';
import { recordContext, exportStandings } from '../../src/racing/results';
function check(value: unknown, message: string): asserts value {
  if (!value) throw Error(message);
}
async function rejects(fn: () => unknown, pattern: RegExp) {
  try {
    await fn();
  } catch (error) {
    check(pattern.test(String(error)), String(error));
    return;
  }
  throw Error('Expected fault ' + pattern);
}
async function verify() {
  const name = 'race-acceptance-' + crypto.randomUUID(),
    db = await TrainingDatabase.open(name);
  await db.acquire('race-test');
  let next: TrainingDatabase | undefined;
  try {
    const d = defaultDraft();
    d.options = { n: 8, generations: 1, runId: 'protected' };
    d.hidden = [4];
    const { m, scenarios } = preflight(d, fingerprint, 4),
      e = new Evolution(m, scenarios, fingerprint, d.options);
    const cp = boundary(
      e,
      undefined,
      d,
      d,
      {
        segment: 0,
        globalGeneration: 0,
        logicalEpisodes: 0,
        activeMs: 0,
        goalStreak: 0,
        revision: 0,
        previousSegments: [],
      },
      'race-proof',
      null,
      [],
    );
    await db.commit(cp.objects);
    const release = releaseCatalog.Starter!;
    await installReleasedModel(db, 'Starter', release);
    const version = await readVersion(db, release.freeze.version);
    const s = new RaceSession(
      {
        contracts: raceContracts,
        mode: 'singleTrial',
        seed: 1,
        execution: 'headless',
        objective: { kind: 'laps', laps: 1 },
        interaction: 'physical',
        rules: 'standard',
        roster: [
          {
            id: 'racer',
            slot: 0,
            name: '=FORMULA()',
            number: 12,
            color: '#cccccc',
            driver: {
              kind: 'neural',
              version: version.version.id,
              genome: version.genome.hash,
            },
          },
        ],
      },
      new Map([[version.version.id, version.genome]]),
    );
    s.command({ session: s.id, sequence: 1, action: { kind: 'start' } });
    for (let i = 0; i < 7380 && !s.result; i++) s.tick();
    check(s.result?.standings[0].status === 'finished', 'No real finish');
    const before = await db.status(),
      id = 'record:race:' + s.id;
    // Conflict is detected after both race records have been put in the transaction.
    const collision = jsonObject('record', id, { schema: 'conflicting' });
    await rejects(
      () =>
        saveRace(
          {
            get: (k) => db.get(k),
            list: () => db.list(),
            commit: (rows) =>
              db.commit([
                ...rows,
                jsonObject('settings', 'settings:collision', { v: 1 }),
                jsonObject('pin', cp.checkpoint.id, { v: 2 }),
              ]),
          },
          s,
        ),
      /conflict/i,
    );
    check(
      !(await db.get(id)) && (await db.status()).revision === before.revision,
      'Partial race persisted',
    );
    await rejects(
      () =>
        saveRace(
          {
            get: (k) => db.get(k),
            list: () => db.list(),
            commit: (rows) => db.commit(rows, { budget: before.total }),
          },
          s,
        ),
      /budget/,
    );
    await db.release();
    db.close();
    next = await TrainingDatabase.open(name);
    await next.acquire('retry');
    check(!(await next.get(id)), 'Orphan result after reopen');
    const restored = await restore(next, cp.checkpoint.id, 'race-proof', 4);
    check(restored.evolution.nextGeneration === 0, 'Checkpoint lost');
    await saveRace(next, s);
    const used = (await next.status()).total;
    await saveRace(next, s);
    check((await next.status()).total === used, 'Duplicate storage');
    await rejects(() => next!.commit([collision]), /conflict/i);
    const context = recordContext(s.config, s.config.roster[0], 1);
    const pb = await readBestLap(next, context);
    check(
      pb && pb.ghost && pb.seconds === s.result.standings[0].bestLap,
      'Missing certified PB/ghost',
    );
    const playback = await readGhost(next, pb);
    check(
      playback &&
        playback.at(0)?.t === 0 &&
        playback.at(pb.seconds)?.progress === playback.data.info.length,
      'Ghost boundaries missing',
    );
    // Reproduce a pre-index archival round A and the equal v1 PB B with its real captured trace.
    const historical = { ...s.result!, session: crypto.randomUUID() };
    const earlierId = 'record:race:' + historical.session;
    const priorWitness = decode<Record<string, unknown>>(
      (await next.get(pb.record))!,
    );
    const earlier = jsonObject(
      'record',
      earlierId,
      historical,
      [version.version.id],
      true,
    );
    earlier.meta.created = 0;
    const earlierLap = jsonObject(
      'record',
      earlierId + ':racer:1',
      { ...priorWitness, session: historical.session },
      [earlierId],
      true,
    );
    const pointerId = 'settings:race-pb:' + context,
      previousPointer = (await next.get(pointerId))!;
    await next.commit(
      [
        earlier,
        earlierLap,
        jsonObject(
          'settings',
          pointerId,
          { ...pb, schema: 'arena.race.pb.v1' },
          previousPointer.meta.refs,
          true,
        ),
      ],
      { replace: [pointerId], remove: ['settings:race-lap-index-v2'] },
    );
    const migrated = await readBestLap(next, context);
    check(
      migrated?.record === pb.record &&
        migrated.ghost === pb.ghost &&
        !!(await readGhost(next, migrated)),
      'Tied historical lap hid a previously stored ghost',
    );
    const duplicate = new RaceSession(
      s.config,
      new Map([[version.version.id, version.genome]]),
    );
    duplicate.command({
      session: duplicate.id,
      sequence: 1,
      action: { kind: 'start' },
    });
    for (let i = 0; i < 7380 && !duplicate.result; i++) duplicate.tick();
    await saveRace(next, duplicate);
    check(
      (await readBestLap(next, context))?.record === pb.record,
      'Equal lap replaced prior evidence',
    );
    const saved = await readRace(next, id);
    const rows = (await next.list()).filter((r) => r.id.startsWith(id));
    check(rows.length === 2, 'Expected one result and one lap');
    const payload = exportResult(saved),
      bytes = new TextEncoder();
    check(
      previewResult(bytes.encode(payload)).source === 'external',
      'Import trust',
    );
    await rejects(
      () =>
        previewResult(bytes.encode(payload.replace('=FORMULA()', 'foreign'))),
      /Invalid/,
    );
    check(exportStandings(saved).includes('"\'=FORMULA()"'), 'CSV formula');
    return {
      keyboard: await keyboardProof(
        next,
        new Map([[version.version.id, version.genome]]),
      ),
      existingGhostAfterUpgrade: migrated.ghost,
      session: s.id,
      genome: release.freeze.genome,
      rows: rows.length,
      finish: saved.standings[0].rawTime,
      ghost: playback.data.info,
      bestLap: pb.seconds,
      sectors: pb.sectors.map((s) => s?.seconds ?? null),
      tieKept: pb.record,
      checkpoint: cp.checkpoint.id,
      restoredGeneration: restored.evolution.nextGeneration,
      rollback: true,
      quota: true,
      retry: true,
      conflict: true,
    };
  } finally {
    if (next) {
      await next.release();
      next.close();
    } else {
      await db.release();
      db.close();
    }
  }
}
declare global {
  interface Window {
    raceStorageProof: typeof verify;
  }
}
window.raceStorageProof = verify;
