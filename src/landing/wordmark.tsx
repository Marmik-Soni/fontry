import { useEffect, useRef } from 'react';

import { type PoolFont, WORD, loadPool } from './font-pool';
import { type WaveKind, WaveScheduler } from './wave-scheduler';

// The live "Fontry" wordmark. React renders the pre-built word; the wave itself is plain
// DOM work done in an effect, so it costs no re-renders.
//
// Kerning stays intact: at rest the word is one text run. For a wave, the letters are
// split into spans placed where the font itself puts them (measured from the whole word),
// so the word lands exactly as the font draws it.

const BRAND: PoolFont = { family: 'fy-brand', scale: 1 };
const RECENT = 4;
const TIMING: Record<WaveKind, { stagger: number; half: number }> = {
  hover: { stagger: 30, half: 100 },
  idle: { stagger: 60, half: 150 },
};

function wordStyle(element: HTMLElement, font: PoolFont) {
  element.style.fontFamily = `"${font.family}", var(--font-brand)`;
  element.style.fontSize = `calc(var(--wm-size) * ${font.scale.toFixed(3)})`;
}

/** Spans for each letter of the word in `font`, placed at the positions the font gives them. */
function letters(box: HTMLElement, font: PoolFont) {
  const ghost = document.createElement('span');
  ghost.className = 'wm-word';
  ghost.style.visibility = 'hidden';
  ghost.textContent = WORD;
  wordStyle(ghost, font);
  box.append(ghost);
  const origin = box.getBoundingClientRect();
  const top = ghost.getBoundingClientRect().top - origin.top;
  const text = ghost.firstChild;
  const range = document.createRange();
  const spans = WORD.split('').map((char, index) => {
    if (text) {
      range.setStart(text, index);
      range.setEnd(text, index + 1);
    }
    const span = document.createElement('span');
    span.className = 'wm-letter';
    span.textContent = char;
    span.style.left = `${range.getBoundingClientRect().left - origin.left}px`;
    span.style.top = `${top}px`;
    wordStyle(span, font);
    return span;
  });
  ghost.remove();
  return spans;
}

export function Wordmark() {
  const boxRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const word = wordRef.current;
    if (!box || !word) return undefined;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ready: PoolFont[] = [];
    const recent: string[] = [];
    let current = BRAND;

    const pick = () => {
      let options = ready.filter((f) => f.family !== current.family && !recent.includes(f.family));
      if (options.length === 0) options = ready.filter((f) => f.family !== current.family);
      const next = options[Math.floor(Math.random() * options.length)];
      if (next) {
        recent.push(next.family);
        if (recent.length > RECENT) recent.shift();
      }
      return next;
    };

    const run = async (kind: WaveKind) => {
      const next = pick();
      if (!next) return;
      if (!reduced) {
        const { stagger, half } = TIMING[kind];
        const out = letters(box, current);
        const into = letters(box, next);
        box.append(...out, ...into);
        word.style.visibility = 'hidden';
        const blur = 'blur(0.03em)';
        const animations = [
          ...out.map((span, i) =>
            span.animate(
              [
                { opacity: 1, transform: 'none', filter: 'none' },
                { opacity: 0, transform: 'translateY(-0.04em)', filter: blur },
              ],
              { duration: half, delay: i * stagger, easing: 'ease-in', fill: 'forwards' },
            ),
          ),
          ...into.map((span, i) =>
            span.animate(
              [
                { opacity: 0, transform: 'translateY(0.04em)', filter: blur },
                { opacity: 1, transform: 'none', filter: 'none' },
              ],
              { duration: half, delay: i * stagger + half, easing: 'ease-out', fill: 'both' },
            ),
          ),
        ];
        await Promise.allSettled(animations.map((animation) => animation.finished));
        for (const span of [...out, ...into]) span.remove();
      }
      wordStyle(word, next);
      word.style.visibility = '';
      current = next;
    };

    const scheduler = new WaveScheduler(run, { idle: !reduced });
    const controller = new AbortController();

    const onEnter = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') scheduler.request();
    };
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch') scheduler.request();
    };
    const onVisibility = () => scheduler.setHidden(document.hidden);
    box.addEventListener('pointerenter', onEnter);
    box.addEventListener('pointerdown', onDown);
    document.addEventListener('visibilitychange', onVisibility);

    const start = () => {
      void loadPool((font) => {
        ready.push(font);
        scheduler.markReady();
      }, controller.signal).catch(() => {});
    };
    const hasIdle = 'requestIdleCallback' in window;
    const idle = hasIdle ? requestIdleCallback(start, { timeout: 2000 }) : 0;
    const fallback = hasIdle ? undefined : setTimeout(start, 200);

    return () => {
      controller.abort();
      scheduler.dispose();
      if (hasIdle) cancelIdleCallback(idle);
      clearTimeout(fallback);
      box.removeEventListener('pointerenter', onEnter);
      box.removeEventListener('pointerdown', onDown);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <h1 className="wm">
      <span className="sr-only">{WORD}</span>
      <span ref={boxRef} className="wm-box" aria-hidden="true">
        <span ref={wordRef} className="wm-word">
          {WORD}
        </span>
      </span>
    </h1>
  );
}
