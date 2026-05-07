// SurahPicker — searchable surah combobox.
//
// Uses @radix-ui/react-popover for the dropdown shell (positioning, outside-
// click dismiss, focus management) and a custom search input + scrollable
// filtered list inside. Replaces the native <select> for the 114-entry list,
// which became unwieldy in the verse designer.
//
// Filter mirrors legacy verse.html:1079-1090 — matches Arabic name (substring),
// English transliteration (case-insensitive substring), or surah number
// (Arabic-Indic digits accepted via arDigitsToEn).
//
// Selection semantics: parent owns the surah-change side effects (clamping
// ayah range to the new surah's max). This component just emits the new
// surah number; ayah clamping happens upstream in VerseControls.

'use client';

import { useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { SURAHS } from '@/data';
import { arDigitsToEn, enDigitsToAr } from '@/lib/arabic-digits';
import { cn } from '@/lib/cn';

type Props = {
  value:    number;
  onChange: (surahNumber: number) => void;
};

function filterSurahs(query: string) {
  const q = query.trim();
  if (!q) return SURAHS;
  const qLower  = q.toLowerCase();
  const qDigits = arDigitsToEn(q);
  return SURAHS.filter((s) => {
    if (s.ar.includes(q))                   return true;
    if (s.en.toLowerCase().includes(qLower)) return true;
    if (String(s.number).includes(qDigits))  return true;
    return false;
  });
}

export default function SurahPicker({ value, onChange }: Props) {
  const [query, setQuery] = useState('');
  const [open,  setOpen]  = useState(false);

  const current  = SURAHS.find((s) => s.number === value);
  const filtered = filterSurahs(query);

  const handleSelect = (surahNumber: number) => {
    onChange(surahNumber);
    setOpen(false);
    setQuery('');
  };

  // Clear the query when the popover is dismissed so re-opening starts fresh.
  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setQuery('');
  };

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label="اختر السورة"
          className="w-full p-2 border border-gray-300 rounded text-right focus:ring-2 focus:ring-tulip-blue focus:outline-none flex items-center justify-between gap-2 hover:border-gray-400 bg-white"
        >
          <span className="text-sm truncate">
            {current
              ? `${enDigitsToAr(current.number)}. ${current.ar} — ${current.en}`
              : 'اختر سورة'}
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            className="w-4 h-4 text-gray-400 flex-shrink-0"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          className="bg-white rounded-md shadow-xl border border-gray-200 z-50 w-[var(--radix-popover-trigger-width)] animate-in fade-in-0 zoom-in-95"
          sideOffset={4}
          align="start"
        >
          <div className="p-2 border-b border-gray-100">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالاسم العربي أو الإنجليزي أو الرقم…"
              autoFocus
              className="w-full p-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-tulip-blue focus:outline-none"
            />
          </div>

          <ul
            role="listbox"
            aria-label="قائمة السور"
            className="max-h-72 overflow-y-auto"
          >
            {filtered.length === 0 ? (
              <li className="p-3 text-center text-sm text-gray-500">لا توجد نتائج</li>
            ) : (
              filtered.map((s) => {
                const isSelected = s.number === value;
                return (
                  <li key={s.number} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => handleSelect(s.number)}
                      className={cn(
                        'w-full px-3 py-2 grid grid-cols-[36px_1fr_auto] gap-3 items-baseline',
                        'text-right border-b border-gray-50 last:border-b-0',
                        'hover:bg-yellow-50/60 focus:bg-yellow-50 focus:outline-none',
                        isSelected && 'bg-yellow-50',
                      )}
                    >
                      <span className="text-sm text-gray-500 text-center font-mono">
                        {enDigitsToAr(s.number)}
                      </span>
                      <span className="font-amiri font-bold text-base text-gray-900">
                        {s.ar}
                      </span>
                      <span className="text-xs text-gray-500">{s.en}</span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
