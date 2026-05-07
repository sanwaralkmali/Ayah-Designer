// Single-canvas capture wrapper — uses html-to-image (Mathlogame's choice;
// see ARCHITECTURE.md §4.1 + Q2). The pipeline:
//
//   1. Wait for fonts to finish loading (`document.fonts.ready`).
//   2. Per-text-node font check using each element's actual computed font
//      shorthand [A3, locked]. Abort on miss.
//   3. Capture via toPng with the requested pixel ratio.
//   4. Return a Blob (caller handles download / upload).
//
// Why the actual computed shorthand (not the canonical family name)?
// next/font/google registers each face under a hashed family (e.g.
// `__Scheherazade_New_abc123`), so `document.fonts.check('1em "Scheherazade
// New"', text)` always returns false — a false positive. Reading the parent's
// computed `font` shorthand uses next/font's hashed alias automatically, so
// the gate flags real fallbacks (network failure, codepoint outside the
// font's unicode-range) without flagging hashed-name mismatch.
//
// @client-only — html-to-image is a browser library; calling this from a
// Server Component will throw at import time.

'use client';

import { toPng } from 'html-to-image';
import { REQUIRED_FAMILIES } from '@/data/font-stack';

export type CaptureVariant = 'web' | 'print' | 'transparent' | 'pdf';

export type CaptureOptions = {
  /**
   * Target output width in pixels. When set, pixelRatio is computed dynamically
   * as `targetWidth / el.offsetWidth` so the output is exactly `targetWidth`
   * pixels regardless of the displayed canvas size. Overrides `pixelRatio`.
   *
   * Quality note: capture renders at the displayed size first, then upscales.
   * On a wide viewport (canvas at ~900px) targeting 3000px is a 3.3× upscale,
   * which looks fine for SVG and image-cover photo backgrounds. On a narrow
   * viewport (canvas at ~320px) the upscale is ~9.4× and text becomes blocky.
   * Turn 6 lands a pre-capture canvas-resize handshake; until then, capture
   * from a desktop viewport for best results.
   */
  targetWidth?: number;

  /** Direct pixel ratio. Used when targetWidth is unset. Default: 2. */
  pixelRatio?: number;

  /** Capture without a background fill (alpha = 0 outside the canvas content). */
  transparent?: boolean;
};

export class CaptureFontError extends Error {
  readonly family: string;
  constructor(family: string, sample: string) {
    const head = sample.length > 80 ? `${sample.slice(0, 80)}…` : sample;
    super(`Capture aborted: font fallback for "${family}" on rendered text "${head}"`);
    this.name   = 'CaptureFontError';
    this.family = family;
  }
}

/**
 * Map next/font's hashed family token (e.g. `__Scheherazade_New_abc123`) back
 * to a human-readable family from FONT_STACK. Used only for error messages.
 */
function humanFontName(computedFontFamily: string): string {
  const lower = computedFontFamily.toLowerCase();
  for (const family of REQUIRED_FAMILIES) {
    const slug = family.replace(/\s+/g, '_').toLowerCase();
    if (lower.includes(family.toLowerCase()) || lower.includes(slug)) return family;
  }
  // Last-ditch: extract the first quoted family.
  const m = computedFontFamily.match(/"([^"]+)"|'([^']+)'/);
  return m?.[1] ?? m?.[2] ?? computedFontFamily;
}

/**
 * Capture an element to a PNG Blob. Throws CaptureFontError if any rendered
 * text cannot be satisfied by its computed font stack — never silently
 * captures with a system fallback (R12 + A3 invariant).
 */
export async function captureCanvas(
  el: HTMLElement,
  opts: CaptureOptions = {},
): Promise<Blob> {
  const { targetWidth, pixelRatio = 2, transparent = false } = opts;

  // 1. Make sure every webfont declared in next/font has finished loading.
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // 2. Walk every visible text node inside the captured subtree and check it
  //    against the COMPUTED font of its parent (which carries next/font's
  //    hashed alias plus the fallback chain). This catches:
  //      - a font that failed to load (network error, AdBlock, etc.)
  //      - text containing a codepoint outside the font's unicode-range
  //    …without false-failing on hashed family names.
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const text = node.textContent ?? '';
    if (!text.trim()) continue;
    const parent = node.parentElement;
    if (!parent) continue;

    const cs = getComputedStyle(parent);
    // Some browsers don't synthesize the `font` shorthand reliably — fall back
    // to a `<size> <family-list>` form that document.fonts.check accepts.
    const fontShorthand = cs.font || `${cs.fontSize} ${cs.fontFamily}`;

    let ok = false;
    try {
      ok = document.fonts.check(fontShorthand, text);
    } catch {
      try {
        ok = document.fonts.check(`${cs.fontSize} ${cs.fontFamily}`, text);
      } catch { /* treat as not-ok */ }
    }

    if (!ok) {
      throw new CaptureFontError(humanFontName(cs.fontFamily), text);
    }
  }

  // 3. Compute final pixel ratio. targetWidth wins when set.
  let finalPixelRatio = pixelRatio;
  if (targetWidth !== undefined && targetWidth > 0) {
    const naturalWidth = el.offsetWidth;
    if (naturalWidth > 0) {
      finalPixelRatio = targetWidth / naturalWidth;
    }
  }

  // 4. Capture. cacheBust=false because all assets are same-origin (R11).
  // backgroundColor is omitted (not undefined) for the transparent variant —
  // exactOptionalPropertyTypes rejects `string | undefined` against the
  // library's `string` declaration.
  //
  // The filter excludes any node tagged `data-no-capture="true"` — used by
  // the print-preview guide overlay (Polish 17-20) so trim guides don't
  // bake into the exported image.
  const captureOpts: Parameters<typeof toPng>[1] = {
    pixelRatio: finalPixelRatio,
    cacheBust:  false,
    filter:     (node) => {
      // html-to-image's filter receives DOM nodes including text nodes;
      // only Elements have getAttribute. Text nodes always pass.
      if (node instanceof Element && node.getAttribute('data-no-capture') === 'true') {
        return false;
      }
      return true;
    },
  };
  if (!transparent) captureOpts.backgroundColor = '#ffffff';
  const dataUri = await toPng(el, captureOpts);

  // 5. data: URI → Blob via fetch.
  const res = await fetch(dataUri);
  return res.blob();
}

/**
 * Trigger a browser-side file download for a Blob. The created object URL
 * is revoked immediately after the click — no leaks.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Append a variant-specific suffix to a base filename. Matches the legacy
 * verse.html naming (verse.html:1410-1412 — `_web` / `_print` / `_transparent`).
 */
export function variantSuffix(v: CaptureVariant): string {
  switch (v) {
    case 'web':         return '_web';
    case 'print':       return '_print';
    case 'transparent': return '_transparent';
    case 'pdf':         return '_print';   // PDFs are the print artifact
  }
}
