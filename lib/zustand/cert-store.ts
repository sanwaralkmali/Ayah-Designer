// Certificate store — independent slice (locking item #2). Mirror of
// verse-store.ts in shape, disjoint in fields.

import { create } from 'zustand';
import type { CertType, CertLevel } from '@/data/cert-copy';

export type CertState = {
  // ── shareable (URL-canonical) ──────────────────────────────────────────
  gender:        'male' | 'female';
  level:         CertLevel;
  certType:      CertType;
  date:          string;        // ISO YYYY-MM-DD
  hadithVisible: boolean;

  // ── PII / Zustand-only ────────────────────────────────────────────────
  studentName:    string;
  principalName:  string;
  supervisorName: string;

  // ── ephemeral UI ──────────────────────────────────────────────────────
  dirty:   boolean;
  popover: null | 'level' | 'date' | 'cert-type';
};

export type CertActions = {
  set:   (partial: Partial<CertState>) => void;
  reset: () => void;
};

const todayISO = (): string => new Date().toISOString().slice(0, 10);

const INITIAL: CertState = {
  gender:   'male',
  level:    'الأول',
  certType: 'participation',
  date:     todayISO(),
  hadithVisible: true,
  studentName:    '',
  principalName:  '',
  supervisorName: '',
  dirty:   false,
  popover: null,
};

export const useCertStore = create<CertState & CertActions>((set) => ({
  ...INITIAL,
  set:   (partial) => set((s) => ({ ...s, ...partial, dirty: true })),
  reset: () => set({ ...INITIAL, date: todayISO() }),
}));

export const CERT_INITIAL = INITIAL;
