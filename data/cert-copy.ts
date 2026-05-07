// Source: migration/data/cert-copy.json (extracted from legacy index.html:301-318).
// R3 invariant: every key in `male` exists in `female` with grammatically-correct
// Arabic conjugation. The type system rejects asymmetric shapes; the school user
// reviews the conjugation on every PR that edits this file.

export type Gender = 'male' | 'female';

export type CertCopyKeys =
  | 'placeholder'
  | 'grant'
  | 'participation'
  | 'winner'
  | 'dua'
  | 'rankPrefix';

export type CertCopy = Record<Gender, Record<CertCopyKeys, string>>;

export const CERT_COPY: CertCopy = {
  male: {
    placeholder:   'اسم الطالب',
    grant:         'يسر إدارة مدرسة توليب الدولية أن تمنح هذه الشهادة للطالب:',
    participation: 'تقديراً لمشاركته الفاعلة والمتميزة في مسابقة حفظ القرآن الكريم للمرحلة الثانوية.',
    winner:        'تقديراً لتفوقه وإبداعه وتحقيقه مركزاً متقدماً في مسابقة حفظ القرآن الكريم للمرحلة الثانوية.',
    dua:           'سائلين المولى عز وجل أن يجعله من أهل القرآن الذين هم أهل الله وخاصته، وأن ينفع به دينه وأمته.',
    rankPrefix:    'الفائز بالمركز',
  },
  female: {
    placeholder:   'اسم الطالبة',
    grant:         'يسر إدارة مدرسة توليب الدولية أن تمنح هذه الشهادة للطالبة:',
    participation: 'تقديراً لمشاركتها الفاعلة والمتميزة في مسابقة حفظ القرآن الكريم للمرحلة الثانوية.',
    winner:        'تقديراً لتفوقها وإبداعها وتحقيقها مركزاً متقدماً في مسابقة حفظ القرآن الكريم للمرحلة الثانوية.',
    dua:           'سائلين المولى عز وجل أن يجعلها من أهل القرآن الذين هم أهل الله وخاصته، وأن ينفع بها دينها وأمتها.',
    rankPrefix:    'الفائزة بالمركز',
  },
};

export const CERT_SHARED = {
  schoolNameAr:      'مدرسة توليب الدولية',
  competitionNameAr: 'مسابقة القرآن الكريم السنوية',
  hadithAr:          'خَيرُكُم مَن تَعَلَّمَ القُرآنَ وَعَلَّمَهُ',
  hadithIntroAr:     'انطلاقاً من قوله ﷺ:',
  stampLine1Ar:      'اعتمد',
  stampLine2Ar:      'مدرسة توليب',
  supervisorLabelAr: 'مشرف المسابقة',
  principalLabelAr:  'مدير المدرسة',
  dateLabelAr:       'بتاريخ:',
  levelLabelAr:      'عن المستوى:',
} as const;

export type CertType = 'participation' | 'first' | 'second';

export const CERT_TITLES: Record<CertType, string> = {
  participation: 'شهـادة شكـر وتقديـر', // purple — load-bearing visual cue (R9)
  first:         'شهـادة تفـوق وحفـظ', // gold
  second:        'شهـادة تفـوق وحفـظ', // gold
};

export const CERT_RANKS = {
  first:  'الأول',
  second: 'الثاني',
} as const;

export type CertLevel = 'الأول' | 'الثاني' | 'الثالث';

export const CERT_LEVELS: ReadonlyArray<{ value: CertLevel; labelAr: string }> = [
  { value: 'الأول',  labelAr: 'المستوى الأول'  },
  { value: 'الثاني', labelAr: 'المستوى الثاني' },
  { value: 'الثالث', labelAr: 'المستوى الثالث' },
];

// Compile-time exhaustiveness — if a Gender or CertCopyKey is ever added,
// these `satisfies` checks force every case to be filled before the build passes.
const _genderCheck = CERT_COPY satisfies Record<Gender, Record<CertCopyKeys, string>>;
const _titleCheck  = CERT_TITLES satisfies Record<CertType, string>;
void _genderCheck;
void _titleCheck;
