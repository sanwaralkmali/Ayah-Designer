# ARCHITECTURE.md — Phase 2

The decisions below are binding contracts for Phase 3+. Every entry has a *reason* drawn from the legacy audit, the reference outputs, the brief's six locking items, or a Phase-1 finding. If a decision needs to change, change *this file first* — code that disagrees with this file is wrong.

Companion documents:
- [LEGACY-BEHAVIORS.md](LEGACY-BEHAVIORS.md) — what the legacy does
- [preserve-fix-drop.md](preserve-fix-drop.md) — classification matrix (R-series invariants)
- [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md) — Phase-1→2 decisions (all resolved)
- [asset-inventory.md](asset-inventory.md) — every binary cross-referenced
- [`references/manifest.json`](references/manifest.json) — Phase-8 visual-regression baselines
- `data/*.json` — extracted legacy datasets

---

## §0. Permanent invariants (non-negotiable)

The full R-series lives in [preserve-fix-drop.md](preserve-fix-drop.md). The two that constrain *architecture* (rather than runtime behavior) are reproduced here for visibility:

- **R11 — The corpus-install rule.** Sacred text and any load-bearing reference data travel through bytes-only paths. No LLM intermediary. CI gate: `sha256sum -c`. The architecture honors this in §6 (asset pipeline) and §8 (data flow).
- **R5 + R8 — No `\W` / `\s+` / hand-typed text in the render path.** The architecture honors this by restricting verse-text mutation to a *single* normalization function inside `searchVerses`, never touching the displayed text. Enforced by lint rule (§7).

Every other R-series invariant is a *runtime* contract enforced by Phase-8 tests; this file does not duplicate them.

---

## §1. Routes

| Route | Render mode | Purpose |
|---|---|---|
| `/` | Server Component | Landing — picks cert or verse-card path. Static-render. No PII. |
| `/cert` | Client Component (designer) | Certificate designer. URL canonical for shareable preset. |
| `/cert/bulk` | Client Component (CSV upload + serial export) | Bulk certificate ZIP. 50-row cap (§5). |
| `/verse` | Client Component (designer) | Verse-card designer. URL canonical for shareable preset. |
| `/verse/bulk` | Client Component (CSV upload + serial export) | Bulk verse-card ZIP. 50-row cap (§5). |
| `/templates` | Server Component | Static gallery of the 14 baked-in presets (data/presets.ts) — click-to-apply tiles linking to `/verse?...`. |
| `/about` | Server Component | Tanzil attribution + license summary. |
| `/api/verse-batch` | Route Handler (POST) | Server-side enrichment — reads CSV row metadata, returns each row + verseText from the corpus. R5: corpus reads stay server-side. |

**Server-vs-client split.** Designer routes (`/cert`, `/verse`, and their `/bulk` variants) are inherently client because the canvas is a client-side mutable DOM. Static surfaces (`/`, `/about`, `/templates`) are Server Components — fully cacheable, no PII, no DB.

**No persistent storage in v1.** Per the user breakpoint after Phase 5 turn 1: this is a stateless tool. URLs are the save mechanism (bookmark a `/verse?...` link to recall a design). User-uploaded backgrounds, saved-design libraries, and auth are explicitly out of scope. If they ever come back, they slot into a future phase with their own architecture decisions.

**No edge runtime.** Route Handler runs Node.js (Vercel Functions). `html-to-image` and `jsPDF` are browser-only.

---

## §2. Component layout

### §2.1 The shared canvas

A single `<DesignerCanvas>` powers both artifact types. **The DOM tree it renders IS the export structure** — no parallel rendering tree, no "export-only" hidden DOM, no React-to-Canvas re-render. Whatever the browser paints is what `html-to-image` captures.

```tsx
// app/_components/DesignerCanvas.tsx
type DesignerCanvasProps =
  | { artifact: 'cert';  state: CertState  }
  | { artifact: 'verse'; state: VerseState };

export function DesignerCanvas(props: DesignerCanvasProps) {
  const ref = useRef<HTMLDivElement>(null);
  useFitToViewport(ref);                  // CSS transform: scale(z), screen-only
  useFitVerseToFrame(ref, props.state);   // binary-search font-size, verse only
  return (
    <div ref={ref} className="canvas-frame" data-artifact={props.artifact}>
      {props.artifact === 'cert'  ? <CertContents  state={props.state}  /> : null}
      {props.artifact === 'verse' ? <VerseContents state={props.state} /> : null}
    </div>
  );
}
```

**Why a discriminated union rather than two components?** Sliced state stays separate (§3.2), but the canvas wrapper, fit-to-viewport hook, capture hook, and print stylesheet boundary are genuinely shared. Forking those into two parallel components doubles maintenance.

