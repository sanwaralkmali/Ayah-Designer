# Open Questions — Phase 1 → Phase 2 (RESOLVED)

All five questions are resolved. This file is now an archive of the decisions and the constraints they imposed on Phase 2/3.

---

## Q1 — Quran corpus source & redistribution ✅ RESOLVED

**Decision:** Tanzil **Quran-Uthmani** (Hafs).

**Rationale:** Non-commercial educational use is permitted under Tanzil's terms. The school's competition qualifies. Commercial use entering the roadmap later requires a separate KFGQPC permission track on a 4–6 week clock — flagged but not now.

**Phase 3 install protocol (binding):**

```bash
# data/quran-tanzil-uthmani.json install — runs once, output committed
curl -fsSL "https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=txt-2&...&agree=true" \
  -o /tmp/quran-uthmani.txt
node tooling/tanzil-to-json.mjs /tmp/quran-uthmani.txt > data/quran-tanzil-uthmani.json
sha256sum data/quran-tanzil-uthmani.json > data/quran-corpus.sha256.txt
git add data/quran-tanzil-uthmani.json data/quran-corpus.sha256.txt
```

**The protocol is non-negotiable on three points** — all derived from a real failure mode encountered during Phase-1 verification:

1. **Direct binary download.** Never through an LLM-summarising intermediary. WebFetch's summariser corrupted U+06D6 (small-high-seen waqf mark) into U+2316 (position indicator) when fetching Q. 20:46 during Phase 1. A single corrupted character in the corpus would silently break the regression test — and worse, would print on a school certificate.
2. **SHA-256 pinned and version-controlled.** `data/quran-corpus.sha256.txt` is checked at every CI run via `sha256sum -c`. Build fails if drift. Committed alongside the JSON so a `git diff` on the corpus is impossible-to-miss.
3. **Attribution surface.** `/about` page renders `Quran text from the [Tanzil project](https://tanzil.net), version X.Y — Hafs Uthmani.` — a real link, no copy-paste boilerplate.

This invariant is logged as **R11** in [preserve-fix-drop.md](preserve-fix-drop.md) and gets a CI test in [LEGACY-BEHAVIORS.md](LEGACY-BEHAVIORS.md) §5 row R10/R11.

---

## Q2 — Capture engine ✅ RESOLVED (deviation approved)

**Decision:** `html-to-image ^1.11` for capture, `jspdf ^4.2` for PDF. The brief's `modern-screenshot` + Playwright recommendation is overridden by the portfolio rule.

**Verification gate — the Phase-4 long-tashkeel test:** Render the three reference verses (Q. 93:5, Q. 10:89, Q. 20:46) in `<DesignerCanvas>` via `html-to-image` at `pixelRatio: 2`, save to PNG, eyeball each output for:

- Tashkeel positions intact (no shifted shadda/fatha/kasra/dhamma)
- Sukun and waqf marks preserved (U+06D6, U+0652, U+0670 dagger-alif)
- No glyph substitution ("hollow" rectangles, missing combining marks)
- No off-canvas clipping at 2× scale

If the gate fails → fallback to **`puppeteer-core` + `@sparticuz/chromium`** as a Vercel function (Mathlogame-compatible, ~50 MB of cold-start, acceptable for sub-30-sec bulk export). Playwright is excluded — it's heavy, and Mathlogame's "removed html2canvas" pattern signals the project keeps its capture stack lean.

---

## Q3 — Repository layout ✅ RESOLVED

**Decision: in-place rebuild.** Next.js takes the repo root.

**Migration step (executes at Phase-3 start, before any new code lands):**

```
mkdir legacy
git mv index.html        legacy/index.html
git mv verse.html        legacy/verse.html
git mv icons/            legacy/icons/
git mv backgrounds/      legacy/backgrounds/
git mv tulip.png         legacy/tulip.png
git mv logo.ico          legacy/logo.ico
git mv lamar.png layal.png shatha.png  migration/references/
# .vscode/ stays — not legacy
# CLAUDE.md gets rewritten in Phase 2 to describe the Next.js app
```

**Path-reference fix-up:** Every `../index.html#L...` and `../verse.html#L...` in `migration/*.md` will need rewriting to `../legacy/index.html#L...`. This is mechanical (one `find migration -name '*.md' | xargs sed -i 's|../index.html|../legacy/index.html|g'`-shaped command) and should run as part of the same commit that does the `git mv`. Adding to the Phase-3 todo list.

---

## Q4 — Reference-baseline backgrounds ✅ RESOLVED

**Decision:** Source equivalents from Unsplash. Visual-regression threshold relaxed from ΔE ≤ 1.0 to **ΔE ≤ 3.0**. Tightens to ΔE ≤ 1.0 if matching originals surface later (drop them in `migration/references/source-backgrounds/`).

**Phase-3 deliverable:** `migration/references/SOURCES.md` with three Unsplash links (forest, ocean, burgundy Islamic geometric tile), photographer attribution, and license confirmation. The license MUST be Unsplash-license-compatible (free for commercial use, no attribution required, but we'll attribute anyway as a courtesy).

---

## Q5 — Bulk-CSV column shape ✅ RESOLVED

**Decision:** Two CSVs (verse and cert), defaults accepted. Column-mapping wizard at both `/cert/bulk` and `/verse/bulk` from day one — schools upload their existing roster, not reformat to ours.

**Frozen schemas (the wizard maps user columns onto these):**

```csv
# verse-card bulk
name,surahNumber,ayahFrom,ayahTo,backgroundId,templateId,fontId,textColor,showName

# cert bulk
name,gender,level,certType,date,rank
```

`showName: true|false` is added — keeps the corner-badge slot wired but defaults to `false` to match the references. One column-toggle away from re-enabling.

---

## Phase 2 entry criteria — ALL GREEN

- ✅ Q1 resolved (Tanzil Quran-Uthmani, install protocol locked).
- ✅ Q2 resolved (`html-to-image` + `jspdf`, long-tashkeel gate at Phase 4).
- ✅ Q3 resolved (in-place rebuild, legacy/ move at Phase 3 start).
- ✅ Q4 resolved (Unsplash backgrounds, ΔE ≤ 3.0 relaxed).
- ✅ Q5 resolved (two CSVs + column-mapping wizard).
- ✅ Reference citations re-derived against Tanzil — `references/manifest.json` is canonical.
- ✅ `forcesDarkMode` excised from `backgrounds.json` + `palettes.json`. Replaced by per-design dark-mode toggle.
- ✅ Reference-corpus integrity test added to Phase 8 plan as P0.
- ✅ Tanzil-fetch-protocol gotcha (no LLM summarisers) recorded as R11.

**Proceed to ARCHITECTURE.md.**
