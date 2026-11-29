import { LabClient } from '../../src/app/labClient';
import { defaultDraft } from '../../src/runtime/runConfig';
import type { RunState } from '../../src/runtime/controller';
import {
  restore,
  type Checkpoint,
  type RunIndex,
} from '../../src/storage/checkpoint';
import { TrainingDatabase } from '../../src/storage/database';
import { decode } from '../../src/storage/objects';
import type { ObjectMeta } from '../../src/storage/objects';

function probe() {
  const client = new LabClient();
  const status = async () => {
    const state = await client.call<RunState>({ type: 'status' }),
      storage = await client.call<{ status: unknown; meta: ObjectMeta[] }>({
        type: 'storage',
      });
    return { state, storage: storage.status, records: storage.meta.length };
  };
  return {
    async start(long: boolean) {
      const d = defaultDraft();
      d.profile = 'Custom';
      d.custom = {
        managedMiB: 512,
        workers: Math.min(2, Math.max(1, navigator.hardwareConcurrency - 2)),
      };
      d.options = {
        ...d.options,
        n: long ? 16 : 8,
        generations: long ? 100000 : 4,
      };
      if (!long)
        d.scenarios = [
          { task: { maxTicks: 180, graceTicks: 20, noProgressTicks: 180 } },
        ];
      await client.call({ type: 'start', draft: d });
      return (await status()).state;
    },
    status,
    pause: () => client.call({ type: 'pause' }),
    resume: () => client.call({ type: 'resume' }),
    finish: () => client.call({ type: 'finish' }),
    async verify() {
      const [run] = await client.call<RunIndex[]>({ type: 'checkpoints' }),
        storage = await client.call<{ meta: ObjectMeta[] }>({
          type: 'storage',
        });
      if (
        !run.terminal ||
        run.automatic.length !== 3 ||
        run.globalGeneration < 3
      )
        throw Error('Missing durable boundaries');
      const db = await TrainingDatabase.open();
      try {
        const restored = [];
        for (const id of [run.automatic.at(-2)!, run.latest]) {
          const entry = await db.get(id);
          if (!entry) throw Error('Missing persisted checkpoint');
          const { cp, evolution } = await restore(
            db,
            id,
            decode<Checkpoint>(entry).runtime,
            navigator.hardwareConcurrency,
          );
          if (
            cp.runId !== run.id ||
            (id === run.latest) !== (cp.phase === 'terminal')
          )
            throw Error('Wrong durable boundary');
          restored.push({
            id,
            sha256: entry.meta.checksum,
            phase: cp.phase,
            generation: cp.counters.globalGeneration,
            evaluations: cp.counters.logicalEpisodes,
            population: evolution.population.length,
            champion: cp.champion?.genome,
          });
        }
        return {
          run,
          restored,
          checkpoints: storage.meta.filter((x) => x.kind === 'checkpoint')
            .length,
        };
      } finally {
        db.close();
      }
    },
    close: () => client.close(),
  };
}
Object.assign(window, { probe });
