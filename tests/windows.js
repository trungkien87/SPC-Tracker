/* Scenarios of version 0.7.1, used by run.js: the app open in two windows, data deleted from the browser,
   recovery after an error of the chart library, files that are no tables, points out of limits without colour. */
const fs = require("fs");
const zlib = require("zlib");
const { pause } = require("./project.js");

const rows = (names, line, count = 30) =>
  [names.join(), ...Array.from({ length: count }, (_, index) => line(index).join())].join("\n");
const wave = (index) => (index === 11 ? 25 : 10 + Math.sin(index * 2.3)).toFixed(2);
const LOT = rows(["Lo", "Do"], (index) => ["L" + (index % 3), wave(index)]);
const load = async (page, name, text) => {
  await page.setInputFiles("#file", { name, mimeType: "text/csv", buffer: Buffer.from(text) });
  await pause(page, 450);
};
const open = async (page, type) => {
  await page.evaluate((type) => SPCApp.open(type), type);
  await pause(page, 150);
};
const setTitle = (page, text) =>
  page.evaluate((text) => {
    title.value = text;
    title.dispatchEvent(new Event("input", { bubbles: true }));
  }, text);
const save = async (page) => {
  await page.evaluate(() => saveChart.click());
  await pause(page, 150);
};
const isAsking = (page) => page.evaluate(() => document.getElementById("versionDlg").open);
const answer = async (page, id) => {
  await page.evaluate((id) => document.getElementById(id).click(), id);
  await pause(page, 250);
};
const savedTitles = (page) =>
  page.evaluate(() =>
    Object.entries(JSON.parse(localStorage.getItem("spc-saved") || '{"charts":{}}').charts)
      .map(([key, { inputs }]) => key.split("|")[0] + "=" + inputs.title)
      .sort()
      .join(),
  );

/* S9: two pages of one browser */
async function twoWindows(first, second) {
  const found = [];
  const expect = async (name, wanted) => {
    const now = await savedTitles(first);
    if (now !== wanted) found.push(`${name}: ${now}`);
  };
  for (const page of [first, second]) await load(page, "lot.csv", LOT);
  await open(first, "imr");
  await open(second, "box");
  await setTitle(first, "A1");
  await save(first);
  await setTitle(second, "B1");
  await save(second);
  await expect("another chart", "box=B1,imr=A1");

  /* the same chart without changes follows, with changes it asks */
  await open(second, "imr");
  if ((await second.inputValue("#title")) !== "A1") found.push("opened with an old version");
  await setTitle(first, "A2");
  await save(first);
  await pause(second, 300);
  if ((await second.inputValue("#title")) !== "A2") found.push("the other window did not follow");
  await setTitle(second, "B3");
  await pause(second, 150);
  await setTitle(first, "A3");
  await save(first);
  if ((await second.inputValue("#title")) !== "B3") found.push("typed text was replaced");
  await save(second);
  if (!(await isAsking(second))) found.push("does not ask which version to keep");
  await expect("not answered yet", "box=B1,imr=A3");
  await answer(second, "versionCancel");
  if (!(await second.evaluate(() => SPCSave.isDirty()))) found.push("cancelled, but counts as saved");
  await save(second);
  await answer(second, "versionThis");
  await expect("replaced", "box=B1,imr=B3");
  await setTitle(first, "A4");
  await pause(first, 100);
  await setTitle(second, "B4");
  await save(second);
  await save(first);
  await answer(first, "versionOther");
  await expect("kept the other", "box=B1,imr=B4");
  if ((await first.inputValue("#title")) !== "B4") found.push("the kept version is not shown");
  if (await first.evaluate(() => SPCSave.isDirty())) found.push("the kept version counts as changed");
  return found;
}

