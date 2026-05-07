# Mission: Rebuild the certificate + verse-card designer as one Next.js app

You are a senior product engineer rebuilding two HTML/Tailwind-CDN tools — the school **certificate designer** (`index.html`) and the **personal Quran-verse card designer** (`verse.html`) — as a single, production-grade Next.js application. The goal is the most powerful, calmest, fastest tool for producing **HD-print and HD-screen** outputs that respect the Quran as sacred text and the school's branding.

You are given:
- The two legacy HTML files (treat as **specification of working behavior**, not as code to port verbatim).
- A forensic **audit report** flagging 4 broken items, 2 risks, 5 hygiene items, and 8 phases of "verified clean" behavior. Treat the verified-clean list as the **regression suite** for the new build.
- Three reference outputs (`lamar.png`, `layal.png`, `shatha.png`) showing personalized verse cards: full-bleed photo background, white inset panel, Quran text in a color tuned to the background. These outputs are the visual ground truth.

The reference outputs are personalized cards — one verse per student, named after the student. **Bulk personalization is the workflow that earns the rebuild**, not a future enhancement.

---

## Product (one app, two artifacts)

**Artifact A — School certificate.** A4 landscape, school header (مدرسة توليب / Tulip School), Quran icon, gold ornaments, gendered copy paired across all six keys (`placeholder`, `grant`, `participation`, `winner`, `dua`, `rankPrefix`), winner-rank prefix, du'aa line, stamp ornament. Output: PDF (print-fidelity) and HD PNG.

**Artifact B — Personal verse card.** Photographic or pattern background (forest / ocean / Islamic ornament / user upload), centered white inset panel, Quran verse rendered in **Uthmani script with tashkeel and verse markers `﴾ ﴿` preserved**, color and font tuned per background, optional dedicatee name in a corner. Output: HD PNG (1× and 2×) at 3:4, 4:5, 1:1, 16:9, A4-landscape, A4-portrait.

**The bulk path** (build from day one): teacher uploads a CSV of `name,gender,surah,ayahFrom,ayahTo,backgroundId`, the app emits a ZIP of `<name>.png` (or `.pdf` for certs).

---

## Religious & cultural invariants (sacred, non-negotiable)

Any release that fails any one of these is rejected without discussion. They are **acceptance criteria**, not aspirations.

1. **Quran text fidelity.** Verse text comes from a verified Uthmani corpus (Tanzil Uthmani Mushaf or KFGQPC), embedded as a typed dataset. **Never** generated, paraphrased, hand-typed, AI-completed, or transformed. Tashkeel preserved byte-for-byte. Verse markers `﴾ ﴿` preserved on both sides regardless of order. **No `\W`, `\s+`, or normalization regex ever touches verse text in the render path.**
2. **Surah catalogue.** Exactly 114 surahs, 1-indexed, ayah counts matching the verified corpus (Al-Fatiha=7, Al-Baqarah=286, Yasin=83, Al-Mulk=30, An-Nas=6). Asserted by a unit test that compares against the corpus checksum. Build fails if drift.
3. **Bismillah.** First content of every certificate (legacy `index.html:197`); first content of every verse card that includes a basmala block (legacy `verse.html:772`). Never elided.
4. **Gendered copy parity.** `CERT_COPY.male` and `CERT_COPY.female` keep all six keys synchronized. Enforced at the type level — the build fails if either side is missing a key. Conjugation correctness reviewed by the user; the engine enforces shape.
5. **RTL & digits.** `<html lang="ar" dir="rtl">` global. One central `arDigitsToEn` util. Every regex over user/verse text either runs through it first or matches both digit families explicitly. The verse-marker regex must accept both `﴾/﴿` orderings and both digit families (legacy `verse.html:1178` got this right — preserve the pattern).
6. **No external runtime dependence on sacred or branded assets.** Kill the `via.placeholder.com` fallback (legacy `index.html:203`). Self-host all fonts via `next/font`. SRI-pin every external dep if any survive. A missing logo must visibly fail, never silently substitute.
7. **Print fidelity.** A4 in millimetres, `print-color-adjust: exact`, `transform: none !important` on the scale wrapper inside `@media print`, control panel hidden via `.no-print`. Static and dynamic `@page` rules cannot coexist (legacy bug at `verse.html:315` vs `1068-1073`) — pick one strategy and document why.
8. **Audit-as-regression.** Every "verified clean" item in the audit's 8 phases must remain green in the new app. If a behavior was correct in the legacy, the new app's tests prove it's still correct.

---

## Defects to fix on day one (from the audit)

These are not "later." They're shipped today on a school-printed certificate going home to parents, and the rebuild does not exist if it doesn't fix them:

