import { canonical } from '../ai/schema';
import { fingerprint } from '../runtime/fingerprint';
import type { Draft } from '../runtime/runConfig';
import { decode, jsonObject, type StorePort } from '../storage/objects';
import {
  captureSessionOwner,
  validateOwner,
  type PlayerId,
  type SessionOwner,
} from './ownership';

const key = (run: string) => 'settings:training-owner:' + run;

export function trainingOwner(player: PlayerId, run: string, draft: Draft) {
  return captureSessionOwner(
    { kind: 'profile', id: player },
    'ai',
    run,
    fingerprint(canonical(draft)),
  );
}

export function trainingOwnerObject(owner: SessionOwner) {
  if (owner.owner.kind !== 'profile' || owner.actorKind !== 'ai')
    throw Error('Ungültiger Trainingsbesitzer.');
  const id = owner.sessionId;
  return jsonObject(
    'settings',
    key(id),
    owner,
    ['run:' + id, 'settings:' + owner.owner.id],
    true,
  );
}

export async function readTrainingOwner(
  db: Pick<StorePort, 'get'>,
  run: string,
) {
  const row = await db.get(key(run));
  if (!row || (row.meta.imported && !row.meta.restored)) return;
  const owner = decode<SessionOwner>(row);
  if (
    owner.schema !== 'arena.session-owner.v1' ||
    owner.sessionId !== run ||
    owner.actorKind !== 'ai' ||
    owner.owner.kind !== 'profile' ||
    !row.meta.refs.includes('run:' + run) ||
    !row.meta.refs.includes('settings:' + owner.owner.id)
  )
    throw Error('Ungültiger Trainingsbesitzer.');
  validateOwner(owner.owner);
  return owner;
}
