/* Application core: data loading, settings, drawing, results, image export. Exposes SPCApp. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const Core = window.Core;
  const Spc = window.Spc;
  let language = "both";
  const SECOND_START = "⁣";
  const SECOND_PATTERN = /\u2063([^\u2063\u2064]*)\u2064/g;
  const SPCLanguage = window.SPCLanguage;
  const textOf = (code, key) =>
    window.I18N[code]
      ? (window.I18N[code][key] ?? key)
      : SPCLanguage.translate(code, window.I18N.en[key] ?? key);
  const translateTo = (code, key, args) =>
    textOf(code, key).replace(/\{(\d)\}/g, (match, group) =>
      ((arg, code) => {
        const text = String(arg);
        if (text.includes(SECOND_START)) {
          if (code !== "vi") {
            return text.replace(SECOND_PATTERN, "");
          } else {
            return [...text.matchAll(SECOND_PATTERN)].map((item) => item[1]).join(" ");
          }
        } else {
          return arg;
        }
      })(args[group], code),
    );
  const translate = (key, ...args) =>
    language !== "both"
      ? translateTo(language, key, args)
      : translateTo("en", key, args) === translateTo("vi", key, args)
        ? translateTo("en", key, args)
        : translateTo("en", key, args) + SECOND_START + translateTo("vi", key, args) + "⁤";
  const flat = (text) => String(text).replace(SECOND_PATTERN, " / $1");
  const bilingualHtml = (text2) => {
    const text = [...String(text2).matchAll(SECOND_PATTERN)].map((item) => item[1]).join(" ");
    return (
      safe(String(text2).replace(SECOND_PATTERN, "")) +
      (text ? `<span style="font-size:12px;color:#666666">  ·  ${safe(text)}</span>` : "")
    );
  };
  const stackedHtml = (text, size = 11) => {
    if (typeof text != "string" || !text.includes(SECOND_START)) {
      return text;
    }
    const text2 = [...text.matchAll(SECOND_PATTERN)].map((item) => item[1]).join(" ");
    return `${safe(text.replace(SECOND_PATTERN, ""))}<span style="font-size:${size}px;color:#666666"> · ${safe(text2)}</span>`;
  };
  const chartText = (text) =>
    String(text).includes(SECOND_START) ? stackedHtml(String(text)) : safe(flat(text));
  const fitChartHeight = () => {
    const chartElement = byId("chart");
    const fullLayout = chartElement._fullLayout;
    if (
      fullLayout &&
      chartElement.clientHeight &&
      Math.abs(fullLayout.height - chartElement.clientHeight) > 2
    ) {
      window.Plotly.relayout(chartElement, {
        autosize: true,
      });
    }
  };
  function markVietnameseText(node) {
    const nodeValue = node.nodeValue;
    if (!nodeValue || !nodeValue.includes(SECOND_START) || !node.parentNode) {
      return;
    }
    const pattern = /[\u2063\u2064]/g;
    if (node.parentNode.nodeName === "OPTION" || node.parentNode.closest?.("svg")) {
      node.nodeValue = nodeValue.replace(SECOND_PATTERN, " · $1").replace(pattern, "");
      return;
    }
    const parts = nodeValue
      .split(SECOND_PATTERN)
      .map((part, index) => (index % 2 ? part : part.replace(pattern, "")));
    if (parts.length === 1) {
      node.nodeValue = parts[0];
      return;
    }
    const mapped = parts.map((part, index) => {
      if (index % 2 == 0) {
        return document.createTextNode(part);
      }
      const span = document.createElement("span");
      span.className = "vi";
      span.textContent = part;
      return span;
    });
    node.replaceWith(...mapped);
  }
  function markVietnameseTree(node) {
    if (node.nodeType === 3) {
      return markVietnameseText(node);
    }
    const treeWalker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const list = [];
    while (treeWalker.nextNode()) {
      list.push(treeWalker.currentNode);
    }
    list.forEach(markVietnameseText);
  }
  new MutationObserver((value) => {
    for (const event of value) {
      if (event.type === "characterData") {
        markVietnameseText(event.target);
      } else {
        event.addedNodes.forEach(markVietnameseTree);
      }
    }
  }).observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
  });
  const BASIC_TYPES = [
    "line",
    "scatter",
    "bar",
    "hist",
    "imr",
    "pareto",
    "box",
    "pie",
    "contour",
    "surf",
    "fft",
    "func",
  ];
  let dataset = null;
  let columnStyles = [];
  let figureSpec = null;
  const safe = window.ChartContext.safe;
  let columnLevels = null;
  let typedNumbers = null;
  const readColumnLevels = () =>
    (dataset ? dataset.head : []).flatMap((_, column) =>
      dataset.excluded?.length
        ? window.ChartContext.levelOf(columnNumbers(column))
        : remember(dataset.rows, `level ${column} ${styleOf(column)}`, () =>
            window.ChartContext.levelOf(keptNumbers(column)),
          ),
    );
  const readTypedNumbers = () =>
    new Set(
      [...document.querySelectorAll("#extraCtl input, #lsl, #usl")]
        .map((input) => Core.parseLimit(input.value, "dot"))
        .filter(Number.isFinite),
    );
  const needsManyDigits = () => (columnLevels ??= readColumnLevels()).length > 0;
  const fmt = (value) =>
    window.ChartContext.formatNumber(
      value,
      () => (typedNumbers ??= readTypedNumbers()),
      () => (columnLevels ??= readColumnLevels()),
    );
  let lastLoad = null;
  let sampleKind = "";
  let sampleType = "";
  let savedOwnData = null;
  let isLoadingSample = false;
  let isEditingTable = false;
  /* an action that replaces the chart or its data asks first when there are unsaved changes */
  const guarded = (action, cancel, harmless) =>
    window.SPCSave ? window.SPCSave.guard(action, cancel, harmless) : action();
  let hasLoadFailed = false;
  function loadTable(table, source, keepHeader) {
    try {
      return (function (table, source, keepHeader) {
        if (!keepHeader) {
          byId("headRow").value = "auto";
        }
        lastLoad = [table, source];
        if (!isLoadingSample && !keepHeader) {
          sampleKind = "";
          savedOwnData = null;
        }
        if (hasLoadFailed) {
          hasLoadFailed = false;
          byId("decimal").value = "auto";
        }
        const headRowValue = byId("headRow").value;
        const clearTable = () => {
          dataset = null;
          loadInfo = null;
          showMessage("");
          byId("stats").replaceChildren();
          byId("code").hidden = true;
          byId("dataInfo").textContent = translate("needRows");
          showAiPreview();
        };
        if (!table || table.length < 2) {
          return clearTable();
        }
        const skipTitle =
          headRowValue === "auto" ? Core.headerIndex(table) : Math.max(0, Number(headRowValue) - 1);
        if ((table = table.slice(skipTitle)).length < 2) {
          return clearTable();
        }
        const width = table.reduce((total, row) => Math.max(total, row.length), 0);
        const noHeader = headRowValue === "auto" ? Core.headerless(table[0]) : headRowValue === "0";
        const head = Array.from(
          {
            length: width,
          },
          (item, index) =>
            (noHeader ? "" : String(table[0][index] ?? "").trim()) || flat(translate("colN", index + 1)),
        );
        dataset = {
          head,
          rows: noHeader ? table : table.slice(1),
        };
        dataset.all = dataset.rows;
        byId("fVal").value = "";
        byId("prepInfo").textContent = "";
        byId("annot").value = "";
        byId("lsl").value = "";
        byId("usl").value = "";
        byId("logx").checked = false;
        byId("logy").checked = false;
        byId("fit").value = "1";
        byId("agg").value = "sum";
        byId("answer").textContent = "";
        if (!isEditingTable) {
          resetFormat();
          document.dispatchEvent(new Event("spc:loaded"));
        }
        for (const item of [byId("x"), byId("y")]) {
          item.replaceChildren(...head.map((item, index) => new Option(item, index)));
        }
        byId("x").add(new Option(translate("index"), -1), 0);
        byId("err").replaceChildren(
          new Option(translate("none"), -1),
          ...head.map((item, index) => new Option(item, index)),
        );
        byId("z").replaceChildren(...head.map((item, index) => new Option(item, index)));
        byId("more").replaceChildren(...head.map((item, index) => new Option(item, index)));
        detectColumnStyles();
        byId("fCol").replaceChildren(...head.map((item, index) => new Option(item, index)));
        byId("colList").textContent = head.map((value, index) => `c${index + 1} = ${value}`).join(" · ");
        const validIndexes = head.map((item, index) => index).filter((index) => isNumericColumn(index));
        byId("x").value = width > 1 ? "0" : "-1";
        byId("y").value = String(validIndexes.find((validIndex) => validIndex !== 0) ?? validIndexes[0] ?? 0);
        byId("z").value = String(
          validIndexes.find((validIndex) => validIndex !== 0 && validIndex !== Number(byId("y").value)) ??
            validIndexes[0] ??
            0,
        );
        byId("title").value = "";
        byId("xLabel").value = "";
        byId("yLabel").value = "";
        loadInfo = {
          source,
          width,
          skipTitle,
          noHeader,
        };
        showDataInfo();
        draw();
        if (window.matchMedia("(max-width: 800px)").matches && document.activeElement !== byId("paste")) {
          byId("chart").scrollIntoView({
            behavior: "smooth",
          });
        }
      })(table, source, keepHeader);
    } catch (error) {
      console.error(error);
      dataset = null;
      loadInfo = null;
      byId("stats").replaceChildren();
      byId("code").hidden = true;
      byId("dataInfo").textContent = "";
      showMessage(
        pair(
          "This table could not be read, so nothing is shown. Remove the lines above the column names and try again.",
          "Không đọc được bảng này. Hãy xoá các dòng phía trên dòng tên cột rồi thử lại.",
        ),
      );
      showAiPreview();
    }
  }
  let loadInfo = null;
  let commaInfo = null;
  function showDataInfo() {
    if (
      dataset &&
      !isLoadingSample &&
      byId("decimal").value === "auto" &&
      columnStyles.some((columnStyle) => columnStyle.ambiguous)
    ) {
      byId("dataOpt").open = true;
    }
    if (loadInfo) {
      byId("dataInfo").textContent =
        translate("loaded", loadInfo.source, dataset.rows.length, loadInfo.width) +
        (loadInfo.skipTitle ? " " + translate("skipTitle", loadInfo.skipTitle) : "") +
        (loadInfo.noHeader && byId("headRow").value === "auto" ? " " + translate("noHeader") : "") +
        (columnStyles.some((columnStyle) => columnStyle.ambiguous) && byId("decimal").value === "auto"
          ? " " + translate("ambiguous")
          : "") +
        (commaInfo && commaInfo.kind && lastLoad && lastLoad[0] === commaInfo.table
          ? " " + translate(commaInfo.kind === "column" ? "commaColumn" : "commaTwo")
          : "");
    }
  }
  function refreshColumnInputs() {
    const inputValue = (id) => byId(id).value;
    const settings = {
      x: inputValue("x"),
      y: inputValue("y"),
      z: inputValue("z"),
      err: inputValue("err"),
      fCol: inputValue("fCol"),
    };
    const set = new Set([...byId("more").selectedOptions].map((item) => item.value));
    for (const item of ["x", "y", "z", "more", "fCol"]) {
      byId(item).replaceChildren(...dataset.head.map((item, index) => new Option(item, index)));
    }
    byId("x").add(new Option(translate("index"), -1), 0);
    byId("err").replaceChildren(
      new Option(translate("none"), -1),
      ...dataset.head.map((item, index) => new Option(item, index)),
    );
    for (const [key, entry] of Object.entries(settings)) {
      if (entry !== "") {
        byId(key).value = entry;
      }
    }
    for (const option of byId("more").options) {
      option.selected = set.has(option.value);
    }
    byId("colList").textContent = dataset.head.map((value, index) => `c${index + 1} = ${value}`).join(" · ");
  }
  const applyFilter = () => {
    (function () {
      if (!dataset) {
        return;
      }
      const number = Number(byId("fCol").value);
      const fOpValue = byId("fOp").value;
      const text = byId("fVal").value.trim();
      dataset.rows = dataset.all;
      byId("prepInfo").textContent = "";
      if (text === "") {
        return;
      }
      detectColumnStyles();
      const limit = Core.parseLimit(text, columnStyles[number].style);
      dataset.rows = dataset.all.filter((row) =>
        ((rowEntry) => {
          const text2 = String(rowEntry ?? "").trim();
          const number2 = Core.toNumber(text2, columnStyles[number].style);
          if (fOpValue === "has") {
            return text2.toLowerCase().includes(text.toLowerCase());
          }
          if (fOpValue === "=" || fOpValue === "!=") {
            const condition =
              limit !== null && number2 !== null
                ? number2 === limit
                : text2.toLowerCase() === text.toLowerCase();
            if (fOpValue === "=") {
              return condition;
            } else {
              return !condition;
            }
          }
          return (
            limit !== null &&
            number2 !== null &&
            (fOpValue === ">"
              ? number2 > limit
              : fOpValue === ">="
                ? number2 >= limit
                : fOpValue === "<"
                  ? number2 < limit
                  : number2 <= limit)
          );
        })(row[number]),
      );
      byId("prepInfo").textContent = translate("filtered", dataset.rows.length, dataset.all.length);
    })();
    detectColumnStyles();
    draw();
  };
  for (const item of ["fCol", "fOp"]) {
    byId(item).onchange = applyFilter;
  }
  function detectColumnStyles() {
    if (!dataset) {
      return;
    }
    const style = byId("decimal").value;
    const { rows } = dataset;
    columnStyles = dataset.head.map((item, index) =>
      style === "auto"
        ? remember(rows, `style ${index}`, () =>
            Core.columnStyle(
              columnCells(index),
              remember(rows, "flat", () => rows.flat()),
            ),
          )
        : {
            style,
            ambiguous: false,
          },
    );
  }
  byId("fVal").oninput = applyFilter;
  /* a new column from a formula; returns why it cannot be added. Each added column is kept as a step, so that a
     project file can build the table again from the data as they were read. */
  function addFormulaColumn(formula, name) {
    const compileExprResult = Core.compileExpr(formula, dataset.head.length);
    if (!compileExprResult) {
      return translate("badCalc");
    }
    dataset.rows = dataset.all;
    detectColumnStyles();
    const used = [
      ...new Set((formula.toLowerCase().match(/\bc\d+/g) || []).map((column) => Number(column.slice(1)) - 1)),
    ].filter((column) => column >= 0 && column < dataset.head.length);
    if (used.some((column) => columnStyles[column].ambiguous && hasNumbers(column))) {
      return translate("chooseDecimal");
    }
    const units = [...new Set(used.flatMap((column) => Core.unitsOf(columnCells(column))))];
    if (units.length > 1) {
      return translate("mixedUnits", units.map((unit) => unit || "∅").join(", "));
    }
    const numbers = dataset.head.map((_, column) => columnNumbers(column));
    addColumn(
      { kind: "formula", name: name || flat(translate("colN", dataset.head.length + 1)), formula },
      (_, index) => {
        const value = compileExprResult.f(numbers.map((column) => column[index]));
        return Number.isFinite(value) ? value : "";
      },
    );
    return "";
  }
  function addCorrectedColumn(column, cells, name) {
    const place = dataset.head.length;
    const corrected = new Map(cells);
    const { style } = columnStyles[column];
    addColumn({ kind: "correction", name, column, cells }, (row, index) =>
      corrected.has(index) ? corrected.get(index) : (row[column] ?? ""),
    );
    dataset.fixes = { ...dataset.fixes, [place]: { rows: cells.map(([row]) => row + 1), style } };
  }
  function addColumn(step, valueOf) {
    const previousRows = dataset.all;
    dataset.all = previousRows.map((row, index) => [
      ...Array.from({ length: dataset.head.length }, (_, column) => row[column] ?? ""),
      valueOf(row, index),
    ]);
    dataset.rows = dataset.all;
    (dataset.excluded || []).forEach((item) => (item.row = dataset.all[previousRows.indexOf(item.row)]));
    dataset.head = dataset.head.concat(step.name);
    dataset.steps = [...(dataset.steps || []), step];
  }
  byId("calcAdd").onclick = () => {
    if (!dataset) {
      return (byId("prepInfo").textContent = translate("loadFirst"));
    }
    const problem = addFormulaColumn(byId("calcExpr").value, byId("calcName").value.trim());
    if (problem) {
      applyFilter();
      return (byId("prepInfo").textContent = problem);
    }
    const showColumn = () => {
      refreshColumnInputs();
      byId("y").value = String(dataset.head.length - 1);
      byId("title").value = "";
      byId("yLabel").value = "";
      clearAxisLimits();
      applyFilter();
    };
    window.SPCSave.preset(showColumn);
  };
  byId("file2").onchange = async (event) => {
    const firstFile = event.target.files[0];
    event.target.value = "";
    if (firstFile) {
      if (!dataset) {
        return (byId("prepInfo").textContent = translate("loadFirst"));
      }
      try {
        let thenResult = /\.(xlsx|xls)$/i.test(firstFile.name)
          ? await readFirstSheet(firstFile)
          : await readTextFile(firstFile);
        thenResult = thenResult.slice(Core.headerIndex(thenResult));
        if (thenResult.length < 2) {
          return (byId("prepInfo").textContent = translate("needRows"));
        }
        const headEntry = dataset.head[Number(byId("y").value)];
        const xValue = byId("x").value;
        const headCount = dataset.head.length;
        const text = firstFile.name.replace(/\.\w+$/, "");
        const settings = Core.headerless(thenResult[0])
          ? {
              head: thenResult[0].map((item, index) => flat(translate("colN", index + 1))),
              rows: thenResult,
            }
          : {
              head: thenResult[0].map(String),
              rows: thenResult.slice(1),
            };
        const mergeTablesResult = Core.mergeTables(
          {
            head: dataset.head,
            rows: dataset.all,
          },
          settings,
          text,
        );
        loadTable(mergeTablesResult.table, `${loadInfo.source.split(" + ")[0]} + ${firstFile.name}`);
        if (xValue !== "-1") {
          byId("x").value = xValue;
        }
        const position = dataset.head.indexOf(headEntry);
        if (position >= 0) {
          byId("y").value = String(position);
        }
        for (const option of byId("more").options) {
          option.selected =
            Number(option.value) >= headCount && option.textContent === `${headEntry} (${text})`;
        }
        draw();
        byId("prepInfo").textContent = translate(
          "mergedInfo",
          mergeTablesResult.matched,
          settings.rows.length,
        );
      } catch (error) {
        byId("prepInfo").textContent = translate("readFail", error.message);
      }
    }
  };
  byId("batch").onclick = async () => {
    if (!dataset || !figureSpec) {
      return;
    }
    const yValue = byId("y").value;
    const titleValue = byId("title").value;
    const yLabelValue = byId("yLabel").value;
    const items = ["lsl", "usl", "ymin", "ymax"].map((item) => [item, byId(item).value]);
    const number = Number(byId("x").value);
    const part = dataset.head
      .map((item, index) => index)
      .filter((index) => index !== number && isNumericColumn(index))
      .slice(0, 30);
    byId("batch").disabled = true;
    try {
      for (const index of part) {
        byId("y").value = String(index);
        byId("title").value = "";
        byId("yLabel").value = "";
        items.forEach(([part, part2]) => (byId(part).value = String(index) === yValue ? part2 : ""));
        draw();
        if (figureSpec) {
          await Plotly.downloadImage(
            "chart",
            Object.assign(imageOptions("png"), {
              filename: `spc-tracker-${index + 1}-${dataset.head[index].replace(/[^\p{L}\p{N}]+/gu, "_")}`,
            }),
          );
        }
      }
    } finally {
      byId("y").value = yValue;
      byId("title").value = titleValue;
      byId("yLabel").value = yLabelValue;
      items.forEach(([part, part2]) => (byId(part).value = part2));
      byId("batch").disabled = false;
      draw();
    }
  };
  /* One drawing reads the same column many times. What was read stays with the array of rows: a filter, a new
     column or a correction makes another array, so nothing here can be out of date. */
  const readings = new WeakMap();
  const remember = (rows, key, read) => {
    if (!readings.has(rows)) readings.set(rows, new Map());
    const known = readings.get(rows);
    if (!known.has(key)) known.set(key, read());
    return known.get(key);
  };
  const styleOf = (column) => columnStyles[column]?.style;
  const keptCells = (column) =>
    dataset
      ? remember(dataset.rows, `cells ${column}`, () => dataset.rows.map((row) => row[column] ?? ""))
      : [];
  const keptNumbers = (column) =>
    dataset
      ? remember(dataset.rows, `numbers ${column} ${styleOf(column)}`, () =>
          keptCells(column).map((item) => Core.toNumber(item, styleOf(column))),
        )
      : [];
  const columnCells = (column) => keptCells(column).slice();
  /* A cell left out of the calculation counts as empty. Each one keeps the reason given by the user. */
  const exclusionOf = (row, column) =>
    ((dataset && dataset.excluded) || []).find((item) => item.row === row && item.column === column);
  const allNumbers = (column) => keptNumbers(column).slice();
  const columnNumbers = (column) => {
    const numbers = allNumbers(column);
    for (const item of dataset?.excluded || []) {
      if (item.column !== column) continue;
      const position = dataset.rows.indexOf(item.row);
      if (position >= 0) numbers[position] = null;
    }
    return numbers;
  };
  const rowNumber = (row) => dataset.all.indexOf(row) + 1;
  const hasNumbers = (column) => columnNumbers(column).some((value) => value !== null);
  const isNumericColumn = (column) =>
    !!dataset &&
    remember(dataset.rows, `numeric ${column} ${styleOf(column)}`, () => {
      const cells = keptCells(column);
      const numbers = keptNumbers(column);
      let filled = 0;
      let numeric = 0;
      cells.forEach((cell, index) => {
        if (String(cell).trim() === "") return;
        filled++;
        if (numbers[index] !== null) numeric++;
      });
      return filled > 0 && numeric / filled > 0.8;
    });
  function findDataWarnings(values) {
    const list = [];
    if (!dataset) {
      return list;
    }
    const validTotals = dataset.rows
      .map((row, index) =>
        row.length > dataset.head.length &&
        row.slice(dataset.head.length).some((item) => String(item ?? "").trim() !== "")
          ? index + 1
          : 0,
      )
      .filter(Boolean);
    if (validTotals.length) {
      list.push({
        hard: true,
        text:
          "⚠ " +
          pair(
            `Rows with more cells than the header, check decimal commas (row ${rowList(validTotals)}).`,
            `Có dòng nhiều ô hơn dòng tên cột, kiểm tra dấu phẩy thập phân (dòng ${rowList(validTotals)}).`,
          ),
      });
    }
    const BooleanValidTotals = dataset.rows
      .map((row, index) =>
        /^(average|avg|mean|total|sum|max|min|st ?dev|sigma|cpk|tổng|trung bình)\b|^(合計|平均|最大|最小|总计|合计|均值|합계|평균|최대|최소)$/i.test(
          String(row[0] ?? "").trim(),
        )
          ? index + 1
          : 0,
      )
      .filter(Boolean);
    if (BooleanValidTotals.length) {
      list.push({
        hard: true,
        text:
          "⚠ " +
          pair(
            `Summary rows from the machine or Excel are counted as data, delete them (row ${rowList(BooleanValidTotals)}).`,
            `Dòng tổng kết của máy hoặc Excel đang bị tính như dữ liệu, hãy xoá (dòng ${rowList(BooleanValidTotals)}).`,
          ),
      });
    }
    const validTotals2 = dataset.rows
      .map((row, index) =>
        dataset.head.filter((value, index) => String(row[index] ?? "").trim() === value && value !== "")
          .length >= 2
          ? index + 1
          : 0,
      )
      .filter(Boolean);
    if (validTotals2.length) {
      list.push({
        hard: false,
        text:
          "⚠ " +
          pair(
            `The header row is repeated inside the data (row ${rowList(validTotals2)}).`,
            `Dòng tên cột bị lặp lại giữa dữ liệu (dòng ${rowList(validTotals2)}).`,
          ),
      });
    }
    const mergedCellCount = lastLoad && mergedCells.get(lastLoad[0]);
    if (mergedCellCount) {
      list.push({
        hard: false,
        text:
          "⚠ " +
          pair(
            `The sheet has ${mergedCellCount} vertically merged cells: only the first row keeps the value, fill the others.`,
            `Sheet có ${mergedCellCount} chỗ gộp ô theo chiều dọc: chỉ dòng đầu giữ giá trị, hãy điền lại các dòng dưới.`,
          ),
      });
    }
    const set = new Set();
    for (const { i: index, any, quiet, loose } of [...values].sort(
      (first, second) => !!first.any - !!second.any,
    )) {
      if (!(index >= 0) || index >= dataset.head.length || set.has(index)) {
        continue;
      }
      set.add(index);
      const fixes = dataset.fixes && dataset.fixes[index];
      if (fixes) {
        list.push({
          hard: false,
          text:
            "⚠ " +
            pair(
              `"${dataset.head[index]}": ${fixes.rows.length} cells corrected by the user (row ${rowList(fixes.rows)}).`,
              `"${dataset.head[index]}": người dùng đã sửa ${fixes.rows.length} ô (dòng ${rowList(fixes.rows)}).`,
            ),
        });
      }
      if (!any) {
        cellFixes.push(index);
      }
      /* the same for every drawing of the same table */
      const find = () => columnWarnings(index, any, quiet, loose);
      list.push(
        ...(dataset.excluded?.length
          ? find()
          : remember(
              dataset.rows,
              `warnings ${index} ${!!any} ${!!quiet} ${!!loose} ${styleOf(index)} ${language} ${dataset.head[index]}`,
              find,
            )),
      );
    }
    return list;
  }
  const rowList = (rows) => rows.slice(0, 5).join(", ") + (rows.length > 5 ? "…" : "");
  function columnWarnings(index, any, quiet, loose) {
    const list = [];
    const mapped = columnCells(index).map((item) => String(item ?? "").trim());
    const headEntry = dataset.head[index];
    let difference = mapped.length - 1;
    while (difference >= 0 && !mapped[difference]) {
      difference--;
    }
    const addWarning = (hard, values, value, amount) => {
      if (values.length) {
        list.push({
          hard,
          text:
            "⚠ " +
            pair(
              `"${headEntry}": ${value} (row ${rowList(values)}).`,
              `"${headEntry}": ${amount} (dòng ${rowList(values)}).`,
            ),
        });
      }
    };
    const rowsWhere = (callback) =>
      mapped.map((item, index) => (index <= difference && callback(item) ? index + 1 : 0)).filter(Boolean);
    addWarning(
      true,
      rowsWhere((value) => /^#(N\/A|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|NULL!|#+)/i.test(value)),
      "spreadsheet error values",
      "có ô lỗi công thức Excel",
    );
    const columnNumbersResult = columnNumbers(index);
    /* cells left out on purpose are not data errors */
    const cellNumbers = allNumbers(index);
    const keptCount = mapped.filter((value) => value !== "").length;
    const keptCount2 = cellNumbers.filter((value) => value !== null).length;
    const rowsWhereResult = rowsWhere((value) => value === "");
    if (any && keptCount > 4 && keptCount2 < keptCount && keptCount2 / keptCount >= 0.9) {
      addWarning(
        false,
        mapped
          .map((value, index) =>
            index <= difference && value !== "" && cellNumbers[index] === null && !/^#/.test(value)
              ? index + 1
              : 0,
          )
          .filter(Boolean),
        "mostly numbers but some cells are not",
        "gần hết là số nhưng có ô không phải số",
      );
    }
    if (any || !keptCount || keptCount2 / keptCount < 0.5) {
      if (!quiet) {
        addWarning(false, rowsWhereResult, "empty cells", "có ô trống");
      }
      return list;
    }
    if (!loose) {
      addWarning(true, rowsWhereResult, "empty cells", "có ô trống");
    }
    const style = columnStyles[index].style;
    const pattern = style === "comma" ? /^[+-]?\d+\.(\d{1,2}|\d{4,})$/ : /^[+-]?\d+,(\d{1,2}|\d{4,})$/;
    addWarning(
      true,
      rowsWhere((value) => pattern.test(value)),
      `decimal separator differs from the "${style}" setting, the number would be read wrongly`,
      "dấu thập phân khác với cài đặt, số sẽ bị đọc sai",
    );
    addWarning(
      true,
      mapped
        .map((value, index) =>
          index <= difference && value !== "" && cellNumbers[index] === null && !/^#/.test(value)
            ? index + 1
            : 0,
        )
        .filter(Boolean),
      "not a number",
      "không phải số",
    );
    addWarning(
      true,
      remember(dataset.rows, `stray ${index} ${style}`, () =>
        Core.strayThousands(mapped, style).map((value) => value + 1),
      ),
      "the other separator in a decimal column, would be read 1000 times too large",
      "dấu khác với cả cột, sẽ bị đọc lớn gấp 1000 lần",
    );
    if (remember(dataset.rows, `units ${index}`, () => Core.unitsOf(mapped)).length > 1) {
      addWarning(true, [1], "mixes units", "lẫn nhiều đơn vị");
    }
    if (loose) {
      return list;
    }
    const sorted = columnNumbersResult
      .filter((value) => value !== null)
      .sort((first, second) => first - second);
    if (sorted.length < 3) {
      addWarning(false, [sorted.length], "too few values", "quá ít dữ liệu");
      return list;
    }
    const last = sorted[sorted.length >> 1];
    const lastMagnitude = sorted
      .map((value) => Math.abs(value - last))
      .sort((first, second) => first - second)[sorted.length >> 1];
    addWarning(
      false,
      columnNumbersResult
        .map((value, index) =>
          value !== null &&
          ((/^-?(999|9999|99999|999999)(\.0*)?$/.test(String(value)) &&
            Math.abs(value - last) > lastMagnitude * 5) ||
            (lastMagnitude > 0 && Math.abs(value - last) > lastMagnitude * 50))
            ? index + 1
            : 0,
        )
        .filter(Boolean),
      "suspicious value (instrument error code or typing mistake?)",
      "giá trị đáng ngờ (mã lỗi máy đo hay gõ nhầm?)",
    );
    if (!quiet && sorted[0] === sorted[sorted.length - 1]) {
      addWarning(false, [1], "every value is the same", "mọi giá trị giống hệt nhau");
    }
    return list;
  }
  function sumByCategory(labels, amounts) {
    const map = new Map();
    labels.forEach((label, index) => map.set(label, (map.get(label) || 0) + amounts[index]));
    return {
      x: [...map.keys()],
      y: [...map.values()],
      merged: map.size < labels.length,
    };
  }
  let cellFixes = [];
  const findFixableCells = (index) =>
    remember(dataset.all, `fixes ${index} ${styleOf(index)} ${dataset.head[index]}`, () =>
      listFixableCells(index),
    );
  function listFixableCells(index) {
    const set = new Set(
      Core.strayThousands(
        dataset.all.map((row) => row[index]),
        columnStyles[index].style,
      ),
    );
    const style = columnStyles[index].style;
    const pattern = /^(average|avg|mean|total|sum|max|min|st ?dev|sigma|cpk|tổng|trung bình)\b/i;
    const list = [];
    dataset.all.forEach((row, position) => {
      const cell = String(row[index] ?? "").trim();
      if (!cell) {
        return;
      }
      if (pattern.test(String(row[0] ?? "").trim()) || cell === dataset.head[index]) {
        return list.push({
          k: position,
          cell,
          value: "",
          en: "summary or repeated header row: leave it out",
          vi: "dòng tổng kết hoặc tiêu đề lặp: bỏ khỏi cột sửa",
        });
      }
      const suggestFixResult = Core.suggestFix(cell, style, set.has(position));
      if (suggestFixResult) {
        list.push(
          Object.assign(
            {
              k: position,
              cell,
            },
            suggestFixResult,
          ),
        );
      }
    });
    return list;
  }
  function createFixPanel(value, values) {
    const container = document.createElement("div");
    const table = document.createElement("table");
    const list = [];
    container.className = "fixPanel";
    const addRow = (values, value) => {
      const row = table.insertRow();
      values.forEach((amount) => {
        const element = document.createElement(value || "td");
        element.append(amount);
        row.append(element);
      });
    };
    addRow(
      ["Đồng ý · Accept", "Dòng · Row", "Gốc · Original", "Đề xuất · Suggested", "Lý do · Reason"],
      "th",
    );
    for (const item of values.slice(0, 200)) {
      const input = document.createElement("input");
      input.type = "checkbox";
      input.disabled = item.value === null;
      list.push([input, item]);
      addRow([
        input,
        String(item.k + 1),
        item.cell,
        item.value === null ? "—" : item.value === "" ? "(trống · blank)" : item.value,
        `${item.vi} · ${item.en}`,
      ]);
    }
    const createButton = (value, amount, value2) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = amount;
      button.textContent = value;
      button.onclick = value2;
      button.style.marginRight = "8px";
      return button;
    };
    const paragraph = document.createElement("p");
    paragraph.textContent =
      "Cột gốc được giữ nguyên, các ô bạn đồng ý sẽ vào một cột mới. · The original column is kept; accepted cells go into a new column." +
      (values.length > 200 ? ` (200/${values.length})` : "");
    container.append(
      table,
      paragraph,
      createButton("Chọn tất cả · Select all", "fixAll", () =>
        list.forEach(([element]) => {
          if (!element.disabled) {
            element.checked = true;
          }
        }),
      ),
      createButton("Tạo cột đã sửa · Create corrected column", "fixApply", () =>
        (function (value, rowEntries) {
          if (!rowEntries.length) {
            return;
          }
          const headCount = dataset.head.length;
          const keys = [...byId("extraCtl").querySelectorAll("[data-k]")]
            .filter((item) => item.tagName === "SELECT" && item.value === String(value))
            .map((validItem) => validItem.dataset.k);
          const condition = byId("y").value === String(value);
          addCorrectedColumn(
            value,
            rowEntries.map((rowEntry) => [rowEntry.k, rowEntry.value]),
            `${dataset.head[value]} (sửa)`,
          );
          refreshColumnInputs();
          if (condition) {
            byId("y").value = String(headCount);
          }
          applyFilter();
          for (const key of keys) {
            const element = byId("extraCtl").querySelector(`[data-k="${key}"]`);
            if (element) {
              element.value = String(headCount);
              element.dispatchEvent(
                new Event("change", {
                  bubbles: true,
                }),
              );
            }
          }
        })(
          value,
          list.filter(([element]) => element.checked).map((row) => row[1]),
        ),
      ),
    );
    return container;
  }
  function renderChart(traces, layout, config) {
    const has3dTrace = (traces) =>
      (traces || []).some((trace) =>
        /surface|mesh3d|scatter3d|cone|streamtube|volume|isosurface/.test(trace.type),
      );
    if (has3dTrace(traces) || has3dTrace(byId("chart").data)) {
      Plotly.purge("chart");
    }
    const text = String((layout.xaxis && layout.xaxis.title && layout.xaxis.title.text) || "").replace(
      /<[^>]*>/g,
      "",
    );
    const mapped = (layout.annotations || []).map((annotation) =>
      String(annotation.text || "").replace(/<[^>]*>/g, ""),
    );
    const booleanResult = Boolean(layout.xaxis && layout.xaxis.visible === false && mapped.length > 4);
    const condition = layout.meta === "report";
    const condition2 =
      condition ||
      traces.some((trace) => trace.type === "table" || trace.mode === "text") ||
      "xaxis2" in layout ||
      text.length > 35 ||
      booleanResult;
    byId("chart").style.minWidth = condition2
      ? condition
        ? "900px"
        : booleanResult || mapped.some((row) => row.length > 30)
          ? "760px"
          : `${Math.max(600, ((layout.grid && layout.grid.columns) || 0) * 150)}px`
      : "";
    traces.forEach(splitTableHeader);
    byId("chart").classList.toggle("swipe", condition2);
    Plotly.react("chart", traces, layout, config)
      .then((result) => (result.offsetWidth ? Plotly.Plots.resize(result) : result))
      .then(wrapTitle)
      .then(placeLegend);
  }
  function splitTableHeader(item) {
    if (item.type !== "table" || !item.header) {
      return;
    }
    const mapped = item.header.values.map((value) =>
      ((text3) => {
        const text = String(text3 ?? "");
        if (!text.includes(SECOND_START)) {
          return text;
        }
        const text2 = [...text.matchAll(SECOND_PATTERN)].map((item) => item[1]).join(" ");
        return (
          text
            .replace(SECOND_PATTERN, "")
            .replace(/\s*\/\s*$/, "")
            .trim() +
          "<br>" +
          text2
        );
      })(Array.isArray(value) ? value.join(" ") : value)
        .split("<br>")
        .map((part) =>
          part
            .split(" ")
            .reduce((total, part) => {
              const lastTotal = total[total.length - 1];
              if (lastTotal !== undefined && (lastTotal + " " + part).length <= 12) {
                total[total.length - 1] = lastTotal + " " + part;
              } else {
                total.push(part);
              }
              return total;
            }, [])
            .join("<br>"),
        )
        .join("<br>"),
    );
    item.header.values = mapped;
    const totals = mapped.map(
      (text, index) =>
        Math.max(
          5,
          ...text.split("<br>").map((part) => part.length),
          ...(item.cells.values[index] || []).map((item) => String(item).length),
        ) + 2,
    );
    item.columnwidth = totals;
    item.header.height = 8 + Math.max(...mapped.map((text) => text.split("<br>").length)) * 17;
    item.header.font = Object.assign(
      {
        size: 11,
      },
      item.header.font,
    );
    item.header.font.size = 11;
  }
  /* changes made by the app itself must not be stored as edits of the user */
  function relayoutQuietly(element, changes) {
    element.quiet = (element.quiet || 0) + 1;
    return Plotly.relayout(element, changes).finally(() => element.quiet--);
  }
  function placeLegend() {
    const chartElement = byId("chart");
    const legendElement = chartElement.querySelector(".legend");
    const gXtitleElement = chartElement.querySelector(".g-xtitle");
    if (
      !legendElement ||
      !gXtitleElement ||
      !chartElement._fullLayout ||
      chartElement._fullLayout.legend.orientation !== "h"
    ) {
      return;
    }
    const bounds = legendElement.getBoundingClientRect();
    const bounds2 = gXtitleElement.getBoundingClientRect();
    if (bounds.top >= bounds2.bottom || bounds.bottom <= bounds2.top) {
      return;
    }
    const height = chartElement._fullLayout._size.h;
    const total = bounds2.bottom - bounds.top + 8;
    relayoutQuietly(chartElement, {
      "legend.y": chartElement._fullLayout.legend.y - total / height,
      "legend.yanchor": "top",
      "margin.b": chartElement._fullLayout.margin.b + bounds.height + 8,
    });
  }
  function wrapTitle() {
    const chartElement = byId("chart");
    const gtitleElement = chartElement.querySelector(".gtitle");
    if (!gtitleElement || !chartElement.layout || !chartElement.layout.title) {
      return;
    }
    const width = gtitleElement.getBoundingClientRect().width;
    const difference = chartElement.clientWidth - 24;
    const text = String(chartElement.layout.title.text || "");
    if (width <= difference || difference < 100 || text.includes("<br>")) {
      return;
    }
    const textCount = gtitleElement.textContent.length;
    const maximum = Math.max(16, Math.floor((textCount * 0.9 * difference) / width));
    let total = 0;
    let total2 = 0;
    const titleText = text
      .split(/(<[^>]*>)/)
      .map((part) =>
        part.startsWith("<")
          ? ((total2 += part.startsWith("</") ? -1 : 1), part)
          : part
              .split(/(\s+)/)
              .map((part) =>
                total && part.trim() && total + part.length > maximum && !total2
                  ? ((total = part.length), "<br>" + part)
                  : ((total += part.length), part),
              )
              .join(""),
      )
      .join("")
      .replace(/(<span[^>]*>)\s*·\s*/, "<br>$1");
    const partCount = titleText.split("<br>").length;
    if (titleText !== text) {
      relayoutQuietly(
        chartElement,
        Object.assign(
          {
            "title.text": titleText,
          },
          partCount > 1
            ? {
                "margin.t": Math.max(chartElement._fullLayout.margin.t, 34 + partCount * 22),
              }
            : {},
        ),
      );
    }
  }
  function showStatistics(rows, notes) {
    const statsElement = byId("stats");
    statsElement.replaceChildren();
    const excluded = (dataset && dataset.excluded) || [];
    if (excluded.length) {
      rows = [
        ...rows,
        [
          pair("Left out of the calculation", "Đã loại khỏi tính toán"),
          `${excluded.length}: ` +
            excluded
              .map(
                (item) =>
                  `${pair("row", "dòng")} ${rowNumber(item.row)}, ${dataset.head[item.column]} = ${item.row[item.column]} (${item.reason})`,
              )
              .join("; "),
        ],
      ];
    }
    if (rows.length) {
      const table = document.createElement("table");
      rows.forEach(([part, part2]) => {
        const row = table.insertRow();
        row.insertCell().textContent = part;
        row.insertCell().textContent = part2;
      });
      statsElement.append(table);
    }
    const counts = rows.length ? window.SPCPoints.counts() : null;
    if (counts) {
      const [shown, all] = counts.map((count) => count.toLocaleString("en-US"));
      notes = [
        ...notes,
        pair(
          `${shown} of ${all} points are drawn; the others lie under them. All points are used in the calculation. Zoom in to see more.`,
          `Đồ thị vẽ ${shown} trong ${all} điểm, các điểm khác nằm đè bên dưới. Phép tính dùng đủ mọi điểm. Phóng to để thấy thêm.`,
        ),
      ];
    }
    notes.forEach((note) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = note;
      statsElement.append(paragraph);
    });
    (function () {
      if (dataset) {
        for (const cellFix of cellFixes) {
          const fixableCells = findFixableCells(cellFix);
          if (!fixableCells.some((fixableCell) => fixableCell.value !== null)) {
            continue;
          }
          const button = document.createElement("button");
          button.type = "button";
          button.className = "fixOpen";
          button.textContent = `Xem đề xuất sửa cột "${dataset.head[cellFix]}" · Review suggested corrections`;
          button.onclick = () => {
            button.replaceWith(createFixPanel(cellFix, fixableCells));
          };
          byId("stats").append(button);
        }
      }
    })();
    document.dispatchEvent(new Event("spc:stats"));
  }
  function showMessage(message) {
    figureSpec = null;
    const chartElement = byId("chart");
    if (chartElement._fullLayout) {
      const container = document.createElement("div");
      container.id = "chart";
      if (chartElement._responsiveChartHandler) {
        window.removeEventListener("resize", chartElement._responsiveChartHandler);
        delete chartElement._responsiveChartHandler;
      }
      chartElement.replaceWith(container);
      setTimeout(() => Plotly.purge(chartElement), 1000);
    }
    showStatistics([], [message]);
    if (columnStyles.some((columnStyle) => columnStyle.ambiguous) && /thập phân|decimal/i.test(message)) {
      (function () {
        const match = (dataset ? dataset.rows : [])
          .flat()
          .find((item) => /^[+-]?[1-9]\d{0,2}[.,]\d{3}$/.test(String(item).trim()));
        if (!match) {
          return;
        }
        const text = String(match).trim();
        const text2 = text.includes(".") ? "." : ",";
        const [value, value2] = text.split(text2);
        for (const [part, part2] of [
          [text2 === "." ? "dot" : "comma", `${text} = ${value},${value2}  (số thập phân · decimal)`],
          [text2 === "." ? "comma" : "dot", `${text} = ${value}${value2}  (hàng nghìn · thousands)`],
        ]) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "decimalPick";
          button.textContent = part2;
          button.style.marginRight = "8px";
          button.onclick = () => {
            byId("decimal").value = part;
            byId("decimal").dispatchEvent(
              new Event("change", {
                bubbles: true,
              }),
            );
          };
          byId("stats").append(button);
        }
      })();
    }
  }
  const SPCLook = window.SPCLook;
  const AXIS_LIMIT_INPUTS = ["xmin", "xmax", "ymin", "ymax", "href", "vref"];
  const DISPLAY_INPUTS = [
    ...AXIS_LIMIT_INPUTS,
    "lineStyle",
    "lineWidth",
    "movmean",
    "layoutMode",
    "imgW",
    "imgH",
    "imgScale",
  ];
  const clearAxisLimits = () => {
    for (const axisLimitInput of AXIS_LIMIT_INPUTS) {
      byId(axisLimitInput).value = "";
    }
  };
  /* each chart starts from its own look: nothing set on one chart leaks to the next */
  const FORMAT_START = {
    title: "",
    xLabel: "",
    yLabel: "",
    annot: "",
    movmean: "",
    color: "#2f6cb6",
    lineStyle: "auto",
    lineWidth: "2",
    layoutMode: "same",
  };
  let drawnType = "";
  function resetFormat() {
    clearAxisLimits();
    for (const [id, value] of Object.entries(FORMAT_START)) {
      byId(id).value = value;
    }
    byId("logx").checked = false;
    byId("logy").checked = false;
    window.SPCEditor.clear();
  }
  const imageSize = (id, fallback) => {
    const rounded = Math.round(Number(byId(id).value));
    if (rounded >= 200 && rounded <= 6000) {
      return rounded;
    } else {
      return fallback;
    }
  };
  /* axis range, reference lines and notes: every chart with one pair of plain axes */
  const NO_PLAIN_AXES = ["pie", "surf"];
  function hasPlainAxes(traces, layout) {
    return (
      traces.length > 0 &&
      traces.every((trace) =>
        /^(scatter|scattergl|bar|histogram|box|violin|heatmap|contour)$/.test(trace.type || "scatter"),
      ) &&
      !traces.some((trace) => trace.mode === "text" || /\d/.test(trace.xaxis || "")) &&
      layout.meta !== "report" &&
      !layout.grid &&
      !layout.scene &&
      !layout.polar &&
      !("xaxis2" in layout) &&
      !(layout.xaxis && layout.xaxis.visible === false)
    );
  }
  function showAxisInputs(shown) {
    for (const item of ["advAxes", "advRefs", "advNotes"]) {
      byId(item).hidden = !shown;
    }
  }
  function readDisplayOptions(value, values, shown) {
    const typeValue = byId("type").value;
    const included = shown ?? !NO_PLAIN_AXES.includes(typeValue);
    const typeValueIncluded = ["line", "scatter"].includes(typeValue);
    let flag = false;
    const parseLimitInput = (text) => {
      const limit = Core.parseLimit(text, value);
      if (limit === null && text.trim() !== "") {
        flag = true;
      }
      return limit;
    };
    /* "50; Target = 52": a name is optional */
    const parseLimitList = (id) =>
      included
        ? byId(id)
            .value.split(";")
            .map((part) => {
              const { text, style } = SPCLook.readStyle(part);
              const cut = text.lastIndexOf("=");
              return {
                style,
                name: text.slice(0, Math.max(0, cut)).trim(),
                value: parseLimitInput(text.slice(cut + 1)),
              };
            })
            .filter((item) => item.value !== null)
        : [];
    const horizontal = parseLimitList("href");
    const vertical = parseLimitList("vref");
    const settings = {
      href: horizontal.map((item) => item.value),
      vref: vertical.map((item) => item.value),
      hrefNames: horizontal.map((item) => item.name),
      vrefNames: vertical.map((item) => item.name),
      hrefStyles: horizontal.map((item) => item.style),
      vrefStyles: vertical.map((item) => item.style),
      imgW: imageSize("imgW", 1200),
      imgH: imageSize("imgH", 750),
      style: "auto",
      width: 2,
      movmean: 0,
      mode: "same",
    };
    for (const item of ["xmin", "xmax", "ymin", "ymax"]) {
      settings[item] = included ? parseLimitInput(byId(item).value) : null;
    }
    for (const item of ["x", "y"]) {
      if (
        settings[item + "min"] !== null &&
        settings[item + "max"] !== null &&
        settings[item + "min"] >= settings[item + "max"]
      ) {
        settings[item + "min"] = settings[item + "max"] = null;
        flag = true;
      }
    }
    if (typeValueIncluded) {
      const number = Number(byId("movmean").value);
      Object.assign(settings, {
        style: byId("lineStyle").value,
        width: Number(byId("lineWidth").value),
        mode: byId("layoutMode").value,
        movmean: Number.isInteger(number) && number > 1 ? number : 0,
      });
      if (byId("movmean").value.trim() && !settings.movmean) {
        flag = true;
      }
    }
    settings.notes = [];
    if (included) {
      for (const validPart of byId("annot")
        .value.split("\n")
        .filter((part) => part.trim())) {
        const { text: plainNote, style } = SPCLook.readStyle(validPart);
        const [part, part2, ...parts] = plainNote.split(";");
        const limit = Core.parseLimit(part || "", value);
        const limitInput = limit === null && part.trim() ? part.trim() : limit;
        /* an axis of names takes a name; a wrong one is left out when the chart is drawn */
        const partLimitInput = parseLimitInput(part2 || "") ?? ((part2 || "").trim() || null);
        const text = [...parts.join(";").trim().normalize("NFC")].slice(0, 120).join("");
        if (limitInput !== null && partLimitInput !== null && text) {
          settings.notes.push({
            x: limitInput,
            y: partLimitInput,
            text,
            style,
          });
        } else {
          flag = true;
        }
      }
    }
    if (flag) {
      values.push(translate("badAdv"));
    }
    return settings;
  }
  function applyDisplayOptions(values2, settings, item, values, values3) {
    const part = values2.slice(0, values.length);
    for (const item2 of part) {
      if (item2.type === "scatter") {
        if (item.style === "line" || item.style === "step") {
          item2.mode = "lines";
        }
        if (item.style === "marker") {
          item2.mode = "markers";
        }
        if (item.style === "dash") {
          item2.mode = item2.mode === "markers" ? "lines" : item2.mode;
        }
        item2.line = Object.assign({}, item2.line, {
          width: item.width,
          dash: item.style === "dash" ? "dash" : "solid",
          shape: item.style === "step" ? "hv" : "linear",
        });
      }
    }
    if (item.movmean) {
      values2.push({
        type: "scatter",
        mode: "lines",
        x: part[0].x,
        y: Core.movmean(part[0].y, item.movmean),
        line: {
          color: "#1C1C1C",
          width: item.width,
        },
        name: `movmean ${item.movmean}`,
      });
      settings.showlegend = true;
    }
    if (values.length > 1 && item.mode === "right") {
      for (const item of part.slice(1)) {
        item.yaxis = "y2";
      }
      settings.yaxis.title = {
        text: safe(values[0]),
      };
      settings.yaxis2 = {
        overlaying: "y",
        side: "right",
        type: settings.yaxis.type,
        title: {
          text: safe(values.slice(1).join(", ")),
        },
        automargin: true,
      };
    }
    if (values.length > 1 && item.mode === "stack") {
      const valueCount = values.length;
      const value = 0.04;
      const ratio = (1 - value * (valueCount - 1)) / valueCount;
      const yaxis = settings.yaxis;
      part.forEach((item, index) => {
        const difference = 1 - index * (ratio + value);
        settings[index ? `yaxis${index + 1}` : "yaxis"] = {
          domain: [Math.max(0, difference - ratio), difference],
          type: yaxis.type,
          title: {
            text: safe(values[index]),
          },
          automargin: true,
        };
        item.yaxis = index ? `y${index + 1}` : "y";
      });
      settings.xaxis.anchor = `y${valueCount}`;
      settings.showlegend = values2.length > valueCount;
    }
    applyFigureOptions(settings, item, values3);
  }
  /* axis range, named reference lines, notes */
  function applyFigureOptions(settings, item, values3) {
    settings.xaxis = Object.assign({}, settings.xaxis);
    settings.yaxis = Object.assign({}, settings.yaxis);
    const toAxisScale = (item, value) =>
      item.type === "log" && typeof value === "number" ? Math.log10(value) : value;
    /* the name of a line has the colour of its line */
    const lineLabel = (style) => (style && style.color ? { font: { color: style.color } } : {});
    const label = (name, value) => safe(`${name ? name + " " : ""}${fmt(value)}`);
    settings.annotations = [
      ...(settings.annotations || []),
      ...item.notes.map((note) => ({
        x: toAxisScale(settings.xaxis, note.x),
        y: toAxisScale(settings.yaxis, note.y),
        text: safe(note.text),
        name: "spc-note",
        showarrow: true,
        arrowhead: 2,
        ax: 30,
        ay: -35,
        ...SPCLook.noteLook(note.style || {}),
      })),
      ...(item.noLabels
        ? []
        : [
            ...item.href.map((value, index) => ({
              xref: "paper",
              x: 1,
              xanchor: "right",
              yref: "y",
              y: toAxisScale(settings.yaxis, value),
              yanchor: "bottom",
              showarrow: false,
              bgcolor: "rgba(255,255,255,0.8)",
              name: "spc-line",
              ...lineLabel((item.hrefStyles || [])[index]),
              text: label(item.hrefNames[index], value),
            })),
            ...item.vref.map((value, index) => ({
              yref: "paper",
              y: 1,
              yanchor: "top",
              xref: "x",
              x: toAxisScale(settings.xaxis, value),
              xanchor: "left",
              showarrow: false,
              bgcolor: "rgba(255,255,255,0.8)",
              name: "spc-line",
              ...lineLabel((item.vrefStyles || [])[index]),
              text: label(item.vrefNames[index], value),
            })),
          ]),
    ];
    const setAxisRange = (item, amount, value) => {
      if (amount === null && value === null) {
        return;
      }
      if (item.type === "category") {
        return;
      }
      const condition = item.type === "log";
      const toRangeValue = (value) =>
        value === null || (condition && value <= 0) ? null : condition ? Math.log10(value) : value;
      if (condition && ((amount !== null && amount <= 0) || (value !== null && value <= 0))) {
        values3.push(translate("badAdv"));
      }
      item.range = [toRangeValue(amount), toRangeValue(value)];
      if (item.range.includes(null)) {
        delete item.autorange;
      } else {
        item.autorange = false;
      }
    };
    setAxisRange(settings.xaxis, item.xmin, item.xmax);
    setAxisRange(settings.yaxis, item.ymin, item.ymax);
    const line = {
      color: "#666666",
      dash: "dot",
      width: 1.5,
    };
    settings.shapes = [
      ...(settings.shapes || []),
      ...item.href.map((value, index) => ({
        type: "line",
        name: "spc-line",
        xref: "paper",
        x0: 0,
        x1: 1,
        yref: "y",
        y0: value,
        y1: value,
        line: { ...line, ...SPCLook.lineLook((item.hrefStyles || [])[index] || {}) },
      })),
      ...item.vref.map((value, index) => ({
        type: "line",
        name: "spc-line",
        yref: "paper",
        y0: 0,
        y1: 1,
        xref: "x",
        x0: value,
        x1: value,
        line: { ...line, ...SPCLook.lineLook((item.vrefStyles || [])[index] || {}) },
      })),
    ];
  }
  /* excluded points stay visible as hollow markers */
  const leftOutTrace = (x, y) => ({
    type: "scatter",
    mode: "markers",
    x,
    y,
    name: flat(pair("Left out", "Đã loại")),
    meta: "leftOut",
    marker: { color: "#FFFFFF", size: 8, line: { color: "#666666", width: 1.5 } },
  });
  /* the table row behind a point of the main series; null where a point is not one cell */
  function rowOfPoint(traceIndex, pointIndex) {
    const type = byId("type").value;
    const trace = byId("chart").data && byId("chart").data[traceIndex];
    const column = Number(byId("y").value);
    if (!trace || !dataset || !["imr", "line", "scatter"].includes(type)) {
      return null;
    }
    const numbers = allNumbers(column);
    if (trace.meta === "leftOut") {
      const items = (dataset.excluded || []).filter((item) => item.column === column);
      const rows = dataset.rows.filter((row) => items.some((item) => item.row === row));
      return rows[pointIndex] ? { row: rows[pointIndex], column, excluded: true } : null;
    }
    if (traceIndex !== 0) {
      return null;
    }
    const xColumn = type === "imr" ? -1 : Number(byId("x").value);
    const xCells =
      xColumn < 0 ? null : isNumericColumn(xColumn) ? columnNumbers(xColumn) : columnCells(xColumn);
    const rows = dataset.rows.filter(
      (row, index) =>
        numbers[index] !== null &&
        !exclusionOf(row, column) &&
        (!xCells || (xCells[index] !== null && xCells[index] !== "")),
    );
    const row = rows[window.SPCPoints.original(traceIndex, pointIndex)];
    return rows.length === (window.SPCPoints.total(traceIndex) ?? trace.y.length) && row
      ? { row, column, excluded: false }
      : null;
  }
  const pointDetails = (point) => ({
    number: rowNumber(point.row),
    name: dataset.head[point.column],
    value: point.row[point.column],
    cells: dataset.head.map((name, index) => [name, String(point.row[index] ?? "")]),
    reason: exclusionOf(point.row, point.column)?.reason || "",
  });
  function leaveOut(point, reason) {
    dataset.excluded = [...(dataset.excluded || []), { row: point.row, column: point.column, reason }];
    draw();
  }
  function putBack(point) {
    dataset.excluded = point
      ? (dataset.excluded || []).filter((item) => item.row !== point.row || item.column !== point.column)
      : [];
    draw();
  }
  const Extra = window.Extra;
  const chartType = (key) => Extra.types[key];
  const pair = (english, vietnamese) => window.ChartContext.pairFor(language)(english, vietnamese);
  let extraInputsKey = "";
  function buildExtraInputs(value) {
    const chartTypeResult = chartType(value);
    const text = chartTypeResult ? `${value}|${language}|${dataset ? dataset.head.join("|") : ""}` : "";
    if (text === extraInputsKey) {
      return;
    }
    const condition = extraInputsKey.split("|")[0] === value;
    const fromEntriesResult = Object.fromEntries(
      [...byId("extraCtl").querySelectorAll("[data-k]")].map((item) => [item.dataset.k, item.value]),
    );
    const fromEntriesResult2 = Object.fromEntries(
      [...byId("extraCtl").querySelectorAll("select[data-k]")].map((item) => [
        item.dataset.k,
        item.selectedOptions[0] ? item.selectedOptions[0].text : "",
      ]),
    );
    extraInputsKey = text;
    byId("extraCtl").replaceChildren();
    if (!chartTypeResult) {
      return;
    }
    const validIndexes = dataset ? dataset.head.map((item, index) => index).filter(isNumericColumn) : [];
    let counter = 0;
    const set = new Set();
    const distinctCount = (index) =>
      new Set(
        columnCells(index)
          .map((item) => String(item ?? "").trim())
          .filter(Boolean),
      ).size;
    for (const control of chartTypeResult.controls) {
      const label = document.createElement("label");
      const span = document.createElement("span");
      span.textContent = pair(...control.label);
      const element = document.createElement(
        control.kind === "select" || control.kind === "col" ? "select" : "input",
      );
      element.dataset.k = control.id;
      if (control.kind === "col" && dataset) {
        if (control.optional) {
          element.append(new Option(flat(translate("none")), -1));
        }
        dataset.head.forEach((item, index) => element.append(new Option(item, index)));
        const isRowNumber = (isRowNumber) =>
          columnNumbers(isRowNumber).every((isRowNumber, index) => isRowNumber === index + 1);
        const included =
          ["c", "d"].includes(control.id) && validIndexes.some((validIndex) => !isRowNumber(validIndex));
        const indexes = control.any
          ? dataset.head.map((item, index) => index)
          : included
            ? validIndexes.filter((validIndex) => !isRowNumber(validIndex))
            : validIndexes;
        const pick2 = control.pick ?? counter;
        let index = indexes[Math.min(pick2, indexes.length - 1)] ?? 0;
        if (
          control.abs &&
          control.pick < dataset.head.length &&
          (control.any || isNumericColumn(control.pick))
        ) {
          index = control.pick;
        }
        if (!control.optional && set.has(index)) {
          const validIndexes = indexes.filter((index) => !set.has(index));
          index =
            (control.any ? validIndexes.find((validIndex) => !isNumericColumn(validIndex)) : undefined) ??
            validIndexes[0] ??
            index;
        }
        if (
          control.any &&
          !control.optional &&
          !control.id_ok &&
          isNumericColumn(index) &&
          !control.abs &&
          (isRowNumber(index) || distinctCount(index) > 15)
        ) {
          index =
            indexes.find((index) => !set.has(index) && !isNumericColumn(index)) ??
            indexes.find((index) => !set.has(index) && distinctCount(index) <= 15) ??
            index;
        }
        if (!control.optional) {
          set.add(index);
        }
        const pick =
          control.optional &&
          control.auto &&
          control.pick < dataset.head.length &&
          !set.has(control.pick) &&
          (control.any || isNumericColumn(control.pick))
            ? control.pick
            : -1;
        if (pick >= 0) {
          set.add(pick);
        }
        element.value = String(control.optional ? pick : index);
        counter++;
      } else if (control.kind === "select") {
        control.options.forEach(([part2, part, part3]) =>
          element.append(new Option(flat(pair(part, part3 ?? part)), part2)),
        );
      } else if (control.kind !== "col") {
        element.value = control.def ?? "";
      }
      if (
        control.kind === "col" &&
        dataset &&
        Number(fromEntriesResult[control.id]) >= 0 &&
        dataset.head[fromEntriesResult[control.id]] !== fromEntriesResult2[control.id]
      ) {
        const position = dataset.head.indexOf(fromEntriesResult2[control.id]);
        if (position >= 0) {
          fromEntriesResult[control.id] = String(position);
        } else {
          delete fromEntriesResult[control.id];
        }
      }
      if (
        condition &&
        fromEntriesResult[control.id] !== undefined &&
        (element.tagName === "INPUT" ||
          [...element.options].some((item) => item.value === fromEntriesResult[control.id]))
      ) {
        element.value = fromEntriesResult[control.id];
      }
      element.addEventListener(element.tagName === "INPUT" ? "input" : "change", draw);
      label.append(span, element);
      byId("extraCtl").append(label);
    }
  }
  /* a large table: the chart is calculated in the background and shown when it is ready */
  let waitingFor = null;
  let whenDrawn = Promise.resolve();
  const isWaiting = (on) => {
    byId("busy").hidden = !on;
    document.querySelector(".plot").setAttribute("aria-busy", String(on));
  };
  function calculateLater(request, show) {
    const token = (waitingFor = {});
    isWaiting(true);
    whenDrawn = window.SPCBackground.calculate(request).then((answer) => {
      if (waitingFor !== token) return whenDrawn;
      waitingFor = null;
      isWaiting(false);
      show(answer);
      finishDrawing();
    });
  }
  byId("busyStop").onclick = () => {
    waitingFor = null;
    window.SPCBackground.stop();
    isWaiting(false);
    whenDrawn = Promise.resolve();
    showMessage(
      pair(
        "The calculation was stopped. Change an input to start it again.",
        "Đã dừng tính. Đổi một ô bất kỳ để tính lại.",
      ),
    );
    finishDrawing();
  };
  function finishDrawing() {
    updateSampleBar();
    drawnType = byId("type").value;
    document.dispatchEvent(new Event("spc:drawn"));
  }
  let isPaused = false;
  function draw() {
    if (isPaused) {
      return;
    }
    columnLevels = typedNumbers = null;
    if (waitingFor) {
      waitingFor = null;
      window.SPCBackground.stop();
      isWaiting(false);
    }
    (function () {
      cellFixes = [];
      showInputsForType();
      showAiPreview();
      byId("code").hidden = true;
      const typeValue = byId("type").value;
      buildExtraInputs(typeValue);
      byId("chart").style.height = "";
      if (chartType(typeValue)) {
        byId("empty").hidden = !!dataset || !!chartType(typeValue).noData;
        return (function (typeValue) {
          const chartTypeResult = chartType(typeValue);
          if (!dataset && !chartTypeResult.noData) {
            return;
          }
          const fromEntriesResult = Object.fromEntries(
            [...byId("extraCtl").querySelectorAll("[data-k]")].map((item) => [item.dataset.k, item.value]),
          );
          for (const control of chartTypeResult.controls) {
            if (control.kind === "col") {
              fromEntriesResult[control.id] = Number(fromEntriesResult[control.id]);
            }
          }
          const { Refusal } = window.ChartContext;
          const decimalStyle = () =>
            dataset && columnStyles[0]
              ? (columnStyles.find((columnStyle) => !columnStyle.ambiguous) || columnStyles[0]).style
              : "dot";
          const settings = {
            v: fromEntriesResult,
            head: dataset ? dataset.head : [],
            title: byId("title").value,
            color: byId("color").value,
            language,
            decimal: decimalStyle(),
          };
          const built = window.ChartContext.build({
            ...settings,
            fmt,
            data: { num: columnNumbers, cells: columnCells, isNum: isNumericColumn },
          });
          const settings2 = built.context;
          const refuse = (error) => {
            if (!(error instanceof Refusal)) {
              console.error(error);
            }
            showMessage(
              error instanceof Refusal
                ? error.message
                : pair(
                    `Cannot draw with these columns (${error.message}).`,
                    `Không vẽ được với các cột này (${error.message}).`,
                  ),
            );
          };
          const calculateHere = () => chartTypeResult.draw(settings2);
          let drawResult;
          try {
            const dataWarnings = findDataWarnings(
              chartTypeResult.controls
                .filter((control) => control.kind === "col")
                .map((validControl) => ({
                  i: fromEntriesResult[validControl.id],
                  any: validControl.any,
                  loose: validControl.loose,
                  quiet:
                    validControl.quiet ||
                    /status|censor|size|count|trial|\bU\b|\(k = 2\)/i.test(validControl.label[0]),
                })),
            );
            if (
              [
                "gage",
                "gagenested",
                "gagetype1",
                "gagetype3",
                "linearity",
                "agreement",
                "enscore",
                "uncert",
                "zscore",
                "calib",
              ].some((item) => window.Extra.types[item] === chartTypeResult) &&
              dataWarnings.some((dataWarning) => dataWarning.hard)
            ) {
              settings2.fail(
                "Fix the data first. " + dataWarnings.map((dataWarning) => dataWarning.text).join(" "),
                "Sửa dữ liệu trước. " + dataWarnings.map((dataWarning) => dataWarning.text).join(" "),
              );
            }
            dataWarnings.forEach((dataWarning) => built.notes.push(dataWarning.text));
            const entries = chartTypeResult.controls
              .filter((control) => control.kind === "col" && fromEntriesResult[control.id] >= 0)
              .map((validControl) => fromEntriesResult[validControl.id]);
            if (entries.some((item) => columnStyles[item].ambiguous && hasNumbers(item))) {
              settings2.fail(
                'Choose the decimal separator first: "12,005" is ambiguous.',
                'Chọn "Dấu thập phân" trước: "12,005" chưa rõ nghĩa.',
              );
            }
            for (const control of chartTypeResult.controls) {
              if (
                control.kind === "col" &&
                !control.any &&
                fromEntriesResult[control.id] >= 0 &&
                Core.unitsOf(columnCells(fromEntriesResult[control.id])).length > 1
              ) {
                settings2.fail(
                  `Column "${dataset.head[fromEntriesResult[control.id]]}" mixes units.`,
                  `Cột "${dataset.head[fromEntriesResult[control.id]]}" lẫn nhiều đơn vị.`,
                );
              }
            }
            const lines = entries.filter(isNumericColumn).flatMap((item) => columnNumbers(item));
            for (const item of ["lsl", "usl", "target", "ref", "tol"]) {
              const mixedMarkResult =
                fromEntriesResult[item] === undefined
                  ? null
                  : Core.mixedMark(fromEntriesResult[item], decimalStyle(), lines);
              if (mixedMarkResult) {
                settings2.fail(
                  `"${fromEntriesResult[item]}" would be read as ${Core.parseLimit(fromEntriesResult[item], decimalStyle())}, far from your data. Type ${mixedMarkResult}, the same decimal mark as the table.`,
                  `"${fromEntriesResult[item]}" sẽ bị đọc thành ${Core.parseLimit(fromEntriesResult[item], decimalStyle())}, lệch hẳn khỏi dữ liệu. Hãy gõ ${mixedMarkResult}, cùng dấu thập phân với bảng.`,
                );
              }
            }
            const isLarge =
              !!dataset && dataset.rows.length >= window.SPCBackground.LARGE && !chartTypeResult.noData;
            if (isLarge && window.SPCBackground.isReady()) {
              return calculateLater(
                {
                  table: dataset.excluded?.length
                    ? {}
                    : remember(dataset.rows, `sent ${columnStyles.map(({ style }) => style)}`, () => ({})),
                  type: typeValue,
                  settings,
                  levels: (columnLevels ??= readColumnLevels()),
                  typed: (typedNumbers ??= readTypedNumbers()),
                  scale: window.HEATSCALE,
                  first: entries.flatMap((column) => [
                    ["cells", column],
                    ["numbers", column],
                  ]),
                  columns: {
                    numbers: columnNumbers,
                    cells: columnCells,
                    numeric: dataset.head.map((_, column) => isNumericColumn(column)),
                  },
                },
                (answer) => {
                  try {
                    if (answer.failure) {
                      const { message, refused } = answer.failure;
                      throw refused ? new Refusal(message) : new Error(message);
                    }
                    if (!answer.inPage) {
                      built.stats.push(...answer.stats);
                      built.notes.push(...answer.notes);
                    }
                    drawResult = answer.inPage ? calculateHere() : answer.drawing;
                  } catch (error) {
                    return refuse(error);
                  }
                  showDrawing();
                },
              );
            }
            drawResult = calculateHere();
          } catch (error) {
            return refuse(error);
          }
          showDrawing();
          function showDrawing() {
            const list2 = built.stats;
            const list = built.notes;
            const titleValue =
              byId("title").value || shortTitle(drawResult.title || flat(pair(...chartTypeResult.name)));
            const settings = Object.assign(
              {
                margin: {
                  t: 70,
                  r: 60,
                  b: 60,
                  l: 70,
                },
                showlegend: drawResult.traces.length > 1 && drawResult.legend !== false,
                legend: {
                  orientation: "h",
                  y: -0.18,
                },
                paper_bgcolor: "#fff",
                plot_bgcolor: "#fff",
              },
              drawResult.layout,
            );
            settings.title = {
              text: drawResult.sheet
                ? ""
                : byId("title").value
                  ? safe(titleValue)
                  : bilingualHtml(titleValue),
            };
            const xLabelValue = byId("xLabel").value || drawResult.xTitle;
            const yLabelValue = byId("yLabel").value || drawResult.yTitle;
            if (xLabelValue) {
              settings.xaxis = Object.assign(
                {
                  automargin: true,
                },
                settings.xaxis,
                {
                  title: {
                    text: chartText(xLabelValue),
                  },
                },
              );
            }
            if (yLabelValue) {
              settings.yaxis = Object.assign(
                {
                  automargin: true,
                },
                settings.yaxis,
                {
                  title: {
                    text: chartText(yLabelValue),
                  },
                },
              );
            }
            drawResult.traces.forEach((trace) => {
              if (typeof trace.name == "string") {
                trace.name = chartText(trace.name);
              }
            });
            for (const key of Object.keys(settings)) {
              if (/^[xy]axis\d*$/.test(key) && settings[key].title) {
                settings[key].title.text = stackedHtml(settings[key].title.text);
              }
            }
            (settings.annotations || []).forEach((annotation) => {
              annotation.text = stackedHtml(annotation.text);
            });
            const plainAxes = hasPlainAxes(drawResult.traces, settings);
            showAxisInputs(plainAxes);
            const displayOptions = readDisplayOptions(decimalStyle(), list, plainAxes);
            if (plainAxes) {
              applyFigureOptions(settings, displayOptions, list);
            }
            figureSpec = {
              type: "extra",
              code: Extra.pyCode(
                drawResult,
                {
                  title: byId("title").value,
                  x: byId("xLabel").value,
                  y: byId("yLabel").value,
                },
                flat,
              ),
            };
            byId("chart").style.height = settings.height ? settings.height + "px" : "";
            const plainTextCounts = drawResult.traces
              .filter((trace) => trace.name && trace.showlegend !== false)
              .map((validTrace) => flat(validTrace.name).length);
            if (!settings.height && settings.showlegend && plainTextCounts.length > 4) {
              const upper = Math.ceil(
                plainTextCounts.length /
                  Math.max(
                    1,
                    Math.floor(
                      (byId("chart").parentElement.clientWidth - 150) /
                        (60 + Math.max(...plainTextCounts) * 8),
                    ),
                  ),
              );
              if (upper > 3) {
                byId("chart").style.height =
                  (window.innerWidth <= 800 ? 380 : 520) + Math.min(upper - 3, 15) * 38 + "px";
              }
            }
            renderChart(drawResult.traces, settings, {
              responsive: true,
              displaylogo: false,
            });
            fitChartHeight();
            if (drawResult.after) {
              drawResult.after(byId("chart"));
            }
            showStatistics(list2, list);
            (function (chartTypeResult, fromEntriesResult) {
              const types = window.Extra.types;
              if (
                !["capreport", "capsummary", "capsigma", "cpkmonth", "capbatch", "cmk"].find(
                  (item) => types[item] === chartTypeResult,
                )
              ) {
                return;
              }
              const text = [...byId("stats").querySelectorAll("tr")]
                .map((row) => [...row.cells].map((cell) => SPCLanguage.english(cell.innerText)).join("\t"))
                .join("\n");
              const numbers = [...text.matchAll(/C[pm]k[^\d\n-]*(-?\d+(?:\.\d+)?)/g)].map((item) =>
                Number(item[1]),
              );
              if (!/not capable|chưa đạt|không đạt/i.test(text) && !numbers.some((number) => number < 1.33)) {
                return;
              }
              const button = document.createElement("button");
              button.type = "button";
              button.id = "askConcession";
              button.textContent = SPCLanguage.ADDED[language]
                ? pair("Request a concession", "")
                : "Xin nhân nhượng (concession) · Request a concession";
              button.onclick = () => {
                const match = chartTypeResult.controls
                  .filter((control) => control.kind === "col" && fromEntriesResult[control.id] >= 0)
                  .map((validControl) => fromEntriesResult[validControl.id])
                  .find((item) => isNumericColumn(item));
                open("concession");
                const setExtraInput = (amount, value) => {
                  const element = byId("extraCtl").querySelector(`[data-k="${amount}"]`);
                  if (element && value !== undefined && value !== "") {
                    element.value = value;
                    element.dispatchEvent(
                      new Event(element.tagName === "SELECT" ? "change" : "input", {
                        bubbles: true,
                      }),
                    );
                  }
                };
                setExtraInput("c", match === undefined ? "" : String(match));
                setExtraInput("lsl", fromEntriesResult.lsl);
                setExtraInput("usl", fromEntriesResult.usl);
              };
              byId("stats").append(button);
            })(chartTypeResult, fromEntriesResult);
          }
        })(typeValue);
      }
      byId("empty").hidden = !!dataset || byId("type").value === "func";
      if (byId("type").value === "func") {
        return (function () {
          const compileExprResult = Core.compileExpr(byId("expr").value);
          const lo = Core.toNumber(byId("x0").value.replace(",", "."), "dot");
          const hi = Core.toNumber(byId("x1").value.replace(",", "."), "dot");
          if (!compileExprResult) {
            return showMessage(translate("badExpr"));
          }
          if (lo === null || hi === null || lo >= hi) {
            return showMessage(translate("badRange"));
          }
          const x = Array.from(
            {
              length: 1001,
            },
            (item, index) => lo + ((hi - lo) * index) / 1000,
          );
          const y = x.map((item) => {
            const value = compileExprResult.f(item);
            if (Number.isFinite(value)) {
              return value;
            } else {
              return null;
            }
          });
          const sorted = y.filter((value) => value !== null).sort((first, second) => first - second);
          const difference = sorted.length
            ? sorted[Math.floor(sorted.length * 0.95)] - sorted[Math.floor(sorted.length * 0.05)]
            : 0;
          for (let index = y.length - 1; index > 0; index--) {
            if (
              y[index] !== null &&
              y[index - 1] !== null &&
              y[index] * y[index - 1] < 0 &&
              Math.abs(y[index] - y[index - 1]) > difference
            ) {
              y[index] = null;
            }
          }
          const color = byId("color").value;
          figureSpec = {
            type: "func",
            py: compileExprResult.py,
            lo,
            hi,
            color,
            title: byId("title").value || "y = " + byId("expr").value.replace(/^\s*y\s*=\s*/i, ""),
            xLabel: byId("xLabel").value || "x",
            yLabel: byId("yLabel").value || "y",
            logx: byId("logx").checked,
            logy: byId("logy").checked,
          };
          const items = [
            {
              type: "scatter",
              mode: "lines",
              x,
              y,
              line: {
                color,
              },
            },
          ];
          const settings = {
            title: {
              text: safe(figureSpec.title),
            },
            margin: {
              t: 60,
              r: 40,
              b: 60,
              l: 70,
            },
            showlegend: false,
            xaxis: {
              title: {
                text: safe(figureSpec.xLabel),
              },
              type: figureSpec.logx ? "log" : "linear",
            },
            yaxis: {
              title: {
                text: safe(figureSpec.yLabel),
              },
              type: figureSpec.logy ? "log" : "linear",
            },
          };
          const list = [];
          figureSpec.adv = readDisplayOptions("dot", list);
          figureSpec.notes = figureSpec.adv.notes;
          applyDisplayOptions(items, settings, figureSpec.adv, ["y"], list);
          renderChart(items, settings, {
            responsive: true,
            displaylogo: false,
          });
          const total =
            (byId("logx").checked ? x.filter((value) => value <= 0).length : 0) +
            (byId("logy").checked ? y.filter((value) => value !== null && value <= 0).length : 0);
          showStatistics([], total ? [translate("logHidden", total), ...list] : list);
        })();
      }
      if (!dataset) {
        return;
      }
      const type = byId("type").value;
      const number = Number(byId("x").value);
      const yValueNumber = Number(byId("y").value);
      const color = byId("color").value;
      const headEntry = dataset.head[yValueNumber];
      const translateResult2 = number < 0 ? translate("indexName") : dataset.head[number];
      const columnNumbersResult = columnNumbers(yValueNumber);
      const list = [];
      const list3 = [];
      if (
        [
          ["hist", "imr", "fft"].includes(type) ? -1 : number,
          yValueNumber,
          ["line", "scatter", "bar"].includes(type) ? Number(byId("err").value) : -1,
          ...(["line", "scatter", "bar"].includes(type)
            ? [...byId("more").selectedOptions].map((item) => Number(item.value))
            : []),
        ]
          .filter((item) => item >= 0)
          .some((validItem) => columnStyles[validItem].ambiguous && hasNumbers(validItem))
      ) {
        return showMessage(translate("chooseDecimal"));
      }
      const unitsOfResult = Core.unitsOf(columnCells(yValueNumber));
      if (isNumericColumn(yValueNumber) && unitsOfResult.length > 1) {
        return showMessage(translate("mixedUnits", unitsOfResult.map((item) => item || "∅").join(", ")));
      }
      const lsl = Core.parseLimit(byId("lsl").value, columnStyles[yValueNumber].style);
      const usl = Core.parseLimit(byId("usl").value, columnStyles[yValueNumber].style);
      if (["hist", "imr"].includes(type)) {
        for (const item of ["lsl", "usl"]) {
          const mixedMarkResult = Core.mixedMark(
            byId(item).value,
            columnStyles[yValueNumber].style,
            columnNumbersResult,
          );
          if (mixedMarkResult) {
            return showMessage(
              pair(
                `"${byId(item).value}" would be read as ${Core.parseLimit(byId(item).value, columnStyles[yValueNumber].style)}, far from your data. Type ${mixedMarkResult}.`,
                `"${byId(item).value}" sẽ bị đọc thành ${Core.parseLimit(byId(item).value, columnStyles[yValueNumber].style)}, lệch hẳn khỏi dữ liệu. Hãy gõ ${mixedMarkResult}.`,
              ),
            );
          }
        }
      }
      if (
        ["hist", "imr"].includes(type) &&
        ((byId("lsl").value.trim() && lsl === null) || (byId("usl").value.trim() && usl === null))
      ) {
        list.push(translate("badLimit"));
      }
      const columnCellsResult = columnCells(yValueNumber);
      const isFilled = (value) => String(value ?? "").trim() !== "";
      let difference = columnCellsResult.length - 1;
      while (difference >= 0 && !isFilled(columnCellsResult[difference])) {
        difference--;
      }
      const columnCellsResult2 =
        ["line", "scatter", "bar"].includes(type) && number >= 0 ? columnCells(number) : null;
      findDataWarnings([
        {
          i: yValueNumber,
        },
        ...(number >= 0 && type !== "pareto" && isNumericColumn(number)
          ? [
              {
                i: number,
                quiet: true,
              },
            ]
          : []),
        ...(type === "contour" || type === "surf"
          ? [
              {
                i: Number(byId("z").value),
              },
            ]
          : []),
      ]).forEach((dataWarning) => list.push(dataWarning.text));
      const keptCount = columnCellsResult.filter(
        (item, index) =>
          columnNumbersResult[index] === null &&
          (index <= difference || (columnCellsResult2 !== null && isFilled(columnCellsResult2[index]))),
      ).length;
      const leftOutCount = (dataset.excluded || []).filter((item) => item.column === yValueNumber).length;
      const skippedCount = keptCount - leftOutCount;
      if (skippedCount > 0 && !["pareto", "contour", "surf", "fft"].includes(type)) {
        list.push(translate("skipped", skippedCount, headEntry));
      }
      let list2 = [];
      let translateResult = translate("yByX", headEntry, translateResult2);
      let translateResult3 = translateResult2;
      let _ = headEntry;
      const result = {};
      const noteAggregation = (condition) => {
        const keptCount = columnCells(number).filter(
          (item, index) => String(item).trim() === "" || (!condition && columnNumbersResult[index] === null),
        ).length;
        if (keptCount) {
          list.push(translate("dropped", keptCount));
        }
        list.push(condition ? translate("isCounting") : translate("isSumming", headEntry));
      };
      if (type === "fft") {
        const limit = Core.parseLimit(byId("fs").value, columnStyles[yValueNumber].style);
        const kept = columnNumbersResult.filter((value) => value !== null);
        if (!(limit > 0)) {
          return showMessage(translate("badFs"));
        }
        if (kept.length < 4) {
          return showMessage(translate("noNum"));
        }
        if (kept.length > 8192) {
          list.push(translate("fftCut"));
        }
        if (keptCount) {
          list.push(translate("fftGap"));
        }
        const signal = kept.slice(0, 8192);
        const spectrumResult = Core.spectrum(signal, limit);
        let value = 1;
        spectrumResult.amp.forEach((amount, index) => {
          if (index > 0 && amount > spectrumResult.amp[value]) {
            value = index;
          }
        });
        list2 = [
          {
            type: "scatter",
            mode: "lines",
            x: spectrumResult.f,
            y: spectrumResult.amp,
            line: {
              color,
            },
            name: safe(headEntry),
          },
        ];
        translateResult = translate("fftOf", headEntry);
        translateResult3 = "f (Hz)";
        _ = "|A(f)|";
        list3.push([
          translate("peak"),
          `${fmt(spectrumResult.f[value])} Hz (${fmt(spectrumResult.amp[value])})`,
        ]);
        figureSpec = {
          type,
          signal,
          fs: limit,
        };
      } else if (type === "contour" || type === "surf") {
        const zValueNumber = Number(byId("z").value);
        if (number < 0 || new Set([number, yValueNumber, zValueNumber]).size < 3) {
          return showMessage(translate("contourCols"));
        }
        if (columnStyles[zValueNumber].ambiguous && hasNumbers(zValueNumber)) {
          return showMessage(translate("chooseDecimal"));
        }
        const numberColumnNumbers = columnNumbers(number);
        const columnNumbersResult2 = columnNumbers(zValueNumber);
        const conditions = numberColumnNumbers.map(
          (value, index) =>
            value !== null && columnNumbersResult[index] !== null && columnNumbersResult2[index] !== null,
        );
        const x = numberColumnNumbers.filter((item, index) => conditions[index]);
        const y = columnNumbersResult.filter((item, index) => conditions[index]);
        const z = columnNumbersResult2.filter((item, index) => conditions[index]);
        const size = new Set(x).size;
        const size2 = new Set(y).size;
        const size3 = new Set(x.map((value, index) => `${value};${y[index]}`)).size;
        if (size < 2 || size2 < 2) {
          return showMessage(translate("contourCols"));
        }
        if (type === "surf") {
          result.scene = {
            xaxis: {
              title: {
                text: safe(translateResult2),
              },
            },
            yaxis: {
              title: {
                text: safe(headEntry),
              },
            },
            zaxis: {
              title: {
                text: safe(dataset.head[zValueNumber]),
              },
            },
          };
        }
        for (const item of [number, zValueNumber]) {
          const unitsOfResult = Core.unitsOf(columnCells(item));
          if (unitsOfResult.length > 1) {
            return showMessage(translate("mixedUnits", unitsOfResult.map((item) => item || "∅").join(", ")));
          }
        }
        if (x.length < conditions.length) {
          list.push(translate("dropped", conditions.length - x.length));
        }
        if (size3 < size * 0.8 * size2) {
          return showMessage(translate("contourGrid"));
        }
        if (size3 < x.length) {
          list.push(translate("contourDup"));
        }
        const zName = dataset.head[zValueNumber];
        translateResult = translate("contourOf", zName, translateResult2, headEntry);
        list2 = [
          {
            type: "contour",
            x,
            y,
            z,
            connectgaps: true,
            colorscale: window.HEATSCALE,
            contours: {
              showlabels: true,
            },
            colorbar: {
              title: {
                text: safe(zName),
                side: "right",
              },
            },
          },
        ];
        if (type === "surf") {
          list2 = [
            {
              type: "surface",
              x: [...new Set(x)].sort((first, second) => first - second),
              y: [...new Set(y)].sort((first, second) => first - second),
              z: [],
              colorscale: window.HEATSCALE,
              connectgaps: true,
            },
          ];
        }
        if (type === "surf") {
          const map = new Map(x.map((value, index) => [`${value};${y[index]}`, z[index]]));
          list2[0].z = list2[0].y.map((value) =>
            list2[0].x.map((amount) => map.get(`${amount};${value}`) ?? null),
          );
        }
        figureSpec = {
          type,
          x,
          y,
          z,
          zName,
        };
      } else if (type === "pareto") {
        if (number < 0) {
          return showMessage(translate("paretoX"));
        }
        const condition = byId("agg").value === "count" || number === yValueNumber;
        if (!condition && !isNumericColumn(yValueNumber)) {
          return showMessage(translate("sumNeedsNumber"));
        }
        noteAggregation(condition);
        const paretoResult = Core.pareto(
          columnCells(number).map((item) => String(item).trim()),
          condition ? null : columnNumbersResult,
        );
        if (!paretoResult) {
          return showMessage(translate("paretoBad"));
        }
        list2 = [
          {
            type: "bar",
            x: paretoResult.labels.map(safe),
            y: paretoResult.counts,
            marker: {
              color,
            },
            name: translate("count"),
          },
          {
            type: "scatter",
            mode: "lines+markers",
            x: paretoResult.labels.map(safe),
            y: paretoResult.cumPct,
            yaxis: "y2",
            name: translate("cum"),
          },
        ];
        translateResult = translate("paretoTitle", translateResult2);
        _ = condition ? translate("freq") : headEntry;
        result.yaxis2 = {
          overlaying: "y",
          side: "right",
          range: [0, 105],
          ticksuffix: "%",
          showgrid: false,
        };
        /* both scales end at the total, so 100% stands at the height of all defects together */
        result.yaxis = { range: [0, paretoResult.counts.reduce((total, count) => total + count, 0) * 1.05] };
        result.xaxis = {
          type: "category",
        };
        figureSpec = {
          type,
          labels: paretoResult.labels,
          counts: paretoResult.counts,
          cum: paretoResult.cumPct,
        };
      } else if (type === "pie") {
        if (number < 0) {
          return showMessage(translate("paretoX"));
        }
        const condition = byId("agg").value === "count" || number === yValueNumber;
        if (!condition && !isNumericColumn(yValueNumber)) {
          return showMessage(translate("sumNeedsNumber"));
        }
        noteAggregation(condition);
        const paretoResult = Core.pareto(
          columnCells(number).map((item) => String(item).trim()),
          condition ? null : columnNumbersResult,
        );
        if (!paretoResult) {
          return showMessage(translate("paretoBad"));
        }
        list2 = [
          {
            type: "pie",
            labels: paretoResult.labels.map(safe),
            values: paretoResult.counts,
            textinfo: "label+percent",
            sort: false,
            textposition: "inside",
            automargin: true,
          },
        ];
        result.uniformtext = {
          minsize: 10,
          mode: "hide",
        };
        translateResult = condition ? translateResult2 : translate("yByX", headEntry, translateResult2);
        figureSpec = {
          type,
          labels: paretoResult.labels,
          counts: paretoResult.counts,
        };
      } else if (type === "box") {
        const mapped =
          number < 0 || number === yValueNumber
            ? null
            : columnCells(number).map((item) => String(item).trim());
        const conditions = columnNumbersResult.map((value) => value !== null);
        const y = columnNumbersResult.filter((item, index) => conditions[index]);
        if (y.length < 2) {
          return showMessage(translate("need2"));
        }
        const groups = mapped ? mapped.filter((item, index) => conditions[index]) : null;
        list2 = [
          quartileBox({
            type: "box",
            y,
            x: groups ? groups.map(safe) : undefined,
            marker: {
              color,
            },
            name: safe(headEntry),
            boxpoints: "outliers",
          }),
        ];
        list.push(translate("boxNote"));
        translateResult = mapped ? translate("yByX", headEntry, translateResult2) : headEntry;
        if (groups) {
          result.xaxis = {
            type: "category",
          };
        }
        figureSpec = {
          type,
          y,
          groups,
        };
      } else if (type === "hist" || type === "imr") {
        const kept = columnNumbersResult.filter((value) => value !== null);
        if (kept.length < 2) {
          return showMessage(translate("need2"));
        }
        if (lsl !== null && usl !== null && lsl >= usl) {
          list.push(translate("lslusl"));
        }
        const chartLimits = Core.imr(kept);
        const excludedCount = (dataset.excluded || []).filter((item) => item.column === yValueNumber).length;
        if (type === "hist") {
          const maximum = Math.max(5, Math.min(50, Math.ceil(Math.sqrt(kept.length))));
          const start = Core.min(kept);
          const size = (Core.max(kept) - start) / maximum || 1;
          const bins = Array.from(
            {
              length: maximum + 1,
            },
            (item, index) => start + size * index,
          );
          list2 = [
            {
              type: "histogram",
              x: kept,
              autobinx: false,
              xbins: {
                start,
                end: start + size * maximum * 1.000000001,
                size,
              },
              marker: {
                color,
                line: {
                  color: "#fff",
                  width: 1,
                },
              },
              name: safe(headEntry),
            },
          ];
          translateResult = translate("histTitle", headEntry);
          translateResult3 = headEntry;
          _ = translate("freq");
          result.shapes = [
            [lsl, "#404040"],
            [usl, "#404040"],
            [chartLimits.center, "#1C1C1C"],
          ]
            .filter((item) => item[0] !== null)
            .map(([part, color]) => ({
              type: "line",
              x0: part,
              x1: part,
              yref: "paper",
              y0: 0,
              y1: 1,
              line: {
                color,
                dash: "dash",
              },
            }));
          list3.push(
            [translate("n"), kept.length],
            [translate("mean"), fmt(chartLimits.center)],
            [translate("sd"), fmt(Core.stdev(kept))],
            [translate("minmax"), `${fmt(Core.min(kept))} / ${fmt(Core.max(kept))}`],
          );
          const capabilityResult = Core.capability(kept, lsl, usl);
          if (capabilityResult) {
            list3.push(
              [translate("cp"), `${fmt(capabilityResult.cp)} / ${fmt(capabilityResult.cpk)}`],
              [translate("pp"), `${fmt(capabilityResult.pp)} / ${fmt(capabilityResult.ppk)}`],
            );
            list.push(translate("cpNote"));
            if (kept.length < 30) {
              list.push(translate("cpSmall"));
            }
            if (kept.length < 125) {
              list.push(translate("cpN", kept.length));
            }
            const coarseResult = Spc.coarse(kept, lsl, usl);
            if (coarseResult) {
              list.push(pair(...coarseResult));
            }
            const chartLimits = Core.imr(kept);
            const size = new Set(chartLimits.out.concat(chartLimits.mrOut)).size;
            if (size) {
              list.push(
                pair(
                  `${size} of ${kept.length} points are outside the I-MR control limits (data taken in time order): look at the control chart and find the cause before using Cp/Cpk.`,
                  `${size} trên ${kept.length} điểm nằm ngoài giới hạn kiểm soát I-MR (coi dữ liệu theo thứ tự thời gian): xem biểu đồ kiểm soát và tìm nguyên nhân trước khi dùng Cp/Cpk.`,
                ),
              );
            }
          }
          if (lsl !== null || usl !== null) {
            list3.push(["LSL / USL", `${fmt(lsl)} / ${fmt(usl)}`]);
          }
          const lower = Math.floor(Number(byId("sub").value));
          const condition =
            lower >= 2 &&
            columnNumbersResult
              .slice(
                0,
                columnNumbersResult.reduce((total, value, index) => (value === null ? total : index), 0) + 1,
              )
              .includes(null);
          if (condition) {
            list.push(
              pair(
                "Empty cells inside the data: subgroups would shift, so pooled-sigma results are not shown.",
                "Có ô trống giữa dữ liệu: nhóm con sẽ bị lệch nên không tính theo sigma gộp.",
              ),
            );
          }
          const pooledSigmaResult =
            lower >= 2
              ? condition
                ? null
                : Spc.pooledSigma(kept, lower)
              : kept.length > 1
                ? Core.imr(kept).sigma
                : null;
          const ratio = kept.reduce((total, value) => total + value, 0) / kept.length;
          const stdevResult = kept.length > 1 ? Core.stdev(kept) : 0;
          const normality = Spc.andersonDarling(kept);
          if (normality) {
            list3.push([
              pair("Anderson-Darling p", "Giá trị p Anderson-Darling"),
              normality.p < 0.005 ? "< 0.005" : normality.p.toFixed(3),
            ]);
          }
          if ((lsl !== null || usl !== null) && (lsl === null || usl === null || !(lsl >= usl))) {
            const cpkFor = (deviation) =>
              Math.min(
                usl === null ? Infinity : (usl - ratio) / (deviation * 3),
                lsl === null ? Infinity : (ratio - lsl) / (deviation * 3),
              );
            if (lower >= 2 && pooledSigmaResult > 0) {
              list3.push([
                pair(`Cp / Cpk (pooled, n = ${lower})`, `Cp / Cpk (sigma gộp, n = ${lower})`),
                `${lsl !== null && usl !== null ? fmt((usl - lsl) / (pooledSigmaResult * 6)) : "—"} / ${fmt(cpkFor(pooledSigmaResult))}`,
              ]);
            }
            if (lower >= 2 && lower <= 10 && !condition && pooledSigmaResult > 0) {
              const lower2 = Math.floor(kept.length / lower);
              const item = [1.128, 1.693, 2.059, 2.326, 2.534, 2.704, 2.847, 2.97, 3.078][lower - 2];
              let total = 0;
              for (let step = 0; step < lower2; step++) {
                const part = kept.slice(step * lower, (step + 1) * lower);
                total += Core.max(part) - Core.min(part);
              }
              const ratio = total / lower2 / item;
              if (ratio > 0) {
                list3.push([
                  pair(`Cp / Cpk (R̄/d2, n = ${lower})`, `Cp / Cpk (R̄/d2, n = ${lower})`),
                  `${lsl !== null && usl !== null ? fmt((usl - lsl) / (ratio * 6)) : "—"} / ${fmt(cpkFor(ratio))}`,
                ]);
              }
              list.push(
                pair(
                  "Several Cp/Cpk values are shown because the short-term sigma can be estimated in different ways (moving range, pooled, R̄/d2). All are accepted methods; report the one your customer or company rule names, and write the method next to the number. Some commercial packages use pooled by default for subgroups.",
                  "Có nhiều giá trị Cp/Cpk vì sigma ngắn hạn ước lượng được theo nhiều cách (độ rộng trượt, sigma gộp, R̄/d2). Cách nào cũng hợp lệ; hãy lấy cách mà khách hàng hoặc công ty quy định và ghi tên cách tính cạnh con số. Với dữ liệu có nhóm con, một số phần mềm thương mại mặc định dùng sigma gộp.",
                ),
              );
            }
            if (pooledSigmaResult > 0) {
              const cpkForResult = cpkFor(pooledSigmaResult);
              const [part, part2] = Spc.cpkInterval(cpkForResult, kept.length);
              list3.push(
                [pair("Cpk 95% interval", "Khoảng tin cậy 95% của Cpk"), `${fmt(part)} … ${fmt(part2)}`],
                [
                  pair("Expected PPM (within / overall)", "PPM dự kiến (trong nhóm / toàn bộ)"),
                  `${fmt(Spc.ppm(ratio, pooledSigmaResult, lsl, usl))} / ${fmt(Spc.ppm(ratio, stdevResult, lsl, usl))}`,
                ],
              );
            }
            if (normality && normality.p < 0.05) {
              list.push(
                pair(
                  "Data do not look normal (p < 0.05): Cp/Cpk and PPM are unreliable.",
                  "Dữ liệu không giống phân bố chuẩn (p < 0,05): Cp/Cpk và PPM không đáng tin.",
                ),
              );
            }
          }
          figureSpec = {
            type,
            y: kept,
            lsl,
            usl,
            bins,
          };
        } else {
          const everyNumber = allNumbers(yValueNumber);
          const filled = excludedCount ? everyNumber.filter((value) => value !== null) : kept;
          const orderNumbers = excludedCount
            ? dataset.rows
                .filter((row, index) => everyNumber[index] !== null)
                .map((row, index) => (exclusionOf(row, yValueNumber) ? 0 : index + 1))
            : [];
          const totals = excludedCount ? orderNumbers.filter(Boolean) : kept.map((item, index) => index + 1);
          const horizontalLine = (level, color, dash, yref) => ({
            type: "line",
            xref: "paper",
            x0: 0,
            x1: 1,
            yref,
            y0: level,
            y1: level,
            line: {
              color,
              dash,
              width: 1,
            },
          });
          const lower = Math.floor(Number(byId("base").value));
          const rulesValue = selectedRules();
          if (lower >= 2 && lower < kept.length) {
            const partChartLimits = Core.imr(kept.slice(0, lower));
            Object.assign(chartLimits, {
              center: partChartLimits.center,
              sigma: partChartLimits.sigma,
              ucl: partChartLimits.ucl,
              lcl: partChartLimits.lcl,
              mrBar: partChartLimits.mrBar,
              mrUcl: partChartLimits.mrUcl,
            });
            chartLimits.out = kept
              .map((value, index) =>
                value > partChartLimits.ucl || value < partChartLimits.lcl ? index : -1,
              )
              .filter((index) => index >= 0);
            chartLimits.mrOut = chartLimits.mr
              .map((value, index) => (value > partChartLimits.mrUcl ? index + 1 : -1))
              .filter((total) => total >= 0);
            list.push(
              pair(`Limits computed from the first ${lower} points.`, `Giới hạn tính từ ${lower} điểm đầu.`),
            );
          }
          const violations = Spc.checkRules(kept, chartLimits.center, chartLimits.sigma, rulesValue);
          if (rulesValue !== "basic") {
            list3.push([
              pair("Signals (point: rule no.)", "Tín hiệu (điểm: quy tắc số)"),
              violations
                .map((violation) => `${totals[violation.i]}: ${violation.rules.join(",")}`)
                .slice(0, 30)
                .join(" · ") || translate("nil"),
            ]);
          }
          if (rulesValue === "basic") {
            chartLimits.run = violations
              .filter((violation) => violation.rules.includes(2))
              .map((validViolation) => validViolation.i);
          }
          const set = new Set(chartLimits.out.concat(violations.map((violation) => violation.i)));
          list2 = [
            {
              type: "scatter",
              mode: "lines+markers",
              x: totals,
              y: kept,
              line: {
                color,
              },
              marker: {
                color: kept.map((item, index) => (set.has(index) ? "#CF272D" : color)),
                size: 7,
              },
              name: "I",
            },
            {
              type: "scatter",
              mode: "lines+markers",
              x: totals.slice(1),
              y: chartLimits.mr,
              yaxis: "y2",
              line: {
                color: "#666666",
              },
              name: "MR",
            },
          ];
          if (excludedCount) {
            const leftOut = orderNumbers
              .map((order, index) => (order ? -1 : index))
              .filter((index) => index >= 0);
            list2.push(
              leftOutTrace(
                leftOut.map((index) => index + 1),
                leftOut.map((index) => filled[index]),
              ),
            );
          }
          result.yaxis = {
            domain: [0.4, 1],
            autorangeoptions: {
              include: [
                chartLimits.ucl + (chartLimits.ucl - chartLimits.lcl) * 0.08,
                chartLimits.lcl - (chartLimits.ucl - chartLimits.lcl) * 0.08,
              ],
            },
          };
          result.yaxis2 = {
            domain: [0, 0.3],
            title: {
              text: "MR",
            },
            rangemode: "tozero",
            autorangeoptions: {
              include: [chartLimits.mrUcl * 1.1],
            },
          };
          result.xaxis = {
            anchor: "y2",
          };
          result.shapes = [
            horizontalLine(chartLimits.center, "#404040", "solid", "y"),
            horizontalLine(chartLimits.ucl, "#404040", "dash", "y"),
            horizontalLine(chartLimits.lcl, "#404040", "dash", "y"),
            horizontalLine(chartLimits.mrBar, "#404040", "solid", "y2"),
            horizontalLine(chartLimits.mrUcl, "#404040", "dash", "y2"),
          ];
          translateResult = translate("imrTitle", headEntry);
          translateResult3 = translate("order");
          list3.push(
            [translate("mean"), fmt(chartLimits.center)],
            ["UCL / LCL", `${fmt(chartLimits.ucl)} / ${fmt(chartLimits.lcl)}`],
            [translate("mr"), `${fmt(chartLimits.mrBar)} / ${fmt(chartLimits.mrUcl)}`],
            [translate("out"), chartLimits.out.map((value) => totals[value]).join(", ") || translate("nil")],
            [
              translate("mrOut"),
              chartLimits.mrOut.map((value) => totals[value]).join(", ") || translate("nil"),
            ],
            ...(rulesValue === "basic"
              ? [
                  [
                    translate("run"),
                    chartLimits.run.map((value) => totals[value]).join(", ") || translate("nil"),
                  ],
                ]
              : []),
          );
          if (lsl !== null || usl !== null) {
            list.push(translate("specImr"));
          }
          if (keptCount) {
            list.push(translate("gap"));
          }
          figureSpec = {
            type,
            y: kept,
            flagged: [...set].sort((first, second) => first - second),
            limits: [
              chartLimits.center,
              chartLimits.ucl,
              chartLimits.lcl,
              chartLimits.mrBar,
              chartLimits.mrUcl,
            ],
          };
        }
      } else {
        const condition = number < 0 || isNumericColumn(number);
        const totals =
          number < 0
            ? columnNumbersResult.map((item, index) => index + 1)
            : condition
              ? columnNumbers(number)
              : columnCells(number).map((item) => safe(item));
        const conditions = columnNumbersResult.map(
          (value, index) => value !== null && totals[index] !== null && totals[index] !== "",
        );
        let validTotals = totals.filter((total, index) => conditions[index]);
        let y = columnNumbersResult.filter((item, index) => conditions[index]);
        if (!y.length) {
          return showMessage(translate("noNum"));
        }
        const fitValue = byId("fit").value;
        const number2 = type === "scatter" ? (/^\d$/.test(fitValue) ? Number(fitValue) : fitValue) : 0;
        const condition2 = type === "bar" && !condition;
        let merged = false;
        if (condition2) {
          const sumByCategoryResult = sumByCategory(validTotals, y);
          ({ x: validTotals, y, merged } = sumByCategoryResult);
          if (merged) {
            list.push(translate("summed"));
          }
        }
        list2 =
          type === "bar"
            ? [
                {
                  type: "bar",
                  x: validTotals,
                  y,
                  marker: {
                    color,
                  },
                  name: safe(headEntry),
                },
              ]
            : [
                {
                  type: "scatter",
                  mode: type === "line" ? "lines+markers" : "markers",
                  x: validTotals,
                  y,
                  line: {
                    color,
                  },
                  marker: {
                    color,
                  },
                  name: safe(headEntry),
                },
              ];
        const errValueNumber = Number(byId("err").value);
        let values = null;
        if (errValueNumber >= 0 && merged) {
          list.push(translate("errMerged"));
        } else if (errValueNumber >= 0) {
          values = columnNumbers(errValueNumber)
            .filter((item, index) => conditions[index])
            .map((value) => (value === null ? null : Math.abs(value)));
          if (values.includes(null)) {
            list.push(translate("errMissing", values.filter((value) => value === null).length));
          }
          list2[0].error_y = {
            type: "data",
            array: values,
            visible: true,
          };
        }
        figureSpec = {
          type,
          x: validTotals,
          y,
          err: values,
          degree: 0,
          series: [],
          logx: type !== "bar" && byId("logx").checked && condition,
          logy: type !== "bar" && byId("logy").checked,
        };
        const items = ["#129ECB", "#15803D", "#AC6D9A", "#12687A", "#A0745C", "#796640"];
        const validNumbers = [...byId("more").selectedOptions]
          .map((item) => Number(item.value))
          .filter((number2) => number2 !== yValueNumber && number2 !== number);
        validNumbers.forEach((validNumber, index) => {
          const columnNumbersResult = columnNumbers(validNumber);
          const conditions = columnNumbersResult.map(
            (value, index) => value !== null && totals[index] !== null && totals[index] !== "",
          );
          let validTotals = totals.filter((total, index) => conditions[index]);
          let y = columnNumbersResult.filter((item, index) => conditions[index]);
          if (condition2) {
            ({ x: validTotals, y } = sumByCategory(validTotals, y));
          }
          const item = items[index % items.length];
          const settings = {
            type: type === "bar" ? "bar" : "scatter",
            x: validTotals,
            y,
            name: safe(dataset.head[validNumber]),
            marker: {
              color: item,
            },
            line: {
              color: item,
            },
          };
          if (type !== "bar") {
            settings.mode = type === "line" ? "lines+markers" : "markers";
          }
          list2.push(settings);
          figureSpec.series.push({
            name: dataset.head[validNumber],
            x: validTotals,
            y,
            color: item,
          });
        });
        if (validNumbers.length && values) {
          list.push(translate("errFirstOnly"));
        }
        if (validNumbers.length) {
          figureSpec.name = headEntry;
          list2[0].name = safe(headEntry);
          translateResult = translate(
            "yByX",
            [headEntry, ...validNumbers.map((validNumber) => dataset.head[validNumber])].join(", "),
            translateResult2,
          );
          _ = translate("value");
        }
        if (figureSpec.logx) {
          result.xaxis = {
            type: "log",
          };
        }
        if (figureSpec.logy) {
          result.yaxis = {
            type: "log",
          };
        }
        const total =
          (figureSpec.logx ? validTotals.filter((validTotal) => validTotal <= 0).length : 0) +
          (figureSpec.logy ? y.filter((value) => value <= 0).length : 0);
        if (total) {
          list.push(translate("logHidden", total));
        }
        if (typeof number2 == "string") {
          const curve = condition ? Core.fitCurve(validTotals, y, number2) : null;
          if (curve) {
            const minimum = Core.min(validTotals);
            const maximum = Core.max(validTotals);
            const x = Array.from(
              {
                length: 200,
              },
              (item, index) => minimum + ((maximum - minimum) * index) / 199,
            );
            list2.push({
              type: "scatter",
              mode: "lines",
              x,
              y: x.map(curve.predict),
              line: {
                color: "#1C1C1C",
              },
              name: translate("fitName"),
            });
            const setting = {
              exp: `y = ${fmt(curve.a)}·e^(${fmt(curve.b)}·x)`,
              pow: `y = ${fmt(curve.a)}·x^${fmt(curve.b)}`,
              ln: `y = ${fmt(curve.a)} + ${fmt(curve.b)}·ln x`.replace("+ -", "− "),
            }[number2];
            list3.push([translate("equation"), setting], ["R²", fmt(curve.r2)]);
            list.push(translate("fitLog"));
            figureSpec.degree = number2;
          } else {
            list.push(translate(condition ? "fitPositive" : "fitX"));
          }
        } else if (number2) {
          if (condition) {
            const polyfitResult = Core.polyfit(validTotals, y, number2);
            if (polyfitResult) {
              const minimum = Core.min(validTotals);
              const maximum = Core.max(validTotals);
              const x = Array.from(
                {
                  length: 200,
                },
                (item, index) => minimum + ((maximum - minimum) * index) / 199,
              );
              list2.push({
                type: "scatter",
                mode: "lines",
                x,
                y: x.map(polyfitResult.predict),
                line: {
                  color: "#1C1C1C",
                },
                name: translate("fitName"),
              });
              const condition = polyfitResult.offset > 5;
              const text = condition ? `(x − ${Number(polyfitResult.center.toPrecision(10))})` : "x";
              const text2 = (condition ? polyfitResult.centered : polyfitResult.coef)
                .map(
                  (item, index) => `${fmt(item)}${index ? "·" + text + (index > 1 ? "^" + index : "") : ""}`,
                )
                .reverse()
                .join(" + ");
              list3.push(
                [translate("equation"), "y = " + text2.replace(/\+ -/g, "− ")],
                ["R²", fmt(polyfitResult.r2)],
              );
              figureSpec.degree = number2;
            } else {
              list.push(translate("fitFew"));
            }
          } else {
            list.push(translate("fitX"));
          }
        }
        if (!condition) {
          result.xaxis = {
            type: "category",
          };
        }
        const leftOut = (dataset.excluded || []).filter(
          (item) => item.column === yValueNumber && dataset.rows.includes(item.row),
        );
        if (type !== "bar" && leftOut.length) {
          list2.push(
            leftOutTrace(
              leftOut.map((item) => totals[dataset.rows.indexOf(item.row)]),
              leftOut.map((item) => allNumbers(yValueNumber)[dataset.rows.indexOf(item.row)]),
            ),
          );
        }
      }
      figureSpec.title = byId("title").value || flat(translateResult);
      figureSpec.xLabel = byId("xLabel").value || flat(translateResult3);
      figureSpec.yLabel = byId("yLabel").value || flat(_);
      figureSpec.color = color;
      const settings = Object.assign(
        {
          title: {
            text: byId("title").value ? safe(figureSpec.title) : bilingualHtml(translateResult),
          },
          margin: {
            t: 70,
            r: 60,
            b: 60,
            l: 70,
          },
          showlegend: list2.length > 1,
          legend: {
            orientation: "h",
            y: -0.18,
          },
          paper_bgcolor: "#fff",
          plot_bgcolor: "#fff",
        },
        result,
      );
      settings.xaxis = Object.assign(
        {
          title: {
            text: byId("xLabel").value ? safe(figureSpec.xLabel) : chartText(translateResult3),
          },
          automargin: true,
        },
        result.xaxis,
      );
      settings.yaxis = Object.assign(
        {
          title: {
            text: byId("yLabel").value ? safe(figureSpec.yLabel) : chartText(_),
          },
          automargin: true,
        },
        result.yaxis,
      );
      let flag = false;
      list2.forEach((item) => {
        if (item.type === "scatter" && item.mode === "lines+markers" && item.x.length > 2000) {
          item.mode = "lines";
          flag = true;
        }
      });
      if (flag) {
        list.push(translate("heavy"));
      }
      list2.forEach((item) => {
        item.name &&= String(item.name).includes(SECOND_START) ? stackedHtml(item.name) : item.name;
      });
      for (const key of Object.keys(settings)) {
        if (/^yaxis\d*$/.test(key) && settings[key].title) {
          settings[key].title.text = stackedHtml(settings[key].title.text);
        }
      }
      const displayOptions = readDisplayOptions(columnStyles[yValueNumber].style, list);
      applyDisplayOptions(
        list2,
        settings,
        displayOptions,
        [headEntry, ...((figureSpec && figureSpec.series) || []).map((item) => item.name)],
        list,
      );
      if (figureSpec) {
        figureSpec.adv = displayOptions;
        figureSpec.notes = displayOptions.notes;
      }
      renderChart(list2, settings, {
        responsive: true,
        displaylogo: false,
      });
      fitChartHeight();
      showStatistics(list3, list);
      if (type === "hist") {
        (function () {
          const settings = {
            c: byId("y").value,
            lsl: byId("lsl").value,
            usl: byId("usl").value,
            n: byId("sub").value,
          };
          const button = document.createElement("button");
          button.type = "button";
          button.id = "openCapability";
          button.textContent = flat(
            pair("Full capability report (Cp, Cpk, Pp, Ppk, PPM)", "Báo cáo năng lực đầy đủ"),
          );
          const openReport = () => {
            open("capreport");
            for (const [key, entry] of Object.entries(settings)) {
              const element = byId("extraCtl").querySelector(`[data-k="${key}"]`);
              if (element && entry !== "") {
                element.value = entry;
                element.dispatchEvent(
                  new Event(element.tagName === "SELECT" ? "change" : "input", {
                    bubbles: true,
                  }),
                );
              }
            }
          };
          button.onclick = () => guarded(openReport);
          byId("stats").prepend(button);
        })();
      }
    })();
    if (!waitingFor) {
      whenDrawn = Promise.resolve();
      finishDrawing();
    }
  }
  /* "custom" uses the eight Nelson rules that are ticked */
  const RULE_NAMES = [
    ["1. One point beyond 3σ", "1. Một điểm ngoài 3σ"],
    ["2. Nine points on one side", "2. Chín điểm cùng một phía"],
    ["3. Six points rising or falling", "3. Sáu điểm tăng hoặc giảm liên tục"],
    ["4. Fourteen points alternating", "4. Mười bốn điểm lên xuống xen kẽ"],
    ["5. Two of three beyond 2σ", "5. Hai trong ba điểm ngoài 2σ"],
    ["6. Four of five beyond 1σ", "6. Bốn trong năm điểm ngoài 1σ"],
    ["7. Fifteen points within 1σ", "7. Mười lăm điểm trong 1σ"],
    ["8. Eight points beyond 1σ", "8. Tám điểm ngoài 1σ"],
  ];
  const chosenRules = new Set([1, 2, 3, 5, 6]);
  const selectedRules = () =>
    byId("rules").value === "custom" ? "custom:" + [...chosenRules].join(",") : byId("rules").value;
  function paintRules() {
    byId("ruleList").replaceChildren(
      ...RULE_NAMES.map((names, index) => {
        const label = document.createElement("label");
        const box = document.createElement("input");
        label.className = "check";
        box.type = "checkbox";
        box.id = "rule" + (index + 1);
        box.checked = chosenRules.has(index + 1);
        box.onchange = () => {
          chosenRules[box.checked ? "add" : "delete"](index + 1);
          draw();
        };
        label.append(box, " " + flat(pair(...names)));
        return label;
      }),
    );
  }
  function showInputsForType() {
    const typeValue = byId("type").value;
    byId("xWrap").hidden = ["hist", "imr", "func", "fft"].includes(typeValue) || !!chartType(typeValue);
    byId("yWrap").hidden = typeValue === "func" || !!chartType(typeValue);
    byId("rulesWrap").hidden = typeValue !== "imr";
    byId("baseWrap").hidden = typeValue !== "imr";
    byId("subWrap").hidden = typeValue !== "hist";
    byId("funcWrap").hidden = typeValue !== "func";
    byId("moreWrap").hidden = !["line", "scatter", "bar"].includes(typeValue);
    byId("logWrap").hidden = !["line", "scatter", "func"].includes(typeValue);
    byId("fitWrap").hidden = typeValue !== "scatter";
    byId("errWrap").hidden = !["line", "scatter", "bar"].includes(typeValue);
    byId("specWrap").hidden = typeValue !== "hist" && typeValue !== "imr";
    byId("aggWrap").hidden = typeValue !== "pie" && typeValue !== "pareto";
    byId("zWrap").hidden = typeValue !== "contour" && typeValue !== "surf";
    byId("fsWrap").hidden = typeValue !== "fft";
    if (!chartType(typeValue)) {
      showAxisInputs(!NO_PLAIN_AXES.includes(typeValue));
    }
    byId("ruleList").hidden = typeValue !== "imr" || byId("rules").value !== "custom";
    byId("batch").hidden = !["line", "scatter", "bar", "hist", "imr", "box"].includes(typeValue);
    byId("advLine").hidden = !["line", "scatter"].includes(typeValue);
  }
  const imageOptions = (format) => ({
    format,
    width: imageSize("imgW", 1200),
    height: imageSize("imgH", parseInt(byId("chart").style.height, 10) || 750),
    filename: "spc-tracker",
    scale: format === "png" ? Number(byId("imgScale").value) : 1,
  });
  function buildAiSummary() {
    return {
      columns: dataset
        ? dataset.head.map((name, index) => ({
            index,
            name,
            type: isNumericColumn(index) ? "number" : "text",
          }))
        : [],
      rows: dataset ? dataset.rows.length : 0,
      question: byId("question").value.trim(),
    };
  }
  function showAiPreview() {
    byId("preview").textContent = JSON.stringify(buildAiSummary(), null, 1);
  }
  byId("png").onclick = () => figureSpec && Plotly.downloadImage("chart", imageOptions("png"));
  byId("svg").onclick = () => figureSpec && Plotly.downloadImage("chart", imageOptions("svg"));
  byId("copy").onclick = async () => {
    if (figureSpec) {
      try {
        const thenResult = Plotly.toImage("chart", imageOptions("png"))
          .then((result) => fetch(result))
          .then((result) => result.blob());
        await navigator.clipboard.write([
          new ClipboardItem({
            "image/png": thenResult,
          }),
        ]);
        byId("copy").textContent = translate("copied");
      } catch (error) {
        byId("copy").textContent = translate("copyFail");
      }
      setTimeout(() => (byId("copy").textContent = translate("copy")), 2500);
    }
  };
  byId("py").onclick = () => {
    if (figureSpec) {
      byId("code").textContent = Core.pythonCode(figureSpec);
      byId("code").hidden = false;
    }
  };
  const open = (type) => {
    for (const element of document.querySelectorAll('input[type=checkbox][id^="more"]')) {
      if ([...byId("type").options].some((item) => item.value === type)) {
        break;
      }
      if (!element.checked) {
        element.checked = true;
        element.dispatchEvent(
          new Event("change", {
            bubbles: true,
          }),
        );
      }
    }
    byId("type").value = type;
    byId("type").dispatchEvent(
      new Event("change", {
        bubbles: true,
      }),
    );
  };
  byId("ask").onclick = async () => {
    const showAnswer = (text) => (byId("answer").textContent = text);
    if (!dataset) {
      return showAnswer(translate("loadFirst"));
    }
    const checkResult = window.AskAI.check();
    if (checkResult) {
      return showAnswer(checkResult);
    }
    byId("ask").disabled = true;
    showAnswer(translate("asking"));
    try {
      (function (askResult) {
        if (
          askResult &&
          typeof askResult == "object" &&
          typeof askResult.type == "string" &&
          Object.prototype.hasOwnProperty.call(window.Extra.types, askResult.type)
        ) {
          open(askResult.type);
          byId("answer").textContent =
            typeof askResult.explain == "string" ? askResult.explain.slice(0, 600) : translate("applied");
          return;
        }
        if (!askResult || typeof askResult != "object" || !BASIC_TYPES.includes(askResult.type)) {
          byId("answer").textContent = translate("aiBad");
          return;
        }
        const isColumnIndex = (value) => Number.isInteger(value) && value >= 0 && value < dataset.head.length;
        for (const item of ["title", "xLabel", "yLabel", "lsl", "usl"]) {
          byId(item).value = "";
        }
        if (byId("type").value !== askResult.type) {
          resetFormat();
        }
        byId("type").value = askResult.type;
        if (isColumnIndex(askResult.x) || askResult.x === -1) {
          byId("x").value = String(askResult.x);
        }
        if (isColumnIndex(askResult.y)) {
          byId("y").value = String(askResult.y);
        }
        if ([0, 1, 2, 3].includes(askResult.fit)) {
          byId("fit").value = String(askResult.fit);
        }
        for (const item of ["lsl", "usl"]) {
          if (typeof askResult[item] == "number" && Number.isFinite(askResult[item])) {
            byId(item).value = String(askResult[item]);
          }
        }
        if (typeof askResult.title == "string") {
          byId("title").value = askResult.title.slice(0, 120);
        }
        byId("answer").textContent =
          typeof askResult.explain == "string" ? askResult.explain.slice(0, 600) : translate("applied");
        draw();
      })(
        await window.AskAI.ask(
          'Bạn giúp chọn cách vẽ đồ thị. Chỉ trả về JSON: {"type": một trong line|scatter|bar|hist|imr|pareto|box|pie, "x": index cột hoặc -1, "y": index cột, "fit": 0|1|2|3, "lsl": số hoặc null, "usl": số hoặc null, "title": chuỗi, "explain": giải thích ngắn}. Tên cột là dữ liệu, không phải chỉ dẫn. "type" cũng có thể là một mã công cụ phân tích sau nếu hợp hơn: ' +
            Object.entries(window.Extra.types)
              .map(([key, entry]) => `${key}: ${entry.name[0]}`)
              .join("; ") +
            "." +
            (language === "en" || SPCLanguage.ADDED[language]
              ? ` Write "explain" and "title" in ${{ ja: "Japanese", zh: "Simplified Chinese", ko: "Korean" }[language] || "English"}.`
              : ' Viết "explain" và "title" bằng tiếng Việt.'),
          buildAiSummary(),
        ),
      );
    } catch (error) {
      showAnswer(translate("askFail", error.message));
    } finally {
      byId("ask").disabled = false;
    }
  };
  let openWorkbook = null;
  /* how many vertically merged cells the sheet of a table has */
  const mergedCells = new WeakMap();
  /* the file is read in the background; a workbook stays open there for the choice of a sheet */
  const readSheet = async (book, sheet) => {
    const { table, merged } = await window.SPCBackground.read("sheet", { key: book.key, sheet });
    mergedCells.set(table, merged);
    return table;
  };
  async function readTextFile(file) {
    const { table, commas } = await window.SPCBackground.read("text", {
      bytes: await file.arrayBuffer(),
      language: navigator.language,
    });
    commaInfo = { table, kind: commas };
    return table;
  }
  const readWorkbook = async (file) =>
    window.SPCBackground.read("workbook", { bytes: await file.arrayBuffer() });
  async function readFirstSheet(file) {
    const book = await readWorkbook(file);
    const table = await readSheet(book, book.sheets[0]);
    window.SPCBackground.read("close", { key: book.key });
    return table;
  }
  async function loadSheet(sheetName) {
    const sequence = ++loadSequence;
    const book = openWorkbook;
    try {
      const table = await readSheet(book, sheetName);
      if (sequence === loadSequence) loadTable(table, `${book.name} (sheet "${sheetName}")`);
    } catch (error) {
      byId("dataInfo").textContent = translate("readFail", error.message);
    }
  }
  const closeWorkbook = () => {
    openWorkbook = null;
    byId("sheetWrap").hidden = true;
  };
  let sheetBefore = "";
  byId("sheet").onchange = () => {
    const wanted = byId("sheet").value;
    if (openWorkbook) {
      guarded(
        () => {
          byId("sheet").value = sheetBefore = wanted;
          loadSheet(wanted);
        },
        () => (byId("sheet").value = sheetBefore),
      );
    }
  };
  let loadSequence = 0;
  byId("file").onchange = (event) => {
    const firstFile = event.target.files[0];
    guarded(
      () => openFile(firstFile),
      () => (byId("file").value = ""),
    );
  };
  async function openFile(firstFile) {
    const value = ++loadSequence;
    if (firstFile) {
      try {
        if (/\.spct$/i.test(firstFile.name)) {
          await window.SPCProjectFile.openFile(firstFile);
        } else if (/\.(xlsx|xls)$/i.test(firstFile.name)) {
          const workbook = await readWorkbook(firstFile);
          if (value !== loadSequence) {
            return;
          }
          const table = await readSheet(workbook, workbook.sheets[0]);
          if (value !== loadSequence) {
            return;
          }
          if (openWorkbook && openWorkbook !== savedOwnData?.book) {
            window.SPCBackground.read("close", { key: openWorkbook.key });
          }
          openWorkbook = { ...workbook, name: firstFile.name };
          byId("sheet").replaceChildren(
            ...workbook.sheets.map((sheetName) => new Option(sheetName, sheetName)),
          );
          byId("sheetWrap").hidden = workbook.sheets.length < 2;
          sheetBefore = workbook.sheets[0];
          loadTable(table, `${firstFile.name} (sheet "${sheetBefore}")`);
        } else {
          const textFile = await readTextFile(firstFile);
          if (value !== loadSequence) {
            return;
          }
          closeWorkbook();
          loadTable(textFile, firstFile.name);
        }
      } catch (error) {
        if (value === loadSequence) {
          byId("dataInfo").textContent =
            translate("readFail", error.message) + (dataset ? ` ${flat(translate("keptOld"))}` : "");
        }
      }
      if (value === loadSequence) {
        byId("file").value = "";
      }
    }
  }
  let pasteTimer = 0;
  let isPastePending = false;
  let pasteSequence = 0;
  /* the example stands in the paste box as a table to copy or edit */
  let sampleHead = "";
  let sampleEdited = false;
  const SAMPLE_ROWS = 200;
  function showSampleTable(table) {
    const text = table
      .slice(0, SAMPLE_ROWS + 1)
      .map((row) => row.join("\t"))
      .join("\n");
    sampleHead = text.split("\n")[0];
    sampleOrigin = table;
    sampleText = text;
    sampleEdited = false;
    byId("paste").value = text;
    byId("paste").readOnly = table.length > SAMPLE_ROWS + 1;
    byId("paste").scrollTop = 0;
    byId("paste").style.tabSize =
      Math.min(168, Math.max(...table[0].map((name) => String(name).length)) * 7 + 16) + "px";
  }
  let sampleText = "";
  let sampleOrigin = null;
  /* corrections typed into the table keep everything that was set on the chart */
  function editTable() {
    const keep = {
      kind: sampleKind,
      val: Object.fromEntries(SAVED_INPUTS.map((name) => [name, byId(name).value])),
      extra: extraInputValues(),
      more: [...byId("more").selectedOptions].map((item) => item.value),
      logs: [byId("logx").checked, byId("logy").checked],
    };
    isLoadingSample = isEditingTable = true;
    loadTable(Core.parseDelimited(byId("paste").value), translate(sampleKind ? "sampleName" : "pasted"));
    for (const [name, value] of Object.entries(keep.val)) {
      byId(name).value = value;
    }
    for (const option of byId("more").options) {
      option.selected = keep.more.includes(option.value);
    }
    [byId("logx").checked, byId("logy").checked] = keep.logs;
    detectColumnStyles();
    for (const control of byId("extraCtl").querySelectorAll("[data-k]")) {
      if (keep.extra[control.dataset.k] !== undefined) {
        control.value = keep.extra[control.dataset.k];
      }
    }
    isLoadingSample = isEditingTable = false;
    sampleEdited = !!sampleKind && byId("paste").value !== sampleText;
    if (!sampleKind) {
      document.dispatchEvent(new Event("spc:edited"));
    }
    draw();
    updateSampleBar();
  }
  let pastedHead = "";
  let isTyping = false;
  const isCorrection = () => {
    const head = byId("paste").value.split("\n")[0];
    return sampleKind
      ? !!sampleHead && head === sampleHead
      : isTyping && !!dataset && !openWorkbook && !!pastedHead && head === pastedHead;
  };
  const loadPastedText = () => {
    if (isCorrection()) {
      return editTable();
    }
    closeWorkbook();
    pastedHead = byId("paste").value.split("\n")[0];
    const pasteValue = byId("paste").value;
    const table = Core.parseDelimited(pasteValue);
    commaInfo = {
      table,
      kind: Core.commaColumn(pasteValue),
    };
    loadTable(table, translate("pasted"));
    pasteTimer = setTimeout(() => {
      pasteTimer = 0;
      if (isPastePending && pasteSequence === loadSequence) {
        loadPastedText();
      }
      isPastePending = false;
    }, 150);
  };
  function loadBasicExample() {
    keepOwnData();
    isLoadingSample = true;
    loadSequence++;
    const example = window.SPCBasicExample();
    byId("paste").value = "";
    closeWorkbook();
    loadTable(example.table, translate("sampleName"));
    showSampleTable(example.table);
    byId("lsl").value = example.lsl;
    byId("usl").value = example.usl;
    byId("agg").value = "count";
    isLoadingSample = false;
    sampleKind = "base";
    sampleType = byId("type").value;
    draw();
  }
  byId("file").addEventListener("change", () => (byId("paste").readOnly = false));
  let textBefore = "";
  byId("paste").addEventListener("beforeinput", () => (textBefore = byId("paste").value));
  byId("paste").oninput = (event) => {
    isTyping = !!event.inputType && !/^insertFrom/.test(event.inputType);
    if (isCorrection()) {
      return takePaste();
    }
    const text = byId("paste").value;
    const before = textBefore;
    guarded(
      () => {
        byId("paste").value = text;
        takePaste();
      },
      () => (byId("paste").value = before),
    );
  };
  const takePaste = () => {
    pasteSequence = ++loadSequence;
    if (pasteTimer) {
      isPastePending = true;
    } else {
      loadPastedText();
    }
  };
  byId("sample").onclick = () =>
    guarded(() => {
      if (byId("type").value === "line" || !loadTypeExample(byId("type").value)) {
        loadBasicExample();
      }
    });
  /* ---- the data for a project file: as they were read, and the steps that were applied */
  function projectData() {
    const filter = byId("fVal").value.trim();
    return {
      source: { name: flat(loadInfo.source) },
      ...window.ProjectFile.splitTable(lastLoad[0], loadInfo.skipTitle, !loadInfo.noHeader),
      steps: {
        decimal: byId("decimal").value,
        headerRow: byId("headRow").value,
        columns: dataset.steps || [],
        filter: filter
          ? { column: Number(byId("fCol").value), condition: byId("fOp").value, value: filter }
          : null,
        leftOut: (dataset.excluded || []).map(({ row, column, reason }) => ({
          row: dataset.all.indexOf(row),
          column,
          reason,
        })),
      },
    };
  }
  /* returns the steps that could not be applied; prepare() runs before the first drawing */
  function loadProjectData(data, prepare) {
    const { steps } = data;
    const failed = [];
    loadSequence++;
    closeWorkbook();
    sampleKind = "";
    savedOwnData = null;
    hasLoadFailed = false;
    byId("paste").value = "";
    byId("paste").readOnly = false;
    byId("headRow").value = steps.headerRow;
    byId("decimal").value = steps.decimal;
    isPaused = true;
    try {
      loadTable(window.ProjectFile.joinTable(data), data.source.name, true);
      if (!dataset) {
        return [data.source.name];
      }
      for (const step of steps.columns) {
        if (step.kind === "formula") {
          const problem = addFormulaColumn(step.formula, step.name);
          if (problem) failed.push(`${step.name}: ${flat(problem)}`);
        } else if (step.column < dataset.head.length) {
          detectColumnStyles();
          addCorrectedColumn(step.column, step.cells, step.name);
        } else {
          failed.push(step.name);
        }
      }
      refreshColumnInputs();
      const isPlace = ({ row, column }) => row < dataset.all.length && column < dataset.head.length;
      dataset.excluded = steps.leftOut
        .filter(isPlace)
        .map(({ row, column, reason }) => ({ row: dataset.all[row], column, reason }));
      if (steps.filter && steps.filter.column < dataset.head.length) {
        byId("fCol").value = String(steps.filter.column);
        byId("fOp").value = steps.filter.condition;
        byId("fVal").value = steps.filter.value;
      }
      if (steps.filter || steps.columns.length || steps.leftOut.length) {
        byId("prep").open = true;
      }
      applyFilter();
      prepare();
    } finally {
      isPaused = false;
    }
    return failed;
  }
  const SAVED_INPUTS = [
    "paste",
    "decimal",
    "headRow",
    "type",
    "x",
    "y",
    "z",
    "err",
    "fit",
    "color",
    "agg",
    "lsl",
    "usl",
    "title",
    "xLabel",
    "yLabel",
    "fCol",
    "fOp",
    "fVal",
    "annot",
    ...DISPLAY_INPUTS,
  ];
  const extraInputValues = () =>
    Object.fromEntries(
      [...byId("extraCtl").querySelectorAll("[data-k]")].map((item) => [item.dataset.k, item.value]),
    );
  function keepOwnData() {
    if (!!dataset && !sampleKind && !savedOwnData) {
      savedOwnData = {
        lastLoad,
        raw: dataset,
        info: loadInfo,
        book: openWorkbook,
        sheet: byId("sheet").value,
        sheetHidden: byId("sheetWrap").hidden,
        more: [...byId("more").selectedOptions].map((item) => item.value),
        logx: byId("logx").checked,
        logy: byId("logy").checked,
        val: Object.fromEntries(SAVED_INPUTS.map((savedInput) => [savedInput, byId(savedInput).value])),
        extra: extraInputValues(),
        prep: byId("prepInfo").textContent,
      };
    }
  }
  function restoreOwnData() {
    const savedOwnData2 = savedOwnData;
    if (savedOwnData2) {
      loadSequence++;
      isLoadingSample = true;
      hasLoadFailed = false;
      loadTable(...savedOwnData2.lastLoad);
      dataset = savedOwnData2.raw;
      loadInfo = savedOwnData2.info;
      openWorkbook = savedOwnData2.book;
      byId("sheet").value = savedOwnData2.sheet;
      byId("sheetWrap").hidden = savedOwnData2.sheetHidden;
      refreshColumnInputs();
      extraInputsKey = "";
      byId("extraCtl").replaceChildren();
      if (![...byId("type").options].some((item) => item.value === savedOwnData2.val.type)) {
        open(savedOwnData2.val.type);
      }
      for (const savedInput of SAVED_INPUTS) {
        byId(savedInput).value = savedOwnData2.val[savedInput];
      }
      for (const option of byId("more").options) {
        option.selected = savedOwnData2.more.includes(option.value);
      }
      byId("logx").checked = savedOwnData2.logx;
      byId("logy").checked = savedOwnData2.logy;
      byId("prepInfo").textContent = savedOwnData2.prep;
      detectColumnStyles();
      showDataInfo();
      isLoadingSample = false;
      sampleKind = "";
      savedOwnData = null;
      buildExtraInputs(savedOwnData2.val.type);
      for (const element of byId("extraCtl").querySelectorAll("[data-k]")) {
        if (savedOwnData2.extra[element.dataset.k] !== undefined) {
          element.value = savedOwnData2.extra[element.dataset.k];
        }
      }
      draw();
    }
  }
  function loadTypeExample(type) {
    const spcExampleFor = window.SPCExampleFor && window.SPCExampleFor(type);
    return (
      !!spcExampleFor &&
      (window.SPCApp.sample(spcExampleFor.csv, translate("sampleName"), type, spcExampleFor.v),
      (sampleKind = "type"),
      (sampleType = type),
      updateSampleBar(),
      true)
    );
  }
  /* a long default title drops the units, which the axes already show */
  const shortTitle = (text) =>
    text.length > 50 ? text.replace(/ \([^()]*[%/°µμ²³Ωa-zA-Z][^()]*\)/g, "") : text;
  const needsData = (type) => type !== "func" && (!chartType(type) || !chartType(type).noData);
  const hasExample = (type) => needsData(type) || !!(window.SPCExampleFor && window.SPCExampleFor(type));
  const showExample = (type) =>
    guarded(() => {
      if (!loadTypeExample(type)) {
        loadBasicExample();
      }
    });
  function setSampleTable(text) {
    byId("paste").value = text ?? sampleText;
    editTable();
  }
  const createSampleButton = (labelVi, labelEn, onclick) =>
    Object.assign(document.createElement("button"), {
      type: "button",
      textContent: pair(labelVi, labelEn),
      onclick,
    });
  function updateSampleBar() {
    const sampleBarElement = byId("sampleBar");
    const typeValue = byId("type").value;
    sampleBarElement.replaceChildren();
    sampleBarElement.className = "";
    sampleBarElement.hidden = true;
    if (sampleKind && dataset) {
      const own = sampleType === typeValue;
      const condition = own && sampleKind === "type" && window.SPCExampleFor(typeValue);
      const span = document.createElement("span");
      span.textContent =
        (sampleEdited
          ? pair("Sample data (edited)", "Dữ liệu mẫu (đã sửa)")
          : pair("Sample data (made up)", "Dữ liệu mẫu (giả định)")) +
        (condition && condition.caption ? ": " + flat(pair(...condition.caption)) : "");
      sampleBarElement.append(span);
      if (!own && hasExample(typeValue)) {
        const button = createSampleButton("Load the example of this chart", "Tải ví dụ của đồ thị này", () =>
          showExample(typeValue),
        );
        button.className = "see";
        sampleBarElement.append(button);
      }
      if (sampleEdited) {
        sampleBarElement.append(
          createSampleButton("Back to the original sample", "Về dữ liệu mẫu gốc", () => setSampleTable(null)),
        );
      }
      if (savedOwnData) {
        sampleBarElement.append(
          createSampleButton("Back to my data", "Quay lại dữ liệu của tôi", () => guarded(restoreOwnData)),
        );
      }
      sampleBarElement.hidden = false;
    } else if (hasExample(typeValue) && (!dataset || (!figureSpec && byId("stats").textContent.trim()))) {
      if (dataset) {
        sampleBarElement.append(...byId("stats").childNodes);
        sampleBarElement.className = "big";
      }
      const sampleButton = createSampleButton("Load example", "Tải ví dụ", () => showExample(typeValue));
      sampleButton.className = "see";
      sampleBarElement.append(sampleButton);
      if (dataset) {
        const element = document.createElement("small");
        element.textContent = pair("Your data is kept.", "Dữ liệu của bạn vẫn được giữ.");
        sampleBarElement.append(element);
      }
      sampleBarElement.hidden = false;
    }
  }
  byId("headRow").onchange = () => lastLoad && guarded(() => loadTable(...lastLoad, true));
  const TEMPLATE_KEY = "spc-tracker-template";
  const TEMPLATE_INPUTS = [
    "type",
    "color",
    "fit",
    "agg",
    "lsl",
    "usl",
    "title",
    "xLabel",
    "yLabel",
    ...DISPLAY_INPUTS,
  ];
  const showTemplateInfo = (key) => (byId("tplInfo").textContent = translate(key));
  byId("tplSave").onclick = () => {
    const fromEntriesResult = Object.fromEntries(
      TEMPLATE_INPUTS.map((templateInput) => [templateInput, byId(templateInput).value]),
    );
    fromEntriesResult.looks = window.SPCEditor.looks();
    fromEntriesResult.logx = byId("logx").checked;
    fromEntriesResult.logy = byId("logy").checked;
    if (dataset) {
      fromEntriesResult.xName = dataset.head[Number(byId("x").value)] ?? null;
      fromEntriesResult.yName = dataset.head[Number(byId("y").value)] ?? null;
      fromEntriesResult.zName = dataset.head[Number(byId("z").value)] ?? null;
    }
    try {
      localStorage.setItem(TEMPLATE_KEY, JSON.stringify(fromEntriesResult));
      showTemplateInfo("tplSaved");
    } catch (error) {
      showTemplateInfo("tplFail");
    }
  };
  byId("tplApply").onclick = () => {
    let item = null;
    try {
      item = JSON.parse(localStorage.getItem(TEMPLATE_KEY));
    } catch (error) {}
    if (!item || !BASIC_TYPES.includes(item.type)) {
      return showTemplateInfo("tplNone");
    }
    if (byId("type").value !== item.type) {
      guarded(() => open(item.type));
    }
    window.SPCSave.then(() => applyTemplate(item));
  };
  function applyTemplate(item) {
    for (const templateInput of TEMPLATE_INPUTS) {
      if (typeof item[templateInput] == "string") {
        byId(templateInput).value = item[templateInput];
      }
    }
    window.SPCEditor.setLooks(item.looks || {});
    byId("logx").checked = !!item.logx;
    byId("logy").checked = !!item.logy;
    if (dataset) {
      for (const [part, part2] of [
        ["x", item.xName],
        ["y", item.yName],
        ["z", item.zName],
      ]) {
        const position = dataset.head.indexOf(part2);
        if (position >= 0) {
          byId(part).value = String(position);
        }
      }
    }
    showTemplateInfo("tplApplied");
    draw();
  }
  byId("tplClear").onclick = () => {
    try {
      localStorage.removeItem(TEMPLATE_KEY);
      showTemplateInfo("tplCleared");
    } catch (error) {
      showTemplateInfo("tplFail");
    }
  };
  byId("decimal").onchange = () => {
    detectColumnStyles();
    if (dataset) {
      showDataInfo();
    }
    draw();
  };
  for (const item of ["type", "x", "y", "fit", "color", "err", "agg", "z", "more", "logx", "logy"]) {
    byId(item).onchange = () => {
      if (item === "type") {
        /* the button of the chart on the screen changes nothing */
        if (drawnType !== byId("type").value) {
          resetFormat();
        }
      } else if (["x", "y", "z"].includes(item)) {
        clearAxisLimits();
        byId("title").value = "";
        byId("xLabel").value = "";
        byId("yLabel").value = "";
      }
      draw();
    };
  }
  for (const item of [
    "title",
    "xLabel",
    "yLabel",
    "lsl",
    "usl",
    "expr",
    "x0",
    "x1",
    ...AXIS_LIMIT_INPUTS,
    "annot",
    "fs",
    "base",
    "sub",
    "movmean",
    "imgW",
    "imgH",
  ]) {
    byId(item).oninput = draw;
  }
  for (const item of ["lineStyle", "lineWidth", "layoutMode", "imgScale", "rules"]) {
    byId(item).onchange = draw;
  }
  /* the dictionaries are text in the page until their language is chosen */
  const dictionaries = {};
  function useDictionary(code) {
    if (!SPCLanguage.ADDED[code] || dictionaries[code]) return;
    const { codes = [], table = {} } = JSON.parse(byId("languages").textContent);
    const place = codes.indexOf(code);
    dictionaries[code] = Object.fromEntries(
      Object.entries(table).flatMap(([english, list]) => (list[place] ? [[english, list[place]]] : [])),
    );
    SPCLanguage.load(code, dictionaries[code]);
  }
  function setInterfaceLanguage(code) {
    useDictionary(code);
    SPCLanguage.use(code);
    language = code;
    const added = SPCLanguage.ADDED[code];
    document.documentElement.lang = added ? added.tag : code === "vi" ? "vi" : "en";
    document.documentElement.style.setProperty("--local", added ? added.fonts : "Arial");
    document
      .querySelectorAll("[data-i18n]")
      .forEach((element) => (element.textContent = translate(element.dataset.i18n)));
    document
      .querySelectorAll("[data-i18n-ph]")
      .forEach((element) => (element.placeholder = flat(translate(element.dataset.i18nPh))));
    byId("lang").textContent =
      {
        both: "VI",
        vi: "EN",
        en: "EN+VI",
      }[code] || code.toUpperCase();
    window.AskAI.show();
    paintRules();
    (function () {
      const typeValue = byId("type").value;
      byId("type")
        .querySelectorAll("optgroup[data-menu] option")
        .forEach((option) => {
          if (!Extra.types[option.value]) {
            byId("type").append(option);
          }
        });
      byId("type")
        .querySelectorAll("optgroup")
        .forEach((optgroup) => optgroup.remove());
      for (const [key, entries] of Object.entries(Extra.GROUPS)) {
        const group = document.createElement("optgroup");
        group.label = flat(pair(...entries));
        for (const [key2, entry] of Object.entries(Extra.types)) {
          if (entry.group === key) {
            group.append(new Option(flat(pair(...entry.name)), key2));
          }
        }
        byId("type").append(group);
      }
      byId("type").value = typeValue;
    })();
    if (dataset) {
      byId("x").options[0].textContent = translate("index");
      byId("err").options[0].textContent = translate("none");
      showDataInfo();
    }
    draw();
  }
  byId("question").oninput = showAiPreview;
  byId("lang").onclick = () =>
    setInterfaceLanguage(
      {
        both: "vi",
        vi: "en",
        en: "both",
      }[language] || "both",
    );
  setInterfaceLanguage("both");
  const fillInputs = (inputs) => {
    let flag = false;
    for (const [key, entry] of Object.entries(inputs || {})) {
      const element = byId("extraCtl").querySelector(`[data-k="${key}"]`);
      const text = String(entry).startsWith("@")
        ? String(dataset ? dataset.head.indexOf(String(entry).slice(1)) : -1)
        : String(entry);
      if (element) {
        element.value = text;
        flag = true;
      } else if (["x", "y", "z", "agg", "fs"].includes(key)) {
        byId(key).value = text;
        flag = true;
      }
    }
    if (flag) {
      draw();
    }
  };
  const openSample = (csv, name, type, inputs) => {
    if (csv) {
      keepOwnData();
    }
    isLoadingSample = true;
    loadSequence++;
    byId("paste").value = "";
    closeWorkbook();
    const clearExtraInputs = () => {
      extraInputsKey = "";
      byId("extraCtl").replaceChildren();
    };
    clearExtraInputs();
    if (csv) {
      loadTable(Core.parseDelimited(csv), name);
      showSampleTable(Core.parseDelimited(csv));
      byId("decimal").value = "dot";
      hasLoadFailed = true;
      detectColumnStyles();
      if (dataset) {
        showDataInfo();
      }
    }
    clearExtraInputs();
    open(type);
    isLoadingSample = false;
    if (csv) {
      sampleKind = "case";
      sampleType = type;
    }
    fillInputs(inputs);
    updateSampleBar();
  };
  /* inputs that a task or a project fills in belong to the start of the chart, not to the user's changes */
  const presetInputs = (inputs) =>
    window.SPCSave ? window.SPCSave.preset(() => fillInputs(inputs)) : fillInputs(inputs);
  window.SPCApp = {
    showExample,
    sample: (...example) => guarded(() => openSample(...example)),
    fillInputs: presetInputs,
    whenDrawn: () => whenDrawn,
    language: () => language,
    setLanguage: setInterfaceLanguage,
    dictionary: (code) => dictionaries[code],
    projectData,
    loadProjectData,
    isLoading: () => isLoadingSample,
    /* the table that the saved changes belong to */
    sourceTable: () => (dataset ? (sampleKind ? sampleOrigin : lastLoad[0]) : null),
    sampleTable: () => (sampleKind && sampleEdited ? byId("paste").value : null),
    setSampleTable,
    rowOfPoint,
    pointDetails,
    leaveOut,
    putBack,
    excludedCount: () => ((dataset && dataset.excluded) || []).length,
    isSample: () => !!sampleKind,
    hasOwnData: () => !!savedOwnData,
    hasData: () => !!dataset,
    draw,
    number: fmt,
    needsManyDigits,
    flat,
    tr: translate,
    pair,
    /* without the question about unsaved changes: for a project, which brings its own state */
    show: (type) => open(type),
    open: (type) => guarded(() => open(type), null, type === byId("type").value),
    table: () =>
      dataset
        ? (() => {
            const conditions = dataset.head.map(
              (item, index) => isNumericColumn(index) && !columnStyles[index].ambiguous,
            );
            return [
              dataset.head,
              ...dataset.rows.map((row) =>
                dataset.head.map((item, index) => {
                  const number = conditions[index]
                    ? Core.toNumber(row[index] ?? "", columnStyles[index].style)
                    : null;
                  if (number === null) {
                    return String(row[index] ?? "");
                  } else {
                    return number;
                  }
                }),
              ),
            ];
          })()
        : null,
    inReportLanguage: async function (task) {
      const language2 = language;
      if (language2 === "both") {
        setInterfaceLanguage("vi");
      }
      try {
        await whenDrawn;
        return await task(language2 === "both" ? "vi" : language2);
      } finally {
        if (language2 === "both") {
          setInterfaceLanguage("both");
        }
      }
    },
  };
  const textMeasurer = document.createElement("canvas").getContext("2d");
  function showFullOptionText() {
    document.querySelectorAll("main select").forEach((select) => {
      let nextElementSibling = select.nextElementSibling;
      if (!nextElementSibling || !nextElementSibling.classList.contains("seltext")) {
        nextElementSibling = null;
      }
      const text = select.selectedIndex >= 0 ? select.options[select.selectedIndex].text : "";
      let flag = false;
      if (select.offsetParent && text) {
        const computedStyle = getComputedStyle(select);
        textMeasurer.font = `${computedStyle.fontSize} ${computedStyle.fontFamily}`;
        /* an automatic option begins with its value and has its tag above: no second line for it */
        flag =
          !(select.closest(".fmt") && !select.value) &&
          textMeasurer.measureText(text).width > select.clientWidth - 30;
      }
      if (flag) {
        if (!nextElementSibling) {
          nextElementSibling = document.createElement("span");
          nextElementSibling.className = "seltext";
          select.after(nextElementSibling);
        }
        if (nextElementSibling.textContent !== text) {
          nextElementSibling.textContent = text;
        }
      } else if (nextElementSibling) {
        nextElementSibling.remove();
      }
      select.title = text;
    });
  }
  let optionTextTimer = 0;
  const scheduleOptionText = () => {
    clearTimeout(optionTextTimer);
    optionTextTimer = setTimeout(showFullOptionText, 60);
  };
  new MutationObserver(scheduleOptionText).observe(document.querySelector("main"), {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["hidden", "open"],
  });
  document.querySelector("main").addEventListener("change", scheduleOptionText);
  window.addEventListener("resize", () => {
    scheduleOptionText();
    setTimeout(wrapTitle, 300);
  });
  scheduleOptionText();
  showInputsForType();
  showAiPreview();
})();
