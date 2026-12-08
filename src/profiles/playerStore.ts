import type { TrainingDatabase } from '../storage/database';
import { decode, jsonObject, type StoredObject } from '../storage/objects';
import { resources, type ResourceProfile } from '../runtime/compute';
import { fingerprint } from '../runtime/fingerprint';
import { validPlayerId, type PlayerId } from './ownership';

export type PlayerStore = Pick<
  TrainingDatabase,
  'status' | 'list' | 'get' | 'commit'
>;

type Lifecycle = 'active' | 'archived' | 'trash';

export interface PlayerProfile {
  readonly schema: 'arena.player-profile.v1';
  readonly id: PlayerId;
  readonly displayName: string;
  readonly avatarRef?: string;
  readonly createdAt: number;
  readonly lifecycle: Lifecycle;
  readonly revision: number;
}

export interface PlayerPreferences {
  readonly schema: 'arena.player-preferences.v1';
  readonly player: PlayerId;
  readonly steeringSensitivity: number;
  readonly camera: 'Follow' | 'Übersicht' | 'Frei';
  readonly reducedMotion: boolean;
}

export interface DevicePreferences {
  readonly schema: 'arena.device-preferences.v1';
  readonly resourceProfile: ResourceProfile;
  readonly custom?: { readonly workers: number; readonly managedMiB: number };
  readonly renderer: 'low' | 'normal';
}

export interface ModelAccess {
  readonly schema: 'arena.player-model.v1';
  readonly version: string;
  readonly owner: PlayerId;
  readonly sharedWith: readonly PlayerId[];
}

const playerKey = (id: PlayerId) => 'settings:' + id;
const preferenceKey = (id: PlayerId) => 'settings:preferences:' + id;
const accessKey = (version: string) =>
  'settings:model-access:' + fingerprint(version);
const defaultKey = 'settings:default-player';
const deviceKey = 'settings:player-device';

function validDisplayName(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value === value.trim() &&
    !!value &&
    [...value].length <= 64
  );
}

export function checkPlayer(row: StoredObject): PlayerProfile {
  const p = decode<PlayerProfile>(row);
  if (
    row.meta.kind !== 'settings' ||
    p.schema !== 'arena.player-profile.v1' ||
    !validPlayerId(p.id) ||
    row.meta.id !== playerKey(p.id) ||
    !validDisplayName(p.displayName) ||
    (p.avatarRef !== undefined && !/^[a-zA-Z0-9_-]{1,48}$/.test(p.avatarRef)) ||
    !Number.isSafeInteger(p.createdAt) ||
    p.createdAt < 1 ||
    !['active', 'archived', 'trash'].includes(p.lifecycle) ||
    !Number.isSafeInteger(p.revision) ||
    p.revision < 0 ||
    Object.keys(p).some(
      (k) =>
        ![
          'schema',
          'id',
          'displayName',
          'avatarRef',
          'createdAt',
          'lifecycle',
          'revision',
        ].includes(k),
    )
  )
    throw Error('Ungültiges Spielerprofil.');
  return p;
}

function playerObject(p: PlayerProfile) {
  const row = jsonObject('settings', playerKey(p.id), p, [], true);
  checkPlayer(row);
  return row;
}

function newPlayer(displayName: string, avatarRef?: string): PlayerProfile {
  return {
    schema: 'arena.player-profile.v1',
    id: `player:${crypto.randomUUID()}`,
    displayName: displayName.trim(),
    ...(avatarRef === undefined ? {} : { avatarRef }),
    createdAt: Date.now(),
    lifecycle: 'active',
    revision: 0,
  };
}

export async function readPlayer(
  store: Pick<PlayerStore, 'get'>,
  id: PlayerId,
) {
  const row = validPlayerId(id) && (await store.get(playerKey(id)));
  if (!row) throw Error('Spielerprofil fehlt.');
  return checkPlayer(row);
}

export async function listPlayers(store: PlayerStore) {
  const rows = await store.list('settings');
  return Promise.all(
    rows
      .filter(
        (r) =>
          r.id.startsWith('settings:player:') && (!r.imported || r.restored),
      )
      .sort((a, b) => a.created - b.created || a.id.localeCompare(b.id))
      .map((r) =>
        readPlayer(store, r.id.slice('settings:'.length) as PlayerId),
      ),
  );
}

