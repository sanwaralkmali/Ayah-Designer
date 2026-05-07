// Basic verse controls — Phase 4 turn 2 minimum viable.
// Native HTML form controls; Radix combobox/popover sliders ship in Phase 4
// turn 3 once the basic state-flow is verified end-to-end.
//
// Every control writes to useVerseStore via .set(). useURLSync (in
// VerseDesigner) catches each change and debounces the URL update.

'use client';

import { useState } from 'react';
import { useVerseStore } from '@/lib/zustand/verse-store';
import type { PanelShapeId, BgPatternId } from '@/lib/zustand/verse-store';
import type { CornerOrnamentId } from '@/data';
import { SURAHS } from '@/data';
import { PHOTO_BACKGROUNDS, SOLID_BACKGROUNDS, RATIOS, CORNER_ORNAMENTS } from '@/data/backgrounds';
import { PALETTES } from '@/data/palettes';
import { FONT_STACK } from '@/data/font-stack';
import { enDigitsToAr } from '@/lib/arabic-digits';
import { extractAyahMarkers } from '@/lib/ayah-markers';
import { getUpload, isUploadId } from '@/lib/uploads/custom-bg-registry';
import { saveDesign } from '@/lib/saved-designs/store';
import { serializeVerse } from './verse-url';
import SurahPicker from './SurahPicker';
import UploadDialog from './UploadDialog';
import { PANEL_SHAPES, ROUND_SHAPES } from './panels';

const BG_PATTERN_OPTIONS: ReadonlyArray<{ id: BgPatternId; nameAr: string }> = [
  { id: 'none',      nameAr: 'بدون نقش'   },
  { id: 'diamonds',  nameAr: 'معيّنات'    },
  { id: 'dots',      nameAr: 'نقاط'        },
  { id: 'weave',     nameAr: 'حياكة'       },
  { id: 'arabesque', nameAr: 'أرابيسك'     },
];

import {
  captureCanvas,
  downloadBlob,
  variantSuffix,
  CaptureFontError,
  type CaptureVariant,
} from '@/lib/capture/single';
import { capturePDF } from '@/lib/capture/pdf';

