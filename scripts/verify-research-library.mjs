import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL, URL } from 'node:url';
import process from 'node:process';
import { preview } from 'vite';
import { environment } from './evolution-runtime.mjs';
import { publishJSON } from './research/campaign.mjs';
import { sha } from './research/manifest.mjs';
const { releaseCatalog } = await import('../src/storage/releaseCatalog.ts');
const { chromium } = await import(
  process.env.ARENA_PLAYWRIGHT_MODULE
    ? pathToFileURL(process.env.ARENA_PLAYWRIGHT_MODULE).href
    : 'playwright'
);
const root = 'docs/intelligence-validation/evidence/historical';
const destination =
  process.argv[2] ??
  'docs/intelligence-validation/evidence/browser-official-starter.json';
const original = JSON.parse(
  readFileSync(root + '/roles.json', 'utf8'),
).measured.find((row) => row.roles.includes('Finaler Champion'));
const file = resolve(root, original.package);
assert.equal(sha(readFileSync(file)), original.packageSHA256);
const server = await preview({
    preview: { host: '127.0.0.1', port: 0, open: false },
  }),
  url = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.ARENA_CHROMIUM,
  });
  const page = await browser.newPage(),
    errors = [],
    assets = new Set();
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (
      response.status() === 200 &&
      path.startsWith('/assets/') &&
      /\.(?:css|js)$/.test(path)
    )
      assets.add(path);
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url + '#/models');
  const source = page.getByLabel('Modellquelle'),
    starter = source.locator('option[value="starter"]:enabled');
  await starter.waitFor({ state: 'attached' });
  await source.selectOption('starter');
  const starterClone = 'Freigegebener Starter · Browserprüfung';
  await page.getByLabel('Modellname', { exact: true }).fill(starterClone);
  await page.getByRole('button', { name: 'Starter klonen' }).click();
  await page.getByRole('button', { name: new RegExp(starterClone) }).waitFor();
  await source.selectOption('file');
  await page
    .getByRole('link', { name: 'Modellpaket im Speicher öffnen' })
    .click();
  await page.getByLabel('Paket zur Prüfung öffnen').setInputFiles(file);
  await page
    .getByRole('button', { name: 'Geprüftes Paket importieren' })
    .click();
  await page.getByText('Import abgeschlossen.').waitFor();
  await page.goto(url + '#/models');
  await source.selectOption('clone');
  await page.getByLabel('Version für die Kopie').selectOption(original.version);
  const name = 'Historischer G99-Klon · Browserprüfung';
  await page.getByLabel('Modellname', { exact: true }).fill(name);
  await page.getByRole('button', { name: 'Gewählte Version klonen' }).click();
  await page.getByRole('button', { name: new RegExp(name) }).waitFor();
  await page.reload();
  await page.getByRole('button', { name: new RegExp(name) }).waitFor();
  await starter.waitFor({ state: 'attached' });
  await page.getByRole('button', { name: new RegExp(starterClone) }).waitFor();
  const official = await page.evaluate(async () => {
    const request = (operation) =>
      new Promise((resolve, reject) => {
        operation.onsuccess = () => resolve(operation.result);
        operation.onerror = () => reject(operation.error);
      });
    const db = await request(globalThis.indexedDB.open('arena-training'));
    try {
      const read = async (id) => {
        const bytes = await request(
          db.transaction('data').objectStore('data').get(id),
        );
        return JSON.parse(new globalThis.TextDecoder().decode(bytes));
      };
      const pointer = await read('settings:official-Starter');
      const manifest = await read(pointer.id);
      return {
        role: manifest.role,
        version: manifest.freeze.version,
        genome: manifest.freeze.genome,
        validationHash: manifest.validationHash,
      };
    } finally {
      db.close();
    }
  });
  assert.deepEqual(official, {
    role: 'Starter',
    version: releaseCatalog.Starter.freeze.version,
    genome: releaseCatalog.Starter.freeze.genome,
    validationHash: releaseCatalog.Starter.review.validationHash,
  });
  const owned = await page
    .getByRole('button', { name: /Finaler Champion/ })
    .count();
  assert(owned >= 1);
  assert.deepEqual(errors, []);
  const bundle = {};
  for (const path of [...assets].sort())
    bundle[path] = sha(readFileSync(resolve('dist', '.' + path)));
  assert(Object.keys(bundle).length > 0);
  publishJSON(destination, {
    schema: 1,
    runtime: environment(),
    browser: browser.version(),
    headless: true,
    bundle,
    artifact: original.packageSHA256,
    fingerprint: original.fingerprint,
    version: original.version,
    imported: true,
    cloneSurvivedReload: true,
    officialStarterAvailable: true,
    officialStarterCloneSurvivedReload: true,
    official,
    pageErrors: errors,
  });
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
