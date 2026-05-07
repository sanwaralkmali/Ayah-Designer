// Serial bulk runner for verse cards.
// Concurrency: 1 (locked in ARCHITECTURE.md §5.1) — the canvas DOM is shared,
// parallel iteration would race on Zustand setState and produce mixed outputs.
//
// Per-row pipeline:
//   1. Set Zustand state (surah, ayahFrom, ayahTo, dedicatee, optional bg/font/color)
//   2. Push verseText to the parent's local state (drives the canvas's verseText prop)
//   3. Await rAF × 2 — first frame for layout reflow, second for paint to settle
//   4. captureCanvas() — runs the A3 per-codepoint font gate, returns PNG Blob
//   5. zip.file(filename, blob) + manifest entry
//
// Errors per row are caught; failed rows go into the manifest as `ok: false`
// and don't abort the run. The teacher gets a ZIP with whatever succeeded
// plus a manifest documenting every failure.

'use client';

import JSZip from 'jszip';
import { useVerseStore, type VerseState } from '@/lib/zustand/verse-store';
import { captureCanvas, CaptureFontError } from '@/lib/capture/single';
import { capturePDF } from '@/lib/capture/pdf';
import { slugify } from './slug';
import { buildManifest, type BulkManifest, type BulkManifestRow } from './manifest';
import type { BulkVerseRow } from '@/lib/csv/parse';

export type EnrichedVerseRow = BulkVerseRow & {
  verseText: string;       // server-fetched from corpus (R5: never hand-typed)
};

export type BulkFormat = 'png' | 'pdf';

export type BulkRunOptions = {
  /** Set the verseText prop on the canvas — wired from the parent's local state. */
  setVerseText: (text: string) => void;
  /** Per-row progress callback. */
  onProgress?: (done: number, total: number, currentName: string) => void;
  /**
   * Output formats per row. Defaults to ['png'] for backward compatibility.
   * Pass ['pdf'] to skip PNG, or ['png', 'pdf'] for both. PDF capture reuses
   * the same DOM frame as PNG (the canvas state doesn't change between
   * the two captures), so it adds at most one capture's worth of latency.
   */
  formats?: ReadonlyArray<BulkFormat>;
};

export type BulkRunResult = {
  zip:      Blob;
  manifest: BulkManifest;
};

const APP_VERSION = '0.1.0';

// Shared helper — converts capture-time exceptions into the short strings
// stored in the manifest. CaptureFontError surfaces the family name (rather
// than the full "Capture aborted: font fallback for ..." sentence) so the
// teacher's eye lands on the offending font.
function describeCaptureError(err: unknown): string {
  if (err instanceof CaptureFontError) return `font fallback for "${err.family}"`;
  if (err instanceof Error)            return err.message;
  return String(err);
}

/**
 * Run the bulk verse export. Mutates Zustand once per row, drives the canvas,
 * captures into a JSZip, attaches manifest.json. Returns the ZIP blob + the
 * manifest. Does NOT trigger the download — caller decides when to hand off
 * to downloadBlob().
 */
