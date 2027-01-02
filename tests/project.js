/* Scenarios for project files, drafts and large tables, shared by run.js (Chromium) and browsers.js (Firefox,
   WebKit). Each one takes a page with the app open and returns what was found wrong; an empty list is a pass. */
const fs = require("fs");

const LOT = {
  name: "lô 2611.csv",
  mimeType: "text/csv",
  buffer: Buffer.from(
    "Nhóm,Đo (µm),Nhiệt\n" +
      Array.from({ length: 60 }, (_, index) =>
        [
          "ABC"[index % 3],
          index === 7 ? "5O.2" : (50 + Math.sin(index * 2.3) * 1.5).toFixed(4),
          (20 + (index % 7)).toFixed(1),
        ].join(),
      ).join("\n"),
  ),
};
const pause = (page, time = 300) => page.waitForTimeout(time);

/* data with a formula column, a corrected cell, a filter and a point left out; two charts and a report */
async function prepare(page) {
  await page.setInputFiles("#file", LOT);
  /* a busy computer needs more than a moment to start the browser and read the file */
  await page.waitForFunction(() => SPCApp.hasData());
  await pause(page, 200);
  await page.evaluate(async () => {
    const nap = (time = 60) => new Promise((done) => setTimeout(done, time));
    const byId = (id) => document.getElementById(id);
    const type = (element, value) => {
      element.value = value;
      element.dispatchEvent(new Event("input", { bubbles: true }));
    };
    byId("calcName").value = "F";
    byId("calcExpr").value = "c3*1.8+32";
    byId("calcAdd").click();
    SPCApp.open("imr");
    byId("y").value = "1";
    byId("y").onchange();
    await nap();
    for (const part of [".fixOpen", ".fixAll", ".fixApply"]) document.querySelector(part).click();
    await nap();
    byId("fCol").value = "2";
    byId("fOp").value = "<";
    type(byId("fVal"), "26");
    await nap();
    SPCApp.leaveOut(SPCApp.rowOfPoint(0, 3), "kẹp lệch");
    type(byId("title"), "I-MR lô <b>2611</b>");
    byId("saveChart").click();
    SPCApp.open("capreport");
    await nap();
    const input = (key) => document.querySelector(`#extraCtl [data-k="${key}"]`);
    input("c").value = "4";
    input("c").dispatchEvent(new Event("change", { bubbles: true }));
    type(input("lsl"), "46");
    type(input("usl"), "54");
    byId("saveChart").click();
    byId("repAdd").click();
  });
  await page.waitForFunction(() => SPCReport().length === 1);
}
/* everything that must be the same after the project was opened again */
const describe = (page) =>
  page.evaluate(async () => {
    const state = {};
    for (const type of ["capreport", "imr"]) {
      SPCApp.open(type);
      await new Promise((done) => setTimeout(done, 150));
      const figure = JSON.stringify([chart.data, chart.layout.annotations, chart.layout.shapes]);
      state[type] = [stats.innerText, document.getElementById("title").value, figure];
    }
    state.report = SPCReport().map((item) => [item.title, item.lang, item.source, item.image, item.table]);
    state.data = [dataInfo.textContent, prepInfo.textContent, SPCApp.excludedCount(), SPCApp.table()];
    return state;
  });
const differences = (first, second) =>
  Object.keys(first)
    .filter((key) => JSON.stringify(first[key]) !== JSON.stringify(second[key]))
    .map((key) => key + " differs");

/* browsers without access to files: the project is downloaded */
async function saveProject(page) {
  await page.evaluate(() => (window.showSaveFilePicker = undefined));
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.evaluate(() => document.getElementById("projectSave").click()),
  ]);
  return { name: file.suggestedFilename(), text: fs.readFileSync(await file.path(), "utf8") };
}
async function openProject(page, text, name = "lô.spct") {
  await page.evaluate(() => (toast.textContent = ""));
  await page.setInputFiles("#file", { name, mimeType: "application/json", buffer: Buffer.from(text) });
  /* every file ends with a message: opened, or why not */
  await page.waitForFunction(() => toast.textContent);
  await pause(page, 600);
  return page.evaluate(() => toast.textContent);
}