export async function addPlayer(
  store: PlayerStore,
  displayName: string,
  avatarRef?: string,
) {
  const p = newPlayer(displayName, avatarRef);
  await store.commit([playerObject(p)]);
  return p;
}

export async function activePlayer(store: PlayerStore) {
  const existing = await store.get(defaultKey);
  if (!existing) return null;
  const pointer = decode<{ schema: string; id: PlayerId }>(existing);
  if (
    pointer.schema !== 'arena.default-player.v1' ||
    !validPlayerId(pointer.id)
  )
    throw Error('Ungültiges Standardprofil.');
  return readPlayer(store, pointer.id);
}

function activeObject(id: PlayerId) {
  return jsonObject(
    'settings',
    defaultKey,
    { schema: 'arena.default-player.v1', id },
    [playerKey(id)],
    true,
  );
}

export async function selectPlayer(store: PlayerStore, id: PlayerId) {
  const { revision } = await store.status();
  const player = await readPlayer(store, id);
  if (player.lifecycle !== 'active') throw Error('Spielerprofil ist inaktiv.');
  await store.commit([activeObject(id)], {
    expectedRevision: revision,
    replace: [defaultKey],
  });
  return player;
}

export async function ensureDefaultPlayer(store: PlayerStore) {
  const { revision } = await store.status();
  const current = await activePlayer(store);
  if (current) return current;
  const p = newPlayer('Spieler');
  await store.commit([playerObject(p), activeObject(p.id)], {
    expectedRevision: revision,
  });
  return p;
}

export async function changePlayerLifecycle(
  store: PlayerStore,
  id: PlayerId,
  expected: number,
  lifecycle: Lifecycle,
) {
  const { revision } = await store.status();
  const player = await readPlayer(store, id);
  if (player.revision !== expected)
    throw Error('Spielerprofil wurde inzwischen geändert.');
  if (lifecycle !== 'active' && (await activePlayer(store))?.id === id)
    throw Error('Zuerst ein anderes Profil auswählen.');
  if (
    lifecycle !== 'active' &&
    (await store.get('settings:race-pending'))?.meta.refs.includes(
      playerKey(id),
    )
  )
    throw Error('Eine aktive Rennsitzung verwendet dieses Profil.');
  const next = { ...player, lifecycle, revision: player.revision + 1 };
  await store.commit([playerObject(next)], {
    expectedRevision: revision,
    replace: [playerKey(id)],
  });
  return next;
}

export async function renamePlayer(
  store: PlayerStore,
  id: PlayerId,
  expected: number,
  name: string,
) {
  const { revision } = await store.status();
  const current = await readPlayer(store, id);
  if (current.revision !== expected || current.lifecycle === 'trash')
    throw Error('Spielerprofil wurde inzwischen geändert.');
  const next = {
    ...current,
    displayName: name.trim(),
    revision: current.revision + 1,
  };
  await store.commit([playerObject(next)], {
    expectedRevision: revision,
    replace: [playerKey(id)],
  });
  return next;
}

function defaultPreferences(player: PlayerId): PlayerPreferences {
  return {
    schema: 'arena.player-preferences.v1',
    player,
    steeringSensitivity: 1,
    camera: 'Follow',
    reducedMotion: false,
  };
}

export function checkPreferences(p: PlayerPreferences, id: PlayerId) {
  if (
    p.schema !== 'arena.player-preferences.v1' ||
    p.player !== id ||
    typeof p.reducedMotion !== 'boolean' ||
    !Number.isFinite(p.steeringSensitivity) ||
    p.steeringSensitivity < 0.5 ||
    p.steeringSensitivity > 1.5 ||
    !['Follow', 'Übersicht', 'Frei'].includes(p.camera) ||
    Object.keys(p).length !== 5
  )
    throw Error('Ungültige Spielereinstellungen.');
  return p;
}

export async function readPlayerPreferences(store: PlayerStore, id: PlayerId) {
  await readPlayer(store, id);
  const row = await store.get(preferenceKey(id));
  return row
    ? checkPreferences(decode<PlayerPreferences>(row), id)
    : defaultPreferences(id);
}

