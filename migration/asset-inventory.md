# Legacy Asset Inventory

Every binary asset in the repo, every reference to it, every build-time validation status. Cross-checked at 2026-05-04 against `index.html` and `verse.html` byte-for-byte.

The rebuild's `data/backgrounds.ts` and `data/cert-assets.ts` will run `fs.access` over every `src` at build time. A missing asset must fail the build — not render a broken-image glyph.

---

## Files on disk (15 binaries)

| File | Bytes | Used by | Status |
|---|---|---|---|
| `tulip.png` | 141,812 | [index.html:203](../legacy/index.html#L203) | ✅ resolved |
| `logo.ico` | 4,286 | [index.html:7](../legacy/index.html#L7), [verse.html:7](../legacy/verse.html#L7) | ✅ resolved |
| `icons/quran.png` | — | [verse.html:486, 796, 805](../legacy/verse.html#L486) | ✅ resolved |
| `icons/ornament.png` | — | [verse.html:156, 767, 816](../legacy/verse.html#L156) | ✅ resolved |
| `icons/colored pattern.png` | — | [verse.html:157, 776](../legacy/verse.html#L157) | ✅ resolved |
| `icons/pattern.png` | — | [verse.html:158, 791](../legacy/verse.html#L158) | ✅ resolved |
| `icons/pattern 3.png` | — | [verse.html:159](../legacy/verse.html#L159) | ✅ resolved |
| `icons/pattern 4.png` | — | [verse.html:160](../legacy/verse.html#L160) | ✅ resolved |
| `icons/pattern 5.png` | — | [verse.html:164](../legacy/verse.html#L164) | ✅ resolved |
| `icons/islamic-pattern.png` | — | [verse.html:161](../legacy/verse.html#L161) | ✅ resolved |
| `icons/bismillah.png` | — | [verse.html:162](../legacy/verse.html#L162) | ✅ resolved |
| `icons/rub-el-hizb.png` | — | [verse.html:163](../legacy/verse.html#L163) | ✅ resolved |
| `backgrounds/background-1.jpg` | — | [verse.html:582, 971](../legacy/verse.html#L582) | ✅ resolved |
| `backgrounds/background-2.jpg` | — | [verse.html:583, 981](../legacy/verse.html#L583) | ✅ resolved |
| `backgrounds/background-3.jpg` | — | [verse.html:584, 974](../legacy/verse.html#L584) | ✅ resolved |
| `backgrounds/background-4.jpg` | — | [verse.html:585, 977](../legacy/verse.html#L585) | ✅ resolved |
| `backgrounds/background-5.jpg` | — | [verse.html:586](../legacy/verse.html#L586) | ✅ resolved |
| `lamar.png` | — | reference output (not referenced from code) | ✅ regression target |
| `layal.png` | — | reference output (not referenced from code) | ✅ regression target |
| `shatha.png` | — | reference output (not referenced from code) | ✅ regression target |

---

## 🔴 BROKEN references — root paths that resolve to nothing

These ship today on the certificate — every printed cert renders three broken-image glyphs.

| Reference | At | What it expects | What exists | Fix in rebuild |
|---|---|---|---|---|
| `<img src="quran.png">` | [index.html:212](../legacy/index.html#L212) | `./quran.png` | only `icons/quran.png` | Move to `public/icons/quran.png`; reference via `next/image` from cert assets registry |
| `<img src="colored pattern.png">` | [index.html:222](../legacy/index.html#L222), [index.html:224](../legacy/index.html#L224) | `./colored pattern.png` | only `icons/colored pattern.png` | Same. Also rename without space → `colored-pattern.png` |
| `<img src="ornament.png">` | [index.html:274](../legacy/index.html#L274) | `./ornament.png` | only `icons/ornament.png` | Same |

Build-time guard for the rebuild:

```ts
// tooling/check-assets.ts — runs in `next build` prebuild step
import { access } from 'node:fs/promises';
import { backgrounds, certAssets } from '@/data';

for (const a of [...backgrounds, ...certAssets]) {
  await access(`public/${a.src}`); // throws → build fails
}
```

---

## 🟠 External hot-link — to be removed

| Reference | At | Reason it must die |
|---|---|---|
| `https://via.placeholder.com/150/ffffff/5c3b8b?text=Tulip+Logo` | [index.html:203](../legacy/index.html#L203) `onerror` | Third-party request triggered if `tulip.png` ever fails. Privacy + dependency leak. The rebuild will surface a missing logo as a visible empty box, not a stock placeholder image. |
| `https://cdn.tailwindcss.com` | [index.html:8](../legacy/index.html#L8), [verse.html:8](../legacy/verse.html#L8) | Replaced by the locally-installed `tailwindcss` dependency, configured the Mathlogame way (`tailwindcss ^3.3` + `postcss.config.js`). |
| `https://fonts.googleapis.com/css2?...` | [index.html:9](../legacy/index.html#L9), [verse.html:10](../legacy/verse.html#L10) | Replaced by `next/font/google` — fonts are bundled, no runtime fetch. |
| `https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/...` | [verse.html:9](../legacy/verse.html#L9) | Replaced by the local `html-to-image` dependency (matches Mathlogame's capture stack — Mathlogame explicitly removed `html2canvas` in V9.6.1). |

---

## 🟡 Unused / orphaned assets

None. Every file in `icons/` and `backgrounds/` is referenced. `lamar.png` / `layal.png` / `shatha.png` are reference outputs and intentionally not referenced from code — they are the visual ground truth for Phase 8 regression.

---

## Reference output spec (visual ground truth)

These three files are what the rebuild's verse-card output must reproduce within ΔE ≤ 3.0 (relaxed; tightens to ≤ 1.0 once matching backgrounds are sourced — see [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md) Q4) from input parameters alone (Phase 8.2). Citations were independently re-derived against the Tanzil-Uthmani corpus on 2026-05-04 — the structured, single-source-of-truth record is [`references/manifest.json`](references/manifest.json).

| File | Verse | Citation | Background | Text color |
|---|---|---|---|---|
| `lamar.png` | `وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ` | **Q. 93:5 — Ad-Dhuhaa** ✓ verified | Forest macro (dense conifer) | dark green ≈ `#1f6b34` |
| `layal.png` | `قَالَ قَدْ أُجِيبَتْ دَعْوَتُكُمَا` (excerpt — first 4 words) | **Q. 10:89 — Yunus** ✓ verified — Allah's response to Musa & Harun's du'a; the dual ضمير `دَعْوَتُكُمَا` rules out every other candidate | Ocean / open water | dark navy ≈ `#1a2d6b` |
| `shatha.png` | `قَالَ لَا تَخَافَا إِنَّنِي مَعَكُمَا أَسْمَعُ وَأَرَىٰ` | **Q. 20:46 — Taa-Haa** ✓ verified — Allah reassuring Musa & Harun before Pharaoh; dual `تَخَافَا` + `مَعَكُمَا` are the disambiguators | Burgundy Islamic geometric tile | deep burgundy ≈ `#7a1f1f` |

**Phase-1 v1 errata:** the prior draft of this file cited Q. 46:30 (Al-Ahqaf) for layal and Q. 26:15 (Ash-Shu'araa) for shatha. Both were asserted from memory and **were wrong**. They have been re-derived against Tanzil and corrected. The "(paraphrase)" hedge on the prior layal entry was the tell — there is no paraphrase, the verse is verbatim. Both wrong citations were sanity-checked against Tanzil to confirm they don't match the image text:

- 46:30 returns `قَالُوا۟ يَٰقَوْمَنَآ إِنَّا سَمِعْنَا كِتَٰبًا أُنزِلَ مِن بَعْدِ مُوسَىٰ...` (jinn-after-Musa narrative, no dual du'a).
- 26:15 returns `قَالَ كِلَّا ۖ فَاذْهَبَا بِآيَاتِنَا ۖ إِنَّا مَعَكُم مُّسْتَمِعُون` (Allah commanding Musa & Harun to go; not the verse in shatha.png).

> **Naming note:** The brief calls these "personalized verse cards" with the student's name as the file name. None of the three rendered images displays the student's name. **The personalization is the file name + the verse choice.** That makes the bulk path simpler than expected: CSV row → `(name, surah, ayah, backgroundId)` → render verse-only card → save as `<slug(name)>.png`. The `dedicatee in a corner` slot from the brief's Phase 4 is an *optional* enhancement, not a requirement for parity with the references.

> **Verse-text source for visual regression:** the references' verse text must come from Tanzil verbatim. If we re-render Q. 93:5 from a different corpus (e.g. KFGQPC) and the tashkeel positions differ by a hairline, ΔE blows past threshold even with everything else perfect. The corpus chosen in `OPEN-QUESTIONS.md` Q1 — Tanzil Quran-Uthmani — is what the regression baseline is computed against, with the SHA-256 pinned in `data/quran-corpus.sha256.txt` (Phase 3).

> **Reference→corpus integrity test (P0).** Phase 8 includes a unit test that, for every entry in [`references/manifest.json`](references/manifest.json), calls `getVerse(surah, ayah)` against the installed Tanzil corpus and asserts the returned text matches `tanzilText`. The test catches the same class of memory-asserted-citation bug that hit Phase-1 v1 — permanently, at CI time. Test row added to [LEGACY-BEHAVIORS.md](LEGACY-BEHAVIORS.md) §5 row R10 and to [preserve-fix-drop.md](preserve-fix-drop.md).

---

## Asset directory layout in the rebuild

```
public/
├── backgrounds/
│   ├── background-1.jpg ... background-5.jpg   (preserved verbatim)
│   ├── forest.jpg                              (NEW — sourced for lamar baseline)
│   ├── ocean.jpg                               (NEW — sourced for layal baseline)
│   └── ornament-burgundy.jpg                   (NEW — sourced for shatha baseline)
├── icons/
│   ├── bismillah.png
│   ├── colored-pattern.png       (renamed from "colored pattern.png" — kill the space)
│   ├── islamic-pattern.png
│   ├── ornament.png
│   ├── outline-pattern.png       (renamed from "pattern.png" for clarity)
│   ├── pattern-3.png ... pattern-5.png   (renamed without spaces)
│   ├── quran.png
│   └── rub-el-hizb.png
├── tulip.png                     (school logo — certificate only)
└── logo.ico                      (favicon — both routes)

migration/references/             (Phase 8.2 regression baselines)
├── lamar.png
├── layal.png
└── shatha.png
```

The CHANGELOG.md (Phase 9 deliverable) maps each renamed file from old → new.