/* P1: the file holds everything; page: the work, other: a page that has never seen it */
async function roundTrip(page, other) {
  await prepare(page);
  const before = await describe(page);
  const { name, text } = await saveProject(page);
  const message = await openProject(other, text);
  const found = differences(before, await describe(other));
  /* WebKit writes an underscore for the space */
  if (!/^lô[ _]2611\.spct$/.test(name)) found.push("name " + name);
  if (!message.startsWith("Đã mở lô.spct")) found.push(message);
  if (!(await other.isHidden("#projectNote"))) found.push("note about other results");
  const again = (await saveProject(other)).text;
  const plain = (source) => {
    const { savedAt: _1, title: _2, checksum: _3, charts, report: _4, log: _5, ...rest } = JSON.parse(source);
    return JSON.stringify([rest, charts.map(({ type, inputs, edits }) => [type, inputs, edits]).sort()]);
  };
  if (plain(again) !== plain(text)) found.push("saved again: another content");
  /* the log goes on: all earlier entries, and one more for this save */
  const [logged, longer] = [text, again].map((source) => JSON.parse(source).log || []);
  if (!logged.length || JSON.stringify(longer.slice(0, -1)) !== JSON.stringify(logged)) {
    found.push(`log of ${logged.length} entries became ${longer.length}`);
  }
  return { found, text };
}

/* P2: files that must be refused, or opened with a warning */
async function badFiles(page, text) {
  const found = [];
  const change = (edit) => {
    const project = JSON.parse(text);
    edit(project);
    return JSON.stringify(project);
  };
  const hostile = '<img src=x onerror="window.hacked=1"><script>window.hacked=1</script><b>n</b>';
  const cases = [
    ["cut", text.slice(0, -300), /thiếu phần cuối/, false],
    ["other", '{"a":1}', /không phải file dự án/, false],
    ["newer", change((project) => (project.formatVersion = 99)), /phiên bản mới hơn/, false],
    [
      "key",
      text.replace('"edits":{"series":{}', '"edits":{"series":{"0":{"__proto__":{"a":1}}}'),
      /hỏng ở mục charts/,
      false,
    ],
    ["cell", change((project) => (project.data[0].rows[3][1] = { a: 1 })), /hỏng ở mục data/, false],
    [
      "image",
      change((project) => (project.report.items[0].image = "https://example.com/a.png")),
      /hỏng ở mục report/,
      false,
    ],
    ["edited", change((project) => (project.data[0].rows[0][1] = "50.1")), /bị đổi ngoài/, true],
    ["html", change((project) => (project.report.items[0].results = hostile)), /bị đổi ngoài/, true],
  ];
  for (const [name, content, wanted, opens] of cases) {
    await page.reload();
    await pause(page);
    const message = await openProject(page, content);
    const state = await page.evaluate(() => [SPCApp.hasData(), !!window.hacked, SPCReport()[0]?.stats]);
    if (!wanted.test(message)) found.push(`${name}: ${message}`);
    if (state[0] !== opens) found.push(`${name}: ${opens ? "not opened" : "opened"}`);
    if (state[1] || /script|onerror|<img/.test(state[2] || "")) found.push(name + ": foreign code");
  }
  /* another version gave another result: the user is told which */
  await page.reload();
  await pause(page);
  await openProject(
    page,
    change((project) => {
      project.appVersion = "0.1.0";
      project.charts.find(({ type }) => type === project.open).results[0][1] = "51 / 9.99";
    }),
  );
  const note = await page.textContent("#projectNote");
  if (!/0\.1\.0.*9\.99 →/.test(note)) found.push("no note about another result: " + note);
  return found;
}

/* P3: close and open the browser; reopen: () => a page of the same browser profile, after the first is closed */
async function draft(page, reopen) {
  await prepare(page);
  const before = await describe(page);
  await page.evaluate(() => SPCProjectFile.flush());
  const again = await reopen();
  await again.waitForSelector("#draftBar:not([hidden]) .see", { timeout: 5000 });
  await again.click("#draftBar .see");
  await pause(again, 1000);
  const found = differences(before, await describe(again));
  /* switched off: nothing stays behind */
  await again.evaluate(async () => {
    draftsOn.checked = false;
    await draftsOn.onchange();
  });
  const left = await again.evaluate(
    () =>
      new Promise((done) => {
        const request = indexedDB.open("spc-tracker-drafts");
        request.onsuccess = () => {
          const change = request.result.transaction(["drafts", "tables"]);
          const counts = ["drafts", "tables"].map((name) => change.objectStore(name).count());
          change.oncomplete = () => done(counts.map(({ result }) => result));
        };
      }),
  );
  if (left.join() !== "0,0") found.push("drafts left: " + left);
  return found;
}

