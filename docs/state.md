# State, undo and saving

Where the document lives, how undo works and how work is saved.

## Store: Zustand + Immer

| Slice      | Holds                                                           | Saved            | Undoable                       |
| ---------- | --------------------------------------------------------------- | ---------------- | ------------------------------ |
| `document` | frame preset and size, background, layers (order, runs, styles) | yes              | yes                            |
| `ui`       | selection, tool, layer being edited, panel states               | no               | restored along with undo steps |
| `camera`   | pan, zoom                                                       | no (fit on load) | no                             |
| `prefs`    | spellcheck, recent fonts, last preset                           | yes (separately) | no                             |
| `fonts`    | load status                                                     | no               | no                             |

Rejected: Jotai, Redux Toolkit, Valtio, Mutative.

## Undo and redo (custom, about 120 lines)

- **Immutable document snapshots** with structural sharing. History holds 200 steps, in memory only.
- **Grouping rules:**
  - **Typing:** grouped until a 750ms pause, a caret jump, a layer switch, or any other action.
  - **Drag, resize and every slider:** one step per gesture.
  - **Arrow-key nudges:** grouped until a 1s gap.
  - **Font picker:** arrow-key preview creates no step, Enter creates one step, and Esc reverts the preview.
  - **Swap fonts:** one step.
- **Each step stores the selection and caret,** so undo puts you back exactly where you were.
- **Shortcuts:** ⌘Z / Ctrl+Z to undo, ⇧⌘Z / Ctrl+Shift+Z / Ctrl+Y to redo. They work inside the editor too.
- Rejected: zundo (stale) and Immer patches (more complex for no gain).

## Persistence: IndexedDB via idb-keyval

- **Keys:** `fontry-session` (the document) and `fontry-prefs`.
- **Saving:** 300ms after the last change, plus an immediate flush on `pagehide` and `visibilitychange`. There's no Zustand persist middleware.
- **Saved format:** `{ schemaVersion, savedAt, document }`, with a migration function for every schema bump.
- **Valibot** validates data on load. Corrupt data is copied to a backup key (never deleted) and the user goes to the landing page.
- **Two tabs:** Web Locks allows only one editing tab. The other tab shows "Fontry is open in another tab" with a **Use here** button.
- **`navigator.storage.persist()`** is requested on first save.
- **Known limits:**
  - Safari may evict storage for sites that aren't installed after a period of inactivity.
  - On iOS, a home-screen app's storage is separate from Safari's.
  - A file backup is a later feature, not v1.
