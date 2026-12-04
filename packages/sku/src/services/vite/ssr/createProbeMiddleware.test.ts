import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  bindProbeDrainSignals,
  createProbeMiddleware,
} from './createProbeMiddleware.js';

describe('createProbeMiddleware', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('logs readiness transitions through logger.info when logger is provided', () => {
    const consoleInfo = vi.spyOn(console, 'info').mockImplementation(() => {});
    const logger = { info: vi.fn(), error: vi.fn() };

    const probes = createProbeMiddleware({ logger });
    probes.markReady();
    probes.markReady();
    probes.markDraining();
    probes.markReady();

    expect(logger.info.mock.calls).toEqual([
      [{ previous: 'starting', next: 'ready' }, 'readiness starting -> ready'],
      [{ previous: 'ready', next: 'draining' }, 'readiness ready -> draining'],
    ]);
    expect(logger.error).not.toHaveBeenCalled();
    expect(consoleInfo).not.toHaveBeenCalled();
  });

  it('falls back to console.info when logger is omitted', () => {
    const consoleInfo = vi.spyOn(console, 'info').mockImplementation(() => {});

    const probes = createProbeMiddleware();
    probes.markReady();
    probes.markDraining();

    expect(consoleInfo.mock.calls).toEqual([
      ['readiness starting -> ready'],
      ['readiness ready -> draining'],
    ]);
  });
});

describe('bindProbeDrainSignals', () => {
  const unbinders: Array<() => void> = [];

  afterEach(() => {
    for (const unbind of unbinders.splice(0)) {
      unbind();
    }
  });

  it('re-raises SIGINT when it is the only listener', () => {
    const markDraining = vi.fn();
    const kill = vi
      .spyOn(process, 'kill')
      .mockImplementation(() => true as never);
    unbinders.push(bindProbeDrainSignals(markDraining));

    process.emit('SIGINT');

    expect(markDraining).toHaveBeenCalledTimes(1);
    expect(kill).toHaveBeenCalledWith(process.pid, 'SIGINT');
    expect(process.listenerCount('SIGINT')).toBe(0);
    kill.mockRestore();
  });

  it('leaves an existing SIGTERM listener to exit the process', () => {
    const markDraining = vi.fn();
    const other = vi.fn();
    process.on('SIGTERM', other);
    const kill = vi
      .spyOn(process, 'kill')
      .mockImplementation(() => true as never);
    unbinders.push(() => {
      process.removeListener('SIGTERM', other);
    });
    unbinders.push(bindProbeDrainSignals(markDraining));

    process.emit('SIGTERM');

    expect(markDraining).toHaveBeenCalledTimes(1);
    expect(other).toHaveBeenCalledTimes(1);
    expect(kill).not.toHaveBeenCalled();
    expect(process.listenerCount('SIGTERM')).toBe(2);
    kill.mockRestore();
  });
});
