/* Scenarios of version 0.8.0, used by run.js: the change log of a project, the three questions of the start,
   the ribbon with the keyboard, wider letters. */
const fs = require("fs");
const { pause } = require("./project.js");

const LOT = [
  "Lo,Do",
  ...Array.from({ length: 30 }, (_, index) => `L${index % 3},${(10 + Math.sin(index * 2.3)).toFixed(2)}`),
].join("\n");
const load = async (page, name, text) => {
  await page.setInputFiles("#file", { name, mimeType: "text/csv", buffer: Buffer.from(text) });
  await pause(page, 500);
};
const write = (page, id, value) =>
  page.evaluate(
    ([id, value]) => {
      const element = document.getElementById(id);
      element.value = value;
      for (const name of ["input", "change"]) element.dispatchEvent(new Event(name, { bubbles: true }));
    },
    [id, value],
  );
const entries = (page) =>
  page.evaluate(() =>
    SPCLog.entries().map(({ kind, chart, item, before, after, reason, by }) =>
      [kind, chart || "", item, before, after, reason, by].join("|"),
    ),
  );
const downloaded = async (page, action) => {
  const [file] = await Promise.all([page.waitForEvent("download"), action()]);
  return fs.readFileSync(await file.path());
};
const click = (page, id) => page.evaluate((id) => document.getElementById(id).click(), id);

/* S14: what is written down, and what is not */
async function log(page) {
  const found = [];
  const expect = async (name, wanted) => {
    const now = await entries(page);
    const last = now.slice(-wanted.length);
    if (JSON.stringify(last) !== JSON.stringify(wanted)) found.push(`${name}: ${JSON.stringify(last)}`);
    return now.length;
  };
  /* an example is nobody's data */
  await page.evaluate(() => SPCApp.showExample("imr"));
  await pause(page, 500);
  await write(page, "title", "Example");
  await click(page, "saveChart");
  await pause(page, 200);
  if ((await entries(page)).length) found.push("changes of an example are in the log");

  await load(page, "lot.csv", LOT);
  await expect("opened", ["data||Mở bảng số liệu||lot.csv (30)||"]);
  await page.evaluate(() => SPCApp.open("imr"));
  await pause(page, 300);
  /* drawing, zooming and looking at charts change nothing */
  if ((await entries(page)).length !== 1) found.push("looking at a chart is in the log");
  await write(page, "lsl", "8");
  await pause(page, 300);
  if ((await entries(page)).length !== 1) found.push("in the log before it was saved");
  await click(page, "saveChart");
  await pause(page, 200);
  await expect("limit", ["setup|imr|Giới hạn dưới (LSL)||8||"]);
  await write(page, "logBy", "QA 1");
  await write(page, "lsl", "8.5");
  await write(page, "title", "Lot 7");
  await click(page, "saveChart");
  await pause(page, 200);
  const saved = (await entries(page)).slice(-2).sort();
  if (saved.join() !== "format|imr|Tiêu đề||Lot 7||QA 1,setup|imr|Giới hạn dưới (LSL)|8|8.5||QA 1")
    found.push("two changes: " + saved);
  await page.evaluate(() => {
    window.point = SPCApp.rowOfPoint(0, 4);
    SPCApp.leaveOut(window.point, "Đo sai");
  });
  await pause(page, 400);
  const value = LOT.split("\n")[5].split(",")[1];
  await expect("left out", [`data||Do, dòng 5 = ${value}|dùng|loại khỏi tính toán|Đo sai|QA 1`]);
  await page.evaluate(() => SPCApp.putBack());
  await pause(page, 400);
  await expect("put back", [`data||Do, dòng 5 = ${value}|loại khỏi tính toán|dùng||QA 1`]);
  await page.evaluate(() => {
    fCol.value = "1";
    fOp.value = ">=";
  });
  await write(page, "fVal", "9.5");
  await pause(page, 400);
  await expect("filter", ["data||Lọc dòng||Do >= 9.5||QA 1"]);
  /* the same table once more is no new table */
  const before = (await entries(page)).length;
  await write(page, "decimal", "dot");
  await pause(page, 500);
  const after = await entries(page);
  if (after.slice(before).some((entry) => entry.includes("Mở bảng")))
    found.push("read again: " + after.at(-1));
  /* times go up, in UTC */
  const times = await page.evaluate(() => SPCLog.entries().map(({ at }) => at));
  if (times.join() !== [...times].sort().join() || !times.every((time) => /Z$/.test(time)))
    found.push("times: " + times);
  return found;
}

