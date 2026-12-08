import { describe, expect, it } from 'vitest';
import {
  deletePlayer,
  previewPlayerDeletion,
} from '../../src/profiles/playerDeletion';
import { defaultDraft } from '../../src/runtime/runConfig';
import {
  createModel,
  readVersion,
  requireModelEditor,
  saveVersion,
  visibleModels,
} from '../../src/storage/library';
import {
  captureSessionOwner,
  ownedByPlayer,
} from '../../src/profiles/ownership';
import {
  addPlayer,
  changePlayerLifecycle,
  ensureDefaultPlayer,
  listPlayers,
  modelAccess,
  readDevicePreferences,
  readPlayerPreferences,
  renamePlayer,
  saveDevicePreferences,
  savePlayerPreferences,
  setModelAccess,
  type PlayerStore,
} from '../../src/profiles/playerStore';
import {
  jsonObject,
  type StoredObject,
  type WriteOptions,
} from '../../src/storage/objects';

import {
  migrateLegacyRaces,
  raceScopeObject,
  playerRaces,
  readPlayerRace,
} from '../../src/profiles/raceData';
import { defaultSetup, modeConfig } from '../../src/racing/modes';
import { RaceSession } from '../../src/racing/session';
import { saveRace } from '../../src/racing/persistence';
import type { OwnerRef } from '../../src/profiles/ownership';

import {
  exportProfileBackup,
  previewProfileBackup,
  restoreProfileBackup,
} from '../../src/profiles/backup';

class ProfileFixture implements PlayerStore {
  objects = new Map<string, StoredObject>();
  revision = 0;
  staged = new Map<string, Map<string, StoredObject>>();
  async status() {
    return {
      owner: 'fixture',
      epoch: 1,
      revision: this.revision,
      total: 0,
      budget: 1024 ** 3,
    };
  }
  async list(kind?: StoredObject['meta']['kind']) {
    return [...this.objects.values()]
      .map((row) => row.meta)
      .filter((meta) => !kind || meta.kind === kind);
  }
  async get(id: string) {
    return structuredClone(this.objects.get(id));
  }
  async stage(id: string, row: StoredObject) {
    const batch = this.staged.get(id) ?? new Map<string, StoredObject>();
    batch.set(row.meta.id, structuredClone(row));
    this.staged.set(id, batch);
  }
  async discardStage(id: string) {
    this.staged.delete(id);
  }
  async commit(
    values: readonly StoredObject[],
    options: WriteOptions = {},
    batch?: { id: string; keys: readonly string[] },
  ) {
    const rows = [...values];
    for (const key of batch?.keys ?? []) {
      const row = this.staged.get(batch!.id)?.get(key);
      if (!row) throw Error('Missing staged object');
      rows.push(row);
    }
    if (
      options.expectedRevision !== undefined &&
      options.expectedRevision !== this.revision
    )
      throw Error('Stale writer or revision');
    const next = new Map(this.objects);
    for (const row of rows) {
      const existing = next.get(row.meta.id);
      if (existing && !options.replace?.includes(row.meta.id)) {
        if (existing.meta.checksum !== row.meta.checksum)
          throw Error('Immutable ID conflict');
        continue;
      }
      next.set(row.meta.id, structuredClone(row));
    }
    for (const id of options.remove ?? []) next.delete(id);
    for (const row of rows) {
      if (row.meta.refs.some((key) => !next.has(key)))
        throw Error('Referenced object missing');
    }
    this.objects = next;
    return ++this.revision;
  }
}

