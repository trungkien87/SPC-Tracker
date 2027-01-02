/* Saving the changes of a chart. What was set (setup, format, lines, notes, edits made on the chart) belongs
   to one chart with one table of data, and is kept in the browser. Leaving a changed chart asks first. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const SPCApp = window.SPCApp;
  const SPCUI = window.SPCUI;
  const SPCEditor = window.SPCEditor;
  const say = (vietnamese, english) => SPCUI.say([vietnamese, english]);
  /* one language, also where the page shows two */
  const single = (vietnamese, english) => window.SPCLanguage.one(SPCUI.now(), english, vietnamese);
  const STORE = "spc-saved";
  const MAX_CHARTS = 200;

  /* ---- what was saved: in the browser, and in memory where the browser keeps nothing */
  function readStore() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORE) || "{}");
      return { charts: stored.charts || {}, tables: stored.tables || {} };
    } catch (error) {
      return { charts: {}, tables: {} };
    }
  }
  const store = readStore();
  function writeStore() {
    const keys = Object.keys(store.charts);
    keys
      .sort((first, second) => store.charts[first].at - store.charts[second].at)
      .slice(0, Math.max(0, keys.length - MAX_CHARTS))
      .forEach((key) => delete store.charts[key]);
    try {
      localStorage.setItem(STORE, JSON.stringify(store));
      return true;
    } catch (error) {
      return false;
    }
  }

  /* ---- which chart and which data: the same table opened again finds its saved changes */
  const prints = new WeakMap();
  function fingerprint(table) {
    if (!table) {
      return "-";
    }
    if (!prints.has(table)) {
      const text = JSON.stringify(table);
      let [first, second] = [0xdeadbeef, 0x41c6ce57];
      for (let index = 0; index < text.length; index++) {
        const code = text.charCodeAt(index);
        first = Math.imul(first ^ code, 2654435761);
        second = Math.imul(second ^ code, 1597334677);
      }
      prints.set(table, (first >>> 0).toString(36) + (second >>> 0).toString(36) + text.length.toString(36));
    }
    return prints.get(table);
  }
  const dataKey = () => fingerprint(SPCApp.sourceTable());
  const chartKey = () => byId("type").value + "|" + dataKey();

  /* ---- the state of the chart */
  const NOT_SAVED = new Set([
    ...["type", "findType", "moreStats", "moreMath", "fmtPart", "edSeries", "edColor", "edWidth", "edDash"],
    ...["edSymbol", "edSize", "edName", "edMode", "edShape", "edFill", "edEdge", "edEdgeWidth", "edOpacity"],
  ]);
  const controlKey = (control) => (control.dataset.k ? "k:" + control.dataset.k : control.id);
  const controls = () =>
    [...document.querySelectorAll("#pSet :is(input, select, textarea), #pLook :is(input, select, textarea)")]
      .map((control) => [controlKey(control), control])
      .filter(([key, control]) => key && !NOT_SAVED.has(key) && !control.dataset.look);
  function valueOf(control) {
    if (control.type === "checkbox") {
      return control.checked;
    }
    if (control.multiple) {
      return [...control.selectedOptions].map((option) => option.value);
    }
    /* the current value shown in a focused empty input is not a change */
    return control.dataset.peek === control.value ? "" : control.value;
  }
  function setControl(control, value) {
    if (control.type === "checkbox") {
      if (control.checked !== value) {
        control.checked = value;
        if (/^rule\d/.test(control.id)) {
          control.onchange();
        }
      }
    } else if (control.multiple) {
      for (const option of control.options) {
        option.selected = value.includes(option.value);
      }
    } else if (
      control.tagName !== "SELECT" ||
      [...control.options].some((option) => option.value === value)
    ) {
      delete control.dataset.peek;
      control.value = value;
    }
  }
  /* sorted, because the setup tab puts its inputs into another order after drawing */
  const readState = () => ({
    inputs: Object.fromEntries(
      controls()
        .map(([key, control]) => [key, valueOf(control)])
        .sort(([first], [second]) => (first < second ? -1 : 1)),
    ),
    edits: SPCEditor.state(),
    table: SPCApp.sampleTable(),
  });
  function applyState(state) {
    const wasBusy = busy;
    busy = true;
    try {
      if (SPCApp.isSample() && state.table !== SPCApp.sampleTable()) {
        SPCApp.setSampleTable(state.table);
      }
      for (const [key, control] of controls()) {
        if (state.inputs[key] !== undefined) {
          setControl(control, state.inputs[key]);
        }
      }
      SPCEditor.load(state.edits);
      SPCApp.draw();
    } finally {
      busy = wasBusy;
    }
  }

  /* ---- changed or not */
  let busy = false;
  let reloaded = false;
  let corrected = false;
  let current = "";
  let clean = null;
  const starts = new Map();
  const same = (first, second) => JSON.stringify(first) === JSON.stringify(second);
  const isTracked = () => byId("chart").data?.length > 0 || SPCApp.hasData();
  const isDirty = () => !!clean && isTracked() && !same(clean, readState());
  function enterChart() {
    const key = chartKey();
    const previousStart = starts.get(current);
    reloaded = false;
    current = key;
    if (corrected) {
      /* a corrected table is new data: what was set stays on the chart, but is not saved for it yet */
      corrected = false;
      clean = previousStart || readState();
      starts.set(key, clean);
      return;
    }
    if (!starts.has(key)) {
      starts.set(key, readState());
    }
    const saved = store.charts[key];
    const table = SPCApp.isSample() ? store.tables[dataKey()] : undefined;
    if (saved || table) {
      const state = readState();
      applyState({
        inputs: saved ? saved.inputs : state.inputs,
        edits: saved ? saved.edits : state.edits,
        table: table ?? null,
      });
    }
    clean = readState();
  }
  function settle() {
    if (busy || SPCApp.isLoading()) {
      return;
    }
    if (reloaded || corrected || chartKey() !== current) {
      enterChart();
      past = [];
      future = [];
      shown = readState();
    }
    paintButton();
  }

  /* ---- undo and redo: each step is the state of the chart before and after a change */
  const MAX_STEPS = 60;
  let past = [];
  let future = [];
  let shown = null;
  let waitingStep = 0;
  function record() {
    clearTimeout(waitingStep);
    if (!clean || busy || !shown || !isTracked() || chartKey() !== current) {
      return;
    }
    const now = readState();
    if (!same(now, shown)) {
      past = [...past, shown].slice(-MAX_STEPS);
      future = [];
      shown = now;
    }
    paintSteps();
  }
  /* typing a name is one step, not one for each letter */
  function recordLater() {
    clearTimeout(waitingStep);
    waitingStep = setTimeout(record, 400);
  }
  function step(from, to) {
    commitInput();
    record();
    if (!from().length) {
      return;
    }
    to().push(shown);
    applyState(from().pop());
    shown = readState();
    clearTimeout(waitingStep);
    paintButton();
  }
  const undo = () =>
    step(
      () => past,
      () => future,
    );
  const redo = () =>
    step(
      () => future,
      () => past,
    );
  function paintSteps() {
    for (const [id, steps, text] of [
      ["undo", past, say("Hoàn tác (Ctrl+Z)", "Undo (Ctrl+Z)")],
      ["redo", future, say("Làm lại (Ctrl+Y)", "Redo (Ctrl+Y)")],
    ]) {
      byId(id).disabled = !steps.length;
      byId(id).title = text;
      byId(id).setAttribute("aria-label", text);
    }
  }
  byId("undo").onclick = undo;
  byId("redo").onclick = redo;
  for (const name of ["spc:drawn", "spc:plot", "input", "change"]) {
    document.addEventListener(name, recordLater);
  }
  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (!(event.ctrlKey || event.metaKey) || event.altKey || !/^[zy]$/.test(key)) {
      return;
    }
    /* inside an input the browser undoes the typing */
    if (
      document.querySelector("dialog[open]") ||
      event.target.closest?.("input:not([type=checkbox]), textarea, [contenteditable]")
    ) {
      return;
    }
    event.preventDefault();
    (key === "y" || event.shiftKey ? redo : undo)();
  });
  document.addEventListener("spc:loaded", () => (reloaded = true));
  document.addEventListener("spc:edited", () => (corrected = true));
  document.addEventListener("spc:drawn", settle);

  /* ---- a zoomed view can be saved as the limits of the axes, but leaving it does not ask */
  let zoomed = new Set();
  document.addEventListener("spc:drawn", () => (zoomed = new Set()));
  document.addEventListener("spc:plot", (event) => {
    for (const key of Object.keys(event.detail || {})) {
      const match = /^([xy])axis\.(range|autorange)/.exec(key);
      if (match && window.SPCChartTools.canSetAxes()) {
        zoomed[match[2] === "range" ? "add" : "delete"](match[1]);
      }
    }
    setTimeout(paintButton, 0);
  });
  function keepZoom() {
    for (const letter of zoomed) {
      for (const end of ["min", "max"]) {
        const control = byId(letter + end);
        control.value = control.placeholder || control.value;
      }
    }
    if (zoomed.size) {
      SPCApp.draw();
    }
  }

  /* ---- the button */
  let isTyping = false;
  for (const name of ["input", "change"]) {
    byId("pLook").addEventListener(name, (event) => {
      isTyping = name === "input" && /^ed/.test(event.target.id);
      setTimeout(paintButton, 0);
    });
  }
  function paintButton() {
    const ready = isDirty() || zoomed.size > 0 || isTyping;
    const button = byId("saveChart");
    button.setAttribute("aria-disabled", String(!ready));
    button.title = ready
      ? say("Lưu thay đổi của đồ thị này (Ctrl+S)", "Save the changes of this chart (Ctrl+S)")
      : store.charts[current]
        ? say("Đã lưu", "Saved")
        : say("Chưa có thay đổi", "No changes");
    paintSteps();
  }
  /* an input keeps its last text until it loses the focus */
  function commitInput() {
    window.SPCChartTools.commitEditor();
    const active = document.activeElement;
    if (active && active.closest("#pSet, #pLook") && /^(INPUT|TEXTAREA)$/.test(active.tagName)) {
      active.blur();
    }
  }
  /* quiet: a project is being saved, which tells the user itself */
  function save(quiet) {
    commitInput();
    keepZoom();
    if (!isDirty()) {
      return SPCUI.toast(say("Không có thay đổi cần lưu", "No changes to save"));
    }
    clean = readState();
    store.charts[current] = { at: Date.now(), inputs: clean.inputs, edits: clean.edits };
    if (SPCApp.isSample()) {
      if (clean.table === null) {
        delete store.tables[dataKey()];
      } else {
        store.tables[dataKey()] = clean.table;
      }
    }
    const isStored = writeStore();
    paintButton();
    if (quiet === true || window.SPCProjectFile?.follow()) return;
    SPCUI.toast(
      isStored
        ? window.SPCProjectFile?.hasFile()
          ? say(
              "Đã lưu trong trình duyệt. File dự án chưa đổi, hãy bấm Tệp > Lưu dự án.",
              "Saved in the browser. The project file is unchanged: use File > Save the project.",
            )
          : say("Đã lưu thay đổi", "Changes saved")
        : say(
            "Trình duyệt không cho lưu lâu dài. Thay đổi chỉ giữ đến khi đóng trang.",
            "The browser does not allow storage. Changes are kept until the page is closed.",
          ),
    );
  }
  byId("saveChart").onclick = () => save();
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "s") {
      event.preventDefault();
      if (!document.querySelector("dialog[open]")) {
        save();
      }
    }
  });
  window.addEventListener("beforeunload", (event) => {
    commitInput();
    if (isDirty()) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  /* ---- the question */
  const PARTS = [
    [/^(title)$/, "tiêu đề", "title"],
    [/^[xy]Label$/, "tên trục", "axis names"],
    [/^[xy](min|max)$/, "giới hạn trục", "axis limits"],
    [/^[hv]ref$/, "đường tham chiếu", "reference lines"],
    [/^annot$/, "ghi chú", "notes"],
    [/^(color|movmean|log[xy]|line\w+|layoutMode|ed\w+)$/, "định dạng chung", "general format"],
    [/./, "thiết lập", "setup"],
  ];
  function changedParts() {
    const now = readState();
    const names = new Set();
    for (const key of Object.keys({ ...clean.inputs, ...now.inputs })) {
      if (!same(clean.inputs[key], now.inputs[key])) {
        const [, vietnamese, english] = PARTS.find(([pattern]) => pattern.test(key));
        names.add(single(vietnamese, english));
      }
    }
    if (!same(clean.edits.series, now.edits.series)) {
      names.add(single("chuỗi dữ liệu", "series"));
    }
    if (!same(clean.edits.layout, now.edits.layout)) {
      const others = (layout) => Object.entries(layout).filter(([key]) => !key.startsWith("@"));
      const looks = (layout) => Object.entries(layout).filter(([key]) => key.startsWith("@"));
      if (!same(others(clean.edits.layout), others(now.edits.layout))) {
        names.add(single("vị trí chữ và phần ẩn", "position of texts and hidden parts"));
      }
      if (!same(looks(clean.edits.layout), looks(now.edits.layout))) {
        names.add(single("định dạng chung", "general format"));
      }
    }
    if (clean.table !== now.table) {
      names.add(single("bảng dữ liệu mẫu", "sample table"));
    }
    return [...names].join(", ");
  }
  const dialog = byId("saveDlg");
  let waiting = null;
  let afterwards = [];
  let onCancel = null;
  function runActions(actions) {
    busy = true;
    try {
      actions.forEach((action) => action());
    } finally {
      busy = false;
    }
    settle();
  }
  function guard(action, cancel, harmless) {
    if (busy) {
      return action();
    }
    /* one click can ask for a chart and then its example: one question for both */
    if (waiting) {
      waiting.push(action);
      return;
    }
    if (harmless) {
      return action();
    }
    commitInput();
    if (!isDirty()) {
      return runActions([action]);
    }
    waiting = [action];
    onCancel = cancel;
    const name = byId("stageTitle").textContent;
    byId("saveText").textContent = single(
      `"${name}" có thay đổi chưa lưu: ${changedParts()}.`,
      `"${name}" has unsaved changes: ${changedParts()}.`,
    );
    dialog.returnValue = "";
    dialog.showModal();
    byId("saveYes").focus();
  }
  byId("saveYes").onclick = () => dialog.close("save");
  byId("saveDrop").onclick = () => dialog.close("drop");
  byId("saveCancel").onclick = () => dialog.close("");
  dialog.addEventListener("close", () => {
    const actions = waiting;
    const changes = afterwards;
    waiting = null;
    afterwards = [];
    if (!dialog.returnValue) {
      onCancel?.();
      return;
    }
    if (dialog.returnValue === "save") {
      save();
    } else {
      applyState(clean);
    }
    runActions(actions);
    changes.forEach((change) => change());
  });
  /* a change that follows an opened chart: it counts as unsaved */
  const then = (change) => (waiting ? afterwards.push(change) : change());
  /* what a function of the app fills in moves the start of the chart: it is no change of the user */
  function preset(action) {
    if (waiting) {
      waiting.push(action);
      return;
    }
    if (!clean) {
      return action();
    }
    const before = readState();
    action();
    const after = readState();
    const filled = Object.keys(after.inputs).filter((key) => !same(before.inputs[key], after.inputs[key]));
    clean = {
      ...clean,
      inputs: { ...clean.inputs, ...Object.fromEntries(filled.map((key) => [key, after.inputs[key]])) },
    };
    paintButton();
  }
  SPCUI.onPaint.push(paintButton);
  /* ---- the charts of the table on the screen, for a project file */
  function chartsOfTable() {
    const end = "|" + dataKey();
    const charts = Object.entries(store.charts)
      .filter(([key]) => key.endsWith(end) && key !== chartKey())
      .sort(([, first], [, second]) => first.at - second.at)
      .map(([key, { inputs, edits }]) => ({ type: key.slice(0, -end.length), inputs, edits }));
    const { inputs, edits } = readState();
    return [...charts, { type: byId("type").value, inputs, edits }];
  }
  /* what the file says replaces what this browser has kept for the same table */
  function takeCharts(charts) {
    const end = "|" + dataKey();
    for (const key of Object.keys(store.charts)) {
      if (key.endsWith(end)) delete store.charts[key];
    }
    charts.forEach(({ type, inputs, edits }, index) => {
      store.charts[type + end] = { at: Date.now() + index, inputs, edits };
    });
    writeStore();
  }

  window.SPCSave = {
    ...{ undo, redo, guard, then, preset, isDirty, changedParts, save },
    ...{ chartsOfTable, takeCharts, commitInput },
  };
})();
