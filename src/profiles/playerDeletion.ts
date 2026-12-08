import { decodeScope } from './raceData';
import { activePlayer, readPlayer, type PlayerStore } from './playerStore';
import type { PlayerId } from './ownership';

export async function previewPlayerDeletion(
  store: PlayerStore,
  player: PlayerId,
) {
  const { revision } = await store.status();
  const profile = await readPlayer(store, player);
  if (
    profile.lifecycle !== 'trash' ||
    (await activePlayer(store))?.id === player
  )
    throw Error(
      'Nur inaktive Spielerprofile im Papierkorb können endgültig gelöscht werden.',
    );

  const key = 'settings:' + player;
  const rows = await store.list();
  const byId = new Map(rows.map((row) => [row.id, row]));
  const remove = new Set([key]);
  const sessions = new Set<string>();
  for (const row of rows) {
    if (
      !row.refs.includes(key) ||
      row.refs.some((ref) => ref.startsWith('settings:player:') && ref !== key)
    )
      continue;
    if (row.id.startsWith('settings:race-scope:')) {
      const object = await store.get(row.id);
      if (!object) throw Error('Die Rennhistorie wurde inzwischen geändert.');
      const scope = decodeScope(object);
      if (
        scope.session.owner.kind !== 'profile' ||
        scope.session.owner.id !== player
      )
        throw Error('Der Rennnachweis passt nicht zum Spielerprofil.');
      if (byId.get(scope.result)?.checksum !== scope.checksum)
        throw Error('Der Ergebnisnachweis fehlt oder stimmt nicht überein.');
      sessions.add(scope.session.sessionId);
      remove.add(scope.result);
      remove.add(row.id);
    } else if (
      row.kind === 'settings' &&
      (row.id === 'settings:preferences:' + player ||
        row.id.startsWith('settings:race-pb-owner:' + player + ':') ||
        row.id.startsWith('settings:race-attempt:') ||
        row.id.startsWith('settings:race-interrupted:'))
    ) {
      remove.add(row.id);
    }
  }
  for (const row of rows) {
    if (row.kind === 'record' || row.kind === 'trace') {
      const lap = /^(?:record:race:|trace:race-ghost:)([a-f0-9-]{36}):/.exec(
        row.id,
      );
      if (lap && sessions.has(lap[1])) remove.add(row.id);
    }
  }
  const retained = rows.filter((row) =>
    remove.has(row.id)
      ? row.protected
      : row.refs.some((ref) => remove.has(ref)),
  );
  if ((await store.status()).revision !== revision)
    throw Error(
      'Der Speicher wurde inzwischen geändert. Bitte Vorschau neu laden.',
    );
  return {
    player,
    revision,
    remove: [...remove].sort(),
    bytes: [...remove].reduce((sum, id) => sum + (byId.get(id)?.size ?? 0), 0),
    retained: retained.map(({ id, kind }) => ({ id, kind })),
  };
}

export async function deletePlayer(
  store: PlayerStore,
  player: PlayerId,
  revision: number,
) {
  const current = await previewPlayerDeletion(store, player);
  if (current.revision !== revision)
    throw Error('Die Löschvorschau ist veraltet. Bitte erneut prüfen.');
  if (current.retained.length > 0)
    throw Error(
      'Geschützte Daten oder weitere Verweise verhindern die Löschung.',
    );
  await store.commit([], {
    expectedRevision: revision,
    remove: current.remove,
  });
}
