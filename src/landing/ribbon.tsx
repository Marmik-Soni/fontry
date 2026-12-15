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
// The opening: the ribbons drift in from the top-right and bottom-left corners. It is timed
// from the page load (performance.now() counts from navigation), not from when this code runs,
// so it starts with the wordmark intro (100 ms delay in landing.css) however late hydration is.
const ENTRY_DELAY_MS = 100;
const ENTRY_GROW_MS = 4200;
// Time constant of the light/dark fade of the gradient, about a second in all.
const DARK_EASE_S = 0.26;

/** A tile of random grey noise, drawn once. Shown at device-pixel size so it never stripes. */
function grainTile() {
  const canvas = document.createElement('canvas');
  canvas.width = GRAIN_TILE;
  canvas.height = GRAIN_TILE;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const image = context.createImageData(GRAIN_TILE, GRAIN_TILE);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.floor(Math.random() * 256);
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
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
    // The grain is decoration: it is drawn once the wordmark intro has played, so it never
    // competes with the first paint (a data-URL image counts as a request to Lighthouse).
    const grain = grainRef.current;
    const sizeGrain = () => {
      if (grain) grain.style.backgroundSize = `${GRAIN_TILE / window.devicePixelRatio}px`;
    };
    const grainTimer = window.setTimeout(() => {
      const tile = grain ? grainTile() : null;
      if (!grain || !tile) return;
      grain.style.backgroundImage = `url(${tile})`;
      sizeGrain();
      grain.dataset['ready'] = '';
    }, GRAIN_DELAY_MS);
    window.addEventListener('resize', sizeGrain);
    const stopGrain = () => {
      window.clearTimeout(grainTimer);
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
    const entry = (now: number) =>
      still ? 1 : Math.min(1, Math.max(0, (now - ENTRY_DELAY_MS) / ENTRY_GROW_MS));
    const draw = (now: number) => {
      ribbon.draw(clock, dark, entry(now));
      canvas.dataset['ready'] = '';
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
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
      if (still) draw(performance.now());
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
