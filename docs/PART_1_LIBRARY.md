# Stage B Part 1 — Library, Cull, and Import

**Branch:** `part-1-library` (branched from `a1-core` @ `17ecebe`)  
**Service Worker:** `frame-v1.3.0`  
**Storage:** 100% on-device via IndexedDB (`frame_library_db`, object store `photos`). No cloud upload, no external dependencies.

## Features Specified & Planned for `index.html` Integration
1. **IndexedDB Library Store (`frame_library_db`)**
   - Schema: `{ id, ts, dataUrl, score, ratio, zoom, look, frame, kept, starred, source ('capture' | 'import'), note }`
   - Auto-save toggle after every capture in `performCapture()` (with graceful quota handling).
2. **Library Grid Drawer (`#library-panel`)**
   - Filters: `All`, `Kept`, `Starred`, `Imported`, plus sort by `Newest` or `Score`.
   - Multi-select actions: Star/Unstar, Keep/Discard, Delete, Open in Editor.
3. **Cull Mode (`#cull-panel`)**
   - Keyboard & button triage: `Keep` (`K` / `→`), `Discard` (`D` / `←`), `Star` (`S` / `↑`), `Undo` (`Z`).
   - Displays shot score badge, ratio, and timestamp.
4. **Local Import (`<input type="file" accept="image/*" multiple>`)**
   - Decodes images locally on an offscreen canvas, scores them immediately with the existing `findBestCrop()` composition engine, and adds them to the IndexedDB library with `source: 'import'`.
5. **Re-open in Editor**
   - Loads any saved or imported photo back into `state.captured` and opens `#editor` with non-destructive looks, frames, and sliders.

## Verification Checklist (NOT VERIFIED yet)
- Capture 3 photos → confirm all 3 persist in IndexedDB across reload.
- Import 2 local images → confirm `findBestCrop()` assigns a score and opens in Editor.
- Triage with Cull mode (`Keep`, `Discard`, `Star`, `Undo`) → confirm filter counts update.
- Delete a photo and verify storage frees cleanly.
