/* Stage C4: Darkroom Lab (Non-Destructive Film Looks, Light, Color & Grain/Vignette)
 * Self-contained module for FRAME (sachie34/frame).
 * Connect by adding before </body> in index.html:
 *   <script src="./stage-c4.js" defer></script>
 */
(() => {
  if (window.__FRAME_STAGE_C4_LOADED__) return;
  window.__FRAME_STAGE_C4_LOADED__ = true;

  const PRESETS = {
    neutral:   { label: 'Neutral',  exposure: 1,    contrast: 1,    saturate: 1,    warmth: 0,     fade: 0,    vignette: 0,    grain: 0 },
    portra:    { label: 'Portra',   exposure: 1.04, contrast: 0.96, saturate: 1.12, warmth: 0.14,  fade: 0.08, vignette: 0.18, grain: 0.12 },
    cinestill: { label: 'Cine 800', exposure: 0.98, contrast: 1.14, saturate: 1.18, warmth: -0.06, fade: 0.05, vignette: 0.28, grain: 0.22 },
    mono:      { label: 'Tri-X',    exposure: 1.02, contrast: 1.24, saturate: 0,    warmth: 0,     fade: 0.06, vignette: 0.26, grain: 0.28 },
    polaroid:  { label: 'Instant',  exposure: 1.06, contrast: 0.92, saturate: 0.9,  warmth: 0.12,  fade: 0.16, vignette: 0.22, grain: 0.1 }
  };

  function generateNoiseDataURL(size = 128) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(Math.random() * 256);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL('image/png');
  }

  function injectUI() {
    if (!document.getElementById('c4-style')) {
      const style = document.createElement('style');
      style.id = 'c4-style';
      style.textContent = `
        #c4-toggle {
          position: fixed; top: 96px; right: 12px; z-index: 905;
          background: rgba(10, 10, 12, 0.78); backdrop-filter: blur(10px);
          color: #f4f4f5; border: 1px solid rgba(255,255,255,0.16);
          border-radius: 999px; padding: 6px 12px; cursor: pointer;
          font: 600 12px/1 system-ui, -apple-system, sans-serif;
        }
        #c4-toggle.active {
          background: #f5c842; color: #0a0a0c; border-color: #f5c842;
        }
        #c4-panel {
          position: fixed; bottom: 88px; right: 12px; z-index: 910;
          width: 248px; padding: 12px; border-radius: 16px;
          background: rgba(10, 10, 12, 0.88); backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.14); color: #f4f4f5;
          font: 500 12px/1.3 system-ui, -apple-system, sans-serif;
          display: none; flex-direction: column; gap: 9px;
        }
        #c4-panel.open { display: flex; }
        .c4-presets { display: flex; flex-wrap: wrap; gap: 4px; }
        .c4-chip {
          padding: 5px 8px; border-radius: 999px; cursor: pointer;
          border: 1px solid rgba(255,255,255,0.16); background: rgba(255,255,255,0.06);
          color: #e4e4e7; font: 600 11px/1 system-ui, -apple-system, sans-serif;
        }
        .c4-chip.active {
          background: #f5c842; color: #0a0a0c; border-color: #f5c842;
        }
        .c4-row { display: flex; flex-direction: column; gap: 3px; }
        .c4-head {
          display: flex; justify-content: space-between; font-size: 11px; color: #d4d4d8;
        }
        .c4-row input[type="range"] { width: 100%; accent-color: #f5c842; cursor: pointer; }
        #c4-vignette {
          position: fixed; inset: 0; pointer-events: none; z-index: 480;
          transition: opacity 120ms ease;
        }
        #c4-grain {
          position: fixed; inset: 0; pointer-events: none; z-index: 485;
          opacity: 0; mix-blend-mode: overlay; background-repeat: repeat;
          background-size: 128px 128px;
        }
        #c4-fade {
          position: fixed; inset: 0; pointer-events: none; z-index: 478;
          background: #1c1a17; mix-blend-mode: lighten; opacity: 0;
          transition: opacity 120ms ease;
        }
      `;
      document.head.appendChild(style);
    }

    if (!document.getElementById('c4-fade')) {
      const fadeEl = document.createElement('div');
      fadeEl.id = 'c4-fade';
      fadeEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(fadeEl);
    }

    if (!document.getElementById('c4-vignette')) {
      const vig = document.createElement('div');
      vig.id = 'c4-vignette';
      vig.setAttribute('aria-hidden', 'true');
      document.body.appendChild(vig);
    }

    if (!document.getElementById('c4-grain')) {
      const gr = document.createElement('div');
      gr.id = 'c4-grain';
      gr.setAttribute('aria-hidden', 'true');
      const noiseUrl = generateNoiseDataURL(128);
      if (noiseUrl) gr.style.backgroundImage = `url(${noiseUrl})`;
      document.body.appendChild(gr);
    }

    if (!document.getElementById('c4-toggle')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'c4-toggle';
      btn.textContent = 'Lab';
      btn.title = 'Toggle Stage C4 Darkroom Lab';
      document.body.appendChild(btn);
    }

    if (!document.getElementById('c4-panel')) {
      const panel = document.createElement('div');
      panel.id = 'c4-panel';
      panel.setAttribute('aria-label', 'Darkroom Lab');
      panel.innerHTML = `
        <div class="c4-presets" id="c4-presets">
          ${Object.entries(PRESETS).map(
            ([id, p]) => `<button type="button" class="c4-chip${id === 'neutral' ? ' active' : ''}" data-preset="${id}">${p.label}</button>`
          ).join('')}
        </div>
        <div class="c4-row">
          <div class="c4-head"><span>Exposure</span><span id="c4-exposure-v">1.00</span></div>
          <input id="c4-exposure" type="range" min="0.6" max="1.4" step="0.02" value="1" />
        </div>
        <div class="c4-row">
          <div class="c4-head"><span>Contrast</span><span id="c4-contrast-v">1.00</span></div>
          <input id="c4-contrast" type="range" min="0.6" max="1.5" step="0.02" value="1" />
        </div>
        <div class="c4-row">
          <div class="c4-head"><span>Saturation</span><span id="c4-saturate-v">1.00</span></div>
          <input id="c4-saturate" type="range" min="0" max="1.8" step="0.02" value="1" />
        </div>
        <div class="c4-row">
          <div class="c4-head"><span>Warmth</span><span id="c4-warmth-v">0.00</span></div>
          <input id="c4-warmth" type="range" min="-0.4" max="0.4" step="0.02" value="0" />
        </div>
        <div class="c4-row">
          <div class="c4-head"><span>Fade</span><span id="c4-fade-v">0.00</span></div>
          <input id="c4-fade-r" type="range" min="0" max="0.45" step="0.02" value="0" />
        </div>
        <div class="c4-row">
          <div class="c4-head"><span>Vignette</span><span id="c4-vignette-v">0.00</span></div>
          <input id="c4-vignette-r" type="range" min="0" max="0.65" step="0.02" value="0" />
        </div>
        <div class="c4-row">
          <div class="c4-head"><span>Grain</span><span id="c4-grain-v">0.00</span></div>
          <input id="c4-grain-r" type="range" min="0" max="0.5" step="0.02" value="0" />
        </div>
      `;
      document.body.appendChild(panel);
    }
  }

  function init() {
    injectUI();

    const toggleBtn = document.getElementById('c4-toggle');
    const panel = document.getElementById('c4-panel');
    const fadeEl = document.getElementById('c4-fade');
    const vigEl = document.getElementById('c4-vignette');
    const grainEl = document.getElementById('c4-grain');
    const presetBtns = Array.from(document.querySelectorAll('#c4-presets button[data-preset]'));

    const controls = {
      exposure: document.getElementById('c4-exposure'),
      contrast: document.getElementById('c4-contrast'),
      saturate: document.getElementById('c4-saturate'),
      warmth: document.getElementById('c4-warmth'),
      fade: document.getElementById('c4-fade-r'),
      vignette: document.getElementById('c4-vignette-r'),
      grain: document.getElementById('c4-grain-r')
    };
    const vals = {
      exposure: document.getElementById('c4-exposure-v'),
      contrast: document.getElementById('c4-contrast-v'),
      saturate: document.getElementById('c4-saturate-v'),
      warmth: document.getElementById('c4-warmth-v'),
      fade: document.getElementById('c4-fade-v'),
      vignette: document.getElementById('c4-vignette-v'),
      grain: document.getElementById('c4-grain-v')
    };

    const state = { preset: 'neutral', ...PRESETS.neutral };
    let currentFilterStr = '';

    function applyToVideos() {
      document.querySelectorAll('video').forEach((video) => {
        if (video.style.filter !== currentFilterStr) {
          video.style.filter = currentFilterStr;
        }
      });
    }

    function apply() {
      const sepia = state.warmth > 0 ? state.warmth * 1.15 : 0;
      const hue = state.warmth < 0 ? state.warmth * 55 : 0;
      const coolSatBoost = state.warmth < 0 ? 1 + Math.abs(state.warmth) * 0.25 : 1;
      const effSaturate = Math.max(0, state.saturate * coolSatBoost);
      const effContrast = Math.max(0.4, state.contrast * (1 - state.fade * 0.35));
      const effBrightness = Math.max(0.4, state.exposure + state.fade * 0.12);

      currentFilterStr = `brightness(${effBrightness.toFixed(2)}) contrast(${effContrast.toFixed(2)}) saturate(${effSaturate.toFixed(2)}) sepia(${sepia.toFixed(2)}) hue-rotate(${hue.toFixed(0)}deg)`;

      applyToVideos();

      fadeEl.style.opacity = String(state.fade.toFixed(2));
      vigEl.style.background = `radial-gradient(circle, transparent 52%, rgba(0,0,0,${state.vignette.toFixed(2)}) 100%)`;
      grainEl.style.opacity = String(state.grain.toFixed(2));

      Object.keys(vals).forEach((k) => {
        vals[k].textContent = Number(state[k]).toFixed(2);
        controls[k].value = String(state[k]);
      });

      window.FRAME_C4 = {
        preset: state.preset,
        cssFilter: currentFilterStr,
        fade: state.fade,
        vignette: state.vignette,
        grain: state.grain
      };
    }

    // Re-apply filter automatically whenever new <video> elements are mounted or replaced
    const observer = new MutationObserver(() => applyToVideos());
    observer.observe(document.body, { childList: true, subtree: true });

    toggleBtn.addEventListener('click', () => {
      const open = !panel.classList.contains('open');
      panel.classList.toggle('open', open);
      toggleBtn.classList.toggle('active', open);
    });

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.preset;
        const p = PRESETS[id];
        if (!p) return;
        state.preset = id;
        Object.assign(state, p);
        presetBtns.forEach((b) => b.classList.toggle('active', b === btn));
        apply();
      });
    });

    Object.entries(controls).forEach(([k, el]) => {
      el.addEventListener('input', () => {
        state[k] = parseFloat(el.value);
        state.preset = 'custom';
        presetBtns.forEach((b) => b.classList.remove('active'));
        apply();
      });
    });

    apply();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
