// R7 invariant — the ONE place Arabic-Indic ↔ ASCII digit conversion lives.
// Every regex over user input that might contain Arabic-Indic digits goes
// through `arDigitsToEn` FIRST, or matches both digit families explicitly
// (e.g. /[\d٠-٩]/). A stray `\d` against Arabic input silently
// fails to match; that's the bug class this module exists to prevent.

const AR_TO_EN: Readonly<Record<string, string>> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
};

const EN_TO_AR: Readonly<Record<string, string>> = {
  '0': '٠', '1': '١', '2': '٢', '3': '٣', '4': '٤',
  '5': '٥', '6': '٦', '7': '٧', '8': '٨', '9': '٩',
};

/** `'٤٢' → '42'`. Non-digit characters pass through unchanged. */
export function arDigitsToEn(s: string): string {
  return s.replace(/[٠-٩]/g, (d) => AR_TO_EN[d] ?? d);
}

/** `42 → '٤٢'` / `'42' → '٤٢'`. Non-digit characters pass through unchanged. */
export function enDigitsToAr(n: string | number): string {
  return String(n).replace(/[0-9]/g, (d) => EN_TO_AR[d] ?? d);
}

/** Match any digit in either family. Use sparingly — prefer arDigitsToEn + /\d/. */
export const ANY_DIGIT_RE = /[\d٠-٩]/;
