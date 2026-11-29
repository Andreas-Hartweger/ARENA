import { academyRecording } from '../game/academyRecording';
import { RaceSession } from '../../src/racing/session';
import { modeConfig, defaultSetup } from '../../src/racing/modes';
import type { RaceConfig } from '../../src/racing/contracts';
import type { RaceModels } from '../../src/racing/roster';
import { readBestLap } from '../../src/racing/bestLaps';
import { recordContext } from '../../src/racing/results';
import {
  validateChallengeSource,
  type Challenge,
} from '../../src/racing/challenges';
import { saveRace } from '../../src/racing/persistence';
import { decode, type StorePort } from '../../src/storage/objects';

function replay(config: RaceConfig, models: RaceModels = new Map(), delay = 0) {
  const race = new RaceSession(config, models);
  let sequence = 1;
  race.command({ session: race.id, sequence, action: { kind: 'start' } });
  for (let i = 0; i < 180 + delay; i++) race.tick();
  const recording = academyRecording();
  while (!race.result && race.snapshot.tick < 14400) {
    const buttons = recording.next().value ?? {
      forward: false,
      reverse: false,
      left: false,
      right: false,
    };
    race.command({
      session: race.id,
      sequence: ++sequence,
      action: {
        kind: 'keyboard',
        driver: 'player',
        tick: race.snapshot.tick + 1,
        sample: { buttons },
      },
    });
    if (race.tick().phase === 'fault') throw Error('Keyboard replay fault');
  }
  if (!race.result) throw Error('Missing terminal keyboard replay');
  return race;
}

function rankPolicyProof(config: RaceConfig, models: RaceModels) {
  // Isolate perception to change only the human's position and sporting rank seen by the director.
  const races = [false, true].map(
    () => new RaceSession({ ...config, interaction: 'isolated' }, models),
  );
  for (const race of races) {
    race.command({ session: race.id, sequence: 1, action: { kind: 'start' } });
    for (let i = 0; i < 180; i++) race.tick();
  }
  const ticks = 420;
  let differentRanks = 0;
  for (let i = 1; i <= ticks; i++) {
    races[1].command({
      session: races[1].id,
      sequence: i + 1,
      action: {
        kind: 'keyboard',
        driver: 'player',
        tick: i,
        sample: {
          buttons: { forward: true, reverse: false, left: false, right: false },
        },
      },
    });
    const [a, b] = races.map((r) => r.tick());
    const cars = [a, b].map((s) =>
      s.frame.cars.find((c) => c.id === 'opponent')!,
    );
    if (
      JSON.stringify(cars[0].state) !== JSON.stringify(cars[1].state) ||
      JSON.stringify(cars[0].ai?.output) !==
        JSON.stringify(cars[1].ai?.output) ||
      JSON.stringify(cars[0].input) !== JSON.stringify(cars[1].input)
    )
      throw Error('Rank changed opponent dynamics');
    const ranks = [a, b].map(
      (s) => s.standings.find((row) => row.id === 'opponent')!.rank,
    );
    if (ranks[0] !== ranks[1]) differentRanks++;
  }
  if (!differentRanks) throw Error('No rank difference exercised');
  return { ticks, differentRanks };
}

// Browser QA database only. Fixed keyboard samples exercise the human controller and sporting gates.
export async function keyboardProof(db: StorePort, models: RaceModels) {
  const single = modeConfig(defaultSetup('singleTrial'), [], new Set(), 8);
  const original = replay(single);
  await saveRace(db, original);
  const pb = await readBestLap(db, recordContext(single, single.roster[0], 1));
  if (!pb?.ghost) throw Error('Missing real keyboard reference');
  const time: Challenge = {
    kind: 'time',
    record: pb.record,
    context: pb.context,
    seconds: pb.seconds,
  };
  await validateChallengeSource(db, time, single);
  const repeat = replay(single);
  await saveRace(db, repeat, undefined, time);
  const award = async (race: RaceSession) => {
    const obj = await db.get('settings:race-challenge:' + race.id);
    if (!obj || decode<{ verdict: string }>(obj).verdict !== 'pass')
      throw Error('Missing earned award');
    return obj.meta.checksum;
  };
  const timeAward = await award(repeat);
  const goal = modeConfig(
    {
      ...defaultSetup('custom'),
      field: 1,
      objective: { kind: 'laps', laps: 2 },
    },
    [],
    new Set(),
    8,
  );
  const laps = replay(goal);
  await saveRace(db, laps, undefined, { kind: 'laps', laps: 2 });
  const lapAward = await award(laps);
  const [version, genome] = [...models][0];
  const field: RaceConfig = {
    ...single,
    mode: 'playerRace',
    roster: [
      single.roster[0],
      {
        id: 'opponent',
        slot: 1,
        name: 'Referenz',
        color: '#67abcd',
        number: 2,
        driver: { kind: 'neural', version, genome: genome.hash },
      },
    ],
  };
  const trailing = replay(field, models, 600);
  await saveRace(db, trailing);
  const human = trailing.result!.standings.find((r) => r.id === 'player')!;
  const rankedPB = await readBestLap(
    db,
    recordContext(field, field.roster[0], 1),
  );
  if (
    human.rank !== 2 ||
    human.status !== 'finished' ||
    !rankedPB ||
    rankedPB.seconds !== human.bestLap
  )
    throw Error(
      'Missing classified second-place PB: ' +
        JSON.stringify(trailing.result!.standings),
    );
  return {
    rankPolicy: rankPolicyProof(field, models),
    source:
      'Fixed Academy keyboard recording played through the tick-stamped human controller in an isolated QA database',
    single: {
      id: original.id,
      lap: pb.seconds,
      record: pb.record,
      ghost: pb.ghost,
      work: original.result!.work,
    },
    time: {
      id: repeat.id,
      lap: repeat.result!.standings[0].bestLap,
      award: timeAward,
    },
    laps: {
      id: laps.id,
      history: laps.result!.drivers[0].history,
      award: lapAward,
    },
    field: {
      id: trailing.id,
      delayTicks: 600,
      standings: trailing.result!.standings,
      work: trailing.result!.work,
      record: rankedPB.record,
      genome: genome.hash,
    },
  };
}
