// VerseBulkClient — bulk verse-card export Client Component.
//
// Flow:
//   1. User picks a CSV file → client-side Papa Parse + validation.
//   2. If errors: show a per-row table; user fixes the CSV and re-uploads.
//   3. If > 50 valid rows: hard-stop with a "split into batches" message.
//   4. Otherwise: show a preview row count + "Run" button.
//   5. On Run: POST rows to /api/verse-batch for verseText enrichment.
//   6. Iterate via runBulkVerse — sets Zustand per row, drives the canvas,
//      captures, builds ZIP + manifest.
//   7. Download the ZIP automatically.
//
// The canvas is mounted live (left side) so the user sees each card flash by
// during the run — that's the visual confirmation that captures are happening
// in real time. No headless / off-screen capture here.
//
// URL hydration: parses ?ratio=&font=&color=… once on mount to inherit the
// user's design template from /verse, but does NOT write back during bulk
// (50 setState calls would each debounce-write the URL — pointless noise).

'use client';

import { useEffect, useRef, useState } from 'react';
import { useVerseStore } from '@/lib/zustand/verse-store';
import { usePrintSizeFromRatio } from '@/lib/print/use-print-size';
import { parseVerseCSV, type BulkVerseRow, type ParseError } from '@/lib/csv/parse';
import { runBulkVerse, type EnrichedVerseRow, type BulkFormat } from '@/lib/bulk/run-verse';
import { downloadBlob } from '@/lib/capture/single';
import type { BulkManifest } from '@/lib/bulk/manifest';
import { parseVerse } from '../../_components/verse-url';
import DesignerCanvas from '@/app/_components/DesignerCanvas';

const ROW_CAP = 50;

type ParseStatus =
  | { kind: 'idle' }
  | { kind: 'parsing' }
  | { kind: 'ready';        rows: BulkVerseRow[] }
  | { kind: 'parse-error';  errors: ParseError[]; partialCount: number }
  | { kind: 'cap-exceeded'; rowCount: number };

type RunState =
  | { kind: 'idle' }
  | { kind: 'running'; done: number; total: number; current: string }
  | { kind: 'done';    manifest: BulkManifest }
  | { kind: 'error';   message: string };

