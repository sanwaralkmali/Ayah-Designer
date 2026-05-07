// User-uploaded background dialog. Wraps a trigger; on click, opens a Radix
// Dialog containing:
//   • a click-or-drop zone that accepts image/* (≤10 MB)
//   • a thumbnail gallery of every upload registered in this session
//   • per-thumbnail delete + apply actions
//
// Picking a thumbnail (or a freshly-dropped file) calls `onSelect(uploadId)`
// with the canonical `upload-<uuid>` id, which the parent writes to state.bg.
// The dialog also closes itself on a successful pick.
//
// Why session-only? blob: URLs die on reload (the registry is module-scoped
// in-memory). We don't try to persist via IndexedDB — the share-link UX
// already drops custom uploads, so survivability across reloads would be
// asymmetric and confusing.
//
// Validation lives in this component (not the registry) because errors are
// user-facing strings: "size too big", "wrong type". The registry trusts
// whatever it's handed.

'use client';

import {
  useRef,
  useState,
  useSyncExternalStore,
  type DragEvent,
  type ReactNode,
} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import toast from 'react-hot-toast';
import { cn } from '@/lib/cn';
import {
  addUpload,
  listUploads,
  removeUpload,
  subscribeUploads,
  type UploadEntry,
} from '@/lib/uploads/custom-bg-registry';
import { analyzeImageBrightness } from '@/lib/uploads/analyze-image';
import { useVerseStore } from '@/lib/zustand/verse-store';
import { enDigitsToAr } from '@/lib/arabic-digits';

type Props = {
  /** The button that opens the dialog. Rendered via Dialog.Trigger asChild. */
  trigger:    ReactNode;
  /** Currently-selected bg id; used to highlight the matching gallery tile. */
  currentBg:  string;
  /** Called with the upload id when the user picks (or drops) one. */
  onSelect:   (uploadId: string) => void;
};

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const EMPTY_LIST: ReadonlyArray<UploadEntry> = [];

function formatSize(bytes: number): string {
  if (bytes < 1024)               return `${bytes} ب`;
  if (bytes < 1024 * 1024)        return `${(bytes / 1024).toFixed(0)} ك.ب`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
}

