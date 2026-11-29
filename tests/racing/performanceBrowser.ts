import '../../src/app/main';
import { readVersion } from '../../src/storage/library';
import { scenario, evaluate } from '../../src/training/episode';
import { fingerprint } from '../../src/runtime/fingerprint';
import { raceClient } from '../../src/app/raceClient';
import { RaceSession } from '../../src/racing/session';
import { TrainingDatabase } from '../../src/storage/database';
import { releaseCatalog } from '../../src/storage/releaseCatalog';
import { decode } from '../../src/storage/objects';

// Headless endurance counts only time inside authoritative advances, never scheduler sleeps or a paused tab.
let computeMs = 0;
if (new URLSearchParams(location.search).has('headless')) {
  const tick = RaceSession.prototype.tick;
  RaceSession.prototype.tick = function () {
    const before = this.snapshot.tick,
      t = performance.now(),
      frame = tick.call(this);
    if (frame.tick > before) computeMs += performance.now() - t;
    return frame;
  };
}
let visibleMs = 0,
  prior = 0,
  priorTick = 0,
  priorSession = '';
function observe(t: number) {
  const session = raceClient.session,
    s = session?.snapshot;
  if (
    !session ||
    !s ||
    s.paused ||
    document.hidden ||
    session.id !== priorSession ||
    s.tick !== priorTick ||
    t - prior > 250
  ) {
    if (
      session &&
      s &&
      !s.paused &&
      !document.hidden &&
      s.tick > priorTick &&
      session.id === priorSession &&
      t - prior <= 250
    )
      visibleMs += t - prior;
    priorTick = s?.tick ?? 0;
    priorSession = session?.id ?? '';
    prior = t;
  }
  requestAnimationFrame(observe);
}
if (!new URLSearchParams(location.search).has('headless'))
  requestAnimationFrame(observe);
const status = () => {
  const session = raceClient.session,
    s = session?.snapshot;
  return {
    id: session?.id,
    tick: s?.tick,
    phase: s?.phase,
    paused: s?.paused,
    count: s?.frame.cars.length,
    events: s?.lastEvent,
    visibleMs,
    computeMs,
    committed: raceClient.committed,
  };
};
const tools = {
  status,
  async soloBaseline(version: string) {
    const db = await TrainingDatabase.open();
    try {
      const { genome } = await readVersion(db, version);
      const r = evaluate(scenario(fingerprint), genome.brain());
      if (!r.ok || r.reason !== 'completed')
        throw Error('Missing historical solo finish');
      return {
        genome: genome.hash,
        tick: r.tick,
        lap: r.lapTimes[0],
        finish: r.duration,
      };
    } finally {
      db.close();
    }
  },
  trialReference() {
    const session = raceClient.session,
      trial = session?.trial;
    if (!session || !trial || trial.origin === null) return null;
    const ref = raceClient.references.get(trial.context);
    if (!ref?.ghost) return null;
    const info = ref.ghost.data.info;
    return {
      session: info.session,
      sha256: info.sha256,
      seconds: info.duration,
      comparison: ref.comparison,
      own: ref.pb?.seconds ?? null,
    };
  },
  events() {
    const session = raceClient.session;
    return session
      ? session.eventsSince(Math.max(0, session.snapshot.lastEvent - 512))
      : [];
  },
  frame() {
    return raceClient.session!.snapshot.frame.cars.map((c) => ({
      id: c.id,
      index: c.ai?.decisionTick,
      input: c.input,
    }));
  },
  async inventory() {
    const db = await TrainingDatabase.open();
    try {
      return (await db.list())
        .filter((m) =>
          ['version', 'record', 'series', 'settings'].includes(m.kind),
        )
        .map((m) => ({ id: m.id, checksum: m.checksum }));
    } finally {
      db.close();
    }
  },
  async window(ms: number) {
    const s = raceClient.session!,
      canvas = document.querySelector('canvas')!,
      gl = canvas.getContext('webgl2')!;
    const extension = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = extension
      ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER);
    const times: number[] = [],
      ticks: number[] = [];
    await new Promise<void>((resolve) => {
      const next = (t: number) => {
        times.push(t);
        ticks.push(s.snapshot.tick);
        if (t - times[0] >= ms) resolve();
        else requestAnimationFrame(next);
      };
      requestAnimationFrame(next);
    });
    return {
      times,
      ticks,
      renderer,
      viewport: [innerWidth, innerHeight],
      canvas: [canvas.width, canvas.height],
      dpr: devicePixelRatio,
      mode: s.config.mode,
      config: s.config,
      contract: s.snapshot.configDigest,
      focus: document.hasFocus(),
      hidden: document.hidden,
    };
  },
  async cleanup(session: string) {
    const db = await TrainingDatabase.open();
    try {
      await db.acquire('isolated-qa-cleanup:' + crypto.randomUUID());
      const all = await db.list(),
        id = 'record:race:' + session;
      const owned = new Set(
        all
          .filter((m) => m.id === id || m.id.startsWith(id + ':'))
          .map((m) => m.id),
      );
      if (!owned.size) throw Error('Missing cleanup target');
      const retained = all.some(
        (m) => !owned.has(m.id) && m.refs.some((r) => owned.has(r)),
      );
      if (!retained) await db.commit([], { remove: [...owned] });
      return {
        removed: retained ? 0 : owned.size,
        db: await db.status(),
        objects: (await db.list()).length,
      };
    } finally {
      try {
        await db.release();
      } finally {
        db.close();
      }
    }
  },
  async stored() {
    const s = raceClient.session,
      db = await TrainingDatabase.open();
    try {
      const row = await db.get('record:race:' + s?.id);
      if (!row || !s?.result) throw Error('Missing committed session');
      const record = decode<typeof s.result>(row);
      const meta = await db.list();
      return {
        id: record.session,
        work: record.work,
        digest: record.eventDigest,
        configDigest: record.configDigest,
        standings: record.standings,
        contacts: record.drivers.reduce(
          (n, r) => n + r.metrics.vehicleClusters,
          0,
        ),
        db: await db.status(),
        objects: meta.length,
        pending: meta.filter((m) => m.id === 'settings:race-pending').length,
        starter: (await db.get(releaseCatalog.Starter!.freeze.version))?.meta
          .checksum,
      };
    } finally {
      db.close();
    }
  },
};
Object.assign(window, { raceProbe: tools });
