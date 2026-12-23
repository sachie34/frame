/* Stage C5: Export Frames & Vintage Date Stamp
 * Supports Plain, White, Paper, Black, Negative (35mm sprocket strip), and Specs
 * frames plus a toggleable vintage quartz date stamp rendered to canvas for export.
 * Self-contained module for FRAME (sachie34/frame).
 * Connect by adding before </body> in index.html:
 *   <script src="./stage-c5.js" defer></script>
 */
(() => {
  if (window.__FRAME_STAGE_C5_LOADED__) return;
  window.__FRAME_STAGE_C5_LOADED__ = true;

  const FRAMES = [
    { id: 'plain', label: 'Plain' },
    { id: 'white', label: 'White' },
    { id: 'paper', label: 'Paper' },
    { id: 'black', label: 'Black' },
    { id: 'negative', label: 'Negative' },
    { id: 'specs', label: 'Specs' }
  ];

  const STAMP_COLORS = ['#ff6a2b', '#f5c842', '#e5e7eb'];

  function formatVintageDate(date = new Date()) {
    const yy = String(date.getFullYear()).slice(-2);
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `'${yy} ${mm} ${dd}`;
  }

  function injectUI() {
    if (!document.getElementById('c5-style')) {
      const style = document.createElement('style');
      style.id = 'c5-style';
      style.textContent = `
        #c5-toggle {
          position: fixed; top: 56px; left: 12px; z-index: 910;
          background: rgba(10, 10, 12, 0.78); backdrop-filter: blur(10px);
          color: #f4f4f5; border: 1px solid rgba(255,255,255,0.16);
          border-radius: 999px; padding: 6px 12px; cursor: pointer;
          font: 600 12px/1 system-ui, -apple-system, sans-serif;
        }
        #c5-toggle.active {
          background: #f5c842; color: #0a0a0c; border-color: #f5c842;
        }
        #c5-panel {
          position: fixed; top: 94px; left: 12px; z-index: 910;
          width: 248px; padding: 12px; border-radius: 16px;
          background: rgba(10, 10, 12, 0.86); backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.14); color: #f4f4f5;
          font: 500 12px/1.3 system-ui, -apple-system, sans-serif;
          display: none; flex-direction: column; gap: 10px;
        }
        #c5-panel.open { display: flex; }
        #c5-preview-canvas {
          width: 100%; height: auto; max-height: 220px; border-radius: 10px;
          background: #141418; border: 1px solid rgba(255,255,255,0.1);
          display: block; object-fit: contain;
        }
        .c5-grid {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px;
        }
        .c5-btn {
          padding: 6px 6px; border-radius: 9px; cursor: pointer;
          border: 1px solid rgba(255,255,255,0.16); background: rgba(255,255,255,0.06);
          color: #e4e4e7; font: 600 11px/1 system-ui, -apple-system, sans-serif;
          transition: background 120ms ease, color 120ms ease, border-color 120ms ease;
        }
        .c5-btn.active {
          background: #f5c842; color: #0a0a0c; border-color: #f5c842;
        }
        .c5-row {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
        }
        .c5-row label { font-size: 11px; color: #d4d4d8; display: flex; align-items: center; gap: 6px; }
        .c5-swatch {
          width: 18px; height: 18px; border-radius: 50%; cursor: pointer;
          border: 2px solid transparent; padding: 0;
        }
        .c5-swatch.active { border-color: #ffffff; transform: scale(1.1); }
        #c5-specs-input {
          width: 100%; box-sizing: border-box; padding: 6px 8px; border-radius: 8px;
          border: 1px solid rgba(255,255,255,0.16); background: rgba(255,255,255,0.06);
          color: #f4f4f5; font: 500 11px/1.2 monospace;
        }
        #c5-export-btn {
          width: 100%; padding: 8px 10px; border-radius: 10px; cursor: pointer;
          border: none; background: #f5c842; color: #0a0a0c;
          font: 700 12px/1 system-ui, -apple-system, sans-serif;
        }
        #c5-export-btn:hover { filter: brightness(1.06); }
      `;
      document.head.appendChild(style);
    }

    if (!document.getElementById('c5-toggle')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'c5-toggle';
      btn.textContent = 'Frame';
      btn.title = 'Toggle Stage C5 Export Frames & Date Stamp';
      document.body.appendChild(btn);
    }

    if (!document.getElementById('c5-panel')) {
      const panel = document.createElement('div');
      panel.id = 'c5-panel';
      panel.setAttribute('aria-label', 'Export Frames');
      panel.innerHTML = `
        <canvas id="c5-preview-canvas" width="420" height="500"></canvas>
        <div class="c5-grid" id="c5-frame-grid">
          ${FRAMES.map(
            (f) => `<button type="button" class="c5-btn${f.id === 'white' ? ' active' : ''}" data-frame="${f.id}">${f.label}</button>`
          ).join('')}
        </div>
        <div class="c5-row">
          <label><input type="checkbox" id="c5-stamp-toggle" checked /> Date Stamp</label>
          <div style="display:flex; gap:5px;" id="c5-swatch-row">
            ${STAMP_COLORS.map(
              (c, i) => `<button type="button" class="c5-swatch${i === 0 ? ' active' : ''}" data-color="${c}" style="background:${c};" aria-label="Stamp color ${c}"></button>`
            ).join('')}
          </div>
        </div>
        <input id="c5-specs-input" type="text" value="FRAME · 28mm · f/1.8 · 1/125s · ISO 100" aria-label="Specs caption" />
        <button type="button" id="c5-export-btn">Download Framed JPEG</button>
      `;
      document.body.appendChild(panel);
    }
  }

  function drawPaperTexture(ctx, w, h) {
    ctx.save();
    ctx.fillStyle = '#f2ede2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(110, 96, 74, 0.04)';
    for (let i = 0; i < 600; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const s = Math.random() * 2.2 + 0.6;
      ctx.fillRect(x, y, s, s);
    }
    ctx.restore();
  }

  function drawSprockets(ctx, w, h, pad) {
    const holeW = Math.max(10, Math.round(pad * 0.42));
    const holeH = Math.round(holeW * 1.35);
    const gap = Math.round(holeH * 1.45);
    const xLeft = Math.round((pad - holeW) / 2);
    const xRight = w - pad + Math.round((pad - holeW) / 2);

    ctx.save();
    ctx.fillStyle = '#18181b';
    for (let y = Math.round(gap * 0.45); y < h - holeH; y += gap) {
      ctx.beginPath();
      ctx.roundRect(xLeft, y, holeW, holeH, 3);
      ctx.roundRect(xRight, y, holeW, holeH, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawVintageStamp(ctx, px, py, pw, ph, color, text) {
    const fontSize = Math.max(12, Math.round(Math.min(pw, ph) * 0.055));
    ctx.save();
    ctx.font = `700 ${fontSize}px "Courier New", ui-monospace, monospace`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.shadowColor = color;
    ctx.shadowBlur = Math.round(fontSize * 0.35);
    ctx.fillStyle = color;
    const x = px + pw - Math.round(pw * 0.045);
    const y = py + ph - Math.round(ph * 0.04);
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function getSourceDrawable() {
    const video = document.querySelector('video');
    if (video && video.videoWidth >= 32 && video.videoHeight >= 32) {
      return { el: video, w: video.videoWidth, h: video.videoHeight };
    }
    return null;
  }

  function renderFramed(canvas, opts) {
    const { frameId, stampOn, stampColor, specsText, targetW } = opts;
    const src = getSourceDrawable();
    const imgW = targetW || 960;
    const imgH = src ? Math.round((imgW * src.h) / src.w) : Math.round(imgW * 0.75);

    const pad = frameId === 'plain' ? 0 : Math.round(imgW * 0.065);
    const bottomExtra =
      frameId === 'specs'
        ? Math.round(imgW * 0.14)
        : frameId === 'white' || frameId === 'paper'
        ? Math.round(imgW * 0.09)
        : 0;

    const totalW = imgW + pad * 2;
    const totalH = imgH + pad * 2 + bottomExtra;

    canvas.width = totalW;
    canvas.height = totalH;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, totalW, totalH);

    // Frame background
    if (frameId === 'white' || frameId === 'specs') {
      ctx.fillStyle = '#fafafa';
      ctx.fillRect(0, 0, totalW, totalH);
    } else if (frameId === 'paper') {
      drawPaperTexture(ctx, totalW, totalH);
    } else if (frameId === 'black') {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, totalW, totalH);
    } else if (frameId === 'negative') {
      ctx.fillStyle = '#050507';
      ctx.fillRect(0, 0, totalW, totalH);
      drawSprockets(ctx, totalW, totalH, pad);
    }

    // Draw photo or subtle placeholder
    if (src) {
      ctx.drawImage(src.el, pad, pad, imgW, imgH);
    } else {
      const grad = ctx.createLinearGradient(pad, pad, pad + imgW, pad + imgH);
      grad.addColorStop(0, '#27272a');
      grad.addColorStop(1, '#09090b');
      ctx.fillStyle = grad;
      ctx.fillRect(pad, pad, imgW, imgH);

      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = `600 ${Math.round(imgW * 0.04)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Live camera preview', pad + imgW / 2, pad + imgH / 2);
    }

    // Vintage date stamp
    if (stampOn) {
      drawVintageStamp(ctx, pad, pad, imgW, imgH, stampColor, formatVintageDate());
    }

    // Specs frame bottom metadata bar
    if (frameId === 'specs') {
      const lineY = pad + imgH + Math.round(bottomExtra * 0.45);
      ctx.fillStyle = '#18181b';
      ctx.font = `600 ${Math.max(12, Math.round(imgW * 0.028))}px ui-monospace, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(specsText || 'FRAME · 28mm · f/1.8 · 1/125s · ISO 100', totalW / 2, lineY);
    }

    return canvas;
  }

  function init() {
    injectUI();

    const toggleBtn = document.getElementById('c5-toggle');
    const panel = document.getElementById('c5-panel');
    const previewCanvas = document.getElementById('c5-preview-canvas');
    const frameBtns = Array.from(document.querySelectorAll('#c5-frame-grid button[data-frame]'));
    const stampToggle = document.getElementById('c5-stamp-toggle');
    const swatches = Array.from(document.querySelectorAll('#c5-swatch-row .c5-swatch'));
    const specsInput = document.getElementById('c5-specs-input');
    const exportBtn = document.getElementById('c5-export-btn');

    let state = {
      open: false,
      frameId: 'white',
      stampOn: true,
      stampColor: STAMP_COLORS[0],
      specsText: specsInput.value
    };

    function refreshPreview() {
      if (!state.open) return;
      renderFramed(previewCanvas, { ...state, targetW: 360 });
      window.FRAME_C5 = {
        frameId: state.frameId,
        stampOn: state.stampOn,
        stampColor: state.stampColor,
        specsText: state.specsText,
        exportCanvas: (targetW = 1280) => {
          const out = document.createElement('canvas');
          return renderFramed(out, { ...state, targetW });
        }
      };
    }

    toggleBtn.addEventListener('click', () => {
      state.open = !state.open;
      panel.classList.toggle('open', state.open);
      toggleBtn.classList.toggle('active', state.open);
      refreshPreview();
    });

    frameBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.frameId = btn.dataset.frame;
        frameBtns.forEach((b) => b.classList.toggle('active', b === btn));
        refreshPreview();
      });
    });

    stampToggle.addEventListener('change', () => {
      state.stampOn = stampToggle.checked;
      refreshPreview();
    });

    swatches.forEach((sw) => {
      sw.addEventListener('click', () => {
        state.stampColor = sw.dataset.color;
        swatches.forEach((s) => s.classList.toggle('active', s === sw));
        refreshPreview();
      });
    });

    specsInput.addEventListener('input', () => {
      state.specsText = specsInput.value;
      refreshPreview();
    });

    exportBtn.addEventListener('click', () => {
      const out = document.createElement('canvas');
      renderFramed(out, { ...state, targetW: 1280 });
      const dataUrl = out.toDataURL('image/jpeg', 0.92);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `FRAME-${state.frameId}-${Date.now()}.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    });

    refreshPreview();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
