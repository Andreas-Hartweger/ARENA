import { playerRaces, savePlayerAttempt } from '../profiles/raceData';
import type { OwnerRef, PlayerId } from '../profiles/ownership';
import {
  activePlayer,
  ensureDefaultPlayer,
  modelAccess,
  readPlayer,
  readPlayerPreferences,
} from '../profiles/playerStore';
import {
  startMarker,
  recoverInterrupted,
  closedMarker,
  pendingSession,
  interruptedPrefix,
  type SessionMarker,
} from '../racing/sessionJournal';
import { validateChallengeSource, type Challenge } from '../racing/challenges';
import { canonical } from '../ai/schema';
import {
  createSeries,
  readSeries,
  seriesObject,
  type RaceSeries,
} from '../racing/series';
import { comparisonContext, recordContext } from '../racing/results';
import {
  historicalBenchmarks,
  loadHistoricalBenchmark,
} from '../racing/historicalModels';
import {
  allBestLaps,
  readBestLap,
  readGhost,
  type BestLap,
} from '../racing/bestLaps';
import { ghostLimits, type GhostPlayback } from '../racing/ghost';
import { TrainingDatabase } from '../storage/database';
import {
  installedOfficial,
  installReleasedModel,
} from '../storage/releasedModels';
import { releaseCatalog } from '../storage/releaseCatalog';
import { profiles, readVersion } from '../storage/library';
import type { Genome } from '../training/genome';
import type { RaceAction, RaceConfig } from '../racing/contracts';
import { certifiedRaceModels, gameFieldLimit } from '../racing/releases';
import { RaceSession } from '../racing/session';
import { readRace, saveRace } from '../racing/persistence';
import type { RaceChoice } from '../racing/modes';
import { decode } from '../storage/objects';

export async function currentRacePlayer() {
  const db = await TrainingDatabase.open();
  try {
    return await activePlayer(db);
  } finally {
    db.close();
  }
}

