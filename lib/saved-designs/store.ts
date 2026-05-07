// Saved-designs store — persists user-named verse designs to localStorage.
// The same pub/sub pattern as custom-bg-registry (lib/uploads), but the
// payload survives reload because it's just URL-param strings, not blob URLs.
//
// What's saved per design:
//   • the URL-search-string produced by serializeVerse(state) at the moment
//     the user clicked "Save"
//   • a user-supplied name + an auto timestamp
//
// What's NOT saved:
//   • custom-uploaded background images (blob URLs die on reload — even
//     base64 dataURL persistence would blow past the ~5 MB localStorage
//     budget on a typical photo). When a saved design referenced an upload,
//     re-opening it falls back to the default background; designers must
//     re-attach the upload manually. The render path also drops `bg=upload-*`
//     from URL serialization (verse-url.ts), so a saved design simply has
//     no `bg` param when it was based on an upload.
//
// MAX_DESIGNS caps the list at 50 — enough to track a graduation cohort,
// small enough to keep the localStorage payload under 100 KB.

'use client';

import { generateUid } from '@/lib/uid';

const STORAGE_KEY = 'quran-tools.saved-designs.v1';
const MAX_DESIGNS = 50;

export type SavedDesign = {
  id:        string;       // 'design-' + randomUUID
  name:      string;       // user-supplied; trimmed; falls back to placeholder
  savedAt:   number;       // ms epoch
  urlParams: string;       // URLSearchParams.toString() — no leading '?'
};

const subscribers = new Set<() => void>();
let cache: SavedDesign[] | null = null;

function readFromStorage(): SavedDesign[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    // Defensive — drop entries that don't match the shape.
    return parsed.filter((entry): entry is SavedDesign =>
      typeof entry === 'object' && entry !== null
        && typeof (entry as SavedDesign).id === 'string'
        && typeof (entry as SavedDesign).name === 'string'
        && typeof (entry as SavedDesign).savedAt === 'number'
        && typeof (entry as SavedDesign).urlParams === 'string',
    );
  } catch {
    return [];
  }
}

function writeToStorage(): void {
  if (typeof window === 'undefined' || cache === null) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Quota exceeded / Safari private mode / disabled — fail silently.
    // The session-state cache still works; only persistence is lost.
  }
}

function ensureCache(): SavedDesign[] {
  if (cache === null) cache = readFromStorage();
  return cache;
}

function notify(): void {
  for (const cb of subscribers) cb();
}

export function listSavedDesigns(): ReadonlyArray<SavedDesign> {
  return ensureCache();
}

export function saveDesign(name: string, urlParams: string): SavedDesign {
  const list = ensureCache();
  const trimmed = name.trim();
  const entry: SavedDesign = {
    id:        `design-${generateUid()}`,
    name:      trimmed.length > 0 ? trimmed.slice(0, 80) : 'تصميم بدون اسم',
    savedAt:   Date.now(),
    urlParams,
  };
  // Most-recent first; trim to MAX_DESIGNS so localStorage doesn't grow.
  cache = [entry, ...list].slice(0, MAX_DESIGNS);
  writeToStorage();
  notify();
  return entry;
}

export function deleteDesign(id: string): void {
  const list = ensureCache();
  cache = list.filter((d) => d.id !== id);
  writeToStorage();
  notify();
}

export function subscribeSavedDesigns(cb: () => void): () => void {
  subscribers.add(cb);
  return () => { subscribers.delete(cb); };
}
