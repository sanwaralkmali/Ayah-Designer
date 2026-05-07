// Certificate render — the inside of <DesignerCanvas> for `artifact: 'cert'`.
//
// Faithful reimplementation of the legacy index.html cert layout:
//   • Tulip-blue outer border (3px) + tulip-gold inner border (2px) — double frame.
//   • Four SVG L-shape corner ornaments (gold + tulip-purple), rotated to face inward.
//   • Bismillah at the top (R1 invariant: first content of every cert).
//   • School header — tulip logo · school name + competition name · quran icon.
//   • Title with R9 color swap: purple for `participation`, gold for `first`/`second`.
//   • Body: gendered copy (R3 invariant), name on a gold underline, level pill, rank badge.
//   • Footer: supervisor signature · stamp + date · principal signature.
//
// All decorative SVG is inline (no external assets except tulip.png + quran.png +
// colored-pattern.png + ornament.png — all in /public/). Captures cleanly.

'use client';

import { cn } from '@/lib/cn';
import type { CertState } from '@/lib/zustand/cert-store';
import { CERT_COPY, CERT_SHARED, CERT_TITLES, CERT_RANKS } from '@/data/cert-copy';

type Props = { state: CertState };

function formatArDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
  } catch {
    // ICU not available (very old runtime) — fall back to ISO
    return iso;
  }
}

