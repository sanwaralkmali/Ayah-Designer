// Saved-designs gallery — Client Component embedded in /templates.
//
// Reads from lib/saved-designs/store via useSyncExternalStore so the gallery
// stays in lockstep with `saveDesign` calls happening on /verse — open
// /templates in another tab, click "حفظ" on /verse, and the gallery here
// updates as soon as the user navigates back (storage event) or refreshes.
//
// Why client-only: localStorage is browser-side; the templates page itself is
// a Server Component, but mounting this section as a client child keeps the
// rest of the gallery (the 22 baked-in presets) statically renderable.
//
// Tile design: text-only header (name + relative time) + a swatch built from
// the design's `bg` + `theme` URL params. We avoid trying to recreate the
// full panel preview — designs can include uploads (which won't survive
// reload), so a tiny abstract swatch is honest while being inviting enough
// to click. The swatch uses the same `data-bg` / `data-theme` rules as
// /templates' built-in presets.

'use client';

import Link from 'next/link';
import { useSyncExternalStore, useState } from 'react';
import {
  listSavedDesigns,
  deleteDesign,
  subscribeSavedDesigns,
  type SavedDesign,
} from '@/lib/saved-designs/store';
import { VERSE_INITIAL } from '@/lib/zustand/verse-store';

const EMPTY_LIST: ReadonlyArray<SavedDesign> = [];

function formatRelativeTime(savedAt: number): string {
  const diffMs = Date.now() - savedAt;
  const diffMin = Math.round(diffMs / (60 * 1000));
  if (diffMin < 1)   return 'الآن';
  if (diffMin < 60)  return `قبل ${diffMin} د`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24)    return `قبل ${diffH} س`;
  const diffD = Math.round(diffH / 24);
  if (diffD < 30)    return `قبل ${diffD} يوم`;
  return new Date(savedAt).toLocaleDateString('ar-EG');
}

// Pull the bg + theme out of the saved URL params, falling back to defaults.
// Used to drive the swatch's data-bg + data-theme attributes.
function swatchAttrs(urlParams: string): { bg: string; theme: string } {
  const p = new URLSearchParams(urlParams);
  return {
    bg:    p.get('bg')    ?? VERSE_INITIAL.bg,
    theme: p.get('theme') ?? VERSE_INITIAL.theme,
  };
}

export default function SavedDesignsSection() {
  const designs = useSyncExternalStore(
    subscribeSavedDesigns,
    listSavedDesigns,
    () => EMPTY_LIST,
  );

  // confirmingId: shows the inline "هل تريد الحذف؟" affordance for one tile
  // at a time. Click outside / select another tile cancels.
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  if (designs.length === 0) {
    // Don't render anything when empty — the page header already explains
    // how saving works, and an empty section reads as broken.
    return null;
  }

  return (
    <section className="mb-10">
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="font-aref text-2xl text-tulip-purple">تصاميمي المحفوظة</h2>
        <span className="text-xs text-gray-500">
          {designs.length} {designs.length === 1 ? 'تصميم' : 'تصميماً'} محفوظاً في هذا المتصفح
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {designs.map((d) => {
          const { bg, theme } = swatchAttrs(d.urlParams);
          const isConfirming = confirmingId === d.id;
          return (
            <div
              key={d.id}
              className="relative group bg-white rounded-lg shadow border border-gray-200 overflow-hidden"
            >
              <Link
                href={`/verse?${d.urlParams}`}
                className="block focus:outline-none focus:ring-2 focus:ring-tulip-blue"
              >
                <div
                  data-bg={bg}
                  data-theme={theme}
                  className="canvas-root h-24 relative overflow-hidden"
                >
                  <div className="absolute inset-x-[12%] top-1/2 -translate-y-1/2 bg-white py-1.5 px-3 rounded shadow ring-1 ring-[color:var(--accent)]">
                    <p className="text-center text-xs font-amiri text-[color:var(--primary)]">
                      ﷽
                    </p>
                  </div>
                </div>

                <div className="p-3">
                  <h3 className="font-semibold text-sm text-gray-800 truncate" title={d.name}>
                    {d.name}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">{formatRelativeTime(d.savedAt)}</p>
                </div>
              </Link>

              {/* Delete affordance — two-tap confirm pattern. The first
                  click reveals a "حذف؟" mini-modal inline; second click
                  on "نعم" actually removes. Click "لا" or anywhere else
                  to cancel. */}
              {isConfirming ? (
                <div
                  className="absolute inset-0 bg-white/95 flex items-center justify-center gap-2 p-3 backdrop-blur-sm"
                  role="alertdialog"
                  aria-label="تأكيد الحذف"
                >
                  <p className="text-sm text-gray-700">حذف هذا التصميم؟</p>
                  <button
                    type="button"
                    onClick={() => {
                      deleteDesign(d.id);
                      setConfirmingId(null);
                    }}
                    className="text-xs px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded font-semibold"
                  >
                    نعم
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingId(null)}
                    className="text-xs px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded"
                  >
                    لا
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingId(d.id)}
                  className="absolute top-1 left-1 w-6 h-6 rounded-full
                             bg-black/60 text-white text-xs leading-none
                             opacity-0 group-hover:opacity-100 focus:opacity-100
                             transition flex items-center justify-center"
                  aria-label={`حذف ${d.name}`}
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
