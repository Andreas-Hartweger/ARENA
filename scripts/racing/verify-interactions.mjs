import { build, preview } from 'vite';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { environment } from '../evolution-runtime.mjs';
import { publishJSON } from '../research/campaign.mjs';

const file = process.argv[2],
  runtime = environment();
if (!file || runtime.sourceDiff)
  throw Error('Commit the checked source and name an evidence file');
const { chromium } = await import(
  process.env.ARENA_PLAYWRIGHT_MODULE
    ? pathToFileURL(process.env.ARENA_PLAYWRIGHT_MODULE).href
    : 'playwright'
);
const outDir = resolve('dist/race-interactions');
await build({
  build: {
    outDir,
    rollupOptions: { input: resolve('tests/racing/performance.html') },
  },
  logLevel: 'error',
});
const server = await preview({
  build: { outDir },
  preview: { port: 0, host: '127.0.0.1', open: false },
  logLevel: 'error',
});
let browser, page;
try {
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.ARENA_CHROMIUM,
    args: ['--enable-unsafe-swiftshader'],
  });
  page = await browser.newPage({ viewport: { width: 1024, height: 800 } });
  const errors = [],
    proof = {};
  page.on('pageerror', (e) => errors.push(String(e)));
  const b = (name) => page.getByRole('button', { name, exact: true });
  const s = (name, value) =>
    page.getByRole('combobox', { name, exact: true }).selectOption(value);
  const wait = (f) => page.waitForFunction(f, null, { timeout: 120000 });
  const state = () => page.evaluate(() => window.raceProbe.status());
  const inv = () => page.evaluate(() => window.raceProbe.inventory());
  const saved = () =>
    page.getByText('Gespeichert', { exact: true }).waitFor({ timeout: 120000 });
  const result = async () => {
    const down = page.waitForEvent('download');
    await b('JSON exportieren').click();
    return JSON.parse(readFileSync(await (await down).path())).result;
  };
  const nav = (name) => page.getByRole('link', { name, exact: true }).click();
  const base =
    'http://127.0.0.1:' +
    server.httpServer.address().port +
    '/tests/racing/performance.html';
  await page.goto(base + '#/racing');
  await s('Modus', 'custom');
  await b('Erweiterte Einstellungen').click();
  await page.getByLabel('Name', { exact: true }).first().fill('Archivfahrer');
  await page.getByLabel('Runden', { exact: true }).fill('4');
  const dl = page.waitForEvent('download');
  await b('Setup exportieren').click();
  const path = await (await dl).path();
  const preset = JSON.parse(readFileSync(path));
  assert.equal(preset.config.objective.laps, 4);
  assert.equal(preset.config.roster[0].name, 'Archivfahrer');
  await page.getByLabel('Setup importieren').setInputFiles(path);
  await page
    .getByText(/Fehlende Versionen:/)
    .first()
    .waitFor();
  assert(
    (await b('Vorlage übernehmen').isDisabled()) &&
      (await b('Vorlage fahren').isDisabled()),
  );
  assert(!(await inv()).some((m) => m.id.startsWith('version:')));
  proof.preset = {
    checksum: preset.checksum,
    name: preset.config.roster[0].name,
    laps: preset.config.objective.laps,
    missing: preset.config.roster
      .filter((p) => p.driver.kind === 'neural')
      .map((p) => p.driver.version),
  };
  await s('Modus', 'free');
  await b('Fahrt starten').click();
  await wait(() => window.raceProbe.status().tick > 0);
  await page.keyboard.down('w');
  await wait(() => window.raceProbe.frame()[0].input.throttle === 1);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await b('Fortsetzen').click();
  await wait(() => window.raceProbe.frame()[0].input.throttle === 0);
  await page.keyboard.up('w');
  const events = await page.evaluate(() => window.raceProbe.events()),
    resume = events.findLast((e) => e.data.kind === 'resume');
  const controls = events.filter((e) => e.data.kind === 'control');
  assert(
    resume &&
      controls.filter((e) => e.sequence > resume.sequence)[0].data.input
        .throttle === 0,
  );
  proof.focus = { controls, resume };
  const abandoned = (await state()).id;
  await page.reload();
  await nav('Ergebnisse');
  await page
    .getByText('Unterbrochene Fahrt · ' + abandoned.slice(-8), { exact: true })
    .waitFor();
  assert(!(await inv()).some((m) => m.id === 'record:race:' + abandoned));
  proof.interrupted = abandoned;
  await nav('Spielmodi');
  await s('Modus', 'aiRace');
  await s('Ausführung', 'headless');
  await page.getByLabel('Runden', { exact: true }).fill('1');
  await s('Serienlänge', '2');
  await b('Fahrt starten').click();
  await saved();
  const one = await result();
  await page.reload();
  await s('Modus', 'aiRace');
  await page.getByRole('button', { name: /Serie fortsetzen · 1\/2/ }).click();
  await saved();
  const two = await result();
  assert.notEqual(one.session, two.session);
  assert.deepEqual(
    one.config.roster.map((p) => p.slot),
    two.config.roster.map((p) => 1 - p.slot),
  );
  assert.equal(
    (await inv()).filter((m) => m.id === 'record:race:' + one.session).length,
    1,
  );
  proof.series = [one, two].map((r) => ({
    session: r.session,
    config: r.configDigest,
    seed: r.config.seed,
    slots: r.config.roster.map((p) => p.slot),
    digest: r.eventDigest,
    work: r.work,
  }));
  await b('Zur Moduswahl').click();
  await nav('Ergebnisse');
  const summary = page.locator('summary').filter({ hasText: /^2\/2 Rennen/ });
  await summary.click();
  const details = summary.locator('..');
  const seriesText = await details.innerText();
  const model = one.config.roster[0].driver;
  const identity = model.version + ' (Genom ' + model.genome.slice(0, 12) + ')';
  assert(seriesText.includes('Modell ' + identity));
  assert(seriesText.includes('Gegner ' + identity));
  proof.seriesLabels = {
    model: model.version,
    genome: model.genome,
    text: seriesText,
  };
  await nav('Spielmodi');
  await s('Modus', 'custom');
  await page.getByLabel('Setup importieren').setInputFiles(path);
  await b('Vorlage übernehmen').click();
  await page.getByText('Vorlage gespeichert.').waitFor();
  const versions = (await inv()).filter((m) => m.id.startsWith('version:'));
  await b('Vorlage fahren').click();
  await wait(() => !!window.raceProbe.status().id);
  await b('Fahrt verwerfen').click();
  assert.deepEqual(
    (await inv()).filter((m) => m.id.startsWith('version:')),
    versions,
  );
  await s('Modus', 'aiRace');
  await s('Ausführung', 'accelerated');
  await page.getByLabel('Runden', { exact: true }).fill('1');
  await page.getByLabel('Feldgröße', { exact: true }).fill('4');
  await b('Fahrt starten').click();
  await wait(() => window.raceProbe.status().tick > 0);
  await b('Pause').click();
  const t = (await state()).tick;
  await b('Ein Tick').click();
  assert.equal((await state()).tick, t + 1);
  const frame = await page.evaluate(() => window.raceProbe.frame());
  assert.equal(frame.length, 4);
  await s('Fahrer', frame[1].id);
  await s('Kamera', 'Übersicht');
  await b('Fahrerinspektor').click();
  await page
    .getByText(new RegExp(frame[1].id + ' · Beobachtungstick'))
    .waitFor();
  const compare = page
    .getByRole('group', { name: 'Vergleichsfahrer (bis zu zwei)' })
    .getByRole('checkbox');
  await compare.nth(0).check();
  await compare.nth(1).check();
  assert(await compare.nth(2).isDisabled());
  const rates = ['1', '2', '5', '10', '25', '50', '0'];
  for (const r of rates) await s('Tempo', r);
  await s('Tempo', '1');
  const before = (await state()).tick;
  await b('Fortsetzen').click();
  await page.waitForFunction(
    (t) => window.raceProbe.status().tick >= t + 6,
    before,
  );
  await s('Tempo', '10');
  await page.waitForFunction(
    (t) => window.raceProbe.status().tick >= t + 120,
    before,
  );
  await s('Tempo', '1');
  const slowed = (await state()).tick;
  await page.waitForFunction(
    (t) => window.raceProbe.status().tick >= t + 6,
    slowed,
  );
  proof.speed = {
    rates,
    step: [t, t + 1],
    before,
    after: (await state()).tick,
    frame,
  };
  await s('Tempo', '0');
  await saved();
  const accelerated = await result();
  await b('Zur Moduswahl').click();
  await s('Ausführung', 'headless');
  await b('Fahrt starten').click();
  await saved();
  const headless = await result();
  assert.equal(headless.configDigest, accelerated.configDigest);
  for (const field of ['standings', 'drivers', 'work', 'elapsedSeconds'])
    assert.deepEqual(headless[field], accelerated[field]);
  proof.speed.completed = {
    config: accelerated.configDigest,
    accelerated: accelerated.session,
    headless: headless.session,
    work: headless.work,
    standings: headless.standings,
    elapsedSeconds: headless.elapsedSeconds,
  };
  await b('Zur Moduswahl').click();
  // Identical command history: camera and display rate only, no pause or step.
  await s('Ausführung', 'accelerated');
  await b('Fahrt starten').click();
  await wait(() => window.raceProbe.status().tick > 0);
  await s('Kamera', 'Frei');
  await s('Tempo', '10');
  await wait(() => window.raceProbe.status().tick >= 120);
  await s('Tempo', '1');
  await wait(() => window.raceProbe.status().tick >= 170);
  await s('Tempo', '0');
  await saved();
  const rateOnly = await result();
  assert.equal(rateOnly.eventDigest, headless.eventDigest);
  assert.deepEqual(rateOnly.standings, headless.standings);
  assert.deepEqual(rateOnly.drivers, headless.drivers);
  proof.speed.equalEventDigests = {
    headless: headless.eventDigest,
    accelerated: rateOnly.eventDigest,
    session: rateOnly.session,
    work: rateOnly.work,
  };
  await b('Zur Moduswahl').click();
  // Finish a real neural practice lap and compare the persisted D13 version bytes.
  await s('Modus', 'practice');
  await s('Fahrzeugsteuerung', 'ai');
  await s('Ausführung', 'headless');
  await s('Ziel', 'laps');
  await page.getByLabel('Runden', { exact: true }).fill('1');
  await b('Fahrt starten').click();
  await saved();
  const practice = await result();
  const afterPractice = (await inv()).filter((m) =>
    m.id.startsWith('version:'),
  );
  assert.equal(practice.standings[0].status, 'finished');
  assert.deepEqual(afterPractice, versions);
  assert(
    versions.some((m) => m.id === practice.config.roster[0].driver.version),
  );
  proof.practice = {
    session: practice.session,
    driver: practice.config.roster[0].driver,
    versionsBefore: versions,
    versionsAfter: afterPractice,
    lap: practice.standings[0].bestLap,
    work: practice.work,
  };
  await b('Zur Moduswahl').click();
  await s('Modus', 'continuousTrial');
  await s('Fahrzeugsteuerung', 'ai');
  await s('Ausführung', 'headless');
  await b('Fahrt starten').click();
  await wait(() =>
    window.raceProbe.events().some((e) => e.data.kind === 'lap'),
  );
  const cancelled = (await state()).id;
  await b('Fahrt verwerfen').click();
  assert(
    !(await inv()).some((m) => m.id.startsWith('record:race:' + cancelled)),
  );
  await b('Fahrt starten').click();
  await wait(() =>
    window.raceProbe.events().some((e) => e.data.kind === 'lap'),
  );
  await b('Fahrt abschließen').click();
  await saved();
  const trial = await result();
  assert(trial.drivers[0].history.length >= 1);
  proof.continuous = {
    cancelled,
    committed: trial.session,
    history: trial.drivers[0].history,
  };
  await b('Zur Moduswahl').click();
  await s('Modus', 'singleTrial');
  assert.equal(
    await page
      .getByRole('combobox', { name: 'Vergleichsrunde', exact: true })
      .count(),
    0,
  );
  await s('Fahrzeugsteuerung', 'ai');
  await s('Ausführung', 'headless');
  const historical = [];
  for (const [version, expected] of [
    ['version:c010d7d8-4310-4832-92fc-f018d808b088', 94.67548946895151],
    ['version:0ea0ca2d-2897-4e29-992b-3482b5524be8', 59.663774729747736],
  ]) {
    const selector = page.getByRole('combobox', {
      name: 'Modellversion',
      exact: true,
    });
    assert(
      (await selector.locator('option').allTextContents()).some((v) =>
        v.includes('rekonstruiert'),
      ),
    );
    await selector.selectOption(version);
    await b('Fahrt starten').click();
    await saved();
    const r = await result();
    const driver = r.config.roster[0].driver;
    assert.equal(driver.version, version);
    assert.equal(r.standings[0].status, 'finished');
    const solo = await page.evaluate(
      (v) => window.raceProbe.soloBaseline(v),
      version,
    );
    assert.equal(r.work.worldTicks, solo.tick);
    assert.equal(r.standings[0].bestLap, solo.lap);
    assert.equal(r.standings[0].rawTime, solo.finish);
    historical.push({
      version,
      genome: driver.genome,
      session: r.session,
      lap: r.standings[0].bestLap,
      historicalNodeLap: expected,
      browserMinusArchiveSeconds: solo.lap - expected,
      solo,
    });
    await b('Zur Moduswahl').click();
  }
  await s('Fahrzeugsteuerung', 'human');
  await s('Vergleichsrunde', historical[0].version);
  await b('Fahrt starten').click();
  await wait(() => window.raceProbe.status().tick > 0);
  await page.keyboard.down('w');
  await wait(() => !!window.raceProbe.trialReference());
  await page.keyboard.up('w');
  const reference = await page.evaluate(() =>
    window.raceProbe.trialReference(),
  );
  assert.equal(reference.session, historical[0].session);
  assert.equal(reference.seconds, historical[0].lap);
  assert.equal(reference.own, null);
  assert.match(reference.comparison, /rekonstruiert/);
  await b('Fahrt verwerfen').click();
  proof.historical = { historical, reference };
  await nav('Herausforderungen');
  assert(
    (await b('Duell fahren').isDisabled()) &&
      (await b('Zeitaufgabe fahren').isDisabled()),
  );
  await page.getByLabel('Gültige Runden').fill('1');
  await b('Rundenziel fahren').click();
  await b('Fahrt verwerfen').click();
  proof.challenges = {
    duel: 'missing certified opponent',
    time: 'missing verified human lap',
    laps: 'started and explicitly discarded',
  };
  assert.deepEqual(errors, []);
  publishJSON(file, { runtime, browser: browser.version(), proof, errors });
} catch (e) {
  if (page)
    process.stderr.write(
      (await page.locator('body').innerText()).slice(0, 2000) + '\n',
    );
  throw e;
} finally {
  await browser?.close();
  await server.close();
}
/* global window,Event */
