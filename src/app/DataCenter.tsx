import { useEffect, useState } from 'react';
import { TrainingDatabase } from '../storage/database';
import {
  exportProfileBackup,
  previewProfileBackup,
  restoreProfileBackup,
} from '../profiles/backup';
import {
  activePlayer,
  addPlayer,
  changePlayerLifecycle,
  ensureDefaultPlayer,
  listPlayers,
  modelAccess,
  readPlayerPreferences,
  renamePlayer,
  savePlayerPreferences,
  selectPlayer,
  setModelAccess,
  type ModelAccess,
  type PlayerPreferences,
  type PlayerProfile,
} from '../profiles/playerStore';
import { playerRaces, playerStatistics } from '../profiles/raceData';
import type { RaceResult } from '../racing/contracts';
import type { PlayerId } from '../profiles/ownership';
import { milestonesForPlayer } from '../profiles/milestones';
import {
  deletePlayer,
  previewPlayerDeletion,
} from '../profiles/playerDeletion';
import { profiles } from '../storage/library';
import '../styles/training.css';

async function database<T>(
  write: boolean,
  work: (store: TrainingDatabase) => Promise<T>,
) {
  const db = await TrainingDatabase.open();
  try {
    if (write) await db.acquire('data-center:' + crypto.randomUUID());
    return await work(db);
  } finally {
    try {
      if (write) await db.release();
    } finally {
      db.close();
    }
  }
}

async function ownedVersions(db: TrainingDatabase, owner: PlayerId) {
  const versions: { label: string; access: ModelAccess }[] = [];
  for (const model of await profiles(db)) {
    if (model.archived || model.trashedAt !== null) continue;
    for (const [index, id] of model.versions.entries()) {
      const current = await modelAccess(db, id);
      if (current.kind === 'profile' && current.access.owner === owner)
        versions.push({
          label: model.name + ' · V' + (index + 1),
          access: current.access,
        });
    }
  }
  return versions;
}

async function loadData(id?: PlayerId) {
  return database(false, async (db) => {
    const [players, active, status] = await Promise.all([
      listPlayers(db),
      activePlayer(db),
      db.status(),
    ]);
    const chosen = players.find((p) => p.id === id) ?? active ?? players[0];
    const [stats, history, preferences, milestones] = chosen
      ? await Promise.all([
          playerStatistics(db, chosen.id),
          playerRaces(db, chosen.id),
          readPlayerPreferences(db, chosen.id),
          milestonesForPlayer(db, chosen.id),
        ])
      : ([null, { items: [] as RaceResult[], next: null }, null, []] as const);
    return {
      players,
      active,
      chosen,
      stats,
      history,
      preferences,
      milestones,
      status,
      models:
        chosen && chosen.id === active?.id
          ? await ownedVersions(db, chosen.id)
          : [],
      offset: 0,
    };
  });
}

function download(file: Blob, label: string) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = label;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const percent = new Intl.NumberFormat('de-AT', {
  style: 'percent',
  maximumFractionDigits: 1,
});
const milestoneLabels: Record<string, string> = {
  'first-valid-lap': 'Erste gültige Runde',
  'first-race-win': 'Erster regulärer Sieg',
  'first-trained-valid-lap':
    'Erste gültige Runde eines selbst trainierten Modells',
};
const number = new Intl.NumberFormat('de-AT', { maximumFractionDigits: 1 });

