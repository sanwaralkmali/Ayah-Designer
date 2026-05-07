// Persistent registry of user-uploaded backgrounds. Keys are the canonical
// `state.bg` values for an upload (`upload-<uuid>`); values carry the blob:
// URL plus a tiny bit of metadata for the gallery dialog.
//
// Architecture:
//   • A module-scoped Map is the in-memory source of truth — synchronous
//     access for React renders (useSyncExternalStore demands sync snapshots).
//   • IndexedDB (lib/uploads/idb.ts) is the persistence layer — uploads
//     survive page reload and tab close. Hydration kicks off on module load
//     and notifies subscribers when complete; UI re-renders to show the
//     persisted entries.
//   • blob: URLs are recreated via URL.createObjectURL on hydration. The same
//     persisted Blob produces a fresh URL string each session, but the
//     `upload-<uuid>` id stays stable, so saved-design URL params round-trip.
//
// URL-share behavior: serializeVerse now KEEPS `bg=upload-<uuid>` so saved
// designs preserve their uploads across reload. Share-links to other users
// will silently fall back to the default bg (the recipient's IndexedDB
// doesn't have that id) — the upload-id leak is a UUID, not a privacy issue.
//
// Subscriber pattern: components that show "all uploads" (the gallery in
// UploadDialog, the bg picker badge) call subscribeUploads(cb) and rerender
// when the registry changes. Same pub/sub fires on hydration + add + remove.

'use client';

import {
  getAllUploadsFromIdb,
  putUploadToIdb,
  deleteUploadFromIdb,
  clearUploadsFromIdb,
} from './idb';
import { generateUid } from '@/lib/uid';

export type UploadEntry = {
  /** Canonical id — also the value written to state.bg. */
  id:         string;
  /** blob: URL produced by URL.createObjectURL. */
  url:        string;
  /** Original filename (best-effort — used as the gallery label). */
  filename:   string;
  /** File size in bytes — shown in the gallery for large files. */
  size:       number;
  /** ms-epoch insertion timestamp; gallery sorts most-recent-first. */
  uploadedAt: number;
};

const registry    = new Map<string, UploadEntry>();
const subscribers = new Set<() => void>();

// Cache the sorted list — useSyncExternalStore demands a referentially stable
// snapshot between mutations, otherwise React detects a "change" on every
// render and infinite-loops. We rebuild only when the registry mutates.
let cachedList: ReadonlyArray<UploadEntry> = [];
let listDirty: boolean = false;  // false because the empty initial cache is correct

// Hydration state — kicked off once per page load when listUploads /
// getUpload / addUpload / removeUpload first runs in a browser context.
let hydrationPromise: Promise<void> | null = null;

function notify(): void {
  listDirty = true;
  for (const cb of subscribers) cb();
}

/**
 * Lazily hydrate the in-memory registry from IndexedDB. Idempotent — only the
 * first call does work; subsequent calls return the same promise. Failures
 * (Safari private mode, quota exhausted, etc.) leave the registry empty and
 * keep working session-only without persistence.
 */
function ensureHydrated(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (hydrationPromise) return hydrationPromise;
  hydrationPromise = (async () => {
    try {
      const persisted = await getAllUploadsFromIdb();
      let added = 0;
      for (const entry of persisted) {
        // Skip entries that are already in the registry (would only happen
        // if hydration races with addUpload, which writes both at once).
        if (registry.has(entry.id)) continue;
        const url = URL.createObjectURL(entry.blob);
        registry.set(entry.id, {
          id:         entry.id,
          url,
          filename:   entry.filename,
          size:       entry.size,
          uploadedAt: entry.uploadedAt,
        });
        added++;
      }
      if (added > 0) notify();
    } catch {
      // IndexedDB unavailable / failed — keep working as session-only.
    }
  })();
  return hydrationPromise;
}

// Kick off hydration eagerly on module first import in a browser. The
// listUploads / getUpload paths still call ensureHydrated defensively so
// SSR-only first reads remain safe, but starting here minimizes the
// "image flashes empty before reload-from-IDB" window.
if (typeof window !== 'undefined') {
  // Don't await — just let it run in the background.
  void ensureHydrated();
}

export function isUploadId(bg: string): boolean {
  return bg.startsWith('upload-');
}

export function getUpload(id: string): UploadEntry | undefined {
  return registry.get(id);
}

export function listUploads(): ReadonlyArray<UploadEntry> {
  // Most-recent first so the gallery's primary action is "use what I just
  // dropped in" rather than scrolling through history. Rebuild only when
  // the registry has actually mutated since last call.
  if (listDirty) {
    cachedList = Array.from(registry.values()).sort((a, b) => b.uploadedAt - a.uploadedAt);
    listDirty  = false;
  }
  return cachedList;
}

/**
 * Register a user-uploaded image. Returns the entry whose `id` should be
 * written to state.bg. Callers handle MIME / size validation upstream — this
 * function trusts whatever it's handed.
 *
 * Persistence is fire-and-forget — we don't block the UI on the IDB write.
 * If IDB is unavailable, the upload still works for the current session.
 */
export function addUpload(file: File): UploadEntry {
  const id    = `upload-${generateUid()}`;
  const url   = URL.createObjectURL(file);
  const uploadedAt = Date.now();
  const entry: UploadEntry = {
    id, url,
    filename:   file.name,
    size:       file.size,
    uploadedAt,
  };
  registry.set(id, entry);
  notify();
  // Persist the original Blob (not the blob URL — that's session-scoped).
  // On hydration we'll createObjectURL afresh to make it usable again.
  void putUploadToIdb({
    id,
    filename: file.name,
    size:     file.size,
    uploadedAt,
    blob:     file,
  }).catch(() => { /* silently fail — session storage still works */ });
  return entry;
}

export function removeUpload(id: string): void {
  const entry = registry.get(id);
  if (!entry) return;
  URL.revokeObjectURL(entry.url);
  registry.delete(id);
  notify();
  void deleteUploadFromIdb(id).catch(() => { /* silent */ });
}

export function clearUploads(): void {
  for (const entry of registry.values()) URL.revokeObjectURL(entry.url);
  registry.clear();
  notify();
  void clearUploadsFromIdb().catch(() => { /* silent */ });
}

export function subscribeUploads(cb: () => void): () => void {
  subscribers.add(cb);
  return () => { subscribers.delete(cb); };
}
