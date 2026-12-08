import { canonical } from '../ai/schema';
import { freezeTree } from '../physics/vehicleTick';
import { fingerprint } from '../runtime/fingerprint';
import {
  academy,
  createTrack,
  type Track,
  type TrackDefinition,
} from './track';
import { apex, velocity } from './publicLayouts';

export interface TrackReference {
  readonly id: string;
  readonly version: string;
  readonly route: string;
  readonly geometryHash: string;
}

export interface PublicTrack extends TrackReference {
  readonly displayName: string;
  readonly geometryAlgorithm: string;
  readonly metadataVersion: number;
  readonly forwardOnly: true;
  readonly gridCapacity: number;
  readonly lapDeadline: number;
  readonly sectors: readonly number[];
  readonly geometry: Track;
}

export function geometryFingerprint(
  track: Track,
  route: string,
  algorithm: string,
) {
  const definition = Object.fromEntries(
    Object.entries(track.def).filter(
      ([key]) => key !== 'name' && key !== 'colors',
    ),
  );
  return fingerprint(
    canonical({
      algorithm,
      route,
      definition,
      gates: track.gates,
      barriers: track.barriers,
      ...(track.roadBoundaries ? { roadBoundaries: track.roadBoundaries } : {}),
    }),
  );
}

function trackEntry(
  input: TrackDefinition,
  geometryAlgorithm: string,
  lapDeadline: number,
): PublicTrack {
  const route = input.id + '.forward.v1';
  let geometry: Track | undefined;
  let hash: string | undefined;
  const compiled = () => (geometry ??= freezeTree(createTrack(input)));
  return Object.freeze({
    id: input.id,
    version: input.id + '.v1',
    route,
    displayName: input.name,
    metadataVersion: 1,
    forwardOnly: true as const,
    gridCapacity: 8,
    lapDeadline,
    geometryAlgorithm,
    get geometry() {
      return compiled();
    },
    get sectors() {
      return compiled().sectorStations;
    },
    get geometryHash() {
      return (hash ??= geometryFingerprint(
        compiled(),
        route,
        geometryAlgorithm,
      ));
    },
  });
}

export const publicTracks = Object.freeze([
  trackEntry(academy, 'arena.academy-analytic.v1', 120),
  trackEntry(velocity, 'arena.filleted-corridor.v1', 220),
  trackEntry(apex, 'arena.filleted-corridor.v1', 180),
]);

export function getPublicTrack(
  version = 'academy.v1',
  route = 'academy.forward.v1',
) {
  const match = publicTracks.find(
    (entry) => entry.version === version && entry.route === route,
  );
  if (!match) throw Error('Unsupported track contract');
  return match;
}
