// Sunlit Parlor v2.4 — IndexedDB Auto-Save & Resume Engine
// Stores complete puzzle & card game states in IndexedDB (with localStorage fallback)
// so Linda can close any puzzle or app tab and pick up right where she left off.

const DB_NAME = 'SunlitParlorDB';
const DB_VERSION = 1;
const STORE_NAME = 'saves';

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

// Quietly ask the browser for persistent storage quota (prevents iOS/Safari auto-eviction)
export function requestPersistentStorage() {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().catch(() => {});
    }
  } catch {}
}

export async function saveGameState(id, data) {
  const record = { id, data, updatedAt: Date.now() };
  const db = await openDB();
  if (db) {
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return true;
    } catch {}
  }
  // Fallback to localStorage if IndexedDB is unavailable (e.g. private browsing)
  try {
    localStorage.setItem(`sp_idb_${id}`, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export async function loadGameState(id) {
  const db = await openDB();
  if (db) {
    try {
      const rec = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      if (rec && rec.data !== undefined) return rec.data;
    } catch {}
  }
  try {
    const raw = localStorage.getItem(`sp_idb_${id}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return parsed && parsed.data !== undefined ? parsed.data : parsed;
    }
  } catch {}
  return null;
}

export async function deleteGameState(id) {
  const db = await openDB();
  if (db) {
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {}
  }
  try {
    localStorage.removeItem(`sp_idb_${id}`);
  } catch {}
}

export async function listSavedGameIds() {
  const ids = new Set();
  const db = await openDB();
  if (db) {
    try {
      const keys = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAllKeys();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      keys.forEach((k) => ids.add(String(k)));
    } catch {}
  }
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('sp_idb_')) ids.add(k.slice(7));
    }
  } catch {}
  return ids;
}
