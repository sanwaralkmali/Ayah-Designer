// /templates — Server Component. Static gallery of the 14 baked-in presets
// from data/presets.ts. Each tile previews the preset's bg + theme + frame
// and links to /verse with the preset's URL params already applied.
//
// Replaces the original Phase-3 placeholder. With Supabase removed (user
// breakpoint), this is the canonical "templates" surface — no user-saved
// templates, no auth, just the curated set rendered as click-to-apply tiles.
//
// Server Component because the data is fully static and the page is just
// rendering. No state, no effects, no DB access. Cacheable forever.

import Link from 'next/link';
import { PRESETS, type Preset } from '@/data/presets';
import { FONT_STACK } from '@/data/font-stack';
import { PALETTES } from '@/data/palettes';
import { RATIOS, SOLID_BACKGROUNDS, PHOTO_BACKGROUNDS } from '@/data/backgrounds';
import { VERSE_INITIAL } from '@/lib/zustand/verse-store';
import SavedDesignsSection from './_components/SavedDesignsSection';

// Build a /verse URL that omits values matching VERSE_INITIAL — the URL
// schema's "default-omitting" convention (see verse-url.ts). Applying a
// preset effectively means "reset to defaults, then apply these overrides".
//
// The optional Phase-C/E fields (verseTextShadow / verseFontWeight /
// accentColor / bgDim) are only encoded when the preset declares them.
// Their URL keys mirror verse-url.ts's serializer.
function buildPresetUrl(preset: Preset): string {
  const p = new URLSearchParams();
  if (preset.bg     !== VERSE_INITIAL.bg)     p.set('bg',     preset.bg);
  if (preset.font   !== VERSE_INITIAL.font)   p.set('font',   preset.font);
  if (preset.theme  !== VERSE_INITIAL.theme)  p.set('theme',  preset.theme);
  if (preset.ratio  !== VERSE_INITIAL.ratio)  p.set('ratio',  preset.ratio);
  if (preset.frame  !== VERSE_INITIAL.frame)  p.set('frame',  preset.frame);
  if (preset.corner !== VERSE_INITIAL.corner) p.set('corner', preset.corner);

  if (preset.verseTextShadow !== undefined && preset.verseTextShadow !== VERSE_INITIAL.verseTextShadow) {
    p.set('ts', preset.verseTextShadow);
  }
  if (preset.verseFontWeight !== undefined && preset.verseFontWeight !== VERSE_INITIAL.verseFontWeight) {
    p.set('fw', String(preset.verseFontWeight));
  }
  if (preset.accentColor !== undefined) {
    p.set('accent', preset.accentColor);
  }
  if (preset.bgDim !== undefined && preset.bgDim !== VERSE_INITIAL.bgDim) {
    p.set('dim', String(preset.bgDim));
  }

  const qs = p.toString();
  return qs ? `/verse?${qs}` : '/verse';
}

function fontDisplay(id: string): string {
  return FONT_STACK.find((f) => f.id === id)?.family ?? id;
}
function themeDisplay(id: string): string {
  return PALETTES.find((p) => p.id === id)?.nameAr ?? id;
}
function ratioDisplay(id: string): string {
  return RATIOS.find((r) => r.id === id)?.nameAr ?? id;
}
function bgDisplay(id: string): string {
  const solid = SOLID_BACKGROUNDS.find((b) => b.id === id);
  if (solid) return solid.nameAr;
  const photo = PHOTO_BACKGROUNDS.find((b) => b.id === id);
  if (photo) return photo.nameAr;
  return id;
}

export default function TemplatesPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-12 sm:py-16">
      <div className="max-w-6xl mx-auto">
        <header className="mb-10 text-center">
          <h1 className="font-aref text-4xl text-tulip-purple mb-3">القوالب الجاهزة</h1>
          <p className="text-gray-600 max-w-xl mx-auto">
            اختر قالباً جاهزاً لبدء تصميم لوحة آية. كل قالب يحدّد الخلفية والخط
            واللوحة اللونية والإطار — يمكنك بعد ذلك اختيار السورة والآيات وتخصيص
            التصميم.
          </p>
          <div className="mt-4 flex items-center justify-center gap-3 text-sm">
            <Link href="/" className="text-tulip-blue underline">العودة للرئيسية</Link>
            <span className="text-gray-300">·</span>
            <Link href="/verse" className="text-tulip-blue underline">ابدأ من الصفر</Link>
          </div>
        </header>

        {/* User-saved designs render above the curated set when present;
            the section is a no-op (returns null) when localStorage is empty,
            so first-time visitors see only "القوالب الجاهزة" below. */}
        <SavedDesignsSection />

        <h2 className="font-aref text-2xl text-tulip-purple mb-4">القوالب الجاهزة</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PRESETS.map((preset) => (
            <Link
              key={preset.id}
              href={buildPresetUrl(preset)}
              className="group block bg-white rounded-lg shadow hover:shadow-lg transition border border-gray-200 overflow-hidden focus:outline-none focus:ring-2 focus:ring-tulip-blue"
            >
              {/* Preview swatch — uses the same data-bg / data-theme attributes
                  as the live canvas, so the swatch shows the actual background
                  + theme palette via globals.css's per-data-* rules. */}
              <div
                data-bg={preset.bg}
                data-theme={preset.theme}
                className="canvas-root h-32 relative overflow-hidden"
              >
                <div className="absolute inset-x-[12%] top-1/2 -translate-y-1/2 bg-white py-2 px-3 rounded shadow ring-1 ring-[color:var(--accent)]">
                  <p className="text-center text-xs font-amiri text-[color:var(--primary)]">
                    ﷽
                  </p>
                </div>
              </div>

              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-aref text-lg text-tulip-purple group-hover:text-tulip-blue transition">
                      {preset.nameAr}
                    </h3>
                    <p className="text-xs text-gray-500">{preset.nameEn}</p>
                  </div>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    className="w-5 h-5 text-gray-300 group-hover:text-tulip-blue transition flex-shrink-0 mt-1 -scale-x-100"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7-7 7M3 12h18" />
                  </svg>
                </div>

                <dl className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs text-gray-600 mt-3">
                  <div>
                    <dt className="text-gray-400">الخط</dt>
                    <dd className="truncate">{fontDisplay(preset.font)}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-400">اللوحة</dt>
                    <dd className="truncate">{themeDisplay(preset.theme)}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-400">الخلفية</dt>
                    <dd className="truncate">{bgDisplay(preset.bg)}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-400">النسبة</dt>
                    <dd className="truncate">{ratioDisplay(preset.ratio)}</dd>
                  </div>
                </dl>
              </div>
            </Link>
          ))}
        </div>

        <footer className="mt-12 text-center text-xs text-gray-500">
          <p>
            هذه قوالب مدمجة في الأداة — لا حساب ولا قاعدة بيانات. لحفظ تصميمك
            الخاص، أضِف الرابط إلى الإشارات المرجعية في متصفحك.
          </p>
        </footer>
      </div>
    </main>
  );
}
