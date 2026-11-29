import { build, preview } from 'vite';
import { strict as assert } from 'node:assert';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import process from 'node:process';
const { chromium } = await import(
  process.env.ARENA_PLAYWRIGHT_MODULE
    ? pathToFileURL(process.env.ARENA_PLAYWRIGHT_MODULE).href
    : 'playwright'
);
const destination = process.argv[2];
if (!destination) throw Error('Supply local evidence path');
await build({ logLevel: 'error' });
const server = await preview({
  preview: { host: '127.0.0.1', port: 0, open: false },
  logLevel: 'error',
});
let browser, activePage;
try {
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.ARENA_CHROMIUM,
    args: ['--enable-unsafe-swiftshader'],
  });
  const context = await browser.newContext({
    viewport: { width: 1080, height: 800 },
  });
  const page = await context.newPage(),
    errors = [],
    proof = {};
  activePage = page;
  page.on('pageerror', (e) => {
    errors.push(String(e));
    process.stderr.write(String(e) + '\n');
  });
  const base = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
  const button = (name) => page.getByRole('button', { name, exact: true });
  const select = (name, v) =>
    page.getByRole('combobox', { name, exact: true }).selectOption(v);
  const saved = () =>
    page.getByText('Gespeichert', { exact: true }).waitFor({ timeout: 150000 });
  const record = async () => {
    const downloading = page.waitForEvent('download');
    await button('JSON exportieren').click();
    return JSON.parse(await readFile(await (await downloading).path(), 'utf8'))
      .result;
  };
  await page.goto(base + '#/racing');
  await select('Modus', 'playerRace');
  assert(await button('Fahrt starten').isDisabled());
  assert.match(
    await page.locator('main').innerText(),
    /Solo- und Rennnachweis/,
  );
  await select('Modus', 'free');
  await button('Fahrt starten').click();
  await button('Fahrt abschließen').waitFor({ timeout: 30000 });
  await page.keyboard.down('w');
  await page.waitForFunction(() => /Gas 100 %/.test(document.body.innerText));
  proof.beforeBlur = await page.getByText(/· Gas /).innerText();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await button('Fortsetzen').waitFor();
  await button('Fortsetzen').click();
  await page.waitForFunction(() => /Gas 0 %/.test(document.body.innerText));
  proof.afterResume = await page.getByText(/· Gas /).innerText();
  await page.keyboard.up('w');
  await select('Kamera', 'Follow');
  await select('Kamera', 'Frei');
  await button('Fahrt abschließen').click();
  await saved();
  const free = await record();
  assert.equal(free.config.mode, 'free');
  assert(free.drivers[0].distanceM > 0);
  proof.free = {
    id: free.session,
    elapsed: free.elapsedSeconds,
    distance: free.drivers[0].distanceM,
    events: free.eventDigest,
  };
  await page.getByRole('link', { name: 'Ergebnisse', exact: true }).click();
  await page.reload();
  await page.getByText(/Reguläre Spielerstarts 0/).waitFor();
  await page.locator('summary').first().click();
  assert.equal((await record()).session, free.session);
  await page.getByRole('link', { name: 'Spielmodi', exact: true }).click();
  await select('Modus', 'practice');
  await button('GT-01-Diagnose ausführen').click();
  proof.diagnostic = await page.getByText(/Bremsweg aus 100/).innerText();
  await select('Übungsszenario', 'rolling');
  await button('Fahrt starten').click();
  await page
    .getByText(/21.6 km\/h/)
    .first()
    .waitFor({ timeout: 20000 });
  await button('Übung wiederholen').click();
  await button('Fahrt verwerfen').click();
  await select('Modus', 'aiRace');
  await select('Ausführung', 'headless');
  await page.getByLabel('Runden', { exact: true }).fill('1');
  proof.researchFields = [];
  for (const field of [2, 4, 8]) {
    await page.getByLabel('Feldgröße', { exact: true }).fill(String(field));
    if (field === 4) await select('Ziel', 'timed');
    else {
      await select('Ziel', 'laps');
      await page.getByLabel('Runden', { exact: true }).fill('1');
    }
    await button('Fahrt starten').click();
    await saved();
    const r = await record();
    assert.equal(r.config.roster.length, field);
    assert.equal(r.config.execution, 'headless');
    assert(r.standings.every((c) => c.status !== 'running'));
    assert(r.drivers.every((d) => d.distanceM > 0));
    proof.researchFields.push({
      field,
      objective: r.config.objective,
      id: r.session,
      elapsed: r.elapsedSeconds,
      digest: r.eventDigest,
      standings: r.standings,
      genomes: r.config.roster.map((p) => p.driver.genome),
    });
    await button('Zur Moduswahl').click();
  }
  await page.getByRole('link', { name: 'Trainingslabor', exact: true }).click();
  await button('Training starten').click();
  await button('Pause').click();
  await page.getByText('Pausiert', { exact: true }).waitFor({ timeout: 45000 });
  await page.getByRole('link', { name: 'Modelle', exact: true }).click();
  await page.getByText('Pausiert', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Spielmodi', exact: true }).click();
  await select('Modus', 'free');
  await button('Fahrt starten').click();
  await page
    .getByRole('alert')
    .filter({ hasText: 'Sitzung besitzt' })
    .waitFor();
  await page.getByRole('link', { name: 'Trainingslabor', exact: true }).click();
  await page.getByText('Pausiert', { exact: true }).waitFor();
  await button('Abbrechen').click();
  await button('Lauf abbrechen').click();
  await page.getByText('Abgebrochen', { exact: true }).first().waitFor();
  proof.trainingOwnership =
    'Paused → Library → race start rejected → same paused training → explicit cancellation';
  assert.deepEqual(errors, []);
  const source = execFileSync('git', ['rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim();
  const files = execFileSync(
    'git',
    [
      'ls-files',
      '--cached',
      '--others',
      '--exclude-standard',
      '--',
      'src',
      'scripts/calibration.ts',
      'scripts/verify-race-modes.mjs',
    ],
    { encoding: 'utf8' },
  )
    .trim()
    .split(/\r?\n/)
    .sort();
  const digest = createHash('sha256');
  for (const name of files)
    digest.update(name + '\0').update(await readFile(name));
  await writeFile(
    destination,
    JSON.stringify(
      {
        source,
        sourceTree: digest.digest('hex'),
        browser: browser.version(),
        proof,
        errors,
      },
      null,
      2,
    ) + '\n',
  );
} catch (error) {
  if (activePage)
    process.stderr.write(
      (await activePage.locator('body').innerText()).slice(0, 2000) + '\n',
    );
  throw error;
} finally {
  await browser?.close();
  await server.close();
}
/* global window,document,Event */