export async function raceChoices(player?: PlayerId): Promise<RaceChoice[]> {
  const db = await TrainingDatabase.open();
  try {
    const rows: RaceChoice[] = [];
    const starter = releaseCatalog.Starter;
    if (starter)
      rows.push({
        name: 'S17-42 · Solo-Starter',
        version: starter.freeze.version,
        genome: starter.freeze.genome,
        installed: !!(await db.get(starter.freeze.version)),
      });
    for (const { name, version, genome } of historicalBenchmarks)
      rows.push({
        name,
        version,
        genome,
        installed: !!(await db.get(version)),
      });
    for (const p of await profiles(db))
      if (!p.trashedAt && !p.archived) {
        for (const [i, id] of p.versions.entries()) {
          if (rows.some((v) => v.version === id)) continue;
          const raw = await db.get(id);
          if (raw && player) {
            const access = await modelAccess(db, id);
            if (
              access.kind === 'profile' &&
              access.access.owner !== player &&
              !access.access.sharedWith.includes(player)
            )
              continue;
          }
          if (raw)
            rows.push({
              name: p.name + ' · V' + (i + 1),
              version: id,
              genome: decode<{ genome: string }>(raw).genome.split(':')[1],
            });
        }
      }
    return rows;
  } finally {
    db.close();
  }
}
export async function localResults(player?: PlayerId) {
  const db = await TrainingDatabase.open();
  try {
    if (player) return (await playerRaces(db, player)).items;
    const records = (await db.list('record')).filter(
      (m) => !m.imported && /^record:race:[a-f0-9-]{36}$/.test(m.id),
    );
    return await Promise.all(records.map((m) => readRace(db, m.id)));
  } finally {
    db.close();
  }
}
export async function localBestLaps(player?: PlayerId) {
  const db = await TrainingDatabase.open();
  try {
    return await allBestLaps(db, player);
  } finally {
    db.close();
  }
}
export async function localInterruptions(player?: PlayerId) {
  const db = await TrainingDatabase.open();
  try {
    if (!raceClient.session && (await db.get(pendingSession))) {
      let owns = false;
      try {
        await db.acquire('race-recovery:' + crypto.randomUUID());
        owns = true;
      } catch (e) {
        if (!/another tab|coordinated release/i.test(String(e))) throw e;
      }
      if (owns) await recoverInterrupted(db);
    }
    const rows = await Promise.all(
      (await db.list('settings'))
        .filter((r) => !r.imported && r.id.startsWith(interruptedPrefix))
        .map(async (r) => decode<SessionMarker>((await db.get(r.id))!)),
    );
    return player
      ? rows.filter(
          (m) =>
            m.owner?.owner.kind === 'profile' && m.owner.owner.id === player,
        )
      : rows;
  } finally {
    try {
      await db.release();
    } finally {
      db.close();
    }
  }
}
export async function localSeries(player?: PlayerId) {
  const db = await TrainingDatabase.open();
  try {
    return await Promise.all(
      (await db.list('series'))
        .filter(
          (m) =>
            !m.imported &&
            m.id.startsWith('series:race:') &&
            (!player || m.refs.includes('settings:' + player)),
        )
        .map((m) => readSeries(db, m.id)),
    );
  } finally {
    db.close();
  }
}
class RaceClient {
  series: RaceSeries | null = null;
  challenge: Challenge | undefined;
  readonly references = new Map<
    string,
    { pb: BestLap | null; ghost: GhostPlayback | null; comparison?: string }
  >();
  referenceError = '';
  session: RaceSession | null = null;
  #store: TrainingDatabase | null = null;
  #starting = false;
  #saving: Promise<string> | null = null;
  #sequence = 0;
  committed: string | null = null;
  async start(
    config: RaceConfig,
    seriesRequest?: number | string,
    challenge?: Challenge,
    localModelsOnly = false,
    comparison?: RaceChoice,
    requestedOwner?: OwnerRef | 'active',
  ) {
    if (this.#starting || this.#saving || this.#store)
      throw Error('Die aktuelle Sitzung zuerst abschließen oder verwerfen.');
    if (config.roster.length > gameFieldLimit)
      throw Error('Feldgröße überschreitet die freigegebene Kapazität.');
    if (
      config.mode === 'playerRace' &&
      config.roster.some(
        (p) =>
          p.driver.kind !== 'human' &&
          (p.driver.kind !== 'neural' ||
            !certifiedRaceModels.has(p.driver.version + '|' + p.driver.genome)),
      )
    )
      throw Error('Rennnachweis für reguläres Gegnerfeld fehlt.');
    this.#starting = true;
    let db: TrainingDatabase | undefined;
    try {
      db = await TrainingDatabase.open();
      await db.acquire('race:' + crypto.randomUUID());
      await recoverInterrupted(db);
      const owner: OwnerRef | undefined =
        requestedOwner === 'active'
          ? { kind: 'profile', id: (await ensureDefaultPlayer(db)).id }
          : requestedOwner;
      if (
        owner?.kind === 'profile' &&
        (await readPlayer(db, owner.id)).lifecycle !== 'active'
      )
        throw Error('Spielerprofil ist inaktiv.');
      const player = owner?.kind === 'profile' ? owner.id : undefined;
      if (owner?.kind === 'guest' && (seriesRequest || challenge))
        throw Error(
          'Gastfahrten werden ohne Serie oder Herausforderung gefahren.',
        );
      const series =
        typeof seriesRequest === 'string'
          ? await readSeries(db, seriesRequest)
          : typeof seriesRequest === 'number'
            ? createSeries(config, seriesRequest, player)
            : null;
      if (
        series &&
        (series.owner !== player ||
          canonical(series.plan[series.results.length]) !== canonical(config))
      )
        throw Error('Seriencursor oder Startkonfiguration hat sich geändert.');
      if (challenge) await validateChallengeSource(db, challenge, config);
      const models = new Map<string, Genome>();
      for (const p of config.roster) {
        if (p.driver.kind !== 'neural' || models.has(p.driver.version))
          continue;
        const starter = releaseCatalog.Starter;
        if (
          !localModelsOnly &&
          starter &&
          p.driver.version === starter.freeze.version &&
          !(await installedOfficial(db, 'Starter'))
        )
          await installReleasedModel(db, 'Starter', starter);
        if (!localModelsOnly)
          await loadHistoricalBenchmark(db, p.driver.version);
        if (player) {
          const access = await modelAccess(db, p.driver.version);
          if (
            access.kind === 'profile' &&
            access.access.owner !== player &&
            !access.access.sharedWith.includes(player)
          )
            throw Error(
              'Diese Modellversion ist für das Profil nicht freigegeben.',
            );
        }
        const ref = await readVersion(db, p.driver.version);
        models.set(p.driver.version, ref.genome);
      }
      const session = new RaceSession(
        config,
        models,
        owner,
        player ? await readPlayerPreferences(db, player) : undefined,
      );
      this.references.clear();
      this.referenceError = '';
      if (session.trial)
        for (const lap of [1, 2]) {
          const context = recordContext(config, config.roster[0], lap),
            pb =
              owner?.kind === 'guest'
                ? null
                : await readBestLap(
                    db,
                    context,
                    owner?.kind === 'profile' ? owner.id : undefined,
                  );
          const target = comparison
            ? await readBestLap(db, comparisonContext(config, comparison, lap))
            : pb;
          if (!target && !pb) continue;
          let ghost: GhostPlayback | null = null;
          try {
            ghost = target ? await readGhost(db, target) : null;
            const bytes = ghost
              ? ghost.data.bytes.length + ghost.data.info.count * 4
              : 0;
            if (
              bytes + session.trial.referenceBytes >
              ghostLimits.bytes - 65536
            )
              throw Error('Ghost-Speichergrenze erreicht.');
            session.trial.referenceBytes += bytes;
          } catch (e) {
            ghost = null;
            this.referenceError = String(e);
          }
          this.references.set(context, {
            pb,
            ghost,
            comparison: comparison?.name,
          });
        }
      if (comparison && ![...this.references.values()].some((r) => r.ghost))
        throw Error(
          this.referenceError ||
            'Für diese Vergleichsfahrt fehlt ein geprüfter Ghost.',
        );
      await db.commit([
        ...(series && typeof seriesRequest === 'number'
          ? [seriesObject(series)]
          : []),
        ...(owner?.kind === 'guest' ? [] : [startMarker(session, series)]),
      ]);
      this.series = series;
      this.challenge = challenge;
      this.#sequence = 0;
      this.committed = null;
      this.session = session;
      this.#store = db;
      this.send({ kind: 'start' });
      return session;
    } catch (error) {
      if (db) {
        if (db === this.#store) {
          this.session = null;
          this.#store = null;
        }
        try {
          await db.release();
        } finally {
          db.close();
        }
      }
      if (/another tab|Previous writer|lease required/i.test(String(error)))
        throw Error(
          'Eine andere Sitzung besitzt den Speicher. Aktives oder pausiertes Training zuerst sicher beenden.',
          { cause: error },
        );
      throw error;
    } finally {
      this.#starting = false;
    }
  }
  send(action: RaceAction) {
    const s = this.session;
    if (!s) throw Error('Keine Rennsitzung aktiv.');
    const ack = s.command({
      session: s.id,
      sequence: this.#sequence + 1,
      action,
    });
    this.#sequence = ack.sequence;
    if (ack.restart) {
      this.session = ack.restart;
      this.#sequence = 0;
    }
  }
  async repeatPractice() {
    if (
      this.session?.config.mode !== 'practice' ||
      !this.#store ||
      this.#saving
    )
      throw Error('Keine aktive Übung.');
    const config = this.session.config,
      owner = this.session.owner?.owner;
    await this.discard();
    return this.start(config, undefined, undefined, false, undefined, owner);
  }
  async save() {
    if (this.committed) return this.committed;
    if (this.#saving) return this.#saving;
    const db = this.#store,
      s = this.session;
    if (!s || !db) throw Error('Rennsitzung fehlt.');
    if (s.owner?.owner.kind === 'guest') {
      if (!s.result) throw Error('Gastsitzung ist noch aktiv.');
      this.committed = 'guest:' + s.id;
      await this.#release();
      return this.committed;
    }
    this.#saving = saveRace(db, s, this.series?.id, this.challenge)
      .then(async (id) => {
        this.committed = id;
        if (this.series)
          this.series = {
            ...this.series,
            results: [...this.series.results, id],
          };
        await this.#release();
        return id;
      })
      .finally(() => {
        this.#saving = null;
      });
    return this.#saving;
  }
  async discard() {
    if (this.#starting || this.#saving) throw Error('Speichervorgang läuft.');
    if (
      this.session &&
      !['cancelled', 'fault', 'completed'].includes(this.session.snapshot.phase)
    )
      this.send({ kind: 'cancel' });
    if (this.#store && this.session) {
      await savePlayerAttempt(this.#store, this.session);
      const remove = await closedMarker(this.#store, this.session.id);
      if (remove.length) await this.#store.commit([], { remove });
    }
    await this.#release();
    this.session = null;
    this.committed = null;
  }
  async #release() {
    const db = this.#store;
    if (db) {
      this.#store = null;
      try {
        await db.release();
      } finally {
        db.close();
      }
    }
  }
}
export const raceClient = new RaceClient();
