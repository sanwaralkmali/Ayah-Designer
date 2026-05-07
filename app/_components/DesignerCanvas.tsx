// Shared <DesignerCanvas> — used by both /cert and /verse surfaces.
// See ARCHITECTURE.md §2.1 + §2.1.1 [A1, locked].
//
// The discriminated `props.artifact` re-narrows at every internal switch via
// the `assertNever` default branch. The day a third artifact lands (e.g. a
// poster type), `tsc` will refuse to compile until every consumer adds the
// new case. This file does NOT cache the narrowed value.

'use client';

import { useRef } from 'react';
import { assertNever } from '@/lib/typed';
import { cn } from '@/lib/cn';
import type { CertState }  from '@/lib/zustand/cert-store';
import type { VerseState } from '@/lib/zustand/verse-store';
import type { RatioId }    from '@/data/backgrounds';
import VerseContents from '@/app/verse/_components/VerseContents';
import CertContents  from '@/app/cert/_components/CertContents';

export type DesignerCanvasProps =
  | { artifact: 'cert';  state: CertState }
  | { artifact: 'verse'; state: VerseState; verseText: string };

// Cert is always A4 landscape; verse follows state.ratio. Drives both the
// canvas aspect-ratio (via `.canvas-frame[data-ratio="..."]` rules in
// globals.css) and the print page size (via usePrintSize hooks in the
// designer wrappers).
function ratioFor(props: DesignerCanvasProps): RatioId {
  switch (props.artifact) {
    case 'cert':  return 'landscape';
    case 'verse': return props.state.ratio;
    default:      return assertNever(props);
  }
}

export default function DesignerCanvas(props: DesignerCanvasProps) {
  const ref = useRef<HTMLDivElement>(null);
  const ratio = ratioFor(props);
  // useFitToViewport(ref);          // Phase 4 turn 6 — screen-zoom transform
  // useFitVerseToFrame(ref, props);  // Phase 4 turn 6 — binary-search font-size

  return (
    <div
      ref={ref}
      data-artifact={props.artifact}
      data-ratio={ratio}
      className={cn(
        'canvas-frame relative bg-white shadow-lg overflow-hidden mx-auto',
        // aspect-ratio is set via .canvas-frame[data-ratio="..."] in globals.css
        // (one rule per ratio — Tailwind arbitrary values can't be runtime-dynamic).
        'w-full max-w-[900px]',
      )}
    >
      <CanvasBody {...props} />
    </div>
  );
}

function CanvasBody(props: DesignerCanvasProps) {
  switch (props.artifact) {
    case 'cert':
      return <CertContents state={props.state} />;
    case 'verse':
      return <VerseContents state={props.state} verseText={props.verseText} />;
    default:
      return assertNever(props);
  }
}