/* P5: tables with lines above the names, without names, with decimal commas, with uneven rows, merged */
async function oddTables(page, other) {
  const lines = (line) => Array.from({ length: 30 }, (_, index) => line(index)).join("\n");
  const value = (index, sign = ".") => (50 + Math.sin(index) * 2).toFixed(2).replace(".", sign);
  const tables = {
    "lines above": ["Báo cáo lô 5\n\nNhóm;Đo\n" + lines((index) => `A${index % 3};${value(index, ",")}`)],
    "no names": [lines((index) => `${index},${value(index)}`)],
    "chosen comma": ["n;Đo\n" + lines((index) => `${index};1,${100 + index * 7}`), { decimal: "comma" }],
    "chosen row": ["x,y\nn,Đo\n" + lines((index) => `${index},${value(index)}`), { headRow: "2" }],
    uneven: ["a,b,c\n" + lines((index) => `${index},${value(index)}${index % 4 ? "" : ",x"}`)],
    merged: [
      "n,Đo\n" + lines((index) => `${index},${value(index)}`),
      {},
      "n,B\n" + lines((index) => `${index},${index * 2}`),
    ],
  };
  const csv = (name, text) => ({ name, mimeType: "text/csv", buffer: Buffer.from(text) });
  const state = (target) =>
    target.evaluate(async () => {
      SPCApp.open("imr");
      const column = document.getElementById("y");
      column.value = "1";
      column.onchange();
      await new Promise((done) => setTimeout(done, 100));
      saveChart.click();
      return JSON.stringify([stats.innerText, chart.data, SPCApp.table()]);
    });
  const found = [];
  for (const [name, [text, choices = {}, second]] of Object.entries(tables)) {
    await page.reload();
    await pause(page);
    await page.setInputFiles("#file", csv("a.csv", text));
    await pause(page, 400);
    await page.evaluate((choices) => {
      for (const [id, choice] of Object.entries(choices)) {
        document.getElementById(id).value = choice;
        document.getElementById(id).onchange();
      }
    }, choices);
    if (second) await page.setInputFiles("#file2", csv("b.csv", second));
    await pause(page, 300);
    const before = await state(page);
    await openProject(other, (await saveProject(page)).text);
    if ((await state(other)) !== before) found.push(name);
  }
  return found;
}

/* P4: where the browser can write files, Save goes to the same file again */
async function sameFile(page) {
  return page.evaluate(async () => {
    const written = [];
    let asked = 0;
    window.showSaveFilePicker = async ({ suggestedName }) => {
      asked++;
      let text = "";
      return {
        name: suggestedName,
        createWritable: async () => ({
          write: async (part) => (text = part),
          close: async () => written.push(text),
        }),
      };
    };
    const nap = (time) => new Promise((done) => setTimeout(done, time));
    const { read } = ProjectFile;
    ProjectFile.read = () => {
      throw new Error("unreadable");
    };
    SPCApp.open("imr");
    await nap(100);
    await SPCProjectFile.save(false);
    const isRefused = !written.length && /Chưa lưu/.test(toast.textContent);
    ProjectFile.read = read;
    asked = 0;
    await SPCProjectFile.save(false);
    const clean = !SPCProjectFile.isChanged();
    const usl = document.getElementById("usl");
    usl.value = "53";
    usl.oninput();
    const changed = SPCProjectFile.isChanged();
    document.getElementById("saveChart").click();
    await nap(300);
    const found = isRefused ? [] : ["an unreadable project was written"];
    if (asked !== 1) found.push(`asked ${asked} times`);
    if (written.length !== 2) found.push(`written ${written.length} times`);
    if (!clean || !changed || SPCProjectFile.isChanged()) found.push("wrong sign of unsaved changes");
    const last = JSON.parse(written.at(-1) || "{}");
    if (last.charts?.find(({ type }) => type === "imr")?.inputs.usl !== "53") found.push("old content");
    return found;
  });
}

const LARGE = (rows) =>
  "Nhóm,Đo,X\n" +
  Array.from(
    { length: rows },
    (_, index) =>
      `${"ABCDE"[index % 5]},${(50 + Math.sin(index * 7.13) * 2 + ((index * 7919) % 101) / 50).toFixed(4)},${((index * 104729) % 1000) / 10}`,
  ).join("\n");
