# Legacy Behaviors — Forensic Catalogue

The two source-of-truth files are [index.html](../legacy/index.html) (390 lines) and [verse.html](../legacy/verse.html) (1546 lines). This document treats them as *specification of working behavior*, not as code to port. Every entry below either becomes a regression target in Phase 8 (`preserve`), a bug fix in the rebuild (`fix`), or is intentionally dropped (`drop`). The classification matrix is in [preserve-fix-drop.md](preserve-fix-drop.md).

Cross-referenced against the god-audit findings — each "verified clean" item is tagged `🟢 audit:phase-N`.

---

## §0. Permanent invariants

These are P0 rules that govern the rebuild's correctness. They are violated only at the cost of shipping wrong sacred text or a corrupted regression baseline. Each has a CI gate.

### The corpus-install rule

> **Any sacred text, load-bearing reference data, or asset that appears in user-facing output travels through bytes-only paths — `curl`, `git`, file-system reads, signed-URL streams — and never through an LLM intermediary, including Claude in any future agent loop. WebFetch, MCP servers that "helpfully" normalize text, and any tool whose output passes through a model summarizer are excluded from the corpus install path. CI re-runs `sha256sum -c data/quran-corpus.sha256.txt` on every build; mismatch fails the build.**

**Origin:** during Phase-1 verse-citation verification, `WebFetch` against alquran.cloud's Tanzil-Uthmani mirror returned U+06D6 (`ۖ` — small high seen waqf mark) as U+2316 (`⌖` — position indicator) for Q. 20:46. A single character drift in the corpus would silently break the regression baseline and could ship on a school certificate. The mutation came from the LLM that summarises WebFetch responses — not from the API, the network, or the file system.

**Why it generalizes beyond Tanzil:**

- Today: Tanzil corpus.
- Tomorrow: hadith collections, dua lists, school name spellings, donor names on certificates.
- The next time someone "helpfully" runs Arabic text through a normalizer-shaped tool, the same class of corruption resurfaces. The rule says no, structurally — bytes only.

**What counts as a bytes-only path:**

| Allowed | Disallowed |
|---|---|
| `curl -fsSL` or `wget` to file | `WebFetch` (LLM-summarising) |
| `git clone` / `git lfs pull` | Any MCP server that "cleans" text |
| `fs.readFile` / `fs.access` | Any agent loop that reads then re-emits text |
| Signed-URL stream from Supabase | Tools that re-encode characters at any layer |
| `node:crypto` checksum verification | Pasted-from-chat assertions |

**The CI gate.** `tooling/check-corpus-checksum.sh` runs in `next build`'s prebuild step and on every CI job:

```bash
#!/usr/bin/env bash
set -euo pipefail
sha256sum -c data/quran-corpus.sha256.txt
# Mismatch → exit 1, build fails.
```

This is **R11** in the invariant ladder ([preserve-fix-drop.md](preserve-fix-drop.md)).

### Other R-series invariants (one-line index)

Full text in [preserve-fix-drop.md](preserve-fix-drop.md) — listed here for navigation:

| # | Invariant |
|---|---|
| R1 | Bismillah at top of every certificate |
| R2 | Bismillah default-on for verse cards |
| R3 | `CERT_COPY` gendered, 6 keys × 2, type-level enforcement |
| R4 | 114-entry surah index, sequential, ayah counts == Tanzil |
| R5 | No hand-typed verse text in the render path |
| R6 | `AYAH_MARKER_RE` accepts both bracket orderings + both digit families |
| R7 | `arDigitsToEn` / `enDigitsToAr` central; no stray `\d` over user/verse text |
| R8 | No `\W` / `\s+` over verse text in the render path |
| R9 | Cert title color swap purple↔gold for participation↔winner |
| R10 | Reference-image citations re-derived from corpus, never asserted from memory |
| R11 | **The corpus-install rule** (above) |
| R12 | Reference DOM `innerText` matches `imageText` modulo `TANZIL_ONLY_GLYPHS` allow-list |

---

## §0a. Files in scope

| File | Purpose | Lines | Self-contained |
|---|---|---|---|
| [index.html](../legacy/index.html) | School certificate | 390 | yes (inline `<style>` + `<script>`) |
| [verse.html](../legacy/verse.html) | Verse-card designer | 1546 | yes (inline `<style>` + `<script>`) |

