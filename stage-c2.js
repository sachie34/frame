/* Stage C2: Draw-to-Track 4-Corner Box, One-Tap Offline Scan Auto-Framer,
 * Composition Grid Switcher (Rule of Thirds / Golden Ratio / Center / Off),
 * IoU >= 0.55 Shutter Lock & Aspect Ratios.
 * Self-contained overlay for FRAME (sachie34/frame).
 * Connect by adding before </body> in index.html:
 *   <script src="./stage-c2.js" defer></script>
 */
(() => {
  if (window.__FRAME_STAGE_C2_LOADED__) return;
  window.__FRAME_STAGE_C2_LOADED__ = true;

  const IOU_LOCK_THRESHOLD = 0.55;
  const EMA_ALPHA = 0.25;
  const HANDLE_R = 14;
  const ASPECT_RATIOS = {
    '3:4': 3 / 4,
    '4:5': 4 / 5,
    '1:1': 1,
    '9:16': 9 / 16
  };
  const GRID_MODES = ['thirds', 'golden', 'center', 'off'];
  const GRID_LABELS = {
    thirds: '3×3',
    golden: 'φ',
    center: '+',
    off: 'Off'
  };

  function injectUI() {
    if (!document.getElementById('c2-style')) {
      const style = document.createElement('style');
      style.id = 'c2-style';
      style.textContent = `
        #c2-hud {
          position: fixed; top: 12px; left: 50%; transform: translateX(-50%);
          display: flex; align-items: center; gap: 4px; z-index: 900; pointer-events: auto;
          background: rgba(10, 10, 12, 0.78); backdrop-filter: blur(10px);
          padding: 6px 10px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.14);
          font: 600 12px/1 system-ui, -apple-system, sans-serif; color: #f4f4f5;
          max-width: 96vw; overflow-x: auto; white-space: nowrap;
        }
        #c2-hud .c2-sep {
          width: 1px; height: 16px; background: rgba(255,255,255,0.18); margin: 0 3px;
        }
        #c2-hud button {
          background: transparent; border: 1px solid transparent; color: #d4d4d8;
          padding: 5px 9px; border-radius: 999px; cursor: pointer; font: inherit;
          transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
        }
        #c2-hud button:hover { color: #ffffff; border-color: rgba(255,255,255,0.2); }
        #c2-hud button.active { background: #f5c842; color: #0a0a0c; border-color: #f5c842; }
        #c2-hud button#c2-scan-btn.scanning {
          background: #38bdf8; color: #082f49; border-color: #38bdf8;
        }
        #c2-overlay {
          position: fixed; inset: 0; width: 100vw; height: 100vh;
          z-index: 500; pointer-events: none; touch-action: none;
        }
        #c2-overlay.drawing { pointer-events: auto; cursor: crosshair; }
        #c2-iou-pill {
          position: fixed; bottom: 112px; left: 50%; transform: translateX(-50%);
          z-index: 900; padding: 6px 14px; border-radius: 999px;
          background: rgba(10, 10, 12, 0.82); color: #f4f4f5;
          border: 1px solid rgba(255,255,255,0.16);
          font: 600 12px/1.2 system-ui, -apple-system, sans-serif;
          transition: background 150ms ease, color 150ms ease, border-color 150ms ease, box-shadow 150ms ease;
          pointer-events: none;
        }
        #c2-iou-pill.locked {
          background: #f5c842; color: #0a0a0c; border-color: #f5c842;
          box-shadow: 0 0 18px rgba(245, 200, 66, 0.55);
        }
        .c2-shutter-locked {
          box-shadow: 0 0 0 4px rgba(245, 200, 66, 0.85), 0 0 22px rgba(245, 200, 66, 0.65) !important;
          transition: box-shadow 140ms ease !important;
        }
      `;
      document.head.appendChild(style);
    }

    if (!document.getElementById('c2-hud')) {
      const hud = document.createElement('div');
      hud.id = 'c2-hud';
      hud.setAttribute('aria-label', 'Stage C2 Controls');
      hud.innerHTML = `
        <button type="button" data-ratio="3:4" class="active">3:4</button>
        <button type="button" data-ratio="4:5">4:5</button>
        <button type="button" data-ratio="1:1">1:1</button>
        <button type="button" data-ratio="9:16">9:16</button>
        <span class="c2-sep" aria-hidden="true"></span>
        <button type="button" id="c2-grid-btn" title="Cycle composition grid">Grid: 3×3</button>
        <button type="button" id="c2-scan-btn" title="Auto-frame best subject offline">Scan</button>
        <button type="button" id="c2-track-toggle" title="Toggle Draw-to-Track">Track</button>
      `;
      document.body.appendChild(hud);
    }

    if (!document.getElementById('c2-iou-pill')) {
      const pill = document.createElement('div');
      pill.id = 'c2-iou-pill';
      pill.textContent = 'Ratio 3:4 · tap Scan or Track';
      document.body.appendChild(pill);
    }

    if (!document.getElementById('c2-overlay')) {
      const canvas = document.createElement('canvas');
      canvas.id = 'c2-overlay';
      document.body.appendChild(canvas);
    }
  }

  function findShutterButton() {
    return document.querySelector(
      '#shutter, .shutter, [data-shutter], button[aria-label*="shutter" i], button[aria-label*="capture" i]'
    );
  }

  function scanSceneOffline(activeRatio) {
    // 100% offline heuristic composition scanner.
    // Samples an active <video> element if available; otherwise proposes a
    // balanced rule-of-thirds hero frame matching the active aspect ratio.
    const video = document.querySelector('video');
    const ratio = ASPECT_RATIOS[activeRatio] || 3 / 4;

    if (video && video.videoWidth >= 32 && video.videoHeight >= 32) {
      try {
        const sw = 64, sh = 48;
        const off = document.createElement('canvas');
        off.width = sw;
        off.height = sh;
        const octx = off.getContext('2d', { willReadFrequently: true });
        octx.drawImage(video, 0, 0, sw, sh);
        const { data } = octx.getImageData(0, 0, sw, sh);

        // Compute luminance grid
        const lum = new Float32Array(sw * sh);
        for (let i = 0; i < sw * sh; i++) {
          const idx = i * 4;
          lum[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        }

        // Compute gradient/edge energy + rule-of-thirds power-point bias
        const energy = new Float32Array(sw * sh);
        const thirds = [
          [1 / 3, 1 / 3], [2 / 3, 1 / 3],
          [1 / 3, 2 / 3], [2 / 3, 2 / 3]
        ];
        let sumX = 0, sumY = 0, sumW = 0;
        let maxScore = 0;

        for (let y = 1; y < sh - 1; y++) {
          for (let x = 1; x < sw - 1; x++) {
            const i = y * sw + x;
            const gx = Math.abs(lum[i + 1] - lum[i - 1]);
            const gy = Math.abs(lum[i + sw] - lum[i - sw]);
            const edge = gx + gy;

            const nx = x / sw, ny = y / sh;
            let thirdBias = 0;
            for (const [tx, ty] of thirds) {
              const d = Math.hypot(nx - tx, ny - ty);
              thirdBias = Math.max(thirdBias, Math.max(0, 1 - d * 2.2));
            }
            const score = edge * (0.7 + 0.5 * thirdBias);
            energy[i] = score;
            if (score > maxScore) maxScore = score;
          }
        }

        const threshold = maxScore * 0.35;
        let minX = sw, minY = sh, maxX = 0, maxY = 0;
        for (let y = 1; y < sh - 1; y++) {
          for (let x = 1; x < sw - 1; x++) {
            const s = energy[y * sw + x];
            if (s >= threshold) {
              sumX += x * s;
              sumY += y * s;
              sumW += s;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (sumW > 0) {
          const cx = (sumX / sumW) / sw;
          const cy = (sumY / sumW) / sh;
          let bw = Math.max(0.28, Math.min(0.84, ((maxX - minX) / sw) * 1.15));
          let bh = Math.max(0.28, Math.min(0.82, ((maxY - minY) / sh) * 1.15));

          // Gently nudge toward active aspect ratio proportions
          const vw = window.innerWidth, vh = window.innerHeight;
          const pxW = bw * vw, pxH = pxW / ratio;
          if (pxH / vh <= 0.82) bh = Math.max(0.28, pxH / vh);

          const x = Math.max(0.03, Math.min(0.97 - bw, cx - bw / 2));
          const y = Math.max(0.04, Math.min(0.96 - bh, cy - bh / 2));
          return { box: { x, y, w: bw, h: bh }, source: 'live' };
        }
      } catch (_) {
        // Cross-origin or unready video falls back cleanly below
      }
    }

    // Fallback when no live video stream is active yet
    const w = 0.56, h = 0.44;
    return {
      box: { x: (1 - w) / 2, y: (1 - h) / 2 - 0.03, w, h },
      source: 'preset'
    };
  }

  function drawCompositionGrid(ctx, frame, mode) {
    if (mode === 'off') return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash(mode === 'golden' ? [4, 4] : []);

    if (mode === 'thirds') {
      [1 / 3, 2 / 3].forEach((t) => {
        const vx = frame.x + frame.w * t;
        const hy = frame.y + frame.h * t;
        ctx.beginPath();
        ctx.moveTo(vx, frame.y);
        ctx.lineTo(vx, frame.y + frame.h);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(frame.x, hy);
        ctx.lineTo(frame.x + frame.w, hy);
        ctx.stroke();
      });
    } else if (mode === 'golden') {
      // Phi divisions: ~0.382 and ~0.618
      [0.381966, 0.618034].forEach((t) => {
        const vx = frame.x + frame.w * t;
        const hy = frame.y + frame.h * t;
        ctx.beginPath();
        ctx.moveTo(vx, frame.y);
        ctx.lineTo(vx, frame.y + frame.h);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(frame.x, hy);
        ctx.lineTo(frame.x + frame.w, hy);
        ctx.stroke();
      });

      // Highlight the 4 golden power points
      ctx.fillStyle = 'rgba(245, 200, 66, 0.55)';
      [0.381966, 0.618034].forEach((tx) => {
        [0.381966, 0.618034].forEach((ty) => {
          ctx.beginPath();
          ctx.arc(frame.x + frame.w * tx, frame.y + frame.h * ty, 3, 0, Math.PI * 2);
          ctx.fill();
        });
      });
    } else if (mode === 'center') {
      const cx = frame.x + frame.w / 2;
      const cy = frame.y + frame.h / 2;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy);
      ctx.lineTo(cx + 14, cy);
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx, cy + 14);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.moveTo(frame.x, frame.y);
      ctx.lineTo(frame.x + frame.w, frame.y + frame.h);
      ctx.moveTo(frame.x + frame.w, frame.y);
      ctx.lineTo(frame.x, frame.y + frame.h);
      ctx.stroke();
    }

    ctx.restore();
  }

  function init() {
    injectUI();

    const canvas = document.getElementById('c2-overlay');
    const ctx = canvas.getContext('2d');
    const pill = document.getElementById('c2-iou-pill');
    const trackBtn = document.getElementById('c2-track-toggle');
    const scanBtn = document.getElementById('c2-scan-btn');
    const gridBtn = document.getElementById('c2-grid-btn');
    const ratioBtns = Array.from(document.querySelectorAll('#c2-hud button[data-ratio]'));

    let activeRatio = '3:4';
    let gridIdx = 0; // 'thirds'
    let trackingEnabled = false;
    let trackBox = null;   // { x, y, w, h } normalized [0..1]
    let smoothBox = null;  // EMA-smoothed box
    let dragMode = null;   // 'new' | 'move' | 'nw' | 'ne' | 'sw' | 'se'
    let dragStart = null;
    let boxSnapshot = null;
    let lastScanSource = null;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener('resize', resize);
    resize();

    function getAspectFrame() {
      const vw = window.innerWidth, vh = window.innerHeight;
      const target = ASPECT_RATIOS[activeRatio];
      let fw = vw * 0.86, fh = fw / target;
      if (fh > vh * 0.72) {
        fh = vh * 0.72;
        fw = fh * target;
      }
      return { x: (vw - fw) / 2, y: (vh - fh) / 2, w: fw, h: fh };
    }

    function toPx(b) {
      return {
        x: b.x * window.innerWidth,
        y: b.y * window.innerHeight,
        w: b.w * window.innerWidth,
        h: b.h * window.innerHeight
      };
    }

    function computeIoU(a, b) {
      const x1 = Math.max(a.x, b.x);
      const y1 = Math.max(a.y, b.y);
      const x2 = Math.min(a.x + a.w, b.x + b.w);
      const y2 = Math.min(a.y + a.h, b.y + b.h);
      const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
      const union = a.w * a.h + b.w * b.h - inter;
      return union > 0 ? inter / union : 0;
    }

    function getHint(frame, target, iou) {
      if (iou >= IOU_LOCK_THRESHOLD) return 'LOCKED · shoot';
      const fx = frame.x + frame.w / 2, fy = frame.y + frame.h / 2;
      const tx = target.x + target.w / 2, ty = target.y + target.h / 2;
      const dx = tx - fx, dy = ty - fy;
      if (Math.abs(dx) > frame.w * 0.08) return dx > 0 ? 'pan right' : 'pan left';
      if (Math.abs(dy) > frame.h * 0.08) return dy > 0 ? 'tilt down' : 'tilt up';
      if (target.w > frame.w * 1.05 || target.h > frame.h * 1.05) return 'step back';
      return 'move closer';
    }

    function hitHandle(px, py, r) {
      const corners = {
        nw: [r.x, r.y],
        ne: [r.x + r.w, r.y],
        sw: [r.x, r.y + r.h],
        se: [r.x + r.w, r.y + r.h]
      };
      for (const [k, [cx, cy]] of Object.entries(corners)) {
        if (Math.hypot(px - cx, py - cy) <= HANDLE_R) return k;
      }
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return 'move';
      return 'new';
    }

    function clampBox(b) {
      const w = Math.max(0.06, Math.min(0.96, b.w));
      const h = Math.max(0.06, Math.min(0.96, b.h));
      const x = Math.max(0.02, Math.min(0.98 - w, b.x));
      const y = Math.max(0.02, Math.min(0.98 - h, b.y));
      return { x, y, w, h };
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (!trackingEnabled) return;
      canvas.setPointerCapture(e.pointerId);
      dragStart = { x: e.clientX, y: e.clientY };
      if (trackBox) {
        dragMode = hitHandle(e.clientX, e.clientY, toPx(trackBox));
        boxSnapshot = { ...trackBox };
      } else {
        dragMode = 'new';
        boxSnapshot = null;
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!dragMode || !dragStart) return;
      const vw = window.innerWidth, vh = window.innerHeight;
      const nx = e.clientX / vw, ny = e.clientY / vh;
      const sx = dragStart.x / vw, sy = dragStart.y / vh;

      if (dragMode === 'new') {
        trackBox = clampBox({
          x: Math.min(sx, nx),
          y: Math.min(sy, ny),
          w: Math.abs(nx - sx),
          h: Math.abs(ny - sy)
        });
      } else if (dragMode === 'move' && boxSnapshot) {
        trackBox = clampBox({
          x: boxSnapshot.x + (nx - sx),
          y: boxSnapshot.y + (ny - sy),
          w: boxSnapshot.w,
          h: boxSnapshot.h
        });
      } else if (boxSnapshot) {
        let { x, y, w, h } = boxSnapshot;
        if (dragMode.includes('n')) {
          const bottom = y + h;
          y = Math.min(bottom - 0.06, ny);
          h = bottom - y;
        }
        if (dragMode.includes('s')) h = Math.max(0.06, ny - y);
        if (dragMode.includes('w')) {
          const right = x + w;
          x = Math.min(right - 0.06, nx);
          w = right - x;
        }
        if (dragMode.includes('e')) w = Math.max(0.06, nx - x);
        trackBox = clampBox({ x, y, w, h });
      }
    });

    const endDrag = () => {
      dragMode = null;
      dragStart = null;
      boxSnapshot = null;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    ratioBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeRatio = btn.dataset.ratio;
        ratioBtns.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    gridBtn.addEventListener('click', () => {
      gridIdx = (gridIdx + 1) % GRID_MODES.length;
      const mode = GRID_MODES[gridIdx];
      gridBtn.textContent = `Grid: ${GRID_LABELS[mode]}`;
      gridBtn.classList.toggle('active', mode !== 'off');
    });

    scanBtn.addEventListener('click', () => {
      scanBtn.classList.add('scanning');
      const result = scanSceneOffline(activeRatio);
      trackingEnabled = true;
      trackBtn.classList.add('active');
      canvas.classList.add('drawing');
      trackBox = clampBox(result.box);
      if (!smoothBox) smoothBox = { ...trackBox };
      lastScanSource = result.source;
      setTimeout(() => scanBtn.classList.remove('scanning'), 260);
    });

    trackBtn.addEventListener('click', () => {
      trackingEnabled = !trackingEnabled;
      trackBtn.classList.toggle('active', trackingEnabled);
      canvas.classList.toggle('drawing', trackingEnabled);
      if (trackingEnabled && !trackBox) {
        trackBox = { x: 0.25, y: 0.28, w: 0.5, h: 0.4 };
        smoothBox = { ...trackBox };
      }
    });

    function render() {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      const frame = getAspectFrame();
      const gridMode = GRID_MODES[gridIdx];

      // Aspect-ratio crop guide
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(frame.x, frame.y, frame.w, frame.h);

      // Composition grid overlay
      drawCompositionGrid(ctx, frame, gridMode);

      const shutterEl = findShutterButton();

      if (trackingEnabled && trackBox) {
        if (!smoothBox) smoothBox = { ...trackBox };
        smoothBox.x += (trackBox.x - smoothBox.x) * EMA_ALPHA;
        smoothBox.y += (trackBox.y - smoothBox.y) * EMA_ALPHA;
        smoothBox.w += (trackBox.w - smoothBox.w) * EMA_ALPHA;
        smoothBox.h += (trackBox.h - smoothBox.h) * EMA_ALPHA;

        const r = toPx(smoothBox);
        const iou = computeIoU(frame, r);
        const locked = iou >= IOU_LOCK_THRESHOLD;

        ctx.strokeStyle = locked ? '#f5c842' : '#ffffff';
        ctx.lineWidth = locked ? 3 : 2;
        ctx.strokeRect(r.x, r.y, r.w, r.h);

        ctx.fillStyle = locked ? '#f5c842' : '#ffffff';
        [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]].forEach(([cx, cy]) => {
          ctx.beginPath();
          ctx.arc(cx, cy, 6, 0, Math.PI * 2);
          ctx.fill();
        });

        const srcTag = lastScanSource === 'live' ? ' · scan' : '';
        pill.textContent = `IoU ${iou.toFixed(2)} · ${getHint(frame, r, iou)}${srcTag}`;
        pill.classList.toggle('locked', locked);
        if (shutterEl) shutterEl.classList.toggle('c2-shutter-locked', locked);

        window.FRAME_C2 = {
          activeRatio,
          gridMode,
          iou,
          locked,
          lastScanSource,
          trackBox: { ...smoothBox }
        };
      } else {
        pill.textContent = `Ratio ${activeRatio} · Grid ${GRID_LABELS[gridMode]} · tap Scan or Track`;
        pill.classList.remove('locked');
        if (shutterEl) shutterEl.classList.remove('c2-shutter-locked');
      }

      requestAnimationFrame(render);
    }
    requestAnimationFrame(render);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
