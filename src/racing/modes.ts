import {
  raceContracts,
  type RaceMode,
  type RaceConfig,
  type RaceDriver,
  type Participant,
  type Objective,
} from './contracts';
import { prepareRaceConfig } from './config';
import { assignGrid } from './roster';
export const modeRegistry = {
  free: { title: 'Freies Fahren', field: 1, goal: 'open', human: true },
  practice: {
    title: 'Training auf der Strecke',
    field: 1,
    goal: 'open',
    human: true,
  },
  singleTrial: {
    title: 'Zeitfahren · Einzelrunde',
    field: 1,
    goal: 'laps',
    human: true,
  },
  continuousTrial: {
    title: 'Zeitfahren · fortlaufend',
    field: 1,
    goal: 'open',
    human: true,
  },
  playerRace: {
    title: 'Spieler gegen KI',
    field: 8,
    goal: 'laps',
    human: true,
  },
  aiRace: {
    title: 'KI-Rennen · Zuschauer',
    field: 2,
    goal: 'laps',
    human: false,
  },
  custom: { title: 'Eigenes Rennen', field: 4, goal: 'laps', human: true },
} as const;
export type RaceChoice = {
  name: string;
  version: string;
  genome: string;
  installed?: boolean;
};
export interface ModeSetup {
  practiceStart?: RaceConfig['practiceStart'];
  mode: RaceMode;
  field: number;
  human: boolean;
  objective: Objective;
  rules: RaceConfig['rules'];
  interaction: RaceConfig['interaction'];
  execution: RaceConfig['execution'];
  seed: number;
  grid: 'manual' | 'seeded' | 'rotation';
  rotation: number;
}
export function defaultSetup(mode: RaceMode): ModeSetup {
  const m = modeRegistry[mode];
  return {
    mode,
    field: m.field,
    human: m.human,
    objective:
      m.goal === 'open'
        ? { kind: 'open' }
        : { kind: 'laps', laps: mode === 'singleTrial' ? 1 : 5 },
    rules: 'standard',
    interaction: 'physical',
    execution: 'live',
    seed: 42,
    grid: mode === 'playerRace' ? 'seeded' : 'manual',
    rotation: 0,
  };
}
const colors = [
  '#e55c36',
  '#3791d4',
  '#e4b348',
  '#61bc9e',
  '#b38ddf',
  '#d47ba3',
  '#65b3ce',
  '#c5cdb9',
];
export function modeConfig(
  setup: ModeSetup,
  selected: readonly RaceChoice[],
  certified: ReadonlySet<string>,
  cap: number,
): RaceConfig {
  if (!Number.isInteger(setup.field) || setup.field < 1 || setup.field > cap)
    throw Error('Feldgröße überschreitet die nachgewiesene Kapazität.');
  if (
    setup.mode === 'playerRace' &&
    (!selected.length ||
      selected.some((m) => !certified.has(m.version + '|' + m.genome)))
  )
    throw Error(
      'Für dieses Rennen fehlt ein freigegebenes Modell mit Solo- und Rennnachweis.',
    );
  const parked = setup.mode === 'practice' && setup.practiceStart === 'parked';
  if (setup.field > Number(setup.human) + Number(parked) && !selected.length)
    throw Error('Eine kompatible Modellversion auswählen.');
  const roster: Participant[] = Array.from({ length: setup.field }, (_, i) => {
    if (parked && i === 1)
      return {
        id: 'parked',
        name: 'Stehendes Testfahrzeug',
        number: 2,
        color: colors[1],
        slot: 0,
        driver: { kind: 'fixture', fixture: 'arena.fixture.parked.v1' },
      };
    const human = setup.human && i === 0;
    const m =
      selected[(i - Number(setup.human) + selected.length) % selected.length];
    const driver: RaceDriver = human
      ? { kind: 'human' }
      : { kind: 'neural', version: m.version, genome: m.genome };
    return {
      id: human ? 'player' : 'ai-' + String(i + 1).padStart(2, '0'),
      name: human ? 'Spieler' : m.name + ' · ' + (i + 1),
      number: i + 1,
      color: colors[i % colors.length],
      slot: parked ? 1 : i,
      driver,
    };
  });
  return prepareRaceConfig({
    contracts: raceContracts,
    ...(setup.practiceStart ? { practiceStart: setup.practiceStart } : {}),
    mode: setup.mode,
    seed: setup.seed,
    objective: setup.objective,
    interaction: setup.interaction,
    rules: setup.rules,
    execution: setup.execution,
    roster: assignGrid(roster, setup.grid, setup.seed, setup.rotation),
  }).config;
}
export function personalRaceStatistics(
  results: readonly import('./contracts').RaceResult[],
) {
  let starts = 0,
    finishes = 0,
    wins = 0,
    outrightWins = 0;
  const seen = new Set<string>();
  for (const r of results) {
    if (
      seen.has(r.session) ||
      r.config.mode !== 'playerRace' ||
      r.config.rules !== 'standard' ||
      r.config.interaction !== 'physical' ||
      r.config.roster.some((p) => p.driver.kind === 'fixture')
    )
      continue;
    const person = r.config.roster.find((p) => p.driver.kind === 'human');
    const entry = r.standings.find((d) => d.id === person?.id);
    if (!entry || entry.status === 'dns') continue;
    seen.add(r.session);
    starts++;
    if (entry.status === 'finished') {
      finishes++;
      if (entry.rank === 1) {
        wins++;
        if (
          r.standings.filter((d) => d.status === 'finished' && d.rank === 1)
            .length === 1
        )
          outrightWins++;
      }
    }
  }
  return {
    starts,
    finishes,
    wins,
    outrightWins,
    winFraction: starts ? wins / starts : null,
  };
}