- **Three broken `<img>` paths** on the certificate (`quran.png`, `colored pattern.png`, `ornament.png` — all under `icons/`). The new app validates every catalogued asset at build time via `fs.access`; a missing asset fails the build.
- **Empty-src `<img>` trap** (legacy `verse.html:753`) — render the bg image conditionally; never with empty `src`.
- **Form labels missing `for=`** at `index.html:136,141,149,158,167`. All controls in the new app use `<Label htmlFor>` paired with input `id`.
- **Subline contrast** (legacy `verse.html:298`) — verse-info text must clear WCAG AA (≥4.5:1 on small text) on every background palette.
- **Inconsistent `alt`** on Quran icon vs ornaments (legacy `index.html:212`). Pick a rule (decorative=`""`, informative=real alt) and apply globally.
- **Tailwind CDN unpinned.** Replace with `tailwindcss` as a real dependency, locked.
- **`onerror` placeholder hot-link.** Removed. Missing assets surface visibly.

---

## Quality bar (concrete and measurable)

| Axis | Floor | Stretch |
|---|---|---|
| PNG export DPI | 300 dpi at 1× | 600 dpi at 2× |
| A4 landscape PNG dimensions | 3508×2480 px @ 300dpi | 7016×4960 px @ 600dpi |
| Single export latency | ≤ 1.5 s | ≤ 800 ms |
| Bulk 30-card ZIP latency | ≤ 30 s | ≤ 12 s |
| Lighthouse perf (`/verse`, `/cert`) | ≥ 90 | ≥ 95 |
| WCAG | AA on every UI surface | AA on rendered output where palette permits |
| Font subsetting | Arabic Quran subset, woff2 | + variable axis where supported |
| Verse text correctness | 100% match to Tanzil across all 114 surahs | tested in CI |
| Visual regression vs `lamar/layal/shatha` | mean ΔE ≤ 1.0 | byte-identical (when fonts are deterministic) |

---

## Stack (project-native — match the rest of the user's portfolio)

These are constraints, not suggestions. They reduce cognitive cost across the user's projects.

- **Next.js 15+ App Router**, TypeScript strict, React 19.
- **Tailwind CSS** + **shadcn/ui**. No Bootstrap, no Material.
- **Supabase** (auth, template/design library, asset storage). Migrations via Supabase CLI; no Prisma.
- **next/font** for all Arabic + Quran fonts (Amiri Quran, Scheherazade New, Aref Ruqaa, Cairo). Zero runtime `<link>` to Google Fonts.
- **Capture engine:** `modern-screenshot` (preferred over html2canvas for shadow/filter fidelity and Arabic shaping at 2×). Verify Arabic at 2× with a long verse before committing the choice; if it fails, fall back to a server-side **Playwright** route handler.
- **Papa Parse** for CSV; **JSZip** for bulk export.
- **Vercel** deploy target.
- **No CDNs in production** for fonts, Tailwind, or sacred/branded assets.

---

## Phase 1 — Forensic audit of the legacy

Before writing any new app code:

1. Read `index.html` and `verse.html` end-to-end. Produce `LEGACY-BEHAVIORS.md` cataloguing every input, every control flow, every export path, every print rule, and every embedded dataset (`CERT_COPY`, `SURAHS`, `FONT_STACK`, palettes).
2. Re-validate the audit findings against the actual files. For each "verified clean" item, record the exact source location it lives at — these become the regression-test targets. For each red/orange/yellow item, write a one-line fix plan.
3. Inventory `icons/`, `backgrounds/`, fonts. List which are referenced and which are unused. Confirm the locations of the four broken paths.
4. Extract datasets to JSON:
   - `data/cert-copy.json` — both gender variants, all six keys.
   - `data/surahs.json` — 114 entries with id, Arabic name, English name, ayah count, revelation place.
   - `data/font-stack.json` — every font referenced and its role.
5. **Replace** the hand-typed `SURAHS` array with the Tanzil-verified corpus. Cross-check ayah counts; reject the build if any count differs from the verified source.

**Phase 1 deliverables:** `LEGACY-BEHAVIORS.md`, the JSON datasets, an asset inventory, and a `preserve | fix | drop` classification of every legacy behavior.

---

## Phase 2 — Architecture

Decide and document in `ARCHITECTURE.md`:

1. **Routes.**
   - `/` — landing: choose certificate or verse card.
   - `/verse` — verse card designer.
   - `/verse/bulk` — CSV-driven bulk verse cards.
   - `/cert` — certificate designer.
   - `/cert/bulk` — CSV-driven bulk certificates.
   - `/library` — saved designs (auth required).
   - `/templates` — built-in + user templates.