/* S10: nothing of the user stays in the browser, what is open stays open */
async function forget(page) {
  const found = [];
  await load(page, "lot.csv", LOT);
  await open(page, "imr");
  await setTitle(page, "Secret");
  /* the browser keeps 200 charts: dropping the oldest one is told */
  await page.evaluate(() => {
    const charts = Array.from({ length: 200 }, (_, at) => ["box|" + at, { at, inputs: {}, edits: {} }]);
    localStorage.setItem("spc-saved", JSON.stringify({ charts: Object.fromEntries(charts), tables: {} }));
  });
  await save(page);
  if (!/tối đa 200 đồ thị/.test(await page.evaluate(() => toast.textContent)))
    found.push("dropped in silence");
  if ((await savedTitles(page)).split(",").length !== 200) found.push("more than 200 charts kept");
  await page.evaluate(() => {
    localStorage.setItem("spc-tracker-project", '{"part":"Secret"}');
    localStorage.setItem("other-program", "1");
    return SPCProjectFile.flush();
  });
  await page.evaluate(() => {
    SPCFilePage.open();
    clearStored.click();
  });
  if (!(await savedTitles(page)).includes("Secret")) found.push("deleted without asking");
  await page.evaluate(() => document.getElementById("clearYes").click());
  await pause(page, 500);
  const kept = await page.evaluate(async () => {
    const database = await new Promise((done) => {
      const request = indexedDB.open("spc-tracker-drafts");
      request.onsuccess = () => done(request.result);
    });
    const counts = await Promise.all(
      [...database.objectStoreNames].map(
        (name) =>
          new Promise((done) => {
            const request = database.transaction(name).objectStore(name).count();
            request.onsuccess = () => done(request.result);
          }),
      ),
    );
    database.close();
    return {
      secret: JSON.stringify(localStorage).includes("Secret"),
      other: localStorage.getItem("other-program"),
      drafts: counts.join(),
      title: title.value,
      data: SPCApp.hasData(),
    };
  });
  if (kept.secret) found.push("saved text is still there");
  if (/[1-9]/.test(kept.drafts)) found.push("drafts are still there: " + kept.drafts);
  if (kept.other !== "1") found.push("data of another program was deleted");
  if (kept.title !== "Secret" || !kept.data) found.push("the open work was lost");
  return found;
}

/* I7: an error inside the chart library must not stay for the next charts */
async function recovery(page) {
  const found = [];
  await load(
    page,
    "odd.csv",
    rows(["N", "M", "__proto__", "V"], (index) => ["AB"[index % 2], "CD"[index % 2], wave(index), index]),
  );
  for (const type of ["violin", "raincloud"]) {
    await open(page, type);
    if (!(await page.evaluate(() => chart.data?.length > 0 && !!chart._fullLayout))) found.push(type);
  }
  await open(page, "imr");
  await page.evaluate(() => {
    y.value = "2";
    y.onchange();
  });
  await pause(page, 200);
  /* half a chart, as an error leaves it */
  await page.evaluate(() => {
    chart._fullLayout = { _subplots: { xaxis: 1 } };
    chart._fullData = [{}];
    SPCApp.draw();
  });
  await pause(page, 400);
  if (!(await page.evaluate(() => !!chart.querySelector(".scatterlayer .point"))))
    found.push("not drawn again");
  await page.evaluate(() => Plotly.relayout("chart", { "xaxis.range": [2, 9] }));
  await pause(page, 300);
  if (await page.evaluate(() => document.querySelector("#viewBar button:nth-child(5)").disabled))
    found.push("the chart no longer answers to zoom");
  return found;
}

/* F14: what is no table is refused and the old data stay */
async function notTables(page) {
  const found = [];
  const noise = Buffer.from(
    Array.from({ length: 5000 }, (_, index) => (index * 7919 + (index >> 3) * 31) % 256),
  );
  await load(page, "lot.csv", LOT);
  for (const name of ["a.csv", "a.xlsx", "a.xls", "a.txt"]) {
    await page.setInputFiles("#file", { name, mimeType: "application/octet-stream", buffer: noise });
    await pause(page, 400);
    const text = await page.textContent("#dataInfo");
    if (!/không phải bảng số liệu/.test(text)) found.push(`${name}: ${text.slice(0, 60)}`);
    if ((await page.evaluate(() => SPCApp.table().length)) !== 31) found.push(name + " replaced the data");
  }
  /* real files that look unusual: UTF-16, and text that an old system calls .xls */
  const unusual = [
    ["utf16.csv", Buffer.concat([Buffer.from([255, 254]), Buffer.from(LOT, "utf16le")])],
    ["text.xls", Buffer.from(LOT.replaceAll(",", "\t"))],
  ];
  for (const [name, buffer] of unusual) {
    await page.setInputFiles("#file", { name, mimeType: "application/octet-stream", buffer });
    await pause(page, 500);
    if (!(await page.textContent("#dataInfo")).startsWith(name)) found.push(name + " was refused");
  }
  return found;
}