/* X2: a large table is drawn with fewer markers, and nothing else changes */
async function large(page) {
  await page.setInputFiles("#file", {
    name: "l.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(LARGE(30000)),
  });
  await page.waitForFunction(() => SPCApp.hasData());
  return page.evaluate(async () => {
    const found = [];
    const nap = (time) => new Promise((done) => setTimeout(done, time));
    const show = async (type) => {
      SPCApp.open(type);
      await SPCApp.whenDrawn();
      await nap(100);
    };
    const range = (values) => [
      values.reduce((least, value) => Math.min(least, value), Infinity),
      values.reduce((most, value) => Math.max(most, value), -Infinity),
    ];
    const y = document.getElementById("y");
    /* a line to and fro between the names of five groups */
    await show("line");
    const ends = range(
      SPCApp.table()
        .slice(1)
        .map((row) => row[1]),
    );
    const strokes = chart.data[0].y.filter((value) => value !== null);
    if (strokes.length > 12000) found.push(strokes.length + " strokes of a line");
    if (range(strokes).join() !== ends.join()) found.push("an extreme value of the line is missing");
    await show("scatter");
    document.getElementById("x").value = "2";
    y.value = "1";
    y.onchange();
    await nap(300);
    const all = SPCApp.table()
      .slice(1)
      .map((row) => row[1]);
    const drawn = chart.data[0].y;
    if (!(drawn.length > 2000 && drawn.length < 25000)) found.push(drawn.length + " markers");
    if (range(drawn).join() !== range(all).join()) found.push("an extreme value is missing");
    if (!/trong 30,000 điểm/.test(stats.innerText)) found.push("no note about the drawn points");
    const point = SPCApp.rowOfPoint(0, 500);
    if (!point || Number(point.row[1]) !== drawn[500]) found.push("a marker leads to another row");
    /* zoomed in: every point of the region */
    await Plotly.relayout(chart, { "xaxis.range": [10, 11], "yaxis.range": [50, 51] });
    await nap(300);
    const inside = (rows) => rows.filter(([x, value]) => x > 10 && x < 11 && value > 50 && value < 51).length;
    const wanted = inside(
      SPCApp.table()
        .slice(1)
        .map((row) => [row[2], row[1]]),
    );
    const visible = inside(chart.data[0].x.map((x, index) => [x, chart.data[0].y[index]]));
    if (!wanted || visible < wanted * 0.9) found.push(`zoomed in: ${visible} of ${wanted} points`);
    await Plotly.relayout(chart, { "xaxis.autorange": true, "yaxis.autorange": true });
    await nap(300);
    if (range(chart.data[0].y).join() !== range(all).join()) found.push("zoom taken back: another range");
    /* no question about unsaved changes */
    saveChart.click();
    /* the worker and the page give the same results, and a newer request replaces an older one */
    for (const type of ["capreport", "anova1", "ewma"]) {
      const limit = SPCBackground.LARGE;
      await show(type);
      if (document.getElementById("type").value !== type) found.push(type + " did not open");
      const first = stats.innerText;
      SPCBackground.LARGE = Infinity;
      SPCApp.draw();
      await nap(100);
      if (stats.innerText !== first || !first.trim()) found.push(type + ": other results in the worker");
      SPCBackground.LARGE = limit;
    }
    SPCApp.open("kde");
    SPCApp.open("capreport");
    await SPCApp.whenDrawn();
    await nap(100);
    if (!/Cpk/.test(stats.innerText) || !busy.hidden) found.push("the older calculation won");
    SPCApp.open("kde");
    if (busy.hidden) found.push("no sign of work");
    busyStop.click();
    await nap(50);
    if (!busy.hidden || !/Đã dừng/.test(sampleBar.innerText)) found.push("not stopped");
    return found;
  });
}
/* X1: the calculation of every chart is the same in the worker */
const inWorker = (page, part, parts) =>
  page.evaluate(
    async ([part, parts]) => {
      const found = [];
      let count = 0;
      const nap = () => new Promise((done) => setTimeout(done, 20));
      /* the line of these two moves by itself, so their figure differs from one moment to the next */
      const isMoving = () => /^comet/.test(document.getElementById("type").value);
      const shown = () =>
        JSON.stringify([
          stats.innerText,
          ...(isMoving() ? [] : [chart.data, chart.layout?.annotations, chart.layout?.shapes]),
        ]);
      const { calculate, LARGE } = SPCBackground;
      const types = Object.keys(Extra.types).filter((type, index) => index % parts === part);
      for (const type of types) {
        if (Extra.types[type].noData) continue;
        SPCBackground.LARGE = Infinity;
        SPCApp.open(type);
        document.querySelector("#sampleBar button.see")?.click();
        await nap();
        const here = shown();
        let where = "";
        SPCBackground.LARGE = 1;
        SPCBackground.calculate = async (request) => {
          const answer = await calculate(request);
          where = answer.inPage ? "page" : "worker";
          return answer;
        };
        SPCApp.draw();
        await SPCApp.whenDrawn();
        await nap();
        count++;
        if (shown() !== here) found.push(type + " differs");
        /* their moving point is a function, which cannot leave a worker */
        if (where !== "worker" && !/^comet/.test(type)) found.push(type + " ran in the " + where);
      }
      Object.assign(SPCBackground, { calculate, LARGE });
      return { found, count };
    },
    [part, parts],
  );

module.exports = {
  pause,
  prepare,
  saveProject,
  openProject,
  roundTrip,
  badFiles,
  draft,
  oddTables,
  sameFile,
  large,
  inWorker,
};