**Why not a unified `state: ArtifactState` discriminated union (per §2 of the brief's locking items)?** The brief is explicit: keep slices separate. The canvas reads from the discriminated `props.state`, but the *Zustand stores* that produce that state are independent (`useCertStore` and `useVerseStore` — see §3.2).

#### §2.1.1 Narrowing pattern — `assertNever` everywhere [A1, locked]

Every switch over `props.artifact` (or any other discriminator on a `DesignerCanvasProps`-shaped value) **must** terminate in a `default:` branch that calls `assertNever`. Never narrow once at the top of `<DesignerCanvas>` and stash the narrowed value — re-narrow at every site so that the day a third artifact lands (e.g., a future *poster* type), TypeScript surfaces the gap at compile time rather than letting it fall through to a silent `null` render.

```ts
// lib/typed.ts
export function assertNever(x: never): never {
  throw new Error(`Unhandled artifact type: ${JSON.stringify(x)}`);
}

// app/_components/DesignerCanvas.tsx
function CanvasBody(props: DesignerCanvasProps) {
  switch (props.artifact) {
    case 'cert':  return <CertContents  state={props.state} />;
    case 'verse': return <VerseContents state={props.state} />;
    default:      return assertNever(props);   // compile-time check that all branches handled
  }
}
```

The same pattern applies inside `useFitVerseToFrame` (verse-only — narrow on `artifact === 'verse'`), inside the export pipeline (both branches captured the same way today, but a future format may diverge), and inside the URL serializer/parser. **Anywhere the discriminator is read, the unhandled-default arm goes through `assertNever`.** Lint rule `@typescript-eslint/switch-exhaustiveness-check: error` catches missing branches; `assertNever` catches the runtime fallback when a hand-written `if/else` is used instead of a `switch`.

The day a fourth artifact lands and someone forgets to update the canvas, `tsc` fails the build before the PR opens. That is the value of doing this proactively rather than after the third artifact is half-merged.

### §2.2 Controls panel boundary

```tsx
// app/cert/page.tsx (and app/verse/page.tsx — symmetric)
export default function CertDesigner() {
  const state = useCertStore();
  return (
    <main className="grid grid-cols-1 lg:grid-cols-[1fr_360px]">
      <DesignerCanvas artifact="cert" state={state} />
      <aside className="no-print lg:sticky lg:top-0">
        <CertControls />
      </aside>
    </main>
  );
}
```

The `<aside>` is **always** outside `<DesignerCanvas>`. Three reasons:

1. **Capture safety.** `html-to-image` captures whatever is *inside* the canvas root. Controls outside it can't be captured even if `.no-print` is removed.
2. **Print safety.** `.no-print { display: none !important }` belongs to `app/print.css` (§4.2), but the structural separation is defense-in-depth.
3. **Mobile bottom-sheet.** On mobile, the `<aside>` becomes a bottom sheet via shadcn `<Sheet>` — same component, different layout container.

### §2.3 Print stylesheet boundary

`app/print.css` is imported once at the root layout. It contains exactly four rules — every other print concern is solved by component structure:

```css
/* app/print.css — every rule justified inline */
@page { size: var(--print-w) var(--print-h); margin: 0; }       /* §4.2 — single @page rule, var-driven */
@media print {
  .no-print          { display: none !important; }              /* hide all controls */
  .canvas-frame      { transform: none !important; }            /* clear screen-zoom */
  .canvas-frame *    { print-color-adjust: exact; -webkit-print-color-adjust: exact; }  /* gold/purple borders survive */
}
```

The dynamic `@page` size comes from `--print-w` / `--print-h` CSS vars set on `:root` by `useDynamicPrintSize(ratio)` — which runs once per ratio change. **No static `@page` fallback** (legacy bug at `verse.html:315`); a single source of truth or no source.

### §2.4 Component file map

```
app/
├── layout.tsx                  Root layout, imports app/print.css
├── globals.css                 Tailwind base + tokens
├── print.css                   The four print rules above
├── page.tsx                    /
├── cert/
│   ├── page.tsx                /cert
│   ├── _components/
│   │   ├── CertContents.tsx    Title, header, body, signatures, stamp
│   │   └── CertControls.tsx    Form (gender, level, certType, date, name)
│   └── bulk/page.tsx           /cert/bulk
├── verse/
│   ├── page.tsx                /verse
│   ├── _components/
│   │   ├── VerseContents.tsx   Bismillah, verse frame, surah info, dedicatee
│   │   ├── VerseControls.tsx   Form (surah picker, ayah range, bg, font, color, sliders, toggles)
│   │   └── SurahCombobox.tsx   Radix Popover wrapping shadcn Command
│   └── bulk/page.tsx           /verse/bulk
├── templates/page.tsx          Server Component preset gallery (data/presets.ts)
├── about/page.tsx
├── api/
│   └── verse-batch/route.ts    POST — enriches CSV rows with verseText (corpus stays server-side, R5)
└── _components/
    ├── DesignerCanvas.tsx      The shared frame
    ├── BulkUploader.tsx        CSV → preview → run (shared by both /bulk routes)
    ├── ColumnMapper.tsx        Maps user CSV columns onto frozen schema
    └── BulkProgress.tsx        Per-row status + ETA + manifest

lib/
├── quran/
│   ├── corpus.ts               loadCorpus(), getVerse(), getRange()
│   ├── search.ts               searchVerses() — normalizes query only
│   └── glyph-allowlist.ts      TANZIL_ONLY_GLYPHS (§7)
├── ayah-markers.ts             extractAyahMarkers, AYAH_MARKER_RE
├── arabic-digits.ts            arDigitsToEn, enDigitsToAr
├── capture/
│   ├── single.ts               html-to-image wrapper, scale-container handshake
│   ├── pdf.ts                  jsPDF wrapper
│   └── bulk.ts                 serial CSV iterator (concurrency: 1)
├── slugify.ts                  Latin-safe filename slug
└── zustand/
    ├── cert-store.ts
    ├── verse-store.ts
    └── url-sync.ts             debounced URL ⇆ Zustand glue (§3.5)

data/
├── quran-tanzil-uthmani.json   committed via §6 install protocol
├── quran-corpus.sha256.txt     pinned checksum
├── surahs.ts                   typed 114-tuple — derived from data/surahs.json
├── cert-copy.ts                typed gendered copy — derived from data/cert-copy.json
├── backgrounds.ts              typed background catalogue
├── presets.ts                  typed preset library (rendered as static gallery on /templates)
├── fonts.ts                    next/font invocations
└── palettes.ts                 typed theme catalogue

tooling/
├── check-corpus-checksum.sh    R11 CI gate
├── check-assets.ts             prebuild fs.access over every catalogued src
└── tanzil-to-json.mjs          one-shot Tanzil .txt → JSON converter
```

---

## §3. State

### §3.1 Canonicality

| Concern | Owner | Why |
|---|---|---|
| Shareable design (verse text choice, design configuration) | **URL** | Teacher pastes a link; student or other teacher renders the same design without an account. |
| Ephemeral UI (which popover is open, dirty flag, current tab, fit-to-viewport scale, validation errors) | **Zustand** | Doesn't survive page reload, doesn't belong in the URL, would pollute share-links. |
| User identity (recipient name, dedicatee) | **Zustand only** | PII; never round-trips through a URL someone might paste in Slack. |
| Persisted designs / templates | **N/A in v1** | After the user breakpoint: no DB, no auth, no library. URL bookmarking is the save mechanism; `/templates` renders the static `data/presets.ts` set. |

### §3.2 Slices stay separate

Two independent Zustand stores. **Not a discriminated union.** The brief's lock #2: "Two slices, two URL shapes, one shared canvas component."

```ts
// lib/zustand/cert-store.ts
type CertState = {
  // shareable (round-trips through URL)
  gender:      'male' | 'female';
  level:       'الأول' | 'الثاني' | 'الثالث';
  certType:    'participation' | 'first' | 'second';
  date:        string;          // ISO YYYY-MM-DD
  hadithVisible: boolean;

  // PII / Zustand-only
  studentName:     string;
  principalName:   string;
  supervisorName:  string;

  // ephemeral
  dirty:    boolean;
  popover:  null | 'level' | 'date' | 'cert-type';
};

// lib/zustand/verse-store.ts
type VerseState = {
  // shareable
  surah:      number;            // 1..114
  ayahFrom:   number;
  ayahTo:     number;            // ayahTo >= ayahFrom; clamped to surah length
  bg:         BackgroundId;      // 'forest' | 'ocean' | 'background-1' | ... | 'none'
  font:       FontId;            // 'amiri-quran' | 'amiri' | 'scheherazade-new' | 'noto-naskh-arabic' | 'lateef'
  color:      string;            // CSS hex without '#' for URL compactness
  ratio:      RatioId;
  frame:      'ornamental' | 'geometric' | 'none';
  corner:     CornerId;
  basmala:    boolean;
  surahInfo:  boolean;
  dividers:   boolean;
  darkMode:   boolean;           // per-design toggle (replaces legacy auto-derive)
  panelInsetMm:   number;
  panelOpacity:   number;
  manualFontSize: number | null;
  manualLineHeight: number | null;

  // PII / Zustand-only
  dedicatee:  string;
  showName:   boolean;           // wired but defaults false (matches references)

  // ephemeral
  surahPickerOpen: boolean;
  validationError: string | null;
  fitScale:    number;           // current screen zoom
  lastAutoFontSize: number | null;
};
```

> **Anti-pattern note.** Do *not* unify these as `type DesignerState = { type: 'cert', cert: CertState } | { type: 'verse', verse: VerseState }`. Day-30 cert grows a `seal` field, verse grows a `qrCode` field, and every consumer learns to write `if (state.type === 'cert')` everywhere. Two stores costs ~30 lines of duplication; one store costs an open-ended maintenance tax.

### §3.3 URL schemas

#### `/verse?` — locked

```
?surah=20
&from=46
&to=46
&bg=ornament-burgundy
&font=amiri-quran
&color=7a1f1f
&ratio=landscape
&frame=none
&corner=none
&basmala=0
&surahInfo=0
&dividers=0
&dark=0
```

Conventions:
- Booleans encode as `0`/`1`, not `true`/`false` — shorter URLs.
- Color is hex without `#` — `&color=7a1f1f`, not `&color=%237a1f1f`.
- Default values are *omitted*: a fresh `/verse` URL is empty; a custom design is dense.
- `dedicatee`, `showName`, `manualFontSize`, `manualLineHeight`, `panelInsetMm`, `panelOpacity` — Zustand-only. Never in the URL.

#### `/cert?` — locked

```
?gender=female
&level=الأول
&type=first
&date=2026-05-04
&hadith=1
```

`studentName`, `principalName`, `supervisorName` — Zustand-only.

> **URL-decoding gotcha.** `level=الأول` survives `URLSearchParams` round-trips correctly in modern browsers (Arabic chars URL-encode to `%D8%A7%D9%84%D8%A3%D9%88%D9%84` and back). The Arabic level value is preserved for parity with `data/cert-copy.ts`'s level enum.

### §3.4 Sync direction — single, debounced, popstate-aware

```mermaid
sequenceDiagram
    participant URL as URL params
    participant POP as popstate event
    participant Z as Zustand store
    participant UI as UI component
    participant DC as <DesignerCanvas>

    Note over URL,DC: Initial mount (and SSR hydration)
    URL->>Z: parseURL(window.location.search) → seed initial state
    Z->>DC: subscribe via selector
    DC->>UI: render

    Note over URL,DC: User changes a slider / toggle / picker
    UI->>Z: setState(partial)
    Z-->>UI: re-render via selector
    Note over Z: 150ms debounced
    Z->>URL: replaceState(serialize(state))

    Note over URL,DC: Browser back/forward
    POP->>Z: re-parse URL → setState (with `_fromPopstate: true` flag)
    Z-->>UI: re-render
    Note over Z: setState ignores `_fromPopstate` for the URL-update debounce
```

**The popstate-aware flag is the trick.** Without it, every URL → Zustand sync triggers Zustand → URL sync, which triggers another popstate, and the back button enters a loop. The flag is set inside `parseURL` and cleared on the next user-driven `setState`.

Implementation lives in `lib/zustand/url-sync.ts`. Both stores import the same hook:

```ts
// lib/zustand/url-sync.ts
export function useURLSync<S>(
  store: UseBoundStore<S>,
  serialize: (s: S) => URLSearchParams,
  parse:     (p: URLSearchParams) => Partial<S>,
) {
  // 1. On mount, hydrate from URL (set `_fromPopstate: true`).
  // 2. Subscribe to store; debounce 150ms; replaceState with serialize(state).
  //    Skip the write if state.flagged from popstate (then unflag).
  // 3. Listen to window.popstate; re-hydrate (set `_fromPopstate: true`).
}
```

### §3.5 Why Zustand and not Redux / Jotai / Context

Mathlogame uses neither — its V9.0 reference doesn't list a state library, suggesting hooks + context. For *this* codebase, Zustand wins because:

1. The two slices are non-trivial (12+ fields each) — context + reducer would be 200 lines of boilerplate.
2. Selectors prevent re-render storms when the slider moves but most of the state hasn't changed.
3. Zustand is 1.5 KB gzipped and has zero peer dependencies — no portfolio rule violated.

If Mathlogame standardizes on something later, migrate then. Don't speculate now.

---

## §4. Capture pipeline

### §4.1 Single PNG export

```ts
// lib/capture/single.ts
import { toPng } from 'html-to-image';

export async function captureCanvas(
  el: HTMLElement,
  opts: { pixelRatio: 1 | 2; transparent: boolean }
): Promise<Blob> {
  // 1. Save current scale-container transform + margin (legacy verse.html:1366-1369).
  // 2. Reset both to identity so html-to-image measures natural size.
  // 3. Verify all required fonts are loaded (§4.3 long-tashkeel gate).
  // 4. await rAF — let layout settle.
  // 5. await toPng(el, { pixelRatio, backgroundColor: transparent ? null : '#ffffff', cacheBust: false }).
  // 6. Restore transform + margin in `finally`.
  // 7. Return blob.
}
```

**Reentrant.** Bulk export (§5) calls this in a serial loop; the save/reset/restore must be idempotent — never accumulate side effects across iterations.

### §4.2 PDF export

`jsPDF` wraps a captured PNG. Mathlogame's pattern. Renders deterministic, font-faithful PDFs without a server round-trip:

```ts
// lib/capture/pdf.ts
import { jsPDF } from 'jspdf';
export async function captureAsPDF(
  el: HTMLElement,
  opts: { ratio: RatioId }
): Promise<Blob> {
  const { wMm, hMm } = ratioMm(opts.ratio);
  const png = await captureCanvas(el, { pixelRatio: 2, transparent: false });
  const dataUri = await blobToDataURI(png);
  const pdf = new jsPDF({
    orientation: wMm >= hMm ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [wMm, hMm],
    compress: true,
  });
  pdf.addImage(dataUri, 'PNG', 0, 0, wMm, hMm, undefined, 'FAST');
  return pdf.output('blob');
}
```

`window.print()` is **also** offered as a manual fallback button — useful for users who want their browser's print dialog (paper output, custom destinations). The fallback uses `app/print.css`'s var-driven `@page` rule (§2.3).

### §4.3 Long-tashkeel gate (the Phase-4 viability test)

The brief's lock #6 — explicit pass/fail criteria for `html-to-image` viability. The test is in `tests/capture/long-tashkeel.spec.ts` and **runs on every PR** that touches `lib/capture/*`:

**Test verses:**

| Verse | Citation | Why |
|---|---|---|
| Al-Baqarah 2:282 | longest single ayah, dense tashkeel | worst case |
| Ayat al-Kursi 2:255 | Q. 2:255 | known-good control |

**Pass criteria — all three must hold:**

1. **Tashkeel completeness.** Captured DOM `innerText`, after `stripTanzilOnlyGlyphs` (§7), has the same codepoint *set* as `references/manifest.json`'s `tanzilText` for the same citation. Zero missing diacritics. (Codepoint *set*, not order — render direction is RTL, so `innerText` order may differ from logical text order.)
2. **No glyph clipping** at `pixelRatio: 1` and `pixelRatio: 2`. Visual baseline established on first clean run; subsequent runs use `pixelmatch`-based snapshot diff with mean ΔE ≤ 1.0.
3. **No font-fallback substitution at the codepoint level.** Before `toPng()`, assert that *every codepoint* in the text about to be captured is available in the chosen font. **`document.fonts.check('1em "Amiri Quran"')` is insufficient** — it returns `true` if any glyph from the family is loaded; it does **not** guarantee that U+0670, U+06D6, U+06D7, U+06D8 (the `TANZIL_ONLY_GLYPHS` from §7) or the specific shadda/madda/sukun marks in *this* verse are present. Pass the actual rendered text as the second argument so the browser checks every codepoint against the loaded family. [A3, locked]

```ts
// lib/capture/single.ts — step 3 of the captureCanvas() pipeline
const REQUIRED_FAMILIES = ['Amiri Quran', 'Amiri', 'Scheherazade New', 'Noto Naskh Arabic', 'Lateef', 'Cairo', 'Aref Ruqaa'] as const;

// Concatenate every visible string the canvas is about to render. The browser
// then checks that EACH codepoint in `renderedText` resolves in the family —
// not just that the family loaded.
const renderedText = collectVisibleText(canvasEl);   // includes verse, basmala, surah label, dedicatee
for (const family of REQUIRED_FAMILIES) {
  if (!document.fonts.check(`1em "${family}"`, renderedText)) {
    throw new CaptureAbort(
      `Font fallback for "${family}" on rendered text — ` +
      `at least one codepoint missing (likely U+0670/06D6/06D7/06D8 from a font subset).`
    );
  }
}
```

The verb is **abort**, not warn. Capturing with a fallback font is exactly the class of silent corruption that R11/R12 are written to prevent — a font with no `ۖ` glyph would render the waqf mark via a system fallback (often Arial or `serif`) at a different baseline, and the resulting PNG ships with a misaligned mark on a school certificate.

The user's IDE selection of fonts at runtime is always a subset of `REQUIRED_FAMILIES`; the check uses the **registered stack**, not the runtime selection — so a verse that doesn't use Aref Ruqaa still gates on Aref Ruqaa being loadable, ensuring the next render doesn't surprise. A font swap that invalidates one family must update `REQUIRED_FAMILIES` in the same commit.

### §4.4 Escalation path

If the long-tashkeel gate fails (any of the three criteria), the fallback is **`puppeteer-core` + `@sparticuz/chromium`** on a Vercel route handler — *not* Playwright (heavy, Mathlogame avoids it).

```
app/api/capture-server/route.ts
  ├── POST { state, artifact, ratio, pixelRatio }
  ├── Launches puppeteer-core with @sparticuz/chromium
  ├── Navigates to a server-side render of the canvas (RSC variant of <DesignerCanvas>)
  ├── Awaits document.fonts.ready, then page.screenshot({ type: 'png', omitBackground })
  └── Returns image/png bytes
```

The escalation is **not built speculatively.** Phase 4 starts with `html-to-image` only. If the gate passes, the route handler never lands. If it fails, the route is added in a focused commit that:
1. References the failing test verse + reproducer.
2. Adds `puppeteer-core` and `@sparticuz/chromium` to dependencies.
3. Implements the route handler.
4. Does *not* delete `lib/capture/single.ts` — `html-to-image` remains the path for short verses.
5. Routes the bulk path to the server *only* if the gate fails (§5.3 trigger).

> **Bundle-size budget.** `@sparticuz/chromium` is ~50 MB cold-start on Vercel. Acceptable for sub-30-sec bulk export; rejected for single-export hot paths. If the gate fails, single-export still goes through `html-to-image` — the server fallback is for verses that exceed a per-verse codepoint budget (TBD; lock at gate-failure time).

---

## §5. Bulk pipeline

### §5.1 v1 is client-only

```ts
// lib/capture/bulk.ts
export async function runBulk(
  rows: BulkRow[],
  state: VerseState | CertState,
  setState: (s: typeof state) => void,
  onProgress: (p: BulkProgress) => void,
): Promise<{ zip: Blob; manifest: BulkManifest }> {
  if (rows.length > BULK_ROW_CAP) {
    // No telemetry — the user breakpoint after Phase 5 turn 1 dropped the
    // Supabase telemetry table. The cap-hit message in the UI is the only
    // surface; if the cap ever binds repeatedly, the user will tell us.
    throw new BulkCapExceededError(rows.length, BULK_ROW_CAP);
  }
  const zip = new JSZip();
  const manifest: BulkManifest = { rows: [], failures: [] };
  for (let i = 0; i < rows.length; i++) {
    setState(applyRow(state, rows[i]));
    await rAF(); await rAF();                  // let layout + fonts settle
    try {
      const png = await captureCanvas(canvasRef.current, { pixelRatio: 2, transparent: false });
      const filename = `${slugify(rows[i].name)}.png`;
      zip.file(filename, png);
      manifest.rows.push({ row: i, name: rows[i].name, filename, ok: true });
    } catch (err) {
      manifest.failures.push({ row: i, name: rows[i].name, error: String(err) });
    }
    onProgress({ done: i + 1, total: rows.length });
  }
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  return { zip: await zip.generateAsync({ type: 'blob' }), manifest };
}

const BULK_ROW_CAP = 50;
```

Three deliberate constraints:

- **`concurrency: 1`.** The canvas DOM is shared. Two parallel rows would race on `setState` and produce arbitrarily mixed outputs. Future-you may be tempted to parallelize "for performance" — don't. The bottleneck isn't CPU; it's font rendering and image decoding inside `html-to-image`, both of which serialize anyway.
- **`BULK_ROW_CAP = 50`.** Above 50, refuse with a clear error: *"This file has 73 rows — please split into batches of 50 or fewer."* The cap exists because (a) browser memory at `pixelRatio: 2` × 50 cards × ~5 MB each ≈ 250 MB held while the ZIP builds, which approaches mobile-Safari OOM, and (b) the user can interrupt a 50-card run safely; a 500-card run feels like a black box.
- **Failed rows surface in `manifest.json`.** Never silently dropped. The teacher can see exactly which row failed and why.

### §5.2 Cap migration trigger

**No telemetry table.** The original A2 lock ([locked-schema bulk_cap_hit, before user breakpoint]) defined a Supabase table to count cap-hit events and trigger a server-side bulk migration after 3 hits in 30 days. The user breakpoint after Phase 5 turn 1 removed Supabase entirely — there's no DB to count into.

**The cap is now a hard limit with a UI explanation.** If the user uploads a 73-row CSV, they see "split into batches of 50 or fewer" and that's it. If the cap ever proves too tight in practice, the user will say so directly — no telemetry needed for a single-user / single-school tool.

**The escalation path stays documented** in §4.4 (long-tashkeel gate failure → `puppeteer-core` + `@sparticuz/chromium`). It's gated on the gate failing, not on a cap-hit count. If the bulk path ever needs to grow past 50, that's a deliberate decision to make at the time, not a telemetry-triggered automation.

### §5.3 Manifest shape

Inside every bulk ZIP:

```json
{
  "$schema": "...",
  "$generatedAt": "ISO-8601",
  "$artifactType": "verse",
  "$appVersion": "0.0.0",
  "$corpusSha256": "<sha from data/quran-corpus.sha256.txt>",
  "rows": [
    { "row": 0, "name": "لمار", "filename": "lamar.png", "citation": { "surah": 93, "ayah": 5 }, "backgroundId": "forest", "ok": true }
  ],
  "failures": [
    { "row": 7, "name": "ليلى", "error": "BackgroundNotFound: 'mountain' is not in catalogue" }
  ]
}
```

Original Arabic name preserved verbatim in `name`; Latin slug in `filename`. A teacher reconciling a roster against a ZIP can map every input row to either an output PNG or a documented failure.

---

## §6. Asset pipeline

### §6.1 Build-time `fs.access` check

`tooling/check-assets.ts` runs in `next build`'s `prebuild` script and on every CI job:

```ts
// tooling/check-assets.ts
import { access } from 'node:fs/promises';
import { join } from 'node:path';
import { backgrounds, certAssets, presets } from '@/data';

async function main() {
  const missing: string[] = [];
  const all = [
    ...backgrounds.flatMap(b => b.src ? [b.src] : []),
    ...certAssets.map(a => a.src),
    ...presets.flatMap(p => p.bg && !p.bg.startsWith('#') ? [p.bg] : []),
  ];
  for (const rel of all) {
    try { await access(join('public', rel)); }
    catch { missing.push(rel); }
  }
  if (missing.length) {
    console.error('Missing assets:\n' + missing.map(m => `  - ${m}`).join('\n'));
    process.exit(1);
  }
}
main();
```

Failure mode killed: the legacy's three broken cert images (`quran.png`, `colored pattern.png`, `ornament.png`) cannot recur, because the build fails before the page renders.

### §6.2 User-upload CORS strategy — N/A in v1

The original plan split CORS handling between a streamed asset-proxy (single export) and inline-once-and-reuse (bulk). Both paths existed to serve **user-uploaded** photo backgrounds from Supabase Storage as same-origin streams to satisfy `html-to-image`'s strictness.

The user breakpoint after Phase 5 turn 1 dropped user uploads entirely. All photo backgrounds in v1 are curated, baked into `data/backgrounds.ts`, and served from `public/backgrounds/`. They're already same-origin — no proxy, no inline-once cache, no CORS concerns.

If user uploads ever come back, the proxy + inline-once pattern is the canonical answer. Keeping the section here as a deletion record so a future contributor doesn't reinvent it differently.

### §6.3 The corpus install (R11)

The protocol is locked in [OPEN-QUESTIONS.md Q1](OPEN-QUESTIONS.md#q1--quran-corpus-source--redistribution--resolved) plus the two G1 additions: `--max-time 60` on the `curl` and **one atomic commit** for both the JSON and the checksum.

```bash
# tooling/install-tanzil.sh — run once per corpus version, output committed
set -euo pipefail
curl -fsSL --max-time 60 \
  "https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=txt-2&...&agree=true" \
  -o /tmp/quran-uthmani.txt
node tooling/tanzil-to-json.mjs /tmp/quran-uthmani.txt > data/quran-tanzil-uthmani.json
node tooling/normalize-corpus.mjs data/quran-tanzil-uthmani.json | sha256sum \
  | awk '{print $1}' > data/quran-corpus.sha256.txt
git add data/quran-tanzil-uthmani.json data/quran-corpus.sha256.txt
echo "Both files staged. Run: git commit -m 'data: install Tanzil Uthmani corpus + checksum'"
```

#### §6.3.1 What the SHA-256 hashes — locked [G2]

**The SHA covers the normalized JSON, not the file bytes and not the converter script.**

| Option | What it catches | What it false-flags |
|---|---|---|
| Hash the script | converter drift | equivalent transformations (formatting, equivalent JSON output) |
| Hash the file bytes | most drift | a `git` newline normalization or trailing-newline tweak |
| **Hash the normalized JSON** ✓ | real corpus drift | nothing — equivalent transformations produce equivalent output |

The normalization function lives at `tooling/normalize-corpus.mjs` and is the single source of truth. Any change to it is a **deliberate corpus-format migration** that ships in its own PR with a new checksum, not silent drift.

```js
// tooling/normalize-corpus.mjs
import { readFileSync } from 'node:fs';

/** Deep-sort all object keys; serialize with no whitespace; LF only; no trailing newline. */
function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    const sorted = {};
    for (const k of Object.keys(value).sort()) sorted[k] = sortKeys(value[k]);
    return sorted;
  }
  return value;
}

export function normalize(json) {
  return JSON.stringify(sortKeys(json), null, 0).replace(/\r\n/g, '\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  // CLI usage: node normalize-corpus.mjs <path.json>  →  prints normalized form to stdout
  const json = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  process.stdout.write(normalize(json));
}
```

Three properties locked by this normalization:

1. **Deep-sorted keys** — `Object.keys(obj).sort()` at every level. Two JSONs that differ only in key order produce identical hashes.
2. **No whitespace** — `JSON.stringify(..., null, 0)`. Indentation drift in the source file doesn't affect the hash.
3. **LF line endings, no trailing newline** — `.replace(/\r\n/g, '\n')`, no `\n` appended. Defends against `core.autocrlf=true` on Windows checkouts.

#### §6.3.2 The prebuild gate

```bash
# tooling/check-corpus-checksum.sh — runs in `next build`'s prebuild + on CI
set -euo pipefail
EXPECTED="$(cat data/quran-corpus.sha256.txt)"
ACTUAL="$(node tooling/normalize-corpus.mjs data/quran-tanzil-uthmani.json | sha256sum | awk '{print $1}')"
if [ "$EXPECTED" != "$ACTUAL" ]; then
  echo "Corpus checksum mismatch:"
  echo "  expected: $EXPECTED"
  echo "  actual:   $ACTUAL"
  echo "If this is a deliberate corpus update, run tooling/install-tanzil.sh and commit both files."
  exit 1
fi
```

Wired into `package.json`:

```jsonc
"scripts": {
  "prebuild": "bash tooling/check-corpus-checksum.sh && node tooling/check-assets.ts",
  "build":    "next build"
}
```

A drift between the corpus and the checksum **must** fail the build. Bytes-only path everywhere from origin (tanzil.net) to the JSON in `data/` — no LLM intermediary at any layer (R11).

---

## §7. Glyph allow-list (typed module, single source of truth)

The lock #3 from the brief. Lives at `lib/quran/glyph-allowlist.ts`:

```ts
// lib/quran/glyph-allowlist.ts

/**
 * Codepoints present in the Tanzil corpus but commonly stripped by Arabic
 * webfont subsets. Allowed to differ between corpus text and rendered text;
 * not allowed to differ between corpus text and the regression baseline.
 *
 * Add entries here as Phase-4 long-tashkeel testing surfaces new ones.
 * NEVER inline these codepoints in callsites — the set is the contract.
 */
export const TANZIL_ONLY_GLYPHS: ReadonlySet<number> = new Set([
  0x0670,  // ARABIC LETTER SUPERSCRIPT ALEF (dagger alif) — stripped by some Amiri subsets
  0x06D6,  // ARABIC SMALL HIGH LIGATURE SAD WITH LAM WITH ALEF MAKSURA (waqf)
  0x06D7,  // ARABIC SMALL HIGH LIGATURE QAF WITH LAM WITH ALEF MAKSURA (waqf)
  0x06D8,  // ARABIC SMALL HIGH MEEM INITIAL FORM (waqf)
  // Phase 4 may extend this set; never silently — every addition is a PR with a failing test.
]);

export function stripTanzilOnlyGlyphs(s: string): string {
  let out = '';
  for (const ch of s) {
    if (!TANZIL_ONLY_GLYPHS.has(ch.codePointAt(0)!)) out += ch;
  }
  return out;
}

export function isTanzilOnlyGlyph(cp: number): boolean {
  return TANZIL_ONLY_GLYPHS.has(cp);
}
```

**Consumers** (cross-checked by an `eslint-no-restricted-imports`-style check that bans inline tashkeel codepoint lists outside this module):

| Consumer | Why |
|---|---|
| R12 reference DOM-vs-imageText comparator (Phase 8) | the only legitimate way text can differ between corpus and image |
| `lib/quran/search.ts` `searchVerses` query normalizer | `stripTanzilOnlyGlyphs(query) → match against stripped corpus` — display still uses original tashkeel |
| Bulk export manifest validator | rejects rows whose verse text would ship with un-listed missing glyphs |

The day someone sneaks `if (cp === 0x0670)` into a comparator file is the day search and regression diverge. Lint rule prevents that.

---

## §8. Data flow

```mermaid
flowchart LR
    subgraph Build["Build time (CI)"]
        T[(quran-tanzil-uthmani.json)]
        SHA[quran-corpus.sha256.txt]
        BG[backgrounds.ts]
        CC[cert-copy.ts]
        SU[surahs.ts]
        FT[fonts.ts]
        SHACHK{sha256sum -c}
        FSAC{fs.access}

        T --> SHACHK
        SHA --> SHACHK
        BG --> FSAC
        CC --> FSAC
    end

    subgraph Server["Server (Next.js Route Handlers + RSC)"]
        QAPI[lib/quran/getVerse]
        VBATCH[/api/verse-batch/]
    end

    subgraph Client["Client (designer)"]
        URL{{URL params}}
        Z[Zustand slice]
        DC[<DesignerCanvas>]
        H2I[html-to-image]
        JPDF[jsPDF]
        ZIP[JSZip]
    end

    subgraph Output["Output"]
        PNG([single.png])
        PDF([single.pdf])
        BULK([bulk.zip + manifest.json])
    end

    SHACHK -.->|gate| QAPI
    FSAC  -.->|gate| DC
    T --> QAPI
    SU --> QAPI

    QAPI --> DC
    BG --> DC
    CC --> DC
    FT --> DC

    URL <-->|debounced 150ms<br/>see §3.4| Z
    Z --> DC

    QAPI --> VBATCH
    VBATCH -->|enriched rows<br/>with verseText| DC

    DC --> H2I
    H2I --> PNG
    PNG --> JPDF
    JPDF --> PDF
    PNG --> ZIP
    ZIP --> BULK

    style H2I fill:#d4edda,stroke:#155724
    style SHACHK fill:#f8d7da,stroke:#721c24
    style FSAC fill:#f8d7da,stroke:#721c24
```

Two boundaries to read carefully:

1. **The capture boundary** (green, `html-to-image`). Same-origin only. Every input feeding it is a `public/` static asset — no user uploads in v1, so no proxy or inline-once cache needed.
2. **The CI gates** (red, `sha256sum -c` and `fs.access`). Gate the build on every commit. Mismatch = no deploy.

---

## §9. Phase-3 entry checklist

Phase 3 (corpus + datasets + Next.js scaffold) starts only when **all** of these are green. Anything not on this list ships in Phase 4+:

- [ ] `ARCHITECTURE.md` reviewed and merged (this document).
- [ ] Tanzil Quran-Uthmani downloaded via the §6.3 protocol → committed to `data/quran-tanzil-uthmani.json` with checksum at `data/quran-corpus.sha256.txt`. CI gate `tooling/check-corpus-checksum.sh` passes.
- [ ] `git mv` of legacy files → `legacy/` (per [OPEN-QUESTIONS.md Q3](OPEN-QUESTIONS.md#q3--repository-layout--resolved)). Path-reference fix-up across all `migration/*.md` files.
- [ ] Next.js 15 + React 19 + TypeScript strict scaffold landed at the repo root with the file map from §2.4.
- [ ] `data/*.ts` typed catalogues generated from `migration/data/*.json`. Build fails on any drift.
- [ ] `lib/quran/glyph-allowlist.ts` (§7) + ESLint rule against inline tashkeel codepoint lists outside the module.
- [ ] `tooling/check-assets.ts` + `tooling/check-corpus-checksum.sh` both run in `prebuild`.
- [ ] Phase-8 P0 invariant suite (R1–R12) scaffolded — tests can be `.skip`'d but their files exist and types compile.
- [ ] CLAUDE.md rewritten to describe the Next.js app (the legacy "no package.json" rule retired explicitly).

Phase 3 does not start the designer surface — Phase 4 does. Phase 3 is the *data and contract* layer; Phase 4 is the editor.

---

## §10. Phase 3 build sequence [G3, locked]

Phase 3 lands in this order. Each step has something to verify against; CI is green from day one. No skipped suites masquerading as passing.

### Step 1 — Legacy move + path-reference fixup

Mechanical, reviewable in isolation, no behavior change. The complete `git mv` script is in [OPEN-QUESTIONS.md Q3](OPEN-QUESTIONS.md#q3--repository-layout--resolved). Plus a sed pass over `migration/*.md` to rewrite `(../legacy/index.html#` → `(../legacy/index.html#` and `(../legacy/verse.html#` → `(../legacy/verse.html#`. Same commit.

**Verification:** `git status` shows the rename detection on every moved file (no add/delete pairs); `grep -rE '\.\./(index|verse)\.html' migration/` returns nothing.

### Step 2 — Next.js scaffold with the routing skeleton

Typed route handlers returning `501 Not Implemented` for everything. Establishes:

- `package.json` with the Mathlogame-aligned dependency set (next 15, react 19, typescript 5, tailwindcss 3.4, html-to-image, jspdf, jszip, papaparse, zustand, framer-motion, lucide-react, radix primitives, react-hot-toast, tailwind-merge, clsx, class-variance-authority). Note: Supabase deps were initially included and **removed** after Phase 5 turn 1 per the user breakpoint — see §11.
- `tsconfig.json` with `strict: true`, paths aliased to `@/*`.
- `tailwind.config.ts` + `postcss.config.js`.
- `.eslintrc.json` with `next/core-web-vitals`, `@typescript-eslint`, `switch-exhaustiveness-check: error` (per A1).
- The eight routes from §1 + two route handlers, all rendering placeholder shells.
- `app/layout.tsx` importing `app/print.css`.
- No business logic. No state stores. No capture wiring.

**Verification:** `npm install && npm run build` succeeds; `npm run dev` serves all 10 routes with 200 / 501 as appropriate; `npx tsc --noEmit` passes.

### Step 3 — Typed catalogues

Generate `data/*.ts` from `migration/data/*.json`:

- `data/surahs.ts` — `readonly [Surah, ..., Surah] & { length: 114 }` typed tuple.
- `data/cert-copy.ts` — `Record<'male' | 'female', { placeholder; grant; participation; winner; dua; rankPrefix }>` — exhaustive key set, build fails on missing keys.
- `data/backgrounds.ts` — typed catalogue. Removed `forcesDarkMode` per Phase-2 decision.
- `data/palettes.ts`, `data/presets.ts`, `data/font-stack.ts` — same pattern.

Each catalogue exports an `$invariants` runtime check called once at module load:

```ts
// data/surahs.ts (excerpt)
if (SURAHS.length !== 114) throw new Error(`SURAHS.length === ${SURAHS.length}, expected 114`);
SURAHS.forEach((s, i) => { if (s.number !== i + 1) throw new Error(`SURAHS[${i}].number !== ${i + 1}`); });
```

**Verification:** `npx tsc --noEmit` passes; importing any catalogue in any test fixture loads without throwing; type-level test asserts `Length<typeof SURAHS> = 114`.

### Step 4 — Tanzil install + corpus checksum prebuild gate

Per §6.3 and OPEN-QUESTIONS.md Q1 + G1. Runs the locked `tooling/install-tanzil.sh` once. Commits `data/quran-tanzil-uthmani.json` + `data/quran-corpus.sha256.txt` atomically. Wires `prebuild` to `tooling/check-corpus-checksum.sh`.

May land in the **same PR** as steps 1–3 or as a clean follow-up — pick whichever reviews more cleanly.

**Verification:** `npm run prebuild` exits 0; deliberately tweaking one byte in the JSON makes it exit 1.

### Step 5 — Glyph allow-list module + ESLint enforcement

`lib/quran/glyph-allowlist.ts` per §7. Plus a custom ESLint rule `no-inline-tanzil-codepoints` that flags any of `0x0670 / 0x06D6 / 0x06D7 / 0x06D8` written as a literal outside the allow-list module. Implementation: `eslint-plugin-local-rules` is fine — the rule scans for `Literal` nodes whose value is one of the four numbers and reports unless `node.parent` traces up to `lib/quran/glyph-allowlist.ts`.

**Verification:** the rule fires on a deliberately planted `0x0670` in a stub file; passes on the legitimate use inside the allow-list module.

### Step 6 — R1–R12 test suite scaffolded

Every R-series invariant from [preserve-fix-drop.md](preserve-fix-drop.md) gets a test file in `tests/invariants/`. Tests whose subjects don't yet exist use `it.todo('description')` — **never** `it.skip`, **never** `describe.skip`. The CI runner reports `it.todo` as a separate count from passing tests; a green CI is allowed to have `it.todo` entries, but every entry is a debt counted against future-Phase budgets.

**Verification:** CI runs the suite, prints "12 todo, 0 fail, X pass"; no test file is silently skipped.

### Step 7 — CLAUDE.md rewrite (LAST)

The rewrite reads the **real** `package.json`, the **real** `app/` tree, the **real** test suite, and documents what's there. **Doing this step last is the entire point** — a CLAUDE.md written before steps 1–6 would describe aspirational architecture; written after, it reflects the codebase as shipped. Same anti-pattern as step 4 of G3 in any project: docs derive from code, never the reverse.

The rewrite explicitly retires the legacy "no package.json" rule (which was correct *for* the legacy and is now obsolete).

**Verification:** every claim in CLAUDE.md is grep-checkable against a file path or command in the repo. No aspirational tense.

### Sequencing constraints

- Steps 1, 2, 3 may land in **one PR** or three sequential PRs — flexible, since each is independently verifiable.
- Step 4 may land with 1–3 or as a follow-up.
- Steps 5, 6, 7 are **strictly sequential**, each gated on the prior. Step 7 is last because it's documentation-of-reality.

Phase 4 (designer surface — `<DesignerCanvas>`, controls, capture pipeline, long-tashkeel gate) gates on Phase 3 landing cleanly with all R1–R12 tests at minimum `it.todo`-green and the corpus-checksum prebuild passing.

---

## §11. Decisions explicitly deferred

These are not Phase 2's job. Listed so they don't leak into ARCHITECTURE.md by accident later:

- **shadcn/ui component fork strategy.** Use the registry directly until a component needs RTL-specific divergence; fork at that point.
- **Service-worker / offline mode.** Schools sometimes have flaky internet. Out of scope until a real request lands.
- **Stripe / paid tiers.** Mathlogame's roadmap; not this product.
- **Hadith / dua corpus expansion.** R11 anticipates it; Phase 5+ work.
- **Server-side bulk path.** Built only if §4.4 long-tashkeel gate fails — not on a telemetry trigger.
- **Persian/Urdu/Indonesian Quran translations.** Not requested; out of scope.
- **Print-fidelity test on a real printer.** Manual QA at v1 launch; CI only checks the PDF output bytes.

### Removed by user breakpoint (after Phase 5 turn 1)

These were in the original brief and the original ARCHITECTURE.md but are explicitly NOT in v1. They each have an obvious return path if the use case ever materialises — listed here so a future contributor doesn't reinvent them differently:

- **Supabase (auth, RLS, Storage, migrations).** v1 is stateless. URLs are the save mechanism; `/templates` is a static gallery of `data/presets.ts`. If user-saved designs come back, the original schema (`designs` + `templates` + `assets` tables, magic-link auth, RLS) is the canonical answer. `@supabase/ssr` + `@supabase/supabase-js` removed from `package.json`.
- **User-uploaded photo backgrounds.** All photo backgrounds are curated, baked into `data/backgrounds.ts`, and served from `public/backgrounds/`. The `/api/asset-proxy` route + the bulk inline-once cache (formerly §6.2) are both unnecessary without uploads.
- **`/library` route.** Removed. URL bookmarking is the save mechanism — the `/about` page mentions this if discovery becomes a problem.
- **`bulk_cap_hit` telemetry table.** Removed. The 50-row cap surfaces a UI message; no DB to count into.
- **Cross-device persistence + multi-tenant template ownership.** Both followed from auth, both gone with auth.
