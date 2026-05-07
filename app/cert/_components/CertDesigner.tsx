// Cert designer — Client Component wrapper.
// Mirror of VerseDesigner: canvas (left) + controls aside (right).
// Wires: useCertStore + useURLSync ⇆ URL.
//
// Unlike the verse designer, the cert needs no server-fetched text — every
// string lives in data/cert-copy.ts (CERT_COPY + CERT_SHARED). So this file
// is fully self-contained: no `verseText`-style prop, no Server Component
// data dependency. The cert page can be a thin Server Component that just
// renders <CertDesigner />.

'use client';

import { useCertStore } from '@/lib/zustand/cert-store';
import { useURLSync } from '@/lib/zustand/url-sync';
import { usePrintSize } from '@/lib/print/use-print-size';
import { serializeCert, parseCert } from './cert-url';
import CertControls from './CertControls';
import DesignerCanvas from '@/app/_components/DesignerCanvas';

export default function CertDesigner() {
  const state = useCertStore();
  useURLSync(useCertStore, serializeCert, parseCert);

  // The certificate is always A4 landscape (297mm × 210mm) — fixed dimensions,
  // no ratio picker. Drives the @page rule in print.css for window.print().
  usePrintSize('297mm', '210mm');

  return (
    <main className="min-h-screen bg-gray-100 grid grid-cols-1 lg:grid-cols-[1fr_360px]">
      <div className="px-4 py-8 lg:py-12 flex items-start justify-center overflow-x-hidden">
        <DesignerCanvas artifact="cert" state={state} />
      </div>
      <aside className="no-print bg-white border-r border-gray-200 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <CertControls />
      </aside>
    </main>
  );
}