Both render with `<html lang="ar" dir="rtl">` ([index.html:2](../legacy/index.html#L2), [verse.html:2](../legacy/verse.html#L2)). 🟢 audit:phase-4 invariant.

---

## §1. Embedded datasets

Every dataset lives inline as a JS literal in the source. Phase 1 has extracted each to `migration/data/*.json`.

| Dataset | Source | Extracted to | Size |
|---|---|---|---|
| `CERT_COPY` | [index.html:301-318](../legacy/index.html#L301-L318) | `data/cert-copy.json` | 2 genders × 6 keys |
| `SURAHS` | [verse.html:847-961](../legacy/verse.html#L847-L961) | `data/surahs.json` | 114 entries |
| `FONT_STACK` | [verse.html:826-844](../legacy/verse.html#L826-L844) | `data/font-stack.json` | 17 verse fonts |
| `PRESETS` | [verse.html:967-981](../legacy/verse.html#L967-L981) | `data/presets.json` | 14 presets |
| theme palettes | [verse.html:336-353](../legacy/verse.html#L336-L353) | `data/palettes.json` | 18 themes |
| `AYAH_MARKER_RE` | [verse.html:1178](../legacy/verse.html#L1178) | preserved as-is in `lib/ayah-markers.ts` | regex |
| level options | [index.html:151-153](../legacy/index.html#L151-L153) | `data/cert-copy.json` `$levels` | 3 levels |
| ratio sizes | [verse.html:85-96, 1050-1059](../legacy/verse.html#L85-L96) | `data/backgrounds.json` `ratios` | 9 ratios |
| corner ornaments | [verse.html:155-165](../legacy/verse.html#L155-L165) | `data/backgrounds.json` `cornerOrnaments` | 11 options |

---

## §2. Certificate behaviors (`index.html`)

### §2.1 Inputs (control panel — `.no-print`)

| ID | Type | Default | Update path | Source |
|---|---|---|---|---|
| `studentName` | text | `أحمد محمد عبدالله` | `oninput → updateCertificate()` | [index.html:137](../legacy/index.html#L137) |
| `gender` | select | `male` | `onchange → updateCertificate()` | [index.html:142-145](../legacy/index.html#L142-L145) |
| `level` | select | `الأول` | `onchange → updateCertificate()` | [index.html:150-154](../legacy/index.html#L150-L154) |
| `certType` | select | `participation` | `onchange → updateCertificate()` | [index.html:159-163](../legacy/index.html#L159-L163) |
| `dateInput` | date | today (computed at boot, [index.html:295-298](../legacy/index.html#L295-L298)) | `onchange → updateCertificate()` | [index.html:168](../legacy/index.html#L168) |
| (print button) | button | — | `onclick → window.print()` | [index.html:172](../legacy/index.html#L172) |

> 🟠 `<label>` elements at [index.html:136, 141, 149, 158, 167](../legacy/index.html#L136) lack `for=` attributes. **Fix in rebuild.**

### §2.2 Render targets

| Slot | DOM id | Update site |
|---|---|---|
| Title text + color | `displayTitle` | [index.html:344-355](../legacy/index.html#L344-L355) — `participation` → purple `شهـادة شكـر وتقديـر`; otherwise → gold `شهـادة تفـوق وحفـظ` |
| Grant line | `displayGrantLine` | [index.html:330](../legacy/index.html#L330) — `copy.grant` |
| Student name | `displayName` | [index.html:328](../legacy/index.html#L328) |
| Reason line | `displayReason` | [index.html:346, 351](../legacy/index.html#L346) — `copy.participation` or `copy.winner` |
| Level pill | `displayLevel` | [index.html:329](../legacy/index.html#L329) |
| Rank badge wrap | `rankBadge` | shown when `certType !== 'participation'` |
| Rank value | `displayRank` | [index.html:357](../legacy/index.html#L357) — `'الأول'` or `'الثاني'` |
| Du'aa | `displayDua` | [index.html:331](../legacy/index.html#L331) — `copy.dua` |
| Date | `currentDate` | [index.html:336-337](../legacy/index.html#L336-L337) — `toLocaleDateString('ar-EG', {year, month: 'long', day})` |

### §2.3 Title-color swap (load-bearing)

[index.html:348](../legacy/index.html#L348) and [index.html:355](../legacy/index.html#L355) call `classList.replace(..., ...)` to flip the title color between purple (`var(--tulip-purple)`) and gold (`var(--gold)`). Removing the swap removes the *only visual cue* that a printed cert is participation vs winner. **Preserve.**

### §2.4 Print path

| Rule | Source | Why |
|---|---|---|
| `@page { size: 297mm 210mm; margin: 0 }` | [index.html:92-95](../legacy/index.html#L92-L95) | A4 landscape, no browser margin. 🟢 audit:phase-2 |
| `print-color-adjust: exact` | [index.html:111-113](../legacy/index.html#L111-L113) | Chrome would otherwise strip gold/purple borders. 🟢 audit:phase-2 |
| `.scale-container { transform: none !important }` (print only) | [index.html:107](../legacy/index.html#L107) | Without it, the live-preview `scale(0.x)` survives into print and the cert shrinks to a corner. 🟢 audit:phase-2 |
| `.no-print { display: none !important }` (print only) | [index.html:105](../legacy/index.html#L105) | Hides the entire control bar. 🟢 audit:phase-2 |
| `width/height: 297mm/210mm` on `body` (print only) | [index.html:101-102](../legacy/index.html#L101-L102) | Forces the document to fill the page box. |
| `box-shadow: none` on cert (print only) | [index.html:109](../legacy/index.html#L109) | Removes the screen-only drop-shadow when printed. |

### §2.5 Live-preview scaling

[index.html:366-378](../legacy/index.html#L366-L378) — `fitCertificateToViewport()` measures the natural width, computes `scale = min(1, available / natural)`, applies `transform: scale(s)`, then sets `marginBottom = (s − 1) × offsetHeight` so the visual bottom matches. Re-runs on `load` and `resize`.

### §2.6 Print-time title clear

[index.html:380-388](../legacy/index.html#L380-L388) — `beforeprint` blanks `document.title` to `' '` so the browser's print header doesn't leak `"شهادات مسابقة..."`; `afterprint` restores. **Preserve in rebuild.**

---

## §3. Verse-designer behaviors (`verse.html`)

### §3.1 Inputs

| ID | Type | Default | Update path | Source |
|---|---|---|---|---|
| `presetSelect` | select | `''` (مخصَّص) | `onchange → handlePresetSelect()` | [verse.html:493](../legacy/verse.html#L493) |
| `verseText` | textarea | Al-Fatiha 1–4 | `oninput → updatePage()`; `onpaste → handleVersePaste(e)` | [verse.html:504-508](../legacy/verse.html#L504-L508) |
| `surahSearch` | text (combobox) | `1 — الفاتحة — Al-Fatiha` | `focus / input / keydown(Esc)` listeners attached in `initSurahCombobox()` | [verse.html:516-525](../legacy/verse.html#L516-L525) |
| `verseNumbers` | text | `١ - ٤` | `oninput → updatePage()` | [verse.html:530](../legacy/verse.html#L530) |
| `studentName` | text | `''` | `oninput → updatePage()` | [verse.html:538](../legacy/verse.html#L538) |
| `fontSelect` | select | `amiri` | `onchange → updatePage()` | [verse.html:545-565](../legacy/verse.html#L545-L565) |
| `bgSelect` | select | `none` | `onchange → updatePage()` | [verse.html:573-588](../legacy/verse.html#L573-L588) |
| `colorTheme` | select | `green` | `onchange → updatePage()` | [verse.html:593](../legacy/verse.html#L593) |
| `frameSelect` | select | `ornamental` | `onchange → updatePage()` | [verse.html:626-630](../legacy/verse.html#L626-L630) |
| `ratioSelect` | select | `portrait` | `onchange → updatePage()` | [verse.html:635-649](../legacy/verse.html#L635-L649) |
| `cornerSelect` | select | `classic` | `onchange → updatePage()` | [verse.html:654-666](../legacy/verse.html#L654-L666) |
| `fontSizeSlider` | range 14–72 | 40 | `oninput → handleManualFontSize()` | [verse.html:678](../legacy/verse.html#L678) |
| `lineHeightSlider` | range 1.3–3.2 step 0.05 | 2.2 | `oninput → handleManualLineHeight()` | [verse.html:690](../legacy/verse.html#L690) |
| `fontSizeReset` / `lineHeightReset` | button | disabled when auto | `onclick → resetFontSize() / resetLineHeight()` | [verse.html:680, 692](../legacy/verse.html#L680) |
| `showBasmala` | checkbox | checked | `onchange → updatePage()` | [verse.html:701](../legacy/verse.html#L701) |
| `showSurahInfo` | checkbox | checked | `onchange → updatePage()` | [verse.html:705](../legacy/verse.html#L705) |
| `showOrnaments` | checkbox | checked | `onchange → updatePage()` | [verse.html:709](../legacy/verse.html#L709) |
| `showDividers` | checkbox | checked | `onchange → updatePage()` | [verse.html:713](../legacy/verse.html#L713) |
| (print button) | button | — | `onclick → window.print()` | [verse.html:720](../legacy/verse.html#L720) |
| `btnWeb` | button | — | `onclick → exportPNG({ width: 1080, transparent: false, variant: 'web' })` | [verse.html:725](../legacy/verse.html#L725) |
| `btnPrint` | button | — | `onclick → exportPNG({ width: 3000, transparent: false, variant: 'print' })` | [verse.html:730](../legacy/verse.html#L730) |
| `btnTransparent` | button | — | `onclick → exportPNG({ width: 1080, transparent: true, variant: 'transparent' })` | [verse.html:735](../legacy/verse.html#L735) |

> Form labels in this file all have `for=` attributes — 🟢 audit:phase-8.

### §3.2 Designer canvas DOM

```
#pageDisplay  .page-wrapper
  data-theme   = green | blue | purple | ...
  data-bg      = none | parchment | cream | dark-navy | dark-solid | backgrounds/background-N.jpg
  data-ratio   = portrait | landscape | square | a3-portrait | a3-landscape | a5-portrait | instagram | story | twitter
  data-frame   = ornamental | geometric | none
  data-corner  = classic | ornament | colored-star | outline-star | rosette | gold-star | islamic-star | bismillah | rub-el-hizb | mihrab | none
  data-mode    = light | dark    (auto-derived from data-bg)
  ├── .bg-layer
  │     ├── img#bgImage          (src set by JS to backgrounds/<name>.jpg or empty)
  │     └── .bg-overlay          (rgba(0,0,0,0.40) — for legibility on photo bgs)
  ├── .outer-border
  ├── .corner-tl / .corner-tr / .corner-bl / .corner-br
  └── .inner-border
        ├── img#topOrnament       (icons/ornament.png — toggleable)
        ├── #basmalaBlock
        │     ├── .basmala "﷽"
        │     └── .divider.divider-top
        ├── .verse-frame
        │     └── p#displayVerse  (the Quran text)
        ├── #surahInfoBlock
        │     ├── .divider.divider-bottom
        │     └── img.quran + p#displaySurah + p#displayVerseNum + img.quran.flip-x
        ├── #studentBlock         (.hidden until name typed)
        │     ├── .student-label "حفظ وتلاوة الطالب/ـة"
        │     └── p#displayStudent
        └── #bottomOrnamentWrap   (icons/ornament.png — toggleable)
```

> The DOM tree above **is** the export structure (the brief's "no parallel rendering tree" rule). The rebuild's `<DesignerCanvas>` component must serialize to this same shape so existing CSS rules can be reused.

### §3.3 Theme cascade

The theme is a CSS-vars override on `#pageDisplay`:
```css
.page-wrapper[data-theme="forest"] { --primary: #14532d; --primary-light: #15803d; --accent: #b8860b; }
```
Frame/border/text-color rules read from `var(--primary)` and `var(--accent)`. Switching `data-theme` on the wrapper retints the entire card without re-rendering the children. **Preserve.**

### §3.4 Dark-mode auto-derivation

[verse.html:1459-1461](../legacy/verse.html#L1459-L1461):
```js
const darkBgs = ['dark-navy', 'dark-solid'];
const isDarkMode = darkBgs.includes(bgVal) || bgVal.startsWith('backgrounds/');
page.dataset.mode = isDarkMode ? 'dark' : 'light';
```

When dark-mode is on, `verse.html:295` forces `verse-text` color to `#fff`. The `.inner-border` becomes a translucent dark surface (`rgba(0,0,0,0.25)` + `backdrop-filter: blur(2px)`). 🟢 audit:phase-3.

> The reference outputs (lamar/layal/shatha) show **white panels with colored verse-text on photo backgrounds** — the *opposite* of the legacy dark-mode behavior. The rebuild's verse layout breaks from this auto-derivation and uses the `paletteHints` from `backgrounds.json` instead. Both modes are preserved as user-selectable options.

### §3.5 Auto-fit verse-text to frame (binary search)

[verse.html:1222-1257](../legacy/verse.html#L1222-L1257) — `fitVerseToFrame()`:
1. Measure available H/W of `.verse-frame` (clientHeight − vertical padding; clientWidth − horizontal padding).
2. If `manualFontSize !== null`, apply user value and bail.
3. Binary search font-size in `[14px, 72px]` for 14 iterations. Fit metric: `verse.scrollHeight ≤ availH && verse.scrollWidth ≤ availW`.
4. `Math.floor(lo)` is the final size. Persist as `lastAutoFontSize` for the UI label.

Driven by `scheduleFit()` ([verse.html:1259-1265](../legacy/verse.html#L1259-L1265)) which `requestAnimationFrame`-debounces. Re-runs on `updatePage()` and `resize`.

> **Critical for the rebuild:** the binary search reads `verse.scrollWidth/Height` *after* the new font-size is committed to the DOM, which only works because the loop runs synchronously between frames. A naïve React port using state + effects will introduce frame lag and produce inconsistent fits. Implementation in the rebuild must use a `useLayoutEffect` + ref-based mutation pattern, not `useState`.

### §3.6 Manual override pattern

`manualFontSize` and `manualLineHeight` are nullable globals ([verse.html:1213-1215](../legacy/verse.html#L1213-L1215)). `null` means *auto*. Sliders set the value; "تلقائي" buttons reset to `null`. The auto state shows the most recent computed value as a hint. **Preserve the tri-state UX (auto / manual / reset).**

### §3.7 Verse-marker paste handling

`AYAH_MARKER_RE = /[﴾﴿]\s*([\d٠-٩]+)\s*[﴾﴿]/g` ([verse.html:1178](../legacy/verse.html#L1178)) accepts both bracket orientations and both digit families. 🟢 audit:phase-1 + phase-4.

`extractAyahMarkers(text)` returns `{ cleaned, numbers }`. `cleaned` collapses any whitespace runs to a single space. **Watch for tashkeel:** the brief forbids `\W` and `\s+` over verse text in the *render path*. The legacy DOES collapse `\s+` here, but that's during *paste extraction*, not during render. The marker positions and digits are preserved; the inter-word spaces collapsing is acceptable because Arabic word boundaries don't carry whitespace meaning. **Preserve.**

`buildVerseRangeString(nums)` ([verse.html:1189-1196](../legacy/verse.html#L1189-L1196)) returns `'٥'` for one number, `'١ - ٧'` for consecutive runs, `'١، ٣، ٥'` for non-consecutive. **Preserve.**

### §3.8 Combobox

[verse.html:1079-1145](../legacy/verse.html#L1079-L1145) — `filterSurahs(query)` searches by Arabic name (substring), English transliteration (case-insensitive substring), or surah number (digit substring after Arabic→ASCII conversion). The combobox is wired with `role="combobox"`, `aria-autocomplete="list"`, `aria-controls`, `aria-expanded` flipped on every open/close path. 🟢 audit:phase-8.

> Note the `mousedown` handler on items at [verse.html:1103](../legacy/verse.html#L1103) uses `event.preventDefault()` to keep the input from blurring before the click is registered. Replicate this in the rebuild's combobox or the click silently fails.

### §3.9 Verse-number range validation

[verse.html:1152-1175](../legacy/verse.html#L1152-L1175) — `validateVerseNumbers()`:
- Resolves max via `SURAHS.find(x => x.num === currentSurahNum).ayahs`.
- Converts user input via `arDigitsToEn`, then `match(/\d+/g)`, then maps to numbers.
- Any `n < 1 || n > max` → input red, hint shows max in Arabic-Indic.

The pattern goes through `arDigitsToEn` first → `\d+` after. 🟢 audit:phase-4 invariant.

### §3.10 Print-page-size dynamic style

[verse.html:1048-1074](../legacy/verse.html#L1048-L1074) — `updatePrintPageSize(ratio)` *creates* a `<style id="dynamicPrintSize">` tag and rewrites it on every ratio change:
```css
@page { size: ${w} ${h}; margin: 0; }
@media print {
  html, body { width: ${w}; height: ${h}; }
}
```

> 🟠 **Conflict with the static rule** at [verse.html:315](../legacy/verse.html#L315) (`@page { size: 210mm 297mm; margin: 0; }`). The dynamic rule comes later in the cascade and wins, but the static rule is dead weight that ships in every build and creates print bugs if the dynamic injection is delayed. **Fix:** drop the static rule entirely; rely on the dynamic style which is created during `updatePage()` on boot ([verse.html:1543](../legacy/verse.html#L1543)). Or: if the rebuild uses Playwright/jsPDF (server-side) for PDF, drop both — `@page` is irrelevant when capture goes through `page.pdf({format:'A4'})` or `jsPDF`.

### §3.11 PNG export pipeline (the heart of bulk personalization)

`exportPNG({ width, transparent, variant })` at [verse.html:1357-1428](../legacy/verse.html#L1357-L1428):

1. Save current `wrap.style.transform` and `page.style.marginBottom` ([1366-1367](../legacy/verse.html#L1366-L1367)).
2. Reset both to `'none'`/`'0px'` so html2canvas measures the natural page size, not the scaled one ([1368-1369](../legacy/verse.html#L1368-L1369)).
3. `await new Promise(r => requestAnimationFrame(r))` to let layout settle.
4. Read `naturalWidth = page.offsetWidth`. Bail if 0.
5. Set busy UI; disable export buttons.
6. Call `html2canvas(page, {...})` with:
   - `scale: width / naturalWidth` (so the output matches the requested pixel width regardless of source ratio)
   - `backgroundColor: transparent ? null : '#ffffff'`
   - `useCORS: true, allowTaint: false` 🟢 audit:phase-3
   - `imageTimeout: 15000`
   - `windowWidth/Height: naturalWidth/page.offsetHeight`
   - `onclone(doc)`: applies dark-mode and transparent overrides on the cloned DOM ([1392-1407](../legacy/verse.html#L1392-L1407)).
7. Trigger download via `<a href="data:image/png;base64,...">`.
8. **Restore** `wrap.style.transform` and `page.style.marginBottom` in `finally` ([1424-1425](../legacy/verse.html#L1424-L1425)).
9. Toggle busy UI off.

> 🟢 audit:phase-3 — the **scale-container reset/restore handshake** is essential. The brief's Phase 4 calls this out by line ref. The rebuild's `<DesignerCanvas>` capture wrapper must implement the equivalent pattern using the same save/reset/await-rAF/capture/restore order — and it must be reentrant (bulk export iterates this for every CSV row).

### §3.12 onclone overrides

[verse.html:1392-1407](../legacy/verse.html#L1392-L1407):
- If `data-mode === 'dark'` → set inner-border `backgroundColor: rgba(0,0,0,0.42)` on the *clone* (not the live DOM). Without this, the screen blur is captured as a flat color and looks wrong.
- If `transparent` → kill `pageDisplay.backgroundColor`, hide `.bg-layer`, kill inner-border background and `backdrop-filter`.

> The rebuild does the equivalent via `html-to-image`'s `style` option (which applies CSS overrides during capture without needing an `onclone`-style hook): pass `style: { backgroundColor: ... }` and either CSS class toggles or pre-capture state mutations.

### §3.13 Filename generation

[verse.html:1331-1347](../legacy/verse.html#L1331-L1347) — `generateFilename(suffix)`:
- Surah English name as the prefix.
- Verse part: digits/comma/dash only after `arDigitsToEn`.
- Suffix: `_web` | `_print` | `_transparent`.

For the rebuild, `<dedicatee>` slot from CSV becomes the prefix. Slug is Latin-safe (per the brief's Phase 5.4); original Arabic preserved in the bulk-ZIP `manifest.json`.

### §3.14 Live-preview scaling (mirrors §2.5)

[verse.html:1511-1521](../legacy/verse.html#L1511-L1521) — `fitPageToViewport()`. Same shape as cert. **Preserve as a single shared util in the rebuild's `<DesignerCanvas>`.**

### §3.15 Show/hide toggles

[verse.html:1490-1501](../legacy/verse.html#L1490-L1501) — four checkboxes flip `.hidden` on `basmalaBlock`, `surahInfoBlock`, `topOrnament`, `bottomOrnamentWrap`, plus all `.divider-top, .divider-bottom`.

> 🔴 **Religious invariant:** the basmala-block toggle is only safe because the basmala may legitimately be omitted from a card that *starts mid-verse* or shows a hadith etc. The Bismillah is still required at the top of every cert and as the default for verse cards (legacy behavior — boot state has `showBasmala: checked`). 🟢 audit:phase-1.

---

## §4. Shared utilities

| Utility | Location | Behavior |
|---|---|---|
| `arDigitsToEn(s)` | [verse.html:987](../legacy/verse.html#L987) | `'٠-٩' → '0-9'` |
| `enDigitsToAr(n)` | [verse.html:988](../legacy/verse.html#L988) | `'0-9' → '٠-٩'` |
| `slugifyArabic(s)` | [verse.html:1332-1337](../legacy/verse.html#L1332-L1337) | Unicode L+N preservation, max 40 chars, fallback `'verse'` |

The rebuild centralises these in `lib/arabic-digits.ts` — every regex over user/verse input goes through one of them or matches both digit families explicitly. 🟢 audit:phase-4.

---

## §5. Audit-as-regression registry

Every "verified clean" item from the god-audit becomes a Phase-8 test. The rebuild ships only when each is green.

| # | Phase | Test name | Source location | Test type |
|---|---|---|---|---|
| 1 | 1 | `bismillah-present-on-cert` | [index.html:197](../legacy/index.html#L197) | DOM snapshot |
| 2 | 1 | `bismillah-present-on-verse-card-default` | [verse.html:772](../legacy/verse.html#L772) | DOM snapshot |
| 3 | 1 | `cert-copy-keys-paired` | [index.html:301-318](../legacy/index.html#L301-L318) | type-level (`tsc --noEmit`) |
| 4 | 1 | `surahs-114-and-sequential` | [verse.html:847-961](../legacy/verse.html#L847-L961) | unit (assert `length===114 && every(s.number===i+1)`) |
| 5 | 1 | `surahs-ayah-counts-match-tanzil` | corpus-derived | unit (cross-check against Tanzil JSON SHA) |
| 6 | 1 | `ayah-marker-regex-both-orderings-both-digits` | [verse.html:1178](../legacy/verse.html#L1178) | unit (paste-fixture matrix) |
| 7 | 2 | `print-page-A4-landscape-mm` | [index.html:92-95](../legacy/index.html#L92-L95) | computed-style + headless-PDF dimension |
| 8 | 2 | `print-color-adjust-exact` | [index.html:111-113](../legacy/index.html#L111-L113) | computed-style |
| 9 | 2 | `print-scale-container-cleared` | [index.html:107](../legacy/index.html#L107) | print-mediated computed-style |
| 10 | 2 | `print-no-print-class-hides-controls` | [index.html:105](../legacy/index.html#L105) | DOM snapshot in print media |
| 11 | 3 | `export-handshake-restores-transform` | [verse.html:1366-1369, 1424-1425](../legacy/verse.html#L1366-L1369) | unit on `<DesignerCanvas>` capture wrapper |
| 12 | 3 | `export-onclone-dark-and-transparent` | [verse.html:1392-1407](../legacy/verse.html#L1392-L1407) | image-diff against expected variants |
| 13 | 3 | `export-filename-suffixes-match-buttons` | [verse.html:725-738, 1410-1412](../legacy/verse.html#L725-L738) | unit |
| 14 | 4 | `html-lang-ar-dir-rtl` | [index.html:2](../legacy/index.html#L2), [verse.html:2](../legacy/verse.html#L2) | DOM attr assert |
| 15 | 4 | `digit-conversion-centralized` | [verse.html:987-988](../legacy/verse.html#L987-L988) | static check (grep for stray `\d` over user-text — no offenders allowed outside `lib/arabic-digits.ts`) |
| 16 | 4 | `tashkeel-preserved-through-paste-and-render` | render path | unit on a 200-verse fixture |
| 17 | 5 | `every-asset-resolves` | catalogues | build-time `fs.access` |
| 18 | 6 | `no-runtime-cdn-fetches-during-print-or-export` | none | DevTools-recorded HAR + integration test |
| 19 | 7 | `every-getElementById-resolves` | both files | static check (`tsc` + jsdom test) |
| 20 | 7 | `inline-handlers-resolve` | both files | N/A in rebuild — handlers are React props, statically typed |
| 21 | 8 | `decorative-images-have-empty-alt` | various | DOM-attr unit |
| 22 | 8 | `combobox-aria-expanded-tracks-state` | [verse.html:1115, 1124, 1133, 1143](../legacy/verse.html#L1115) | a11y unit |
| 23 | 8 | `form-labels-paired` | both files | a11y unit + Phase-7 fix to index.html port |
| 24 | 1 (P0) | `reference-citations-match-corpus` | [`references/manifest.json`](references/manifest.json) | unit — for each entry, assert `getVerse(surah, ayah).text === entry.tanzilText`; catches the memory-asserted-citation bug class that hit Phase-1 v1 (layal mis-cited as 46:30, shatha as 26:15). **P0 alongside R1–R6.** |
| 25 | 1 (P0) | `reference-rendered-text-matches-image-via-corpus` | references + corpus | unit — for each entry, render the verse-card with the manifest's `layout` params; compare the rendered DOM `innerText` against `entry.imageText` (or first-N-words for `excerpt: true`). The image-text and corpus-text are allowed to differ on font-stripped marks (dagger-alif U+0670, waqf marks U+06D6–U+06D8); allow-list documented in Phase 3. |

---

## §6. Quick-reference matrix — legacy bug → rebuild fix

| Legacy issue | Severity | Rebuild fix |
|---|---|---|
| `<img src="quran.png">` 404 | 🔴 | `next/image src="/icons/quran.png"`, build-time `fs.access` |
| `<img src="colored pattern.png">` 404 ×2 | 🔴 | rename to `colored-pattern.png` (kill the space), build-time `fs.access` |
| `<img src="ornament.png">` 404 | 🔴 | `next/image src="/icons/ornament.png"`, build-time `fs.access` |
| `via.placeholder.com` `onerror` hot-link | 🟠 | drop the `onerror`; missing logo renders as visible empty box |
| static + dynamic `@page` rules conflict | 🟠 | rebuild uses jsPDF (per Mathlogame) — `@page` becomes irrelevant; if `window.print()` is offered as a PDF fallback, only the dynamic style is generated, no static fallback |
| `<label>` without `for=` ×5 | 🟡 | shadcn `<Label htmlFor>` everywhere |
| `<img src="">` empty-src on bg-layer | 🟡 | conditional render: only mount `<img>` when `src` is non-empty |
| Verse-num gray on white ~3:1 | 🟡 | re-tune to AA-compliant gray on every palette; lock with axe-core test |
| Inconsistent `alt` on Quran icon vs ornaments | 🟡 | rule: decorative=`""`, informative=real alt — applied globally |
| Tailwind CDN unpinned | 🟡 | local `tailwindcss ^3.3` matching Mathlogame; postcss config |
| 17 verse fonts (overkill, sans-serif fonts break tashkeel) | 🟡 | curate to 5 Quran-safe verse fonts + 2 UI fonts (see `font-stack.json` `$rebuildPlan`) |

---

## §7. Phase-1 deliverables completed

- ✅ `migration/data/surahs.json` (114 entries, $invariants documented)
- ✅ `migration/data/cert-copy.json` (gendered, 6 keys × 2, conjugation notes)
- ✅ `migration/data/font-stack.json` (with rebuild keep/drop classification)
- ✅ `migration/data/palettes.json` (18 themes + cert palette + dark-bg list)
- ✅ `migration/data/presets.json` (14 presets + remap notes)
- ✅ `migration/data/backgrounds.json` (5 photo + 5 solid + reference-tuned + 11 corner ornaments + 9 ratios)
- ✅ `migration/asset-inventory.md`
- ✅ `migration/LEGACY-BEHAVIORS.md` (this file)
- ✅ `migration/preserve-fix-drop.md`
- ✅ `migration/OPEN-QUESTIONS.md`
