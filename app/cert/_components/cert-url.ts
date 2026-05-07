// CertState ⇆ URL serializer/parser pair. Schema locked in ARCHITECTURE.md §3.3:
//   gender, level, certType, date, hadithVisible
// PII (studentName, principalName, supervisorName) is NEVER in the URL —
// names are Zustand-only by design (see lib/zustand/cert-store.ts).

import { CERT_INITIAL, type CertState } from '@/lib/zustand/cert-store';
import type { CertType, CertLevel } from '@/data/cert-copy';

const GENDERS:    ReadonlyArray<CertState['gender']> = ['male', 'female'];
const LEVELS:     ReadonlyArray<CertLevel>           = ['الأول', 'الثاني', 'الثالث'];
const CERT_TYPES: ReadonlyArray<CertType>            = ['participation', 'first', 'second'];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function pickEnum<T extends string>(v: string | null, allowed: ReadonlyArray<T>): T | undefined {
  if (v === null) return undefined;
  return (allowed as ReadonlyArray<string>).includes(v) ? (v as T) : undefined;
}

function pickBool(v: string | null): boolean | undefined {
  if (v === null) return undefined;
  if (v === '1' || v === 'true')  return true;
  if (v === '0' || v === 'false') return false;
  return undefined;
}

export function serializeCert(s: CertState): URLSearchParams {
  const p = new URLSearchParams();

  if (s.gender   !== CERT_INITIAL.gender)   p.set('gender', s.gender);
  if (s.level    !== CERT_INITIAL.level)    p.set('level',  s.level);
  if (s.certType !== CERT_INITIAL.certType) p.set('type',   s.certType);

  // Date is ALWAYS serialized — it has no meaningful "default" (a fresh form
  // initializes to today's date, which is *different* tomorrow). Including it
  // means a shared URL pins the cert to a specific date, which is what users
  // expect when they save / share a cert template.
  p.set('date', s.date);

  if (s.hadithVisible !== CERT_INITIAL.hadithVisible) {
    p.set('hadith', s.hadithVisible ? '1' : '0');
  }

  return p;
}

export function parseCert(p: URLSearchParams): Partial<CertState> {
  const out: Partial<CertState> = {};

  const gender = pickEnum(p.get('gender'), GENDERS);
  if (gender) out.gender = gender;

  const level = pickEnum(p.get('level'), LEVELS);
  if (level) out.level = level;

  const certType = pickEnum(p.get('type'), CERT_TYPES);
  if (certType) out.certType = certType;

  const date = p.get('date');
  if (date && ISO_DATE_RE.test(date)) out.date = date;

  const hadithVisible = pickBool(p.get('hadith'));
  if (hadithVisible !== undefined) out.hadithVisible = hadithVisible;

  return out;
}
