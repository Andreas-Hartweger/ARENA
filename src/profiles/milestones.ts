import { checkLapWitness } from '../racing/resultValidation';
import { lapId } from '../racing/lapIndex';
import { eligibleLaps } from '../racing/results';
import type { RaceResult } from '../racing/contracts';
import { decode } from '../storage/objects';
import type { RunIndex, Checkpoint } from '../storage/checkpoint';
import { playerRaces } from './raceData';
import type { PlayerId, MilestoneRef } from './ownership';
import type { PlayerStore } from './playerStore';
import { readTrainingOwner } from './trainingOwner';
import { playerRaceFact } from './statistics';

export async function milestonesForPlayer(
  store: PlayerStore,
  player: PlayerId,
) {
  const achieved = new Map<string, { ref: MilestoneRef; witness: string }>();
  const add = (milestoneId: string, witness: string) => {
    achieved.set(milestoneId, {
      ref: {
        schema: 'arena.player-milestone.v1',
        profile: player,
        milestoneVersion: 1,
        milestoneId,
      },
      witness,
    });
  };
  let offset: number | null = 0;
  while (offset !== null) {
    const page: { items: RaceResult[]; next: number | null } =
      await playerRaces(store, player, { offset, limit: 200 });
    for (const result of page.items) {
      const fact = playerRaceFact(result);
      if (!fact || !fact.started) continue;
      const human = result.config.roster.find((p) => p.driver.kind === 'human');
      const lap = eligibleLaps(result).find((l) => l.driver === human?.id);
      if (lap) {
        const witness = await store.get(lapId(lap));
        if (witness) {
          checkLapWitness(result, lap, witness);
          add('first-valid-lap', witness.meta.id);
        }
      }
      if (fact.eligible && fact.verdict === 'finished' && fact.rank === 1)
        add('first-race-win', 'record:race:' + fact.session);
    }
    offset = page.next;
  }
  for (const meta of await store.list('settings')) {
    if (
      meta.imported ||
      !meta.id.startsWith('settings:training-owner:') ||
      !meta.refs.includes('settings:' + player)
    )
      continue;
    const run = meta.id.slice('settings:training-owner:'.length);
    const owner = await readTrainingOwner(store, run);
    if (!owner || owner.owner.kind !== 'profile' || owner.owner.id !== player)
      continue;
    const index = await store.get('run:' + run);
    if (!index || index.meta.imported) continue;
    const checkpoint = await store.get(decode<RunIndex>(index).latest);
    if (!checkpoint || checkpoint.meta.imported) continue;
    const saved = decode<Checkpoint>(checkpoint);
    if (
      saved.counters.logicalEpisodes > 0 &&
      saved.lapRecords?.some((lap) => lap.seconds > 0)
    )
      add('first-trained-valid-lap', checkpoint.meta.id);
  }
  return [...achieved.values()].sort((a, b) =>
    a.ref.milestoneId.localeCompare(b.ref.milestoneId),
  );
}