describe('local profile contracts', () => {
  it('creates one default, keeps UUIDs stable on rename and isolates preferences', async () => {
    const db = new ProfileFixture();
    const a = await ensureDefaultPlayer(db);
    expect(await ensureDefaultPlayer(db)).toEqual(a);
    const b = await addPlayer(db, 'Zweiter');
    expect((await listPlayers(db)).map((r) => r.id).sort()).toEqual(
      [a.id, b.id].sort(),
    );
    await savePlayerPreferences(db, {
      ...(await readPlayerPreferences(db, a.id)),
      camera: 'Frei',
    });
    const updated = await renamePlayer(db, a.id, a.revision, 'Erster');
    expect(updated).toMatchObject({
      id: a.id,
      displayName: 'Erster',
      revision: 1,
    });
    expect((await readPlayerPreferences(db, a.id)).camera).toBe('Frei');
    expect((await readPlayerPreferences(db, b.id)).camera).toBe('Follow');
    await expect(renamePlayer(db, a.id, a.revision, 'Stale')).rejects.toThrow();
  });

  it('validates device resources against local hardware and keeps the scope separate', async () => {
    const db = new ProfileFixture();
    const a = await addPlayer(db, 'Erster');
    const device = {
      schema: 'arena.device-preferences.v1',
      resourceProfile: 'Custom',
      custom: { workers: 4, managedMiB: 512 },
      renderer: 'low',
    } as const;
    await expect(saveDevicePreferences(db, device, 4)).rejects.toThrow();
    await saveDevicePreferences(db, device, 8);
    await expect(readDevicePreferences(db, 4)).rejects.toThrow();
    expect((await readPlayerPreferences(db, a.id)).steeringSensitivity).toBe(1);
  });

  it('shares one immutable version and its references without transferring ownership', async () => {
    const db = new ProfileFixture();
    const a = await addPlayer(db, 'Erster');
    const b = await addPlayer(db, 'Zweiter');
    const version = jsonObject('version', 'version:fixture', {});
    const official = jsonObject(
      'version',
      'version:official',
      {},
      [],
      true,
      true,
    );
    await db.commit([version, official]);
    await setModelAccess(db, version.meta.id, a.id, [b.id]);
    expect(await modelAccess(db, version.meta.id)).toMatchObject({
      kind: 'profile',
      access: { owner: a.id, sharedWith: [b.id] },
    });
    expect(await db.get(version.meta.id)).toEqual(version);
    expect(await modelAccess(db, official.meta.id)).toEqual({
      kind: 'installation',
    });
    await expect(
      setModelAccess(db, official.meta.id, a.id, []),
    ).rejects.toThrow();
    await expect(
      setModelAccess(db, version.meta.id, b.id, []),
    ).rejects.toThrow();
  });

  it('commits private models and versions with ownership while sharing only the selected version', async () => {
    const db = new ProfileFixture();
    const a = await ensureDefaultPlayer(db);
    const b = await addPlayer(db, 'Second');
    const draft = defaultDraft();
    const model = await createModel(db, 'Personal', draft, undefined, 8, a.id);
    expect(await visibleModels(db, b.id)).toEqual([]);
    expect(await visibleModels(db)).toEqual([]);
    await setModelAccess(db, model.active, a.id, [b.id]);
    expect(await visibleModels(db, b.id)).toEqual([{ ...model, records: [] }]);
    await expect(requireModelEditor(db, model.id, b.id)).rejects.toThrow();

    const { genome } = await readVersion(db, model.active);
    const revision = db.revision;
    await expect(
      saveVersion(
        db,
        model.id,
        genome,
        draft,
        'champion',
        'candidate',
        undefined,
        b.id,
      ),
    ).rejects.toThrow();
    expect(db.revision).toBe(revision);
    const next = await saveVersion(
      db,
      model.id,
      genome,
      draft,
      'champion',
      'candidate',
      undefined,
      a.id,
    );
    expect(await modelAccess(db, next.id)).toMatchObject({
      kind: 'profile',
      access: { owner: a.id, sharedWith: [] },
    });
    expect(next.genome).toBe(
      (await readVersion(db, model.active)).version.genome,
    );
    expect((await visibleModels(db, b.id))[0].versions).toEqual([model.active]);
    expect((await visibleModels(db, a.id))[0].versions).toEqual([
      model.active,
      next.id,
    ]);
  });

  it('freezes the actor separately from the owner and gives guests no profile', async () => {
    const db = new ProfileFixture();
    const a = await addPlayer(db, 'Erster');
    const owner = { kind: 'profile', id: a.id } as const;
    const frozen = captureSessionOwner(owner, 'ai', 'session', 'a'.repeat(64));
    expect(frozen.actorKind).toBe('ai');
    expect(frozen.owner).not.toBe(owner);
    expect(Object.isFrozen(frozen.owner)).toBe(true);
    expect(ownedByPlayer({ kind: 'guest' }, a.id)).toBe(false);
  });
});

function completedDrive(owner?: OwnerRef) {
  const race = new RaceSession(
    modeConfig(defaultSetup('free'), [], new Set(), 8),
    undefined,
    owner,
  );
  race.command({ session: race.id, sequence: 1, action: { kind: 'start' } });
  for (let i = 0; i < 181; i++) race.tick();
  race.command({ session: race.id, sequence: 2, action: { kind: 'finish' } });
  return race;
}

