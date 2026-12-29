(function () {
  const THEMES = [
    { id: 'blue', label: 'क्लासिक नीला', src: './assets/classic-news-blue.png', color: '#1e3a8a' },
    { id: 'red', label: 'क्लासिक लाल', src: './assets/classic-news-red.png', color: '#7f1d1d' },
    { id: 'gold', label: 'रॉयल गोल्ड', src: './assets/1-royal-gold.png', color: '#92400e' },
    { id: 'newsred', label: 'न्यूज़ रेड', src: './assets/2-news-red.png', color: '#991b1b' },
    { id: 'neon', label: 'नियॉन ब्लू', src: './assets/3-neon-blue.png', color: '#0e7490' },
    { id: 'white', label: 'मिनिमल व्हाइट', src: './assets/4-minimal-white.png', color: '#334155' },
    { id: 'emerald', label: 'एमराल्ड ग्रीन', src: './assets/5-emerald.png', color: '#065f46' },
    { id: 'corners', label: 'ब्लैक कॉर्नर्स', src: './assets/6-black-corners.png', color: '#18181b' },
    { id: 'navy', label: 'क्लासिक नेवी', src: './assets/7-classic-navy.png', color: '#1e3a8a' },
    { id: 'maroon', label: 'क्लासिक मैरून', src: './assets/8-classic-maroon.png', color: '#7f1d1d' }
  ];

  const CLASSIC_NEWS_STATE = {
    enabled: false,
    theme: 'blue',
    hostName: 'एंकर का नाम',
    hostRole: 'मुख्य संवाददाता',
    guestName: 'गेस्ट का नाम',
    guestRole: 'विशेषज्ञ',
    topic: 'ब्रेकिंग न्यूज़ • आज का मुख्य विषय',
    headline: 'यहाँ अपनी मुख्य हेडलाइन लिखें — लंबी होने पर अक्षर अपने-आप छोटे हो जाएँगे'
  };

  const frameImages = {};
  THEMES.forEach((t) => {
    const img = new Image();
        img.src = t.src;
    frameImages[t.id] = img;
  });

  function drawVideoCover(ctx, videoEl, dx, dy, dWidth, dHeight) {
    if (!videoEl || videoEl.readyState < 2 || !videoEl.videoWidth || !videoEl.videoHeight) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(dx, dy, dWidth, dHeight);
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
    ctx.drawImage(videoEl, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight);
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

  window.renderClassicNewsLayout = function (ctx, hostVideoEl, guestVideoEl, W, H) {
    if (new URLSearchParams(window.location.search).has('room')) {
        const tmp = hostVideoEl;
        hostVideoEl = guestVideoEl;
        guestVideoEl = tmp;
    }
    W = W || (ctx && ctx.canvas ? ctx.canvas.width : 1280);
    H = H || (ctx && ctx.canvas ? ctx.canvas.height : 720);
    if (!CLASSIC_NEWS_STATE.enabled) return false;
    const fontFamily = '"Mukta", "Noto Sans Devanagari", sans-serif';
    ctx.save();
    ctx.clearRect(0, 0, 1280, 720);

    drawVideoCover(ctx, hostVideoEl, 28, 20, 594, 500);
    drawVideoCover(ctx, guestVideoEl, 658, 20, 594, 500);

    const activeFrame = frameImages[CLASSIC_NEWS_STATE.theme];
    if (activeFrame && activeFrame.complete && activeFrame.naturalWidth > 0) {
      ctx.drawImage(activeFrame, 0, 0, W, H);
    }

    const isClassic = CLASSIC_NEWS_STATE.theme === 'blue' || (CLASSIC_NEWS_STATE.theme === 'red' || CLASSIC_NEWS_STATE.theme === 'newsred');
    ctx.fillStyle = (CLASSIC_NEWS_STATE.theme === 'red' || CLASSIC_NEWS_STATE.theme === 'newsred') ? '#7f1d1d' : '#0f172a';
    ctx.fillRect(44, 436, 280, 42);
    ctx.fillRect(674, 436, 280, 42);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(CLASSIC_NEWS_STATE.hostName || '', 56, 466, 256);
    ctx.fillText(CLASSIC_NEWS_STATE.guestName || '', 686, 466, 256);

    if (isClassic) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(44, 478, 320, 32);
      ctx.fillRect(674, 478, 320, 32);
      ctx.fillStyle = '#000000';
    } else {
      ctx.fillStyle = '#e2e8f0';
    }
    ctx.font = `600 18px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(CLASSIC_NEWS_STATE.hostRole || '', 56, 501, 296);
    ctx.fillText(CLASSIC_NEWS_STATE.guestRole || '', 686, 501, 296);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(CLASSIC_NEWS_STATE.topic || '', 640, 566, 500);

    drawAutoFitText(ctx, CLASSIC_NEWS_STATE.headline || '', 640, 652, 920, 40, 18, isClassic ? '#000000' : '#FFFFFF', fontFamily);
    ctx.restore();
    return true;
  };

  window.ClassicNewsLayout = {
    state: CLASSIC_NEWS_STATE,
    setEnabled(val) { CLASSIC_NEWS_STATE.enabled = Boolean(val); },
    setTheme(theme) { if (frameImages[theme]) CLASSIC_NEWS_STATE.theme = theme; },
    updateText(fields) { Object.assign(CLASSIC_NEWS_STATE, fields); }
  };

  function injectFullPageUI() {
    if (document.getElementById('classic-news-page')) return;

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
    if (guestBtn && guestBtn.parentElement) {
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
          <div style="font-size:13px;color:#94a3b8;margin-bottom:8px;font-weight:700;">फ़्रेम चुनें (8 थीम्स):</div>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;">
            ${themeButtonsHtml}
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:13px;color:#94a3b8;font-weight:700;">लाइव टेक्स्ट बदलें:</div>
          <input id="cn-host-name" placeholder="एंकर का नाम" value="${CLASSIC_NEWS_STATE.hostName}" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:14px;" />
          <input id="cn-host-role" placeholder="एंकर का पद" value="${CLASSIC_NEWS_STATE.hostRole}" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:14px;" />
          <input id="cn-guest-name" placeholder="गेस्ट का नाम" value="${CLASSIC_NEWS_STATE.guestName}" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:14px;" />
          <input id="cn-guest-role" placeholder="गेस्ट का पद" value="${CLASSIC_NEWS_STATE.guestRole}" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:14px;" />
          <input id="cn-topic" placeholder="छोटा विषय (टॉपिक)" value="${CLASSIC_NEWS_STATE.topic}" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:14px;" />
          <textarea id="cn-headline" rows="3" placeholder="मुख्य हेडलाइन" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;font-size:14px;">${CLASSIC_NEWS_STATE.headline}</textarea>
        </div>

        <button type="button" id="cn-done-btn" style="width:100%;padding:12px;border-radius:10px;border:none;background:#16a34a;color:#fff;font-weight:700;font-size:15px;cursor:pointer;">✓ सेव करें और वापस जाएँ</button>
      </div>
    `;
    document.body.appendChild(page);

    const closePage = () => {
      page.style.display = 'none';
      openBtn.style.display = 'block';
    };
    openBtn.addEventListener('click', () => {
      page.style.display = 'flex';
      openBtn.style.display = 'none';
    });
    document.getElementById('cn-back-btn').addEventListener('click', closePage);
    document.getElementById('cn-done-btn').addEventListener('click', closePage);

    document.getElementById('cn-toggle').addEventListener('change', (e) => {
      CLASSIC_NEWS_STATE.enabled = e.target.checked;
    });

    page.querySelectorAll('.cn-theme-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const selected = btn.getAttribute('data-theme');
        CLASSIC_NEWS_STATE.theme = selected;
        page.querySelectorAll('.cn-theme-btn').forEach((b) => {
          b.style.borderColor = b.getAttribute('data-theme') === selected ? '#38bdf8' : '#334155';
        });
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
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectFullPageUI);
  } else {
    injectFullPageUI();
  }
})();


// Reliable global toggle listener for Classic News checkbox
document.addEventListener('change', function (e) {
    const el = e.target;
    if (el && el.type === 'checkbox') {
        const label = el.closest('label');
        if (label && label.textContent && label.textContent.includes('चालू')) {
            CLASSIC_NEWS_STATE.enabled = el.checked;
        }
    }
});