/* text of one file in a zip archive */
function unzip(buffer, wanted) {
  for (let at = 0; buffer.readUInt32LE(at) === 0x04034b50;) {
    const [method, size, nameLength, extra] = [
      buffer.readUInt16LE(at + 8),
      buffer.readUInt32LE(at + 18),
      buffer.readUInt16LE(at + 26),
      buffer.readUInt16LE(at + 28),
    ];
    const start = at + 30 + nameLength + extra;
    const name = buffer.toString("utf8", at + 30, at + 30 + nameLength);
    const content = buffer.subarray(start, start + size);
    if (name === wanted) return (method ? zlib.inflateRawSync(content) : content).toString("utf8");
    at = start + size;
  }
  return "";
}
/* Y3, R: points out of limits are told by shape and in words, on the screen and in the files */
async function alarms(page) {
  const found = [];
  await load(page, "lot.csv", LOT);
  await page.evaluate(() => {
    SPCApp.open("imr");
    y.value = "1";
    y.onchange();
  });
  await pause(page, 250);
  const shown = await page.evaluate(() => ({
    symbols: chart._fullData[0].marker.symbol,
    opacity: chart._fullData[0].marker.opacity,
    label: document.querySelector(".plot").getAttribute("aria-label"),
  }));
  if (shown.symbols[11] !== "diamond" || shown.symbols[3] !== "circle") found.push("same shape");
  if (shown.opacity !== 1) found.push("points are faded");
  if (!/Điểm ngoài giới hạn hoặc có tín hiệu: 12/.test(shown.label)) found.push("label " + shown.label);
  await page.evaluate(() => repAdd.click());
  await page.waitForFunction(() => SPCReport().length === 1);
  const fileOf = async (id) => {
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.evaluate((id) => document.getElementById(id).click(), id),
    ]);
    return fs.readFileSync(await file.path());
  };
  const html = (await fileOf("repSave")).toString();
  if (!/<meta http-equiv="Content-Security-Policy" content="default-src 'none'/.test(html))
    found.push("no policy");
  if (!/<img[^>]* alt="[^"]*tín hiệu: 12/.test(html)) found.push("image without words in HTML");
  if (!/descr="[^"]*tín hiệu: 12/.test(unzip(await fileOf("docOut"), "word/document.xml")))
    found.push("image without words in Word");
  if (!/descr="[^"]*tín hiệu: 12/.test(unzip(await fileOf("pptOut"), "ppt/slides/slide1.xml")))
    found.push("image without words in PowerPoint");
  return found;
}
/* T: signs of comparison are written as they are, tags of the user are not */
async function signs(page) {
  const found = [];
  const texts = await page.evaluate(async () => {
    const shown = {};
    for (const type of ["grrsheet", "gaugestable"]) {
      SPCApp.open(type);
      SPCApp.showExample(type);
      await new Promise((done) => setTimeout(done, 200));
      shown[type] = [...chart.querySelectorAll("text")].map((item) => item.textContent).join("|");
    }
    return shown;
  });
  for (const [type, text] of Object.entries(texts)) {
    if (/[‹›]/.test(text)) found.push(type + ": " + text.match(/.{10}[‹›].{5}/)?.[0]);
  }
  if (!/p > 0\.05/.test(texts.grrsheet)) found.push("no p > 0.05");
  const safe = await page.evaluate(() =>
    ["p < 0.05", "a < b > c", "<b>x</b>", "<img src=x onerror=1>", "x<5 <!-- ", "< 3 và > 5"].map(
      ChartContext.safe,
    ),
  );
  const wanted = ["p < 0.05", "a ‹ b › c", "‹b>x‹/b>", "‹img src=x onerror=1>", "x<5 ‹!-- ", "‹ 3 và › 5"];
  if (safe.join("|") !== wanted.join("|")) found.push(safe.join("|"));
  return found;
}

module.exports = { twoWindows, forget, recovery, notTables, alarms, signs };
