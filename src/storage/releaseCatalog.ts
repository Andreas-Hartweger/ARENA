import type { Capability } from '../research/validation';
import type { ModelFreeze, PromotionReview } from './capabilities';
import starter from './releases/Starter-db2a795efa0c550640bc7e3047b4fe0e93d71632a6c920cbcf69defc8a5d06bc.json' with { type: 'json' };

export interface ReleasedModel {
  freeze: ModelFreeze;
  review: PromotionReview;
  packageUrl: string;
  packageSHA256: string;
  evidenceUrl: string;
  evidenceSHA256: string;
}

// Release entries are reviewed repository assets. User-imported metadata cannot add an entry.
export const releaseCatalog: Readonly<
  Partial<Record<Capability, ReleasedModel>>
> = Object.freeze({
  Starter: {
    ...starter.release,
    freeze: starter.release.freeze as ModelFreeze,
    packageUrl: new URL(
      './releases/db2a795efa0c550640bc7e3047b4fe0e93d71632a6c920cbcf69defc8a5d06bc.arena-model',
      import.meta.url,
    ).href,
    evidenceUrl: new URL(
      './releases/db2a795efa0c550640bc7e3047b4fe0e93d71632a6c920cbcf69defc8a5d06bc.validation.json',
      import.meta.url,
    ).href,
  },
});
