// Promise-wrapped IndexedDB CRUD for the custom-upload registry.
//
// We don't pull in the `idb` library — the surface here is small (open / put /
// delete / getAll / clear) and the native API is fine once you wrap each
// IDBRequest in a Promise. This file is the only place that touches the
// indexedDB global; lib/uploads/custom-bg-registry.ts consumes these helpers.
//
// Schema:
//   DB:    quran-tools-uploads
//   Store: 'uploads' (keyPath: 'id')
//   Value: { id, filename, size, uploadedAt, blob }
//
// Why store the original Blob instead of a base64 dataURL: IndexedDB has no
// per-record size limit (the per-origin quota is in the hundreds of MB to GB
// on modern browsers), and reading the blob back to construct a fresh
// URL.createObjectURL is constant-time. base64 would inflate by 33% AND need
// re-decoding on every load.
//
// @client-only — indexedDB is browser-side; calling these from a Server
// Component will throw at the openDb call.

'use client';

const DB_NAME    = 'quran-tools-uploads';
const DB_VERSION = 1;
const STORE      = 'uploads';

export type IdbUpload = {
  id:         string;
  filename:   string;
  size:       number;
  uploadedAt: number;
  blob:       Blob;
};

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('indexedDB not available'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
  return dbPromise;
}

async function withStore<T>(
  mode:    IDBTransactionMode,
  action:  (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db    = await openDb();
  const tx    = db.transaction(STORE, mode);
  const store = tx.objectStore(STORE);
  const req   = action(store);
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror   = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

export async function getAllUploadsFromIdb(): Promise<IdbUpload[]> {
  const result = await withStore('readonly', (s) => s.getAll());
  // The native getAll returns `any[]` shape — coerce defensively.
  return (result as IdbUpload[]).filter(
    (e): e is IdbUpload =>
      typeof e === 'object' && e !== null
        && typeof e.id === 'string'
        && typeof e.filename === 'string'
        && typeof e.size === 'number'
        && typeof e.uploadedAt === 'number'
        && e.blob instanceof Blob,
  );
}

export async function putUploadToIdb(entry: IdbUpload): Promise<void> {
  await withStore('readwrite', (s) => s.put(entry));
}

export async function deleteUploadFromIdb(id: string): Promise<void> {
  await withStore('readwrite', (s) => s.delete(id));
}

export async function clearUploadsFromIdb(): Promise<void> {
  await withStore('readwrite', (s) => s.clear());
}
