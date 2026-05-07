// Lightweight luminance sampler for uploaded photos. Runs entirely in the
// browser via an offscreen canvas — we draw the image at 64×64 (small enough
// to keep getImageData fast, large enough to average meaningfully) and run
// the standard ITU-R BT.601 luminance formula.
//
// Why: a teacher uploading a graduation-cohort photo doesn't know if it's
// 30%-dim territory or 0%-dim territory. Sampling at upload time and pushing
// a sensible default into state.bgDim removes the "why is my verse hard to
// read?" friction loop. The user can still slide manually after.
//
// Threshold table is conservative — even a fairly bright photo usually only
// needs ~30% dim to make the cartouche panel pop forward enough that the
// verse stays the focal point. Going past 50% starts to muddy the photo
// itself, which defeats the gift intent.

'use client';

export type ImageAnalysis = {
  /** 0..255 — average per-pixel luminance across the sampled image. */
  avgLuminance: number;
  /** 0..80 — recommended `state.bgDim` value based on luminance. */
  suggestedDim: number;
};

const SAMPLE_SIZE = 64;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload  = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed'));
    img.src     = src;
  });
}

function dimFromLuminance(avg: number): number {
  // Empirical thresholds tuned for "verse-on-photo with cartouche panel".
  // Dark photos → no dim (panel + cartouche bg is enough contrast).
  // Bright photos → progressively more dim so the panel reads as foreground.
  if (avg > 200) return 45;
  if (avg > 160) return 30;
  if (avg > 120) return 15;
  return 0;
}

/**
 * Analyze a user-uploaded image's brightness and return a recommended
 * `bgDim` value. Returns null if the image can't be decoded (corrupted,
 * unsupported format) — the caller should silently skip auto-apply in
 * that case rather than surface an error.
 */
export async function analyzeImageBrightness(file: File): Promise<ImageAnalysis | null> {
  if (!file.type.startsWith('image/')) return null;
  if (typeof document === 'undefined') return null;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img    = await loadImage(objectUrl);
    const canvas = document.createElement('canvas');
    canvas.width  = SAMPLE_SIZE;
    canvas.height = SAMPLE_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    const { data } = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);

    let total = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i]     ?? 0;
      const g = data[i + 1] ?? 0;
      const b = data[i + 2] ?? 0;
      // ITU-R BT.601 weights — perceptual luminance, not raw brightness.
      total += 0.299 * r + 0.587 * g + 0.114 * b;
    }
    const avgLuminance = total / (SAMPLE_SIZE * SAMPLE_SIZE);
    return { avgLuminance, suggestedDim: dimFromLuminance(avgLuminance) };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
