// Cert form controls — Phase 4 turn 4 minimum viable.
// Native form controls; same shape as VerseControls (consistency across surfaces).
//
// Every control writes to useCertStore via .set(). useURLSync (in CertDesigner)
// catches each change and debounces the URL update for the non-PII fields.
// Names (studentName / principalName / supervisorName) update Zustand only.

'use client';

import { useState } from 'react';
import { useCertStore } from '@/lib/zustand/cert-store';
import { CERT_LEVELS } from '@/data/cert-copy';
import {
  captureCanvas,
  downloadBlob,
  variantSuffix,
  CaptureFontError,
  type CaptureVariant,
} from '@/lib/capture/single';
import { cn } from '@/lib/cn';

export default function CertControls() {
  const s   = useCertStore();
  const set = useCertStore((st) => st.set);

  const [exportState, setExportState] = useState<
    | { kind: 'idle' }
    | { kind: 'busy'; variant: CaptureVariant }
    | { kind: 'error'; message: string }
  >({ kind: 'idle' });

  async function handleExport(variant: CaptureVariant) {
    setExportState({ kind: 'busy', variant });
    try {
      const el = document.querySelector<HTMLElement>('[data-artifact="cert"]');
      if (!el) throw new Error('Canvas root not found in DOM');

      const targetWidth = variant === 'print' ? 3000 : 1080;
      const transparent = variant === 'transparent';
      const blob = await captureCanvas(el, { targetWidth, transparent });

      const slug = s.studentName.trim().replace(/\s+/g, '_').replace(/[^\p{L}\p{N}_-]/gu, '') || 'cert';
      const typeSlug = s.certType === 'participation' ? 'participation' : `rank-${s.certType}`;
      downloadBlob(blob, `${slug}_${typeSlug}${variantSuffix(variant)}.png`);
      setExportState({ kind: 'idle' });
    } catch (err) {
      const message = err instanceof CaptureFontError
        ? `الخط "${err.family}" غير محمّل بالكامل — انتظر قليلاً ثم حاول مجدّداً.`
        : err instanceof Error ? err.message : String(err);
      setExportState({ kind: 'error', message });
    }
  }

  const isBusy = exportState.kind === 'busy';
  const busyVariant: CaptureVariant | null = exportState.kind === 'busy' ? exportState.variant : null;

  return (
    <form className="space-y-5 p-4" onSubmit={(e) => e.preventDefault()}>

      <fieldset className="space-y-3">
        <legend className="font-aref text-base text-tulip-purple mb-2">معلومات الطالب</legend>

        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-1">اسم الطالب/ـة</span>
          <input
            type="text"
            value={s.studentName}
            onChange={(e) => set({ studentName: e.target.value })}
            placeholder={s.gender === 'male' ? 'اسم الطالب' : 'اسم الطالبة'}
            className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-tulip-blue focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-1">الجنس</span>
          <select
            value={s.gender}
            onChange={(e) => set({ gender: e.target.value as 'male' | 'female' })}
            className="w-full p-2 border border-gray-300 rounded"
          >
            <option value="male">طالب</option>
            <option value="female">طالبة</option>
          </select>
        </label>

        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-1">المستوى</span>
          <select
            value={s.level}
            onChange={(e) => set({ level: e.target.value as typeof s.level })}
            className="w-full p-2 border border-gray-300 rounded"
          >
            {CERT_LEVELS.map((l) => (
              <option key={l.value} value={l.value}>{l.labelAr}</option>
            ))}
          </select>
        </label>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-aref text-base text-tulip-purple mb-2">نوع الشهادة</legend>

        <div className="grid grid-cols-3 gap-1">
          {([
            { value: 'participation', labelAr: 'مشاركة', tone: 'purple' },
            { value: 'first',         labelAr: 'مركز أول', tone: 'gold'   },
            { value: 'second',        labelAr: 'مركز ثاني', tone: 'gold'   },
          ] as const).map((t) => (
            <button
              type="button"
              key={t.value}
              onClick={() => set({ certType: t.value })}
              className={cn(
                'py-2 px-3 rounded text-sm font-semibold border transition',
                s.certType === t.value
                  ? t.tone === 'purple'
                    ? 'bg-tulip-purple text-white border-tulip-purple'
                    : 'bg-tulip-gold text-white border-tulip-gold'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400',
              )}
            >
              {t.labelAr}
            </button>
          ))}
        </div>

        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-1">تاريخ الشهادة</span>
          <input
            type="date"
            value={s.date}
            onChange={(e) => set({ date: e.target.value })}
            className="w-full p-2 border border-gray-300 rounded"
          />
        </label>

        <label className="flex items-center gap-2 cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={s.hadithVisible}
            onChange={(e) => set({ hadithVisible: e.target.checked })}
            className="w-4 h-4 accent-tulip-purple"
          />
          <span>إظهار الحديث الشريف</span>
        </label>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-aref text-base text-tulip-purple mb-2">التوقيعات (اختياري)</legend>

        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-1">مشرف المسابقة</span>
          <input
            type="text"
            value={s.supervisorName}
            onChange={(e) => set({ supervisorName: e.target.value })}
            placeholder="(يُترك فارغاً للسطر التوقيعي)"
            className="w-full p-2 border border-gray-300 rounded"
          />
        </label>

        <label className="block">
          <span className="block text-sm font-semibold text-gray-700 mb-1">مدير المدرسة</span>
          <input
            type="text"
            value={s.principalName}
            onChange={(e) => set({ principalName: e.target.value })}
            placeholder="(يُترك فارغاً للسطر التوقيعي)"
            className="w-full p-2 border border-gray-300 rounded"
          />
        </label>
      </fieldset>

      <fieldset className="space-y-2 pt-3 border-t border-gray-200">
        <legend className="font-aref text-base text-tulip-purple mb-2">التصدير والطباعة</legend>

        <button
          type="button"
          onClick={() => window.print()}
          className="w-full bg-tulip-purple hover:bg-tulip-blue text-white font-bold py-2 px-4 rounded transition"
        >
          طباعة الشهادة (A4 أفقي)
        </button>

        <div className="grid grid-cols-1 gap-2 mt-2">
          <button
            type="button"
            onClick={() => handleExport('web')}
            disabled={isBusy}
            className="bg-[#1a6b3c] hover:bg-[#145530] disabled:opacity-60 disabled:cursor-wait text-white font-bold py-2 px-3 rounded text-sm transition"
          >
            {busyVariant === 'web' ? 'جاري التصدير…' : 'تصدير ويب (١٠٨٠px)'}
          </button>
          <button
            type="button"
            onClick={() => handleExport('print')}
            disabled={isBusy}
            className="bg-[#14532d] hover:bg-[#0f3d21] disabled:opacity-60 disabled:cursor-wait text-white font-bold py-2 px-3 rounded text-sm transition"
          >
            {busyVariant === 'print' ? 'جاري التصدير…' : 'تصدير طباعة (٣٠٠٠px)'}
          </button>
          <button
            type="button"
            onClick={() => handleExport('transparent')}
            disabled={isBusy}
            className="bg-tulip-gold hover:bg-tulip-dark-gold disabled:opacity-60 disabled:cursor-wait text-gray-900 font-bold py-2 px-3 rounded text-sm transition"
          >
            {busyVariant === 'transparent' ? 'جاري التصدير…' : 'خلفية شفافة (PNG)'}
          </button>
        </div>

        {exportState.kind === 'error' && (
          <p className="text-xs text-red-600 mt-2" role="alert">{exportState.message}</p>
        )}
        <p className="text-xs text-gray-500 mt-1">
          الأسماء لا تُحفظ في الرابط — لا يمكن مشاركة شهادة طالب معيّن عن طريق نسخ الرابط.
          فقط القالب (الجنس، المستوى، النوع، التاريخ).
        </p>
      </fieldset>
    </form>
  );
}