/* S15: the log goes with the file, and a file with a bad log is refused */
async function logInFiles(page, other) {
  const found = [];
  for (const item of [page, other]) await item.evaluate(() => (window.showSaveFilePicker = undefined));
  await load(page, "lot.csv", LOT.replace("Lo,Do", "Lo,=1+1"));
  await page.evaluate(() => SPCApp.open("imr"));
  await write(page, "logBy", "=cmd");
  await write(page, "usl", "12");
  await pause(page, 300);
  const project = await downloaded(page, () => click(page, "projectSave"));
  const written = await entries(page);
  if (!written.at(-1).startsWith("file||Lưu dự án||lot.spct")) found.push("saving: " + written.at(-1));
  const give = async (text) => {
    await other.setInputFiles("#file", { name: "a.spct", mimeType: "", buffer: Buffer.from(text) });
    await pause(other, 900);
  };
  await give(project);
  const reopened = await entries(other);
  if (reopened.join() !== written.join()) found.push("opened again: " + reopened.slice(-3));
  if (await other.evaluate(() => SPCProjectFile.isChanged())) found.push("opening counts as a change");
  /* the log goes on */
  await write(other, "usl", "13");
  await click(other, "saveChart");
  await pause(other, 200);
  const more = await entries(other);
  if (more.length !== written.length + 1 || !more.at(-1).startsWith("setup|imr|Giới hạn trên (USL)|12|13"))
    found.push("did not go on: " + more.at(-1));
  /* a reason can be added later */
  await other.evaluate(() => {
    SPCFilePage.open();
    logOpen.click();
    const input = document.querySelector("#logTable input");
    input.value = "<b>Khách đổi</b>";
    input.dispatchEvent(new Event("change"));
  });
  if (!(await entries(other)).at(-1).includes("<b>Khách đổi</b>")) found.push("no reason");
  const csv = (await downloaded(other, () => click(other, "logCsv"))).toString("utf8");
  if (csv.charCodeAt(0) !== 0xfeff || csv.trim().split("\r\n").length !== more.length + 1)
    found.push("CSV: " + csv.slice(0, 80));
  if (/(^|,)"[=+@]/m.test(csv)) found.push("a formula in the CSV");
  await other.evaluate(() => document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close()));
  /* in the report only when it is asked for */
  await click(other, "repAdd");
  await other.waitForFunction(() => SPCReport().length === 1);
  const without = (await downloaded(other, () => click(other, "repSave"))).toString("utf8");
  await click(other, "repLog");
  const report = (await downloaded(other, () => click(other, "repSave"))).toString("utf8");
  if (without.includes("Nhật ký thay đổi") || !report.includes("Nhật ký thay đổi")) found.push("HTML report");
  if (!report.includes("&lt;b&gt;Khách đổi") || report.includes("<b>Khách")) found.push("tags in the report");
  const word = await downloaded(other, () => click(other, "docOut"));
  if (!word.includes("Nhật ký thay đổi")) found.push("Word");
  /* files of older versions have no log; a damaged one is refused */
  const change = (work) => {
    const content = JSON.parse(project);
    work(content);
    return JSON.stringify(content);
  };
  await give(change((content) => delete content.log));
  const old = await entries(other);
  if (old.length !== 1 || !old[0].startsWith("file||File bị đổi ngoài")) found.push("no log: " + old);
  for (const [name, work] of Object.entries({
    kind: (content) => (content.log[0].kind = "other"),
    time: (content) => (content.log[0].at = "yesterday"),
    text: (content) => (content.log[0].after = { html: 1 }),
    list: (content) => (content.log = {}),
  })) {
    await give(change(work));
    const said = await other.evaluate(() => toast.textContent);
    if (!/hỏng ở mục log/.test(said)) found.push(`${name}: ${said}`);
  }
  return found;
}