it('commits results and their frozen ownership once and rejects cross-profile and guest access', async () => {
  const db = new ProfileFixture();
  const a = await addPlayer(db, 'Owner');
  const b = await addPlayer(db, 'Other');
  const race = completedDrive({ kind: 'profile', id: a.id });
  const result = await saveRace(db, race);
  expect(await saveRace(db, race)).toBe(result);
  expect((await playerRaces(db, a.id)).items).toEqual([race.result]);
  expect((await playerRaces(db, b.id)).items).toEqual([]);
  await expect(readPlayerRace(db, b.id, race.id)).rejects.toThrow();
  expect(await readPlayerRace(db, a.id, race.id)).toEqual(race.result);
  const guest = completedDrive({ kind: 'guest' });
  await expect(saveRace(db, guest)).rejects.toThrow();
  expect((await playerRaces(db, a.id)).items).toHaveLength(1);
});

it('previews profile deletion, protects retained dependencies, and fences a confirmed removal', async () => {
  const db = new ProfileFixture();
  const active = await ensureDefaultPlayer(db);
  const disposable = await addPlayer(db, 'Delete');
  const owner = { kind: 'profile', id: disposable.id } as const;
  const race = completedDrive(owner);
  const result = await saveRace(db, race);
  const keep = await saveRace(
    db,
    completedDrive({ kind: 'profile', id: active.id }),
  );
  await expect(previewPlayerDeletion(db, active.id)).rejects.toThrow();
  const archived = await changePlayerLifecycle(
    db,
    disposable.id,
    disposable.revision,
    'archived',
  );
  await expect(previewPlayerDeletion(db, disposable.id)).rejects.toThrow();
  await changePlayerLifecycle(db, disposable.id, archived.revision, 'trash');

  const pinned = jsonObject('pin', 'pin:fixture', {}, [result], true, true);
  await db.commit([pinned]);
  const blocked = await previewPlayerDeletion(db, disposable.id);
  expect(blocked.retained).toEqual([{ id: pinned.meta.id, kind: 'pin' }]);
  await expect(
    deletePlayer(db, disposable.id, blocked.revision),
  ).rejects.toThrow();
  expect(await db.get(result)).toBeDefined();

  const separate = new ProfileFixture();
  const other = await addPlayer(separate, 'Delete');
  const otherResult = await saveRace(
    separate,
    completedDrive({ kind: 'profile', id: other.id }),
  );
  const toKeep = await saveRace(separate, completedDrive());
  await changePlayerLifecycle(separate, other.id, other.revision, 'trash');
  const stale = await previewPlayerDeletion(separate, other.id);
  await addPlayer(separate, 'Late');
  await expect(
    deletePlayer(separate, other.id, stale.revision),
  ).rejects.toThrow();
  const current = await previewPlayerDeletion(separate, other.id);
  expect(current.remove).toContain(otherResult);
  await deletePlayer(separate, other.id, current.revision);
  expect(await separate.get(otherResult)).toBeUndefined();
  expect(await separate.get(toKeep)).toBeDefined();
  expect(await db.get(keep)).toBeDefined();
});

it('lists a retained shared model as a profile deletion dependency', async () => {
  const db = new ProfileFixture();
  const owner = await ensureDefaultPlayer(db);
  const partner = await addPlayer(db, 'Shared model recipient');
  const model = await createModel(
    db,
    'Shared model',
    defaultDraft(),
    undefined,
    8,
    owner.id,
  );
  await setModelAccess(db, model.active, owner.id, [partner.id]);
  await changePlayerLifecycle(db, partner.id, partner.revision, 'trash');
  const preview = await previewPlayerDeletion(db, partner.id);
  expect(preview.retained).toEqual([
    expect.objectContaining({
      kind: 'settings',
      id: expect.stringMatching(/^settings:model-access:/),
    }),
  ]);
  await expect(
    deletePlayer(db, partner.id, preview.revision),
  ).rejects.toThrow();
  expect((await visibleModels(db, owner.id)).map(({ id }) => id)).toEqual([
    model.id,
  ]);
});

it('migrates only explicitly attributable legacy results without modifying original bytes', async () => {
  const legacy = completedDrive();
  const db = new ProfileFixture();
  const owner = await addPlayer(db, 'Owner');
  const originalId = await saveRace(db, legacy);
  const original = await db.get(originalId);
  const driver = legacy.config.roster[0].id;
  expect(await migrateLegacyRaces(db, { driver, player: owner.id })).toEqual({
    migrated: 1,
    reused: false,
  });
  expect(await migrateLegacyRaces(db)).toEqual({ migrated: 1, reused: true });
  expect(await db.get(originalId)).toEqual(original);
  expect(await readPlayerRace(db, owner.id, legacy.id)).toEqual(legacy.result);
  const unknown = new ProfileFixture();
  const unrelated = await addPlayer(unknown, 'Unrelated');
  await saveRace(unknown, legacy);
  await migrateLegacyRaces(unknown);
  expect((await playerRaces(unknown, unrelated.id)).items).toEqual([]);
});

