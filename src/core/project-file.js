/* The project file (.spct): JSON text with the data as they were read, the steps that prepare them, the setup of
   each chart, and the charts of the report. Writing it, reading it and refusing what is not one. A file may come
   from anybody, so every part is checked before the app uses it. Described in docs/PROJECT-FILE.md. */
(function (self) {
  "use strict";

  const FORMAT = "spc-tracker-project";
  /* 2: reports in Japanese, Chinese and Korean. Other projects are still written as 1, for older versions. */
  const VERSION = 2;
  const versionOf = ({ report }) =>
    report.items.some(({ language }) => !["vi", "en"].includes(language)) ? 2 : 1;
  const LIMITS = { columns: 2000, rows: 2000000, charts: 400, report: 30, text: 100000, log: 5000 };

  /* finds a damaged or shortened file. It is no protection against a deliberate change. */
  function checksumOf(content) {
    const text = JSON.stringify(content);
    let [first, second] = [0xdeadbeef, 0x41c6ce57];
    for (let index = 0; index < text.length; index++) {
      const code = text.charCodeAt(index);
      first = Math.imul(first ^ code, 2654435761);
      second = Math.imul(second ^ code, 1597334677);
    }
    first = Math.imul(first ^ (first >>> 16), 2246822507) ^ Math.imul(second ^ (second >>> 13), 3266489909);
    second = Math.imul(second ^ (second >>> 16), 2246822507) ^ Math.imul(first ^ (first >>> 13), 3266489909);
    return [second, first].map((part) => (part >>> 0).toString(16).padStart(8, "0")).join("");
  }

  /* one line for each row of data, chart and report item, so that two files can be compared line by line */
  function write(project) {
    const content = { format: FORMAT, formatVersion: versionOf(project), ...project };
    content.checksum = checksumOf(content);
    const list = (items, space) =>
      items.length
        ? `[\n${items.map((item) => space + "  " + JSON.stringify(item)).join(",\n")}\n${space}]`
        : "[]";
    const object = (value, space, special = {}) =>
      `{\n${Object.entries(value)
        .map(([key, item]) => `${space}  ${JSON.stringify(key)}: ${(special[key] || JSON.stringify)(item)}`)
        .join(",\n")}\n${space}}`;
    const table = (item) =>
      object(item, "    ", { before: (rows) => list(rows, "      "), rows: (rows) => list(rows, "      ") });
    return (
      object(content, "", {
        data: (items) => `[\n    ${items.map(table).join(",\n    ")}\n  ]`,
        charts: (items) => list(items, "  "),
        report: (report) =>
          object(report, "  ", {
            tables: (items) => list(items, "    "),
            items: (items) => list(items, "    "),
          }),
        log: (items) => list(items, "  "),
      }) + "\n"
    );
  }

  /* why a file is refused: a code for the message of the app, and the place in the file */
  class ProjectError extends Error {
    constructor(code, place = "") {
      super(code + (place ? ": " + place : ""));
      this.code = code;
      this.place = place;
    }
  }
  const need = (condition, place) => {
    if (!condition) throw new ProjectError("damaged", place);
  };
  const isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);
  const isText = (value, most = LIMITS.text) => typeof value === "string" && value.length <= most;
  const isCount = (value, end) => Number.isInteger(value) && value >= 0 && value < end;
  const isCell = (value) =>
    value === null ||
    isText(value) ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value));
  const isRow = (row) => Array.isArray(row) && row.length <= LIMITS.columns && row.every(isCell);
  const isTable = (rows) => Array.isArray(rows) && rows.length <= LIMITS.rows && rows.every(isRow);
  const isResults = (rows) =>
    Array.isArray(rows) &&
    rows.every((row) => Array.isArray(row) && row.length === 2 && row.every((item) => isText(item)));
  /* settings are plain values under plain names: nothing that could change how objects work */
  const isPlain = (value, depth = 0) => {
    if (depth > 6) return false;
    if (Array.isArray(value)) return value.length <= 10000 && value.every((item) => isPlain(item, depth + 1));
    if (isObject(value))
      return Object.entries(value).every(
        ([key, item]) =>
          key.length <= 300 && !/__proto__|prototype|constructor/.test(key) && isPlain(item, depth + 1),
      );
    return isCell(value);
  };

  function checkSteps(steps, place) {
    need(isObject(steps), place);
    need(["auto", "dot", "comma"].includes(steps.decimal), place + ".decimal");
    need(/^(auto|[0-9]|10)$/.test(steps.headerRow), place + ".headerRow");
    need(Array.isArray(steps.columns) && steps.columns.length <= LIMITS.columns, place + ".columns");
    steps.columns.forEach((step, index) => {
      const at = `${place}.columns[${index}]`;
      need(isObject(step) && isText(step.name, 1000), at);
      if (step.kind === "formula") return need(isText(step.formula, 200), at + ".formula");
      need(step.kind === "correction" && isCount(step.column, LIMITS.columns), at);
      need(
        Array.isArray(step.cells) &&
          step.cells.every((cell) => Array.isArray(cell) && isCount(cell[0], LIMITS.rows) && isCell(cell[1])),
        at + ".cells",
      );
    });
    if (steps.filter !== null) {
      const { column, condition, value } = isObject(steps.filter) ? steps.filter : {};
      need(
        isCount(column, LIMITS.columns) &&
          [">", ">=", "<", "<=", "=", "!=", "has"].includes(condition) &&
          isText(value),
        place + ".filter",
      );
    }
    need(
      Array.isArray(steps.leftOut) &&
        steps.leftOut.every(
          (item) =>
            isObject(item) &&
            isCount(item.row, LIMITS.rows) &&
            isCount(item.column, LIMITS.columns) &&
            isText(item.reason),
        ),
      place + ".leftOut",
    );
  }
  function checkChart(chart, place, ids) {
    need(isObject(chart) && /^[\w-]{1,40}$/.test(chart.type), place + ".type");
    need(ids.has(chart.data), place + ".data");
    need(isObject(chart.inputs) && isPlain(chart.inputs), place + ".inputs");
    const { edits } = chart;
    need(
      isObject(edits) && isObject(edits.series) && isObject(edits.layout) && isPlain(edits),
      place + ".edits",
    );
    need(Object.values(edits.series).every(isObject), place + ".edits.series");
    need(chart.results === undefined || isResults(chart.results), place + ".results");
  }
  function checkReport(report) {
    need(isObject(report) && Array.isArray(report.tables) && Array.isArray(report.items), "report");
    need(report.items.length <= LIMITS.report, "report.items");
    report.tables.forEach((table, index) => need(isTable(table), `report.tables[${index}]`));
    report.items.forEach((item, index) => {
      const at = `report.items[${index}]`;
      need(
        isObject(item) && isText(item.title, 1000) && isText(item.source) && isText(item.results, 2e6),
        at,
      );
      need(["vi", "en", "ja", "zh", "ko"].includes(item.language), at + ".language");
      need(item.table === null || isCount(item.table, report.tables.length), at + ".table");
      need(/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(item.image), at + ".image");
    });
  }

  /* the change log; older versions have none */
  function checkLog(log) {
    need(Array.isArray(log) && log.length <= LIMITS.log, "log");
    log.forEach((entry, index) => {
      const at = `log[${index}]`;
      need(isObject(entry) && isText(entry.at, 30) && !Number.isNaN(Date.parse(entry.at)), at + ".at");
      need(["data", "setup", "format", "file", "cut"].includes(entry.kind), at + ".kind");
      need(entry.chart === null || /^[\w-]{1,40}$/.test(entry.chart), at + ".chart");
      for (const key of ["by", "item", "before", "after", "reason"]) {
        need(isText(entry[key], 1000), `${at}.${key}`);
      }
    });
  }

  /* the checked project, and whether its text was changed outside the app */
  function read(text) {
    let content;
    try {
      content = JSON.parse(text.replace(/^\uFEFF/, ""));
    } catch (error) {
      throw new ProjectError(
        /"format"\s*:\s*"spc-tracker-project"/.test(text.slice(0, 500)) ? "cut" : "other",
      );
    }
    if (!isObject(content) || content.format !== FORMAT) throw new ProjectError("other");
    if (!Number.isInteger(content.formatVersion) || content.formatVersion < 1)
      throw new ProjectError("damaged");
    if (content.formatVersion > VERSION) throw new ProjectError("newer", String(content.appVersion || ""));
    const { checksum, ...rest } = content;
    need(isText(content.appVersion, 50), "appVersion");
    need(isText(content.savedAt, 50), "savedAt");
    need(isText(content.title, 1000), "title");
    need(Array.isArray(content.data) && content.data.length <= 1, "data");
    content.data.forEach((item, index) => {
      const at = `data[${index}]`;
      need(isObject(item) && isText(item.id, 50), at + ".id");
      need(isObject(item.source) && isText(item.source.name), at + ".source");
      need(isTable(item.before), at + ".before");
      need(item.columns === null || isRow(item.columns), at + ".columns");
      need(isTable(item.rows) && item.rows.length > 0, at + ".rows");
      checkSteps(item.steps, at + ".steps");
    });
    const ids = new Set(content.data.map(({ id }) => id));
    need(Array.isArray(content.charts) && content.charts.length <= LIMITS.charts, "charts");
    content.charts.forEach((chart, index) => checkChart(chart, `charts[${index}]`, ids));
    need(content.open === null || /^[\w-]{1,40}$/.test(content.open), "open");
    checkReport(content.report);
    if (content.log !== undefined) checkLog(content.log);
    return { project: content, isChanged: checksum !== checksumOf(rest) };
  }

  /* rows as they were read: lines above the names, the names, the data */
  const splitTable = (table, skipped, hasNames) => ({
    before: table.slice(0, skipped),
    columns: hasNames ? table[skipped] : null,
    rows: table.slice(skipped + (hasNames ? 1 : 0)),
  });
  const joinTable = ({ before, columns, rows }) => [...before, ...(columns ? [columns] : []), ...rows];

  /* results that differ: [[label, before, now]]. Words depend on the language, so the numbers are compared. */
  const numbersIn = (text) => String(text).match(/-?\d+(?:[.,]\d+)*(?:e[-+]?\d+)?/gi) || [];
  function differences(before, now) {
    if (before.length !== now.length) return [["", String(before.length), String(now.length)]];
    return before.flatMap(([label, value], index) =>
      numbersIn(value).join() === numbersIn(now[index][1]).join() ? [] : [[label, value, now[index][1]]],
    );
  }

  self.ProjectFile = { VERSION, LIMITS, ProjectError, write, read, splitTable, joinTable, differences };
})(typeof window === "undefined" ? globalThis : window);
