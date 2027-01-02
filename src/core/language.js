/* Texts in the languages that are added to Vietnamese and English. The program writes every text in those two;
   for the others the English text is the key of a dictionary (src/lang/*.json). A text with values in it is
   found by its pattern: "{0} of {1} rows". A text without a translation stays English. */
(function (self) {
  "use strict";

  /* name as the speakers write it, code for html lang, fonts that have the letters */
  const ADDED = {
    ja: { name: "日本語", tag: "ja", fonts: '"Yu Gothic UI", "Meiryo", "Hiragino Sans", "Noto Sans CJK JP"' },
    zh: {
      name: "简体中文",
      tag: "zh-CN",
      fonts: '"Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC"',
    },
    ko: {
      name: "한국어",
      tag: "ko",
      fonts: '"Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans CJK KR"',
    },
  };
  const LETTER = /\p{L}{2}/u;
  const START = 3;
  const SANS = '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  const books = {};
  const missing = new Set();
  /* names from the table: they stay as the user wrote them, also when a word is in the dictionary */
  const kept = new Set();
  /* translated text -> English, for the few places that read a text back from the page */
  const origin = new Map();
  let current = "vi";

  const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const longestFirst = (first, second) => second.fixed - first.fixed;
  function makeBook(entries) {
    const byStart = new Map();
    const open = [];
    for (const [english, translated] of Object.entries(entries)) {
      if (!/\{\d\}/.test(english)) continue;
      const order = [];
      const pieces = english.split(/\{(\d)\}/);
      const source = pieces.map((piece, index) => {
        if (index % 2 === 0) return escaped(piece);
        order.push(piece);
        return "([\\s\\S]*?)";
      });
      const fixed = pieces.filter((_, index) => index % 2 === 0).join("").length;
      const pattern = { test: new RegExp(`^${source.join("")}$`), order, translated, fixed };
      if (pieces[0].length >= START) {
        const start = pieces[0].slice(0, START);
        byStart.set(start, [...(byStart.get(start) || []), pattern]);
      } else if (LETTER.test(pieces.filter((_, index) => index % 2 === 0).join(""))) {
        open.push(pattern);
      }
    }
    byStart.forEach((list) => list.sort(longestFirst));
    return {
      entries: new Map(Object.entries(entries)),
      byStart,
      open: open.sort(longestFirst),
      known: new Map(),
    };
  }

  function search(book, english, depth) {
    if (depth && kept.has(english)) return english;
    const exact = book.entries.get(english);
    if (exact !== undefined) return exact;
    /* spaces at the ends belong to the sentence around the text */
    const [, before, inner, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(english);
    if (before || after) {
      const found = search(book, inner, depth);
      if (found !== undefined) return before + found + after;
    }
    if (depth > 3) return undefined;
    /* the pattern with the most fixed text fits best, whether it begins with words or with a value */
    const first = book.byStart.get(english.slice(0, START)) || [];
    const candidates = first.length ? [...first, ...book.open].sort(longestFirst) : book.open;
    for (const { test, order, translated } of candidates) {
      const match = test.exec(english);
      if (!match) continue;
      const values = {};
      order.forEach((name, index) => {
        const value = match[index + 1];
        values[name] = search(book, value, depth + 1) ?? value;
      });
      return translated.replace(/\{(\d)\}/g, (_, name) => values[name]);
    }
    return undefined;
  }
  function translate(code, english) {
    const book = books[code];
    const text = String(english);
    if (!book || !LETTER.test(text)) return text;
    let found = book.known.get(text);
    if (found === undefined) {
      found = search(book, text, 0);
      if (found === undefined) {
        missing.add(text);
        found = text;
      }
      if (book.known.size > 20000) book.known.clear();
      book.known.set(text, found);
      if (origin.size > 20000) origin.clear();
      origin.set(found, text);
    }
    return found;
  }
  function keep(names) {
    const fresh = names.filter((name) => LETTER.test(name) && !kept.has(name));
    if (!fresh.length) return;
    if (kept.size > 20000) kept.clear();
    fresh.forEach((name) => kept.add(name));
    Object.values(books).forEach((book) => book.known.clear());
  }

  self.SPCLanguage = {
    ADDED,
    missing,
    translate,
    keep,
    use: (code) => (current = code),
    now: () => current,
    /* fonts of a chart: an exported picture has no language of its own, so the fonts are named */
    sans: (code = current) => (ADDED[code] ? SANS.replace("Arial", ADDED[code].fonts + ", Arial") : SANS),
    english: (text) => origin.get(text) ?? text,
    has: (code) => !!books[code],
    load: (code, entries) => (books[code] = makeBook(entries)),
    /* one language: "both" counts as Vietnamese */
    one: (code, english, vietnamese) =>
      code === "en" ? english : ADDED[code] ? translate(code, english) : vietnamese,
  };
})(typeof window === "undefined" ? globalThis : window);
