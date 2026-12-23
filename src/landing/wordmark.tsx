import { useEffect, useRef } from 'react';

import { POOL, type PoolFont, WORD, loadPool, shuffled } from './font-pool';
import { type WaveKind, WaveScheduler } from './wave-scheduler';

// The live "Fontry" wordmark. React renders the pre-built word; the wave itself is plain
// DOM work done in an effect, so it costs no re-renders.
//
// Kerning stays intact: at rest the word is one text run. For a wave, the letters are
// split into spans placed where the font itself puts them (measured from the whole word),
// so the word lands exactly as the font draws it.

const BRAND: PoolFont = { family: 'fy-brand', scale: 1, shift: 0 };
const RECENT = 4;
// Fonts start loading once the opening has played (timed from the page load), or at the
// first hover, whichever comes first. Nothing downloads while the opening animates.
const LOAD_AFTER_MS = 4300;
// Roll: each letter slides up and out while the new one slides up in, left to right.
// Idle waves play the same roll, slower.
const ROLL = { stagger: 32, duration: 300, lag: 40, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' };
const PACE: Record<WaveKind, number> = { hover: 1, idle: 1.6 };

function wordStyle(element: HTMLElement, font: PoolFont) {
  element.style.fontFamily = `"${font.family}", var(--font-brand)`;
  element.style.fontSize = `calc(var(--wm-size) * ${font.scale.toFixed(3)})`;
  // Same baseline for every font (see baselineShift); the CSS centring reads this.
  element.style.setProperty('--wm-shift', font.shift.toFixed(4));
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

    // The brand font is part of the rotation, so even with one font downloaded there is
    // always somewhere to go: hover spam keeps rolling instead of stalling on one font.
    const pick = () => {
      const all = [BRAND, ...ready].filter((f) => f.family !== current.family);
      let options = all.filter((f) => !recent.includes(f.family));
      if (options.length === 0) options = all;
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
        const pace = PACE[kind];
        const stagger = ROLL.stagger * pace;
        const duration = ROLL.duration * pace;
        const { easing } = ROLL;
        const out = letters(box, current);
        const into = letters(box, next);
        box.append(...out, ...into);
        word.style.visibility = 'hidden';
        const animations = [
          ...out.map((span, i) =>
            span.animate(
              [
                { opacity: 1, transform: 'none' },
                { opacity: 0, transform: 'translateY(-0.5em)' },
              ],
              { duration, delay: i * stagger, easing, fill: 'forwards' },
            ),
          ),
          ...into.map((span, i) =>
            span.animate(
              [
                { opacity: 0, transform: 'translateY(0.5em)' },
                { opacity: 1, transform: 'none' },
              ],
              { duration, delay: i * stagger + ROLL.lag * pace, easing, fill: 'both' },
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

    // One font at a time, in a new random order each visit. The first ones are ready a moment
    // after loading starts; the rest keep trickling in, one by one, in the background.
    let loading = false;
    const load = () => {
      if (loading) return;
      loading = true;
      void loadPool(
        shuffled(POOL),
        (font) => {
          ready.push(font);
          scheduler.markReady();
        },
        controller.signal,
      ).catch(() => {});
    };
    // With reduced motion there is no idle cycle, so fonts only load once someone hovers.
    const loadTimer = reduced
      ? undefined
      : setTimeout(load, Math.max(0, LOAD_AFTER_MS - performance.now()));

    const hover = () => {
      load();
      scheduler.request();
    };
    const onEnter = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') hover();
    };
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch') hover();
    };
    const onVisibility = () => scheduler.setHidden(document.hidden);
    box.addEventListener('pointerenter', onEnter);
    box.addEventListener('pointerdown', onDown);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      controller.abort();
      scheduler.dispose();
      clearTimeout(loadTimer);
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
