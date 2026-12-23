# Stage C2 — Draw-to-Track, IoU Shutter Lock, and Aspect Ratios

**Branch:** `stage-c2-tracking` (branched from `main` @ `1999dcd`)  
**Service Worker:** `frame-v1.5.0`

## What This Adds (Closing the Gap vs. Framed 2.0.1)
1. **Draw-to-Track 4-Corner Bounding Box**
   - Users can drag a bounding box directly on the viewfinder overlay, resize via 4 corner handles (`NW`, `NE`, `SW`, `SE`), and reposition by dragging the interior.
   - Tracks the locked region across frames with exponential moving average (EMA) smoothing to prevent jitter.
2. **IoU ≥ 0.55 Shutter Lock**
   - Computes Intersection over Union (`IoU`) between the current viewfinder target frame and the tracked/candidate subject box:
     $$\text{IoU} = \frac{\text{Area}(A \cap B)}{\text{Area}(A \cup B)}$$
   - Lights up the shutter button when `IoU >= 0.55` and displays directional coaching hints (`pan left`, `pan right`, `tilt up`, `tilt down`, `step back`, `hold steady`).
3. **Aspect Ratio Presets**
   - Viewfinder crop guides for **`3:4`**, **`4:5`**, **`1:1`**, and **`9:16`**, matching the full Framed 2.0.1 aspect ratio set.

## Drop-in Reference Snippet (`index.html`)
```js
function computeIoU(a, b) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const interW = Math.max(0, x2 - x1);
  const interH = Math.max(0, y2 - y1);
  const inter = interW * interH;
  const union = a.w * a.h + b.w * b.h - inter;
  return union > 0 ? inter / union : 0;
}

const IOU_LOCK_THRESHOLD = 0.55;
const ASPECT_RATIOS = { '3:4': 3 / 4, '4:5': 4 / 5, '1:1': 1, '9:16': 9 / 16 };
```

## Verification Checklist
- [ ] Verify Draw-to-Track corner drag handles resize smoothly on desktop mouse and mobile touch (`pointerdown` / `pointermove` / `pointerup`).
- [ ] Confirm shutter lock highlights only when `computeIoU(viewBox, trackBox) >= 0.55`.
- [ ] Confirm switching between `3:4`, `4:5`, `1:1`, and `9:16` updates both overlay guides and captured crop bounds.
