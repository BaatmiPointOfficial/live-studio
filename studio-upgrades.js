// Live Studio Pro - Upgrades (TURN + Auto-Reconnect + IndexedDB Crash Recovery)

// 1) STUN + TURN सर्वर सेटअप
function getStudioIceServers() {
  return [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },

    // 👇 TURN सर्वर जोड़ने के लिए नीचे अपना Cloudflare Realtime TURN या Metered TURN कॉन्फ़िगरेशन पेस्ट करें।
    // (हर ऑब्जेक्ट के बीच कॉमा ',' लगाना न भूलें)
    /*
    // उदाहरण 1: Cloudflare Realtime TURN
    {
      urls: [
        'turn:turn.cloudflare.com:3478?transport=udp',
        'turn:turn.cloudflare.com:3478?transport=tcp',
        'turns:turn.cloudflare.com:5349?transport=tcp'
      ],
      username: '<YOUR_CLOUDFLARE_TURN_USERNAME>',
      credential: '<YOUR_CLOUDFLARE_TURN_CREDENTIAL>'
    },

    // उदाहरण 2: Metered TURN
    {
      urls: 'turn:<YOUR_METERED_HOST>:80',
      username: '<YOUR_METERED_USERNAME>',
      credential: '<YOUR_METERED_CREDENTIAL>'
    },
    */
  ];
}

// 2) PeerJS इनिशियलाइज़ेशन + Auto-Reconnect
let spRetryCount = 0;

function initStudioPeer(customPeerId, onStatus) {
  spRetryCount = 0;
  let retryTimer = null;

  const notify = (msg, level = 'info') => {
    if (typeof onStatus === 'function') onStatus(msg, level);
    else console.log('[PEER]', msg);
  };

  const opts = {
    debug: 1,
    config: {
      iceServers: getStudioIceServers(),
      iceTransportPolicy: 'all',
      sdpSemantics: 'unified-plan'
    }
  };

  const peer = customPeerId ? new Peer(customPeerId, opts) : new Peer(opts);

  peer.on('open', () => {
    spRetryCount = 0;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    notify('Ready (STUN/TURN Active)', 'ready');
  });

  peer.on('disconnected', () => {
    if (peer.destroyed) return;
    if (spRetryCount < 5) {
      const delay = Math.min(1000 * Math.pow(2, spRetryCount), 15000);
      spRetryCount++;
      notify(`Reconnecting (${spRetryCount}/5)...`, 'reconnecting');
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = setTimeout(() => {
        retryTimer = null;
        if (!peer.destroyed && peer.disconnected) {
          try { peer.reconnect(); } catch (e) {}
        }
      }, delay);
    } else {
      notify('Reconnect failed', 'failed');
    }
  });

  return peer;
}

// कॉल के दौरान नेटवर्क बदलने पर ICE Restart
function attachCallResilience(call, onStatus, onReconnectNeeded) {
  const pc = call && call.peerConnection;
  if (!pc) return;
  if (pc._spResilienceAttached) return;
  pc._spResilienceAttached = true;

  let restartTimer = null;
  let lastFailedTs = 0;

  const notify = (msg, state) => {
    if (typeof onStatus === 'function') onStatus(msg, state);
    else console.log('[ICE]', msg);
  };

  pc.oniceconnectionstatechange = () => {
    const state = pc.iceConnectionState;
    notify('ICE: ' + state, state);

    if (restartTimer && state !== 'disconnected') {
      clearTimeout(restartTimer);
      restartTimer = null;
    }

    if (state === 'disconnected') {
      if (restartTimer) clearTimeout(restartTimer);
      restartTimer = setTimeout(() => {
        restartTimer = null;
        if (pc.iceConnectionState === 'disconnected' && typeof pc.restartIce === 'function') {
          try {
            pc.restartIce();
            notify('ICE Restarting...', 'restarting');
          } catch (e) {}
        }
      }, 3000);
    } else if (state === 'failed') {
      const now = Date.now();
      if (now - lastFailedTs < 4000) return;
      lastFailedTs = now;
      if (typeof onReconnectNeeded === 'function') {
        onReconnectNeeded(pc);
      } else if (typeof pc.restartIce === 'function') {
        try { pc.restartIce(); } catch (e) {}
      }
    }
  };
}

// 3) IndexedDB क्रैश-सेफ़ रिकॉर्डिंग + बेस्ट फॉर्मेट (.mp4 प्राथमिकता)
const SP_DB_NAME = 'LiveStudioRecoveryDB';
const SP_STORE_NAME = 'chunks';

function openRecoveryDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      return reject(new Error('IndexedDB is not supported'));
    }
    const req = indexedDB.open(SP_DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(SP_STORE_NAME)) {
        const store = db.createObjectStore(SP_STORE_NAME, { keyPath: 'id', autoIncrement: true });
        store.createIndex('sessionKey', 'sessionKey', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveChunkToDB(sessionKey, mimeType, blob) {
  const db = await openRecoveryDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(SP_STORE_NAME, 'readwrite');
    tx.objectStore(SP_STORE_NAME).add({ sessionKey, mimeType, blob, ts: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getPendingRecoverySessions() {
  const db = await openRecoveryDB();
  const all = await new Promise((resolve, reject) => {
    const tx = db.transaction(SP_STORE_NAME, 'readonly');
    const req = tx.objectStore(SP_STORE_NAME).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
  return [...new Set(all.map((item) => item.sessionKey))];
}

async function getRecoverySessionDetails() {
  const db = await openRecoveryDB();
  const all = await new Promise((resolve, reject) => {
    const tx = db.transaction(SP_STORE_NAME, 'readonly');
    const req = tx.objectStore(SP_STORE_NAME).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });

  const map = new Map();
  for (const item of all) {
    const existing = map.get(item.sessionKey) || {
      sessionKey: item.sessionKey,
      mimeType: item.mimeType || 'video/webm',
      chunkCount: 0,
      totalBytes: 0,
      firstTs: item.ts || Date.now(),
      lastTs: item.ts || Date.now()
    };
    existing.chunkCount += 1;
    existing.totalBytes += item.blob ? item.blob.size : 0;
    existing.firstTs = Math.min(existing.firstTs, item.ts || existing.firstTs);
    existing.lastTs = Math.max(existing.lastTs, item.ts || existing.lastTs);
    map.set(item.sessionKey, existing);
  }
  return [...map.values()].sort((a, b) => b.lastTs - a.lastTs);
}

async function clearRecoverySession(sessionKey) {
  const db = await openRecoveryDB();
  const chunks = await new Promise((resolve, reject) => {
    const tx = db.transaction(SP_STORE_NAME, 'readonly');
    const req = tx.objectStore(SP_STORE_NAME).index('sessionKey').getAll(sessionKey);
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
  if (!chunks.length) return false;

  await new Promise((resolve, reject) => {
    const delTx = db.transaction(SP_STORE_NAME, 'readwrite');
    const store = delTx.objectStore(SP_STORE_NAME);
    chunks.forEach((c) => store.delete(c.id));
    delTx.oncomplete = () => resolve();
    delTx.onerror = () => reject(delTx.error);
  });
  return true;
}

async function exportAndClearSession(sessionKey, filename) {
  const db = await openRecoveryDB();
  const chunks = await new Promise((resolve, reject) => {
    const tx = db.transaction(SP_STORE_NAME, 'readonly');
    const req = tx.objectStore(SP_STORE_NAME).index('sessionKey').getAll(sessionKey);
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });

  if (!chunks.length) return false;
  chunks.sort((a, b) => a.id - b.id);
  const mimeType = chunks[0].mimeType || 'video/webm';
  const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
  const finalBlob = new Blob(chunks.map((c) => c.blob), { type: mimeType });

  const url = URL.createObjectURL(finalBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `live-studio-${sessionKey}.${ext}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);

  await clearRecoverySession(sessionKey);
  return true;
}

function getBestMimeType() {
  if (!window.MediaRecorder || typeof MediaRecorder.isTypeSupported !== 'function') return '';
  const types = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ];
  return types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
}

function startCrashSafeRecording(stream, label = '16x9', options = {}) {
  const mimeType = getBestMimeType();
  const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
  const sessionKey = `${label}_${Date.now()}`;
  const recOpts = {
    videoBitsPerSecond: options.videoBitsPerSecond || 3000000,
    audioBitsPerSecond: options.audioBitsPerSecond || 96000
  };
  if (mimeType) recOpts.mimeType = mimeType;

  const recorder = new MediaRecorder(stream, recOpts);
  let writeChain = Promise.resolve();
  let writeFailed = false;

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      writeChain = writeChain
        .then(() => saveChunkToDB(sessionKey, mimeType || 'video/webm', e.data))
        .catch((err) => {
          writeFailed = true;
          if (typeof options.onError === 'function') options.onError(err);
        });
    }
  };

  recorder.onstop = async () => {
    try {
      await writeChain;
      const outName = typeof options.filename === 'function'
        ? options.filename(ext)
        : (options.filename || `live-studio-${label}-${Date.now()}.${ext}`);
      const ok = await exportAndClearSession(sessionKey, outName);
      if (typeof options.onSaved === 'function') options.onSaved(ok, outName, writeFailed);
    } catch (err) {
      if (typeof options.onError === 'function') options.onError(err);
    }
  };

  // Auto-save chunks to IndexedDB every 5 seconds
  recorder.start(options.timeslice || 5000);

  // Visibility change event to detect whether the tab is hidden
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      // Try to resume tracks if the tab is visible again
      const audioTracks = stream.getAudioTracks();
      const videoTracks = stream.getVideoTracks();
      if (audioTracks.length > 0 && audioTracks[0].muted) {
        audioTracks[0].enabled = true; // Unmute audio
      }
      if (videoTracks.length > 0 && videoTracks[0].readyState === 'ended') {
        videoTracks[0].enabled = true; // Restart video
      }
    }
  });

  // Event listeners for track ending
  stream.getAudioTracks().forEach(track => {
    track.addEventListener('ended', () => {
      track.enabled = true; // Try to restart audio track
    });
  });
  stream.getVideoTracks().forEach(track => {
    track.addEventListener('ended', () => {
      track.enabled = true; // Try to restart video track
    });
  });

  // Warn user if recording was interrupted
  recorder.onpause = () => {
    const warningBanner = document.createElement('div');
    warningBanner.textContent = 'रिकॉर्डिंग रुक गई थी, जाँच लें।';
    warningBanner.style.position = 'fixed';
    warningBanner.style.top = '0';
    warningBanner.style.left = '50%';
    warningBanner.style.transform = 'translateX(-50%)';
    warningBanner.style.backgroundColor = 'red';
    warningBanner.style.color = 'white';
    warningBanner.style.padding = '10px';
    warningBanner.style.zIndex = '1000';
    document.body.appendChild(warningBanner);
    setTimeout(() => {
      warningBanner.remove();
    }, 5000); // Remove warning after 5 seconds
  };

  return { recorder, sessionKey, ext };
}