/**
 * Classic News 1280x720 Layout Module (Standalone)
 * - बिना बाकी फ़ीचर बदले सीधे Canvas पर रेंडर और रिकॉर्ड करता है
 * - Host/Guest दोनों वीडियो crop (object-fit: cover) करके फ़िट होते हैं
 * - वीडियो के ऊपर पारदर्शी PNG फ़्रेम + नाम, पद, छोटा विषय और ऑटो-फ़िट हेडलाइन
 */
(function () {
  const CLASSIC_NEWS_STATE = {
    enabled: false,
    theme: 'blue', // 'blue' या 'red'
    frames: {
      blue: './assets/classic-news-blue.png',
      red: './assets/classic-news-red.png'
    },
    hostName: 'एंकर का नाम',
    hostRole: 'मुख्य संवाददाता',
    guestName: 'गेस्ट का नाम',
    guestRole: 'विशेषज्ञ',
    topic: 'ब्रेकिंग न्यूज़ • आज का मुख्य विषय',
    headline: 'यहाँ अपनी मुख्य हेडलाइन लिखें — लंबी होने पर अक्षर अपने-आप छोटे हो जाएँगे'
  };

  // दोनों PNG फ़्रेम पहले से लोड करके रखें
  const frameImages = {};
  Object.keys(CLASSIC_NEWS_STATE.frames).forEach((key) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = CLASSIC_NEWS_STATE.frames[key];
    frameImages[key] = img;
  });

  // वीडियो को बिना खींचे (crop करके) दिए गए बॉक्स में भरने का फ़ंक्शन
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

  // लंबी हेडलाइन होने पर अक्षर छोटे करने वाला फ़ंक्शन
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

  // मुख्य 1280x720 Classic News फ़्रेम ड्रॉ फ़ंक्शन (रिकॉर्डिंग कैनवास पर कॉल करें)
  window.renderClassicNewsLayout = function (ctx, hostVideoEl, guestVideoEl) {
    if (!CLASSIC_NEWS_STATE.enabled) return false;

    const fontFamily = '"Mukta", "Noto Sans Devanagari", sans-serif';
    ctx.save();
    ctx.clearRect(0, 0, 1280, 720);

    // 1. होस्ट और गेस्ट वीडियो (594x500 बॉक्स, crop करके)
    drawVideoCover(ctx, hostVideoEl, 28, 20, 594, 500);
    drawVideoCover(ctx, guestVideoEl, 658, 20, 594, 500);

    // 2. वीडियो के ऊपर 1280x720 पारदर्शी PNG फ़्रेम
    const activeFrame = frameImages[CLASSIC_NEWS_STATE.theme];
    if (activeFrame && activeFrame.complete && activeFrame.naturalWidth > 0) {
      ctx.drawImage(activeFrame, 0, 0, 1280, 720);
    }

    // 3. नाम की गहरी पट्टी (280x42, ऊपर y=436) और सफ़ेद नाम (x=56/686, y=466)
    ctx.fillStyle = CLASSIC_NEWS_STATE.theme === 'red' ? '#7f1d1d' : '#0f172a';
    ctx.fillRect(44, 436, 280, 42);
    ctx.fillRect(674, 436, 280, 42);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(CLASSIC_NEWS_STATE.hostName || '', 56, 466, 256);
    ctx.fillText(CLASSIC_NEWS_STATE.guestName || '', 686, 466, 256);

    // 4. पद की सफ़ेद पट्टी (320x32, ऊपर y=478) और काले अक्षर (y=501)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(44, 478, 320, 32);
    ctx.fillRect(674, 478, 320, 32);

    ctx.fillStyle = '#000000';
    ctx.font = `600 18px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(CLASSIC_NEWS_STATE.hostRole || '', 56, 501, 296);
    ctx.fillText(CLASSIC_NEWS_STATE.guestRole || '', 686, 501, 296);

    // 5. छोटा विषय (x=640, y=566 पर सफ़ेद, बीच में)
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(CLASSIC_NEWS_STATE.topic || '', 640, 566, 500);

    // 6. मुख्य हेडलाइन (x=640, y=652 पर काली, बीच में; लंबी हो तो ऑटो-छोटी)
    drawAutoFitText(
      ctx,
      CLASSIC_NEWS_STATE.headline || '',
      640,
      652,
      920,
      40,
      18,
      '#000000',
      fontFamily
    );

    ctx.restore();
    return true;
  };

  // बाहर से कंट्रोल करने के लिए ग्लोबल हेल्पर
  window.ClassicNewsLayout = {
    state: CLASSIC_NEWS_STATE,
    setEnabled(val) {
      CLASSIC_NEWS_STATE.enabled = Boolean(val);
    },
    setTheme(theme) {
      if (CLASSIC_NEWS_STATE.frames[theme]) CLASSIC_NEWS_STATE.theme = theme;
    },
    updateText(fields) {
      Object.assign(CLASSIC_NEWS_STATE, fields);
    }
  };

  // साइड/फ़्लोटिंग कंट्रोल पैनल (नाम, पद, विषय, हेडलाइन खुद टाइप करने के लिए)
  function injectControlPanel() {
    if (document.getElementById('classic-news-panel')) return;

    const panel = document.createElement('div');
    panel.id = 'classic-news-panel';
    panel.style.cssText = `
      position: fixed; right: 12px; bottom: 12px; z-index: 9999;
      width: 280px; background: #0f172a; color: #f8fafc;
      border: 1px solid #334155; border-radius: 12px; padding: 12px;
      font-family: system-ui, sans-serif; font-size: 13px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.45);
    `;
    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong>Classic News लेआउट</strong>
        <label style="cursor:pointer;">
          <input type="checkbox" id="cn-toggle" /> चालू
        </label>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:8px;">
        <button type="button" id="cn-theme-blue" style="flex:1;padding:5px;border-radius:6px;border:1px solid #3b82f6;background:#1e3a8a;color:#fff;">नीली थीम</button>
        <button type="button" id="cn-theme-red" style="flex:1;padding:5px;border-radius:6px;border:1px solid #ef4444;background:#7f1d1d;color:#fff;">लाल थीम</button>
      </div>
      <input id="cn-host-name" placeholder="होस्ट का नाम" value="${CLASSIC_NEWS_STATE.hostName}" style="width:100%;margin-bottom:5px;padding:6px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#fff;" />
      <input id="cn-host-role" placeholder="होस्ट का पद" value="${CLASSIC_NEWS_STATE.hostRole}" style="width:100%;margin-bottom:5px;padding:6px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#fff;" />
      <input id="cn-guest-name" placeholder="गेस्ट का नाम" value="${CLASSIC_NEWS_STATE.guestName}" style="width:100%;margin-bottom:5px;padding:6px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#fff;" />
      <input id="cn-guest-role" placeholder="गेस्ट का पद" value="${CLASSIC_NEWS_STATE.guestRole}" style="width:100%;margin-bottom:5px;padding:6px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#fff;" />
      <input id="cn-topic" placeholder="छोटा विषय" value="${CLASSIC_NEWS_STATE.topic}" style="width:100%;margin-bottom:5px;padding:6px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#fff;" />
      <textarea id="cn-headline" rows="2" placeholder="मुख्य हेडलाइन" style="width:100%;padding:6px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#fff;">${CLASSIC_NEWS_STATE.headline}</textarea>
    `;
    document.body.appendChild(panel);

    document.getElementById('cn-toggle').addEventListener('change', (e) => {
      CLASSIC_NEWS_STATE.enabled = e.target.checked;
    });
    document.getElementById('cn-theme-blue').addEventListener('click', () => {
      CLASSIC_NEWS_STATE.theme = 'blue';
    });
    document.getElementById('cn-theme-red').addEventListener('click', () => {
      CLASSIC_NEWS_STATE.theme = 'red';
    });

    const bindings = [
      ['cn-host-name', 'hostName'],
      ['cn-host-role', 'hostRole'],
      ['cn-guest-name', 'guestName'],
      ['cn-guest-role', 'guestRole'],
      ['cn-topic', 'topic'],
      ['cn-headline', 'headline']
    ];
    bindings.forEach(([id, key]) => {
      document.getElementById(id).addEventListener('input', (e) => {
        CLASSIC_NEWS_STATE[key] = e.target.value;
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectControlPanel);
  } else {
    injectControlPanel();
  }
})();