export async function runBulkVerse(
  rows: ReadonlyArray<EnrichedVerseRow>,
  options: BulkRunOptions,
): Promise<BulkRunResult> {
  const zip = new JSZip();
  const manifestRows: BulkManifestRow[] = [];
  const formats = options.formats ?? ['png'];
  const wantPng = formats.includes('png');
  const wantPdf = formats.includes('pdf');

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row) continue;

    // 1. Apply this row's design overrides on top of the current Zustand baseline.
    const partial: Partial<VerseState> = {
      surah:     row.surahNumber,
      ayahFrom:  row.ayahFrom,
      ayahTo:    row.ayahTo,
      dedicatee: row.name,
    };
    if (row.backgroundId !== undefined) partial.bg       = row.backgroundId;
    if (row.fontId       !== undefined) partial.font     = row.fontId;
    if (row.textColor    !== undefined) partial.color    = row.textColor;
    if (row.showName     !== undefined) partial.showName = row.showName;
    useVerseStore.setState(partial);

    // 2. Drive the canvas's verseText prop (server-fetched, R5).
    options.setVerseText(row.verseText);

    options.onProgress?.(i, rows.length, row.name);

    // 3. Wait for paint. Two rAFs: first for layout + auto-fit useLayoutEffect,
    //    second for the paint that follows to settle. Without the second rAF,
    //    captureCanvas occasionally grabs a stale layout where the auto-fit
    //    hook has fired but the browser hasn't repainted yet.
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));

    // 4. Capture. The A3 font gate inside captureCanvas catches missing
    //    glyphs; CaptureFontError surfaces as a per-row failure rather than
    //    aborting the whole run.
    //
    //    PNG and PDF capture independently with their own try/catch — if PDF
    //    fails on row N (rare; usually a font/glyph edge case), the PNG that
    //    already landed in the ZIP isn't discarded. The manifest's
    //    `partialError` field carries the PDF failure message so the teacher
    //    can spot it without re-reading the console.

    const slug      = slugify(row.name);
    const filename  = `${slug}.png`;

    let pngOk = false;
    let pdfOk = false;
    let pngError: string | undefined;
    let pdfError: string | undefined;
    let filenamePdf: string | undefined;

    const el = document.querySelector<HTMLElement>('[data-artifact="verse"]');
    if (!el) {
      // Hard fail — DOM-level — applies to both formats.
      const message = 'Canvas element not found';
      pngError = wantPng ? message : undefined;
      pdfError = wantPdf ? message : undefined;
    } else if (!wantPng && !wantPdf) {
      // Defensive: neither format selected. Run config error, not a per-row
      // capture error, but we still surface it as a row failure rather than
      // silently producing an empty manifest entry.
      pngError = 'no output format requested';
    } else {
      if (wantPng) {
        try {
          const pngBlob = await captureCanvas(el, { targetWidth: 1080 });
          zip.file(filename, pngBlob);
          pngOk = true;
        } catch (err) {
          pngError = describeCaptureError(err);
        }
      }
      if (wantPdf) {
        try {
          const pdfBlob = await capturePDF(el, { ratio: useVerseStore.getState().ratio });
          filenamePdf = `${slug}.pdf`;
          zip.file(filenamePdf, pdfBlob);
          pdfOk = true;
        } catch (err) {
          pdfError = describeCaptureError(err);
        }
      }
    }

    if (pngOk || pdfOk) {
      // At least one format succeeded → manifest row is ok:true. Surface
      // the failed format's error in partialError so the teacher sees it.
      const manifestRow: BulkManifestRow = {
        ok:       true,
        rowIndex: i,
        name:     row.name,
        filename: pngOk ? filename : (filenamePdf ?? filename),
        citation: {
          surah:    row.surahNumber,
          ayahFrom: row.ayahFrom,
          ayahTo:   row.ayahTo,
        },
      };
      if (filenamePdf) manifestRow.filenamePdf = filenamePdf;
      const failures = [
        wantPng && !pngOk ? `PNG: ${pngError}` : null,
        wantPdf && !pdfOk ? `PDF: ${pdfError}` : null,
      ].filter((s): s is string => s !== null);
      if (failures.length > 0) manifestRow.partialError = failures.join(' · ');
      manifestRows.push(manifestRow);
    } else {
      // Both requested formats failed (or DOM not found). ok:false with the
      // combined error.
      const combined = [pngError, pdfError].filter(Boolean).join(' · ') || 'unknown error';
      manifestRows.push({
        ok:       false,
        rowIndex: i,
        name:     row.name,
        error:    combined,
      });
    }
  }

  // Final progress tick — total/total signals "complete" to the UI.
  options.onProgress?.(rows.length, rows.length, '');

  const manifest = buildManifest(manifestRows, 'verse', APP_VERSION);
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));

  const blob = await zip.generateAsync({ type: 'blob' });
  return { zip: blob, manifest };
}
