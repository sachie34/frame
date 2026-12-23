/* Stage C2: Draw-to-Track 4-Corner Box, IoU >= 0.55 Lock & Aspect Ratios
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

  function injectUI() {
    if (!document.getElementById('c2-style')) {
      const style = document.createElement('style');
      style.id = 'c2-style';
      style.textContent = `
        #c2-hud {
          position: fixed; top: 12px; left: 50%; transform: translateX(-50%);
          display: flex; gap: 6px; z-index: 900; pointer-events: auto;
          background: rgba(10, 10, 12, 0.72); backdrop-filter: blur(8px);
          padding: 6px 10px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.12);
          font: 600 12px/1 system-ui, -apple-system, sans-serif; color: #f4f4f5;
        }
        #c2-hud button {
          background: transparent; border: 1px solid transparent; color: #d4d4d8;
          padding: 4px 9px; border-radius: 999px; cursor: pointer; font: inherit;
        }
        #c2-hud button.active { background: #f5c842; color: #0a0a0c; }
        #c2-overlay {
          position: fixed; inset: 0; width: 100vw; height: 100vh;
          z-index: 500; pointer-events: none; touch-action: none;
        }
        #c2-overlay.drawing { pointer-events: auto; cursor: crosshair; }
        #c2-iou-pill {
          position: fixed; bottom: 112px; left: 50%; transform: translateX(-50%);
          z-index: 900; padding: 6px 14px; border-radius: 999px;
          background: rgba(10, 10, 12, 0.78); color: #f4f4f5;
          border: 1px solid rgba(255,255,255,0.16);
          font: 600 12px/1.2 system-ui, -apple-system, sans-serif;
          transition: background 150ms ease, color 150ms ease, border-color 150ms ease;
        }
        #c2-iou-pill.locked {
          background: #f5c842; color: #0a0a0c; border-color: #f5c842;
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
        <button type="button" id="c2-track-toggle">Track</button>
      `;
      document.body.appendChild(hud);
    }

    if (!document.getElementById('c2-iou-pill')) {
      const pill = document.createElement('div');
      pill.id = 'c2-iou-pill';
      pill.textContent = 'Ratio 3:4 · tap Track to draw';
      document.body.appendChild(pill);
    }

    if (!document.getElementById('c2-overlay')) {
      const canvas = document.createElement('canvas');
      canvas.id = 'c2-overlay';
      document.body.appendChild(canvas);
    }
  }

  function init() {
    injectUI();

    const canvas = document.getElementById('c2-overlay');
    const ctx = canvas.getContext('2d');
    const pill = document.getElementById('c2-iou-pill');
    const trackBtn = document.getElementById('c2-track-toggle');
    const ratioBtns = Array.from(document.querySelectorAll('#c2-hud button[data-ratio]'));

    let activeRatio = '3:4';
    let trackingEnabled = false;
    let trackBox = null;   // { x, y, w, h } normalized [0..1]
    let smoothBox = null;  // EMA-smoothed box
    let dragMode = null;   // 'new' | 'move' | 'nw' | 'ne' | 'sw' | 'se'
    let dragStart = null;
    let boxSnapshot = null;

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

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(frame.x, frame.y, frame.w, frame.h);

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

        pill.textContent = `IoU ${iou.toFixed(2)} · ${getHint(frame, r, iou)}`;
        pill.classList.toggle('locked', locked);
        window.FRAME_C2 = { activeRatio, iou, locked, trackBox: { ...smoothBox } };
      } else {
        pill.textContent = `Ratio ${activeRatio} · tap Track to draw`;
        pill.classList.remove('locked');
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
