# Changelog

All notable changes to **Kanji Bridge 漢字ブリッジ** are documented here.
This project follows [Semantic Versioning](https://semver.org/).

## [1.5.1-beta] — 2026-12-17

- **New "paper" design.** Warm off-white page, Manrope headlines, DM Sans interface and a Noto Serif JP (mincho) reading view with red furigana on a washi-paper panel. AkihiroLabs navy stays the main colour.
- **Side-by-side workspace:** 01 / INPUT on the left, 02 / OUTPUT on the right (stacked on phones). The output panel is always visible.
- **New hero** with a 橋 → はし "bridge" illustration.
- **Example cards** with icons and JLPT level badges; tap one to add furigana right away. "More examples" shows all eight.
- **Tap-to-fix** now opens inline inside the reading panel, and words can be fixed with the keyboard (Tab + Enter).
- AkihiroLabs label kept in the header and footer; new "Your text stays in this browser" note.
- Service worker cache bumped to `kanji-bridge-v5`.

## [1.5.0] — 2026-12-17

- **More accurate readings for numbers and counters.** Sound changes are now applied: 三本 さんぼん, 1本 いっぽん, 六分 ろっぷん, 八杯 はっぱい, 三匹 さんびき, 一個 いっこ, 三階 さんがい, 一人 ひとり, 四人 よにん, 四時 よじ, 九時 くじ, 二日 ふつか, 二十日 はつか, 三月一日 ついたち, 二十歳 はたち. Multi-character numbers are read as one (二十, 三千円, 二〇二六年).
- **何 reads なん where it should** — 何ですか, 何の, 何だ.
- **Furigana sits only over the kanji** — 食べる shows た over 食, not たべ over 食べ; お茶 shows ちゃ over 茶.
- **Tap any word to fix its reading.** Fixes are saved on this device and used every time that word appears again; fixed readings are shown in cyan. Reset any time.
- **No more silent gaps** — words the dictionary has no reading for are underlined with a dotted line so you can add one.
- New `js/readings.js` reading engine; the worker now returns raw tokens. Service worker cache bumped to `kanji-bridge-v4`.

## [1.4.0] — 2026-10-26

- **Clearer, step-by-step UI** built for general Japanese learners: ① paste text → ② add furigana → ③ result.
- **Hero shows what furigana is** with a live sample sentence (日本語を勉強するのは楽しい).
- **New example texts by JLPT level** (N5–N1): self-introduction, weather, shopping, diary, station announcement, work email, news, novel — replacing the IT-only examples.
- **No more blocking loading screen** — the dictionary loads in the background with a small progress bar, and you can type straight away.
- **Result card appears only when there is a result**, styled like paper, with Hide/Show furigana, text size, Copy (plain text) and Save PDF.
- **Language switch: English / 日本語 / မြန်မာ** (remembered on this device; new `js/i18n.js`).
- App logo now shown in the header and footer; emoji replaced with line icons.
- Ctrl/⌘ + Enter adds furigana; character counter and Clear button on the input.
- Recent texts redesigned as a simple list with Open and PDF buttons.
- Service worker cache bumped to `kanji-bridge-v2`.

## [1.3.0] — 2026-10-26

- **Installable app (PWA).** An *Install* button appears in the top bar when your browser supports it.
- **Dictionary is cached** — the ~7MB Japanese dictionary downloads once, then loads instantly and works offline.
- Now hosted on Cloudflare at **https://kanji.akihirolabs.com** (moved from GitHub Pages).

## [1.2.0] — 2026-10-01

- Redesigned the UI for a simpler, tool-first layout: dropped the hero section and feature cards, so the furigana tool is visible immediately below a one-line intro.
- Restyled to the AkihiroLabs brand (navy #1E3A8A, white, charcoal) in place of the previous purple theme.
- Replaced the large "dictionary ready" banner with a small status dot.
- Added an output toolbar: furigana on/off toggle, A−/A+ font size control, Copy, and PDF export.
- Recent paragraphs history is now collapsed by default to reduce visual clutter.
- Added an AkihiroLabs Discord banner above the footer.
- Rebranded the exported PDF with a navy header (logo + AkihiroLabs label) and a footer with the Discord link.
- Footer restyled to a light theme matching the rest of the page.

## [1.1.0] — 2026-09-29

- New app logo in the AkihiroLabs family style (navy base, white symbol, vermilion accent): `app-icon.png`, `favicon.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`.
- The page now has a favicon and a home-screen icon.

## [1.0.0] — 2026-09-28

- Split the single-file `index.html` into `index.html`, `css/style.css` and `js/app.js`.
- Added `js/version.js`, `README.md` and `CHANGELOG.md`.
- Repository renamed from `Kanji-Bridge-By-Akihiro` to `kanji-bridge`.
- No feature or behavior changes.
