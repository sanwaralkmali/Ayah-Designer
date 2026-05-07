// Placeholder shell for Phase-3 routes. Renders a marker so any /verse, /cert
// etc. visit during Phase 3 makes it obvious the surface is intentional-not-yet,
// rather than a 404 or a blank page. Removed when each route gets its real
// component (Phases 4–6).

import Link from 'next/link';

type Props = {
  title: string;
  hint:  string;
  phase: 4 | 5 | 6;
};

export function PlaceholderRoute({ title, hint, phase }: Props) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-16">
      <div className="max-w-xl w-full text-center">
        <div className="inline-block mb-4 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs text-amber-700">
          المرحلة {phase}
        </div>
        <h1 className="font-aref text-3xl text-tulip-purple mb-3">{title}</h1>
        <p className="text-gray-600 mb-8">{hint}</p>
        <Link href="/" className="text-tulip-blue underline text-sm">
          العودة إلى الصفحة الرئيسية
        </Link>
      </div>
    </main>
  );
}
