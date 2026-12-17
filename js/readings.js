/*!
 * AkihiroLabs — Kanji Bridge — reading engine
 * https://github.com/AkihiroZayar/kanji-bridge
 *
 * Turns kuromoji tokens into words with corrected readings, then into ruby HTML.
 *  1. Numbers + counters  (三本 → さんぼん, 一人 → ひとり, 六分 → ろっぷん, 二十歳 → はたち)
 *  2. 何 before だ/で/の/と  (何ですか → なんですか)
 *  3. Okurigana alignment  (食べ → 食[た]べ, お茶 → お茶[ちゃ])
 *  4. The user's own fixes, saved on their device, always win
 * Pure functions — no DOM — so they can be tested in Node.
 */
(function (root) {
  "use strict";

  const KANJI_RE = /[\u4E00-\u9FFF\u3400-\u4DBF\u3005\u3006\u30F6\u30F5]/; // incl. 々 〆 ヶ ヵ
  const NUM_CHARS_RE = /^[0-9０-９〇一二三四五六七八九十百千万何]+$/;

  function k2h(str) {
    return str.replace(/[\u30A1-\u30F6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
  }
  const hasKanji = s => KANJI_RE.test(s);
  const isKana = ch => /[\u3041-\u3096\u30A1-\u30FA\u30FC\u309D\u309E]/.test(ch);

  /* ── Numbers ────────────────────────────────────────────── */
  const KDIGIT = { "〇": 0, "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9 };
  const KUNIT = { "十": 10, "百": 100, "千": 1000 };

  function parseNumber(s) {
    if (s === "何") return { nan: true };
    s = s.replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0));
    if (/^[0-9]+$/.test(s)) return { value: parseInt(s, 10) };
    let total = 0, section = 0, cur = 0, sawDigit = false;
    for (const ch of s) {
      if (/[0-9]/.test(ch)) { cur = cur * 10 + (+ch); sawDigit = true; }
      else if (ch in KDIGIT) { cur = cur * 10 + KDIGIT[ch]; sawDigit = true; }
      else if (ch in KUNIT) { section += (sawDigit ? cur : 1) * KUNIT[ch]; cur = 0; sawDigit = false; }
      else if (ch === "万") { total += (section + cur || 1) * 10000; section = 0; cur = 0; sawDigit = false; }
      else return null;
    }
    return { value: total + section + cur };
  }

  const D = ["", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう"];
  function read4(n) {
    const th = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, te = Math.floor(n / 10) % 10, o = n % 10;
    let r = "";
    if (th) r += th === 1 ? "せん" : th === 3 ? "さんぜん" : th === 8 ? "はっせん" : D[th] + "せん";
    if (h) r += h === 1 ? "ひゃく" : h === 3 ? "さんびゃく" : h === 6 ? "ろっぴゃく" : h === 8 ? "はっぴゃく" : D[h] + "ひゃく";
    if (te) r += (te === 1 ? "" : D[te]) + "じゅう";
    if (o) r += D[o];
    return r;
  }
  function readNumber(v) {
    if (v === 0) return "ぜろ";
    if (!(v > 0 && v < 100000000)) return null;
    const man = Math.floor(v / 10000), rest = v % 10000;
    return (man ? read4(man) + "まん" : "") + read4(rest);
  }

  /* ── Counters ───────────────────────────────────────────── */
  const HROW = { "は": ["ぱ", "ば"], "ひ": ["ぴ", "び"], "ふ": ["ぷ", "ぶ"], "へ": ["ぺ", "べ"], "ほ": ["ぽ", "ぼ"] };
  const VOICE = { "か": "が", "き": "ぎ", "く": "ぐ", "け": "げ", "こ": "ご", "さ": "ざ", "し": "じ", "す": "ず", "せ": "ぜ", "そ": "ぞ" };
  // は-row counters that change after ん (3, 何, 千, 万): b or p
  const H_AFTER_N = { "本": "b", "杯": "b", "匹": "b", "分": "p", "泊": "p", "発": "p", "歩": "p" };
  const H_FOUR_P = { "分": 1, "泊": 1, "発": 1 };           // 4 よんぷん / よんぱく / よんぱつ
  const VOICE_AFTER_N = { "階": 1, "軒": 1, "足": 1 };       // さんがい / さんげん / さんぞく
  const FOUR_YO = { "時": 1, "人": 1, "年": 1, "円": 1 };     // よじ よにん よねん よえん
  const DAYS = { 2: "ふつか", 3: "みっか", 4: "よっか", 5: "いつか", 6: "むいか", 7: "なのか", 8: "ようか",
                 9: "ここのか", 10: "とおか", 14: "じゅうよっか", 20: "はつか", 24: "にじゅうよっか" };
  const SOKUON_END = ["いち", "ろく", "はち", "じゅう", "ひゃく"];

  /**
   * Reading for <number><counter>, or null to keep kuromoji's reading.
   * ctx.prevMonth: the word before ends in 月 (三月一日 → ついたち)
   */
  function counterReading(numStr, counter, counterKana, ctx) {
    const n = parseNumber(numStr);
    if (!n) return null;
    let num = n.nan ? "なん" : readNumber(n.value);
    if (num == null) return null;
    const v = n.nan ? null : n.value;
    let c = counterKana;

    // Whole-word specials
    if (counter === "人") { if (v === 1) return "ひとり"; if (v === 2) return "ふたり"; }
    if (counter === "日") {
      if (v === 1) return ctx && ctx.prevMonth ? "ついたち" : "いちにち";
      if (DAYS[v]) return DAYS[v];
    }
    if ((counter === "歳" || counter === "才") && v === 20) return "はたち";

    // Number tail changes for some counters
    if (v != null && v % 10 === 4 && FOUR_YO[counter]) num = num.replace(/よん$/, "よ");
    if (counter === "時" && v != null) {
      if (v % 10 === 7) num = num.replace(/なな$/, "しち");
      if (v % 10 === 9) num = num.replace(/きゅう$/, "く");
    }
    if (counter === "月" && c === "がつ" && v != null) {
      if (v % 10 === 4) num = num.replace(/よん$/, "し");
      if (v % 10 === 7) num = num.replace(/なな$/, "しち");
      if (v % 10 === 9) num = num.replace(/きゅう$/, "く");
    }

    const first = c.charAt(0);
    const tailEnd = SOKUON_END.find(e => num.endsWith(e));
    const endsN = num.endsWith("ん");

    if (HROW[first] && H_AFTER_N[counter]) {
      if (tailEnd) { num = num.slice(0, -1) + "っ"; c = HROW[first][0] + c.slice(1); }
      else if (endsN) {
        const four = v != null && v % 10 === 4 && !num.endsWith("せん") && !num.endsWith("まん");
        if (four) { if (H_FOUR_P[counter]) c = HROW[first][0] + c.slice(1); }
        else c = HROW[first][H_AFTER_N[counter] === "b" ? 1 : 0] + c.slice(1);
      }
    } else if (/[かきくけこ]/.test(first)) {
      if (tailEnd) num = num.slice(0, -1) + "っ";
      else if (endsN && VOICE_AFTER_N[counter] && (n.nan || v % 10 === 3)) c = VOICE[first] + c.slice(1);
    } else if (/[さしすせそたちつてと]/.test(first)) {
      if (tailEnd && tailEnd !== "ろく" && tailEnd !== "ひゃく") num = num.slice(0, -1) + "っ";
      else if (endsN && VOICE_AFTER_N[counter] && (n.nan || v % 10 === 3)) c = VOICE[first] + c.slice(1);
    }
    return num + c;
  }

  /* ── Tokens → words ─────────────────────────────────────── */
  // token: { s: surface, r: katakana reading or "", p: pos, p1, p2 }
  const isNumTok = t => t && t.p === "名詞" && t.p1 === "数" && NUM_CHARS_RE.test(t.s);

  function buildWords(tokens) {
    const words = [];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];

      // Number group (+ counter)
      if (isNumTok(t)) {
        let j = i, numStr = "";
        while (j < tokens.length && isNumTok(tokens[j])) { numStr += tokens[j].s; j++; }
        const ctr = tokens[j] && tokens[j].p2 === "助数詞" ? tokens[j] : null;
        const prev = words[words.length - 1];
        const prevMonth = !!(prev && /月$/.test(prev.s));
        if (ctr) {
          const r = counterReading(numStr, ctr.s, k2h(ctr.r || ""), { prevMonth });
          const fallback = tokens.slice(i, j + 1).map(x => x.r ? k2h(x.r) : null);
          words.push({ s: numStr + ctr.s, r: r || (fallback.every(Boolean) ? fallback.join("") : null) });
          i = j;
        } else {
          const n = parseNumber(numStr);
          const r = n && !n.nan ? readNumber(n.value) : (n && n.nan ? "なに" : null);
          words.push({ s: numStr, r: hasKanji(numStr) ? r : null });
          i = j - 1;
        }
        continue;
      }

      let r = t.r ? k2h(t.r) : null;

      // 何 → なん before だ/で/の/と (何ですか, 何の, 何だ)
      if (t.s === "何" && r === "なに") {
        const next = tokens[i + 1];
        if (next && /^[だでのと]/.test(next.s)) r = "なん";
      }

      words.push({ s: t.s, r: hasKanji(t.s) ? r : null });
    }
    return words;
  }

  /* ── Okurigana alignment ────────────────────────────────── */
  // Split a word into kanji/kana runs and match the kana runs against the
  // reading, so readings sit only over the kanji: 食べ + たべ → 食[た] べ
  function align(surface, reading) {
    const runs = [];
    for (const ch of surface) {
      const kind = isKana(ch) ? "k" : "x";
      if (runs.length && runs[runs.length - 1].kind === kind) runs[runs.length - 1].text += ch;
      else runs.push({ kind, text: ch });
    }
    if (runs.length === 1) return runs[0].kind === "x" ? [{ base: surface, rt: reading }] : null;
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp("^" + runs.map(r => r.kind === "x" ? "(.+?)" : esc(k2h(r.text))).join("") + "$");
    const m = k2h(reading).match(re);
    if (!m) return [{ base: surface, rt: reading }];
    let g = 1;
    return runs.map(r => r.kind === "x" ? { base: r.text, rt: m[g++] } : { base: r.text, rt: null });
  }

  /* ── Words → HTML ───────────────────────────────────────── */
  const escapeHtml = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function renderWords(words, fixes) {
    fixes = fixes || {};
    let html = "", count = 0, unknown = 0;
    words.forEach((w, i) => {
      if (!hasKanji(w.s)) { html += escapeHtml(w.s); return; }
      const fixed = Object.prototype.hasOwnProperty.call(fixes, w.s);
      const r = fixed ? fixes[w.s] : w.r;
      const cls = "kb-w" + (fixed ? " kb-fixed" : "") + (r ? "" : " kb-unknown");
      let inner;
      if (!r) { inner = escapeHtml(w.s); unknown++; }
      else {
        count++;
        inner = align(w.s, r).map(seg => seg.rt
          ? "<ruby>" + escapeHtml(seg.base) + "<rt>" + escapeHtml(seg.rt) + "</rt></ruby>"
          : escapeHtml(seg.base)).join("");
      }
      html += '<span class="' + cls + '" data-i="' + i + '" tabindex="0" role="button">' + inner + "</span>";
    });
    return { html, count, unknown };
  }

  const api = { k2h, parseNumber, readNumber, counterReading, buildWords, align, renderWords, hasKanji };
  root.KBReadings = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof self !== "undefined" ? self : this);
