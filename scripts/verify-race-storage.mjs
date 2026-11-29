import { build, preview } from 'vite';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import process from 'node:process';
const outDir = resolve('dist/race-storage');
const destination = process.argv[2];
if (!destination) throw Error('Evidence path required');
const { chromium } = await import(
  process.env.ARENA_PLAYWRIGHT_MODULE
    ? pathToFileURL(process.env.ARENA_PLAYWRIGHT_MODULE).href
    : 'playwright'
);
await build({
  build: {
    outDir,
    rollupOptions: { input: resolve('tests/racing/storage.html') },
  },
  logLevel: 'error',
});
const server = await preview({
  build: { outDir },
  preview: { host: '127.0.0.1', port: 0, open: false },
  logLevel: 'error',
});
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.ARENA_CHROMIUM,
  });
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(
    'http://127.0.0.1:' +
      server.httpServer.address().port +
      '/tests/racing/storage.html',
  );
  const proof = await page.evaluate(() => window.raceStorageProof());
  if (errors.length) throw Error(errors.join('\n'));
  const sha = execFileSync('git', ['rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim();
  const dirty = execFileSync(
    'git',
    [
      'status',
      '--porcelain',
      '--',
      'src',
      'tests/racing',
      'scripts/verify-race-storage.mjs',
    ],
    { encoding: 'utf8' },
  ).trim();
  await writeFile(
    destination,
    JSON.stringify(
      { sha, dirty, browser: browser.version(), proof, errors },
      null,
      2,
    ) + '\n',
  );
} finally {
  await browser?.close();
  await server.close();
}
/* global window */
