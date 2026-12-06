import { freezeTree } from '../physics/vehicleTick';

export type PlayerId = `player:${string}`;

export type OwnerRef =
  | { readonly kind: 'profile'; readonly id: PlayerId }
  | { readonly kind: 'installation' }
  | { readonly kind: 'guest' }
  | { readonly kind: 'legacyUnassigned' }
  | { readonly kind: 'research' };

export type DriverKind = 'human' | 'ai' | 'fixture';

export interface SessionOwner {
  readonly schema: 'arena.session-owner.v1';
  readonly owner: OwnerRef;
  readonly actorKind: DriverKind;
  readonly sessionId: string;
  readonly configHash: string;
}

export function validPlayerId(id: unknown): id is PlayerId {
  return (
    typeof id === 'string' &&
    /^player:[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)
  );
}

export function validateOwner(owner: OwnerRef) {
  switch (owner.kind) {
    case 'profile':
      if (validPlayerId(owner.id) && Object.keys(owner).length === 2) return;
      break;
    case 'installation':
    case 'guest':
    case 'legacyUnassigned':
    case 'research':
      if (Object.keys(owner).length === 1) return;
  }
  throw Error('Ungültiger Eigentümer.');
}

export function captureSessionOwner(
  owner: OwnerRef,
  actorKind: DriverKind,
  sessionId: string,
  configHash: string,
): SessionOwner {
  validateOwner(owner);
  if (!sessionId || !/^[a-f0-9]{64}$/.test(configHash)) {
    throw Error('Ungültiger Sitzungsvertrag.');
  }
  return freezeTree({
    schema: 'arena.session-owner.v1',
    owner: structuredClone(owner),
    actorKind,
    sessionId,
    configHash,
  });
}

export function ownedByPlayer(owner: OwnerRef, id: PlayerId) {
  return owner.kind === 'profile' && owner.id === id;
}

// The namespace is local. Future progression records identify their contract
// explicitly and can derive state from a retained achievement witness.
export interface MilestoneRef {
  readonly schema: 'arena.player-milestone.v1';
  readonly profile: PlayerId;
  readonly milestoneVersion: number;
  readonly milestoneId: string;
}
