(function () {
  const THEMES = [
    { id: 'blue', label: 'क्लासिक नीला', src: './assets/classic-news-blue.png', color: '#1e3a8a', classic: true, nameBg: '#0f172a' },
    { id: 'red', label: 'क्लासिक लाल', src: './assets/classic-news-red.png', color: '#7f1d1d', classic: true, nameBg: '#7f1d1d' },
    { id: 'navy', label: 'क्लासिक नेवी', src: './assets/7-classic-navy.png', color: '#1e3a8a', classic: true, nameBg: '#0f172a' },
    { id: 'maroon', label: 'क्लासिक मैरून', src: './assets/8-classic-maroon.png', color: '#7f1d1d', classic: true, nameBg: '#7f1d1d' },
    { id: 'gold', label: 'रॉयल गोल्ड', src: './assets/1-royal-gold.png', color: '#92400e', classic: false, nameBg: '#1c1917' },
    { id: 'newsred', label: 'न्यूज़ रेड', src: './assets/2-news-red.png', color: '#991b1b', classic: false, nameBg: '#0f172a' },
    { id: 'neon', label: 'नियॉन ब्लू', src: './assets/3-neon-blue.png', color: '#0e7490', classic: false, nameBg: '#082f49' },
    { id: 'white', label: 'मिनिमल व्हाइट', src: './assets/4-minimal-white.png', color: '#334155', classic: false, nameBg: '#0f172a' },
    { id: 'emerald', label: 'एमराल्ड ग्रीन', src: './assets/5-emerald.png', color: '#065f46', classic: false, nameBg: '#022c22' },
    { id: 'corners', label: 'ब्लैक कॉर्नर्स', src: './assets/6-black-corners.png', color: '#18181b', classic: false, nameBg: '#09090b' }
  ];

  const THEME_MAP = Object.create(null);
  THEMES.forEach((t) => { THEME_MAP[t.id] = t; });

  const CLASSIC_NEWS_STATE = {
    enabled: false,
    theme: 'blue',
    hostName: 'मज़हर',
    hostRole: 'संपादक',
    guestName: 'विशेष अतिथि',
    guestRole: 'विश्लेषक',
    topic: 'ब्रेकिंग न्यूज़ • आज का मुख्य विषय',
    headline: 'यहाँ अपनी मुख्य हेडलाइन लिखें — लंबी होने पर अक्षर अपने-आप छोटे हो जाएँगे'
  };

  const frameImages = {};
  THEMES.forEach((t) => {
    const img = new Image();
    img.src = t.src;
    img.onload = () => {
      if (CLASSIC_NEWS_STATE.enabled && CLASSIC_NEWS_STATE.theme === t.id && typeof window.renderFrameOnce === 'function') {
        window.renderFrameOnce();
      }
    };
    frameImages[t.id] = img;
  });

  function isGuestView() {
    try {
      return new URLSearchParams(location.search).has('room');
    } catch (e) {
      return false;
    }
  }

  function triggerRedraw() {
    if (typeof window.renderFrameOnce === 'function') {
      try { window.renderFrameOnce(); } catch (e) {}
    }
  }

  function notifyHostChange() {
    if (typeof window.onClassicNewsChange === 'function') {
      try { window.onClassicNewsChange({ ...CLASSIC_NEWS_STATE }); } catch (e) {}
    }
  }

  function syncUIControls() {
    const toggle = document.getElementById('cn-toggle');
    if (toggle && toggle.checked !== CLASSIC_NEWS_STATE.enabled) {
      toggle.checked = CLASSIC_NEWS_STATE.enabled;
    }

    const openBtn = document.getElementById('classic-news-open-btn');
    if (openBtn) {
      openBtn.textContent = CLASSIC_NEWS_STATE.enabled
        ? '🟢 Classic News चालू • बदलें ›'
        : '📺 Classic News फ़्रेम & टेक्स्ट ›';
      openBtn.style.borderColor = CLASSIC_NEWS_STATE.enabled ? '#22c55e' : '#0284c7';
      openBtn.style.background = CLASSIC_NEWS_STATE.enabled ? '#052e16' : '#0f172a';
    }

    const page = document.getElementById('classic-news-page');
    if (page) {
      page.querySelectorAll('.cn-theme-btn').forEach((b) => {
        b.style.borderColor = b.getAttribute('data-theme') === CLASSIC_NEWS_STATE.theme ? '#38bdf8' : '#334155';
      });
    }

    const fieldMap = [
      ['cn-host-name', 'hostName'],
      ['cn-host-role', 'hostRole'],
      ['cn-guest-name', 'guestName'],
      ['cn-guest-role', 'guestRole'],
      ['cn-topic', 'topic'],
      ['cn-headline', 'headline']
    ];
    const activeEl = document.activeElement;
    fieldMap.forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (el && el !== activeEl && el.value !== (CLASSIC_NEWS_STATE[key] || '')) {
        el.value = CLASSIC_NEWS_STATE[key] || '';
      }
    });
  }

  function drawVideoCover(ctx, videoEl, dx, dy, dWidth, dHeight, mirror) {
    if (!videoEl || videoEl.readyState < 2 || !videoEl.videoWidth || !videoEl.videoHeight) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(dx, dy, dWidth, dHeight);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(dx + dWidth / 2, dy + dHeight / 2 - 18, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(dx + dWidth / 2, dy + dHeight / 2 + 32, 30, Math.PI, 0);
      ctx.stroke();
      return;
    }
    const vRatio = videoEl.videoWidth / videoEl.videoHeight;
    const bRatio = dWidth / dHeight;
    let sx = 0, sy = 0, sWidth = videoEl.videoWidth, sHeight = videoEl.videoHeight;
    if (vRatio > bRatio) {
      sWidth = videoEl.videoHeight * bRatio;
      sx = (videoEl.videoWidth - sWidth) / 2;
    } else {
      sHeight = videoEl.videoWidth / bRatio;
      sy = (videoEl.videoHeight - sHeight) / 2;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(dx, dy, dWidth, dHeight);
    ctx.clip();
    if (mirror) {
      ctx.translate(dx + dWidth, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(videoEl, sx, sy, sWidth, sHeight, 0, 0, dWidth, dHeight);
    } else {
      ctx.drawImage(videoEl, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight);
    }
    ctx.restore();
  }

  function drawAutoFitText(ctx, text, x, y, maxWidth, startSize, minSize, color, fontFamily) {
    let fontSize = startSize;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    while (fontSize >= minSize) {
      ctx.font = `700 ${fontSize}px ${fontFamily}`;
      if (ctx.measureText(text).width <= maxWidth) break;
      fontSize -= 2;
    }
    ctx.fillText(text, x, y, maxWidth);
  }

  function renderPortrait(ctx, hostVideoEl, guestVideoEl, W, H, themeMeta, mirrorHost, mirrorGuest, fontFamily) {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#020617');
    bg.addColorStop(0.5, themeMeta.color);
    bg.addColorStop(1, '#020617');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const pad = 22;
    const topBar = 54;
    const bottomH = 196;
    const gap = 18;
    const boxW = W - pad * 2;
    const boxH = Math.floor((H - topBar - bottomH - gap - pad) / 2);

    // Top studio strip
    ctx.fillStyle = 'rgba(2,6,23,0.9)';
    ctx.fillRect(0, 0, W, topBar);
    ctx.fillStyle = themeMeta.color;
    ctx.fillRect(0, topBar - 4, W, 4);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 20px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVE NEWS DESK', W / 2, topBar / 2 - 1);

    // Host (Anchor) TOP
    const hY = topBar + 10;
    drawVideoCover(ctx, hostVideoEl, pad, hY, boxW, boxH, mirrorHost);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(pad, hY, boxW, boxH);
    ctx.fillStyle = themeMeta.nameBg;
    ctx.fillRect(pad + 14, hY + boxH - 82, 290, 40);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 22px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(CLASSIC_NEWS_STATE.hostName || '', pad + 26, hY + boxH - 54, 266);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(pad + 14, hY + boxH - 42, 290, 28);
    ctx.fillStyle = '#000000';
    ctx.font = `600 16px ${fontFamily}`;
    ctx.fillText(CLASSIC_NEWS_STATE.hostRole || '', pad + 26, hY + boxH - 22, 266);

    // Guest BOTTOM
    const gY = hY + boxH + gap;
    drawVideoCover(ctx, guestVideoEl, pad, gY, boxW, boxH, mirrorGuest);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(pad, gY, boxW, boxH);
    ctx.fillStyle = themeMeta.nameBg;
    ctx.fillRect(pad + 14, gY + boxH - 82, 290, 40);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 22px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(CLASSIC_NEWS_STATE.guestName || '', pad + 26, gY + boxH - 54, 266);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(pad + 14, gY + boxH - 42, 290, 28);
    ctx.fillStyle = '#000000';
    ctx.font = `600 16px ${fontFamily}`;
    ctx.fillText(CLASSIC_NEWS_STATE.guestRole || '', pad + 26, gY + boxH - 22, 266);

    // Topic pill + Headline bar
    const bandY = gY + boxH + 14;
    ctx.fillStyle = themeMeta.nameBg;
    ctx.fillRect(pad + 60, bandY, boxW - 120, 42);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 20px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(CLASSIC_NEWS_STATE.topic || '', W / 2, bandY + 21, boxW - 144);

    ctx.fillStyle = themeMeta.classic ? '#FFFFFF' : 'rgba(15,23,42,0.92)';
    ctx.fillRect(pad, bandY + 46, boxW, 108);
    drawAutoFitText(
      ctx,
      CLASSIC_NEWS_STATE.headline || '',
      W / 2,
      bandY + 100,
      boxW - 36,
      34,
      16,
      themeMeta.classic ? '#000000' : '#FFFFFF',
      fontFamily
    );
  }

  window.renderClassicNewsLayout = function (ctx, hostVideoEl, guestVideoEl, W, H, opts) {
    if (!CLASSIC_NEWS_STATE.enabled) return false;
    W = W || (ctx && ctx.canvas ? ctx.canvas.width : 1280);
    H = H || (ctx && ctx.canvas ? ctx.canvas.height : 720);
    const mirrorHost = Boolean(opts && opts.mirrorHost);
    const mirrorGuest = Boolean(opts && opts.mirrorGuest);
    const themeMeta = THEME_MAP[CLASSIC_NEWS_STATE.theme] || THEMES[0];
    const fontFamily = '"Mukta", "Noto Sans Devanagari", system-ui, sans-serif';

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    if (H > W) {
      renderPortrait(ctx, hostVideoEl, guestVideoEl, W, H, themeMeta, mirrorHost, mirrorGuest, fontFamily);
      ctx.restore();
      return true;
    }

    // 16:9 landscape coordinates (Host = Left/Anchor, Guest = Right/Guest)
    if (themeMeta.classic) {
      drawVideoCover(ctx, hostVideoEl, 28, 20, 594, 500, mirrorHost);
      drawVideoCover(ctx, guestVideoEl, 658, 20, 594, 500, mirrorGuest);
    } else {
      drawVideoCover(ctx, hostVideoEl, 0, 0, 640, 720, mirrorHost);
      drawVideoCover(ctx, guestVideoEl, 640, 0, 640, 720, mirrorGuest);
    }

    const activeFrame = frameImages[themeMeta.id];
    if (activeFrame && activeFrame.complete && activeFrame.naturalWidth > 0) {
      ctx.drawImage(activeFrame, 0, 0, W, H);
    }

    const isClassic = themeMeta.classic;
    const nameY = isClassic ? 436 : 596;
    const roleY = isClassic ? 478 : 638;
    const hostX = isClassic ? 44 : 46;
    const guestX = isClassic ? 674 : 684;

    ctx.fillStyle = themeMeta.nameBg;
    ctx.fillRect(hostX, nameY, 280, 42);
    ctx.fillRect(guestX, nameY, 280, 42);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(CLASSIC_NEWS_STATE.hostName || '', hostX + 12, nameY + 30, 256);
    ctx.fillText(CLASSIC_NEWS_STATE.guestName || '', guestX + 12, nameY + 30, 256);

    if (isClassic) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(hostX, roleY, 320, 32);
      ctx.fillRect(guestX, roleY, 320, 32);
      ctx.fillStyle = '#000000';
    } else {
      ctx.fillStyle = 'rgba(15,23,42,0.86)';
      ctx.fillRect(hostX, roleY, 280, 30);
      ctx.fillRect(guestX, roleY, 280, 30);
      ctx.fillStyle = '#e2e8f0';
    }
    ctx.font = `600 18px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(CLASSIC_NEWS_STATE.hostRole || '', hostX + 12, roleY + 23, 256);
    ctx.fillText(CLASSIC_NEWS_STATE.guestRole || '', guestX + 12, roleY + 23, 256);

    if (isClassic) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 24px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(CLASSIC_NEWS_STATE.topic || '', 640, 566, 480);

      drawAutoFitText(ctx, CLASSIC_NEWS_STATE.headline || '', 640, 652, 920, 40, 18, '#000000', fontFamily);
    } else {
      // Non-classic overlay frames have no white bottom headline box — use subtle dark pill bars for readability
      const topicTxt = (CLASSIC_NEWS_STATE.topic || '').trim();
      const headTxt = (CLASSIC_NEWS_STATE.headline || '').trim();
      if (topicTxt) {
        ctx.fillStyle = themeMeta.color;
        ctx.fillRect(420, 14, 440, 36);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 19px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(topicTxt, 640, 32, 416);
      }
      if (headTxt) {
        ctx.fillStyle = 'rgba(2,6,23,0.84)';
        ctx.fillRect(140, 674, 1000, 40);
        drawAutoFitText(ctx, headTxt, 640, 694, 960, 24, 14, '#FFFFFF', fontFamily);
      }
    }

    ctx.restore();
    return true;
  };

  window.ClassicNewsLayout = {
    state: CLASSIC_NEWS_STATE,
    setEnabled(val, fromRemote = false) {
      CLASSIC_NEWS_STATE.enabled = Boolean(val);
      syncUIControls();
      triggerRedraw();
      if (!fromRemote) notifyHostChange();
    },
    setTheme(theme, fromRemote = false) {
      if (!THEME_MAP[theme]) return;
      CLASSIC_NEWS_STATE.theme = theme;
      syncUIControls();
      triggerRedraw();
      if (!fromRemote) notifyHostChange();
    },
    updateText(fields, fromRemote = false) {
      if (!fields || typeof fields !== 'object') return;
      const allowed = ['hostName', 'hostRole', 'guestName', 'guestRole', 'topic', 'headline'];
      allowed.forEach((k) => {
        if (typeof fields[k] === 'string') CLASSIC_NEWS_STATE[k] = fields[k];
      });
      syncUIControls();
      triggerRedraw();
      if (!fromRemote) notifyHostChange();
    },
    applyState(remoteState) {
      if (!remoteState || typeof remoteState !== 'object') return;
      if (typeof remoteState.enabled === 'boolean') CLASSIC_NEWS_STATE.enabled = remoteState.enabled;
      if (remoteState.theme && THEME_MAP[remoteState.theme]) CLASSIC_NEWS_STATE.theme = remoteState.theme;
      ['hostName', 'hostRole', 'guestName', 'guestRole', 'topic', 'headline'].forEach((k) => {
        if (typeof remoteState[k] === 'string') CLASSIC_NEWS_STATE[k] = remoteState[k];
      });
      syncUIControls();
      triggerRedraw();
    },
    syncFromStudio(fields) {
      this.updateText(fields, true);
    }
  };

  function injectFullPageUI() {
    if (document.getElementById('classic-news-page')) return;

    // Seed initial Host/Guest names from studio inputs if available
    const hN = document.getElementById('hName');
    const hR = document.getElementById('hRole');
    const gN = document.getElementById('gName');
    const gR = document.getElementById('gRole');
    if (hN && hN.value.trim()) CLASSIC_NEWS_STATE.hostName = hN.value.trim();
    if (hR && hR.value.trim()) CLASSIC_NEWS_STATE.hostRole = hR.value.trim();
    if (gN && gN.value.trim()) CLASSIC_NEWS_STATE.guestName = gN.value.trim();
    if (gR && gR.value.trim()) CLASSIC_NEWS_STATE.guestRole = gR.value.trim();

    // Guest devices mirror Host's layout — don't show Classic News editor button on Guest
    if (isGuestView()) return;

    const openBtn = document.createElement('button');
    openBtn.id = 'classic-news-open-btn';
    openBtn.type = 'button';
    openBtn.className = 'chip';
    openBtn.textContent = '📺 Classic News फ़्रेम & टेक्स्ट ›';
    openBtn.style.cssText = `
      width: 100%; margin-top: 8px; padding: 10px 12px;
      border-radius: 10px; border: 1px solid #0284c7;
      background: #0f172a; color: #f8fafc; font-weight: 700; font-size: 13px;
      cursor: pointer; display: block; text-align: center;
    `;
    const guestBtn = document.querySelector('button[data-layout="guest"]');
    if (guestBtn && guestBtn.parentElement && guestBtn.parentElement.parentElement) {
      guestBtn.parentElement.parentElement.appendChild(openBtn);
    } else {
      document.body.appendChild(openBtn);
    }

    const page = document.createElement('div');
    page.id = 'classic-news-page';
    page.style.cssText = `
      display: none; position: fixed; inset: 0; z-index: 10000;
      background: #0b1120; color: #f8fafc; font-family: system-ui, sans-serif;
      flex-direction: column; overflow-y: auto;
    `;

    const themeButtonsHtml = THEMES.map((t) => `
      <button type="button" data-theme="${t.id}" class="cn-theme-btn" style="
        padding: 10px 8px; border-radius: 10px; border: 2px solid ${t.id === CLASSIC_NEWS_STATE.theme ? '#38bdf8' : '#334155'};
        background: ${t.color}; color: #fff; font-size: 12px; font-weight: 700; cursor: pointer;
      ">${t.label}</button>
    `).join('');

    page.innerHTML = `
      <div style="position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:#0f172a;border-bottom:1px solid #1e293b;z-index:2;">
        <button type="button" id="cn-back-btn" style="background:#1e293b;color:#fff;border:1px solid #334155;border-radius:8px;padding:6px 12px;font-weight:700;cursor:pointer;">← वापस</button>
        <strong style="font-size:15px;">Classic News Studio</strong>
        <label style="cursor:pointer;display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;">
          <input type="checkbox" id="cn-toggle" /> चालू
        </label>
      </div>

      <div style="padding:14px;display:flex;flex-direction:column;gap:14px;max-width:520px;width:100%;box-sizing:border-box;margin:0 auto;">
        <div>
          <div style="font-size:13px;color:#94a3b8;margin-bottom:8px;font-weight:700;">फ़्रेम चुनें (${THEMES.length} थीम्स):</div>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;">
            ${themeButtonsHtml}
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:13px;color:#94a3b8;font-weight:700;">लाइव टेक्स्ट बदलें:</div>
          <input id="cn-host-name" placeholder="एंकर का नाम" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:14px;" />
          <input id="cn-host-role" placeholder="एंकर का पद" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:14px;" />
          <input id="cn-guest-name" placeholder="गेस्ट का नाम" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:14px;" />
          <input id="cn-guest-role" placeholder="गेस्ट का पद" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:14px;" />
          <input id="cn-topic" placeholder="छोटा विषय (टॉपिक)" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:14px;" />
          <textarea id="cn-headline" rows="3" placeholder="मुख्य हेडलाइन" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:14px;"></textarea>
        </div>

        <button type="button" id="cn-done-btn" style="width:100%;padding:12px;border-radius:10px;border:none;background:#16a34a;color:#fff;font-weight:700;font-size:15px;cursor:pointer;">✓ सेव करें और वापस जाएँ</button>
      </div>
    `;
    document.body.appendChild(page);
    syncUIControls();

    const closePage = () => {
      page.style.display = 'none';
      openBtn.style.display = 'block';
    };
    openBtn.addEventListener('click', () => {
      syncUIControls();
      page.style.display = 'flex';
      openBtn.style.display = 'none';
    });
    document.getElementById('cn-back-btn').addEventListener('click', closePage);
    document.getElementById('cn-done-btn').addEventListener('click', closePage);

    document.getElementById('cn-toggle').addEventListener('change', (e) => {
      window.ClassicNewsLayout.setEnabled(e.target.checked);
    });

    page.querySelectorAll('.cn-theme-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.ClassicNewsLayout.setTheme(btn.getAttribute('data-theme'));
      });
    });

    [
      ['cn-host-name', 'hostName'],
      ['cn-host-role', 'hostRole'],
      ['cn-guest-name', 'guestName'],
      ['cn-guest-role', 'guestRole'],
      ['cn-topic', 'topic'],
      ['cn-headline', 'headline']
    ].forEach(([id, key]) => {
      document.getElementById(id).addEventListener('input', (e) => {
        CLASSIC_NEWS_STATE[key] = e.target.value;
        triggerRedraw();
        notifyHostChange();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectFullPageUI);
  } else {
    injectFullPageUI();
  }
})();