it('transfers the owner library and weights of private models in a selective backup', async () => {
  const source = new ProfileFixture();
  const a = await addPlayer(source, 'Export');
  const b = await addPlayer(source, 'Private');
  const draft = defaultDraft();
  const model = await createModel(
    source,
    'Exported model',
    draft,
    undefined,
    8,
    a.id,
  );
  const hidden = await createModel(
    source,
    'Excluded model',
    draft,
    undefined,
    8,
    b.id,
  );
  const { genome } = await readVersion(source, model.active);
  const archive = await exportProfileBackup(source, a.id);
  const target = new ProfileFixture();
  const preview = await previewProfileBackup(target, archive, 8);
  expect(preview.profiles).toBe(1);
  await restoreProfileBackup(target, preview, true);
  expect((await visibleModels(target, a.id)).map((row) => row.id)).toEqual([
    model.id,
  ]);
  expect(await target.get(hidden.id)).toBeUndefined();
  expect(await visibleModels(target, b.id)).toEqual([]);
  expect((await readVersion(target, model.active)).genome.parameters()).toEqual(
    genome.parameters(),
  );
});

it('restores a selective profile and race atomically, and rejects ID conflicts', async () => {
  const source = new ProfileFixture();
  const a = await addPlayer(source, 'Exportiert');
  await addPlayer(source, 'Privat');
  const race = completedDrive({ kind: 'profile', id: a.id });
  await saveRace(source, race);
  const archive = await exportProfileBackup(source, a.id);
  const destination = new ProfileFixture();
  let preview = await previewProfileBackup(destination, archive, 8);
  expect(preview.profiles).toBe(1);
  expect(destination.objects.size).toBe(0);
  await expect(
    restoreProfileBackup(destination, preview, false),
  ).rejects.toThrow();
  expect(destination.objects.size).toBe(0);
  await restoreProfileBackup(destination, preview, true);
  expect((await listPlayers(destination)).map((p) => p.id)).toEqual([a.id]);
  expect(await readPlayerRace(destination, a.id, race.id)).toEqual(race.result);
  const revision = destination.revision;
  preview = await previewProfileBackup(destination, archive, 8);
  await restoreProfileBackup(destination, preview, true);
  expect(destination.revision).toBe(revision);
  await renamePlayer(destination, a.id, a.revision, 'Anderer Inhalt');
  preview = await previewProfileBackup(destination, archive, 8);
  expect(preview.conflicts).toContain('settings:' + a.id);
  const conflicts = destination.revision;
  await expect(
    restoreProfileBackup(destination, preview, true),
  ).rejects.toThrow(/Konflikt/);
  expect(destination.revision).toBe(conflicts);
});

it('paginates 1,000 scoped witnesses in stable order without reading unrelated pages', async () => {
  class Reads extends ProfileFixture {
    reads = 0;
    override async get(id: string) {
      this.reads++;
      return super.get(id);
    }
  }
  const db = new Reads();
  const a = await addPlayer(db, 'Owner');
  const b = await addPlayer(db, 'Other');
  const template = completedDrive().result!;
  const objects: StoredObject[] = [];
  for (let i = 0; i < 1000; i++) {
    const session = crypto.randomUUID();
    const row = jsonObject(
      'record',
      'record:race:' + session,
      { ...template, session },
      [],
      true,
    );
    row.meta.created = 1_800_000_000_000 + i;
    const owner = captureSessionOwner(
      { kind: 'profile', id: a.id },
      'human',
      session,
      template.configDigest,
    );
    objects.push(row, raceScopeObject(owner, row));
  }
  await db.commit(objects);
  db.reads = 0;
  const first = await playerRaces(db, a.id);
  expect(first.next).toBe(50);
  expect(first.items).toHaveLength(50);
  expect('record:race:' + first.items[0].session).toBe(objects[1998].meta.id);
  expect(db.reads).toBe(101);
  const last = await playerRaces(db, a.id, { offset: 950 });
  expect(last.next).toBeNull();
  expect('record:race:' + last.items.at(-1)?.session).toBe(objects[0].meta.id);
  expect((await playerRaces(db, b.id)).items).toHaveLength(0);
});
