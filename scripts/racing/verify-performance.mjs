import { build, preview } from 'vite';
import { mkdirSync, appendFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import process from 'node:process';
import { strict as assert } from 'node:assert';
import { environment } from '../evolution-runtime.mjs';

const [mode, destination] = process.argv.slice(2);
if (
  !['benchmark', 'visible', 'headless', 'smoke'].includes(mode) ||
  !destination
)
  throw Error(
    'Expected benchmark|visible|headless|smoke and a new output directory',
  );
const headless = mode === 'headless' || mode === 'smoke',
  runtime = environment();
if (runtime.sourceDiff) throw Error('Commit the QA runtime before measurement');
mkdirSync(destination);
const write = (name, row) =>
  writeFileSync(
    join(destination, name + '.json'),
    JSON.stringify(row, null, 2) + '\n',
  );
const log = (name, row) =>
  appendFileSync(
    join(destination, name + '.ndjson'),
    JSON.stringify({ utc: new Date().toISOString(), ...row }) + '\n',
  );
const { chromium } = await import(
  process.env.ARENA_PLAYWRIGHT_MODULE
    ? pathToFileURL(process.env.ARENA_PLAYWRIGHT_MODULE).href
    : 'playwright'
);
const outDir = resolve(destination, 'build');
await build({
  build: {
    outDir,
    rollupOptions: { input: resolve('tests/racing/performance.html') },
  },
  logLevel: 'warn',
});
const server = await preview({
  build: { outDir },
  preview: { host: '127.0.0.1', port: 0, open: false },
  logLevel: 'error',
});
let browser, page;
try {
  browser = await chromium.launch({
    headless,
    executablePath: headless
      ? process.env.ARENA_CHROMIUM
      : process.env.ARENA_NATIVE_CHROME,
  });
  const system = await browser.newBrowserCDPSession(),
    info = await system.send('SystemInfo.getInfo');
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
  });
  page = await context.newPage();
  const cdp = await context.newCDPSession(page),
    errors = [];
  await cdp.send('Performance.enable');
  page.on('pageerror', (e) => {
    errors.push(String(e));
    log('errors', { error: String(e) });
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
      log('errors', { console: msg.text() });
    }
  });
  await page.goto(
    'http://127.0.0.1:' +
      server.httpServer.address().port +
      '/tests/racing/performance.html' +
      (headless ? '?headless=1' : '') +
      '#/racing',
  );
  const button = (name) => page.getByRole('button', { name, exact: true });
  const get = () => page.evaluate(() => window.raceProbe.status());
  async function sample() {
    const metrics = await cdp.send('Performance.getMetrics'),
      processes = (await system.send('SystemInfo.getProcessInfo')).processInfo;
    // Only inspect PIDs reported by this isolated Chrome instance.
    const pids = processes
      .map((p) => p.id)
      .filter((p) => Number.isSafeInteger(p) && p > 0);
    let rss = null;
    if (process.platform === 'win32' && pids.length)
      rss = Number(
        execFileSync(
          'powershell.exe',
          [
            '-NoProfile',
            '-Command',
            '(Get-Process -Id ' +
              pids.join(',') +
              ' -ErrorAction SilentlyContinue | Measure-Object WorkingSet64 -Sum).Sum',
          ],
          { encoding: 'utf8', windowsHide: true },
        ).trim(),
      );
    log('samples', {
      state: await get(),
      processes,
      rss,
      metrics: Object.fromEntries(
        metrics.metrics
          .filter((m) =>
            [
              'JSHeapUsedSize',
              'JSHeapTotalSize',
              'Nodes',
              'Documents',
              'TaskDuration',
            ].includes(m.name),
          )
          .map((m) => [m.name, m.value]),
      ),
    });
  }
  await page
    .getByRole('combobox', { name: 'Modus', exact: true })
    .selectOption('aiRace');
  await page
    .getByRole('combobox', { name: 'Ausführung', exact: true })
    .selectOption(headless ? 'headless' : 'live');
  if (mode === 'benchmark')
    await page.getByLabel('Runden', { exact: true }).fill('1');
  else
    await page
      .getByRole('combobox', { name: 'Ziel', exact: true })
      .selectOption('timed');
  await page
    .getByLabel('Feldgröße', { exact: true })
    .fill(mode === 'benchmark' ? '8' : '4');
  write('start', {
    runtime,
    mode,
    started: new Date().toISOString(),
    browser: browser.version(),
    gpu: info.gpu,
    runnerPid: process.pid,
    viewport: [1280, 800],
    load: 'one test browser and coordinator; normal machine services',
    field: mode === 'benchmark' ? 8 : 4,
  });
  if (mode === 'benchmark') {
    const windows = [];
    for (let n = 0; n < 3; n++) {
      await button('Fahrt starten').click();
      await page.waitForFunction(
        () => window.raceProbe.status().tick >= 300,
        null,
        { timeout: 45000 },
      );
      const raw = await page.evaluate(() => window.raceProbe.window(6000));
      const deltas = raw.times.slice(1).map((v, i) => v - raw.times[i]),
        sorted = [...deltas].sort((a, b) => a - b);
      const seconds = (raw.times.at(-1) - raw.times[0]) / 1000,
        fps = deltas.length / seconds,
        ratio = (raw.ticks.at(-1) - raw.ticks[0]) / 60 / seconds,
        p95 = sorted[Math.ceil(sorted.length * 0.95) - 1];
      const row = { n, seconds, fps, p95, ratio, raw };
      windows.push(row);
      log('windows', row);
      await button('Fahrt verwerfen').click();
    }
    const med = (k) => windows.map((w) => w[k]).sort((a, b) => a - b)[1];
    const pass =
      med('fps') >= 30 &&
      windows.every(
        (w) =>
          w.p95 <= 50 &&
          w.ratio >= 0.99 &&
          !w.raw.hidden &&
          !/swiftshader|llvmpipe/i.test(w.raw.renderer),
      );
    await sample();
    write('end', {
      windows: windows.map(({ raw, ...r }) => ({
        ...r,
        renderer: raw.renderer,
      })),
      medianFPS: med('fps'),
      maxP95: Math.max(...windows.map((w) => w.p95)),
      minRatio: Math.min(...windows.map((w) => w.ratio)),
      errors,
      pass,
    });
    assert(pass && !errors.length, 'Eight-car reference missed a threshold');
  } else {
    const required = mode === 'smoke' ? 30000 : headless ? 7200000 : 1200000;
    let active = 0,
      count = 0,
      contacts = 0,
      lastSample = 0,
      digest,
      starter;
    const start = Date.now();
    while (active < required) {
      await button('Fahrt starten').click();
      await page.waitForFunction(() => !!window.raceProbe.status().id);
      const id = (await get()).id,
        since = Date.now();
      if (!id) throw Error('Session did not acquire its store');
      while (true) {
        const state = await get();
        if (state.committed === 'record:race:' + id) break;
        if (
          state.paused ||
          state.phase === 'fault' ||
          errors.length ||
          Date.now() - since > 360000
        )
          throw Error('Inactive or failed race ' + JSON.stringify(state));
        if (Date.now() - lastSample >= 15000) {
          await sample();
          lastSample = Date.now();
        }
        await page.waitForTimeout(400);
      }
      const receipt = await page.evaluate(() => window.raceProbe.stored());
      assert.equal(receipt.pending, 0);
      assert.equal(receipt.id, id);
      if (count === 0) {
        digest = receipt.digest;
        starter = receipt.starter;
      }
      assert.equal(receipt.digest, digest);
      assert.equal(receipt.starter, starter);
      assert(receipt.work.vehicleTicks === 4 * receipt.work.worldTicks);
      contacts += receipt.contacts;
      count++;
      const state = await get();
      active = headless ? state.computeMs : state.visibleMs;
      log('sessions', { ordinal: count, activeMs: active, receipt });
      await button('Zur Moduswahl').click();
      await page.waitForFunction(() => !window.raceProbe.status().id);
      log('cleanup', {
        ordinal: count,
        ...(await page.evaluate((id) => window.raceProbe.cleanup(id), id)),
      });
    }
    await sample();
    const pass = count >= 2 && contacts > 0 && !errors.length;
    write('end', {
      ended: new Date().toISOString(),
      activeMs: active,
      wallMs: Date.now() - start,
      required,
      count,
      contacts,
      digest,
      errors,
      pass,
    });
    assert(pass, 'Missing repeat/contact/cleanup coverage');
  }
} catch (e) {
  write('failure', {
    error: String(e),
    url: page?.url(),
    body: page
      ? (
          await page
            .locator('body')
            .innerText({ timeout: 3000 })
            .catch(() => '')
        ).slice(0, 3000)
      : null,
  });
  throw e;
} finally {
  await browser?.close();
  await server.close();
}
/* global window */
