---
name: Verify
description: Run the manual verification recipe before declaring a change done. There are no automated tests — print fidelity and PNG export break silently, so they must be eyeballed.
---

## Verify

This project has no compiler, linter, or tests. Every change ships through manual verification in a real browser. Skip this and you ship broken print output.

### 1. Reload both pages

Live Server runs on port `5501`. Open both:

- `http://127.0.0.1:5501/index.html`
- `http://127.0.0.1:5501/verse.html`

If Live Server isn't running, ask the user to start it (right-click the file → Open with Live Server). Don't try to start an alternate server — the port is fixed in `.vscode/settings.json`.

### 2. Certificate (`index.html`) — golden path

- Type a name, switch **الجنس** between `طالب` / `طالبة` → confirm the grant line, reason, dua, and rank prefix all change wording (مشاركته → مشاركتها, etc.).
- Switch **نوع الشهادة** through all three options:
  - `participation` → title is purple "شهـادة شكـر وتقديـر", no rank badge.
  - `first` → title flips to gold "شهـادة تفـوق وحفـظ", rank badge shows "الفائز/الفائزة بالمركز الأول".
  - `second` → same as first, badge says "الثاني".
- Change the date — confirm Arabic-locale formatting in the seal area.
- Click **طباعة الشهادة** → in the print preview, verify:
  - Full A4 landscape (297×210mm), no second blank page.
  - Outer blue border + inner gold border both visible (color preserved — `print-color-adjust: exact`).
  - Tulip logo and Quran icon render (not broken-image placeholders).
  - No control panel or page title in the printed output.

### 3. Verse designer (`verse.html`) — golden path

- Paste a real ayah with markers, e.g. `بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ ﴿١﴾ الْحَمْدُ لِلَّهِ ﴿٢﴾` → confirm the markers vanish from the textarea and the verse-number field auto-fills with `١ - ٢` (or comma list).
- Search the **السورة** combobox by Arabic name (سورة), number (٢), and English transliteration (Baqarah) — all three must surface results.
- Type a verse number out of range (e.g. `9` for Al-Fatiha) → red hint appears under the input.
- Cycle through a few **خط الآية** options — each font's `<option>` should render in its own typeface in the dropdown.
- Pick a dark background (e.g. `سماء وهلال`) — verse text and surah label should switch to light mode automatically.
- Click each export button:
  - **تصدير PNG — ويب (1080px)** → downloaded file is 1080px wide.
  - **تصدير PNG — طباعة (3000px)** → 3000px wide, sharp at full zoom.
  - **خلفية شفافة (PNG)** → opens with no white background (check by dropping it on a colored canvas or viewing with a checkerboard-aware viewer).
- Filename should include the surah's English name + verse range (e.g. `Al-Fatihah_1-4_web.png`).

### 4. Diff re-read

`git diff` the touched file(s) and read your own change cold. There is no type system — typos in CSS variable names or DOM IDs only surface visually.

### 5. Report

State the result as one of:
- ✅ Verified — `<one-line summary of what was tested>`.
- ⚠️ Verified with a caveat — `<what couldn't be confirmed and why, e.g. printer not available, screen reader not tested>`.
- ❌ Verification failed — `<what's broken, file:line if known>`.
