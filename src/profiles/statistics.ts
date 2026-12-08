import { TICKS_PER_SECOND } from '../core/ticks';
import type { RaceConfig, RaceResult, RaceStanding } from '../racing/contracts';

export interface DrivingActivity {
  readonly schema: 'arena.human-driving.v1';
  readonly started: boolean;
  readonly ticks: number;
  readonly distanceM: number;
  readonly invalidLaps: number;
}

export type PlayerRaceFact = {
  readonly session: string;
  readonly category: 'race' | 'drive' | 'timeTrial' | 'experiment';
  readonly verdict: 'finished' | 'dnf' | 'dns' | 'dsq' | 'abandoned' | 'fault';
  readonly rank: number | null;
  readonly started: boolean;
  readonly eligible: boolean;
  readonly activity?: DrivingActivity;
  readonly validLaps: number;
  readonly contactClusters: number;
  readonly overtakes: number;
};

export function playerRaceCategory(config: RaceConfig) {
  if (
    config.rules === 'standard' &&
    config.interaction === 'physical' &&
    config.mode === 'playerRace' &&
    config.roster.every((p) => p.driver.kind !== 'fixture')
  )
    return 'race';
  if (config.mode === 'free' || config.mode === 'practice') return 'drive';
  if (config.mode === 'singleTrial' || config.mode === 'continuousTrial')
    return 'timeTrial';
  return 'experiment';
}

function competitiveVerdict(row: RaceStanding): PlayerRaceFact['verdict'] {
  if (row.status === 'running')
    throw Error('Rennresultat ohne Abschlussklassifikation.');
  return row.status;
}

export function playerRaceFact(result: RaceResult): PlayerRaceFact | null {
  const human = result.config.roster.find((p) => p.driver.kind === 'human');
  if (!human) return null;
  const row = result.standings.find((r) => r.id === human.id);
  const driven = result.drivers.find((r) => r.id === human.id);
  if (!row || !driven) throw Error('Menschlicher Ergebniszeuge fehlt.');
  const category = playerRaceCategory(result.config);
  return {
    session: result.session,
    category,
    verdict: competitiveVerdict(row),
    rank: row.rank,
    started: result.activity?.started ?? row.status !== 'dns',
    eligible: category === 'race',
    ...(result.activity ? { activity: result.activity } : {}),
    validLaps: row.laps,
    overtakes: driven.metrics.overtakes,
    contactClusters: driven.metrics.contactClusters,
  };
}

export function summarizePlayerActivity(source: readonly PlayerRaceFact[]) {
  const seen = new Set<string>();
  let starts = 0,
    eligibleStarts = 0,
    wins = 0,
    completions = 0,
    podiums = 0;
  let dnf = 0,
    dsq = 0,
    abandoned = 0,
    faults = 0;
  let ticks = 0,
    distanceM = 0,
    invalidLaps = 0,
    measuredSessions = 0;
  let validLaps = 0,
    contactClusters = 0,
    overtakes = 0;
  for (const fact of source) {
    if (seen.has(fact.session)) throw Error('Doppelter Sitzungsbeleg.');
    seen.add(fact.session);
    if (fact.started && fact.verdict !== 'dns') starts++;
    if (fact.verdict === 'fault') faults++;
    if (fact.activity) {
      measuredSessions++;
      ticks += fact.activity.ticks;
      distanceM += fact.activity.distanceM;
      invalidLaps += fact.activity.invalidLaps;
    }
    validLaps += fact.validLaps;
    contactClusters += fact.contactClusters;
    overtakes += fact.overtakes;
    if (
      !fact.eligible ||
      !fact.started ||
      fact.verdict === 'dns' ||
      fact.verdict === 'fault'
    )
      continue;
    eligibleStarts++;
    if (fact.verdict === 'finished') {
      completions++;
      if (fact.rank === 1) wins++;
      if (fact.rank !== null && fact.rank <= 3) podiums++;
    }
    if (fact.verdict === 'dnf') dnf++;
    if (fact.verdict === 'dsq') dsq++;
    if (fact.verdict === 'abandoned') abandoned++;
  }
  return {
    starts,
    eligibleStarts,
    wins,
    completions,
    podiums,
    dnf,
    dsq,
    abandoned,
    faults,
    winRate: eligibleStarts ? wins / eligibleStarts : null,
    completionRate: eligibleStarts ? completions / eligibleStarts : null,
    simulatedSeconds: measuredSessions ? ticks / TICKS_PER_SECOND : null,
    humanDistanceM: measuredSessions ? distanceM : null,
    realSeconds: null,
    validLaps,
    invalidLaps: measuredSessions ? invalidLaps : null,
    contactClusters,
    overtakes,
    measuredSessions,
    sessions: seen.size,
  };
}
