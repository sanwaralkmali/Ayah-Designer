# Quran Tools — Verse Designer + Certificate Generator

Next.js 15 rebuild of the original two static HTML tools (`legacy/index.html` cert, `legacy/verse.html` poster). The verse designer became a graduation-gift tool with 11 panel shapes, 11 fonts, custom-image upload, gold-foil text, and 300-DPI PDF export. The cert side preserves the original Tulip International School competition format (gendered copy, A4 landscape, 1:1 mm print path). Arabic UI (RTL).

## Stack

- **Next.js 15.5 App Router** + React 19.1 + TypeScript 5.4 strict (`exactOptionalPropertyTypes`).
- **Tailwind 3.4** (npm-installed; `tailwind.config.ts`) — NOT the CDN.
- **Radix UI primitives**: dialog, popover, tabs, select, label, progress, slot, slider.
- **Zustand 4.5** — independent slices for verse + cert; never unified (locked at A1 in the architecture brief).
- **next/font/google** loads 11 Arabic faces: Amiri, Scheherazade New, Noto Naskh Arabic, Lateef, Markazi Text, Mirza, Aref Ruqaa, El Messiri, Reem Kufi, Cairo, Tajawal. See [data/fonts.ts](data/fonts.ts) + [data/font-stack.ts](data/font-stack.ts).
- **Capture**: `html-to-image@1.11.13` for PNG (toPng), `jspdf@4.2.1` for HQ PDF.
- **Bulk export**: `papaparse` for CSV parsing, `JSZip` for archives, `manifest.json` contract per ZIP.
- **Tanzil Quran-Uthmani corpus** at [data/quran-tanzil-uthmani.json](data/quran-tanzil-uthmani.json) — fetched via [tooling/install-tanzil.sh](tooling/install-tanzil.sh), gated by SHA-256 checksum on every prebuild.
- **Vitest** + testing-library for component tests; `@axe-core/react` + `vitest-axe` for a11y. Test scaffold currently minimal (Phase 6 of the original rebuild brief).

## Commands

| Task | How |
|---|---|
| Run locally | `npm run dev` → http://localhost:3000 |
| Type check | `npm run typecheck` (`tsc --noEmit`) |
| Build | `npm run build` (runs corpus checksum + asset gate first) |
| Lint | `npm run lint` (`next lint`) |
| Tests | `npm test` (`vitest run`) |
| Install Tanzil corpus | `npm run install-tanzil` |

There is **no html2canvas, no Tailwind CDN, no Live Server**. The legacy setup at [legacy/](legacy/) is kept as historical reference only — it is NOT loaded at runtime.

## Architecture in 60 seconds

- **Surfaces** in `app/`:
  - `/verse` (poster designer)
  - `/cert` (cert generator)
  - `/templates` (curated presets + user-saved designs gallery)
  - `/verse/bulk` (CSV-driven batch export)
- **State** in [lib/zustand/](lib/zustand/). `verse-store.ts` and `cert-store.ts` carry distinct fields (verse has 30+ design knobs; cert has gender / level / cert-type / date / a few flags). [url-sync.ts](lib/zustand/url-sync.ts) round-trips state ⇆ URL with a 150 ms debounce + popstate-aware closure flag.
- **Capture** in [lib/capture/](lib/capture/):
  - [single.ts](lib/capture/single.ts) — `captureCanvas(el, opts)` runs the A3 font gate (per-text-node `document.fonts.check` against the parent's actual computed `font` shorthand, which carries next/font's hashed alias) and returns a PNG Blob.
  - [pdf.ts](lib/capture/pdf.ts) — `capturePDF(el, { ratio, transparent?, cropMarks? })` reuses captureCanvas, then embeds the PNG in a precisely-sized jsPDF page (`format: [wMm, hMm]`). Optional crop marks at 3 mm gap + 5 mm L-arms.
