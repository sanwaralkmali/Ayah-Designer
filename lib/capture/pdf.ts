// HQ PDF capture wrapper (Phase E). Wraps the existing captureCanvas → PNG
// flow and embeds the result into a jsPDF page sized to the design's ratio.
// Mathlogame's certificate-generator uses the same toPng → addImage pattern;
// we route through captureCanvas so the A3 font gate runs once per export.
//
// Capture density:
//   • print ratios (mm-based) → captured at ~300 DPI for the page width,
//     capped at 4500 px so very large posters don't produce >50 MB PNGs.
//   • social ratios (px-based) → captured at the native pixel width, then
//     embedded into a PDF whose mm dimensions are the px-at-96-DPI
//     equivalent. (Practical for printing instagram/story dimensions, but
//     they make oversized PDFs.)
//
// Page sizing: jsPDF's `format: [w, h]` builds a page of exactly those
// dimensions in the chosen unit. We always use 'mm' + 'portrait' and pass
// raw [wMm, hMm] — the orientation flag only matters for paper-format
// presets ('a4' / 'letter'), not for explicit dimension pairs.
//
// @client-only — depends on captureCanvas (browser-only).

'use client';

import jsPDF from 'jspdf';
import { RATIOS, type RatioId, type Ratio } from '@/data/backgrounds';
import { captureCanvas } from './single';

export type CapturePDFOptions = {
  /** The ratio id from data/backgrounds — drives both capture width and PDF page size. */
  ratio: RatioId;
  /** When true, the captured PNG has no white fill (alpha=0 outside the canvas). */
  transparent?: boolean;
  /**
   * When true, pad the PDF page by CROP_MARGIN_MM on every side and draw
   * thin black L-marks at the design's four trim corners. Useful for
   * professional offset printing where the operator trims to size.
   */
  cropMarks?: boolean;
};

const CROP_MARGIN_MM = 10;  // pad each side by 10mm so the marks have room
const CROP_GAP_MM    = 3;   // distance from trim line to mark start
const CROP_LEN_MM    = 5;   // length of each L-arm

const PX_PER_MM     = 96 / 25.4;   // CSS standard: 96 DPI
const PX_PER_MM_300 = 300 / 25.4;  // Print-grade
const MAX_CAPTURE_PX = 4500;
const MIN_CAPTURE_PX = 2000;

function ratioToMm(r: Ratio): { wMm: number; hMm: number } {
  if (r.wMm !== undefined) return { wMm: r.wMm, hMm: r.hMm };
  return { wMm: r.wPx / PX_PER_MM, hMm: r.hPx / PX_PER_MM };
}

function targetCaptureWidth(r: Ratio): number {
  if (r.wMm !== undefined) {
    const px = Math.round(r.wMm * PX_PER_MM_300);
    return Math.min(MAX_CAPTURE_PX, Math.max(MIN_CAPTURE_PX, px));
  }
  return r.wPx;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Draw four L-shape crop marks at the design's trim corners. The marks sit
 * `CROP_GAP_MM` outside the trim line and extend `CROP_LEN_MM` further out —
 * standard practice for press-printed materials so the operator can align
 * the trim guillotine on the marks without nicking the design.
 */
function drawCropMarks(pdf: jsPDF, marginMm: number, designWMm: number, designHMm: number): void {
  const x1 = marginMm;
  const y1 = marginMm;
  const x2 = marginMm + designWMm;
  const y2 = marginMm + designHMm;
  const gap = CROP_GAP_MM;
  const len = CROP_LEN_MM;

  pdf.setLineWidth(0.25);
  pdf.setDrawColor(0, 0, 0);

  // Top-left
  pdf.line(x1 - gap - len, y1, x1 - gap, y1);
  pdf.line(x1, y1 - gap - len, x1, y1 - gap);
  // Top-right
  pdf.line(x2 + gap, y1, x2 + gap + len, y1);
  pdf.line(x2, y1 - gap - len, x2, y1 - gap);
  // Bottom-left
  pdf.line(x1 - gap - len, y2, x1 - gap, y2);
  pdf.line(x1, y2 + gap, x1, y2 + gap + len);
  // Bottom-right
  pdf.line(x2 + gap, y2, x2 + gap + len, y2);
  pdf.line(x2, y2 + gap, x2, y2 + gap + len);
}

/**
 * Capture an element to a PDF Blob sized to the supplied ratio. Throws
 * CaptureFontError (from captureCanvas) on a font fallback so a bad export
 * fails loudly instead of producing a Times-fallback PDF.
 */
export async function capturePDF(
  el: HTMLElement,
  opts: CapturePDFOptions,
): Promise<Blob> {
  const { ratio, transparent = false, cropMarks = false } = opts;

  const ratioMeta = RATIOS.find((r) => r.id === ratio);
  if (!ratioMeta) throw new Error(`Unknown ratio: ${ratio}`);

  const { wMm: designW, hMm: designH } = ratioToMm(ratioMeta);
  const targetWidth = targetCaptureWidth(ratioMeta);

  // captureCanvas runs the font gate AND produces the PNG. We re-use it
  // here so PDF + PNG exports share one validation path.
  const pngBlob = await captureCanvas(el, { targetWidth, transparent });
  const dataUrl = await blobToDataUrl(pngBlob);

  // When crop marks are requested, pad the page so marks sit OUTSIDE the
  // design's trim corners. The image moves to (margin, margin) inside the
  // padded page; trim corners land where the marks point.
  const margin = cropMarks ? CROP_MARGIN_MM : 0;
  const pageW  = designW + margin * 2;
  const pageH  = designH + margin * 2;

  // Always portrait + explicit dimensions. The PDF page is exactly pageW × pageH.
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit:        'mm',
    format:      [pageW, pageH],
    compress:    true,
  });
  // 'FAST' = jpeg-style quality compression on the embedded raster, plenty
  // for visually-faithful print output without ballooning the PDF.
  pdf.addImage(dataUrl, 'PNG', margin, margin, designW, designH, undefined, 'FAST');
  if (cropMarks) drawCropMarks(pdf, margin, designW, designH);
  return pdf.output('blob');
}
