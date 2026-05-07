// Source: migration/data/surahs.json — extracted verbatim from legacy verse.html:848-961.
// R4 invariant: every surahs[i].number === i + 1; ayah counts will be CI-verified
// against the installed Tanzil corpus (data/quran-tanzil-uthmani.json) in Phase 5
// when the test scaffolding lands. Until then, the runtime $invariants block at the
// bottom of this file enforces the structural contract.

export type Surah = {
  number: number;
  ar:     string;
  en:     string;
  ayahs:  number;
};

export const SURAHS: ReadonlyArray<Surah> = [
  { number: 1,   ar: 'الفاتحة',    en: 'Al-Fatiha',       ayahs: 7 },
  { number: 2,   ar: 'البقرة',     en: 'Al-Baqarah',      ayahs: 286 },
  { number: 3,   ar: 'آل عمران',   en: 'Aal-Imran',       ayahs: 200 },
  { number: 4,   ar: 'النساء',     en: 'An-Nisa',         ayahs: 176 },
  { number: 5,   ar: 'المائدة',    en: 'Al-Maidah',       ayahs: 120 },
  { number: 6,   ar: 'الأنعام',    en: 'Al-Anam',         ayahs: 165 },
  { number: 7,   ar: 'الأعراف',    en: 'Al-Araf',         ayahs: 206 },
  { number: 8,   ar: 'الأنفال',    en: 'Al-Anfal',        ayahs: 75 },
  { number: 9,   ar: 'التوبة',     en: 'At-Tawbah',       ayahs: 129 },
  { number: 10,  ar: 'يونس',       en: 'Yunus',           ayahs: 109 },
  { number: 11,  ar: 'هود',        en: 'Hud',             ayahs: 123 },
  { number: 12,  ar: 'يوسف',       en: 'Yusuf',           ayahs: 111 },
  { number: 13,  ar: 'الرعد',      en: 'Ar-Rad',          ayahs: 43 },
  { number: 14,  ar: 'إبراهيم',    en: 'Ibrahim',         ayahs: 52 },
  { number: 15,  ar: 'الحجر',      en: 'Al-Hijr',         ayahs: 99 },
  { number: 16,  ar: 'النحل',      en: 'An-Nahl',         ayahs: 128 },
  { number: 17,  ar: 'الإسراء',    en: 'Al-Isra',         ayahs: 111 },
  { number: 18,  ar: 'الكهف',      en: 'Al-Kahf',         ayahs: 110 },
  { number: 19,  ar: 'مريم',       en: 'Maryam',          ayahs: 98 },
  { number: 20,  ar: 'طه',         en: 'Taha',            ayahs: 135 },
  { number: 21,  ar: 'الأنبياء',   en: 'Al-Anbiya',       ayahs: 112 },
  { number: 22,  ar: 'الحج',       en: 'Al-Hajj',         ayahs: 78 },
  { number: 23,  ar: 'المؤمنون',   en: 'Al-Muminun',      ayahs: 118 },
  { number: 24,  ar: 'النور',      en: 'An-Nur',          ayahs: 64 },
  { number: 25,  ar: 'الفرقان',    en: 'Al-Furqan',       ayahs: 77 },
  { number: 26,  ar: 'الشعراء',    en: 'Ash-Shuara',      ayahs: 227 },
  { number: 27,  ar: 'النمل',      en: 'An-Naml',         ayahs: 93 },
  { number: 28,  ar: 'القصص',      en: 'Al-Qasas',        ayahs: 88 },
  { number: 29,  ar: 'العنكبوت',   en: 'Al-Ankabut',      ayahs: 69 },
  { number: 30,  ar: 'الروم',      en: 'Ar-Rum',          ayahs: 60 },
  { number: 31,  ar: 'لقمان',      en: 'Luqman',          ayahs: 34 },
  { number: 32,  ar: 'السجدة',     en: 'As-Sajdah',       ayahs: 30 },
  { number: 33,  ar: 'الأحزاب',    en: 'Al-Ahzab',        ayahs: 73 },
  { number: 34,  ar: 'سبأ',        en: 'Saba',            ayahs: 54 },
  { number: 35,  ar: 'فاطر',       en: 'Fatir',           ayahs: 45 },
  { number: 36,  ar: 'يس',         en: 'Ya-Sin',          ayahs: 83 },
  { number: 37,  ar: 'الصافات',    en: 'As-Saffat',       ayahs: 182 },
  { number: 38,  ar: 'ص',          en: 'Sad',             ayahs: 88 },
  { number: 39,  ar: 'الزمر',      en: 'Az-Zumar',        ayahs: 75 },
  { number: 40,  ar: 'غافر',       en: 'Ghafir',          ayahs: 85 },
  { number: 41,  ar: 'فصلت',       en: 'Fussilat',        ayahs: 54 },
  { number: 42,  ar: 'الشورى',     en: 'Ash-Shura',       ayahs: 53 },
  { number: 43,  ar: 'الزخرف',     en: 'Az-Zukhruf',      ayahs: 89 },
  { number: 44,  ar: 'الدخان',     en: 'Ad-Dukhan',       ayahs: 59 },
  { number: 45,  ar: 'الجاثية',    en: 'Al-Jathiyah',     ayahs: 37 },
  { number: 46,  ar: 'الأحقاف',    en: 'Al-Ahqaf',        ayahs: 35 },
  { number: 47,  ar: 'محمد',       en: 'Muhammad',        ayahs: 38 },
  { number: 48,  ar: 'الفتح',      en: 'Al-Fath',         ayahs: 29 },
  { number: 49,  ar: 'الحجرات',    en: 'Al-Hujurat',      ayahs: 18 },
  { number: 50,  ar: 'ق',          en: 'Qaf',             ayahs: 45 },
  { number: 51,  ar: 'الذاريات',   en: 'Adh-Dhariyat',    ayahs: 60 },
  { number: 52,  ar: 'الطور',      en: 'At-Tur',          ayahs: 49 },
  { number: 53,  ar: 'النجم',      en: 'An-Najm',         ayahs: 62 },
  { number: 54,  ar: 'القمر',      en: 'Al-Qamar',        ayahs: 55 },
  { number: 55,  ar: 'الرحمن',     en: 'Ar-Rahman',       ayahs: 78 },
  { number: 56,  ar: 'الواقعة',    en: 'Al-Waqiah',       ayahs: 96 },
  { number: 57,  ar: 'الحديد',     en: 'Al-Hadid',        ayahs: 29 },
  { number: 58,  ar: 'المجادلة',   en: 'Al-Mujadilah',    ayahs: 22 },
  { number: 59,  ar: 'الحشر',      en: 'Al-Hashr',        ayahs: 24 },
  { number: 60,  ar: 'الممتحنة',   en: 'Al-Mumtahanah',   ayahs: 13 },
  { number: 61,  ar: 'الصف',       en: 'As-Saff',         ayahs: 14 },
  { number: 62,  ar: 'الجمعة',     en: 'Al-Jumuah',       ayahs: 11 },
  { number: 63,  ar: 'المنافقون',  en: 'Al-Munafiqun',    ayahs: 11 },
  { number: 64,  ar: 'التغابن',    en: 'At-Taghabun',     ayahs: 18 },
  { number: 65,  ar: 'الطلاق',     en: 'At-Talaq',        ayahs: 12 },
  { number: 66,  ar: 'التحريم',    en: 'At-Tahrim',       ayahs: 12 },
  { number: 67,  ar: 'الملك',      en: 'Al-Mulk',         ayahs: 30 },
  { number: 68,  ar: 'القلم',      en: 'Al-Qalam',        ayahs: 52 },
  { number: 69,  ar: 'الحاقة',     en: 'Al-Haqqah',       ayahs: 52 },
  { number: 70,  ar: 'المعارج',    en: 'Al-Maarij',       ayahs: 44 },
  { number: 71,  ar: 'نوح',        en: 'Nuh',             ayahs: 28 },
  { number: 72,  ar: 'الجن',       en: 'Al-Jinn',         ayahs: 28 },
  { number: 73,  ar: 'المزمل',     en: 'Al-Muzzammil',    ayahs: 20 },
  { number: 74,  ar: 'المدثر',     en: 'Al-Muddaththir',  ayahs: 56 },
  { number: 75,  ar: 'القيامة',    en: 'Al-Qiyamah',      ayahs: 40 },
  { number: 76,  ar: 'الإنسان',    en: 'Al-Insan',        ayahs: 31 },
  { number: 77,  ar: 'المرسلات',   en: 'Al-Mursalat',     ayahs: 50 },
  { number: 78,  ar: 'النبأ',      en: 'An-Naba',         ayahs: 40 },
  { number: 79,  ar: 'النازعات',   en: 'An-Naziat',       ayahs: 46 },
  { number: 80,  ar: 'عبس',        en: 'Abasa',           ayahs: 42 },
  { number: 81,  ar: 'التكوير',    en: 'At-Takwir',       ayahs: 29 },
  { number: 82,  ar: 'الانفطار',   en: 'Al-Infitar',      ayahs: 19 },
  { number: 83,  ar: 'المطففين',   en: 'Al-Mutaffifin',   ayahs: 36 },
  { number: 84,  ar: 'الانشقاق',   en: 'Al-Inshiqaq',     ayahs: 25 },
  { number: 85,  ar: 'البروج',     en: 'Al-Buruj',        ayahs: 22 },
  { number: 86,  ar: 'الطارق',     en: 'At-Tariq',        ayahs: 17 },
  { number: 87,  ar: 'الأعلى',     en: 'Al-Ala',          ayahs: 19 },
  { number: 88,  ar: 'الغاشية',    en: 'Al-Ghashiyah',    ayahs: 26 },
  { number: 89,  ar: 'الفجر',      en: 'Al-Fajr',         ayahs: 30 },
  { number: 90,  ar: 'البلد',      en: 'Al-Balad',        ayahs: 20 },
  { number: 91,  ar: 'الشمس',      en: 'Ash-Shams',       ayahs: 15 },
  { number: 92,  ar: 'الليل',      en: 'Al-Layl',         ayahs: 21 },
  { number: 93,  ar: 'الضحى',      en: 'Ad-Duha',         ayahs: 11 },
  { number: 94,  ar: 'الشرح',      en: 'Ash-Sharh',       ayahs: 8 },
  { number: 95,  ar: 'التين',      en: 'At-Tin',          ayahs: 8 },
  { number: 96,  ar: 'العلق',      en: 'Al-Alaq',         ayahs: 19 },
  { number: 97,  ar: 'القدر',      en: 'Al-Qadr',         ayahs: 5 },
  { number: 98,  ar: 'البينة',     en: 'Al-Bayyinah',     ayahs: 8 },
  { number: 99,  ar: 'الزلزلة',    en: 'Az-Zalzalah',     ayahs: 8 },
  { number: 100, ar: 'العاديات',   en: 'Al-Adiyat',       ayahs: 11 },
  { number: 101, ar: 'القارعة',    en: 'Al-Qariah',       ayahs: 11 },
  { number: 102, ar: 'التكاثر',    en: 'At-Takathur',     ayahs: 8 },
  { number: 103, ar: 'العصر',      en: 'Al-Asr',          ayahs: 3 },
  { number: 104, ar: 'الهمزة',     en: 'Al-Humazah',      ayahs: 9 },
  { number: 105, ar: 'الفيل',      en: 'Al-Fil',          ayahs: 5 },
  { number: 106, ar: 'قريش',       en: 'Quraysh',         ayahs: 4 },
  { number: 107, ar: 'الماعون',    en: 'Al-Maun',         ayahs: 7 },
  { number: 108, ar: 'الكوثر',     en: 'Al-Kawthar',      ayahs: 3 },
  { number: 109, ar: 'الكافرون',   en: 'Al-Kafirun',      ayahs: 6 },
  { number: 110, ar: 'النصر',      en: 'An-Nasr',         ayahs: 3 },
  { number: 111, ar: 'المسد',      en: 'Al-Masad',        ayahs: 5 },
  { number: 112, ar: 'الإخلاص',    en: 'Al-Ikhlas',       ayahs: 4 },
  { number: 113, ar: 'الفلق',      en: 'Al-Falaq',        ayahs: 5 },
  { number: 114, ar: 'الناس',      en: 'An-Nas',          ayahs: 6 },
];

// $invariants — runtime check, runs once at module load.
if (SURAHS.length !== 114) {
  throw new Error(`SURAHS.length === ${SURAHS.length}, expected 114 (R4 invariant)`);
}
SURAHS.forEach((s, i) => {
  if (s.number !== i + 1) {
    throw new Error(`SURAHS[${i}].number === ${s.number}, expected ${i + 1} (R4 invariant)`);
  }
});

// Spot-checked ayah counts against verified mushaf:
//   Al-Fatiha = 7, Al-Baqarah = 286, Yasin = 83, Al-Mulk = 30, An-Nas = 6.
// Full ayah-count verification against Tanzil ships in Phase 5 with the test suite.