- **Panel shapes** in [app/verse/_components/panels.tsx](app/verse/_components/panels.tsx). Catalog of 11 silhouettes + `PANEL_COMPONENTS` dispatcher map. Box-style for cartouche / tablet / none; SVG-silhouette for the eight irregular ones (mihrab, octagonal, scalloped, quatrefoil, trefoil, wave, starburst, double-arched). `ROUND_SHAPES` (quatrefoil + scalloped + starburst) auto-suppress corner ornaments and use `preserveAspectRatio="xMidYMid meet"` so the shapes stay symmetric on every ratio.
- **CSS-var injection** at [VerseDesigner.tsx:39-78](app/verse/_components/VerseDesigner.tsx#L39) writes per-design variables (`--canvas-text`, `--panel-inset`, `--panel-opacity`, `--bg-dim`, `--bg-blur`, `--bg-brightness`, `--verse-letter-spacing`, `--verse-font-weight`, `--verse-font-style`, `--accent`, `--custom-bg-url`) into one `<style id="verse-canvas-vars">` tag. [globals.css](app/globals.css) consumes them via `.verse-panel-bg`, `.verse-panel-svg-fill`, `.verse-bg-layer`, `.verse-bg-dim-overlay`, `.verse-text-content`. **Zero JSX `style={{}}` props in the render tree.**
- **Custom uploads** in [lib/uploads/custom-bg-registry.ts](lib/uploads/custom-bg-registry.ts) — module-scoped Map keyed by `upload-<uuid>` with blob URLs. Session-only; URL-sync drops the `bg` param when it starts with `upload-` (see [verse-url.ts](app/verse/_components/verse-url.ts)) so share-links don't promise images they can't deliver.
- **Saved designs** in [lib/saved-designs/store.ts](lib/saved-designs/store.ts) — localStorage-backed gallery (name + timestamp + URL params), capped at 50, surfaced on `/templates`.
- **Bulk runner** in [lib/bulk/run-verse.ts](lib/bulk/run-verse.ts) — concurrency 1 (canvas DOM is shared), per-format try/catch (PNG and PDF independently), partial-success per row. Manifest tracks `filename`, `filenamePdf`, `partialError`.
- **Print path**: [app/print.css](app/print.css) `@page { size: var(--print-w) var(--print-h); margin: 0 }` — sizes set at runtime by [usePrintSizeFromRatio](lib/print/use-print-size.ts). mm units throughout for 1:1 fidelity.

## Conventions

- **Code comments are Arabic for domain content** (Bismillah, surah names, Quran-specific copy). English for everything else (architecture, types, infrastructure decisions).
- **No inline `style={{}}` props.** The repo lint rejects them. Use one of:
  1. **CSS vars** — inject via the `<style id="verse-canvas-vars">` pattern in VerseDesigner.tsx.
  2. **`data-*` attributes** — declarative rules in globals.css (per-data-bg, per-data-theme, per-data-ratio, per-data-mode).
  3. **Imperative DOM mutation via ref** — `el.style.X = …` in a `useEffect` / `useLayoutEffect`. The lint rule fires on JSX only, not on imperative property writes. Used by `useFitText`, the manual font-size override, and the bulk progress bar.
- **mm for printed dimensions, px for social ratios.** [RATIOS](data/backgrounds.ts) carries one or the other, never both. PDF capture converts px → mm at 96 DPI for social ratios.
- **Arabic-Indic digit handling** lives in [lib/arabic-digits.ts](lib/arabic-digits.ts) (`arDigitsToEn`, `enDigitsToAr`). Never use `\d` against user input — `٠-٩` won't match. Verse-marker regex in [lib/ayah-markers.ts](lib/ayah-markers.ts) covers both bracket shapes (﴾ ﴿) and both digit families.
- **Surah/ayah lookup** via `SURAHS.find((s) => s.number === N)` — never `SURAHS[N]` (off-by-one). 114 entries, validated at module load by `$invariants` block.
- **next/font/google requires literal arguments** — no spreads, no imported constants inside the call. See `data/fonts.ts` comment near the top.
- **R-series invariants** R1-R12 documented in `migration/preserve-fix-drop.md`. R11 = corpus-install rule (bytes-only paths only, never LLM intermediaries — established after a WebFetch char-corruption incident in Phase 1). R12 = rendered DOM innerText must match Tanzil source.
- **`aria-pressed` workaround** — the `jsx-a11y/aria-proptypes` analyzer can't narrow ternary expressions back to `'true' | 'false'` literal types. When you'd write `aria-pressed={active ? 'true' : 'false'}`, split into two JSX branches with hardcoded values instead. See the font-weight buttons in [VerseControls.tsx](app/verse/_components/VerseControls.tsx).

## Domain knowledge

- **Audience**: Tulip International School (cert use case) + general users (verse posters as graduation gifts). Arabic religious content with strict gender-correct phrasing on the cert.
- **Bismillah `﷽`** (U+FDFD) is the default top of the verse poster (toggle `state.basmala`) and load-bearing on every cert. Don't relocate or delete.
- **Gender-correct cert copy** ([data/cert-copy.ts](data/cert-copy.ts)) declares male + female variants for every sentence. The TS type `Record<'male' | 'female', { … }>` enforces parity at compile time. Adding a new student-facing sentence → both forms or you'll throw at runtime when the user picks the other gender.
- **Three cert types**: `participation` (purple title), `first` and `second` (gold title + rank badge). The visual swap is load-bearing — it's how the school distinguishes "thanks for participating" from "you placed."
- **Verse markers**: Unicode `U+FD3E ﴾` and `U+FD3F ﴿` around an ayah number, in either Arabic-Indic or ASCII digits. The paste handler at `lib/ayah-markers.ts` extracts them; don't simplify the regex.
- **11 panel shapes** (Phase D): `cartouche` (default — preserves the original Phase A "ornamental" double-ring + tiraz look) / `tablet` / `mihrab` / `octagonal` / `scalloped` / `quatrefoil` / `trefoil` / `wave` / `starburst` / `double-arched` / `none`. `ROUND_SHAPES` = quatrefoil + scalloped + starburst (these auto-suppress corner ornaments and preserve aspect ratio).
- **Tanzil corpus is the only source of verse text.** Never hand-type, never trust LLM output. The check-corpus-checksum.sh prebuild gate enforces this.

## Gotchas / Do-not-do

- **Don't reintroduce html2canvas.** We use `html-to-image` because Mathlogame's pattern is proven and the API is cleaner. The font gate at [single.ts:97-122](lib/capture/single.ts#L97) walks text nodes and checks the *computed* `font` shorthand (which carries next/font's hashed family alias). Going back to canonical family names breaks every export with a false-positive "font not loaded" error.
- **Don't add a JSX `style={{}}` prop.** Use CSS-var injection, a data-attribute + globals.css rule, or imperative DOM mutation via ref. The repo lint rejects inline JSX style.
- **Don't unify the Zustand stores.** Verse + cert genuinely diverge field-by-field. Locked at A1.
- **Don't break the `@page` var-driven print path.** [app/print.css](app/print.css) reads `--print-w` + `--print-h` set at runtime by `usePrintSizeFromRatio`. A hard-coded `@page { size: a4 landscape }` would lose every non-A4 ratio (A3, A5, square, social).
- **Don't try to URL-encode a custom-upload bg.** Blob URLs and dataURLs both blow past the safe URL budget. The `bg` URL param is silently dropped when state starts with `upload-`. Custom uploads are session-only by design (would need IndexedDB persistence to survive reload).
- **Don't skip the corpus checksum.** `npm run build` runs `tooling/check-corpus-checksum.sh` first — a corrupted Tanzil JSON would silently mistext verses. R11 invariant.
- **Don't replace `\d` with anything that doesn't include `[٠-٩]`.** Arabic-Indic digits are first-class user input. Helpers in `lib/arabic-digits.ts` cover both families.
- **Don't break the gender forms.** Adding to `cert-copy.ts` male without female (or vice versa) will throw at runtime when the user picks the other gender — `copy.<missing>` is undefined and `innerText` prints "undefined" on the certificate.
- **Don't run next/font/google with a spread or imported constant** — the static analyzer rejects it. `subsets: ['arabic']` literal-array per call. See `data/fonts.ts` comment.
- **Don't trust the `legacy/` directory.** It's frozen historical reference. `legacy/.claude/` (if any) is also stale — it predates the rebuild.
- **Don't forget that `state.frame` is now an 11-value union.** Phase D renamed the type alias from `FrameId` to `PanelShapeId` (the old name is kept as a backward-compat alias). New code should reach for `PanelShapeId` directly. The previous 3-value enum (`'ornamental' | 'geometric' | 'none'`) was migrated: `ornamental → cartouche`, `geometric → tablet`, `none → none`.

## Verification recipe ("done" means)

Automated:
1. `npm run typecheck` — strict; `exactOptionalPropertyTypes` catches subtle shape mismatches. Must be clean.
2. `npm test` — vitest run. Currently minimal scaffold; expand as Phase 6 progresses.
3. `npm run lint` — next lint over app/, lib/, data/. Must be clean.

Manual (after a real change to capture / panel / state):
1. `npm run dev` → http://localhost:3000.
2. **/verse**: cycle each of the 11 panel shapes, pick a custom upload, dial bg dim/blur/brightness, toggle gold-foil shadow, click each export (web 1080, print 3000, transparent, PDF). All four downloads should succeed and the four PNG/PDF files should match what's on screen.
3. **/verse/bulk**: upload a 3-row CSV. Run with both PNG + PDF formats checked. ZIP should contain 6 files (3 PNG + 3 PDF) + manifest.json with `successCount: 3`.
4. **/cert**: cycle gender, level, all three cert types. Click طباعة → preview shows full A4 landscape with no clipping; gold-or-purple title swap matches cert type.
5. **/templates**: 22 curated presets render. Save a design from `/verse` first, then refresh `/templates` — saved-designs section appears above the curated grid.
6. **Git diff** the touched files. Strict-typed Next has no compiler warnings unless you've genuinely broken something.

## Pointers

- **Architecture (full)**: [migration/ARCHITECTURE.md](migration/ARCHITECTURE.md)
- **R-series invariants**: [migration/preserve-fix-drop.md](migration/preserve-fix-drop.md)
- **Reference visual baselines (pre-rebuild)**: [migration/references/](migration/references/)
- **Original tools (historical only)**: [legacy/index.html](legacy/index.html), [legacy/verse.html](legacy/verse.html)
- **Verse designer**: [app/verse/_components/](app/verse/_components/)
- **Cert designer**: [app/cert/_components/](app/cert/_components/)
- **Panel shape catalog**: [app/verse/_components/panels.tsx](app/verse/_components/panels.tsx)
- **Capture pipeline**: [lib/capture/single.ts](lib/capture/single.ts), [lib/capture/pdf.ts](lib/capture/pdf.ts)
- **Bulk runner**: [lib/bulk/run-verse.ts](lib/bulk/run-verse.ts)
- **State**: [lib/zustand/verse-store.ts](lib/zustand/verse-store.ts), [lib/zustand/cert-store.ts](lib/zustand/cert-store.ts)
- **Surah list (114)**: [data/surahs.ts](data/surahs.ts)
- **Cert copy (gender-correct)**: [data/cert-copy.ts](data/cert-copy.ts)
- **Presets**: [data/presets.ts](data/presets.ts)
- **Saved designs**: [lib/saved-designs/store.ts](lib/saved-designs/store.ts)
- **Custom uploads**: [lib/uploads/custom-bg-registry.ts](lib/uploads/custom-bg-registry.ts)
- **Tulip school logo**: [public/tulip.png](public/tulip.png) — cert only, do not use on verse posters
