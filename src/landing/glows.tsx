import { useEffect, useRef } from 'react';

import { createGlows } from './glow-shader';

const FRAME_MS = 1000 / 30;
const BLOOM_MS = 600;

/**
 * The two corner glows behind the page. They drift on their own at 30 frames a second,
 * pause while the tab is hidden, and hold still with reduced motion. Without WebGL the
 * page shows soft CSS glows in the same corners instead.
 */
export function Glows() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const glows = createGlows(canvas);
    if (!glows) {
      canvas.dataset['fallback'] = '';
      return undefined;
    }

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const resize = () => glows.resize(window.innerWidth, window.innerHeight);
    resize();

    let frame = 0;
    let last = -Infinity;
    const started = performance.now();
    // A fixed time with reduced motion gives one still frame of the same look.
    const draw = (now: number) => {
      const elapsed = reduced ? 20_000 : now - started;
      const bloom = reduced ? 1 : Math.min(elapsed / BLOOM_MS, 1);
      glows.draw(elapsed / 1000 + 20, 1 - (1 - bloom) ** 3);
      canvas.dataset['ready'] = '';
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < FRAME_MS) return;
      last = now;
      draw(now);
    };

    const start = () => {
      cancelAnimationFrame(frame);
      if (reduced) draw(performance.now());
      else frame = requestAnimationFrame(tick);
    };
    const onResize = () => {
      resize();
      if (reduced) draw(performance.now());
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
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onLost);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
    };
  }, []);

  return <canvas ref={canvasRef} className="glows" aria-hidden="true" />;
}