/* Y3: the start, and the ribbon without a mouse */
async function start(page) {
  const found = [];
  const active = () =>
    page.evaluate(() => {
      const element = document.activeElement;
      return element.id || element.dataset.go || element.dataset.ask || element.className;
    });
  const press = async (...keys) => {
    for (const key of keys) await page.keyboard.press(key);
    return active();
  };
  const trail = await page.evaluateHandle(() => {
    const seen = [
      `${document.activeElement.tagName} ${document.readyState} ${Math.round(performance.now())}`,
    ];
    for (const name of ["focusin", "focusout", "keydown", "resize"]) {
      window.addEventListener(
        name,
        ({ target, key = "" }) =>
          seen.push([name, target.id || target.className || "", key].join(" ").trim()),
        true,
      );
    }
    return seen;
  });
  const first = await press("Tab");
  if (first !== "skip") {
    found.push(`the first stop is ${first}, after ${(await trail.jsonValue()).join(", ")}`);
  }
  if ((await press("Enter")) !== "stage") found.push("the link does not lead to the chart");
  /* each question opens its chart and says what it needs */
  for (const type of ["gage", "imr", "capreport"]) {
    await page.click(`[data-ask="${type}"]`);
    await pause(page, 150);
    const state = await page.evaluate(() => [
      document.getElementById("type").value,
      document.querySelector('#startList [aria-pressed="true"]')?.dataset.ask,
      startNeeds.textContent.length > 20,
      document.activeElement.dataset.ask,
    ]);
    if (state.join() !== [type, type, true, type].join()) found.push("question: " + state);
  }
  await page.evaluate(() => SPCMenu.pick("home"));
  await page.focus("#ribbonTabs [aria-selected=true]");
  await page.focus('#ribbon [data-go="imr"]');
  const way = [];
  for (const key of ["ArrowRight", "ArrowLeft", "ArrowLeft", "ArrowRight", "End", "Home"])
    way.push(await press(key));
  if (way.join() !== "xbar,imr,launch,imr,launch,imr") found.push("arrows: " + way);
  /* one stop for each group */
  const stops = await page.evaluate(() =>
    [...document.querySelectorAll("#ribbon .rg")].map(
      (group) => [...group.querySelectorAll("button")].filter((button) => button.tabIndex === 0).length,
    ),
  );
  if (stops.some((count) => count !== 1)) found.push("stops: " + stops);
  await press("ArrowRight", "Tab", "Shift+Tab");
  if ((await active()) !== "xbar") found.push("the group forgets its place: " + (await active()));
  /* the way from the top to the questions was 42 stops long */
  await page.focus("#brand");
  let count = 1;
  while (count < 60 && !(await page.evaluate(() => !!document.activeElement.closest("#stage")))) {
    await page.keyboard.press("Tab");
    count++;
  }
  if (count > 25) found.push(`${count} stops to the chart`);
  /* headings without a gap, with and without data */
  const levels = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("h1,h2,h3,h4,h5")]
        .filter((heading) => heading.offsetParent && !heading.closest("dialog"))
        .map((heading) => Number(heading.tagName[1]))
        .filter((level, index, all) => level > (all[index - 1] || 0) + 1),
    );
  if ((await levels()).length) found.push("headings of the start");
  await page.evaluate(() => SPCApp.showExample("imr"));
  await pause(page, 600);
  if (await page.evaluate(() => !document.getElementById("startAsk").hidden))
    found.push("the questions stay with data");
  for (const tab of ["tabData", "tabSet", "tabLook"]) {
    await click(page, tab);
    await pause(page, 100);
    if ((await levels()).length) found.push("headings of " + tab);
  }
  return found;
}

/* U7: WCAG 1.4.12, letters, words and lines further apart */
async function wideText(page) {
  const found = [];
  await page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent =
      "* { letter-spacing: 0.12em !important; word-spacing: 0.16em !important; line-height: 1.5 !important }";
    document.head.append(style);
  });
  const cut = () =>
    page.evaluate(() => {
      const faults = [];
      for (const text of document.querySelectorAll("button span, button b, #ribbon .rc, h2, h3, .info")) {
        if (!text.offsetParent || text.closest("#sideTitle")) continue;
        const own = text.getBoundingClientRect();
        const box = (text.closest("button") || text.parentElement).getBoundingClientRect();
        if (own.right > box.right + 1 || own.left < box.left - 1 || own.bottom > box.bottom + 1)
          faults.push(text.textContent.trim().slice(0, 25));
      }
      return faults;
    });
  await pause(page, 300);
  const tabs = await page.evaluate(() => [ribbonTabs.scrollWidth, ribbonTabs.clientWidth]);
  if (tabs[0] > tabs[1] + 1) found.push("tabs cut off: " + tabs);
  const names = await page.evaluate(() =>
    SPCMenu.TABS.filter(([, , , groups]) => groups).map(([name]) => name),
  );
  found.push(...(await cut()));
  for (const name of names) {
    await page.evaluate((name) => SPCMenu.pick(name), name);
    await pause(page, 60);
    found.push(...(await cut()).map((text) => `${name}: ${text}`));
  }
  return found;
}

module.exports = { log, logInFiles, start, wideText };