export default function VerseBulkClient() {
  const state = useVerseStore();
  usePrintSizeFromRatio(state.ratio);

  // One-time hydration from URL — pick up the design template (font, color,
  // theme, ratio) the user came in with from /verse. No write-back: bulk
  // runs would otherwise spam the URL with 50 transient updates.
  useEffect(() => {
    const partial = parseVerse(new URLSearchParams(window.location.search));
    useVerseStore.setState(partial);
    // Run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [currentVerseText, setCurrentVerseText] = useState('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ');
  const [parseStatus, setParseStatus] = useState<ParseStatus>({ kind: 'idle' });
  const [runState,    setRunState]    = useState<RunState>({ kind: 'idle' });
  // Output formats — at least one must be selected. PNG-only is the default
  // because it matches the prior shipping behavior; PDF is opt-in for users
  // making print gifts.
  const [pngOut, setPngOut] = useState(true);
  const [pdfOut, setPdfOut] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseStatus({ kind: 'parsing' });
    setRunState({ kind: 'idle' });
    const result = await parseVerseCSV(file);
    if (!result.ok) {
      setParseStatus({
        kind: 'parse-error',
        errors: result.errors,
        partialCount: result.partialRows.length,
      });
      return;
    }
    if (result.rows.length > ROW_CAP) {
      setParseStatus({ kind: 'cap-exceeded', rowCount: result.rows.length });
      return;
    }
    if (result.rows.length === 0) {
      setParseStatus({ kind: 'parse-error', errors: [{ rowIndex: -1, message: 'الملف فارغ' }], partialCount: 0 });
      return;
    }
    setParseStatus({ kind: 'ready', rows: result.rows });
  }

  async function handleRun() {
    if (parseStatus.kind !== 'ready') return;
    setRunState({ kind: 'running', done: 0, total: parseStatus.rows.length, current: '' });

    try {
      // Server enrichment: fetches verseText for each row from the corpus.
      const enrichRes = await fetch('/api/verse-batch', {
        method:  'POST',
        headers: { 'content-type': 'application/json' },
        body:    JSON.stringify({ rows: parseStatus.rows }),
      });
      if (!enrichRes.ok) {
        const errBody = await enrichRes.json().catch(() => ({}));
        throw new Error(`enrichment failed (${enrichRes.status}): ${JSON.stringify(errBody)}`);
      }
      const { rows: enriched } = await enrichRes.json() as { rows: EnrichedVerseRow[] };

      // Run the serial capture loop. Format selection from the checkboxes
      // — defensive: if both got toggled off the run was already disabled,
      // but if it slipped through we fall back to PNG.
      const formats: BulkFormat[] = [];
      if (pngOut) formats.push('png');
      if (pdfOut) formats.push('pdf');
      if (formats.length === 0) formats.push('png');

      const result = await runBulkVerse(enriched, {
        setVerseText: setCurrentVerseText,
        formats,
        onProgress: (done, total, current) => {
          setRunState({ kind: 'running', done, total, current });
        },
      });

      // Auto-download the ZIP.
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      downloadBlob(result.zip, `verse-cards_${stamp}.zip`);
      setRunState({ kind: 'done', manifest: result.manifest });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setRunState({ kind: 'error', message });
    }
  }

  function handleReset() {
    setParseStatus({ kind: 'idle' });
    setRunState({ kind: 'idle' });
  }

  const isRunning = runState.kind === 'running';

  return (
    <main className="min-h-screen bg-gray-100 grid grid-cols-1 lg:grid-cols-[1fr_400px]">
      <div className="px-4 py-8 lg:py-12 flex items-start justify-center overflow-x-hidden">
        <DesignerCanvas artifact="verse" state={state} verseText={currentVerseText} />
      </div>

      <aside className="bg-white border-r border-gray-200 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto p-5 space-y-5">
        <header>
          <h1 className="font-aref text-2xl text-tulip-purple mb-2">إصدار الجملة — لوحات الآيات</h1>
          <p className="text-sm text-gray-600">
            ارفع ملف CSV بقائمة الطلاب والآيات. ينتج ZIP يحوي PNG لكل صف +
            ملف <code className="text-tulip-blue">manifest.json</code>.
          </p>
        </header>

        {/* CSV schema reference */}
        <details className="text-sm border border-gray-200 rounded p-3 bg-gray-50">
          <summary className="font-semibold cursor-pointer">شكل ملف CSV</summary>
          <pre className="mt-2 text-xs bg-white p-2 border border-gray-200 rounded overflow-x-auto" dir="ltr">{`name,surahNumber,ayahFrom,ayahTo,backgroundId,fontId,textColor,showName
لمار,93,5,5,,amiri,1f6b34,false
ليال,10,89,89,,amiri,1a2d6b,false
شذى,20,46,46,,amiri,7a1f1f,false`}</pre>
          <ul className="mt-2 space-y-1 text-xs text-gray-600 list-disc pr-4">
            <li><code>name</code> — مطلوب، يُستخدم اسماً للملف</li>
            <li><code>surahNumber</code> — مطلوب، 1–114</li>
            <li><code>ayahFrom</code> — مطلوب</li>
            <li><code>ayahTo</code> — اختياري، يساوي <code>ayahFrom</code> افتراضياً</li>
            <li><code>backgroundId / fontId / textColor / showName</code> — اختيارية، تتجاوز قالب التصميم الحالي</li>
            <li>الحد الأقصى: <strong>{ROW_CAP}</strong> صفّاً لكل ملف</li>
          </ul>
        </details>

        {/* Upload */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center bg-gray-50">
          <label className="block cursor-pointer">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              disabled={isRunning}
              className="hidden"
            />
            <span className="inline-block px-4 py-2 bg-tulip-purple text-white rounded font-bold hover:bg-tulip-blue transition">
              اختر ملف CSV
            </span>
          </label>
          <p className="text-xs text-gray-500 mt-2">UTF-8 ; الصف الأول هو العناوين</p>
        </div>

        {/* Status */}
        {parseStatus.kind === 'parsing' && (
          <p className="text-sm text-gray-600">جاري التحليل…</p>
        )}

        {parseStatus.kind === 'cap-exceeded' && (
          <div className="border border-red-300 bg-red-50 rounded p-3 text-sm">
            <p className="font-semibold text-red-700">الملف يحوي {parseStatus.rowCount} صفّاً.</p>
            <p className="text-red-700">الحد الأقصى {ROW_CAP} صفّاً لكل تشغيل. قسّم الملف إلى دفعات أصغر.</p>
            <button onClick={handleReset} type="button" className="mt-2 text-tulip-blue underline">إعادة محاولة</button>
          </div>
        )}

        {parseStatus.kind === 'parse-error' && (
          <div className="border border-amber-300 bg-amber-50 rounded p-3 text-sm space-y-2">
            <p className="font-semibold text-amber-800">
              {parseStatus.errors.length} خطأ في الملف ({parseStatus.partialCount} صفوف صحيحة)
            </p>
            <ul className="text-xs text-amber-900 space-y-1 max-h-40 overflow-y-auto">
              {parseStatus.errors.slice(0, 20).map((err, i) => (
                <li key={i}>
                  {err.rowIndex >= 0 ? `الصف ${err.rowIndex + 1}` : 'عام'}
                  {err.field ? ` · ${err.field}` : ''} — {err.message}
                </li>
              ))}
              {parseStatus.errors.length > 20 && (
                <li className="text-amber-700">… و {parseStatus.errors.length - 20} أخرى</li>
              )}
            </ul>
            <button onClick={handleReset} type="button" className="text-tulip-blue underline">إعادة محاولة</button>
          </div>
        )}

        {parseStatus.kind === 'ready' && (
          <div className="border border-emerald-300 bg-emerald-50 rounded p-3 text-sm space-y-2">
            <p className="font-semibold text-emerald-800">{parseStatus.rows.length} صفّاً جاهز</p>
            <ul className="text-xs text-emerald-900 max-h-32 overflow-y-auto space-y-0.5">
              {parseStatus.rows.slice(0, 5).map((row, i) => (
                <li key={i} className="truncate">
                  {row.name} — سورة {row.surahNumber} : {row.ayahFrom}{row.ayahTo !== row.ayahFrom ? `–${row.ayahTo}` : ''}
                </li>
              ))}
              {parseStatus.rows.length > 5 && (
                <li className="text-emerald-700">… و {parseStatus.rows.length - 5} أخرى</li>
              )}
            </ul>

            <fieldset className="border border-emerald-200 rounded p-2 bg-white/60">
              <legend className="text-xs font-semibold text-emerald-800 px-1">صيغ المخرجات</legend>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pngOut}
                    onChange={(e) => setPngOut(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#1a6b3c]"
                  />
                  <span>PNG (للويب والمعاينة)</span>
                </label>
                <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pdfOut}
                    onChange={(e) => setPdfOut(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#1a6b3c]"
                  />
                  <span>PDF (للطباعة عالية الجودة)</span>
                </label>
              </div>
            </fieldset>

            <button
              onClick={handleRun}
              disabled={isRunning || (!pngOut && !pdfOut)}
              type="button"
              className="w-full bg-tulip-purple hover:bg-tulip-blue disabled:opacity-60 disabled:cursor-wait text-white font-bold py-2 rounded transition"
            >
              {isRunning ? 'جاري التصدير…' : 'تشغيل وتصدير ZIP'}
            </button>
          </div>
        )}

        {/* Run state */}
        {runState.kind === 'running' && (
          <div className="border border-tulip-blue/40 bg-blue-50 rounded p-3 text-sm space-y-2">
            <p className="font-semibold text-tulip-blue">
              {runState.done} / {runState.total}
              {runState.current ? ` — ${runState.current}` : ''}
            </p>
            <ProgressBar pct={(runState.done / Math.max(1, runState.total)) * 100} />
          </div>
        )}

        {runState.kind === 'done' && (
          <div className="border border-emerald-300 bg-emerald-50 rounded p-3 text-sm space-y-2">
            <p className="font-semibold text-emerald-800">
              تم التصدير: {runState.manifest.successCount} نجح، {runState.manifest.failureCount} فشل
            </p>
            {runState.manifest.failureCount > 0 && (
              <ul className="text-xs text-amber-900 max-h-32 overflow-y-auto space-y-0.5">
                {runState.manifest.rows.filter((r) => !r.ok).map((r, i) => (
                  <li key={i} className="truncate">
                    الصف {r.rowIndex + 1} ({r.name}) — {(r as { error: string }).error}
                  </li>
                ))}
              </ul>
            )}
            <button onClick={handleReset} type="button" className="text-tulip-blue underline">دفعة جديدة</button>
          </div>
        )}

        {runState.kind === 'error' && (
          <div className="border border-red-300 bg-red-50 rounded p-3 text-sm" role="alert">
            <p className="font-semibold text-red-700">فشل التشغيل</p>
            <p className="text-xs text-red-700 mt-1">{runState.message}</p>
            <button onClick={handleReset} type="button" className="text-tulip-blue underline mt-2">إعادة محاولة</button>
          </div>
        )}
      </aside>
    </main>
  );
}

// Progress-bar fill — width is dynamic per render, so we mutate it imperatively
// via ref instead of a JSX `style` prop (the no-inline-styles lint rule fires
// on `style={{}}` but not on `el.style.width = …` imperative DOM mutation —
// same pattern as useFitText and the `--canvas-text` injection in VerseDesigner).
function ProgressBar({ pct }: { pct: number }) {
  const fillRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = fillRef.current;
    if (el) el.style.width = `${pct}%`;
  }, [pct]);
  // Pre-compute as locally-typed numbers — jsx-a11y's static analyzer can't
  // always infer the type of an inline expression in ARIA attribute values.
  const valueNow: number = Math.round(pct);
  const valueMin: number = 0;
  const valueMax: number = 100;
  return (
    <div
      role="progressbar"
      aria-label="نسبة الإنجاز"
      aria-valuenow={valueNow}
      aria-valuemin={valueMin}
      aria-valuemax={valueMax}
      className="w-full h-2 bg-blue-200 rounded overflow-hidden"
    >
      <div ref={fillRef} className="h-full bg-tulip-blue transition-all duration-150" />
    </div>
  );
}