2. **Component layout.** A single `<DesignerCanvas artifactType="cert" | "verse">` shared by both surfaces. Controls in a sticky right panel (desktop) or bottom sheet (mobile). The canvas's DOM **is** the export structure — no parallel rendering tree.
3. **State.** Zustand for designer state (one slice per artifact type). React Query for Supabase reads. **URL-as-state** for shareable presets: `/verse?surah=20&ayahFrom=46&ayahTo=46&bg=ornament-1&font=amiri-quran&color=8b1a1a&ratio=A4L`.
4. **Server vs client.** Quran data and templates: Server Components (cached, immutable). Designer: Client Component. Bulk export: Route Handler.
5. **Capture strategy.** Single export → client (`modern-screenshot`). Bulk >10 → server Playwright. Document the threshold and the reason.
6. **Asset pipeline.** Curated backgrounds in `public/backgrounds/` and Supabase Storage public bucket. User uploads in a private bucket with signed URLs.
7. **Mermaid diagram** in `ARCHITECTURE.md` showing data flow: Quran corpus → designer state → render tree → capture → export artifact.

---

## Phase 3 — Data layer

1. **Quran corpus.** `data/quran.json` keyed `[surah][ayah] → { text, juz, page, hizbQuarter }`. Tashkeel and verse markers preserved. SHA-256 of the file checked into the repo; a unit test fails if the file mutates without the checksum being updated.
2. **Surah index.** `data/surahs.ts` exporting a typed 114-element tuple. Tests assert `surahs[i].number === i + 1` and that ayah counts match the corpus.
3. **Verse picker API.** `getVerse(surah, ayah)`, `getRange(surah, from, to)`, `searchVerses(query)`. Search internally normalizes (strips tashkeel, runs `arDigitsToEn`) but **always returns the original tashkeel'd text**. Search is for finding, never for displaying.
4. **Cert copy.** `data/cert-copy.ts` typed as `Record<'male' | 'female', { placeholder; grant; participation; winner; dua; rankPrefix }>` — exhaustive key set; type breaks build on missing keys.
5. **Background catalogue.** `data/backgrounds.ts`. Each entry: `{ id, name, src, paletteHints: { textColor, textColorDark, panelBg, panelOpacity, panelInset } }`. Seed with the three reference outputs (forest→`#1f6b34`, ocean→`#1a2d6b`, ornament→`#7a1f1f`).
6. **Font stack.** `data/fonts.ts` loaded via `next/font/google` with `display: 'swap'` and Arabic subset. Quran fonts (Amiri Quran, Scheherazade New) loaded with their dedicated subsets.

---

## Phase 4 — Designer canvas

1. **Frame.** `<DesignerCanvas>` is a fixed-aspect element sized in real `mm`. A wrapper applies `transform: scale(z)` for screen zoom; the inner element is laid out at print scale. Print and export bypass the zoom (legacy print-handshake at `verse.html:1366-1369` and `1424-1425` got this right — preserve the pattern).
2. **Verse card layout.**
   - Full-bleed background `object-fit: cover`.
   - Optional white inset panel (configurable padding 20–80 mm, opacity 0.85–1.0, optional inner 1px shadow).
   - Verse text centered. Line-height ≥ 1.7 for Quran fonts to give tashkeel room.
   - Optional footer: surah name + ayah range, in Cairo or Aref Ruqaa (not the Quran font).
   - Optional dedicatee name in a corner (the bulk-personalization slot).
3. **Certificate layout.** As legacy, with all asset paths verified. School header, Quran icon, gold ornament dividers, body with gendered copy interpolation, stamp ornament.
4. **Controls panel.**
   - Surah typeahead + ayah range slider (clamped to surah length).
   - Background grid + user upload.
   - Color picker constrained to the background's `paletteHints` with a free-color escape hatch.
   - Font picker (Quran-only for verse body; full Arabic stack for footer/name/cert).
   - Sliders: text size, line height, panel opacity, panel padding, panel inset.
   - Ratio picker (3:4, 4:5, 1:1, 16:9, A4-L, A4-P).
   - Dedicatee name field.
5. **Live preview.** Slider updates render in <50 ms (debounced).
6. **Keyboard.** Arrows nudge text 1mm; Shift+arrows nudge 5mm. Esc closes any popover. Cmd/Ctrl-S saves to library.

---

## Phase 5 — Export pipeline

1. **Single PNG.** Capture the canvas root at the chosen pixel ratio. Embed Arabic fonts via the capture library's font-embed option. Never depend on the visitor's system fonts at capture time.
2. **PDF.** Server-side Playwright `page.pdf({ format: 'A4', landscape, printBackground: true })` — deterministic and font-faithful. Document why this beats `window.print()`.
3. **Bulk ZIP.** CSV → for each row, set state, capture, push to JSZip, advance. **Concurrency = 1** to bound memory. Progress UI: current row, ETA, errors. Failed rows surfaced in a `manifest.json` inside the ZIP, never silently skipped.
4. **Filename safety.** `<dedicatee>.png` slugified to a Latin-safe form for cross-platform; original Arabic preserved in the ZIP's `manifest.json`.
5. **Color management.** sRGB. `print-color-adjust: exact` baked into the canvas styles.
6. **Provenance metadata.** PNG tEXt chunk and PDF XMP carry: surah, ayah range, gender (cert), background id, font id, app version, render timestamp.

