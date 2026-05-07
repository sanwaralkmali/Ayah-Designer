---
name: Design
description: Audit the current tool's visual design — typography, color, RTL alignment, decorative density, ratio robustness, and edge-case rendering. Run after any change that touches CSS, fonts, themes, or layout.
---

## Design Audit

This is a visual-quality audit for the certificate or verse-poster tool. There is no Storybook or visual-regression test — every finding has to be eyeballed against a real preview, then cited by file:line.

### Inputs

State which file you're auditing (or both):
- `index.html` — the certificate (single fixed A4-landscape design)
- `verse.html` — the poster designer (9 ratios × 17 fonts × 17 themes × 11 corners)

### Checks (work top-to-bottom, cite file:line for every finding)

#### 1. Typography

- **All `FONT_STACK` keys at [verse.html:826](verse.html#L826) match a real Google Fonts family in [verse.html:10](verse.html#L10).** A typo in either side silently falls back to `serif` and the dropdown's per-option font preview lies. Diff the lists.
- **Each font's `leading` value is reasonable for Arabic.** Decorative fonts (`Rakkas`, `Jomhuria`, `Mirza`) need ≥2.4; tight Naskh (`Noto Naskh`, `Tajawal`) is fine at ~1.9. If a verse with `يَ`/`غُ`/`وْ` tashkeel renders with marks colliding into the line above, the `leading` is too tight.
- **Auto-fit binary search ([verse.html:1222](verse.html#L1222)) bottoms out at `VERSE_MIN_PX = 14`.** A very long verse on Story (1080×1920) ratio may force 14px and still overflow. If it does, the `verse-frame` clips silently — that's a bug.
- **Title font (`Aref Ruqaa`) is used only for the certificate title and surah label.** If you find it on body copy, that's wrong.

#### 2. Color & contrast

- **Two distinct color systems** are intentional: `--tulip-purple/--tulip-blue/--gold` (certificate, [index.html:11-16](index.html#L11-L16)) vs `--primary/--accent` (verse, [verse.html:12-18](verse.html#L12-L18)). Don't unify them.
- **Dark-mode handoff at [verse.html:1459-1461](verse.html#L1459-L1461)**: `data-mode="dark"` is set when `bgVal` ∈ `dark-navy`/`dark-solid` or starts with `backgrounds/`. Verify each background-image preset triggers dark mode and the verse text becomes light. A dark bg with dark verse text is an automatic 🔴.
- **Color-palette swatches** (search `[data-theme="..."]` blocks in [verse.html:223-420](verse.html#L223-L420)): for each theme, manually preview verse + surah label + dividers + corners. Themes that look right in light mode but lose contrast in dark mode (or vice versa) need a second `[data-theme="..."][data-mode="dark"]` override.
- **Border colors must come from CSS vars**, never literal hex. A `border: 2px solid #d4af37` instead of `var(--accent)` will not retheme.

#### 3. RTL correctness

- **`dir="rtl"` is set on `<html>`** ([index.html:2](index.html#L2), [verse.html:2](verse.html#L2)). Don't override per-element unless you actually want LTR (e.g. for English transliteration).
- **Tailwind directional classes are physical, not logical, in this codebase.** `mr-*`/`ml-*`/`text-left`/`text-right` are flipped *by RTL*, not by Tailwind. Search for cases where the visual result doesn't match the intent — e.g. an icon meant to sit "after" the title using `mr-2` actually sits to the right (which in RTL is "before").
- **The flipped Quran icon at [verse.html:805](verse.html#L805)** uses a `flip-x` class. If you add a second decorative icon flanking the surah label, it should also be mirrored.
- **Numbers in `verse-num` and rank badge**: confirm Arabic-Indic digits render (`enDigitsToAr` was applied), not ASCII `1, 2, 3`.

#### 4. Decorative density

- **Layered decorations**: outer border + inner border + 4 corner ornaments + top/bottom ornament + 2 dividers + (in certificate) bismillah + corner SVG accents. If you add another, total ≥ 8 — likely too busy. Hide one to add one.
- **The "إظهار" toggles at [verse.html:698-716](verse.html#L698-L716)** (basmala, surah info, ornaments, dividers) must each visibly remove decoration when off. Confirm toggling each one off → the page recomputes layout (auto-fit re-runs) and nothing leaves an empty placeholder.
- **Corner ornaments**: classic SVG L-shape rotates per quadrant ([index.html:86-89](index.html#L86-L89)); ornament/icon variants do *not* rotate ([verse.html:167-177](verse.html#L167-L177)). Verify none of the icon corners look upside-down.

#### 5. Ratio robustness (verse.html only)

For each ratio in [verse.html:85-96](verse.html#L85-L96):

- **A4 portrait/landscape, A3 portrait/landscape, A5 portrait** — print preview must show no blank second page and full bleed within the printer's hardware margin (the `6mm` outer-border inset).
- **Square A4** — content must look balanced, not vertically squeezed.
- **Instagram (1080²)**, **Story (1080×1920)**, **Twitter (1500×500)** — pixel ratios. Twitter at 3:1 is the trap: the verse-frame is very short and tall fonts (`Jomhuria`, `Rakkas`) clip. If the auto-fit forces sub-`14px` text, that's a 🟠 and the user should switch font.
- **Filename generation at [verse.html:1339](verse.html#L1339)** uses surah English name + verse range — confirm it's safe across all ratios (it is ratio-independent, but the test exists in case someone refactors).

#### 6. Edge-case copy

- **Empty student name**: certificate falls back to `placeholder` ('اسم الطالب'/'اسم الطالبة'); verse hides the entire student block ([verse.html:1481-1487](verse.html#L1481-L1487)). Don't break either.
- **Single-ayah** vs **range** vs **non-consecutive list**: paste-handler at [verse.html:1189](verse.html#L1189) builds `1` / `1 - 4` / `1, 3, 5` strings. Verify each renders correctly in `displayVerseNum`.
- **Very long verse** (e.g. Al-Baqarah 282, the longest ayah): auto-fit must not collide with surah label or ornaments.
- **Very short verse** (e.g. الكوثر 1: `إنا أعطيناك الكوثر`): font should grow to `VERSE_MAX_PX = 72`, not stay tiny.

#### 7. Cross-tool consistency

The two tools share assets (`icons/`, ornament tinting, gold accent). They are intentionally **not** visually identical:
- Certificate uses a fixed brand palette (purple/blue + gold), no theming.
- Verse poster is fully themable.
- Both use the same `colored pattern.png` and `ornament.png` icons — if you change the file, both tools rebrand together. That's usually unintended.

### Output format

Group findings by severity:

**🔴 Broken** (visible in normal use, must fix):
- `<file>:<line>` — what's wrong, what it should be.

**🟠 Likely-wrong** (renders fine in default config but breaks at an off-axis combination — specific font × ratio × theme):
- `<file>:<line>` — combination that triggers it.

**🟡 Polish** (nit-level — subtle alignment, contrast borderline, decorative imbalance):
- `<file>:<line>` — suggestion.

**✅ Verified clean**: brief list of what you checked and didn't find issues with — so the user knows what was covered.

End with: did you eyeball this in a real browser, or only read the code? If only read — say so.
