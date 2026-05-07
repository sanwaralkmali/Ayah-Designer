import type { Metadata } from 'next';
import { Toaster } from 'react-hot-toast';
import {
  cairo, amiri, scheherazade, notoNaskh, lateef, arefRuqaa,
  reemKufi, tajawal, markaziText, elMessiri, mirza,
  katibeh, notoKufi, notoNastaliq, rakkas, vazirmatn, harmattan, lalezar, gulzar,
  arefRuqaaInk, ibmPlex, reemKufiInk,
} from '@/data/fonts';
import './globals.css';
import './print.css';

export const metadata: Metadata = {
  title: 'أدوات القرآن — شهادات ولوحات الآيات',
  description: 'مولِّد شهادات حفظ القرآن ومصمِّم لوحات الآيات. أداة مستقلّة مفتوحة الاستخدام.',
  icons: { icon: '/legacy/logo.ico' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Stack every font's CSS-variable class so any descendant can opt in via `font-amiri`,
  // `font-scheherazade`, etc. — see tailwind.config.ts.
  const fontVars = [
    cairo.variable,
    amiri.variable,
    scheherazade.variable,
    notoNaskh.variable,
    lateef.variable,
    arefRuqaa.variable,
    reemKufi.variable,
    tajawal.variable,
    markaziText.variable,
    elMessiri.variable,
    mirza.variable,
    // Polish round 11
    katibeh.variable,
    notoKufi.variable,
    notoNastaliq.variable,
    rakkas.variable,
    vazirmatn.variable,
    harmattan.variable,
    lalezar.variable,
    gulzar.variable,
    arefRuqaaInk.variable,
    ibmPlex.variable,
    reemKufiInk.variable,
  ].join(' ');

  return (
    <html lang="ar" dir="rtl" className={fontVars}>
      <body className="font-cairo antialiased min-h-screen bg-gray-50 text-gray-900">
        {children}
        {/* Single toast surface for the whole app — analyzer hints from
            UploadDialog and any future ephemeral notifications render here.
            top-center sits above the canvas without obscuring controls. */}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 3500,
            style:    { fontFamily: 'inherit', direction: 'rtl' },
          }}
        />
      </body>
    </html>
  );
}
