/* Stage C3: Pro Camera Controls (Horizon Level, Live Histogram & Capability-Detected EV / Zoom / Torch)
 * Self-contained module for FRAME (sachie34/frame).
 * Connect by adding before </body> in index.html:
 *   <script src="./stage-c3.js" defer></script>
 */
(() => {
  if (window.__FRAME_STAGE_C3_LOADED__) return;
  window.__FRAME_STAGE_C3_LOADED__ = true;

  const LEVEL_THRESHOLD_DEG = 1.5;

  function injectUI() {
    if (!document.getElementById('c3-style')) {
      const style = document.createElement('style');
      style.id = 'c3-style';
      style.textContent = `
        #c3-horizon {
          position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
          width: 190px; height: 2px; z-index: 520; pointer-events: none;
          display: flex; align-items: center; justify-content: space-between;
          transition: opacity 150ms ease;
        }
        #c3-horizon .c3-wing {
          width: 62px; height: 2px; background: rgba(255, 255, 255, 0.7);
          border-radius: 999px; transition: background 120ms ease, box-shadow 120ms ease;
        }
        #c3-horizon .c3-dot {
          width: 6px; height: 6px; border-radius: 50%;
          border: 1.5px solid rgba(255, 255, 255, 0.85);
          transition: background 120ms ease, border-color 120ms ease;
        }
        #c3-horizon.level .c3-wing {
          background: #f5c842; box-shadow: 0 0 10px rgba(245, 200, 66, 0.8);
        }
        #c3-horizon.level .c3-dot {
          background: #f5c842; border-color: #f5c842;
        }
        #c3-pro-toggle {
          position: fixed; top: 56px; right: 12px; z-index: 910;
          background: rgba(10, 10, 12, 0.78); backdrop-filter: blur(10px);
          color: #f4f4f5; border: 1px solid rgba(255,255,255,0.16);
          border-radius: 999px; padding: 6px 12px; cursor: pointer;
          font: 600 12px/1 system-ui, -apple-system, sans-serif;
        }
        #c3-pro-toggle.active {
          background: #f5c842; color: #0a0a0c; border-color: #f5c842;
        }
        #c3-panel {
          position: fixed; top: 94px; right: 12px; z-index: 910;
          width: 224px; padding: 12px; border-radius: 16px;
          background: rgba(10, 10, 12, 0.84); backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.14); color: #f4f4f5;
          font: 500 12px/1.3 system-ui, -apple-system, sans-serif;
          display: none; flex-direction: column; gap: 10px;
        }
        #c3-panel.open { display: flex; }
        #c3-hist-canvas {
          width: 100%; height: 64px; border-radius: 8px;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
          display: block;
        }
        .c3-row { display: flex; flex-direction: column; gap: 4px; }
        .c3-row-head {
          display: flex; justify-content: space-between; align-items: center;
          color: #d4d4d8; font-size: 11px;
        }
        .c3-row input[type="range"] {
          width: 100%; accent-color: #f5c842; cursor: pointer;
        }
        .c3-row input[type="range"]:disabled { opacity: 0.35; cursor: not-allowed; }
        .c3-btn-row { display: flex; gap: 6px; }
        .c3-btn {
          flex: 1; padding: 6px 8px; border-radius: 10px; cursor: pointer;
          border: 1px solid rgba(255,255,255,0.18); background: rgba(255,255,255,0.06);
          color: #f4f4f5; font: 600 11px/1 system-ui, -apple-system, sans-serif;
        }
        .c3-btn.active { background: #f5c842; color: #0a0a0c; border-color: #f5c842; }
        .c3-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        #c3-cap-note {
          font-size: 10px; color: #a1a1aa; text-align: center;
        }
      `;
      document.head.appendChild(style);
    }

    if (!document.getElementById('c3-horizon')) {
      const h = document.createElement('div');
      h.id = 'c3-horizon';
      h.setAttribute('aria-hidden', 'true');
      h.innerHTML = '<span class="c3-wing"></span><span class="c3-dot"></span><span class="c3-wing"></span>';
      document.body.appendChild(h);
    }

    if (!document.getElementById('c3-pro-toggle')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'c3-pro-toggle';
      btn.textContent = 'Pro';
      btn.title = 'Toggle Stage C3 Pro Camera controls';
      document.body.appendChild(btn);
    }

    if (!document.getElementById('c3-panel')) {
      const panel = document.createElement('div');
      panel.id = 'c3-panel';
      panel.setAttribute('aria-label', 'Pro Camera Controls');
      panel.innerHTML = `
        <canvas id="c3-hist-canvas" width="200" height="64"></canvas>
        <div class="c3-row">
          <div class="c3-row-head"><span>EV Comp</span><span id="c3-ev-val">0.0</span></div>
          <input id="c3-ev" type="range" min="-2" max="2" step="0.1" value="0" disabled />
        </div>
        <div class="c3-row">
          <div class="c3-row-head"><span>Zoom</span><span id="c3-zoom-val">1.0×</span></div>
          <input id="c3-zoom" type="range" min="1" max="3" step="0.1" value="1" disabled />
        </div>
        <div class="c3-btn-row">
          <button type="button" id="c3-torch-btn" class="c3-btn" disabled>Torch</button>
          <button type="button" id="c3-level-btn" class="c3-btn active">Level</button>
        </div>
        <div id="c3-cap-note">Detecting camera capabilities…</div>
      `;
      document.body.appendChild(panel);
    }
  }

  function getActiveVideoTrack() {
    const video = document.querySelector('video');
    if (video && video.srcObject && typeof video.srcObject.getVideoTracks === 'function') {
      const tracks = video.srcObject.getVideoTracks();
      if (tracks && tracks.length > 0) return tracks[0];
    }
    return null;
  }

  function init() {
    injectUI();

    const horizonEl = document.getElementById('c3-horizon');
    const toggleBtn = document.getElementById('c3-pro-toggle');
    const panel = document.getElementById('c3-panel');
    const histCanvas = document.getElementById('c3-hist-canvas');
    const histCtx = histCanvas.getContext('2d');
    const evInput = document.getElementById('c3-ev');
    const evVal = document.getElementById('c3-ev-val');
    const zoomInput = document.getElementById('c3-zoom');
    const zoomVal = document.getElementById('c3-zoom-val');
    const torchBtn = document.getElementById('c3-torch-btn');
    const levelBtn = document.getElementById('c3-level-btn');
    const capNote = document.getElementById('c3-cap-note');

    let panelOpen = false;
    let levelEnabled = true;
    let torchOn = false;
    let currentRoll = 0;
    let caps = {};

    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 64;
    sampleCanvas.height = 48;
    const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });

    toggleBtn.addEventListener('click', () => {
      panelOpen = !panelOpen;
      panel.classList.toggle('open', panelOpen);
      toggleBtn.classList.toggle('active', panelOpen);
      if (panelOpen) syncCapabilities();
    });

    levelBtn.addEventListener('click', async () => {
      levelEnabled = !levelEnabled;
      levelBtn.classList.toggle('active', levelEnabled);
      horizonEl.style.opacity = levelEnabled ? '1' : '0';

      // iOS 13+ requires user-gesture permission for DeviceOrientationEvent
      if (
        levelEnabled &&
        typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function'
      ) {
        try {
          await DeviceOrientationEvent.requestPermission();
        } catch (_) {
          // Graceful no-op if denied
        }
      }
    });

    function syncCapabilities() {
      const track = getActiveVideoTrack();
      if (!track || typeof track.getCapabilities !== 'function') {
        capNote.textContent = 'Live camera track not active yet';
        return;
      }

      caps = track.getCapabilities() || {};
      const supported = [];

      if (caps.exposureCompensation && typeof caps.exposureCompensation.min === 'number') {
        evInput.disabled = false;
        evInput.min = String(caps.exposureCompensation.min);
        evInput.max = String(caps.exposureCompensation.max);
        evInput.step = String(caps.exposureCompensation.step || 0.1);
        supported.push('EV');
      } else {
        evInput.disabled = true;
      }

      if (caps.zoom && typeof caps.zoom.min === 'number') {
        zoomInput.disabled = false;
        zoomInput.min = String(caps.zoom.min);
        zoomInput.max = String(caps.zoom.max);
        zoomInput.step = String(caps.zoom.step || 0.1);
        supported.push('Zoom');
      } else {
        zoomInput.disabled = true;
      }

      if (caps.torch) {
        torchBtn.disabled = false;
        supported.push('Torch');
      } else {
        torchBtn.disabled = true;
      }

      capNote.textContent = supported.length
        ? `Hardware controls: ${supported.join(' · ')}`
        : 'Browser does not expose EV/Zoom/Torch on this lens';

      window.FRAME_C3 = {
        ...(window.FRAME_C3 || {}),
        capabilities: supported,
        levelEnabled,
        rollDeg: currentRoll
      };
    }

    async function applyAdvanced(constraint) {
      const track = getActiveVideoTrack();
      if (!track || typeof track.applyConstraints !== 'function') return;
      try {
        await track.applyConstraints({ advanced: [constraint] });
      } catch (_) {
        // Silently ignore unsupported runtime constraint errors
      }
    }

    evInput.addEventListener('input', () => {
      const v = parseFloat(evInput.value);
      evVal.textContent = (v >= 0 ? '+' : '') + v.toFixed(1);
      applyAdvanced({ exposureCompensation: v });
    });

    zoomInput.addEventListener('input', () => {
      const v = parseFloat(zoomInput.value);
      zoomVal.textContent = v.toFixed(1) + '×';
      applyAdvanced({ zoom: v });
    });

    torchBtn.addEventListener('click', () => {
      if (torchBtn.disabled) return;
      torchOn = !torchOn;
      torchBtn.classList.toggle('active', torchOn);
      applyAdvanced({ torch: torchOn });
    });

    if (typeof window.addEventListener === 'function') {
      window.addEventListener('deviceorientation', (e) => {
        if (!levelEnabled) return;
        const gamma = typeof e.gamma === 'number' ? e.gamma : 0;
        currentRoll = Math.max(-45, Math.min(45, gamma));
        horizonEl.style.transform = `translate(-50%, -50%) rotate(${(-currentRoll).toFixed(1)}deg)`;
        const isLevel = Math.abs(currentRoll) <= LEVEL_THRESHOLD_DEG;
        horizonEl.classList.toggle('level', isLevel);
      });
    }

    function drawHistogram() {
      if (!panelOpen) {
        requestAnimationFrame(drawHistogram);
        return;
      }

      const w = histCanvas.width;
      const h = histCanvas.height;
      histCtx.clearRect(0, 0, w, h);

      const video = document.querySelector('video');
      if (video && video.videoWidth >= 32 && video.videoHeight >= 32) {
        try {
          sampleCtx.drawImage(video, 0, 0, 64, 48);
          const { data } = sampleCtx.getImageData(0, 0, 64, 48);
          const bins = new Uint32Array(64);
          let maxBin = 1;

          for (let i = 0; i < data.length; i += 4) {
            const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            const b = Math.min(63, Math.floor((lum / 255) * 63));
            bins[b]++;
            if (bins[b] > maxBin) maxBin = bins[b];
          }

          histCtx.fillStyle = 'rgba(245, 200, 66, 0.85)';
          const barW = w / 64;
          for (let b = 0; b < 64; b++) {
            const bh = (bins[b] / maxBin) * (h - 6);
            histCtx.fillRect(b * barW, h - bh, Math.max(1, barW - 0.5), bh);
          }
        } catch (_) {
          // Unready or cross-origin video
        }
      } else {
        histCtx.fillStyle = 'rgba(255,255,255,0.45)';
        histCtx.font = '11px system-ui, sans-serif';
        histCtx.textAlign = 'center';
        histCtx.fillText('Histogram awaits live camera', w / 2, h / 2 + 4);
      }

      requestAnimationFrame(drawHistogram);
    }

    requestAnimationFrame(drawHistogram);
    setTimeout(syncCapabilities, 800);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
