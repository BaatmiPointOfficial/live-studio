// Live Studio Pro - Upgrades (TURN + Auto-Reconnect + IndexedDB Crash Recovery)

// 1) STUN + TURN सर्वर सेटअप
function getStudioIceServers() {
  return [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },

    // 👇 नीचे Metered से मिला अपना iceServers वाला हिस्सा पेस्ट करें
    // (हर ऑब्जेक्ट के बीच कॉमा ',' लगाना न भूलें)
    /*
    {
      urls: "turn:...",
      username: "13f6aaaeece79486f845d061",
      credential: "MCQsWHdLDYY+v1gG"
    },
    */
  ];
}

// 2) PeerJS इनिशियलाइज़ेशन + Auto-Reconnect
let spRetryCount = 0;

function initStudioPeer(customPeerId, onStatus) {
  const notify = (msg) => {
    if (typeof onStatus === 'function') onStatus(msg);
    else console.log('[ICE]', msg);
  };

  const peer = new Peer(customPeerId, {
    debug: 1,
    config: {
      iceServers: getStudioIceServers(),
      iceTransportPolicy: 'all',
      sdpSemantics: 'unified-plan'
    }
  });

  peer.on('open', () => {
    spRetryCount = 0;
    notify('Ready (STUN/TURN Active)');
  });

  peer.on('disconnected', () => {
    notify('Reconnecting...');
    if (spRetryCount < 5) {
      const delay = Math.min(1000 * Math.pow(2, spRetryCount), 15000);
      spRetryCount++;
      setTimeout(() => {
        if (!peer.destroyed) peer.reconnect();
      }, delay);
    }
  });

  return peer;
}

// कॉल के दौरान नेटवर्क बदलने पर ICE Restart
function attachCallResilience(call, onStatus, onReconnectNeeded) {
  const pc = call && call.peerConnection;
  if (!pc) return;
  const notify = (msg) => {
    if (typeof onStatus === 'function') onStatus(msg);
    else console.log('[ICE]', msg);
  };

  pc.oniceconnectionstatechange = () => {
    const state = pc.iceConnectionState;
    notify('ICE: ' + state);

    if (state === 'disconnected') {
      setTimeout(() => {
        if (pc.iceConnectionState === 'disconnected' && typeof pc.restartIce === 'function') {
          pc.restartIce();
        }
      }, 3000);
    } else if (state === 'failed' && typeof onReconnectNeeded === 'function') {
      onReconnectNeeded();
    }
  };
}

// 3) IndexedDB क्रैश-सेफ़ रिकॉर्डिंग + बेस्ट फॉर्मेट (.mp4 प्राथमिकता)
const SP_DB_NAME = 'LiveStudioRecoveryDB';
const SP_STORE_NAME = 'chunks';

function openRecoveryDB() {
  return new Promise((resolve, reject) => {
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

async function exportAndClearSession(sessionKey, filename) {
  const db = await openRecoveryDB();
  const chunks = await new Promise((resolve, reject) => {
    const tx = db.transaction(SP_STORE_NAME, 'readonly');
    const req = tx.objectStore(SP_STORE_NAME).index('sessionKey').getAll(sessionKey);
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });

  if (!chunks.length) return false;
  const mimeType = chunks[0].mimeType || 'video/webm';
  const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
  const finalBlob = new Blob(chunks.map((c) => c.blob), { type: mimeType });

  const url = URL.createObjectURL(finalBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `live-studio-${sessionKey}.${ext}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);

  const delTx = db.transaction(SP_STORE_NAME, 'readwrite');
  const store = delTx.objectStore(SP_STORE_NAME);
  chunks.forEach((c) => store.delete(c.id));
  return true;
}

function getBestMimeType() {
  const types = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ];
  return types.find((t) => MediaRecorder.isTypeSupported(t)) || 'video/webm';
}

function startCrashSafeRecording(stream, label = '16x9') {
  const mimeType = getBestMimeType();
  const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
  const sessionKey = `${label}_${Date.now()}`;
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 3000000 // 3 Mbps HD शार्पनेस
  });

  recorder.ondataavailable = async (e) => {
    if (e.data && e.data.size > 0) {
      await saveChunkToDB(sessionKey, mimeType, e.data);
    }
  };

  recorder.onstop = async () => {
    await exportAndClearSession(sessionKey, `live-studio-${label}-${Date.now()}.${ext}`);
  };

  recorder.start(5000); // हर 5 सेकंड में IndexedDB में सेव
  return { recorder, sessionKey, ext };
}
