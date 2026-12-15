// When the "Fontry" wordmark changes font. No DOM and no React, so it can be unit-tested
// with fake timers.
//
// Spam rule (locked): a running wave is never cut or restarted. A hover that arrives
// mid-wave sets one flag (a yes/no, never a queue); when the wave ends, the flag starts
// exactly one more. Waves keep rolling back to back while hovers keep coming, then settle.
//
// Idle cycle (locked): after 3s with no wave, a slower idle wave runs every 2.5s. It stops
// for good after 8 idle waves (about 20s), which also satisfies WCAG 2.2.2.

export type WaveKind = 'hover' | 'idle';

export const IDLE_START_MS = 3000;
export const IDLE_EVERY_MS = 2500;
export const IDLE_MAX_WAVES = 8;

export class WaveScheduler {
  #run: (kind: WaveKind) => Promise<void>;
  #idleEnabled: boolean;
  #running = false;
  #pending = false;
  #ready = false;
  #hidden = false;
  #idleWaves = 0;
  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor(run: (kind: WaveKind) => Promise<void>, { idle }: { idle: boolean }) {
    this.#run = run;
    this.#idleEnabled = idle;
  }

  get idleWaves() {
    return this.#idleWaves;
  }

  /**
   * Call once at least one other font can be shown. Plays a hover that came in before then,
   * otherwise starts the idle countdown.
   */
  markReady() {
    if (this.#ready) return;
    this.#ready = true;
    if (this.#pending) {
      this.#pending = false;
      this.#start('hover');
      return;
    }
    this.#scheduleIdle(IDLE_START_MS);
  }

  /** A hover or tap. Before any font is ready it is remembered (once) and plays when one is. */
  request() {
    if (!this.#ready || this.#running) {
      this.#pending = true;
      return;
    }
    this.#start('hover');
  }

  setHidden(hidden: boolean) {
    this.#hidden = hidden;
    if (hidden) this.#clearTimer();
    else if (!this.#running) this.#scheduleIdle(IDLE_START_MS);
  }

  dispose() {
    this.#clearTimer();
    this.#ready = false;
    this.#pending = false;
  }

  #start(kind: WaveKind) {
    this.#clearTimer();
    this.#running = true;
    if (kind === 'idle') this.#idleWaves += 1;
    void this.#run(kind)
      .catch(() => {})
      .then(() => {
        this.#running = false;
        if (!this.#ready) return;
        if (this.#pending) {
          this.#pending = false;
          this.#start('hover');
          return;
        }
        this.#scheduleIdle(kind === 'idle' ? IDLE_EVERY_MS : IDLE_START_MS);
      });
  }

  #scheduleIdle(delay: number) {
    this.#clearTimer();
    if (!this.#idleEnabled || this.#hidden || this.#idleWaves >= IDLE_MAX_WAVES) return;
    this.#timer = setTimeout(() => this.#start('idle'), delay);
  }

  #clearTimer() {
    if (this.#timer !== undefined) clearTimeout(this.#timer);
    this.#timer = undefined;
  }
}
