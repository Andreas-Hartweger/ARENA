import { decode, type ObjectMeta, type StoredObject } from '../storage/objects';
import {
  exportPackage,
  importPackage,
  previewPackage,
  type TransferStore,
} from '../storage/transfer';
import { validPlayerId, type PlayerId } from './ownership';
import {
  checkPlayer,
  checkPreferences,
  modelAccess,
  validateDevicePreferences,
  type DevicePreferences,
  type ModelAccess,
  type PlayerPreferences,
} from './playerStore';
import { decodeScope } from './raceData';

async function rootsForPlayer(
  store: TransferStore,
  all: readonly ObjectMeta[],
  player: PlayerId,
) {
  const key = 'settings:' + player;
  const roots = new Set([key]);
  const races = new Set<string>();
  for (const row of all) {
    if (
      !row.refs.includes(key) ||
      (!(row.kind === 'series' && row.id.startsWith('series:race:')) &&
        !/^settings:(preferences:player:|race-scope:|race-pb-owner:|race-attempt:|model-access:|training-owner:)/.test(
          row.id,
        ))
    )
      continue;
    if (
      row.id.startsWith('settings:model-access:') &&
      row.refs.some((ref) => ref.startsWith('settings:player:') && ref !== key)
    ) {
      // A shared version can travel without disclosing the other players' profiles.
      for (const ref of row.refs)
        if (ref.startsWith('version:')) roots.add(ref);
      continue;
    }
    roots.add(row.id);
    for (const ref of row.refs)
      if (
        ref.startsWith('record:race:') &&
        !ref.slice('record:race:'.length).includes(':')
      )
        races.add(ref);
  }
  for (const row of all) {
    if (
      row.id.startsWith('record:race:') &&
      row.refs.some((ref) => races.has(ref))
    )
      roots.add(row.id);
  }
  const accessByVersion = new Map<string, ModelAccess>();
  for (const row of all) {
    if (!row.id.startsWith('settings:model-access:') || !roots.has(row.id))
      continue;
    const version = row.refs.find((ref) => ref.startsWith('version:'));
    if (!version) throw Error('Modellreferenz der Profilsicherung fehlt.');
    const access = await modelAccess(store, version);
    if (access.kind === 'profile' && access.access.owner === player)
      accessByVersion.set(version, access.access);
  }
  for (const row of all) {
    if (row.kind !== 'profile') continue;
    const versions = row.refs.filter((ref) => ref.startsWith('version:'));
    if (
      versions.length > 0 &&
      versions.every((version) => accessByVersion.has(version))
    )
      roots.add(row.id);
  }
  return [...roots].sort();
}

export async function exportProfileBackup(
  store: TransferStore,
  player?: PlayerId,
) {
  const rows = await store.list();
  const roots = player
    ? await rootsForPlayer(store, rows, player)
    : rows
        .filter(
          (r) => r.root && r.kind !== 'pin' && r.id !== 'settings:race-pending',
        )
        .map((r) => r.id)
        .sort();
  return exportPackage(store, 'backup', roots, 'arena.profiles-tracks.v1');
}

async function validatePersonalEntry(
  row: StoredObject,
  read: (id: string) => Promise<StoredObject | undefined>,
  hardware: number,
) {
  const { id, kind, refs } = row.meta;
  if (kind !== 'settings') return;
  if (id.startsWith('settings:player:')) {
    checkPlayer(row);
  } else if (id.startsWith('settings:preferences:player:')) {
    const player = id.slice('settings:preferences:'.length);
    if (!validPlayerId(player) || !refs.includes('settings:' + player))
      throw Error('Profilreferenz fehlt.');
    checkPreferences(decode<PlayerPreferences>(row), player);
  } else if (id === 'settings:player-device') {
    validateDevicePreferences(decode<DevicePreferences>(row), hardware);
  } else if (id.startsWith('settings:race-scope:')) {
    const scope = decodeScope(row);
    const result = await read(scope.result);
    if (
      !refs.includes(scope.result) ||
      scope.checksum !== result?.meta.checksum ||
      (scope.session.owner.kind === 'profile' &&
        !refs.includes('settings:' + scope.session.owner.id))
    )
      throw Error('Ergebnisnachweis der Profilsicherung fehlt.');
  } else if (id.startsWith('settings:model-access:')) {
    const access = decode<ModelAccess>(row);
    if (
      access.schema !== 'arena.player-model.v1' ||
      !validPlayerId(access.owner) ||
      !Array.isArray(access.sharedWith) ||
      access.sharedWith.some((p) => !validPlayerId(p)) ||
      !refs.includes(access.version) ||
      ![access.owner, ...access.sharedWith].every((p) =>
        refs.includes('settings:' + p),
      )
    )
      throw Error('Ungültige Modellfreigabe in der Profilsicherung.');
  } else if (id === 'settings:race-pending') {
    throw Error('Aktive Rennsitzungen können nicht wiederhergestellt werden.');
  }
}

export async function previewProfileBackup(
  store: TransferStore,
  file: Blob,
  hardware: number,
) {
  const preview = await previewPackage(store, file);
  if (preview.manifest.type !== 'backup')
    throw Error('Eine ARENA-Sicherung auswählen.');
  for (const e of preview.manifest.entries) {
    if (e.role === 'settings')
      await validatePersonalEntry(
        (await preview.item(e.id))!,
        preview.item,
        hardware,
      );
  }
  return {
    preview,
    bytes: file.size,
    objects: preview.manifest.entries.length,
    profiles: preview.manifest.entries.filter((r) =>
      r.id.startsWith('settings:player:'),
    ).length,
    conflicts: preview.conflicts,
  };
}

export async function restoreProfileBackup(
  store: TransferStore,
  summary: Awaited<ReturnType<typeof previewProfileBackup>>,
  confirmed: boolean,
) {
  if (!confirmed)
    throw Error('Wiederherstellung benötigt eine ausdrückliche Bestätigung.');
  return importPackage(store, summary.preview, false, true);
}