export default function UploadDialog({ trigger, currentBg, onSelect }: Props) {
  const [open,    setOpen]    = useState(false);
  const [error,   setError]   = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // useSyncExternalStore keeps the gallery in lockstep with the registry —
  // every addUpload / removeUpload notifies subscribers and triggers a
  // re-render here. Server snapshot returns an empty list (uploads only
  // exist after a real File event in the browser).
  const uploads = useSyncExternalStore(
    subscribeUploads,
    listUploads,
    () => EMPTY_LIST,
  );

  function handleFile(file: File): void {
    if (!file.type.startsWith('image/')) {
      setError('يُرجى اختيار صورة (JPG / PNG / WebP).');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('حجم الصورة أكبر من ١٠ ميجابايت — اختر صورة أصغر.');
      return;
    }
    setError(null);
    const entry = addUpload(file);
    onSelect(entry.id);
    setOpen(false);

    // Background-readability auto-suggestion. Sample the photo's luminance
    // and apply a sensible bgDim if (and only if) the user hasn't already
    // customized the slider — that way our auto-apply never trampling a
    // deliberate setting. Toast surfaces the change so the slider movement
    // isn't surprising.
    void analyzeImageBrightness(file).then((analysis) => {
      if (!analysis || analysis.suggestedDim === 0) return;
      const currentDim = useVerseStore.getState().bgDim;
      if (currentDim !== 0) return;
      useVerseStore.getState().set({ bgDim: analysis.suggestedDim });
      toast.success(
        `تم ضبط تعتيم الخلفية تلقائياً إلى ${enDigitsToAr(analysis.suggestedDim)}% لتحسين القراءة`,
      );
    });
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>): void {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    // Reset the input so picking the same file twice still fires `change`.
    e.target.value = '';
  }

  function onDrop(e: DragEvent<HTMLDivElement>): void {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  function onDragOver(e: DragEvent<HTMLDivElement>): void {
    e.preventDefault();
    setDragOver(true);
  }

  function onDragLeave(): void {
    setDragOver(false);
  }

  function applyExisting(id: string): void {
    onSelect(id);
    setOpen(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 animate-in fade-in-0" />
        <Dialog.Content
          dir="rtl"
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50
                     w-[min(90vw,560px)] max-h-[85vh] overflow-y-auto
                     bg-white rounded-lg shadow-2xl border border-gray-200
                     p-5 animate-in fade-in-0 zoom-in-95"
        >
          <Dialog.Title className="font-aref text-xl text-tulip-purple mb-1">
            خلفية مخصّصة
          </Dialog.Title>
          <Dialog.Description className="text-xs text-gray-500 mb-4">
            ارفع صورة من جهازك (حتى ١٠ ميجابايت). الصور تبقى في هذه الجلسة فقط
            ولن تظهر في الرابط القابل للمشاركة.
          </Dialog.Description>

          {/* Drop zone */}
          <div
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            className={cn(
              'cursor-pointer rounded-md border-2 border-dashed p-6 text-center transition',
              dragOver
                ? 'border-tulip-blue bg-blue-50/60'
                : 'border-gray-300 bg-gray-50 hover:border-gray-400',
            )}
            aria-label="منطقة إفلات الصورة"
          >
            <p className="text-sm text-gray-700 font-semibold">
              اضغط هنا أو اسحب صورة وأفلتها
            </p>
            <p className="text-xs text-gray-500 mt-1">
              JPG / PNG / WebP — الحدّ الأقصى ١٠ ميجابايت
            </p>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={onInputChange}
            className="hidden"
            aria-hidden="true"
            tabIndex={-1}
          />

          {error && (
            <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>
          )}

          {/* Gallery — only rendered when we have at least one upload */}
          {uploads.length > 0 && (
            <>
              <div className="mt-5 mb-2 flex items-baseline justify-between">
                <h4 className="font-semibold text-sm text-gray-700">
                  خلفياتي في هذه الجلسة
                </h4>
                <span className="text-xs text-gray-500">
                  {uploads.length} {uploads.length === 1 ? 'صورة' : 'صور'}
                </span>
              </div>

              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {uploads.map((u) => {
                  const selected = u.id === currentBg;
                  return (
                    <li key={u.id} className="relative group">
                      {/* Same aria-pressed lint workaround as the font-weight
                          buttons in VerseControls — split into two JSX
                          branches with hardcoded literal aria values so the
                          static analyzer can verify them. */}
                      {selected ? (
                        <button
                          type="button"
                          onClick={() => applyExisting(u.id)}
                          className="block w-full aspect-square rounded overflow-hidden ring-2 transition focus:outline-none ring-tulip-blue ring-offset-2"
                          aria-label={`استخدام ${u.filename}`}
                          aria-pressed="true"
                        >
                          <img src={u.url} alt="" className="w-full h-full object-cover" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => applyExisting(u.id)}
                          className="block w-full aspect-square rounded overflow-hidden ring-2 transition focus:outline-none ring-gray-200 hover:ring-gray-400"
                          aria-label={`استخدام ${u.filename}`}
                          aria-pressed="false"
                        >
                          <img src={u.url} alt="" className="w-full h-full object-cover" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeUpload(u.id);
                        }}
                        className="absolute top-1 left-1 w-6 h-6 rounded-full
                                   bg-black/70 text-white text-xs leading-none
                                   opacity-0 group-hover:opacity-100 focus:opacity-100
                                   transition flex items-center justify-center"
                        aria-label={`حذف ${u.filename}`}
                      >
                        ×
                      </button>

                      <p className="mt-1 text-xs text-gray-600 truncate" title={u.filename}>
                        {u.filename}
                      </p>
                      <p className="text-[10px] text-gray-400">{formatSize(u.size)}</p>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          <div className="mt-6 flex justify-start">
            <Dialog.Close asChild>
              <button
                type="button"
                className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded text-gray-700"
              >
                إغلاق
              </button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