export default function CertContents({ state }: Props) {
  const copy  = CERT_COPY[state.gender];
  const title = CERT_TITLES[state.certType];
  const isParticipation = state.certType === 'participation';
  const studentName = state.studentName.trim() || copy.placeholder;
  const reason = isParticipation ? copy.participation : copy.winner;
  const rank   = state.certType === 'first' ? CERT_RANKS.first : CERT_RANKS.second;

  return (
    <div className="canvas-root absolute inset-0 bg-white">

      {/* ─── Outer border (tulip-blue) ─────────────────────────────────── */}
      <div
        aria-hidden="true"
        className="absolute inset-[6mm] border-[3px] border-tulip-blue rounded-[15px]"
      />

      {/* ─── Four SVG corner ornaments — gold + tulip-purple L-shapes ───
          Rotated so each L points inward (legacy index.html:78-89). */}
      <CornerL className="absolute top-[7mm] left-[7mm] w-20 h-20" />
      <CornerL className="absolute top-[7mm] right-[7mm] w-20 h-20 rotate-90" />
      <CornerL className="absolute bottom-[7mm] right-[7mm] w-20 h-20 rotate-180" />
      <CornerL className="absolute bottom-[7mm] left-[7mm] w-20 h-20 -rotate-90" />

      {/* ─── Inner border + content frame (gold) ───────────────────────── */}
      <div className="absolute inset-[9mm] border-2 border-tulip-gold rounded-[10px] bg-white/95 flex flex-col items-center px-[16mm] py-[14mm]">

        {/* Bismillah — R1 invariant */}
        <p dir="rtl" className="font-amiri text-3xl mb-2 text-tulip-blue">
          ﷽
        </p>

        {/* Header: logo · school text · quran icon */}
        <div className="w-full flex justify-between items-center mb-2">
          <img src="/tulip.png" alt="مدرسة توليب الدولية" className="w-28 h-28 object-contain flex-shrink-0" />

          <div dir="rtl" className="text-center text-tulip-purple font-bold leading-snug font-cairo">
            <p className="text-lg">{CERT_SHARED.schoolNameAr}</p>
            <p className="text-sm">{CERT_SHARED.competitionNameAr}</p>
          </div>

          <img src="/icons/quran.png" alt="" aria-hidden="true" className="w-20 h-20 object-contain flex-shrink-0" />
        </div>

        {/* Title — R9 color swap */}
        <div className="text-center mb-3">
          <h1 className={cn(
            'font-aref text-5xl mb-1',
            isParticipation ? 'text-tulip-purple' : 'text-tulip-gold',
          )}>
            {title}
          </h1>

          {/* Title accent: colored-pattern flanks + gold gradient line */}
          <div aria-hidden="true" className="flex items-center justify-center gap-3 mt-1">
            <img src="/icons/colored-pattern.png" alt="" className="w-5 h-5 object-contain" />
            <div className="w-64 h-px bg-gradient-to-r from-transparent via-tulip-gold to-transparent" />
            <img src="/icons/colored-pattern.png" alt="" className="w-5 h-5 object-contain" />
          </div>
        </div>

        {/* Body */}
        <div dir="rtl" className="text-center px-8 font-cairo">
          {state.hadithVisible && (
            <p className="text-xl text-gray-700 leading-relaxed">
              {CERT_SHARED.hadithIntroAr}{' '}
              <span className="font-amiri text-tulip-blue font-bold">«{CERT_SHARED.hadithAr}»</span>
            </p>
          )}

          <p className="text-xl text-gray-700 leading-relaxed mt-1">
            {copy.grant}
          </p>

          <div className="my-3">
            <span className={cn(
              'font-aref text-4xl text-tulip-purple px-8 py-1 border-b-2 border-tulip-gold inline-block',
              !state.studentName.trim() && 'opacity-50',
            )}>
              {studentName}
            </span>
          </div>

          <p className="text-xl text-gray-700 leading-relaxed">
            {reason}
          </p>

          {/* Level pill + rank badge */}
          <div className="mt-3 flex justify-center items-center gap-4 text-xl font-bold flex-wrap">
            <span className="text-gray-600">{CERT_SHARED.levelLabelAr}</span>
            <span className="bg-tulip-blue text-white px-4 py-1 rounded-full text-lg">
              {state.level}
            </span>

            {!isParticipation && (
              <span className="bg-tulip-gold text-white px-6 py-1 rounded-full text-lg shadow-md">
                {copy.rankPrefix} {rank}
              </span>
            )}
          </div>

          {/* Du'aa */}
          <p className="text-lg text-gray-600 mt-3 font-amiri leading-relaxed">
            {copy.dua}
          </p>
        </div>

        {/* Footer: supervisor · stamp+date · principal */}
        <div className="w-full flex justify-between items-end mt-auto px-12 font-cairo">
          {/* Supervisor */}
          <div className="text-center">
            <h3 className="text-base font-bold text-gray-800 mb-6">
              {CERT_SHARED.supervisorLabelAr}
            </h3>
            {state.supervisorName.trim() ? (
              <p className="font-aref text-base text-tulip-purple">{state.supervisorName}</p>
            ) : (
              <div aria-hidden="true" className="w-40 border-b border-gray-400 mx-auto" />
            )}
          </div>

          {/* Stamp + date */}
          <div className="flex flex-col items-center">
            <div className="relative w-20 h-20 flex items-center justify-center">
              <img
                src="/icons/ornament.png"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-contain opacity-30"
              />
              <span className="font-aref text-tulip-gold text-xs text-center leading-tight relative">
                {CERT_SHARED.stampLine1Ar}<br />{CERT_SHARED.stampLine2Ar}
              </span>
            </div>
            <p className="text-sm text-gray-700 font-semibold mt-2">
              {CERT_SHARED.dateLabelAr}{' '}
              <span className="text-tulip-purple">{formatArDate(state.date)}</span>
            </p>
          </div>

          {/* Principal */}
          <div className="text-center">
            <h3 className="text-base font-bold text-gray-800 mb-6">
              {CERT_SHARED.principalLabelAr}
            </h3>
            {state.principalName.trim() ? (
              <p className="font-aref text-base text-tulip-purple">{state.principalName}</p>
            ) : (
              <div aria-hidden="true" className="w-40 border-b border-gray-400 mx-auto" />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// SVG L-shape corner — inline so the cert is fully self-contained for capture.
// `gold` is the outer L; `tulip-purple` is the inner offset L (gives depth).
// Rotation is applied by the caller via Tailwind classes.
function CornerL({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path d="M0,0 L100,0 L100,20 L20,20 L20,100 L0,100 Z" fill="#d4af37" />
      <path d="M10,10 L90,10 L90,30 L30,30 L30,90 L10,90 Z" fill="#5c3b8b" />
    </svg>
  );
}
