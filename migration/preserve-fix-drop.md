# Legacy Behavior Classification — preserve / fix / drop

Every behavior catalogued in [LEGACY-BEHAVIORS.md](LEGACY-BEHAVIORS.md) is classified here. Goal: every cell in the new app traces back to a row in this table.

- **preserve** — works correctly, ships into the rebuild as-is (semantics, not implementation)
- **fix** — works partially or has known bugs; rebuild has a stronger version
- **drop** — intentionally removed in the rebuild

---

## Religious & data invariants

| # | Behavior | Source | Class | Where it lives in rebuild |
|---|---|---|---|---|
| R1 | Bismillah at top of certificate | [index.html:197](../legacy/index.html#L197) | preserve | `<Certificate>` first child |
| R2 | Bismillah default-on for verse cards | [verse.html:772](../legacy/verse.html#L772) | preserve | `<VerseCard>` `showBasmala` default `true` |
| R3 | `CERT_COPY` gendered, 6 keys × 2 | [index.html:301-318](../legacy/index.html#L301-L318) | preserve (typed) | `data/cert-copy.ts` typed as `Record<'male'\|'female', {...6 keys}>` |
| R4 | 114-entry surah index, sequential | [verse.html:847-961](../legacy/verse.html#L847-L961) | preserve + verify | `data/surahs.ts` cross-checked against Tanzil |
| R5 | Hand-typed verse text in Al-Fatiha boot | [verse.html:508, 783](../legacy/verse.html#L508) | **drop** | All verse text comes from `data/quran.json` (Tanzil) — no hand-typed text in the render path |
| R6 | `AYAH_MARKER_RE` accepts both bracket orderings + both digit families | [verse.html:1178](../legacy/verse.html#L1178) | preserve | `lib/ayah-markers.ts` |
| R7 | `arDigitsToEn` / `enDigitsToAr` central | [verse.html:987-988](../legacy/verse.html#L987-L988) | preserve | `lib/arabic-digits.ts` |
| R8 | `\W` / `\s+` over verse text in render path | (none — legacy is clean) | **invariant** | enforced by lint rule + a unit test that scans the codebase for `\W\|\\s\+` in verse-handling files |
| R9 | Title color swap purple↔gold for participation↔winner | [index.html:348, 355](../legacy/index.html#L348) | preserve | `<CertificateTitle>` uses CSS class derived from `certType` |
| R10 | Verse citations on visual-regression baselines must be derived from the corpus, never asserted from memory | [`references/manifest.json`](references/manifest.json) | **invariant (P0)** | unit test asserts every `entry.tanzilText === getVerse(entry.citation).text`. Phase-1 v1 ate this bug (layal mis-cited as 46:30, shatha as 26:15) — the test makes the class of error impossible at CI time. |
| R11 | **The corpus-install rule.** Sacred text and any load-bearing reference data travel through bytes-only paths (`curl`, `git`, `fs.readFile`, signed-URL streams). No LLM intermediary, ever. | [LEGACY-BEHAVIORS.md §0](LEGACY-BEHAVIORS.md#0-permanent-invariants) | **invariant (P0)** | originated as the Tanzil install protocol; generalized after WebFetch corrupted U+06D6 → U+2316 in Phase-1 verification. CI gate: `tooling/check-corpus-checksum.sh` runs `sha256sum -c data/quran-corpus.sha256.txt` on every build. Mismatch → exit 1. The rule applies to any future corpus too: hadith collections, dua lists, school name spellings on certificates — any text that ships in user-facing output. |
| R12 | Rendered DOM `innerText` for every reference card matches `entry.imageText` modulo `TANZIL_ONLY_GLYPHS` | `lib/quran/glyph-allowlist.ts` | **invariant (P0)** | unit test renders each manifest entry and compares against `imageText` (or first-N-words for `excerpt: true`), allowing only codepoints listed in the typed allow-list to differ. The allow-list is the single source of truth — any divergence between corpus text and rendered text must be a known font-stripping artifact, not a regression. |

---

## Print & export

| # | Behavior | Source | Class | Where it lives in rebuild |
|---|---|---|---|---|
| P1 | `@page { size: 297mm 210mm; margin: 0 }` for cert | [index.html:92-95](../legacy/index.html#L92-L95) | **fix** (server-side PDF) | jsPDF wrap of captured PNG (matches Mathlogame's "Certificate Generator + Exam PDF" — `html-to-image` + `jspdf`). `window.print()` is offered as a manual fallback with the same `@page` rule emitted from `app/cert/print.css`. |
| P2 | `print-color-adjust: exact` | [index.html:111-113](../legacy/index.html#L111-L113) | preserve | global rule in `app/print.css` |
| P3 | `.scale-container { transform: none !important }` in print | [index.html:107](../legacy/index.html#L107) | preserve | same |
| P4 | `.no-print { display: none !important }` | [index.html:105](../legacy/index.html#L105) | preserve | the rebuild's controls live in a non-printable `<aside>` outside `<DesignerCanvas>` so it can never be in the export bounding box anyway — but the rule survives as defense in depth |
| P5 | Static + dynamic `@page` coexisting | [verse.html:315 vs 1068-1073](../legacy/verse.html#L315) | **fix** | only one `@page` rule, derived from current ratio at print time via a single `<style>` tag |
| P6 | Three PNG variants: web 1080 / print 3000 / transparent 1080 | [verse.html:725-738](../legacy/verse.html#L725-L738) | preserve + extend | rebuild adds 1× and 2× per ratio (Quality-Bar requirement: 300dpi at 1×, 600dpi at 2×) |
| P7 | `useCORS: true, allowTaint: false` | [verse.html:1386-1387](../legacy/verse.html#L1386-L1387) | preserve (semantically) | `html-to-image` is CORS-strict by default; user-uploaded backgrounds must be served from same-origin or via a proxy |
| P8 | `onclone` dark-mode + transparent overrides | [verse.html:1392-1407](../legacy/verse.html#L1392-L1407) | preserve | `html-to-image` `style` option + pre-capture state mutations |
| P9 | scale-container reset/restore handshake | [verse.html:1366-1369, 1424-1425](../legacy/verse.html#L1366-L1369) | preserve (mandatory) | `<DesignerCanvas>`'s `useCapture()` hook — see ARCHITECTURE.md §5 |
| P10 | Filename suffixes `_web` / `_print` / `_transparent` | [verse.html:1339, 1410-1412](../legacy/verse.html#L1339) | preserve | `lib/export/filename.ts` |
| P11 | `beforeprint` blanks `document.title` | [index.html:380-388](../legacy/index.html#L380-L388) | preserve | `usePrintTitleClear()` hook |
| P12 | `via.placeholder.com` onerror fallback | [index.html:203](../legacy/index.html#L203) | **drop** | missing assets are visible empty boxes; build-time `fs.access` makes this unreachable in production |
| P13 | `<img src="">` empty-src on bg-layer | [verse.html:753](../legacy/verse.html#L753) | **fix** | `<img>` is conditionally rendered only when `bg.src` is set |

---

## Capture engine (portfolio override)

| # | Behavior | Source | Class | Rebuild |
|---|---|---|---|---|
| C1 | `html2canvas` 1.4.1 via cdnjs | [verse.html:9](../legacy/verse.html#L9) | **drop** | replaced by local `html-to-image ^1.11` (Mathlogame's choice). See [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md) Q2 for why this overrides the brief's `modern-screenshot` recommendation. |
| C2 | Server-side PDF (didn't exist in legacy) | — | **add** | `jsPDF` wraps a captured PNG (Mathlogame pattern), or — if Quality-Bar print fidelity demands it — a server-side route handler renders the page and uses `jsPDF` server-side. Decision deferred to ARCHITECTURE.md after we test `html-to-image` on a 200-tashkeel-mark verse. |

---

## Designer surface — controls

| # | Behavior | Source | Class | Rebuild |
|---|---|---|---|---|
| D1 | Inline `oninput="..."` handlers | both files | **drop** | React onChange props; statically typed |
| D2 | Live preview scaling via JS-driven `transform: scale(z)` | [verse.html:1511-1521](../legacy/verse.html#L1511-L1521), [index.html:366-378](../legacy/index.html#L366-L378) | preserve | shared `useFitToViewport()` hook |
| D3 | Binary-search font-size auto-fit | [verse.html:1222-1257](../legacy/verse.html#L1222-L1257) | preserve (with care) | shared `useFitVerseToFrame()` — must use `useLayoutEffect` + ref mutation, not `useState`, to keep the synchronous read-after-write contract |
| D4 | Tri-state slider UX (auto / manual / reset) | [verse.html:1267-1329](../legacy/verse.html#L1267-L1329) | preserve | `<TriStateSlider>` shared by font-size + line-height |
| D5 | Surah combobox with Arabic/English/digit search | [verse.html:1079-1145](../legacy/verse.html#L1079-L1145) | preserve | shadcn `<Command>` / `<Popover>` |
| D6 | `aria-expanded` flip on open/close paths | [verse.html:1115, 1124, 1133, 1143](../legacy/verse.html#L1115) | preserve (Radix handles) | `@radix-ui/react-popover` flips it natively |
| D7 | Verse-number range validation (red border + hint) | [verse.html:1152-1175](../legacy/verse.html#L1152-L1175) | preserve | `useVerseRangeValidation()` |
| D8 | Paste-detect ayah markers | [verse.html:1180-1208](../legacy/verse.html#L1180-L1208) | preserve | `lib/ayah-markers.ts` `extractAyahMarkers` |
| D9 | Show/hide toggles (basmala / surahInfo / ornaments / dividers) | [verse.html:1490-1501](../legacy/verse.html#L1490-L1501) | preserve | Zustand state, four booleans |
| D10 | 14 presets with apply + match-back | [verse.html:1004-1046](../legacy/verse.html#L1004-L1046) | preserve + extend | seeded into Supabase `templates` table; user-saved templates joined on top |
| D11 | URL-as-state for shareable presets | (none — legacy has no URL state) | **add** | `?surah=20&from=46&to=46&bg=...&font=...&ratio=...&color=...` per the brief Phase 2.3 |
| D12 | `onerror` placeholder hotlink in cert | [index.html:203](../legacy/index.html#L203) | **drop** | covered by P12 |
| D13 | Tailwind `cdn.tailwindcss.com` | both files line 8 | **drop** | local `tailwindcss` |
| D14 | Sans-serif fonts in verse `fontSelect` | [verse.html:548-565](../legacy/verse.html#L548-L565) | **drop** | sans-serif options removed from verse body — they break tashkeel positioning. They remain available for footer/UI text. See `font-stack.json`. |
| D15 | Dark-mode auto-derived from photo bg | [verse.html:1459-1461](../legacy/verse.html#L1459-L1461) | **fix** | rebuild uses per-background `paletteHints` from `backgrounds.json` instead — the references show *light* panels on photo backgrounds, the opposite of legacy auto-derive. The legacy behavior is preserved as a *user-selectable* dark variant, not the default. |

---

## Visual design — borders, corners, ornaments

| # | Behavior | Source | Class | Rebuild |
|---|---|---|---|---|
| V1 | `.outer-border` 3px primary, 6mm inset | [verse.html:120-125](../legacy/verse.html#L120-L125) | preserve | matches verse-card visual identity |
| V2 | `.inner-border` 2px accent, 10mm inset, translucent white panel | [verse.html:128-138](../legacy/verse.html#L128-L138) | preserve | the white inset panel from the references |
| V3 | Corner ornaments — 11 options | [verse.html:155-165](../legacy/verse.html#L155-L165) | preserve | data-driven via `<CornerOrnaments variant=...>` |
| V4 | `data-frame="geometric"` (square borders, double outer) | [verse.html:232-244](../legacy/verse.html#L232-L244) | preserve | one of three frame variants |
| V5 | `data-frame="none"` (panel-only) | [verse.html:246-259](../legacy/verse.html#L246-L259) | preserve | matches the references most closely |
| V6 | Cert corner SVG L-shapes | [index.html:78-89](../legacy/index.html#L78-L89) | preserve | as inline SVG (already inline, no CDN) |
| V7 | Verse-frame ornament `:before/:after` `﴾﴿` | [verse.html:207-217](../legacy/verse.html#L207-L217) | preserve | as utility classes |
| V8 | `.flip-x` for the second Quran icon | [verse.html:228-229](../legacy/verse.html#L228-L229) | preserve | utility class |
| V9 | `.ornament-gold` filter chain | [verse.html:219-221](../legacy/verse.html#L219-L221) | preserve | utility class |

---

## Assets

| # | Behavior | Source | Class | Rebuild |
|---|---|---|---|---|
| A1 | `tulip.png` school logo on cert | [index.html:203](../legacy/index.html#L203) | preserve | `public/tulip.png`, `next/image` |
| A2 | `quran.png` Quran-icon header | [index.html:212](../legacy/index.html#L212) **(broken root path)** | **fix** | `public/icons/quran.png` |
| A3 | `colored pattern.png` flanking title | [index.html:222, 224](../legacy/index.html#L222) **(broken root path)** | **fix** | `public/icons/colored-pattern.png` (rename — kill space) |
| A4 | `ornament.png` stamp | [index.html:274](../legacy/index.html#L274) **(broken root path)** | **fix** | `public/icons/ornament.png` |
| A5 | `backgrounds/background-{1..5}.jpg` | [verse.html:582-586](../legacy/verse.html#L582-L586) | preserve | `public/backgrounds/` |
| A6 | New backgrounds for reference targets (forest / ocean / ornament-burgundy) | — | **add** | `public/backgrounds/forest.jpg`, `ocean.jpg`, `ornament-burgundy.jpg` — sourced for the visual-regression baselines |
| A7 | `logo.ico` favicon | both line 7 | preserve | `app/favicon.ico` |

---

## Drops summary (these legacy behaviors do NOT carry over)

The rebuild deliberately does **not** preserve:

1. **Hand-typed boot verse text** (Al-Fatiha 1–4 hardcoded). Replaced by Tanzil-driven default.
2. **`onerror` hot-link to via.placeholder.com.** Missing assets fail visibly.
3. **Tailwind CDN.** Local dependency, version-locked.
4. **html2canvas.** Replaced by `html-to-image` (portfolio-native, Mathlogame's choice).
5. **Static + dynamic `@page` coexistence.** One source of truth.
6. **Sans-serif Quran fonts.** Tashkeel-incompatible — removed from the verse body picker.
7. **Auto-dark-mode for photo backgrounds.** Replaced by per-background `paletteHints` (white panel + colored text — the reference outputs' actual style).
8. **`<img src="">` empty-src placeholders.** Conditional render.
9. **Inline event handlers.** React props.
10. **All 17 verse fonts.** Curated to 5 Quran-safe + 2 UI fonts. The 12 dropped fonts can return as a "decorative footer font" picker if any user asks — they aren't loaded by default.

Everything else preserves either the semantics (controls, validation, export pipeline shape) or the literal asset (icons, backgrounds, ornament SVGs). The rebuild is *not* a clean-room rewrite — it is a faithful reimplementation that fixes the audit defects and pays the portfolio's stack tax.
