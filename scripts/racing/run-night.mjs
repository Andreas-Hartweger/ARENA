// One local 03A allocation, sequential jobs. Each worker owns its actual evidence and budget.
import { spawn, execFileSync } from 'node:child_process';
import {
  appendFileSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
} from 'node:fs';
import { hostname } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import process from 'node:process';

const [id, date, source] = process.argv.slice(2);
const notBefore = Date.parse(date);
if (
  !/^night-[a-z0-9-]{1,40}$/.test(id ?? '') ||
  !Number.isFinite(notBefore) ||
  !/^[a-f0-9]{40}$/.test(source ?? '')
)
  throw Error(
    'Expected a new night run ID, an ISO timestamp with offset and a committed source SHA',
  );
const root = resolve('race-runs/03a'),
  dir = join(root, id);
const assigned = JSON.parse(
  readFileSync(join(root, 'assignment.json')),
).definition;
if (!assigned.machines.some((m) => m.id === hostname()))
  throw Error('No allocation for this host');
const tracked = [
  'src',
  'scripts',
  'tests',
  'package.json',
  'package-lock.json',
  'vite.config.ts',
  'docs/racing-game-modes/specification',
];
function verify() {
  const git = (...args) =>
    execFileSync('git', args, { encoding: 'utf8' }).trim();
  if (
    git('branch', '--show-current') !== 'feature/batch-03a-racing-game-modes' ||
    git('status', '--porcelain', '--', ...tracked) ||
    git('diff', '--name-only', source, 'HEAD', '--', ...tracked)
  )
    throw Error('Night jobs require the agreed worktree and frozen sources');
  for (const name of ['ARENA_PLAYWRIGHT_MODULE', 'ARENA_CHROMIUM'])
    if (!process.env[name] || !existsSync(process.env[name]))
      throw Error('Missing local browser input: ' + name);
}
verify();
mkdirSync(dir);
const log = (row) =>
  appendFileSync(
    join(dir, 'phases.ndjson'),
    JSON.stringify({ utc: new Date().toISOString(), ...row }) + '\n',
  );
log({
  state: 'scheduled',
  id,
  host: hostname(),
  supervisor: process.pid,
  source,
  notBefore: new Date(notBefore).toISOString(),
});
async function phase(name, args) {
  verify();
  const stdout = openSync(join(dir, name + '.stdout'), 'wx');
  const stderr = openSync(join(dir, name + '.stderr'), 'wx');
  try {
    const child = spawn(process.execPath, args, {
      stdio: ['ignore', stdout, stderr],
      windowsHide: true,
    });
    log({ phase: name, state: 'started', pid: child.pid, args });
    const status = await new Promise((ok, bad) => {
      child.once('error', bad);
      child.once('close', (code, signal) => ok({ code, signal }));
    });
    log({ phase: name, state: 'ended', ...status });
    if (status.code !== 0)
      throw Error(name + ' exited with ' + JSON.stringify(status));
  } finally {
    closeSync(stdout);
    closeSync(stderr);
  }
}
try {
  while (notBefore > Date.now())
    await wait(Math.min(60000, notBefore - Date.now()));
  await phase('research', ['scripts/racing/train-campaign.mjs']);
  await phase('validation', ['scripts/racing/train-campaign.mjs', '--final']);
  await phase('headless', [
    'scripts/racing/verify-performance.mjs',
    'headless',
    join(dir, 'headless'),
  ]);
  await phase('training', [
    'scripts/verify-training-browser.mjs',
    join(dir, 'training'),
    'endurance',
  ]);
  log({ state: 'completed' });
} catch (e) {
  log({ state: 'stopped', error: String(e) });
  throw e;
}
