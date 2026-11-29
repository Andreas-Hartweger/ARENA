import { Buffer } from 'node:buffer';
import { execFileSync, spawn } from 'node:child_process';
import { closeSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, join } from 'node:path';
import { performance } from 'node:perf_hooks';
import process from 'node:process';
import { setTimeout, clearTimeout } from 'node:timers';
import { URL, fileURLToPath } from 'node:url';
import '../../../scripts/evolution-runtime.mjs';

const { denseLayer } = await import('../../../src/ai/network.ts');
const channels = 248,
  firstWidth = 32,
  secondWidth = 16;
const firstEnd = (channels + 1) * firstWidth;
const secondEnd = firstEnd + (firstWidth + 1) * secondWidth;
const maxRows = 4096;

export function gpuSourceHashes(entryURL) {
  const entry = basename(fileURLToPath(entryURL));
  return Object.fromEntries(
    [entry, 'inference.mjs', 'first-layer.cl', 'opencl_worker.py'].map(
      (name) => [
        name,
        createHash('sha256')
          .update(readFileSync(new URL(name, entryURL)))
          .digest('hex'),
      ],
    ),
  );
}

async function receive(iterator, length) {
  const result = Buffer.allocUnsafe(length);
  let offset = 0;
  while (offset < length) {
    const { value, done } = await iterator.next();
    if (done || value.length > length - offset)
      throw Error('Invalid OpenCL reply length');
    value.copy(result, offset);
    offset += value.length;
  }
  return result;
}

// A batch may contain many observations of one brain or one observation per brain.
// The application uses this backend in the independent, local generation verifier.
export class GpuInference {
  #child;
  #reader;
  #closed;
  #weights;
  #busy = false;

  static async open(brains, directory) {
    if (process.platform !== 'win32')
      throw Error('The native OpenCL host requires Windows');
    if (brains.length < 1 || brains.length > 64)
      throw Error('Expected one to 64 brains');
    const weights = brains.map((brain) => {
      if (
        brain.dimensions.join(',') !== '248,32,16,3' ||
        brain.activation !== 'tanh'
      ) {
        throw Error('Expected the 03A Float64 tanh network');
      }
      return brain.parameters();
    });
    const bank = new Float64Array(weights.length * firstEnd);
    for (const [model, source] of weights.entries()) {
      const offset = model * firstEnd;
      for (let i = 0; i < channels; i++) {
        for (let j = 0; j < firstWidth; j++)
          bank[offset + i * firstWidth + j] = source[j * channels + i];
      }
      bank.set(
        source.subarray(channels * firstWidth, firstEnd),
        offset + channels * firstWidth,
      );
    }
    const path = join(directory, 'gpu-weights.f64');
    writeFileSync(path, Buffer.from(bank.buffer), { flag: 'wx' });
    // A Windows App Execution Alias can be a launcher. Own the actual interpreter
    // process so a timeout also terminates the process holding the OpenCL queue.
    const python = execFileSync(
      'python',
      ['-c', 'import sys; print(sys.executable)'],
      {
        windowsHide: true,
        encoding: 'utf8',
        timeout: 10000,
      },
    ).trim();
    const log = openSync(join(directory, 'opencl.log'), 'wx');
    let child;
    try {
      child = spawn(
        python,
        [
          '-u',
          fileURLToPath(new URL('./opencl_worker.py', import.meta.url)),
          path,
        ],
        {
          windowsHide: true,
          stdio: ['pipe', 'pipe', log],
        },
      );
    } finally {
      closeSync(log);
    }
    const gpu = new GpuInference(child, weights);
    try {
      const ready = await gpu.#reply(1);
      if (ready[0] !== 82) throw Error('Invalid OpenCL startup handshake');
      return gpu;
    } catch (error) {
      child.kill();
      throw error;
    }
  }

  constructor(child, weights) {
    this.#child = child;
    this.#weights = weights;
    this.#reader = child.stdout[Symbol.asyncIterator]();
    this.#closed = new Promise((resolve) => {
      child.once('error', (error) => resolve({ error }));
      child.once('close', (code, signal) => resolve({ code, signal }));
    });
    // The write callback receives EPIPE if the worker exits during a transfer.
    child.stdin.on('error', () => {});
  }

  async #reply(bytes) {
    const timer = setTimeout(() => this.#child.kill(), 60000);
    try {
      return await receive(this.#reader, bytes);
    } finally {
      clearTimeout(timer);
    }
  }

  // With shared observations the output order is observation, then model, then action.
  async evaluate(values, { sharedObservations = false } = {}) {
    if (
      !(values instanceof Float64Array) ||
      typeof sharedObservations !== 'boolean'
    )
      throw Error('Invalid GPU observation bank');
    const inputRows = values.length / channels;
    const count = sharedObservations
      ? inputRows * this.#weights.length
      : inputRows;
    if (
      !Number.isInteger(inputRows) ||
      count < 1 ||
      count > maxRows ||
      (!sharedObservations &&
        this.#weights.length > 1 &&
        count !== this.#weights.length)
    )
      throw Error('Invalid GPU observation bank');
    for (const value of values)
      if (!Number.isFinite(value))
        throw Error('Invalid input channel in GPU batch');
    if (this.#busy) throw Error('Overlapping OpenCL requests');
    this.#busy = true;
    const header = Buffer.alloc(8);
    header.writeUInt32LE(inputRows);
    header.writeUInt32LE(Number(sharedObservations), 4);
    const start = performance.now();
    const timer = setTimeout(() => this.#child.kill(), 60000);
    try {
      const input = Buffer.from(
        values.buffer,
        values.byteOffset,
        values.byteLength,
      );
      const pipe = this.#child.stdin;
      pipe.cork();
      const sent = new Promise((resolve, reject) => {
        pipe.write(header);
        pipe.write(input, (error) => (error ? reject(error) : resolve()));
      });
      pipe.uncork();
      await sent;
      const response = await this.#reply(16 + count * firstWidth * 8);
      const sums = new Float64Array(count * firstWidth);
      new Uint8Array(sums.buffer).set(response.subarray(16));
      const output = new Float64Array(count * 3);
      for (let row = 0; row < count; row++) {
        const hidden = sums.subarray(row * firstWidth, (row + 1) * firstWidth);
        for (let j = 0; j < hidden.length; j++) {
          if (!Number.isFinite(hidden[j]))
            throw Error('Nonfinite weighted sum in GPU first layer');
          hidden[j] = Math.tanh(hidden[j]);
        }
        const weights = this.#weights[row % this.#weights.length];
        const second = denseLayer(
          hidden,
          weights,
          firstEnd,
          secondWidth,
          'tanh',
        );
        output.set(
          denseLayer(second, weights, secondEnd, 3, 'linear'),
          row * 3,
        );
      }
      return {
        output,
        elapsedMs: performance.now() - start,
        openclMs: Number(response.readBigUInt64LE(0)) / 1e6,
        kernelMs: Number(response.readBigUInt64LE(8)) / 1e6,
      };
    } finally {
      clearTimeout(timer);
      this.#busy = false;
    }
  }

  async close() {
    this.#child.stdin.end();
    const timer = setTimeout(() => this.#child.kill(), 60000);
    try {
      const result = await this.#closed;
      if (result.code !== 0)
        throw Error(
          'OpenCL host stopped: ' +
            (result.error ?? result.signal ?? result.code),
        );
    } finally {
      clearTimeout(timer);
    }
  }
}
