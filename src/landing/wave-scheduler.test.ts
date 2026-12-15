import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  IDLE_EVERY_MS,
  IDLE_MAX_WAVES,
  IDLE_START_MS,
  type WaveKind,
  WaveScheduler,
} from './wave-scheduler';

const WAVE_MS = 350;

function setup({ idle = true } = {}) {
  const waves: WaveKind[] = [];
  const run = vi.fn(async (kind: WaveKind) => {
    waves.push(kind);
    await new Promise((resolve) => setTimeout(resolve, WAVE_MS));
  });
  return { waves, run, scheduler: new WaveScheduler(run, { idle }) };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('hover waves', () => {
  it('remembers a hover from before a font is ready and plays it once one is', async () => {
    const { scheduler, waves } = setup({ idle: false });
    scheduler.request();
    scheduler.request();
    await vi.advanceTimersByTimeAsync(1000);
    expect(waves).toEqual([]);
    scheduler.markReady();
    await vi.advanceTimersByTimeAsync(WAVE_MS * 5);
    expect(waves).toEqual(['hover']);
  });

  it('never cuts a running wave and never builds a queue', async () => {
    const { scheduler, waves } = setup({ idle: false });
    scheduler.markReady();
    scheduler.request();
    // Ten fast hovers while the first wave runs: exactly one more wave follows.
    for (let i = 0; i < 10; i++) scheduler.request();
    await vi.advanceTimersByTimeAsync(WAVE_MS * 5);
    expect(waves).toEqual(['hover', 'hover']);
  });

  it('keeps waves rolling back to back while hovers keep coming, then settles', async () => {
    const { scheduler, waves } = setup({ idle: false });
    scheduler.markReady();
    scheduler.request();
    for (let i = 0; i < 6; i++) {
      // Time has to pass step by step here, so the awaits are sequential on purpose.
      // oxlint-disable-next-line no-await-in-loop
      await vi.advanceTimersByTimeAsync(WAVE_MS / 2);
      scheduler.request();
    }
    // Hovers spanned about three waves, so four or five waves ran back to back, then none.
    await vi.advanceTimersByTimeAsync(WAVE_MS * 10);
    expect(waves.length).toBeGreaterThanOrEqual(4);
    expect(waves.length).toBeLessThanOrEqual(5);
    expect(waves.every((kind) => kind === 'hover')).toBe(true);
  });
});

describe('idle cycle', () => {
  it('starts 3s after ready, repeats every 2.5s and stops after 8 waves', async () => {
    const { scheduler, waves } = setup();
    scheduler.markReady();
    await vi.advanceTimersByTimeAsync(IDLE_START_MS - 1);
    expect(waves).toEqual([]);
    await vi.advanceTimersByTimeAsync(1 + WAVE_MS + IDLE_EVERY_MS);
    expect(waves).toEqual(['idle', 'idle']);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(waves.length).toBe(IDLE_MAX_WAVES);
    expect(scheduler.idleWaves).toBe(IDLE_MAX_WAVES);
  });

  it('waits 3s again after a hover wave', async () => {
    const { scheduler, waves } = setup();
    scheduler.markReady();
    scheduler.request();
    await vi.advanceTimersByTimeAsync(WAVE_MS + IDLE_START_MS - 1);
    expect(waves).toEqual(['hover']);
    await vi.advanceTimersByTimeAsync(1);
    expect(waves).toEqual(['hover', 'idle']);
  });

  it('pauses while the tab is hidden', async () => {
    const { scheduler, waves } = setup();
    scheduler.markReady();
    scheduler.setHidden(true);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(waves).toEqual([]);
    scheduler.setHidden(false);
    await vi.advanceTimersByTimeAsync(IDLE_START_MS);
    expect(waves).toEqual(['idle']);
  });

  it('never runs with reduced motion', async () => {
    const { scheduler, waves } = setup({ idle: false });
    scheduler.markReady();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(waves).toEqual([]);
  });
});
