/* The change log of a project: what was changed in the data and in the charts, when, from which value to which.
   It is part of the project file. An entry is made when a chart is saved, and at once for the data. Anybody who can
   edit the file can edit the log: it helps to find a change, it proves nothing. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const { SPCApp, SPCUI, ProjectFile } = window;
  const say = (vietnamese, english) => SPCUI.say([vietnamese, english]);
  /* texts of the log are kept in one language, the one on the screen */
  const single = (vietnamese, english) => window.SPCLanguage.one(SPCUI.now(), english, vietnamese);
  const AUTHOR = "spc-author";
  const { log: MOST } = ProjectFile.LIMITS;
  let entries = [];
  let isPaused = false;

  const clip = (value, most = 300) => {
    const text = String(value ?? "").replace(/\s+/g, " ");
    return text.length > most ? text.slice(0, most - 1) + "…" : text;
  };
  /* texts that the page shows in two languages carry marks around the second one */
  const plain = (text) => SPCApp.flat(text ?? "");
  const author = byId("logBy");
  try {
    author.value = localStorage.getItem(AUTHOR) || "";
  } catch (error) {}
  author.onchange = () => {
    try {
      localStorage.setItem(AUTHOR, author.value.trim());
    } catch (error) {}
  };
  document.addEventListener("spc:forget", () => (author.value = ""));

  /* item: a text, or the same text in Vietnamese and English */
  function add(kind, item, before, after, { chart = null, reason = "" } = {}) {
    const entry = {
      at: new Date().toISOString(),
      by: clip(author.value.trim(), 100),
      kind,
      chart,
      item: clip(plain(Array.isArray(item) ? single(...item) : item)),
      before: clip(plain(before)),
      after: clip(plain(after)),
      reason: clip(reason, 1000),
    };
    entries.push(entry);
    /* the start is kept, and the gap is told */
    if (entries.length > MOST) {
      entries.splice(1, 1);
      if (entries[1].kind !== "cut") entries[1] = { ...entries[1], kind: "cut", item: "…" };
    }
    paintCount();
    return entry;
  }

  /* ---- the charts */
  const controlOf = (key) =>
    key.startsWith("k:")
      ? [...byId("extraCtl").querySelectorAll("[data-k]")].find((item) => item.dataset.k === key.slice(2))
      : byId(key);
  function nameOf(key) {
    const control = controlOf(key);
    const label = control?.closest("label");
    if (!label) return control?.getAttribute("aria-label") || key.replace(/^k:/, "");
    const copy = label.cloneNode(true);
    copy.querySelectorAll("input, select, textarea, button").forEach((item) => item.remove());
    return copy.textContent.trim() || key;
  }
  function textOf(key, value) {
    if (value === undefined || value === null || value === "") return "";
    if (typeof value === "boolean") return value ? single("bật", "on") : single("tắt", "off");
    const options = [...(controlOf(key)?.options || [])];
    const shown = (item) => options.find((option) => option.value === item)?.textContent ?? item;
    return [value].flat().map(shown).join(", ");
  }
  /* changes made on the chart: each value with the way to it, as in series.0.name */
  function leaves(value, path = "", found = new Map()) {
    if (value && typeof value === "object") {
      for (const [key, item] of Object.entries(value)) leaves(item, path ? `${path}.${key}` : key, found);
    } else {
      found.set(path, value);
    }
    return found;
  }
  document.addEventListener("spc:saved", ({ detail: { chart, before, after } }) => {
    if (SPCApp.isSample()) return;
    for (const key of Object.keys({ ...before.inputs, ...after.inputs })) {
      const [old, now] = [before.inputs[key], after.inputs[key]];
      if (JSON.stringify(old) === JSON.stringify(now)) continue;
      const isLook = !!controlOf(key)?.closest("#pLook");
      add(isLook ? "format" : "setup", nameOf(key), textOf(key, old), textOf(key, now), { chart });
    }
    const [old, now] = [leaves(before.edits), leaves(after.edits)];
    const changed = [...new Set([...old.keys(), ...now.keys()])].filter(
      (key) => old.get(key) !== now.get(key),
    );
    /* a note that was moved has many values; a few tell what happened */
    const FEW = 12;
    for (const key of changed.slice(0, FEW)) add("format", key, old.get(key), now.get(key), { chart });
    if (changed.length > FEW) {
      add("format", single("Mục khác trên đồ thị", "Other items on the chart"), "", changed.length - FEW, {
        chart,
      });
    }
  });

  /* ---- the data */
  let table = null;
  let steps = null;
  const look = () => {
    const { source, columns, rows, steps } = SPCApp.projectData();
    return { source, columns, rows, steps };
  };
  function compareData() {
    if (isPaused || SPCApp.isLoading()) return;
    if (!SPCApp.hasData() || SPCApp.isSample()) return void (table = steps = null);
    const now = look();
    const old = steps;
    /* the same table read once more is no new table */
    const isSame = () =>
      table.length === now.rows.length &&
      table.every(
        (row, index) =>
          row.length === now.rows[index].length &&
          row.every((cell, place) => cell === now.rows[index][place]),
      );
    const isNew = !table || (table[0] !== now.rows[0] && !isSame());
    table = now.rows;
    steps = now.steps;
    if (isNew) {
      add("data", single("Mở bảng số liệu", "Data table opened"), "", `${now.source.name} (${table.length})`);
    }
    const start = isNew
      ? { decimal: "auto", headerRow: "auto", columns: [], filter: null, leftOut: [] }
      : old;
    if (JSON.stringify(start) === JSON.stringify(steps)) return;
    const names = SPCApp.table()[0] || [];
    const columnName = (column) => names[column] ?? now.columns?.[column] ?? `#${column + 1}`;
    for (const [key, id] of [
      ["decimal", "decimal"],
      ["headerRow", "headRow"],
    ]) {
      if (start[key] !== steps[key]) add("data", nameOf(id), textOf(id, start[key]), textOf(id, steps[key]));
    }
    compareColumns(start.columns, steps.columns, columnName);
    const filterText = (filter) =>
      filter ? `${columnName(filter.column)} ${filter.condition} ${filter.value}` : "";
    if (filterText(start.filter) !== filterText(steps.filter)) {
      add("data", single("Lọc dòng", "Row filter"), filterText(start.filter), filterText(steps.filter));
    }
    const mark = ({ row, column }) => row + "|" + column;
    const has = (list) => new Set(list.map(mark));
    const [before, after] = [has(start.leftOut), has(steps.leftOut)];
    /* the value of a calculated column is not in the table that was read */
    const place = ({ row, column }) =>
      `${columnName(column)}, ${single("dòng", "row")} ${row + 1}` +
      (table[row]?.[column] === undefined ? "" : ` = ${table[row][column]}`);
    const [used, leftOut] = [single("dùng", "used"), single("loại khỏi tính toán", "left out")];
    for (const point of steps.leftOut.filter((item) => !before.has(mark(item)))) {
      add("data", place(point), used, leftOut, { reason: point.reason });
    }
    for (const point of start.leftOut.filter((item) => !after.has(mark(item)))) {
      add("data", place(point), leftOut, used);
    }
  }
  function compareColumns(old, now, columnName) {
    const text = (step) =>
      step.kind === "formula"
        ? step.formula
        : step.cells
            .slice(0, 20)
            .map(([row, value]) => `${row + 1}: ${table[row]?.[step.column] ?? ""} → ${value ?? ""}`)
            .join("; ") + (step.cells.length > 20 ? ` … (${step.cells.length})` : "");
    const title = (step) =>
      step.kind === "formula"
        ? `${single("Cột tính", "Calculated column")} ${step.name}`
        : `${single("Sửa số đo", "Corrected values")} ${columnName(step.column)}`;
    for (let index = 0; index < Math.max(old.length, now.length); index++) {
      const [first, second] = [old[index], now[index]];
      if (JSON.stringify(first) === JSON.stringify(second)) continue;
      add("data", title(second || first), first ? text(first) : "", second ? text(second) : "");
    }
  }
  document.addEventListener("spc:drawn", compareData);

  /* ---- the window with the log */
  const KINDS = {
    data: ["Số liệu", "Data"],
    setup: ["Thiết lập", "Setup"],
    format: ["Định dạng", "Format"],
    file: ["File", "File"],
    cut: ["Đã bỏ bớt dòng cũ", "Older entries were dropped"],
  };
  const chartName = (type) =>
    type ? plain(byId("type").querySelector(`[value="${type}"]`)?.text || type) : "";
  const HEAD = [
    ["Lúc", "Time"],
    ["Người sửa", "Changed by"],
    ["Loại", "Kind"],
    ["Đồ thị", "Chart"],
    ["Mục", "Item"],
    ["Trước", "Before"],
    ["Sau", "After"],
    ["Lý do", "Reason"],
  ];
  const time = (at) =>
    new Date(at).toLocaleString(SPCUI.locale(), { dateStyle: "short", timeStyle: "medium" });
  const cellsOf = (entry) => [
    time(entry.at),
    entry.by,
    single(...KINDS[entry.kind]),
    chartName(entry.chart),
    entry.item,
    entry.before,
    entry.after,
    entry.reason,
  ];
  /* text only: names of columns and reasons come from files */
  function tableOf(list, page = document, reasonCell = null) {
    const row = (tag, cells) => {
      const line = page.createElement("tr");
      line.append(
        ...cells.map((cell) => {
          const element = page.createElement(tag);
          element.append(cell);
          return element;
        }),
      );
      return line;
    };
    const element = page.createElement("table");
    const [head, body] = [page.createElement("thead"), page.createElement("tbody")];
    head.append(
      row(
        "th",
        HEAD.map((names) => single(...names)),
      ),
    );
    body.append(
      ...list.map((entry) => {
        const cells = cellsOf(entry);
        if (reasonCell && !entry.reason) cells[7] = reasonCell(entry);
        return row("td", cells);
      }),
    );
    element.append(head, body);
    return element;
  }
  const dialog = byId("logDlg");
  const SHOWN = 300;
  function open() {
    const latest = entries.slice(-SHOWN).reverse();
    byId("logNote").textContent = !entries.length
      ? say("Chưa có thay đổi nào.", "No changes yet.")
      : entries.length > SHOWN
        ? say(
            `${SHOWN} thay đổi gần nhất trong ${entries.length}. File CSV có đủ.`,
            `The latest ${SHOWN} of ${entries.length} changes. The CSV file has all.`,
          )
        : "";
    byId("logTable").replaceChildren(
      ...(latest.length
        ? [
            tableOf(latest, document, (entry) => {
              const input = document.createElement("input");
              input.maxLength = 1000;
              input.setAttribute("aria-label", `${single("Lý do", "Reason")}: ${entry.item}`);
              input.onchange = () => {
                entry.reason = clip(input.value.trim(), 1000);
                document.dispatchEvent(new Event("spc:log"));
              };
              return input;
            }),
          ]
        : []),
    );
    byId("logCsv").disabled = !entries.length;
    dialog.showModal();
  }
  /* a spreadsheet must not take a text of the user for a formula */
  const csvCell = (value) => {
    const text = /^[=+@\t]|^-(?!\d)/.test(value) ? "'" + value : value;
    return `"${text.replace(/"/g, '""')}"`;
  };
  byId("logCsv").onclick = () => {
    const lines = [
      HEAD.map((names) => single(...names)),
      ...entries.map((entry) => [entry.at, ...cellsOf(entry).slice(1)]),
    ];
    const text = "\uFEFF" + lines.map((line) => line.map(csvCell).join(",")).join("\r\n") + "\r\n";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    link.download = "spc-tracker-log.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  };
  byId("logOpen").onclick = open;
  function paintCount() {
    byId("logCount").textContent = entries.length
      ? say(`${entries.length} thay đổi`, `${entries.length} changes`)
      : say("Chưa có thay đổi nào.", "No changes yet.");
    byId("repLog").disabled = !entries.length;
  }
  SPCUI.onPaint.push(paintCount);
  paintCount();

  window.SPCLog = {
    add,
    entries: () => entries.slice(),
    drop: (entry) => {
      entries = entries.filter((item) => item !== entry);
      paintCount();
    },
    /* while a project is being opened nothing is a change; then its own log goes on */
    pause: () => (isPaused = true),
    resume: (list) => {
      if (list) entries = list.map((entry) => ({ ...entry }));
      isPaused = false;
      if (SPCApp.hasData() && !SPCApp.isSample()) ({ rows: table, steps } = look());
      else table = steps = null;
      paintCount();
    },
    /* for the report */
    table: (page) => (entries.length && byId("repLog").checked ? tableOf(entries, page) : null),
    title: () => single("Nhật ký thay đổi", "Change log"),
  };
})();
