/* What draw(t) of a chart receives, built in one place: the page uses it for small tables, the background worker
   (app/background.js) for large ones. Nothing here touches the page. */
(function () {
  "use strict";

  /* two languages in one text: "English⁣Tiếng Việt⁤" */
  const SECOND_START = "\u2063";
  const SECOND_PATTERN = /\u2063([^\u2063\u2064]*)\u2064/g;
  const flat = (text) => String(text).replace(SECOND_PATTERN, " / $1");
  /* text of the user never becomes a tag: a "<" that could open one is replaced, "p < 0.05" stays as it is */
  const safe = (text) =>
    String(text)
      .replace(/<(?=[a-z/!?])/gi, "‹")
      .replace(/<([^<>]*)>/g, "‹$1›");
  const pairFor = (language) => (english, vietnamese) =>
    language === "en"
      ? english
      : language === "vi"
        ? vietnamese
        : language !== "both"
          ? SPCLanguage.translate(language, english)
          : english === vietnamese
            ? english
            : `${english}${SECOND_START}${vietnamese}\u2064`;

  /* Numbers are shown with five significant digits, which is not enough when the data hardly vary around a
     large mean: 125000.2 and 125000.4 would both read 125000. A value close to the data of such a column gets
     as many decimals as the spread of the column needs. Whole numbers and limits typed by the user stay whole. */
  const SHOWN_DIGITS = 5;
  function levelOf(numbers) {
    const values = numbers.filter((value) => value !== null);
    if (!values.length) return [];
    const level = Core.mean(values);
    const spread = values.length > 1 ? Core.stdev(values) : 0;
    if (!level) return [];
    // no spread: the decimals of the value itself
    const own = (String(values[0]).split(".")[1] || "").length;
    const decimals = spread > Math.abs(level) * 1e-12 ? 2 - Math.floor(Math.log10(spread)) : own;
    const reach = 100 * Math.max(spread, 10 ** -own);
    return decimals > SHOWN_DIGITS - 1 - Math.floor(Math.log10(Math.abs(level)))
      ? [{ level, decimals, reach }]
      : [];
  }
  function formatNumber(value, readTyped, readLevels) {
    if (value == null || !Number.isFinite(value)) return "—";
    if (Number.isInteger(value) && Math.abs(value) < 1e15) return String(value);
    if (readTyped().has(value)) return String(Number(value.toPrecision(12)));
    const order = Math.floor(Math.log10(Math.abs(value)));
    const digits = readLevels()
      .filter(({ level, reach }) => Math.abs(Math.abs(value) - Math.abs(level)) < reach)
      .reduce((most, { decimals }) => Math.max(most, decimals + order + 1), SHOWN_DIGITS);
    return String(Number(value.toPrecision(Math.min(digits, 15))));
  }

  /* a reason why there is no chart, written for the user */
  class Refusal extends Error {}

  /* data: { num(column), cells(column), isNum(column) } */
  function build({ v, head, title, color, language, decimal, fmt, data }) {
    const pair = pairFor(language);
    SPCLanguage.use(language);
    const isAdded = !!SPCLanguage.ADDED[language];
    if (isAdded) SPCLanguage.keep(head.map(String));
    const stats = [];
    const notes = [];
    const text = (column) => {
      const cells = column >= 0 ? data.cells(column).map((item) => String(item).trim()) : [];
      if (isAdded) SPCLanguage.keep([...new Set(cells)].slice(0, 500));
      return cells;
    };
    return {
      stats,
      notes,
      context: {
        v,
        head,
        title,
        color,
        fmt,
        safe,
        num: (column) => (column >= 0 ? data.num(column) : []),
        text,
        isNum: data.isNum,
        skipped: (column) => {
          const cells = text(column);
          let last = cells.length - 1;
          while (last >= 0 && !cells[last]) last--;
          return data.num(column).filter((value, index) => value === null && index <= last).length;
        },
        language,
        n: (key) => Core.parseLimit(String(v[key]), decimal),
        tr: pair,
        stat: (labelEn, labelVi, value) => stats.push([pair(labelEn, labelVi), value]),
        note: (messageEn, messageVi) => notes.push(pair(messageEn, messageVi)),
        fail: (messageEn, messageVi) => {
          throw new Refusal(pair(messageEn, messageVi));
        },
      },
    };
  }

  window.ChartContext = { build, Refusal, formatNumber, levelOf, pairFor, flat, safe };
})();
