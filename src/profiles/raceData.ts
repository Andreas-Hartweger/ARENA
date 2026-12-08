import type { RaceSession } from '../racing/session';
import { closedMarker } from '../racing/sessionJournal';
import {
  playerRaceCategory,
  playerRaceFact,
  summarizePlayerActivity,
  type PlayerRaceFact,
} from './statistics';
import { validateResult } from '../racing/resultValidation';
import type { RaceResult } from '../racing/contracts';
import {
  decode,
  jsonObject,
  type StoredObject,
  type StorePort,
} from '../storage/objects';
import {
  captureSessionOwner,
  ownedByPlayer,
  validPlayerId,
  validateOwner,
  type PlayerId,
  type SessionOwner,
} from './ownership';
import { readPlayer, type PlayerStore } from './playerStore';

const resultPrefix = 'record:race:';
const scopePrefix = 'settings:race-scope:';
const migrationKey = 'settings:race-scope-migration';
const attemptPrefix = 'settings:race-attempt:';
const sessionPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

type RaceScope = {
  readonly schema: 'arena.race-scope.v1';
  readonly session: SessionOwner;
  readonly result: string;
  readonly checksum: string;
};

function resultId(session: string) {
  if (!sessionPattern.test(session)) throw Error('Ungültige Rennsitzung.');
  return resultPrefix + session;
}

export function raceScopeObject(owner: SessionOwner, result: StoredObject) {
  validateOwner(owner.owner);
  const id = resultId(owner.sessionId);
  if (
    result.meta.id !== id ||
    decode<RaceResult>(result).configDigest !== owner.configHash
  )
    throw Error('Rennresultat passt nicht zum Sitzungsvertrag.');
  const scope: RaceScope = {
    schema: 'arena.race-scope.v1',
    session: owner,
    result: id,
    checksum: result.meta.checksum,
  };
  const refs = [id];
  if (owner.owner.kind === 'profile') refs.push('settings:' + owner.owner.id);
  const entry = jsonObject(
    'settings',
    scopePrefix + owner.sessionId,
    scope,
    refs,
    true,
  );
  entry.meta.created = result.meta.created;
  return entry;
}

export function decodeScope(row: StoredObject): RaceScope {
  const scope = decode<RaceScope>(row);
  if (
    row.meta.kind !== 'settings' ||
    scope.schema !== 'arena.race-scope.v1' ||
    scope.session.schema !== 'arena.session-owner.v1' ||
    row.meta.id !== scopePrefix + scope.session.sessionId ||
    scope.result !== resultId(scope.session.sessionId) ||
    !/^[a-f0-9]{64}$/.test(scope.checksum) ||
    !/^[a-f0-9]{64}$/.test(scope.session.configHash) ||
    !['human', 'ai', 'fixture'].includes(scope.session.actorKind)
  )
    throw Error('Ungültiger Geltungsbereich für Rennresultat.');
  validateOwner(scope.session.owner);
  return scope;
}

async function scopedResult(store: Pick<StorePort, 'get'>, scope: RaceScope) {
  const row = await store.get(scope.result);
  if (
    !row ||
    (row.meta.imported && !row.meta.restored) ||
    row.meta.checksum !== scope.checksum
  )
    throw Error('Ergebnisnachweis fehlt oder stimmt nicht überein.');
  const result = decode<RaceResult>(row);
  if (
    result.session !== scope.session.sessionId ||
    result.configDigest !== scope.session.configHash
  )
    throw Error('Ergebnis stammt aus einer anderen Sitzung.');
  validateResult(result);
  return result;
}

export async function readPlayerRace(
  store: PlayerStore,
  player: PlayerId,
  session: string,
) {
  await readPlayer(store, player);
  const row = await store.get(
    scopePrefix + resultId(session).slice(resultPrefix.length),
  );
  const scope =
    row && (!row.meta.imported || row.meta.restored) && decodeScope(row);
  if (!scope || !ownedByPlayer(scope.session.owner, player))
    throw Error('Rennresultat fehlt.');
  return scopedResult(store, scope);
}

export async function playerRaces(
  store: PlayerStore,
  player: PlayerId,
  { offset = 0, limit = 50 }: { offset?: number; limit?: number } = {},
) {
  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 200
  )
    throw Error('Ungültige Seitengröße.');
  const refs = await playerRaceIndex(store, player);
  return {
    items: await Promise.all(
      refs
        .slice(offset, offset + limit)
        .map((meta) => readRaceIndexEntry(store, player, meta.id)),
    ),
    next: offset + limit < refs.length ? offset + limit : null,
  };
}

