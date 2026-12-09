const DB_NAME = 'procarni_client_store';
const DB_VERSION = 1;
const STORE_NAME = 'settings';

const memoryCache = new Map<string, string>();
let hydrationPromise: Promise<void> | null = null;

function openSettingsDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet(key: string): Promise<string | null> {
  const db = await openSettingsDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(key: string, value: string): Promise<void> {
  const db = await openSettingsDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openSettingsDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Hydrates the in-memory settings cache from IndexedDB and performs
 * a one-time migration from legacy localStorage keys if present.
 */
export function hydrateClientSettings(keys: string[]): Promise<void> {
  if (hydrationPromise) return hydrationPromise;

  hydrationPromise = (async () => {
    await Promise.all(
      keys.map(async (key) => {
        const existingIdb = await idbGet(key);
        if (existingIdb !== null) {
          memoryCache.set(key, existingIdb);
          return;
        }

        if (typeof window !== 'undefined' && window.localStorage) {
          try {
            const legacy = window.localStorage.getItem(key);
            if (legacy !== null) {
              memoryCache.set(key, legacy);
              await idbSet(key, legacy);
              window.localStorage.removeItem(key);
            }
          } catch {
            // Ignore storage access errors in restricted contexts
          }
        }
      })
    );
  })();

  return hydrationPromise;
}

export function getClientSetting(key: string): string | null {
  if (memoryCache.has(key)) {
    return memoryCache.get(key) ?? null;
  }
  return null;
}

export function setClientSetting(key: string, value: string): void {
  const trimmed = value.trim();
  memoryCache.set(key, trimmed);
  void idbSet(key, trimmed);
}

export function removeClientSetting(key: string): void {
  memoryCache.delete(key);
  void idbDelete(key);
}
