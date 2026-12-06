import { execFileSync, spawn } from 'node:child_process';
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import process from 'node:process';

const [operation, input, fingerprint] = process.argv.slice(2);
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const git = (cwd, ...args) =>
  execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

function validate(manifest) {
  const { id, source, checkout, output, script, args } = manifest;
  if (
    manifest.schema !== 'arena.standalone.v1' ||
    !/^[a-z0-9][a-z0-9-]{0,62}$/.test(id) ||
    !/^[a-f0-9]{40}$/.test(source) ||
    !isAbsolute(checkout) ||
    !isAbsolute(output) ||
    !/^scripts\/[a-zA-Z0-9/_-]+\.mjs$/.test(script) ||
    !Array.isArray(args) ||
    args.some((s) => typeof s !== 'string')
  )
    throw Error('Invalid standalone manifest');
  const cwd = realpathSync(checkout);
  const target = resolve(realpathSync(resolve(output, '..')), id);
  const offset = relative(cwd, target);
  if (
    target !== resolve(output) ||
    (!offset.startsWith('..' + sep) && !isAbsolute(offset))
  )
    throw Error('Runner output must be a named directory outside its checkout');
  if (
    git(cwd, 'rev-parse', 'HEAD') !== source ||
    git(cwd, 'status', '--porcelain') ||
    git(cwd, 'ls-files', '--', script) !== script
  )
    throw Error(
      'Runner requires the exact clean source and a tracked entry point',
    );
  if (
    digest(readFileSync(join(cwd, 'package-lock.json'))) !== manifest.lockSha256
  )
    throw Error('Runner lockfile differs');
  return { cwd, target };
}

function append(target, state, data = {}) {
  writeFileSync(
    join(target, 'status.ndjson'),
    JSON.stringify({ utc: new Date().toISOString(), state, ...data }) + '\n',
    { flag: 'a' },
  );
}

function launch(file) {
  const declaration = readFileSync(file);
  const manifest = JSON.parse(declaration);
  const { cwd, target } = validate(manifest);
  mkdirSync(target);
  const frozen = join(target, 'manifest.json');
  writeFileSync(frozen, declaration, { flag: 'wx' });
  const sha256 = digest(declaration);
  append(target, 'queued', { manifestSha256: sha256, source: manifest.source });
  const supervisor = spawn(
    process.execPath,
    [
      join(cwd, 'scripts/profiles-tracks/standalone.mjs'),
      'supervise',
      frozen,
      sha256,
    ],
    { cwd, detached: true, stdio: 'ignore', windowsHide: true },
  );
  if (!supervisor.pid) throw Error('Could not launch runner supervisor');
  supervisor.unref();
  process.stdout.write(
    JSON.stringify({ pid: supervisor.pid, output: target, sha256 }) + '\n',
  );
}

async function supervise(file, expected) {
  const declaration = readFileSync(file);
  if (digest(declaration) !== expected) throw Error('Frozen manifest differs');
  const manifest = JSON.parse(declaration);
  const { cwd, target } = validate(manifest);
  const stamp = new Date(Date.now() - process.uptime() * 1000).toISOString();
  append(target, 'supervisor', { pid: process.pid, startedUtc: stamp });
  const stdout = createWriteStream(join(target, 'stdout.log'), { flags: 'wx' });
  const stderr = createWriteStream(join(target, 'stderr.log'), { flags: 'wx' });
  try {
    const child = spawn(
      process.execPath,
      [join(cwd, manifest.script), target, ...manifest.args],
      { cwd, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
    );
    child.stdout.pipe(stdout);
    child.stderr.pipe(stderr);
    append(target, 'running', {
      pid: child.pid,
      supervisor: process.pid,
      source: manifest.source,
    });
    const result = await new Promise((ok, fail) => {
      child.once('error', fail);
      child.once('close', (code, signal) => ok({ code, signal }));
      stdout.once('error', fail);
      stderr.once('error', fail);
    });
    validate(manifest);
    append(target, result.code === 0 ? 'completed' : 'failed', result);
    process.exitCode = result.code === 0 ? 0 : 1;
  } catch (error) {
    append(target, 'failed', { error: String(error) });
    process.exitCode = 1;
  } finally {
    stdout.end();
    stderr.end();
  }
}

if (operation === 'launch') launch(input);
else if (operation === 'status') {
  const path = join(input, 'status.ndjson');
  if (!existsSync(path) || !statSync(path).isFile())
    throw Error('Runner status missing');
  process.stdout.write(readFileSync(path));
} else if (operation === 'supervise') await supervise(input, fingerprint);
else throw Error('Expected launch <manifest> or status <absolute output>');
