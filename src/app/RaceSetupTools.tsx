import { useEffect, useState } from 'react';
import { TrainingDatabase } from '../storage/database';
import { jsonObject } from '../storage/objects';
import { archiveLimits } from '../storage/archive';
import { readVersion } from '../storage/library';
import {
  makePreset,
  parsePreset,
  missingModels,
  type RacePreset,
} from '../racing/presets';
import type { Participant, RaceConfig } from '../racing/contracts';
import type { RaceChoice } from '../racing/modes';
import { download } from './labData';

export function RaceRoster({
  rows,
  choices,
  onChange,
}: {
  rows: readonly Participant[];
  choices: RaceChoice[];
  onChange: (rows: Participant[]) => void;
}) {
  function edit(id: string, patch: Partial<Participant>) {
    onChange(rows.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }
  return (
    <fieldset>
      <legend>Startaufstellung bearbeiten</legend>
      {rows.map((p) => (
        <div key={p.id} className="race-actions">
          <label>
            Name{' '}
            <input
              maxLength={64}
              value={p.name}
              onChange={(e) => edit(p.id, { name: e.target.value })}
            />
          </label>
          <label>
            Startplatz{' '}
            <input
              type="number"
              min={1}
              max={rows.length}
              value={p.slot + 1}
              onChange={(e) => edit(p.id, { slot: e.target.valueAsNumber - 1 })}
            />
          </label>
          <label>
            Farbe{' '}
            <input
              type="color"
              value={p.color}
              onChange={(e) => edit(p.id, { color: e.target.value })}
            />
          </label>
          {p.driver.kind === 'neural' && (
            <label>
              Modell{' '}
              <select
                value={p.driver.version}
                onChange={(e) => {
                  const m = choices.find((m) => m.version === e.target.value);
                  if (m)
                    edit(p.id, {
                      driver: {
                        kind: 'neural',
                        version: m.version,
                        genome: m.genome,
                      },
                    });
                }}
              >
                {choices.map((m) => (
                  <option key={m.version} value={m.version}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      ))}
    </fieldset>
  );
}
async function storedPresets() {
  const db = await TrainingDatabase.open();
  try {
    const rows = (await db.list('settings')).filter((m) =>
      m.id.startsWith('settings:race-preset:'),
    );
    return await Promise.all(
      rows.map(async (m) => parsePreset((await db.get(m.id))!.bytes)),
    );
  } finally {
    db.close();
  }
}
export function Presets({
  config,
  choices,
  start,
}: {
  config?: RaceConfig;
  choices: RaceChoice[];
  start: (c: RaceConfig) => void;
}) {
  const [name, setName] = useState('Academy'),
    [presets, setPresets] = useState<RacePreset[]>([]),
    [preview, setPreview] = useState<RacePreset | null>(null),
    [message, setMessage] = useState('');
  useEffect(() => {
    let here = true;
    storedPresets().then(
      (p) => {
        if (here) setPresets(p);
      },
      (e) => {
        if (here) setMessage(String(e));
      },
    );
    return () => {
      here = false;
    };
  }, []);
  async function save(p: RacePreset) {
    const db = await TrainingDatabase.open();
    try {
      const missing = missingModels(p.config, choices);
      if (missing.length)
        throw Error('Fehlende Versionen: ' + missing.join(', '));
      await db.acquire('race-preset:' + crypto.randomUUID());
      const versions = p.config.roster.flatMap((p) =>
        p.driver.kind === 'neural' ? [p.driver.version] : [],
      );
      for (const version of new Set(versions)) {
        const stored = await readVersion(db, version);
        if (
          p.config.roster.some(
            (row) =>
              row.driver.kind === 'neural' &&
              row.driver.version === version &&
              row.driver.genome !== stored.genome.hash,
          )
        )
          throw Error('Modell-Fingerabdruck der Vorlage stimmt nicht.');
      }
      const id = 'settings:race-preset:' + p.checksum;
      await db.commit([jsonObject('settings', id, p, versions, true)]);
      setPresets(await storedPresets());
      setMessage('Vorlage gespeichert.');
    } finally {
      await db.release();
      db.close();
    }
  }
  async function handle(action: () => void | Promise<void>) {
    try {
      setMessage('');
      await action();
    } catch (e) {
      setMessage(String(e));
    }
  }
  const missing = preview ? missingModels(preview.config, choices) : [];
  return (
    <fieldset>
      <legend>Rennvorlagen</legend>
      <label>
        Vorlagenname{' '}
        <input
          value={name}
          maxLength={64}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="race-actions">
        <button
          disabled={!config}
          onClick={() => void handle(() => save(makePreset(name, config!)))}
        >
          Setup lokal speichern
        </button>
        <button
          disabled={!config}
          onClick={() =>
            void handle(() => {
              const p = makePreset(name, config!);
              download(
                new Blob([JSON.stringify(p)], { type: 'application/json' }),
                'arena-race-preset.json',
              );
            })
          }
        >
          Setup exportieren
        </button>
      </div>
      <label>
        Setup importieren{' '}
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f)
              void handle(async () => {
                setPreview(null);
                if (f.size > archiveLimits.json)
                  throw Error('Vorlage zu groß.');
                setPreview(parsePreset(new Uint8Array(await f.arrayBuffer())));
              });
          }}
        />
      </label>
      {presets.length > 0 && (
        <label>
          Lokale Vorlagen{' '}
          <select
            value={preview?.checksum ?? ''}
            onChange={(e) =>
              setPreview(
                presets.find((p) => p.checksum === e.target.value) ?? null,
              )
            }
          >
            <option value="">Auswählen</option>
            {presets.map((p) => (
              <option key={p.checksum} value={p.checksum}>
                {p.name} · {p.checksum.slice(0, 8)}
              </option>
            ))}
          </select>
        </label>
      )}
      {preview && (
        <>
          <p>
            {preview.name} · {preview.config.roster.length} Fahrzeuge · Seed{' '}
            {preview.config.seed} · {preview.config.rules}
          </p>
          {missing.length > 0 && (
            <p>
              Fehlende Versionen: {missing.join(', ')} ·{' '}
              <a href="#/models">Modellbibliothek öffnen</a>
            </p>
          )}
          <div className="race-actions">
            <button
              disabled={!!missing.length}
              onClick={() => void handle(() => save(preview))}
            >
              Vorlage übernehmen
            </button>
            <button
              disabled={!!missing.length}
              onClick={() => start(preview.config)}
            >
              Vorlage fahren
            </button>
          </div>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </fieldset>
  );
}