async function playerRaceIndex(store: PlayerStore, player: PlayerId) {
  await readPlayer(store, player);
  const owner = 'settings:' + player;
  return (await store.list('settings'))
    .filter(
      (r) =>
        (!r.imported || r.restored) &&
        r.id.startsWith(scopePrefix) &&
        r.refs.includes(owner),
    )
    .sort(
      (a, b) =>
        b.created - a.created || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
}

async function readRaceIndexEntry(
  store: PlayerStore,
  player: PlayerId,
  key: string,
) {
  const row = await store.get(key);
  if (!row || (row.meta.imported && !row.meta.restored))
    throw Error('Sitzungsliste änderte sich. Seite neu laden.');
  const scope = decodeScope(row);
  if (!ownedByPlayer(scope.session.owner, player))
    throw Error('Rennresultat fehlt.');
  return scopedResult(store, scope);
}

export async function* playerRaceHistory(store: PlayerStore, player: PlayerId) {
  const refs = await playerRaceIndex(store, player);
  for (const meta of refs)
    yield await readRaceIndexEntry(store, player, meta.id);
}

export async function migrateLegacyRaces(
  store: PlayerStore,
  trustedLocalActor?: { driver: string; player: PlayerId },
) {
  const { revision } = await store.status();
  const prior = await store.get(migrationKey);
  if (prior) {
    const plan = decode<{ schema: string; count: number }>(prior);
    if (plan.schema !== 'arena.race-scope-migration.v1')
      throw Error('Unbekannte Migration.');
    return { migrated: plan.count, reused: true } as const;
  }
  if (trustedLocalActor) await readPlayer(store, trustedLocalActor.player);
  const writes: StoredObject[] = [];
  for (const meta of await store.list('record')) {
    if (
      meta.imported ||
      !meta.id.startsWith(resultPrefix) ||
      !sessionPattern.test(meta.id.slice(resultPrefix.length)) ||
      (await store.get(scopePrefix + meta.id.slice(resultPrefix.length)))
    )
      continue;
    const row = await store.get(meta.id);
    if (!row) throw Error('Altbestand änderte sich während der Vorschau.');
    const result = decode<RaceResult>(row);
    validateResult(result);
    const humans = result.config.roster.filter(
      (p) => p.driver.kind === 'human',
    );
    const proved =
      trustedLocalActor &&
      validPlayerId(trustedLocalActor.player) &&
      humans.length === 1 &&
      humans[0].id === trustedLocalActor.driver;
    const owner = proved
      ? { kind: 'profile' as const, id: trustedLocalActor.player }
      : { kind: 'legacyUnassigned' as const };
    const actor = humans.length
      ? 'human'
      : result.config.roster.some((p) => p.driver.kind === 'neural')
        ? 'ai'
        : 'fixture';
    writes.push(
      raceScopeObject(
        captureSessionOwner(owner, actor, result.session, result.configDigest),
        row,
      ),
    );
  }
  const plan = {
    schema: 'arena.race-scope-migration.v1',
    count: writes.length,
  };
  // Only additive links and the migration marker are published. Original
  // result bytes, checksums and IDs are outside the write set.
  await store.commit(
    [...writes, jsonObject('settings', migrationKey, plan, [], true)],
    { expectedRevision: revision },
  );
  return { migrated: plan.count, reused: false } as const;
}

export async function raceScopeBelongsTo(
  store: Pick<StorePort, 'get'>,
  session: string,
  player: PlayerId,
) {
  resultId(session);
  const scope = await store.get(scopePrefix + session);
  return (
    !!scope &&
    (!scope.meta.imported || scope.meta.restored) &&
    ownedByPlayer(decodeScope(scope).session.owner, player)
  );
}

export async function savePlayerAttempt(
  store: StorePort,
  session: RaceSession,
) {
  const identity = session.owner;
  const activity = session.activity;
  const phase = session.snapshot.phase;
  if (
    !identity ||
    identity.owner.kind !== 'profile' ||
    !activity ||
    (phase !== 'fault' && phase !== 'cancelled')
  )
    return;
  const category = playerRaceCategory(session.config);
  const fact: PlayerRaceFact = {
    session: session.id,
    category,
    verdict: phase === 'fault' ? 'fault' : 'abandoned',
    rank: null,
    started: activity.started,
    eligible: category === 'race',
    activity,
    validLaps: 0,
    contactClusters: 0,
    overtakes: 0,
  };
  await store.commit(
    [
      jsonObject(
        'settings',
        attemptPrefix + session.id,
        { schema: 'arena.race-attempt.v1', owner: identity, fact },
        ['settings:' + identity.owner.id],
        true,
      ),
    ],
    { remove: await closedMarker(store, session.id) },
  );
}

export async function playerStatistics(store: PlayerStore, player: PlayerId) {
  const facts: PlayerRaceFact[] = [];
  for await (const result of playerRaceHistory(store, player)) {
    const fact = playerRaceFact(result);
    if (fact) facts.push(fact);
  }
  for (const meta of await store.list('settings')) {
    if (
      meta.imported ||
      !meta.id.startsWith(attemptPrefix) ||
      !meta.refs.includes('settings:' + player)
    )
      continue;
    const row = await store.get(meta.id);
    if (!row || row.meta.imported) continue;
    const attempt = decode<{
      schema: string;
      owner: SessionOwner;
      fact: PlayerRaceFact;
    }>(row);
    if (
      attempt.schema !== 'arena.race-attempt.v1' ||
      attempt.owner.sessionId !== attempt.fact.session ||
      meta.id !== attemptPrefix + attempt.fact.session ||
      !ownedByPlayer(attempt.owner.owner, player)
    )
      throw Error('Ungültiger Abbruchbeleg.');
    facts.push(attempt.fact);
  }
  return summarizePlayerActivity(facts);
}
