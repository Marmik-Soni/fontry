import { useEffect, useRef } from 'react';

import { createRibbon } from './ribbon-shader';
import { currentTheme, subscribeTheme } from './theme';

const FRAME_MS = 1000 / 30;
const GRAIN_TILE = 256;
// Well after the wordmark intro (100 ms delay + 650 ms) and hydration.
const GRAIN_DELAY_MS = 1500;
// Where the ribbons start, in shader seconds: the two strands then run between the corners
// they drift in from. Also the one still frame for reduced motion.
const START_TIME = 178;
const SPEED = 1.25;
// The opening: the ribbons drift in from the top-right and bottom-left corners. It starts with
// the wordmark intro (100 ms after the page load, see landing.css), or with the first frame the
// GPU can actually draw if that is later, so a slow shader compile never skips part of it.
const ENTRY_DELAY_MS = 100;
const ENTRY_GROW_MS = 4200;
// Time constant of the light/dark fade of the gradient, about a second in all.
const DARK_EASE_S = 0.26;

/**
 * A tile of random grey noise, made once. Shown at device-pixel size so it never stripes.
 * Encoded off the main thread (toBlob) into a blob: URL, which the caller must revoke.
 */
function grainTile(done: (url: string) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = GRAIN_TILE;
  canvas.height = GRAIN_TILE;
  const context = canvas.getContext('2d');
  if (!context) return;
  const image = context.createImageData(GRAIN_TILE, GRAIN_TILE);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.floor(Math.random() * 256);
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  canvas.toBlob((blob) => {
    if (blob) done(URL.createObjectURL(blob));
  });
}

/**
 * The living ribbon gradient behind the landing page, with a fine film grain on top.
 * The ribbons drift in from two corners, then flow at 30 frames a second, pauses while the tab is hidden, and holds still with
 * reduced motion or without a GPU. Without WebGL the page shows a still CSS gradient instead.
 */
export function Ribbon() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const grainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // The grain is decoration: it is made in a quiet moment once the wordmark intro has played,
    // so it never competes with the first paint or the opening (an image also counts as a
    // request to Lighthouse).
    const grain = grainRef.current;
    let grainUrl = '';
    let stopped = false;
    let grainIdle = 0;
    const sizeGrain = () => {
      if (grain) grain.style.backgroundSize = `${GRAIN_TILE / window.devicePixelRatio}px`;
    };
    const makeGrain = () =>
      grainTile((url) => {
        if (stopped || !grain) {
          URL.revokeObjectURL(url);
          return;
        }
        grainUrl = url;
        grain.style.backgroundImage = `url(${url})`;
        sizeGrain();
        grain.dataset['ready'] = '';
      });
    const grainTimer = window.setTimeout(() => {
      if (!grain) return;
      if ('requestIdleCallback' in window) {
        grainIdle = requestIdleCallback(makeGrain, { timeout: 1000 });
      } else makeGrain();
    }, GRAIN_DELAY_MS);
    window.addEventListener('resize', sizeGrain);
    const stopGrain = () => {
      stopped = true;
      window.clearTimeout(grainTimer);
      if (grainIdle) cancelIdleCallback(grainIdle);
      if (grainUrl) URL.revokeObjectURL(grainUrl);
      window.removeEventListener('resize', sizeGrain);
    };

    const canvas = canvasRef.current;
    if (!canvas) return stopGrain;
    const ribbon = createRibbon(canvas);
    if (!ribbon) {
      canvas.dataset['fallback'] = '';
      return stopGrain;
    }

    // Without a GPU every frame would load the CPU, so it holds still like reduced motion.
    const still = ribbon.software || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) canvas.dataset['still'] = '';
    const resize = () => ribbon.resize(window.innerWidth, window.innerHeight);
    resize();

    let frame = 0;
    let last = -Infinity;
    let clock = START_TIME;
    let previous = performance.now();
    const isDark = () => (currentTheme() === 'dark' ? 1 : 0);
    let dark = isDark();
    let entryStart = -1;
    const entry = (now: number) => {
      if (still) return 1;
      if (entryStart < 0) entryStart = Math.max(ENTRY_DELAY_MS, now);
      return Math.min(1, Math.max(0, (now - entryStart) / ENTRY_GROW_MS));
    };
    const draw = (now: number) => {
      ribbon.draw(clock, dark, entry(now));
      canvas.dataset['ready'] = '';
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // Until the shader has compiled in the background, there is nothing to draw yet.
      const status = ribbon.status();
      if (status === 'failed') {
        cancelAnimationFrame(frame);
        canvas.dataset['fallback'] = '';
        return;
      }
      if (status === 'pending') {
        // The ribbons start from the same moment once they can be drawn.
        previous = now;
        return;
      }
      if (now - last < FRAME_MS) return;
      last = now;
      const seconds = (now - previous) / 1000;
      previous = now;
      if (!still) clock += seconds * SPEED;
      // Ease towards the theme, so the switch is a smooth fade.
      const target = isDark();
      dark += (target - dark) * (1 - Math.exp(-seconds / DARK_EASE_S));
      if (Math.abs(target - dark) < 0.002) dark = target;
      draw(now);
      // A still gradient only needs frames while it fades between themes.
      if (still && dark === target) cancelAnimationFrame(frame);
    };

    const start = () => {
      cancelAnimationFrame(frame);
      // Resume where it paused, without a jump.
      previous = performance.now();
      last = -Infinity;
      frame = requestAnimationFrame(tick);
    };
    const onResize = () => {
      resize();
      if (still && ribbon.status() === 'ready') draw(performance.now());
    };
    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(frame);
      else start();
    };
    const onLost = () => {
      cancelAnimationFrame(frame);
      canvas.dataset['fallback'] = '';
    };

    start();
    const stopTheme = subscribeTheme(() => {
      if (still && !document.hidden) start();
    });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onLost);
    return () => {
      stopGrain();
      stopTheme();
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="ribbon" aria-hidden="true" />
      <div ref={grainRef} className="grain" aria-hidden="true" />
    </>
  );
}