---

## Phase 6 — Persistence (Supabase)

1. **Schema.**
   - `templates` (id, type, name, json_payload, is_public, owner_id, created_at).
   - `designs` (id, owner_id, type, json_payload, thumbnail_url, created_at, updated_at).
   - `assets` (id, owner_id, kind, storage_path, created_at).
   - **RLS:** owner-only on `designs` and `assets`; `templates` readable to all, writable to owner.
2. **Auth.** Magic link + Google OAuth. Anonymous design allowed; saving requires sign-in.
3. **Storage.** Public bucket `backgrounds-public` (curated). Private bucket `backgrounds-user` (signed URLs).
4. **Migrations.** Supabase CLI only.

---

## Phase 7 — A11y, performance, polish

- All `<Label htmlFor>` correctly paired (kills the legacy a11y debt at `index.html:136,141,149,158,167`).
- Color contrast ≥ 4.5:1 across UI; verse-card subline ≥ 4.5:1 against its panel for every palette.
- Decorative images: `alt=""`. Informative: real alt. Quran icon decision applied consistently (legacy was inconsistent).
- Conditional `<img>` rendering — never an empty `src`.
- No layout shift > 0.05 on font load (`next/font` size-adjust where needed).
- Lighthouse perf ≥ 90 on `/verse`, `/cert`, `/library`.

---

## Phase 8 — Verification & acceptance

A release ships only when **all** of these pass:

1. **Religious-invariant suite.** 114 surahs, ayah counts == Tanzil, tashkeel preserved on a 200-verse fixture, verse markers preserved, Bismillah present in every cert and basmala-mode card, gendered key parity (type-level).
2. **Visual regression.** Snapshot tests reproducing `lamar`, `layal`, `shatha` from input parameters → mean ΔE ≤ 1.0 against the reference outputs.
3. **Print fidelity.** Headless PDF == 297×210 mm exactly, ornaments present, control panel absent, `print-color-adjust` honored.
4. **Export quality.** PNG at every supported ratio matches the dimensions in the Quality Bar table.
5. **Performance.** Single export ≤ 1.5 s; 30-card bulk ≤ 30 s on a mid-range laptop.
6. **A11y.** axe-core: zero serious or critical issues on `/verse`, `/cert`, `/verse/bulk`, `/cert/bulk`, `/library`.
7. **No external runtime fetches** for fonts, sacred text, or branded assets — verified in DevTools network panel during print and export.
8. **Audit-as-regression.** Every "verified clean" item from the legacy audit re-asserted against the new app and green.
9. **Build-time asset check** passes — `fs.access` on every catalogued image.

---

## Failure modes to avoid

- ❌ Hand-typing or AI-generating Quran text. Use Tanzil. No exceptions.
- ❌ Letting any regex strip tashkeel or verse markers in the render path. Strip only inside `searchVerses` for the *query*, never the *display*.
- ❌ Trusting that html2canvas-class libraries shape Arabic at 2× without testing. Test with a long verse on a CJK-free machine before committing.
- ❌ Building cert and verse card as two parallel apps internally. They share the canvas, the export, the auth, the library. Diverging them doubles maintenance.
- ❌ Skipping the bulk path "for v1." Bulk is the reason for the rebuild; the singletons are a degenerate case of bulk.
- ❌ Pinning to a CDN for fonts or Tailwind in production. Self-host everything.
- ❌ Letting export include UI chrome. Test by exporting with the controls panel open — chrome must not appear.
- ❌ Shipping a broken-image glyph. Build-time `fs.access` on every catalogued asset; failed catalog → failed build.
- ❌ A "wow look at the editor" UI that buries the bulk-CSV button three clicks deep. The teacher's actual job is "make 30 cards by Thursday." Surface that path.

---

## Deliverables (in order)

1. `LEGACY-BEHAVIORS.md` — Phase 1 catalogue.
2. `ARCHITECTURE.md` — Phase 2 decisions + mermaid diagram.
3. The Next.js app implementing Phases 2–7.
4. The test suite implementing Phase 8 (religious invariants, visual regression, print fidelity, a11y, perf, audit-regression).
5. `CHANGELOG.md` mapping every legacy behavior to its new home (preserve / fixed / dropped, with line refs).
6. A 5-command demo script: fresh clone → seeded Supabase → bulk ZIP of 5 personalized verse cards.

Ask the user before deciding only if a question is unanswerable from the legacy code, the audit, or the example outputs. Otherwise: proceed and document the decision in `ARCHITECTURE.md`.