export async function savePlayerPreferences(
  store: PlayerStore,
  p: PlayerPreferences,
) {
  const { revision } = await store.status();
  const player = await readPlayer(store, p.player);
  if (player.lifecycle !== 'active') throw Error('Spielerprofil ist inaktiv.');
  const key = preferenceKey(p.player);
  await store.commit(
    [
      jsonObject(
        'settings',
        key,
        checkPreferences(p, p.player),
        [playerKey(p.player)],
        true,
      ),
    ],
    { expectedRevision: revision, replace: [key] },
  );
}

export function validateDevicePreferences(
  p: DevicePreferences,
  hardware: number,
) {
  if (
    p.schema !== 'arena.device-preferences.v1' ||
    !['Eco', 'Balanced', 'Performance', 'Custom'].includes(p.resourceProfile) ||
    !['low', 'normal'].includes(p.renderer) ||
    (p.resourceProfile === 'Custom') !== (p.custom !== undefined) ||
    (p.custom && Object.keys(p.custom).length !== 2) ||
    Object.keys(p).length !== (p.custom ? 4 : 3)
  )
    throw Error('Ungültige Geräteeinstellungen.');
  resources(hardware, p.resourceProfile, p.custom);
  return p;
}

export async function saveDevicePreferences(
  store: PlayerStore,
  p: DevicePreferences,
  hardware: number,
) {
  await store.commit(
    [
      jsonObject(
        'settings',
        deviceKey,
        validateDevicePreferences(p, hardware),
        [],
        true,
      ),
    ],
    { replace: [deviceKey] },
  );
}

export async function readDevicePreferences(
  store: PlayerStore,
  hardware: number,
) {
  const row = await store.get(deviceKey);
  return row
    ? validateDevicePreferences(decode<DevicePreferences>(row), hardware)
    : ({
        schema: 'arena.device-preferences.v1',
        resourceProfile: 'Balanced',
        renderer: 'normal',
      } as const);
}

export async function modelAccess(
  store: Pick<PlayerStore, 'get'>,
  version: string,
) {
  const object = await store.get(version);
  if (object?.meta.kind !== 'version') throw Error('Modellversion fehlt.');
  if (object.meta.protected) return { kind: 'installation' } as const;
  const entry = await store.get(accessKey(version));
  if (!entry) return { kind: 'legacyUnassigned' } as const;
  const access = decode<ModelAccess>(entry);
  if (
    access.schema !== 'arena.player-model.v1' ||
    access.version !== version ||
    !validPlayerId(access.owner) ||
    !Array.isArray(access.sharedWith) ||
    access.sharedWith.some((id) => !validPlayerId(id) || id === access.owner) ||
    new Set(access.sharedWith).size !== access.sharedWith.length
  )
    throw Error('Ungültige Modellfreigabe.');
  return { kind: 'profile', access } as const;
}

export async function setModelAccess(
  store: PlayerStore,
  version: string,
  player: PlayerId,
  sharedWith: readonly PlayerId[],
) {
  const { revision } = await store.status();
  const current = await modelAccess(store, version);
  if (
    current.kind === 'installation' ||
    (current.kind === 'profile' && current.access.owner !== player)
  )
    throw Error(
      'Die Modellversion ist schreibgeschützt oder gehört einem anderen Profil.',
    );
  const sharing = [...new Set(sharedWith)].filter((id) => id !== player).sort();
  const previous = current.kind === 'profile' ? current.access.sharedWith : [];
  const checked = [player, ...sharing.filter((id) => !previous.includes(id))];
  for (const id of checked)
    if ((await readPlayer(store, id)).lifecycle !== 'active')
      throw Error('Ein beteiligtes Spielerprofil ist inaktiv.');
  const value = modelAccessObject(version, player, sharing);
  await store.commit([value], {
    expectedRevision: revision,
    replace: [value.meta.id],
  });
}

export function modelAccessObject(
  version: string,
  owner: PlayerId,
  sharedWith: readonly PlayerId[] = [],
) {
  const data: ModelAccess = {
    schema: 'arena.player-model.v1',
    version,
    owner,
    sharedWith,
  };
  return jsonObject(
    'settings',
    accessKey(version),
    data,
    [version, ...[owner, ...sharedWith].map(playerKey)],
    true,
  );
}

export async function canUseModel(
  store: Pick<PlayerStore, 'get'>,
  version: string,
  player?: PlayerId,
) {
  const current = await modelAccess(store, version);
  return (
    current.kind !== 'profile' ||
    (player !== undefined &&
      (current.access.owner === player ||
        current.access.sharedWith.includes(player)))
  );
}
