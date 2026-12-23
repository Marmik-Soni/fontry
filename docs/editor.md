# Text editor and data model

How text is typed, stored and rendered.

## Engine: raw ProseMirror

- **Packages:** `prosemirror-model`, `prosemirror-state`, `prosemirror-view`, `prosemirror-transform`, `prosemirror-keymap`, `prosemirror-commands`.
- **Why:** it's the most battle-tested for typing correctness (IME, Android keyboards, selection), has had a stable 1.x API for years, and its schema enforces our model exactly. At 56 KB gzipped it's the smallest option.
- **Rejected:**
  - Tiptap 3: a ProseMirror wrapper we don't need, +42 KB.
  - Lexical 0.54: still 0.x and breaks between minor versions.
  - Slate 0.147: weaker IME and mobile support.
  - A custom editor: years of edge cases.
- **No `prosemirror-history`.** Undo is global ([state.md](state.md)).
- **No document features:** no lists, headings, links or formatting toolbars.

## Data model (our format is the source of truth; ProseMirror is only an adapter)

```ts
type FontRef =
  | { source: 'google'; family: string }
  | { source: 'local'; family: string; postscriptName?: string } // R3, Chromium desktop
  | { source: 'file'; family: string; hash: string }; // R3, Apple devices

interface TextLayer {
  id: string;
  name: string;
  x: number; // integer frame px
  y: number; // integer frame px
  width: number;
  widthMode: 'auto' | 'fixed';
  visible: boolean;
  locked: boolean;
  size: number; // stays per layer (also in R5)
  style: RunStyle; // layer default
  paragraphs: Paragraph[];
}

interface Paragraph {
  style?: Partial<ParagraphStyle>;
  runs: Run[];
}
interface Run {
  text: string;
  style?: Partial<RunStyle>;
} // overrides only
```

- **In v1, runs carry no overrides.** R5 adds the UI to write overrides to a selection, and the conversion, rendering and saving code handles overrides from day one, with tests.
- **Normalisation rules:**
  - Neighbouring runs with equal styles are merged.
  - Empty runs are dropped.
  - An empty paragraph keeps one empty run.
  - Run text never contains `\n`.
- **Enter** makes a new paragraph. **Shift+Enter** makes a line break inside the paragraph (a `hard_break` node).

## Behaviour

- **Only the layer being edited mounts a ProseMirror view.** Every other layer is static DOM rendered from its runs by the same style function, so text looks pixel-identical in both modes.
- **Entering and leaving edit mode:** double-click a layer, press Enter on a selected layer, or press T for a new layer to enter. Esc or clicking outside leaves.
- **Paste and drop are plain text only.** Line breaks become paragraphs.
- Each paragraph has `dir="auto"`, so RTL scripts work.
- **Spellcheck is on by default,** with a user toggle that also controls autocorrect. It's saved in prefs, and squiggles only appear on the layer being edited.
- **Accessibility:** `role="textbox"`, `aria-multiline`, and the label "Text layer: {name}".
