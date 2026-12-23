# Canvas

Rendering, dragging, snapping, panning and zooming.

## Crystal-clear text at every zoom (hard rule)

- **Zoom is a CSS `scale()` on one World element.** Text is laid out once at real frame size, so **line breaks never change between zoom levels**.
- Multiplying font sizes by the zoom was rejected, because hinting and rounding shift line breaks.
- **`will-change: transform` is set only during an active gesture.** It's removed about 150ms after the gesture ends, so the browser repaints glyphs sharp at the new scale.
- **Whole pixels:**
  - Layer positions are integers in frame pixels.
  - The camera offset is rounded to device pixels (`Math.round(v * dpr) / dpr`).
  - We re-round when `devicePixelRatio` changes.
- **Text CSS on every layer:**
  - `font-synthesis: none`. Never fake a bold or italic.
  - `text-rendering: geometricPrecision`.
  - `font-kerning: normal`.
  - `font-optical-sizing: auto`.
  - OS-default font smoothing.

## DOM structure

```
Viewport   full screen, overflow hidden, touch-action none
└─ World   translate(x, y) scale(zoom)
   └─ Frame   exact preset size, solid/gradient background, clips content
      └─ Text layers   absolutely positioned at integer coordinates
Overlay    screen space, unscaled: selection, handles, hover, snap guides (1 device px)
```

- Hidden layers aren't rendered. Locked layers ignore canvas clicks but stay selectable in the layers panel.
- Layer sizes are measured with a `ResizeObserver` and kept in memory only.

## Drag and select

- **Custom code, about 300 lines,** built on Pointer Events with pointer capture.
  - Rejected: `react-moveable` and `@use-gesture` (both unmaintained), `@dnd-kit` (built for lists) and `interactjs` (heavy).
- **A 3px threshold** separates a click from a drag.
- **During a drag, React isn't involved:** each frame writes the transform to the DOM. On release, one integer x/y commit goes to the store as one undo step.
- **Modifiers:** Shift locks the axis, and Alt disables snapping.
- **Keyboard:** arrow keys nudge 1px, Shift+arrow nudges 10px.
- **Selection:** click to select, Shift+click to add or remove. There's no marquee selection in v1.
- **Resize:** left and right handles set the width and switch the layer to fixed width. There's no rotation in v1.

## Snapping

- **Targets:** frame edges and centre lines, plus other visible layers' edges and centres.
- **The threshold is 6 screen px,** converted through the zoom.
- **Targets are collected once at drag start.**
- **Guides:** 1-device-pixel magenta lines in the overlay.
- **Later:** baseline snapping and equal-spacing guides.

## Pan and zoom

| Input                                        | Action                 |
| -------------------------------------------- | ---------------------- |
| Trackpad scroll, mouse wheel                 | Pan                    |
| Pinch, Ctrl/⌘ + wheel                        | Zoom toward the cursor |
| H (Hand tool), Space+drag, middle mouse drag | Pan                    |
| Two-finger touch                             | Pan and pinch zoom     |
| Zoom menu                                    | Fit, 50%, 100%, 200%   |

- **The zoom range is 10% to 1600%.**
- **Safari's `gesture*` events** are handled too.
- **The browser's page zoom is blocked on the canvas only,** using a non-passive wheel listener.
- **Panning is clamped** so part of the frame always stays visible.
- **The frame fits the screen on load** and on every preset change.
- **The camera is applied to the DOM via `requestAnimationFrame`.** The zoom % label updates through a throttled subscription.
