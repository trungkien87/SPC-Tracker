/* Projects: one file with the data, the setup of every chart and the report (core/project-file.js), and a draft
   of the open work that the browser keeps until it is saved. Nothing is sent anywhere. */
(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const { SPCApp, SPCSave, SPCReport, SPCUI, SPCLog, ProjectFile } = window;
  const say = (vietnamese, english) => SPCUI.say([vietnamese, english]);
  const APP_VERSION = "@@VERSION@@";
  const EXTENSION = ".spct";

  /* ---- results on the screen: kept to compare them when the project is opened again */
  const SECOND = /\u2063([^\u2063\u2064]*)\u2064/g;
  const results = new Map();
  let expected = new Map();
  /* results belong to the prepared data: another filter or a point left out makes them old */
  let preparedFor = "";
  const preparation = () => JSON.stringify(SPCApp.projectData().steps);
  const shownResults = () =>
    [...byId("stats").querySelectorAll(":scope > table:first-child tr")].map((row) =>
      [...row.cells].slice(0, 2).map((cell) => cell.textContent.replace(SECOND, "")),
    );
  function compareResults(type, rows) {
    const before = expected.get(type);
    const note = byId("projectNote");
    note.hidden = true;
    if (!before || SPCSave.isDirty() || preparation() !== before.preparation) return;
    const different = ProjectFile.differences(before.results, rows);
    if (!different.length) return;
    const list = different
      .slice(0, 5)
      .map(([label, old, now]) => `${label ? label + ": " : ""}${old} → ${now}`)
      .join("; ");
    note.textContent = say(
      `Kết quả khác với lúc lưu dự án (phiên bản ${before.version}): ${list}.`,
      `Results differ from the saved project (version ${before.version}): ${list}.`,
    );
    note.hidden = false;
  }
  document.addEventListener("spc:drawn", () => {
    if (!SPCApp.hasData()) return (byId("projectNote").hidden = true);
    const prepared = preparation();
    if (prepared !== preparedFor) results.clear();
    preparedFor = prepared;
    const type = byId("type").value;
    const rows = shownResults();
    if (rows.length) results.set(type, rows);
    else results.delete(type);
    compareResults(type, rows);
  });
  document.addEventListener("spc:loaded", () => results.clear());

  /* ---- the project of this moment */
  /* charts of the same data share one table in the file */
  const tableTexts = new WeakMap();
  const textOf = (table) => {
    if (!tableTexts.has(table)) tableTexts.set(table, JSON.stringify(table));
    return tableTexts.get(table);
  };
  const sameTable = (first, second) =>
    first.length === second.length &&
    JSON.stringify(first.slice(0, 20)) === JSON.stringify(second.slice(0, 20)) &&
    textOf(first) === textOf(second);
  function reportContent() {
    const tables = [];
    const items = SPCReport().map(({ title, lang, source, stats, image, table }) => {
      let place = table ? tables.findIndex((known) => known === table || sameTable(known, table)) : null;
      if (place === -1) place = tables.push(table) - 1;
      return {
        title: title.replace(SECOND, " / $1"),
        language: lang,
        source: source.replace(SECOND, " / $1"),
        table: place,
        results: stats,
        image,
      };
    });
    return { tables, items };
  }
  function content(title, report = reportContent()) {
    const hasData = SPCApp.hasData();
    return {
      appVersion: APP_VERSION,
      savedAt: new Date().toISOString(),
      title,
      open: hasData ? byId("type").value : null,
      data: hasData ? [{ id: "d1", ...SPCApp.projectData() }] : [],
      charts: hasData
        ? SPCSave.chartsOfTable().map((chart) => ({
            type: chart.type,
            data: "d1",
            inputs: chart.inputs,
            edits: chart.edits,
            ...(results.has(chart.type) ? { results: results.get(chart.type) } : {}),
          }))
        : [],
      report,
      ...(SPCLog.entries().length ? { log: SPCLog.entries() } : {}),
    };
  }
  /* what makes two moments different; the table itself is compared by identity */
  let lastTable = null;
  let tableNumber = 0;
  function signature() {
    const log = SPCLog.entries().map(({ at, item, reason }) => at + item + reason);
    if (!SPCApp.hasData()) return "report " + reportMark() + log;
    const { steps, rows } = SPCApp.projectData();
    if (lastTable !== rows[0]) {
      lastTable = rows[0];
      tableNumber++;
    }
    return JSON.stringify([
      tableNumber,
      steps,
      byId("type").value,
      SPCSave.chartsOfTable(),
      reportMark(),
      log,
    ]);
  }
  const reportKeys = new WeakMap();
  let lastReportKey = 0;
  const reportMark = () =>
    SPCReport()
      .map((item) => reportKeys.get(item) || (reportKeys.set(item, ++lastReportKey), lastReportKey))
      .join();

  /* ---- the file */
  let fileName = "";
  let handle = null;
  let savedState = null;
  const isEmpty = () => !SPCApp.hasData() && !SPCReport().length;
  const isChanged = () => !isEmpty() && signature() !== savedState;
  const cleanName = (name) =>
    name
      .replace(/\.(spct|xlsx?|csv|tsv|txt)\b.*$/i, "")
      .replace(/[\\/:*?"<>|\u2063\u2064]+/g, " ")
      .trim()
      .slice(0, 100) || "SPC";
  const suggestedName = () =>
    fileName ||
    cleanName(SPCApp.hasData() ? SPCApp.projectData().source.name : say("Báo cáo", "Report")) + EXTENSION;
  const paintTitle = () => {
    document.title = fileName ? `${isChanged() ? "● " : ""}${fileName} · SPC Tracker` : "SPC Tracker";
    byId("projectName").textContent = fileName;
    byId("projectName").hidden = !fileName;
  };
  function download(text, name) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "application/octet-stream" }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }
  const FILE_TYPES = [{ description: "SPC Tracker", accept: { "application/x-spc-tracker": [EXTENSION] } }];
  async function save(isNewFile) {
    SPCSave.commitInput();
    await SPCApp.whenDrawn();
    if (isEmpty()) {
      return SPCUI.toast(say("Chưa có dữ liệu để lưu", "There are no data to save"));
    }
    if (SPCSave.isDirty()) SPCSave.save(true);
    let target = isNewFile ? null : handle;
    if (!target && window.showSaveFilePicker) {
      try {
        target = await window.showSaveFilePicker({ suggestedName: suggestedName(), types: FILE_TYPES });
      } catch (error) {
        /* the user closed the window of the browser */
        if (error.name === "AbortError") return;
      }
    }
    const name = target ? target.name : suggestedName();
    const entry = SPCLog.add("file", ["Lưu dự án", "Project saved"], "", name);
    const text = ProjectFile.write(content(cleanName(name)));
    /* a file that could not be opened again must never replace a good one */
    try {
      if (ProjectFile.read(text).isChanged) throw new Error("checksum");
    } catch (error) {
      SPCLog.drop(entry);
      return SPCUI.toast(
        say(
          `Chưa lưu: dự án không đọc lại được (${error.message}). File cũ còn nguyên.`,
          `Not saved: the project could not be read back (${error.message}). The old file is unchanged.`,
        ),
        true,
      );
    }
    if (target) {
      try {
        const stream = await target.createWritable();
        await stream.write(text);
        await stream.close();
      } catch (error) {
        SPCLog.drop(entry);
        return SPCUI.toast(
          say(
            `Không ghi được file (${error.message}). Hãy dùng Lưu thành file khác.`,
            `The file could not be written (${error.message}). Use Save as another file.`,
          ),
        );
      }
    } else {
      download(text, name);
    }
    handle = target;
    fileName = name;
    savedState = signature();
    paintTitle();
    await writing;
    await dropDraft(tabKey);
    keptState = keptTable = keptReport = null;
    SPCUI.toast(
      target
        ? say(`Đã lưu vào ${name}`, `Saved to ${name}`)
        : say(`Đã tải ${name} vào thư mục tải xuống`, `${name} is in the download folder`),
    );
  }

  /* ---- opening */
  const PROBLEMS = {
    other: ["Đây không phải file dự án của SPC Tracker.", "This is not a project file of SPC Tracker."],
    cut: [
      "File dự án bị thiếu phần cuối, có thể do tải hoặc chép chưa xong. Hãy chép lại từ bản gốc.",
      "The end of the project file is missing, perhaps the copy was not finished. Copy it again.",
    ],
    damaged: [
      "File dự án bị hỏng ở mục {0}, nên không mở.",
      "The project file is damaged at {0} and was not opened.",
    ],
    newer: [
      "File dự án này do phiên bản mới hơn ({0}) tạo. Hãy dùng phiên bản đó để mở.",
      "This project was made by a newer version ({0}). Open it with that version.",
    ],
  };
  const explain = (error) =>
    PROBLEMS[error.code] ? say(...PROBLEMS[error.code]).replace("{0}", error.place || "?") : error.message;

  /* results of a report item are shown as HTML: only text, tables and links to sources are taken over */
  const KEPT = new Set([
    "TABLE",
    "TBODY",
    "THEAD",
    "TR",
    "TD",
    "TH",
    "P",
    "SPAN",
    "B",
    "I",
    "EM",
    "STRONG",
    "BR",
    "DIV",
  ]);
  function cleanHtml(html) {
    const copy = (from, to) => {
      for (const node of from.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
          to.append(node.data);
        } else if (
          node.nodeType === Node.ELEMENT_NODE &&
          !/^(SCRIPT|STYLE|TEMPLATE|IFRAME)$/i.test(node.tagName)
        ) {
          const isLink = node.tagName === "A" && /^https:\/\//.test(node.getAttribute("href") || "");
          const element = KEPT.has(node.tagName) || isLink ? document.createElement(node.tagName) : null;
          if (isLink) Object.assign(element, { href: node.getAttribute("href"), rel: "noopener noreferrer" });
          if (element && /^(vi|info|src)$/.test(node.className)) element.className = node.className;
          if (element) to.append(element);
          copy(node, element || to);
        }
      }
      return to;
    };
    return copy(new DOMParser().parseFromString(html, "text/html").body, document.createElement("div"))
      .innerHTML;
  }
  function apply(project) {
    const [data] = project.data;
    const charts = project.charts.filter(({ type }) =>
      [...byId("type").options].some((option) => option.value === type),
    );
    const unknown = project.charts.filter((chart) => !charts.includes(chart)).map(({ type }) => type);
    const problems = unknown.length ? [say("đồ thị", "charts") + " " + unknown.join(", ")] : [];
    expected = new Map();
    if (data) {
      problems.push(...SPCApp.loadProjectData(data, () => SPCSave.takeCharts(charts)));
      if (SPCApp.hasData()) {
        const prepared = preparation();
        for (const { type, results: rows } of charts)
          if (rows) expected.set(type, { results: rows, version: project.appVersion, preparation: prepared });
        const wanted = charts.some(({ type }) => type === project.open) ? project.open : byId("type").value;
        SPCApp.show(wanted);
      }
    }
    const { tables, items } = project.report;
    SPCReport.replace(
      items.map((item) => ({
        title: item.title,
        lang: item.language,
        source: item.source,
        stats: cleanHtml(item.results),
        image: item.image,
        table: item.table === null ? null : tables[item.table],
      })),
    );
    return problems;
  }
  /* opens it, and goes on with its log */
  async function take(project) {
    SPCLog.pause();
    try {
      const problems = apply(project);
      await SPCApp.whenDrawn();
      return problems;
    } finally {
      SPCLog.resume(project.log || []);
    }
  }
  async function openFile(file, newHandle = null) {
    let result;
    try {
      result = ProjectFile.read(await file.text());
    } catch (error) {
      SPCUI.toast(explain(error), true);
      byId("dataInfo").textContent = explain(error);
      return;
    }
    const problems = await take(result.project);
    handle = newHandle;
    fileName = file.name;
    if (result.isChanged)
      SPCLog.add(
        "file",
        ["File bị đổi ngoài SPC Tracker", "File changed outside SPC Tracker"],
        "",
        file.name,
      );
    savedState = signature();
    paintTitle();
    if (result.isChanged)
      problems.push(
        say(
          "file đã bị đổi ngoài SPC Tracker hoặc bị hỏng",
          "the file was changed outside SPC Tracker or is damaged",
        ),
      );
    SPCUI.toast(
      problems.length
        ? say("Đã mở, cần kiểm lại: ", "Opened, please check: ") + problems.join("; ")
        : say(`Đã mở ${file.name}`, `${file.name} is open`),
      problems.length > 0,
    );
  }
  async function choose() {
    if (!window.showOpenFilePicker) return byId("file").click();
    let picked;
    try {
      [picked] = await window.showOpenFilePicker({ types: FILE_TYPES });
    } catch (error) {
      return error.name === "AbortError" ? undefined : byId("file").click();
    }
    const file = await picked.getFile();
    SPCSave.guard(() => openFile(file, picked));
  }

  /* ---- drafts: the table once, and the rest after each change */
  const DRAFT_DAYS = 7;
  const MAX_DRAFTS = 3;
  const SWITCH = "spc-drafts";
  const tabKey = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  let isOn = true;
  try {
    isOn = localStorage.getItem(SWITCH) !== "off";
  } catch (error) {}
  let opening = null;
  const openStore = () =>
    (opening ??= new Promise((done, fail) => {
      const request = indexedDB.open("spc-tracker-drafts", 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("drafts");
        request.result.createObjectStore("tables");
      };
      request.onsuccess = () => done(request.result);
      request.onerror = () => fail(request.error);
    }));
  async function inStore(mode, work) {
    const base = await openStore();
    return new Promise((done, fail) => {
      const change = base.transaction(["drafts", "tables"], mode);
      const answer = work(change.objectStore("drafts"), change.objectStore("tables"));
      change.oncomplete = () => done(answer?.result);
      change.onerror = change.onabort = () => fail(change.error);
    });
  }
  /* the report is kept beside the table, and written only when it changes */
  const REPORT = "|report";
  const dropDraft = (key) =>
    inStore("readwrite", (drafts, tables) => {
      drafts.delete(key);
      tables.delete(key);
      tables.delete(key + REPORT);
    }).catch(() => {});
  let keptState = null;
  let keptTable = null;
  let keptReport = null;
  let isProblemTold = false;
  let writing = Promise.resolve();
  function keepDraft() {
    /* an example on the screen does not replace the draft of the user's own work */
    if (!isOn || isEmpty() || SPCApp.isSample()) return;
    const state = signature();
    if (state === savedState || state === keptState) return;
    const { data, report: _report, ...rest } = content(fileName || suggestedName(), null);
    const mark = reportMark();
    const newReport = mark === keptReport ? null : reportContent();
    const [table] = data;
    const isNewTable = lastTable !== keptTable;
    const { before, columns, rows, ...light } = table || {};
    writing = writing
      .then(() =>
        inStore("readwrite", (drafts, tables) => {
          if (isNewTable) tables.put({ before, columns, rows }, tabKey);
          if (newReport) tables.put(newReport, tabKey + REPORT);
          drafts.put(
            { key: tabKey, at: Date.now(), name: fileName, ...rest, data: table ? [light] : [] },
            tabKey,
          );
        }),
      )
      .then(() => {
        keptState = state;
        keptTable = lastTable;
        keptReport = mark;
      })
      .catch((error) => {
        if (isProblemTold) return;
        isProblemTold = true;
        SPCUI.toast(
          say(
            `Không tự lưu được bản nháp (${error?.name}). Hãy lưu dự án thành file.`,
            `The draft could not be kept (${error?.name}). Save the project to a file.`,
          ),
          true,
        );
      });
  }
  let waiting = 0;
  const changed = () => {
    clearTimeout(waiting);
    waiting = setTimeout(() => {
      paintTitle();
      keepDraft();
    }, 1000);
  };
  for (const name of ["spc:drawn", "spc:plot", "spc:report", "spc:log", "change"])
    document.addEventListener(name, changed);
  document.addEventListener("visibilitychange", () => document.hidden && keepDraft());

  /* a tab holds a lock while it is open, so its draft is not offered in another tab */
  const lockName = (key) => "spc-draft-" + key;
  try {
    navigator.locks.request(lockName(tabKey), () => new Promise(() => {})).catch(() => {});
  } catch (error) {}
  async function openTabs() {
    try {
      return new Set((await navigator.locks.query()).held.map((lock) => lock.name));
    } catch (error) {
      return new Set();
    }
  }
  async function findDrafts() {
    const all = (await inStore("readonly", (drafts) => drafts.getAll())) || [];
    const held = await openTabs();
    const free = all
      .filter(({ key }) => key !== tabKey && !held.has(lockName(key)))
      .sort((first, second) => second.at - first.at);
    const old = free.filter(({ at }, index) => index >= MAX_DRAFTS || Date.now() - at > DRAFT_DAYS * 864e5);
    await Promise.all(old.map(({ key }) => dropDraft(key)));
    return free.filter((draft) => !old.includes(draft));
  }
  async function openDraft(draft) {
    const [table, report] = await Promise.all(
      [draft.key, draft.key + REPORT].map((name) => inStore("readonly", (_, tables) => tables.get(name))),
    );
    const { key, at: _at, name, ...project } = draft;
    project.data = project.data.map((light) => ({ ...light, ...table }));
    project.report = report;
    /* the same checks as for a file */
    const text = ProjectFile.write(project);
    const problems = await take(ProjectFile.read(text).project);
    fileName = name;
    handle = null;
    savedState = null;
    paintTitle();
    keepDraft();
    await writing;
    await dropDraft(key);
    SPCUI.toast(
      problems.length
        ? say("Đã mở lại, cần kiểm lại: ", "Opened again, please check: ") + problems.join("; ")
        : say("Đã mở lại bản nháp", "The draft is open again"),
    );
  }
  async function paintDrafts() {
    const bar = byId("draftBar");
    const drafts = isOn ? await findDrafts().catch(() => []) : [];
    const button = (text, run, className = "") =>
      Object.assign(document.createElement("button"), {
        type: "button",
        textContent: text,
        onclick: run,
        className,
      });
    bar.replaceChildren(
      ...drafts.map((draft) => {
        const row = document.createElement("div");
        const label = document.createElement("span");
        const time = new Date(draft.at).toLocaleString(SPCUI.locale(), {
          dateStyle: "short",
          timeStyle: "short",
        });
        label.textContent =
          say("Bản nháp chưa lưu: ", "Unsaved draft: ") +
          (draft.name || draft.title.replace(/\.spct$/, "")) +
          `, ${time}`;
        row.append(
          label,
          button(
            say("Mở lại", "Open again"),
            () =>
              SPCSave.guard(() => {
                bar.hidden = true;
                openDraft(draft).catch((error) => SPCUI.toast(explain(error), true));
              }),
            "see",
          ),
          button(say("Xoá", "Delete"), () => dropDraft(draft.key).then(paintDrafts)),
        );
        return row;
      }),
    );
    bar.hidden = !drafts.length || SPCApp.hasData();
  }
  document.addEventListener("spc:drawn", () => {
    if (SPCApp.hasData()) byId("draftBar").hidden = true;
  });

  /* ---- the menu */
  byId("projectOpen").onclick = choose;
  byId("projectSave").onclick = () => save(false);
  byId("projectSaveAs").onclick = () => save(true);
  byId("draftsOn").checked = isOn;
  byId("draftsOn").onchange = async () => {
    isOn = byId("draftsOn").checked;
    try {
      localStorage.setItem(SWITCH, isOn ? "on" : "off");
    } catch (error) {}
    if (isOn) return changed();
    await writing;
    keptState = keptTable = keptReport = null;
    await inStore("readwrite", (drafts, tables) => {
      drafts.clear();
      tables.clear();
    }).catch(() => {});
    paintDrafts();
    SPCUI.toast(say("Đã tắt và xoá mọi bản nháp", "Drafts are off, and all of them were deleted"));
  };
  SPCUI.onPaint.push(paintDrafts);
  paintDrafts();
  paintTitle();

  window.SPCProjectFile = {
    openFile,
    save,
    isChanged,
    /* after the chart was saved: the file of the project follows, when the browser lets the app write it */
    follow: () => (handle ? save(false) : null),
    hasFile: () => !!fileName,
    flush: () => (keepDraft(), writing),
  };
})();