export default function VerseControls() {
  const s     = useVerseStore();
  const set   = useVerseStore((st) => st.set);
  const reset = useVerseStore((st) => st.reset);

  const surahMeta = SURAHS.find((x) => x.number === s.surah);
  const maxAyah   = surahMeta?.ayahs ?? 1;

  const [exportState, setExportState] = useState<
    | { kind: 'idle' }
    | { kind: 'busy'; variant: CaptureVariant }
    | { kind: 'error'; message: string }
  >({ kind: 'idle' });

  // Copy-link tracks a brief "تم النسخ" affordance after a successful copy
  // and an error fallback when the Clipboard API is unavailable (e.g.,
  // non-secure-context or older browsers).
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');

  // Save-to-gallery affordance — flashes "تم الحفظ" briefly after the user
  // confirms the prompt. The actual storage happens in lib/saved-designs/store.
  const [saveState, setSaveState] = useState<'idle' | 'saved'>('idle');

  // PDF export — optional crop marks for offset printing. Local state since
  // it's an export-time choice, not a design property worth URL-syncing.
  const [pdfCropMarks, setPdfCropMarks] = useState(false);

  async function handleCopyLink() {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      setCopyState('error');
      window.setTimeout(() => setCopyState('idle'), 2000);
      return;
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
    window.setTimeout(() => setCopyState('idle'), 2000);
  }

  function handleReset() {
    // Confirm before nuking — designs can take real time to build.
    if (typeof window !== 'undefined' && !window.confirm('هل تريد إعادة كل الإعدادات إلى القيم الافتراضية؟')) {
      return;
    }
    reset();
  }

  function handleSave() {
    if (typeof window === 'undefined') return;
    const name = window.prompt('اسم التصميم:');
    if (name === null) return;  // user cancelled
    // Serialize the LIVE store state — not window.location.search — so we
    // capture the freshest values without waiting for useURLSync's debounce.
    const params = serializeVerse(useVerseStore.getState()).toString();
    saveDesign(name, params);
    setSaveState('saved');
    window.setTimeout(() => setSaveState('idle'), 2000);
  }

  async function handleExport(variant: CaptureVariant) {
    setExportState({ kind: 'busy', variant });
    try {
      const el = document.querySelector<HTMLElement>('[data-artifact="verse"]');
      if (!el) throw new Error('Canvas root not found in DOM');

      let blob: Blob;
      let extension: 'png' | 'pdf';

      if (variant === 'pdf') {
        blob      = await capturePDF(el, { ratio: s.ratio, cropMarks: pdfCropMarks });
        extension = 'pdf';
      } else {
        const targetWidth = variant === 'print' ? 3000 : 1080;
        const transparent = variant === 'transparent';
        blob      = await captureCanvas(el, { targetWidth, transparent });
        extension = 'png';
      }

      const surahEn = SURAHS.find((x) => x.number === s.surah)?.en ?? 'verse';
      const verseSlug = s.ayahFrom === s.ayahTo
        ? String(s.ayahFrom)
        : `${s.ayahFrom}-${s.ayahTo}`;
      downloadBlob(blob, `${surahEn}_${verseSlug}${variantSuffix(variant)}.${extension}`);
      setExportState({ kind: 'idle' });
    } catch (err) {
      const message = err instanceof CaptureFontError
        ? `الخط "${err.family}" غير محمّل بالكامل — انتظر قليلاً ثم حاول مجدّداً.`
        : err instanceof Error ? err.message : String(err);
      setExportState({ kind: 'error', message });
    }
  }

  const isBusy = exportState.kind === 'busy';
  const busyVariant: CaptureVariant | null = exportState.kind === 'busy' ? exportState.variant : null;

  const copyLabel =
    copyState === 'copied' ? 'تم النسخ ✓'
    : copyState === 'error' ? 'تعذّر النسخ'
    : 'نسخ الرابط';

  return (
    <form className="space-y-5 p-4" onSubmit={(e) => e.preventDefault()}>
      {/* Top action toolbar: save / share-link / reset. Negative bottom margin
          pulls the next fieldset up so the action row reads as a header strip
          rather than a stand-alone control. */}
      <div className="flex items-center justify-end gap-3 text-xs -mb-3 pb-2 border-b border-gray-100">
        <button
          type="button"
          onClick={handleSave}
          aria-live="polite"
          className="text-emerald-700 hover:underline font-semibold"
        >
          {saveState === 'saved' ? 'تم الحفظ ✓' : 'حفظ التصميم'}
        </button>
        <span className="text-gray-300" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={handleCopyLink}
          aria-live="polite"
          className="text-tulip-blue hover:underline disabled:text-gray-400"
          disabled={copyState !== 'idle'}
        >
          {copyLabel}
        </button>
        <span className="text-gray-300" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={handleReset}
          className="text-gray-500 hover:text-red-600 hover:underline"
        >
          إعادة الضبط
        </button>
      </div>

      <fieldset className="space-y-3">
        <legend className="font-aref text-base text-tulip-purple mb-2">الآية</legend>

        {/* Mode toggle — corpus (server-fetched from Tanzil) vs manual
            (user-typed). Two-branch JSX with hardcoded aria-pressed values
            so the jsx-a11y analyzer can statically verify them. */}
        <div className="flex border border-gray-200 rounded overflow-hidden text-xs">
          {s.verseSource === 'corpus' ? (
            <>
              <button
                type="button"
                onClick={() => set({ verseSource: 'corpus' })}
                aria-pressed="true"
                className="flex-1 py-1.5 bg-tulip-purple text-white font-semibold"
              >
                من المصحف
              </button>
              <button
                type="button"
                onClick={() => set({ verseSource: 'manual' })}
                aria-pressed="false"
                className="flex-1 py-1.5 bg-white text-gray-700 hover:bg-gray-50 border-r border-gray-200"
              >
                إدخال يدوي
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => set({ verseSource: 'corpus' })}
                aria-pressed="false"
                className="flex-1 py-1.5 bg-white text-gray-700 hover:bg-gray-50"
              >
                من المصحف
              </button>
              <button
                type="button"
                onClick={() => set({ verseSource: 'manual' })}
                aria-pressed="true"
                className="flex-1 py-1.5 bg-tulip-purple text-white font-semibold border-r border-gray-200"
              >
                إدخال يدوي
              </button>
            </>
          )}
        </div>

        {s.verseSource === 'manual' && (
          <div>
            <label className="block">
              <span className="block text-sm font-semibold text-gray-700 mb-1">نصّ الآية</span>
              <textarea
                dir="rtl"
                rows={4}
                value={s.manualVerseText}
                onChange={(e) => set({ manualVerseText: e.target.value })}
                onPaste={(e) => {
                  // Capture the pasted text, strip ayah markers (﴾N﴿) via
                  // the shared extractAyahMarkers helper, then insert at
                  // the current cursor position. Preserves any text the
                  // user already typed before/after the paste point.
                  e.preventDefault();
                  const pasted = e.clipboardData.getData('text');
                  const { cleaned } = extractAyahMarkers(pasted);
                  const ta = e.currentTarget;
                  const start = ta.selectionStart ?? ta.value.length;
                  const end   = ta.selectionEnd   ?? ta.value.length;
                  const next  = ta.value.slice(0, start) + cleaned + ta.value.slice(end);
                  set({ manualVerseText: next });
                  // Restore cursor right after the inserted text.
                  requestAnimationFrame(() => {
                    if (ta.isConnected) {
                      const pos = start + cleaned.length;
                      ta.setSelectionRange(pos, pos);
                      ta.focus();
                    }
                  });
                }}
                placeholder="اكتب أو الصق نصّ الآية هنا. علامات ﴾﴿ ستُحذف عند اللصق."
                className="w-full p-2 border border-gray-300 rounded font-amiri text-base leading-loose resize-y"
                aria-label="نصّ الآية اليدوي"
              />
            </label>
            <p className="text-xs text-gray-400 mt-1">
              السورة وأرقام الآيات أدناه تُستخدم فقط لاسم السورة في معلومات الآية.
            </p>
          </div>
        )}

        <div>
          <span className="block text-sm font-semibold text-gray-700 mb-1">
            {s.verseSource === 'manual' ? 'السورة (للاسم فقط)' : 'السورة'}
          </span>
          <SurahPicker
            value={s.surah}
            onChange={(next) => {
              const nextMax = SURAHS.find((x) => x.number === next)?.ayahs ?? 1;
              set({
                surah:    next,
                ayahFrom: Math.min(s.ayahFrom, nextMax),
                ayahTo:   Math.min(s.ayahTo,   nextMax),
              });
            }}
          />
        </div>

        {s.verseSource === 'corpus' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-sm font-semibold text-gray-700 mb-1">من الآية</span>
                <input
                  type="number"
                  min={1}
                  max={maxAyah}
                  value={s.ayahFrom}
                  onChange={(e) => {
                    const next = Math.max(1, Math.min(maxAyah, Number(e.target.value) || 1));
                    set({ ayahFrom: next, ayahTo: Math.max(s.ayahTo, next) });
                  }}
                  className="w-full p-2 border border-gray-300 rounded"
                />
              </label>
              <label className="block">
                <span className="block text-sm font-semibold text-gray-700 mb-1">إلى الآية</span>
                <input
                  type="number"
                  min={s.ayahFrom}
                  max={maxAyah}
                  value={s.ayahTo}
                  onChange={(e) => {
                    const next = Math.max(s.ayahFrom, Math.min(maxAyah, Number(e.target.value) || s.ayahFrom));
                    set({ ayahTo: next });
                  }}
                  className="w-full p-2 border border-gray-300 rounded"
                />
              </label>
            </div>
            <p className="text-xs text-gray-500">الحد الأقصى: {enDigitsToAr(maxAyah)} آية</p>
          </>
        )}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-aref text-base text-tulip-purple mb-2">التصميم</legend>

        <div>
          <span className="block text-sm font-semibold text-gray-700 mb-1">الخلفية</span>
          <select
            value={isUploadId(s.bg) ? '__upload__' : s.bg}
            onChange={(e) => {
              const v = e.target.value;
              // The synthetic "__upload__" sentinel is shown when state.bg
              // is an upload-<uuid>; picking it is a no-op (the upload
              // dialog handles real changes). Any other choice clears the
              // upload by overwriting state.bg with a catalogued id.
              if (v === '__upload__') return;
              set({ bg: v });
            }}
            aria-label="الخلفية"
            className="w-full p-2 border border-gray-300 rounded"
          >
            {isUploadId(s.bg) && (
              <option value="__upload__">صورة مرفوعة…</option>
            )}
            <optgroup label="بدون صورة">
              {SOLID_BACKGROUNDS.map((b) => (
                <option key={b.id} value={b.id}>{b.nameAr}</option>
              ))}
            </optgroup>
            <optgroup label="صور">
              {PHOTO_BACKGROUNDS.map((b) => (
                <option key={b.id} value={b.id}>{b.nameAr}</option>
              ))}
            </optgroup>
          </select>

          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <UploadDialog
              currentBg={s.bg}
              onSelect={(id) => set({ bg: id })}
              trigger={
                <button
                  type="button"
                  className="text-xs px-3 py-1.5 bg-tulip-blue/10 hover:bg-tulip-blue/20 text-tulip-blue font-semibold rounded border border-tulip-blue/30 transition"
                >
                  + خلفية مخصّصة من جهازي
                </button>
              }
            />
            {isUploadId(s.bg) && (
              <span
                className="text-xs text-gray-600 truncate max-w-[160px]"
                title={getUpload(s.bg)?.filename}
              >
                {getUpload(s.bg)?.filename ?? 'صورة محذوفة'}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-gray-100">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            تحسين قراءة الخلفية
          </p>

          <div>
            <div className="flex items-baseline justify-between mb-1">
              <span className="text-sm font-semibold text-gray-700">تعتيم الخلفية</span>
              <span className="text-xs text-gray-500">{enDigitsToAr(s.bgDim)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={80}
              step={1}
              value={s.bgDim}
              onChange={(e) => set({ bgDim: Number(e.target.value) })}
              className="w-full accent-[#1a6b3c]"
              aria-label="نسبة تعتيم الخلفية"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1">
              <span className="text-sm font-semibold text-gray-700">تشويش الخلفية</span>
              <span className="text-xs text-gray-500">{enDigitsToAr(s.bgBlur)} بكسل</span>
            </div>
            <input
              type="range"
              min={0}
              max={8}
              step={1}
              value={s.bgBlur}
              onChange={(e) => set({ bgBlur: Number(e.target.value) })}
              className="w-full accent-[#1a6b3c]"
              aria-label="مقدار تشويش الخلفية"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1">
              <span className="text-sm font-semibold text-gray-700">إضاءة الخلفية</span>
              <span className="text-xs text-gray-500">{enDigitsToAr(s.bgBrightness)}%</span>
            </div>
            <input
              type="range"
              min={60}
              max={140}
              step={5}
              value={s.bgBrightness}
              onChange={(e) => set({ bgBrightness: Number(e.target.value) })}
              className="w-full accent-[#1a6b3c]"
              aria-label="نسبة إضاءة الخلفية"
            />
          </div>

          <div className="space-y-2 pt-3 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              نقش زخرفي على الخلفية
            </p>

            <label className="block">
              <span className="block text-xs font-semibold text-gray-700 mb-1">نوع النقش</span>
              <select
                value={s.bgPattern}
                onChange={(e) => set({ bgPattern: e.target.value as BgPatternId })}
                className="w-full p-2 border border-gray-300 rounded text-sm"
              >
                {BG_PATTERN_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>{p.nameAr}</option>
                ))}
              </select>
            </label>

            <div>
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-xs font-semibold text-gray-700">شدّة النقش</span>
                <span className="text-xs text-gray-500">{enDigitsToAr(s.bgPatternOpacity)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={5}
                value={s.bgPatternOpacity}
                onChange={(e) => set({ bgPatternOpacity: Number(e.target.value) })}
                disabled={s.bgPattern === 'none'}
                className="w-full accent-[#1a6b3c] disabled:opacity-50"
                aria-label="شدّة نقش الخلفية"
              />
              <p className="text-xs text-gray-400 mt-1">
                النقش يتبع لون الإطار. للحفاظ على وضوح النص، أبقِ القيمة منخفضة.
              </p>
            </div>
          </div>
        </div>

        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-1">اللوحة اللونية</span>
          <select
            value={s.theme}
            onChange={(e) => set({ theme: e.target.value as typeof s.theme })}
            className="w-full p-2 border border-gray-300 rounded"
          >
            {PALETTES.map((p) => (
              <option key={p.id} value={p.id}>{p.nameAr}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-1">الخط</span>
          <select
            value={s.font}
            onChange={(e) => set({ font: e.target.value as typeof s.font })}
            className="w-full p-2 border border-gray-300 rounded"
          >
            {FONT_STACK.map((f) => (
              <option key={f.id} value={f.id}>
                {f.family}
                {!f.quranSafe ? ' (غير مناسب لنص الآية)' : ''}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-1">لون النص</span>
          <input
            type="color"
            value={`#${s.color}`}
            onChange={(e) => set({ color: e.target.value.replace(/^#/, '') })}
            className="w-full h-10 border border-gray-300 rounded cursor-pointer"
          />
        </label>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-semibold text-gray-700">لون الإطار والزخرفة</span>
            <label className="flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={s.accentColor === null}
                onChange={(e) =>
                  set({ accentColor: e.target.checked ? null : 'd4af37' })
                }
                className="w-3.5 h-3.5 accent-[#1a6b3c]"
              />
              <span>تابع للوحة</span>
            </label>
          </div>
          <input
            type="color"
            value={`#${s.accentColor ?? 'd4af37'}`}
            onChange={(e) => set({ accentColor: e.target.value.replace(/^#/, '') })}
            disabled={s.accentColor === null}
            className="w-full h-10 border border-gray-300 rounded cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="لون الإطار والزخرفة"
          />
          <p className="text-xs text-gray-400 mt-1">
            يُطبَّق على الإطار والفواصل والزخارف الذهبية في زوايا اللوحة.
          </p>
        </div>

        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-1">نسبة اللوحة</span>
          <select
            value={s.ratio}
            onChange={(e) => set({ ratio: e.target.value as typeof s.ratio })}
            className="w-full p-2 border border-gray-300 rounded"
          >
            <optgroup label="طباعة">
              {RATIOS.filter((r) => r.kind === 'print').map((r) => (
                <option key={r.id} value={r.id}>{r.nameAr}</option>
              ))}
            </optgroup>
            <optgroup label="شبكات اجتماعية">
              {RATIOS.filter((r) => r.kind === 'social').map((r) => (
                <option key={r.id} value={r.id}>{r.nameAr}</option>
              ))}
            </optgroup>
          </select>
        </label>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-aref text-base text-tulip-purple mb-2">الإطار والزخرفة</legend>

        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-1">نمط الإطار</span>
          <select
            value={s.frame}
            onChange={(e) => set({ frame: e.target.value as PanelShapeId })}
            className="w-full p-2 border border-gray-300 rounded"
          >
            {PANEL_SHAPES.map((f) => (
              <option key={f.id} value={f.id}>{f.nameAr}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-1">زخرفة الزوايا</span>
          <select
            value={s.corner}
            onChange={(e) => set({ corner: e.target.value as CornerOrnamentId })}
            className="w-full p-2 border border-gray-300 rounded disabled:bg-gray-50 disabled:text-gray-400"
            disabled={s.frame === 'none' || ROUND_SHAPES.includes(s.frame)}
          >
            {CORNER_ORNAMENTS.map((c) => (
              <option key={c.id} value={c.id}>{c.nameAr}</option>
            ))}
          </select>
          {s.frame === 'none' && (
            <span className="block text-xs text-gray-400 mt-1">
              زخارف الزوايا تحتاج إلى إطار.
            </span>
          )}
          {ROUND_SHAPES.includes(s.frame) && (
            <span className="block text-xs text-gray-400 mt-1">
              الإطارات الدائرية ليست لها زوايا تحمل الزخارف.
            </span>
          )}
        </label>

        {/* Panel size — independent X (horizontal) + Y (vertical) margins.
            Each axis has its own slider + number-input pair. Smaller margin
            = larger panel on that axis. The hint clarifies the inverse
            relationship since "margin" reads backwards from "size". */}
        <div className="space-y-1">
          <p className="text-sm font-semibold text-gray-700">حجم اللوحة (هوامش بالمليمتر)</p>
          <p className="text-xs text-gray-400">
            كلما زاد الهامش، صغرت اللوحة. تحكَّم في العرض والارتفاع منفصلَين.
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-xs font-semibold text-gray-700">الهامش الأفقي (يسار / يمين)</span>
            <input
              type="number"
              min={0}
              max={150}
              step={1}
              value={s.panelInsetXMm}
              onChange={(e) => {
                const v = Math.max(0, Math.min(150, Number(e.target.value) || 0));
                set({ panelInsetXMm: v });
              }}
              className="w-16 p-1 text-xs text-center border border-gray-300 rounded"
              aria-label="الهامش الأفقي بالمليمتر (إدخال رقمي)"
            />
          </div>
          <input
            type="range"
            min={0}
            max={150}
            step={1}
            value={s.panelInsetXMm}
            onChange={(e) => set({ panelInsetXMm: Number(e.target.value) })}
            className="w-full accent-[#1a6b3c]"
            aria-label="الهامش الأفقي للوحة بالمليمتر"
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-xs font-semibold text-gray-700">الهامش العمودي (أعلى / أسفل)</span>
            <input
              type="number"
              min={0}
              max={150}
              step={1}
              value={s.panelInsetYMm}
              onChange={(e) => {
                const v = Math.max(0, Math.min(150, Number(e.target.value) || 0));
                set({ panelInsetYMm: v });
              }}
              className="w-16 p-1 text-xs text-center border border-gray-300 rounded"
              aria-label="الهامش العمودي بالمليمتر (إدخال رقمي)"
            />
          </div>
          <input
            type="range"
            min={0}
            max={150}
            step={1}
            value={s.panelInsetYMm}
            onChange={(e) => set({ panelInsetYMm: Number(e.target.value) })}
            className="w-full accent-[#1a6b3c]"
            aria-label="الهامش العمودي للوحة بالمليمتر"
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-sm font-semibold text-gray-700">سُمك الإطار (بكسل)</span>
            <input
              type="number"
              min={1}
              max={6}
              step={1}
              value={s.frameStrokePx}
              onChange={(e) => {
                const v = Math.max(1, Math.min(6, Number(e.target.value) || 1));
                set({ frameStrokePx: v });
              }}
              className="w-16 p-1 text-xs text-center border border-gray-300 rounded"
              aria-label="سُمك الإطار بالبكسل (إدخال رقمي)"
            />
          </div>
          <input
            type="range"
            min={1}
            max={6}
            step={1}
            value={s.frameStrokePx}
            onChange={(e) => set({ frameStrokePx: Number(e.target.value) })}
            className="w-full accent-[#1a6b3c]"
            aria-label="سُمك الإطار"
          />
          <p className="text-xs text-gray-400 mt-1">
            يُطبَّق على إطار الخرطوش واللوحة وحواف الأشكال (محراب، سحابة، مثمّن…).
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-sm font-semibold text-gray-700">حجم زخارف الزوايا</span>
            <input
              type="number"
              min={50}
              max={200}
              step={5}
              value={s.cornerScale}
              onChange={(e) => {
                const v = Math.max(50, Math.min(200, Number(e.target.value) || 100));
                set({ cornerScale: v });
              }}
              className="w-16 p-1 text-xs text-center border border-gray-300 rounded"
              aria-label="حجم زخرفة الزوايا (نسبة مئوية)"
            />
          </div>
          <input
            type="range"
            min={50}
            max={200}
            step={5}
            value={s.cornerScale}
            onChange={(e) => set({ cornerScale: Number(e.target.value) })}
            className="w-full accent-[#1a6b3c]"
            aria-label="حجم زخارف الزوايا"
          />
          <p className="text-xs text-gray-400 mt-1">
            ١٠٠٪ هو الحجم الأصلي. أكبر = ميداليات بارزة، أصغر = لمسات خفيفة.
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-sm font-semibold text-gray-700">موقع زخارف الزوايا (بكسل)</span>
            <input
              type="number"
              min={-20}
              max={20}
              step={1}
              value={s.cornerOffsetPx}
              onChange={(e) => {
                const v = Math.max(-20, Math.min(20, Number(e.target.value) || 0));
                set({ cornerOffsetPx: v });
              }}
              className="w-16 p-1 text-xs text-center border border-gray-300 rounded"
              aria-label="موقع الزخرفة بالبكسل (إدخال رقمي)"
            />
          </div>
          <input
            type="range"
            min={-20}
            max={20}
            step={1}
            value={s.cornerOffsetPx}
            onChange={(e) => set({ cornerOffsetPx: Number(e.target.value) })}
            className="w-full accent-[#1a6b3c]"
            aria-label="موقع زخارف الزوايا"
          />
          <p className="text-xs text-gray-400 mt-1">
            سالب = خارج اللوحة (افتراضي ‎-٨)، صفر = على الزاوية، موجب = داخل اللوحة.
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-sm font-semibold text-gray-700">عمق ظل اللوحة</span>
            <span className="text-xs text-gray-500">{enDigitsToAr(s.panelShadowIntensity)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={s.panelShadowIntensity}
            onChange={(e) => set({ panelShadowIntensity: Number(e.target.value) })}
            className="w-full accent-[#1a6b3c]"
            aria-label="عمق ظل اللوحة"
          />
          <p className="text-xs text-gray-400 mt-1">
            صفر = تصميم مسطّح بدون ظل، ١٠٠ = ظل عميق يرفع اللوحة عن الخلفية.
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-sm font-semibold text-gray-700">شفافية اللوحة</span>
            <span className="text-xs text-gray-500">{Math.round(s.panelOpacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.3}
            max={1}
            step={0.05}
            value={s.panelOpacity}
            onChange={(e) => set({ panelOpacity: Number(e.target.value) })}
            className="w-full accent-[#1a6b3c]"
            aria-label="شفافية خلفية اللوحة"
          />
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-aref text-base text-tulip-purple mb-2">الخط والتأثيرات</legend>

        {/* Font size + line height — always-editable number inputs, no
            "auto" checkbox. Empty (null) means auto-fit; any positive number
            takes manual control. The reset link reverts to auto. This is
            independent of the panel-inset / panel-size control above —
            changing font size doesn't resize the frame and vice-versa. */}
        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-sm font-semibold text-gray-700">حجم خط الآية (بكسل)</span>
            {s.manualFontSize !== null && (
              <button
                type="button"
                onClick={() => set({ manualFontSize: null })}
                className="text-xs text-tulip-blue hover:underline"
              >
                إعادة للتلقائي
              </button>
            )}
          </div>
          <input
            type="number"
            min={12}
            max={140}
            step={1}
            value={s.manualFontSize ?? ''}
            onChange={(e) => {
              const v = Number(e.target.value);
              set({ manualFontSize: Number.isFinite(v) && v > 0 ? v : null });
            }}
            placeholder="اتركه فارغاً للضبط التلقائي"
            className="w-full p-2 border border-gray-300 rounded"
            aria-label="حجم الخط بالبكسل"
          />
          <p className="text-xs text-gray-400 mt-1">
            مستقل عن حجم اللوحة — لن يغيّر حجم الإطار.
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-sm font-semibold text-gray-700">تباعد الأسطر</span>
            {s.manualLineHeight !== null && (
              <button
                type="button"
                onClick={() => set({ manualLineHeight: null })}
                className="text-xs text-tulip-blue hover:underline"
              >
                إعادة للتلقائي
              </button>
            )}
          </div>
          <input
            type="number"
            min={1}
            max={4}
            step={0.05}
            value={s.manualLineHeight ?? ''}
            onChange={(e) => {
              const v = Number(e.target.value);
              set({ manualLineHeight: Number.isFinite(v) && v > 0 ? v : null });
            }}
            placeholder="اتركه فارغاً للضبط التلقائي"
            className="w-full p-2 border border-gray-300 rounded"
            aria-label="نسبة تباعد الأسطر"
          />
        </div>

        <div className="space-y-3 pt-2 border-t border-gray-100">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            تأثيرات الآية
          </p>

          <div>
            <div className="flex items-baseline justify-between mb-1">
              <span className="text-sm font-semibold text-gray-700">تباعد الحروف</span>
              <span className="text-xs text-gray-500">
                {(s.verseLetterSpacing / 100).toFixed(2)} em
              </span>
            </div>
            <input
              type="range"
              min={-10}
              max={20}
              step={1}
              value={s.verseLetterSpacing}
              onChange={(e) => set({ verseLetterSpacing: Number(e.target.value) })}
              className="w-full accent-[#1a6b3c]"
              aria-label="تباعد الحروف"
            />
          </div>

          <div>
            <span className="block text-sm font-semibold text-gray-700 mb-1">سُمك الخط</span>
            <div className="grid grid-cols-4 gap-1">
              {[
                { w: 400 as const, label: 'عادي'    },
                { w: 500 as const, label: 'متوسط'   },
                { w: 600 as const, label: 'شبه ثقيل' },
                { w: 700 as const, label: 'ثقيل'   },
              ].map(({ w, label }) => {
                const active = s.verseFontWeight === w;
                // The lint analyzer (jsx-a11y/aria-proptypes) can't narrow a
                // ternary back to its literal-string union, so we render two
                // separate <button> branches with hard-coded aria-pressed
                // values. Functionally identical, statically inspectable.
                if (active) {
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => set({ verseFontWeight: w })}
                      aria-pressed="true"
                      className="text-xs py-1.5 px-1 border rounded transition bg-[#1a6b3c] text-white border-[#1a6b3c] font-semibold"
                    >
                      {label}
                    </button>
                  );
                }
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => set({ verseFontWeight: w })}
                    aria-pressed="false"
                    className="text-xs py-1.5 px-1 border rounded transition bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-sm">
            <input
              type="checkbox"
              checked={s.verseFontStyle === 'italic'}
              onChange={(e) =>
                set({ verseFontStyle: e.target.checked ? 'italic' : 'normal' })
              }
              className="w-4 h-4 accent-[#1a6b3c]"
            />
            <span>خط مائل (Italic)</span>
          </label>

          <label className="block">
            <span className="block text-sm font-semibold text-gray-700 mb-1">ظِل النص</span>
            <select
              value={s.verseTextShadow}
              onChange={(e) => set({ verseTextShadow: e.target.value as typeof s.verseTextShadow })}
              className="w-full p-2 border border-gray-300 rounded"
            >
              <option value="none">بدون ظل</option>
              <option value="soft">ناعم</option>
              <option value="crisp">حاد (للقراءة على الصور)</option>
              <option value="gold-foil">ذهب مذيّب (تأثير رقاقة)</option>
            </select>
          </label>

          <div>
            <div className="flex items-baseline justify-between mb-1">
              <span className="text-sm font-semibold text-gray-700">حدّ النص (بكسل)</span>
              <span className="text-xs text-gray-500">{enDigitsToAr(s.verseTextStrokePx)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={3}
              step={1}
              value={s.verseTextStrokePx}
              onChange={(e) => set({ verseTextStrokePx: Number(e.target.value) })}
              className="w-full accent-[#1a6b3c]"
              aria-label="سُمك حدّ النص"
            />
          </div>

          <label className="block">
            <span className="block text-sm font-semibold text-gray-700 mb-1">لون حدّ النص</span>
            <input
              type="color"
              value={`#${s.verseTextStrokeColor}`}
              onChange={(e) => set({ verseTextStrokeColor: e.target.value.replace(/^#/, '') })}
              disabled={s.verseTextStrokePx === 0}
              className="w-full h-10 border border-gray-300 rounded cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="لون حدّ النص"
            />
            <p className="text-xs text-gray-400 mt-1">
              أبيض على نص داكن، أو أسود على نص فاتح — لتحسين القراءة على الصور.
            </p>
          </label>
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="font-aref text-base text-tulip-purple mb-2">الإظهار</legend>
        {[
          { key: 'basmala',   labelAr: 'البسملة ﷽'         },
          { key: 'surahInfo', labelAr: 'اسم السورة'         },
          { key: 'dividers',  labelAr: 'الفواصل الزخرفية'   },
          { key: 'darkMode',  labelAr: 'الوضع الداكن'       },
        ].map(({ key, labelAr }) => (
          <label key={key} className="flex items-center gap-2 cursor-pointer text-sm">
            <input
              type="checkbox"
              checked={Boolean(s[key as keyof typeof s])}
              onChange={(e) => set({ [key]: e.target.checked })}
              className="w-4 h-4 accent-[#1a6b3c]"
            />
            <span>{labelAr}</span>
          </label>
        ))}

        {/* Preview-only toggle — distinct visual track from design properties.
            Sits in the same fieldset since it's a "what's visible right now"
            switch, but the gray hint reminds the user it doesn't bake into
            the captured PNG / PDF. */}
        <label className="flex items-start gap-2 cursor-pointer text-sm pt-2 border-t border-gray-100">
          <input
            type="checkbox"
            checked={s.showPrintGuides}
            onChange={(e) => set({ showPrintGuides: e.target.checked })}
            className="mt-0.5 w-4 h-4 accent-[#0891b2] flex-shrink-0"
          />
          <span>
            حدود الطباعة (للمعاينة)
            <span className="block text-xs text-gray-400 mt-0.5">
              يظهر حدّ القص والمنطقة الآمنة. لن يظهر في الملف المُصدَّر.
            </span>
          </span>
        </label>
      </fieldset>

      <fieldset className="space-y-2 pt-3 border-t border-gray-200">
        <legend className="font-aref text-base text-tulip-purple mb-2">التصدير والطباعة</legend>

        <button
          type="button"
          onClick={() => window.print()}
          className="w-full bg-tulip-purple hover:bg-tulip-blue text-white font-bold py-2 px-4 rounded transition"
        >
          طباعة
        </button>

        <div className="grid grid-cols-1 gap-2 mt-2">
          <button
            type="button"
            onClick={() => handleExport('web')}
            disabled={isBusy}
            className="bg-[#1a6b3c] hover:bg-[#145530] disabled:opacity-60 disabled:cursor-wait text-white font-bold py-2 px-3 rounded text-sm transition"
          >
            {busyVariant === 'web' ? 'جاري التصدير…' : 'تصدير ويب (١٠٨٠px)'}
          </button>
          <button
            type="button"
            onClick={() => handleExport('print')}
            disabled={isBusy}
            className="bg-[#14532d] hover:bg-[#0f3d21] disabled:opacity-60 disabled:cursor-wait text-white font-bold py-2 px-3 rounded text-sm transition"
          >
            {busyVariant === 'print' ? 'جاري التصدير…' : 'تصدير طباعة (٣٠٠٠px)'}
          </button>
          <button
            type="button"
            onClick={() => handleExport('transparent')}
            disabled={isBusy}
            className="bg-tulip-gold hover:bg-tulip-dark-gold disabled:opacity-60 disabled:cursor-wait text-gray-900 font-bold py-2 px-3 rounded text-sm transition"
          >
            {busyVariant === 'transparent' ? 'جاري التصدير…' : 'خلفية شفافة (PNG)'}
          </button>
          <button
            type="button"
            onClick={() => handleExport('pdf')}
            disabled={isBusy}
            className="bg-tulip-purple hover:bg-tulip-blue disabled:opacity-60 disabled:cursor-wait text-white font-bold py-2 px-3 rounded text-sm transition"
          >
            {busyVariant === 'pdf' ? 'جاري التصدير…' : 'تصدير PDF (للطباعة)'}
          </button>

          <label className="flex items-start gap-2 cursor-pointer text-xs text-gray-600 px-1">
            <input
              type="checkbox"
              checked={pdfCropMarks}
              onChange={(e) => setPdfCropMarks(e.target.checked)}
              className="mt-0.5 w-3.5 h-3.5 accent-[#1a6b3c] flex-shrink-0"
            />
            <span>
              أضف علامات قص للطباعة الاحترافية
              <span className="block text-gray-400 mt-0.5">
                (تكبر صفحة PDF بـ ١٠ مم على كل جانب لإفساح المجال للعلامات)
              </span>
            </span>
          </label>
        </div>

        {exportState.kind === 'error' && (
          <p className="text-xs text-red-600 mt-2" role="alert">{exportState.message}</p>
        )}
        <p className="text-xs text-gray-500 mt-1">
          عرض الويب ١٠٨٠ بكسل، عرض الطباعة ٣٠٠٠ بكسل. تأكد من اكتمال تحميل الخطوط قبل التصدير.
        </p>
      </fieldset>

      <p className="text-xs text-gray-400">
        التغييرات تنعكس على الرابط بعد ١٥٠ مللي ثانية. شارِك الرابط لمشاركة التصميم.
      </p>
    </form>
  );
}
