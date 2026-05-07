---
name: God Audit
description: Forensic full-tool audit — religious-content invariants, print/PNG fidelity, RTL/Arabic correctness, asset integrity, CDN risk, and code-level wiring. Run before a release or after a large refactor. Not for small changes — use /verify or /design instead.
---

## God Audit

A no-toolchain static-HTML project has no compiler, linter, or test suite to catch regressions. This audit is the substitute. Run end-to-end; do not skip phases.

### Inputs

State scope:
- `index.html` — the certificate
- `verse.html` — the verse designer
- `both` — full repo

### Phase 1 — Religious-content invariants (🔴 if any fail)

These are non-negotiable. A failure here means a wrong certificate or a wrong Quran rendering ships.

1. **Bismillah present**: `﷽` (`U+FDFD`) appears as the first content of:
   - Certificate inner border, [index.html:197](index.html#L197).
   - Verse poster `basmalaBlock`, [verse.html:771](verse.html#L771).
   If either is missing or relocated, **stop the audit and ask**.
2. **Gender-correct copy is fully paired**. Diff `CERT_COPY.male` and `CERT_COPY.female` at [index.html:301-318](index.html#L301-L318). Every key in one must exist in the other with grammatically-correct conjugation. Specifically check: `placeholder`, `grant`, `participation`, `winner`, `dua`, `rankPrefix`. Adding a new sentence to one without the other will print `"undefined"` on the certificate at runtime.
3. **Surah list integrity**. Open [verse.html:847-961](verse.html#L847-L961):
   - Exactly **114** entries.
   - Each entry has `num` (1-114, sequential), `ar` (Arabic name), `en` (transliteration), `ayahs` (verse count).
   - Each `num === array index + 1` (the code at [verse.html:1340](verse.html#L1340) and [verse.html:1475](verse.html#L1475) does `.find(x => x.num === currentSurahNum)`, but a manual reorder breaks the `currentSurahNum = 1` default).
   - Spot-check 3 random `ayahs` counts against a published mushaf (e.g. Al-Fatiha 7, Al-Baqarah 286, An-Nas 6).
4. **Verse marker handling**. The regex at [verse.html:1178](verse.html#L1178) `[﴾﴿]\s*([\d٠-٩]+)\s*[﴾﴿]` must accept both ﴾ (`U+FD3E`) and ﴿ (`U+FD3F`) brackets in either order, and both ASCII (`1, 2, 3`) and Arabic-Indic (`١, ٢, ٣`) digits. Test by pasting a real ayah from quran.com into the textarea — the markers must vanish and the verse-numbers field auto-fill.

### Phase 2 — Print fidelity (certificate)

5. **`@page` declaration** at [index.html:92-95](index.html#L92-L95): `size: 297mm 210mm; margin: 0`. Don't accept defaults.
6. **`print-color-adjust: exact`** at [index.html:111-113](index.html#L111-L113). Without it, Chrome strips the gold/purple borders on print.
7. **Wrapper dimensions in mm**, not px or %. [index.html:33-34](index.html#L33-L34): `width: 297mm; height: 210mm`. Same for outer-border / inner-border insets at [index.html:46-58](index.html#L46-L58).
8. **`.scale-container` reset in print**: [index.html:107](index.html#L107) sets `transform: none !important`. Without this, the live-preview `scale(0.x)` survives into print and the certificate is shrunk to a corner of the page.
9. **`.no-print` hides the control panel** ([index.html:105](index.html#L105)). Confirm every interactive widget is inside a `.no-print` ancestor. Adding a new widget outside breaks print.

### Phase 3 — PNG export fidelity (verse)

10. **`html2canvas` is loaded** at [verse.html:9](verse.html#L9) with the SRI hash intact. Do not strip the `integrity=` attribute.
11. **`useCORS: true, allowTaint: false`** at [verse.html:1386-1387](verse.html#L1386-L1387). These two together mean any cross-origin image without a CORS header taints the canvas and the export silently fails. Audit every `<img src>` in the page-display area — they must be local (`icons/...`, `backgrounds/...`, `tulip.png`).
12. **The `.scale-container` reset / restore** at [verse.html:1366-1369, 1424-1425](verse.html#L1366-L1369). The export sets `transform: 'none'` and `marginBottom: '0px'` before measuring, then restores. If a future refactor changes the scaling mechanism, this code must be updated in lockstep.
13. **`onclone` handler at [verse.html:1392-1407](verse.html#L1392-L1407)** sets dark-mode and transparent-mode overrides on the cloned DOM. Confirm: dark-mode preserves the `inner-border` translucent dark surface; transparent-mode strips both the page background AND the bg-layer image.
14. **Filename generation** at [verse.html:1339](verse.html#L1339) — the suffix logic (`_web` / `_print` / `_transparent`) must match the three button calls at [verse.html:725-738](verse.html#L725-L738). Adding a fourth export variant requires both sides updated.

### Phase 4 — RTL & Arabic input handling

15. **Digit conversion is centralized**: only `arDigitsToEn` ([verse.html:987](verse.html#L987)) and `enDigitsToAr` ([verse.html:988](verse.html#L988)) handle the conversion. Grep for any other use of `\d` or `[٠-٩]` in JS — it should go through these helpers.
16. **`<html lang="ar" dir="rtl">`** on both files. Removing `dir="rtl"` flips every directional Tailwind class.
17. **Tashkeel preservation**: paste a fully-vocalized ayah (e.g. `بِسْمِ اللَّهِ`) into the verse textarea — the diacritics must survive into the rendered verse. If they get stripped, a `replace(/\W/g)` regex somewhere is the culprit.

### Phase 5 — Asset integrity

18. **Every `<img src="...">` and `url(...)` reference in CSS resolves to a file that exists.** Run:
    ```
    git ls-files | grep -E '\.(png|jpg|jpeg|svg|ico)$'
    ```
    Then grep both HTML files for `src=` and `url(` and cross-check. Missing assets render as broken-image icons in the printout.
19. **`tulip.png` is certificate-only** ([index.html:203](index.html#L203)). It should not appear in `verse.html`. Inversely, the 5 `backgrounds/` images are verse-only.
20. **Favicon is wired**: `<link rel="icon" type="image/x-icon" href="logo.ico">` at [index.html:7](index.html#L7) and [verse.html:7](verse.html#L7).

### Phase 6 — CDN dependency risk

21. **Tailwind CDN** ([index.html:8](index.html#L8), [verse.html:8](verse.html#L8)): `cdn.tailwindcss.com` (no version pin). The browser-JIT mode is officially marked **not for production** by Tailwind. Note this as a 🟡 — the user has accepted the trade-off, but flag if Tailwind ever changes the contract.
22. **html2canvas 1.4.1 with SRI hash** ([verse.html:9](verse.html#L9)). Pinned. If you need to upgrade, also regenerate the integrity hash.
23. **Google Fonts list** at [verse.html:10](verse.html#L10) — every `family=...&` entry must correspond to a `FONT_STACK` key at [verse.html:826](verse.html#L826). Diff the two lists. A typo means the font silently falls back to `serif`.

### Phase 7 — Code wiring (DOM ↔ JS)

24. **Every `getElementById('X')` matches an element with `id="X"`** in the same file. Grep both sides; mismatches print `Cannot read properties of null` only when the user clicks the wrong widget.
25. **Every `oninput="fn()"` / `onchange="fn()"` / `onclick="fn()"` references a function defined in the inline script.** Adding `onchange="updateConfig()"` and forgetting to define `updateConfig` is a silent bug because errors thrown from inline handlers don't break other handlers.
26. **Event handlers don't accidentally conflict.** [verse.html:1531-1533](verse.html#L1531-L1533): the surah-search input has `keydown` handler for Escape only. Adding Tab/Enter handling there must not break the existing flow.

### Phase 8 — Accessibility floor

27. **Decorative images** (corners, dividers, ornaments) have `alt=""` — confirmed at e.g. [verse.html:776, 791, 805](verse.html#L776). Don't add alt-text to ornaments; screen readers should skip them.
28. **The surah combobox** has `role="combobox" aria-autocomplete="list" aria-controls="surahList" aria-expanded="false"` ([verse.html:516-523](verse.html#L516-L523)). Verify `aria-expanded` actually flips when the list opens/closes.
29. **Form labels** are paired (`<label for="X">`). Spot-check 5 inputs.
30. **Color contrast**: in light mode, gray verse-num text on white is ~3:1. Borderline for WCAG AA on small text. Note as 🟡 unless the user wants to fix.

### Output format

Group findings strictly:

**🔴 Broken / Unsafe** (religious-content failure, print/PNG broken, runtime error path):
- `<file>:<line>` — what fails, how to reproduce, why it matters.

**🟠 Risk** (currently working but one refactor away from breaking, or fails on a specific config):
- `<file>:<line>` — the fragile contract.

**🟡 Hygiene** (no functional impact today; cleanup or accessibility polish):
- `<file>:<line>` — observation.

**✅ Verified clean**: explicit list of phases passed.

**Coverage statement**: which phases (1-8) were actually run, and which were skipped (and why).

### What this audit is NOT for

- Single-file diffs (use `/verify`).
- Visual nits in one tool (use `/design`).
- A refactor design review — that's an interactive conversation, not a checklist.