export default function DataCenter() {
  const [data, setData] = useState<Awaited<ReturnType<typeof loadData>> | null>(
    null,
  );
  const [preview, setPreview] = useState<Awaited<
    ReturnType<typeof previewProfileBackup>
  > | null>(null);
  const [deletion, setDeletion] = useState<Awaited<
    ReturnType<typeof previewPlayerDeletion>
  > | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [rename, setRename] = useState('');
  const [estimate, setEstimate] = useState<StorageEstimate | null>(null);
  useEffect(() => {
    let active = true;
    async function initial() {
      const first = await loadData();
      if (!active) return;
      if (!first.players.length) {
        await database(true, ensureDefaultPlayer);
        if (!active) return;
      }
      const updated = first.players.length ? first : await loadData();
      if (active) setData(updated);
    }
    void initial().catch((e) => {
      if (active) setError(String(e));
    });
    void navigator.storage
      ?.estimate()
      .then((value) => {
        if (active) setEstimate(value);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const profile = data?.chosen;
  const preferences = data?.preferences;
  const stats = data?.stats;
  const reload = async (id?: PlayerId) => {
    setDeletion(null);
    setData(await loadData(id));
    setRename('');
  };
  const showHistoryPage = async (player: PlayerId, offset: number) => {
    const history = await database(false, (db) =>
      playerRaces(db, player, { offset }),
    );
    setData((current) =>
      current?.chosen?.id === player
        ? { ...current, history, offset }
        : current,
    );
  };
  const changePreferences = (next: PlayerPreferences) =>
    run(async () => {
      await database(true, (db) => savePlayerPreferences(db, next));
      await reload(next.player);
    });
  const create = () =>
    run(async () => {
      const p = await database(true, (db) => addPlayer(db, draftName));
      setDraftName('');
      await reload(p.id);
    });
  const updateName = (p: PlayerProfile) =>
    run(async () => {
      await database(true, (db) => renamePlayer(db, p.id, p.revision, rename));
      await reload(p.id);
    });
  const exportBackup = (id?: PlayerId) =>
    run(async () => {
      const blob = await database(true, (db) => exportProfileBackup(db, id));
      download(
        blob,
        'ARENA-' + (id ? 'Profil' : 'Sicherung') + '.arena-backup',
      );
      setNotice(
        'Sicherung zum Download übergeben. Die externe Datei wird von ARENA nicht überwacht.',
      );
    });

  return (
    <main className="lab-shell">
      <header className="lab-head">
        <a href="#/" className="wordmark" aria-label="ARENA First Drive">
          <i />
          ARENA
        </a>
        <span className="edition">DATENCENTER</span>
      </header>
      <nav aria-label="Datencenter">
        <a href="#/racing">Spielmodi</a>
        <a href="#/records">Ergebnisse</a>
        <a href="#/training">Trainingslabor</a>
        <a href="#/data" aria-current="page">
          Datencenter
        </a>
      </nav>
      <div className="lab-page" aria-busy={busy}>
        {error ? <p role="alert">{error}</p> : null}
        {notice ? <p role="status">{notice}</p> : null}
        <section>
          <h1>Spielerprofile</h1>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void create();
            }}
          >
            <label>
              Neuer Profilname{' '}
              <input
                value={draftName}
                maxLength={64}
                onChange={(event) => setDraftName(event.target.value)}
                required
              />
            </label>
            <button type="submit" disabled={busy || !draftName.trim()}>
              Profil erstellen
            </button>
          </form>
          {data ? (
            <label>
              Ansicht{' '}
              <select
                value={profile?.id ?? ''}
                disabled={busy}
                onChange={(event) => {
                  const id = event.target.value as PlayerId;
                  void run(() => reload(id));
                }}
              >
                {!profile ? <option value="">Kein Profil</option> : null}
                {data.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.displayName}
                    {p.lifecycle === 'active'
                      ? ''
                      : p.lifecycle === 'archived'
                        ? ' · Archiv'
                        : ' · Papierkorb'}
                  </option>
                ))}
              </select>
            </label>
          ) : !error ? (
            <p role="status">Profile werden geladen …</p>
          ) : null}
          {profile ? (
            <>
              <p>
                {data?.active?.id === profile.id
                  ? 'Aktives Fahrprofil'
                  : 'Profilansicht'}
              </p>
              <button
                disabled={
                  busy ||
                  profile.lifecycle !== 'active' ||
                  profile.id === data?.active?.id
                }
                onClick={() =>
                  void run(async () => {
                    await database(true, (db) => selectPlayer(db, profile.id));
                    await reload(profile.id);
                  })
                }
              >
                Als Fahrprofil wählen
              </button>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void updateName(profile);
                }}
              >
                <label>
                  Neuer Name{' '}
                  <input
                    value={rename}
                    maxLength={64}
                    onChange={(event) => setRename(event.target.value)}
                  />
                </label>
                <button
                  type="submit"
                  disabled={
                    busy || !rename.trim() || profile.lifecycle === 'trash'
                  }
                >
                  Umbenennen
                </button>
              </form>
              <label>
                Profilstatus{' '}
                <select
                  value={profile.lifecycle}
                  disabled={busy || profile.id === data?.active?.id}
                  onChange={(event) => {
                    const state = event.target
                      .value as PlayerProfile['lifecycle'];
                    void run(async () => {
                      await database(true, (db) =>
                        changePlayerLifecycle(
                          db,
                          profile.id,
                          profile.revision,
                          state,
                        ),
                      );
                      await reload(profile.id);
                    });
                  }}
                >
                  <option value="active">Aktiv</option>
                  <option value="archived">Archiviert</option>
                  <option value="trash">Papierkorb</option>
                </select>
              </label>
              {profile.lifecycle === 'trash' ? (
                <button
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      setDeletion(
                        await database(false, (db) =>
                          previewPlayerDeletion(db, profile.id),
                        ),
                      );
                    })
                  }
                >
                  Löschung prüfen
                </button>
              ) : null}
              {deletion?.player === profile.id ? (
                <section aria-label="Löschvorschau">
                  <h2>Löschvorschau für {profile.displayName}</h2>
                  <p>
                    {number.format(deletion.remove.length)} Objekte,{' '}
                    {number.format(deletion.bytes)} Byte
                  </p>
                  {deletion.retained.length > 0 ? (
                    <>
                      <p>Diese Abhängigkeiten verhindern die Löschung.</p>
                      <ul>
                        {deletion.retained.map(({ id, kind }) => (
                          <li key={id}>
                            {kind} · {id}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                  <button
                    disabled={busy || deletion.retained.length > 0}
                    onClick={() =>
                      void run(async () => {
                        await database(true, (db) =>
                          deletePlayer(db, profile.id, deletion.revision),
                        );
                        await reload();
                        setNotice('Spielerprofil endgültig gelöscht.');
                      })
                    }
                  >
                    Profil endgültig löschen
                  </button>
                  <button disabled={busy} onClick={() => setDeletion(null)}>
                    Vorschau schließen
                  </button>
                </section>
              ) : null}
            </>
          ) : null}
        </section>

        {data &&
        profile &&
        data.models.length > 0 &&
        data.players.length > 1 ? (
          <section>
            <h2>Modellfreigaben</h2>
            {data.models.map(({ label, access }) => (
              <fieldset key={access.version} disabled={busy}>
                <legend>{label}</legend>
                {data.players
                  .filter((p) => p.id !== profile.id)
                  .map((other) => {
                    const shared = access.sharedWith.includes(other.id);
                    return (
                      <label key={other.id}>
                        <input
                          type="checkbox"
                          checked={shared}
                          disabled={!shared && other.lifecycle !== 'active'}
                          onChange={(event) => {
                            const next = event.target.checked
                              ? [...access.sharedWith, other.id]
                              : access.sharedWith.filter(
                                  (id) => id !== other.id,
                                );
                            void run(async () => {
                              await database(true, (db) =>
                                setModelAccess(
                                  db,
                                  access.version,
                                  profile.id,
                                  next,
                                ),
                              );
                              await reload(profile.id);
                            });
                          }}
                        />
                        {other.displayName}
                      </label>
                    );
                  })}
              </fieldset>
            ))}
          </section>
        ) : null}

        {preferences && profile?.lifecycle === 'active' ? (
          <section>
            <h2>Fahreinstellungen</h2>
            <label>
              Kamera{' '}
              <select
                value={preferences.camera}
                disabled={busy}
                onChange={(event) =>
                  void changePreferences({
                    ...preferences,
                    camera: event.target.value as PlayerPreferences['camera'],
                  })
                }
              >
                <option>Follow</option>
                <option>Übersicht</option>
                <option>Frei</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={preferences.reducedMotion}
                disabled={busy}
                onChange={(event) =>
                  void changePreferences({
                    ...preferences,
                    reducedMotion: event.target.checked,
                  })
                }
              />{' '}
              Bewegung reduzieren
            </label>
          </section>
        ) : null}

        {stats && data ? (
          <section>
            <h2>Fahrstatistik</h2>
            <dl>
              <dt>Siegquote</dt>
              <dd>
                {stats.winRate === null ? '—' : percent.format(stats.winRate)} (
                {stats.wins}/{stats.eligibleStarts})
              </dd>
              <dt>Abschlussquote</dt>
              <dd>
                {stats.completionRate === null
                  ? '—'
                  : percent.format(stats.completionRate)}{' '}
                ({stats.completions}/{stats.eligibleStarts})
              </dd>
              <dt>Simulierte Fahrzeit</dt>
              <dd>
                {stats.simulatedSeconds === null
                  ? '—'
                  : number.format(stats.simulatedSeconds) + ' s'}
              </dd>
              <dt>Gefahrene Distanz</dt>
              <dd>
                {stats.humanDistanceM === null
                  ? '—'
                  : number.format(stats.humanDistanceM) + ' m'}
              </dd>
            </dl>
            {data.milestones.length ? (
              <div>
                <h3>Meilensteine</h3>
                <ul>
                  {data.milestones.map(({ ref }) => (
                    <li key={ref.milestoneId}>
                      {milestoneLabels[ref.milestoneId]}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <h3>Sitzungen</h3>
            {data.history.items.length ? (
              <ul>
                {data.history.items.map((row) => (
                  <li key={row.session}>
                    {row.config.mode} · {row.config.contracts.track} ·{' '}
                    {number.format(row.elapsedSeconds)} s
                  </li>
                ))}
              </ul>
            ) : (
              <p>Für dieses Profil sind keine Ergebnisse gespeichert.</p>
            )}
            <button
              type="button"
              disabled={busy || data.offset === 0}
              onClick={() =>
                profile &&
                void run(() =>
                  showHistoryPage(profile.id, Math.max(0, data.offset - 50)),
                )
              }
            >
              Zurück
            </button>
            <button
              type="button"
              disabled={busy || data.history.next === null}
              onClick={() =>
                profile &&
                void run(() =>
                  showHistoryPage(profile.id, data.history.next ?? 0),
                )
              }
            >
              Weiter
            </button>
          </section>
        ) : null}

        <section>
          <h2>Sicherung und Wiederherstellung</h2>
          {data ? (
            <p>
              Verwaltet {number.format(data.status.total / 2 ** 20)} MiB von{' '}
              {number.format(data.status.budget / 2 ** 20)} MiB.
              {estimate?.quota
                ? ' Browser-Quota ' +
                  number.format(estimate.quota / 2 ** 20) +
                  ' MiB.'
                : ''}
            </p>
          ) : null}
          <button
            type="button"
            disabled={busy || !profile}
            onClick={() => void exportBackup(profile?.id)}
          >
            Profil sichern
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void exportBackup()}
          >
            Alle Daten sichern
          </button>
          <label>
            Sicherungsdatei{' '}
            <input
              type="file"
              accept=".arena-backup,.zip"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                setPreview(null);
                if (file)
                  void run(async () =>
                    setPreview(
                      await database(false, (db) =>
                        previewProfileBackup(
                          db,
                          file,
                          navigator.hardwareConcurrency,
                        ),
                      ),
                    ),
                  );
              }}
            />
          </label>
          {preview ? (
            <div>
              <p>
                {preview.profiles} Profile · {preview.objects} Objekte ·{' '}
                {number.format(preview.bytes / 2 ** 20)} MiB
              </p>
              {preview.conflicts.length ? (
                <p role="alert">
                  ID-Konflikte bei {preview.conflicts.length} Objekten.
                </p>
              ) : null}
              <button
                type="button"
                disabled={busy || !!preview.conflicts.length}
                onClick={() =>
                  void run(async () => {
                    await database(true, (db) =>
                      restoreProfileBackup(db, preview, true),
                    );
                    setPreview(null);
                    await reload(profile?.id);
                    setNotice('Sicherung wiederhergestellt.');
                  })
                }
              >
                Jetzt wiederherstellen
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setPreview(null)}
              >
                Vorschau verwerfen
              </button>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
