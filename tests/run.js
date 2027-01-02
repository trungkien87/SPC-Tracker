/* Automatic checks; IDs match docs/TEST-CHECKLIST.md. Usage:
   node tests/run.js <file.html> [--baseline | --options-baseline] */
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  { AsyncLocalStorage } = require("async_hooks");
const FILE = "file://" + path.resolve(process.argv[2]),
  // calculations are compared on example data that never changes, so new examples cannot hide a wrong formula
  FIXED = path.join(__dirname, ".tmp/fixed-data.html"),
  BASE = path.join(__dirname, "baseline.json"),
  MAKE = process.argv.includes("--baseline"),
  OPTIONS = path.join(__dirname, "options-baseline.json"),
  // rewrites options-baseline.json with the answers of this build; A1 and A2 are still compared
  MAKE_OPTIONS = process.argv.includes("--options-baseline");
const list = [];
const check = (id, name, pass, note = "") => {
  list.push({ id, name, pass: !!pass, note: String(note).slice(0, 400) });
};
const norm = (text) =>
  text
    .replace(/số liệu/g, "dữ liệu")
    .replace(/Số liệu/g, "Dữ liệu")
    .replace("Năng lực theo mức sigma (3σ–6σ), chọn phân bố", "Năng lực theo mức sigma")
    /* until 0.7.0 signs of comparison were written as quotation marks: p ‹ 0.001 */
    .replace(/‹/g, "<")
    .replace(/›/g, ">")
    .replace("Xem Cp/Cpk ở mục Phân bố.", "Xem Cp/Cpk ở tab Năng lực."); // declare intended wording changes here
const CSV = {
  name: "do.csv",
  mimeType: "text/csv",
  buffer: Buffer.from(
    "STT,Do\n" +
      [...Array(40)].map((_, index) => `${index + 1},${(10 + Math.sin(index) * 0.1).toFixed(4)}`).join("\n"),
  ),
};
const FIELDS = ["stats", "notes", "title", "data", "py", "src"];
const hash = (value) => require("crypto").createHash("sha1").update(value).digest("hex").slice(0, 16);
require("child_process").execFileSync(process.execPath, [
  path.join(__dirname, "../scripts/build.js"),
  FIXED,
  "--data",
  path.join(__dirname, "fixtures/data"),
]);
// file names with Vietnamese letters need a UTF-8 system
const ENV = { ...process.env, LC_ALL: "C.UTF-8" };
const pageErrors = [],
  net = [];
(async () => {
  // pages of one browser share one process for drawing: a heavy page then stops the frames of the others, and
  // a click that waits for a frame runs out of time. So each scenario has its own browser, closed at its end.
  const scenario = new AsyncLocalStorage();
  const openPage = async (width = 1440, height = 900, settings = {}) => {
    const browserContext = await scenario.getStore().newContext({
      viewport: { width, height },
      hasTouch: !!settings.touch,
      bypassCSP: !!settings.bypassCSP,
      acceptDownloads: true,
    });
    const page = await browserContext.newPage();
    page.setDefaultTimeout(12000);
    page.on("pageerror", (item) => pageErrors.push(item.message));
    page.on("console", (item) => item.type() == "error" && pageErrors.push(item.text()));
    page.on("request", (item) => /^http/.test(item.url()) && net.push(item.url()));
    // a fixed clock does not reach the background worker, and some sheets print the date
    if (!settings.realTime) {
      await page.clock.setFixedTime(new Date(settings.time || "2026-12-31T10:00:00"));
    }
    await page.addInitScript(() => {
      // what a figure says, without how it looks: sizes, fonts and single colours are left out. A list of
      // colours marks points, so it is kept as "first colour, second colour…".
      const LOOK =
        /^(font|textfont|insidetextfont|outsidetextfont|tickfont|titlefont|hoverlabel|size|width|height|dash|opacity|family|symbol|fillcolor|linecolor|bgcolor|bordercolor|colorscale|textposition|columnwidth|pad|align|lighting|cliponaxis|meta|sizeref)$/;
      window.plainFigure = (value, key = "") => {
        if (/colors?$/i.test(key)) {
          const seen = [];
          const rank = (item) =>
            Array.isArray(item)
              ? item.map(rank)
              : typeof item === "number"
                ? item
                : (seen.includes(item) || seen.push(item), seen.indexOf(item));
          return Array.isArray(value) ? rank(value) : 0;
        }
        if (Array.isArray(value)) return value.map((item) => window.plainFigure(item));
        if (value && typeof value === "object" && !ArrayBuffer.isView(value))
          return Object.fromEntries(
            Object.entries(value)
              .filter(([name]) => !LOOK.test(name))
              .map(([name, item]) => [name, window.plainFigure(item, name)])
              .filter(([, item]) => item !== 0 && JSON.stringify(item) !== "{}")
              .sort(([first], [second]) => (first < second ? -1 : 1)),
          );
        return value;
      };
    });
    await page.addInitScript(() => {
      // the context menu stays short and offers only what the chart supports
      window.menuFaults = (element) => {
        if (!SPCChartTools.hasChart()) return [];
        const [title, items] = SPCChartTools.commandsFor({ kind: "background" });
        const real = items.filter((item) => item !== "-");
        const offers = (pattern) => real.some((item) => pattern.test(item.text));
        return [
          !title && "no title",
          real.length > 12 && "too many",
          real.some((item) => item.text.length > 28) && "too long",
          element.layout.meta === "report" && offers(/^(Trục|Thêm)$/) && "axes on a sheet",
          element._fullLayout.scene && offers(/^Thêm$/) && "lines in 3D",
        ].filter(Boolean);
      };
      // colours a chart may use; continuous colour scales are free
      const TOKENS =
        "1C1C1C 404040 545454 666666 8F8F8F CFCFCF E6E6E6 F5F5F5 FFFFFF FFF 2F6CB6 129ECB 464B7E AC6D9A 54954F 12687A A0745C 796640 9AC8EC C2E6FF E6F5FF CF272D A84100 15803D FFC3BD FFE270 B7F3C2 FFF2F0 FFFDEB F0FBF3 8CCBFF 5CB0FF 2789F2 0067E6 0050BF 003B99 002873".split(
          " ",
        );
      window.lookFaults = (element) => {
        const faults = [];
        if (!element._fullLayout || !element.data?.length) return faults;
        const families = new Set();
        for (const text of element.querySelectorAll(".main-svg text")) {
          // Plotly keeps an invisible "Click to enter…" label where a title is missing
          if (!text.textContent.trim() || !text.style.fontSize || text.style.opacity === "0") continue;
          if (text.closest(".modebar") || /^Click to enter/.test(text.textContent)) continue;
          const style = text.style;
          families.add(style.fontFamily);
          if (parseFloat(style.fontSize) < 11.9) faults.push("small text: " + text.textContent.slice(0, 20));
        }
        if (families.size > 1) faults.push("fonts: " + [...families]);
        const walk = (value, key = "") => {
          if (/scale$/i.test(key) || !value || ArrayBuffer.isView(value)) return;
          if (Array.isArray(value) && /^[xyz]$|text|hover|customdata/.test(key)) return;
          if (typeof value === "string") {
            if (/^#[0-9a-f]{3,6}$/i.test(value) && !TOKENS.includes(value.slice(1).toUpperCase()))
              faults.push("colour " + value);
          } else if (typeof value === "object")
            Object.entries(value).forEach(([name, item]) => walk(item, name));
        };
        walk([element.data, element.layout]);
        for (const shape of element.layout.shapes || [])
          if (shape.type === "line" && /^#CF272D$/i.test(shape.line?.color || "") && shape.line.dash)
            if (/dash/.test(shape.line.dash)) faults.push("red limit line");
        // a label must not be struck through by the frame of the plot
        const frames = Object.values(element._fullLayout._plots || {}).flatMap(({ id, xaxis }) => {
          const area = element.querySelector(`.draglayer .${id} .nsewdrag`)?.getBoundingClientRect();
          // only the edges that are drawn: the axis line, and its mirror on the other side
          const edges = area && xaxis.showline ? [area.bottom, ...(xaxis.mirror ? [area.top] : [])] : [];
          return edges.length ? [{ left: area.left, right: area.right, edges }] : [];
        });
        for (const text of element.querySelectorAll(".annotation text")) {
          const box = text.getBoundingClientRect();
          const crossed = frames.some(
            (frame) =>
              box.right > frame.left &&
              box.left < frame.right &&
              frame.edges.some((edge) => box.top + 3 < edge && box.bottom - 3 > edge),
          );
          if (crossed) faults.push("label on the frame: " + text.textContent.slice(0, 20));
        }
        return [...new Set(faults)];
      };
    });
    await page.goto(settings.file || FILE);
    await page.waitForTimeout(400);
    return page;
  };
  // ONLY=G node tests/run.js … runs one group while working on it; the closing checks then have no meaning
  const suite = async (value, callback) => {
    if (process.env.ONLY && !value.startsWith(process.env.ONLY)) return;
    const started = Date.now();
    const browser = await chromium.launch({ env: ENV });
    try {
      await scenario.run(browser, callback);
      if (process.env.TIME) console.log(value, Math.round((Date.now() - started) / 1000) + " s");
    } catch (error) {
      check(
        value,
        "Scenario stopped before the end",
        false,
        error.message.split("\n").slice(0, 14).join(" "),
      );
    } finally {
      await browser.close();
    }
  };
  const see = (page, value) =>
    page.evaluate((value) => {
      SPCApp.open(value);
      document.querySelector("#sampleBar button.see")?.click();
    }, value);
  // ---- A: calculations, split into parallel runs
  const base = !MAKE && fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE)) : {},
    out = {},
    helpBad = [],
    styled = [],
    styleBad = [];
  const PARTS = 6;
  const calc = async (value) => {
    const page = await openPage(1440, 900, { file: "file://" + FIXED });
    const ids = (
      await page.evaluate(() => [...document.querySelectorAll("#type option")].map((item) => item.value))
    ).filter((_, index) => index % PARTS == value);
    for (const id of ids) {
      await see(page, id);
      await page.waitForTimeout(60);
      out[id] = await page.evaluate(() => {
        const chartElement = document.getElementById("chart");
        return {
          stats: document.getElementById("stats").textContent,
          n: chartElement.data ? chartElement.data.length : 0,
          notes: [...(chartElement.layout?.annotations || [])]
            .map((item) => item.text)
            .join("|")
            .replace(/<[^>]*>/g, ""),
          title: SPCEditor.sourceTitle() || "", // the text before it is put into the words of the screen: see N2
          ov: document.documentElement.scrollWidth - innerWidth,
          data: JSON.stringify(
            window.plainFigure([chartElement.data || [], chartElement.layout?.shapes || []]),
          ),
          src: document.getElementById("sources").textContent,
          look: window.lookFaults(chartElement),
          menu: window.menuFaults(chartElement),
          dirty: SPCSave.isDirty(),
        };
      });
      await page.evaluate(() => {
        code.textContent = "";
        document.getElementById("py").click();
      });
      out[id].py = await page.evaluate(() => code.textContent);
      if (id.startsWith("comet")) out[id].data = "animated"; // moves while it is being read
      for (const item of ["data", "py", "src"]) out[id][item] = hash(norm(out[id][item]));
      if (!MAKE) {
        const result = await page.evaluate(() => {
          SPCUI.help("chart");
          const textCount = helpText.textContent.length,
            lisCount = helpText.querySelectorAll("ul li").length;
          helpDlg.close();
          return [textCount, lisCount];
        });
        if (result[0] < 120) helpBad.push(id);
        // W5: the same look on this chart as well: it must draw, and no result may change
        const fault = await page.evaluate(async () => {
          const before = document.querySelector("#stats").textContent;
          const count = (chart.data || []).length;
          SPCEditor.load({
            series: {
              all: { width: 3, size: 8, edge: "#1c1c1c", fill: "#54954f", opacity: 80, dash: "dash" },
            },
            layout: {
              "@chart.font": "serif",
              "@chart.palette": "safe",
              "@title.textFace": "both",
              "@x.tickSize": 14,
              "@x.step": 1,
              "@y.digits": 2,
              "@y.gridWidth": 2,
              "@legend.size": 15,
              "@limits.width": 3,
              "@center.color": "#54954f",
            },
          });
          try {
            SPCApp.draw();
            await new Promise((done) => setTimeout(done, 20));
            const same = document.querySelector("#stats").textContent === before;
            return same && (chart.data || []).length === count ? "" : "changed";
          } catch (error) {
            return error.message;
          } finally {
            SPCEditor.clear();
          }
        });
        styled.push(id);
        if (fault) styleBad.push(id + ": " + fault);
      }
    }
    await page.context().close();
  };
  if (MAKE) {
    const browser = await chromium.launch({ env: ENV });
    await scenario.run(browser, () => Promise.all(Array.from({ length: PARTS }, (_, part) => calc(part))));
    await browser.close();
    for (const key in out) {
      delete out[key].ov;
      delete out[key].look;
      delete out[key].menu;
      delete out[key].dirty;
      for (const item of ["stats", "notes", "title"]) out[key][item] = norm(out[key][item]);
    }
    fs.writeFileSync(BASE, JSON.stringify(Object.fromEntries(Object.entries(out).sort()), null, 1) + "\n");
    console.log("baseline", Object.keys(out).length);
    return;
  }
  // ---- O: every other value of every input, other data, and several inputs at once (tests/options.js)
  const visit = require("./options.js");
  const MIXES = require("./option-mixes.json");
  const answered = {};
  const broken = [];
  const short = ([stats, figure]) => hash(norm(stats)).slice(0, 8) + hash(norm(figure)).slice(0, 8);
  const keep = (type, name, answer) => {
    if (answer[2]) broken.push(`${type} ${name}: ${answer[2]}`);
    (answered[type] ||= {})[name] = short(answer);
    if (/Không vẽ được với các cột này|\bNaN\b|undefined|Infinity/.test(answer[0])) {
      broken.push(`${type} ${name}: ${answer[0].slice(0, 80)}`);
    }
  };
  let waiting = null;
  const options = () =>
    suite("O", async () => {
      const page = await openPage(1366, 768, { file: "file://" + FIXED });
      // function plots and surfaces have inputs for the look only; A2 covers them
      // in both languages at once: the numbers in the English and in the Vietnamese texts are calculated apart
      await page.evaluate(() => document.querySelector("[data-lang=both]").click());
      await page.waitForTimeout(300);
      waiting ||= await page.evaluate(() =>
        [...document.querySelectorAll("#type option")]
          .map((option) => option.value)
          .filter((id) => id === "func" || SPCMenu.place[id][0][0] !== "plots"),
      );
      // the slowest first, so that all workers end together
      waiting.sort((first) => (/linesim|runtest|procreport|anova1/.test(first) ? 1 : -1));
      while (waiting.length) {
        const type = waiting.pop();
        const answers = await page.evaluate(
          `(${visit})(${JSON.stringify(type)}, false, ${JSON.stringify(MIXES[type])})`,
        );
        for (const [name, answer] of Object.entries(answers)) keep(type, name, answer);
      }
      await page.context().close();
    });
  const known = async () => {
    await suite("A3", async () => {
      const page = await openPage();
      await page.setInputFiles("#file", CSV);
      await page.waitForTimeout(500);
      await page.click("#ribbon [data-go=imr]");
      await page.waitForTimeout(400);
      const parts = CSV.buffer
          .toString()
          .split("\n")
          .slice(1)
          .map((text) => +text.split(",")[1]),
        ratio = parts.reduce((total, part) => total + part) / parts.length,
        magnitudes = parts.slice(1).map((value, index) => Math.abs(value - parts[index])),
        ratio2 = magnitudes.reduce((total, magnitude) => total + magnitude) / magnitudes.length;
      const result = await page.evaluate(() => chart.layout.shapes.map((shape) => shape.y0));
      const near = (value) => result.some((amount) => Math.abs(amount - value) < 1e-3 * Math.abs(value || 1));
      check(
        "A3",
        "I-MR matches an independent calculation (x̄ ± 3·MR̄/1.128; UCL MR = 3.267·MR̄)",
        near(ratio) &&
          near(ratio + (3 * ratio2) / 1.128) &&
          near(ratio - (3 * ratio2) / 1.128) &&
          near(3.267 * ratio2),
        `UCL ${(ratio + (3 * ratio2) / 1.128).toFixed(5)}`,
      );
      await page.evaluate(() => SPCApp.open("hist"));
      await page.fill("#lsl", "9.7");
      await page.fill("#usl", "10.4");
      await page.waitForTimeout(400);
      const ratio3 = ratio2 / 1.128,
        cpk = Math.min(ratio - 9.7, 10.4 - ratio) / (3 * ratio3),
        text = await page.textContent("#stats");
      const mapped = [...text.matchAll(/\d+[.,]\d+/g)].map((item) => +item[0].replace(",", "."));
      check(
        "A4",
        "Cpk matches an independent calculation",
        mapped.some((value) => Math.abs(value - cpk) < 2e-3),
        cpk.toFixed(4),
      );
    });
  };
  // the second layer of the export menu that holds a command
  const openLayer = async (page, command) => {
    const layer = await page.evaluate(
      (command) => document.querySelector(command).closest(".popSub")?.id,
      command,
    );
    if (layer) await page.click(`[aria-controls=${layer}]`);
  };
  // ---- B, D, F
  const work = () =>
    suite("B", async () => {
      const page = await openPage();
      await page.setInputFiles("#file", CSV);
      await page.waitForFunction(() => SPCApp.hasData());
      await page.waitForTimeout(300);
      check(
        "B1",
        "Open CSV: chart drawn, input folded, Setup tab shown",
        (await page.isVisible("#pSet")) &&
          /40/.test(await page.textContent("#dataInfo")) &&
          (await page.evaluate(() => dataInput.hidden)),
      );
      await page.click("#tabData");
      await page.click("#prep > summary");
      await page.fill("#calcName", "x2");
      await page.fill("#calcExpr", "c2*2");
      await page.click("#calcAdd");
      await page.waitForTimeout(300);
      check("B5", "Add a column by formula", (await page.evaluate(() => SPCApp.table()[1][2])) === 20);
      await page.selectOption("#fCol", { index: 0 });
      await page.selectOption("#fOp", { index: 0 });
      await page.fill("#fVal", "20");
      await page.dispatchEvent("#fVal", "change");
      await page.waitForTimeout(400);
      check(
        "B6",
        "Filter data",
        /20\/40/.test(await page.textContent("#prepInfo")),
        await page.textContent("#prepInfo"),
      );
      await page.fill("#fVal", "");
      await page.dispatchEvent("#fVal", "change");
      await page.waitForTimeout(300);
      await page.click("#ribbon [data-go=imr]");
      await page.waitForTimeout(500);
      await page.click("#tabSet");
      await page.fill("#base", "20");
      await page.waitForTimeout(300);
      check(
        "D1",
        "Settings apply at once (limits from the first 20 points)",
        /20 điểm đầu/.test(await page.textContent("#stats")),
      );
      check(
        "D2",
        "Order of settings: columns → limits → rules",
        await page.evaluate(() => {
          const topOf = (value) => document.getElementById(value).getBoundingClientRect().top;
          return topOf("yWrap") < topOf("specWrap") && topOf("specWrap") < topOf("rulesWrap");
        }),
      );
      await page.click("#tabLook");
      await page.selectOption("#fmtPart", "title");
      await page.fill("#title", "ABC");
      await page.waitForTimeout(300);
      await page.click("#ribbonTabs [data-tab=chart]");
      await page.click("#ribbon [data-command=grid]");
      await page.waitForTimeout(300);
      check(
        "D3",
        "Change title and grid",
        await page.evaluate(
          () =>
            document.querySelector(".gtitle").textContent === "ABC" && chart.layout.xaxis.showgrid === false,
        ),
      );
      const result = await page.evaluate(() => chart.layout.shapes.map((shape) => shape.line.color).join());
      check("D4", "UCL/LCL/CL use a neutral colour", !/cf272d|red/i.test(result), result);
      const download = async (menu, value) => {
        await page.click(`[aria-controls=${menu}]`);
        await openLayer(page, value);
        const [item] = await Promise.all([page.waitForEvent("download"), page.click(value)]);
        return { n: item.suggestedFilename(), b: fs.readFileSync(await item.path()) };
      };
      await page.click("[aria-controls=repMenu]");
      await page.click("#repAdd");
      await page.waitForFunction(() => repCount.textContent === "1");
      await page.evaluate(() => SPCApp.open("hist"));
      await page.click("#saveDrop");
      await page.waitForTimeout(400);
      await page.click("[aria-controls=repMenu]");
      await page.click("#repAdd");
      await page.waitForFunction(() => repCount.textContent === "2");
      await page.click("[aria-controls=repMenu]");
      await page.click("#repList");
      const reportTitles = () =>
        page.evaluate(() =>
          [...document.querySelectorAll("#repItems li div")].map((item) => item.firstChild.textContent),
        );
      const reportTitlesResult = await reportTitles();
      await page.click("#repItems li:nth-child(1) button:nth-of-type(2)");
      const reportTitlesResult2 = await reportTitles();
      check(
        "F1",
        "Report: add, reorder",
        reportTitlesResult.length === 2 && reportTitlesResult[0] === reportTitlesResult2[1],
        reportTitlesResult.join(" | "),
      );
      await page.click("#repItems li:nth-child(1) button:nth-of-type(3)");
      check(
        "F2",
        "Report: remove one item",
        (await reportTitles()).length === 1 && (await page.textContent("#repCount")) === "1",
      );
      await page.keyboard.press("Escape");
      const saved = await download("repMenu", "#repSave");
      check(
        "F3",
        "Download HTML report with images and tables",
        /<img[^>]+data:image\/png/.test(saved.b.toString()) && /<table/.test(saved.b.toString()),
        saved.b.length + " byte",
      );
      const png = await download("outMenu", "#png");
      check(
        "F4",
        "Export PNG at the right size",
        png.b.readUInt32BE(0) === 0x89504e47,
        png.b.readUInt32BE(16) + "×" + png.b.readUInt32BE(20) + " px",
      );
      const svg = await download("outMenu", "#svg");
      check("F5", "Export SVG", /<svg/.test(svg.b.toString()));
      for (const [part, part2, part3] of [
        ["F6", "#xlsOut", "xl/workbook.xml"],
        ["F7", "#docOut", "word/document.xml"],
        ["F8", "#pptOut", "ppt/presentation.xml"],
      ]) {
        const saved2 = await download("outMenu", part2);
        check(
          part,
          "Export " + saved2.n + " with a valid file structure",
          saved2.b.slice(0, 2).toString() === "PK" && saved2.b.includes(part3) && saved2.b.includes(".png"),
          saved2.b.length + " byte",
        );
      }
      await page.click("[aria-controls=outMenu]");
      await openLayer(page, "#py");
      await page.click("#py");
      await page.waitForTimeout(200);
      check("F9", "Python code is shown", /matplotlib/.test(await page.textContent("#code")));
      await page.click("[aria-controls=repMenu]");
      await page.click("#repClear");
      check("F10", "Clear the whole report", (await page.textContent("#repCount")) === "");
      // E: languages
      for (const [value, part] of [
        ["en", "I-MR control chart"],
        ["both", "I-MR"],
        ["vi", "Biểu đồ kiểm soát I-MR"],
      ]) {
        await page.click("[aria-controls=langMenu]");
        await page.click(`[data-lang=${value}]`);
        await page.click("#ribbonTabs [data-tab=home]");
        await page.click("#ribbon [data-go=imr]");
        await page.waitForTimeout(300);
        const text = await page.textContent("#stageTitle");
        const result = await page.evaluate(() =>
          [...document.querySelectorAll("header.app,.rtop,#ribbon,.side,.bar")]
            .map((item) => item.innerText)
            .join(" "),
        );
        check(
          "E1-" + value,
          "Language " + value + " applies to menu, panels and title",
          text.includes(part) &&
            (value !== "en" ||
              !/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(
                result.replace(/Tiếng Việt|Song ngữ/g, ""),
              )),
          value === "en"
            ? (result.match(/\S*[đạảấầậắặẹẻếềểệịọốồộớờợụủứừữự]\S*/gi) || []).slice(0, 8).join(" ")
            : text,
        );
      }
      for (const item of ["en", "both"]) {
        await page.click("[aria-controls=langMenu]");
        await page.click(`[data-lang=${item}]`);
        await page.setViewportSize({ width: 1366, height: 768 });
        await page.waitForTimeout(200);
        const result = await page.evaluate(() =>
          SPCMenu.TABS.map((row) => {
            SPCMenu.pick(row[0]);
            return [row[0], ribbon.scrollWidth - ribbon.clientWidth];
          })
            .filter((row) => row[1] > 1)
            .concat(
              ribbonTabs.scrollWidth - ribbonTabs.clientWidth > 1
                ? [["tab row", ribbonTabs.scrollWidth - ribbonTabs.clientWidth]]
                : [],
            ),
        );
        check(
          "E3-" + item,
          "Menu is not cut off at 1366 px, language " + item,
          !result.length,
          result.join(" "),
        );
      }
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.click("[aria-controls=langMenu]");
      await page.click("[data-lang=en]");
      await page.reload();
      await page.waitForTimeout(400);
      check("E2", "Language is remembered after reopening", (await page.textContent("#langNow")) === "EN");
      await page.context().close();
    });
  const data = () =>
    suite("B", async () => {
      let page = await openPage();
      const result2 = await page.evaluate(() => {
        const bookNewResult = XLSX.utils.book_new();
        for (const item of ["A", "B"])
          XLSX.utils.book_append_sheet(
            bookNewResult,
            XLSX.utils.aoa_to_sheet([
              ["i", item],
              [1, 2.5],
              [2, 3.5],
              [3, 2.75],
              [4, 3],
            ]),
            item,
          );
        return XLSX.write(bookNewResult, { type: "base64", bookType: "xlsx" });
      });
      await page.setInputFiles("#file", {
        name: "m.xlsx",
        mimeType: "application/octet-stream",
        buffer: Buffer.from(result2, "base64"),
      });
      await page.waitForTimeout(700);
      const isVisibleResult = await page.isVisible("#sheet");
      await page.selectOption("#sheet", { index: 1 });
      await page.waitForTimeout(400);
      check(
        "B2",
        "Excel with several sheets: a sheet can be chosen",
        isVisibleResult && /B/.test(await page.evaluate(() => chart.layout.title.text)),
      );
      await page.context().close();
      page = await openPage();
      await page.evaluate(() => {
        const paste2 = paste,
          text = "x\ty\n1\t2\n2\t3\n3\t5";
        paste2.focus();
        const dataTransfer = new DataTransfer();
        dataTransfer.setData("text/plain", text);
        paste2.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dataTransfer, bubbles: true }));
        paste2.value = text;
        paste2.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await page.waitForTimeout(700);
      check("B3", "Paste a table from Excel", await page.evaluate(() => chart.data?.[0]?.y?.length === 3));
      await page.click("#tabData");
      await page.setInputFiles("#file2", []).catch(() => {});
      await page
        .setInputFiles("#file", {
          name: "a.csv",
          mimeType: "text/csv",
          buffer: Buffer.from("STT;Do\n1;10.123\n2;10.456\n3;11.789\n4;12.001"),
        })
        .catch(async () => {
          await page.click("#dataEdit");
          await page.setInputFiles("#file", {
            name: "a.csv",
            mimeType: "text/csv",
            buffer: Buffer.from("STT;Do\n1;10.123\n2;10.456\n3;11.789\n4;12.001"),
          });
        });
      await page.waitForTimeout(700);
      const result = await page.evaluate(() => [!pData.hidden, dataOpt.open]);
      await page.selectOption("#decimal", "dot");
      await page.waitForTimeout(400);
      check(
        "B4",
        "Ambiguous decimal mark: ask, then draw once chosen",
        result[0] && result[1] && (await page.evaluate(() => Math.abs(+chart.data[0].y[0] - 10.123) < 1e-9)),
        result,
      );
      await page.context().close();
    });
  // ---- C, G
  const menu = () =>
    suite("C", async () => {
      const page = await openPage();
      const result = await page.evaluate(() => {
        const validFlattened = SPCMenu.TABS.slice(1)
            .flatMap((row) => row[3].flatMap((row) => [...row[2].map((row) => row[0]), ...row[3]]))
            .filter((row) => row[0] !== "@"),
          set = new Set([...document.querySelectorAll("#type option")].map((item) => item.value));
        return {
          n: validFlattened.length,
          u: new Set(validFlattened).size,
          o: set.size,
          miss: [...set].filter((item) => !validFlattened.includes(item)),
          bad: validFlattened.filter((item) => !set.has(item)),
        };
      });
      check(
        "C1",
        "Each chart is in exactly one tab, none missing or repeated",
        result.n === result.o && result.u === result.o && !result.miss.length && !result.bad.length,
        JSON.stringify(result),
      );
      let counter = 0;
      for (const value of await page.evaluate(() => SPCMenu.TABS.map((row) => row[0]))) {
        await page.click(`#ribbonTabs [data-tab=${value}]`);
        const result = await page.evaluate(() =>
          [...ribbon.querySelectorAll("button")].every(
            (item) =>
              (item.textContent.trim() || item.getAttribute("aria-label")) &&
              item.querySelector("svg").children.length,
          ),
        );
        if (result) counter++;
      }
      // every pair of icons at the size of the small ribbon buttons: the share of the ink that differs
      const icons = await page.evaluate(async () => {
        const ids = SPCMenu.TABS.slice(1).flatMap((tab) =>
          tab[3].flatMap((group) => [...group[2].map((item) => item[0]), ...group[3]]),
        );
        const missing = [...document.querySelectorAll("#type option")]
          .map((option) => option.value)
          .concat(ids, "@tasks", "@ai")
          .filter((id) => !SPCIcons.types.includes(id));
        const rules = [...document.styleSheets]
          .flatMap((sheet) => [...sheet.cssRules])
          .map((rule) => rule.cssText)
          .filter((text) => /^\.(ic|chartIcon)/.test(text))
          .join("")
          .replace(/var\(--err\)/g, "#cf272d");
        const [width, height] = [24, 18];
        const canvas = Object.assign(document.createElement("canvas"), { width, height });
        const context = canvas.getContext("2d", { willReadFrequently: true });
        const draw = async (id) => {
          const image = new Image();
          const source = SPCIcons.svg(id).replace(
            "<svg",
            `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`,
          );
          image.src =
            "data:image/svg+xml," + encodeURIComponent(source.replace(">", `><style>${rules}</style>`));
          await image.decode();
          context.fillStyle = "#fff";
          context.fillRect(0, 0, width, height);
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, width, height).data.filter((_, index) => index % 4 < 3);
        };
        const types = SPCIcons.types;
        const pictures = [];
        for (const id of types) pictures.push(await draw(id));
        const empty = types.filter((_, index) => pictures[index].every((value) => value > 250));
        const pairs = [];
        pictures.forEach((first, one) =>
          pictures.slice(one + 1).forEach((second, step) => {
            let [apart, ink] = [0, 0];
            first.forEach((value, index) => {
              apart += Math.abs(value - second[index]);
              ink += 255 - Math.min(value, second[index]);
            });
            pairs.push([Math.round((100 * apart) / ink), types[one] + "/" + types[one + step + 1]]);
          }),
        );
        pairs.sort((first, second) => first[0] - second[0]);
        return { missing, empty, count: types.length, near: pairs.slice(0, 12) };
      });
      check(
        "C13",
        "Every chart has an icon of its own, clearly different from every other one at 24 × 18 px",
        icons.count >= 184 && !icons.missing.length && !icons.empty.length && icons.near[0][0] >= 30,
        [icons.missing, icons.empty, icons.near.map((pair) => pair.join(" % "))],
      );
      check("C2", "Every tab has labels and icons", counter === 8, counter + "/8");
      await page.click("#ribbonTabs [data-tab=plots]");
      const groups = await page.locator("#ribbon .rg").count();
      const right = await page.evaluate(() =>
        [...ribbon.querySelectorAll(".rg")].every(
          (group) =>
            group.getBoundingClientRect().right -
              group.querySelector(".launch").getBoundingClientRect().right <
            8,
        ),
      );
      check(
        "C8",
        "Each group opens its gallery from the button in its right corner",
        groups > 1 && right,
        groups,
      );
      await page.locator("#ribbon [data-more]").first().click();
      const countResult2 = await page.locator("#ribbonPop button").count();
      await page.locator("#ribbonPop button").first().click();
      await page.waitForTimeout(400);
      check(
        "C3",
        "The gallery opens, a chart can be chosen and no example is loaded by itself",
        countResult2 > 1 &&
          !(await page.isVisible("#ribbonPop")) &&
          (await page.isVisible("#sampleBar button.see")) &&
          (await page.evaluate(() => !SPCApp.hasData() && !chart.data?.length)),
      );
      await page.click("#findOpen");
      await page.fill("#chartFind", "kiem soat");
      const countResult = await page.locator("#chartHits button").count();
      await page.fill("#chartFind", "three-way");
      await page.press("#chartFind", "Enter");
      await page.waitForTimeout(500);
      check(
        "C4",
        "Search without accents, Enter opens, menu moves to the right tab",
        countResult > 0 &&
          /three-way/.test(await page.textContent("#stageTitle")) &&
          (await page.getAttribute("#ribbonTabs [data-tab=spc]", "aria-selected")) === "true",
        `${countResult} results, tab ` +
          (await page.evaluate(() =>
            [...ribbonTabs.querySelectorAll("[aria-selected=true]")].map((item) => item.dataset.tab),
          )),
      );
      await page.click("#findOpen");
      await page.fill("#chartFind", "zzzz");
      check(
        "C5",
        "Search without a match shows a message",
        /Không tìm thấy/.test(await page.textContent("#chartHits")),
      );
      await page.press("#chartFind", "Escape");
      await page.click("#ribbonTabs [data-tab=home]");
      await page.focus("#ribbonTabs [data-tab=home]");
      await page.keyboard.press("ArrowRight");
      check(
        "C6",
        "Change tab with the arrow keys",
        (await page.getAttribute("#ribbonTabs [data-tab=spc]", "aria-selected")) === "true",
      );
      // Help
      let bad = [];
      for (const item of ["vi", "en", "both"]) {
        await page.click("[aria-controls=langMenu]");
        await page.click(`[data-lang=${item}]`);
        await page.click("#helpOpen");
        for (const value of await page.$$eval("#helpNav button", (values) =>
          values.map((value) => value.dataset.topic),
        )) {
          await page.click(`#helpNav [data-topic=${value}]`);
          if ((await page.textContent("#helpText")).length < 120) bad.push(item + ":" + value);
        }
        await page.keyboard.press("Escape");
      }
      check("G1", "Help: every topic has content in 3 languages", !bad.length, bad);
      await page.click("[aria-controls=langMenu]");
      await page.click("[data-lang=vi]");
      const opensTopic = async (value, amount) => {
        await (value === "F1" ? page.keyboard.press(value) : page.click(value));
        const text = await page.textContent("#helpText h3");
        await page.keyboard.press("Escape");
        return text === amount;
      };
      const list2 = [];
      for (const [part, part2, part3] of [
        ["#tabData", "F1", "Nạp và làm sạch dữ liệu"],
        ["#tabSet", "F1", "Thiết lập phân tích"],
        ["#tabLook", "F1", "Tùy chỉnh đồ thị"],
        ["#tabSet", "#chartHelp", "Đồ thị đang mở"],
      ]) {
        await page.click(part);
        list2.push(await opensTopic(part2, part3));
      }
      check(
        "G2",
        "F1 in each tab and the ? button of the chart open the right topic",
        list2.every(Boolean),
        list2,
      );
      await page.click("#helpOpen");
      await page.fill("#helpFind", "thap phan");
      check(
        "G4",
        "Search in Help",
        (await page.textContent("#helpText h3")) === "Nạp và làm sạch dữ liệu",
        await page.textContent("#helpText h3"),
      );
      await page.fill("#helpFind", "");
      await page.click("#helpNav [data-topic=about]");
      const text = await page.textContent("#helpText");
      await page.click("#licOpen");
      const lic = await page.textContent("#licDlg pre");
      check(
        "G5",
        "About: libraries, version, full licence texts",
        text.includes(require("../package.json").version) &&
          /Plotly/.test(text) &&
          /SheetJS/.test(text) &&
          /MIT License/.test(lic) &&
          /Apache License/.test(lic),
      );
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      const list = [];
      await page.click("#ribbonTabs [data-tab=home]");
      await page.click("[data-tool=ai]");
      list.push(await page.isVisible("#key"));
      await page.click("#toolHelp");
      list.push((await page.textContent("#helpText h3")) === "Trợ lý AI và riêng tư");
      await page.keyboard.press("Escape");
      await page.click("[data-tool=tasks]");
      await page.selectOption("#tasks select", { index: 1 });
      list.push(await page.isVisible("#tasks .task"));
      await page.locator("#tasks .task button").first().click();
      await page.waitForTimeout(300);
      list.push(!(await page.isVisible("#toolDlg")));
      await page.click("#ribbonTabs [data-tab=qual]");
      await page.click("[data-tool=project]");
      list.push(await page.isVisible("#project .stages"));
      await page.keyboard.press("Escape");
      await page.click("#tabData");
      await page.click("#caseOpen");
      await page.selectOption("#industry", { index: 1 });
      await page.waitForTimeout(100);
      await page.locator("#examples .task button").first().click();
      await page.waitForTimeout(500);
      list.push(!(await page.isVisible("#toolDlg")) && (await page.evaluate(() => !!chart.data?.length)));
      check("G6", "AI, Tasks, Project and Examples by industry open and work", list.every(Boolean), list);
      await page.context().close();
    });
  // ---- G7…G9: the articles of the Help window against the app itself
  const articles = () =>
    suite("G-articles", async () => {
      const page = await openPage();
      const faults = await page.evaluate(() => {
        const { PAGES, METHODS, GROUPS, articleOfType } = SPCHelp;
        const found = [];
        const types = [...document.querySelectorAll("#type option")].map((item) => item.value);
        const names = [...PAGES.map((item) => item[0]), ...METHODS.map((item) => item.id)];
        const listed = GROUPS.flatMap((group) => group[1]);
        names.forEach((name) => listed.includes(name) || found.push(name + " is not in the contents"));
        if (new Set(listed).size !== listed.length) found.push("a topic is listed twice");
        Object.keys(articleOfType).forEach((type) => types.includes(type) || found.push("no chart " + type));
        // the statistical tabs are covered by an article; project sheets have their own page
        types.forEach((type) => {
          const tab = SPCMenu.place[type][0][0];
          if (!["plots", "qual"].includes(tab) && !articleOfType[type]) found.push("no article for " + type);
        });
        const shape = (text) =>
          text
            .split("\n")
            .map((line) =>
              (line.match(/^(\||- |\d+\. |= |! |\*\*[^*]+\*\*$)/) || ["p"])[0].replace(/\d+/, "1"),
            )
            .join("")
            .replace(/\*\*.*?\*\*/g, "h");
        const links = (text) => (text.match(/(\[\[|\{\{)\w+/g) || []).join();
        const pair = (name, vietnamese, english) => {
          if (shape(vietnamese) !== shape(english)) found.push(name + ": different structure in English");
          if (links(vietnamese) !== links(english)) found.push(name + ": different links in English");
          if (/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(english))
            found.push(name + ": Vietnamese in the English text");
        };
        PAGES.forEach((item) => pair(item[0], item[2], item[3]));
        METHODS.forEach((method) => {
          for (const key of ["ask", "use", "theory", "needs", "story", "lesson", "steps", "read", "traps"])
            pair(method.id + "." + key, ...method[key]);
          if (
            !method.types.split(" ").some((type) => SPCSources.SRC[type]?.[2]?.length) &&
            method.id !== "pareto"
          )
            found.push(method.id + ": no sources");
        });
        const all = JSON.stringify([PAGES, METHODS]);
        for (const [, type] of all.matchAll(/\[\[(\w+)\|/g))
          types.includes(type) || found.push("link to " + type);
        for (const [, tool] of all.matchAll(/\{\{(\w+)\|/g))
          document.querySelector(`#help > #${tool}`) || found.push("link to tool " + tool);
        return found;
      });
      check("G7", "Help: contents, links, sources, both languages say the same", !faults.length, faults);
      // the names of buttons and fields in the articles are the names on the screen
      const unknown = [];
      for (const [language, column] of [
        ["vi", 2],
        ["en", 3],
      ]) {
        await page.click("[aria-controls=langMenu]");
        await page.click(`[data-lang=${language}]`);
        await see(page, "imr");
        await page.waitForTimeout(400);
        await page.click("#ribbonTabs [data-tab=chart]");
        unknown.push(
          ...(await page.evaluate((column) => {
            const names = new Set();
            const collect = () =>
              document
                .querySelectorAll(
                  "button, summary, label > span, option, h2, h3, #ribbon .rc, #fmtPick, [aria-label]",
                )
                .forEach((item) => {
                  if (item.closest("#helpDlg")) return;
                  names.add(item.textContent.trim());
                  names.add(item.getAttribute("aria-label") || "");
                });
            collect();
            // what appears only in some states: an edited sample, own data, the menu of the background
            const bounds = document.querySelector("#chart .nsewdrag").getBoundingClientRect();
            SPCChartTools.openAt(bounds.left + 60, bounds.top + 12, document.querySelector("#chart"));
            document.querySelector("#chartMenu button").click();
            collect();
            document.getElementById("paste").value = document
              .getElementById("paste")
              .value.replace("50.2", "50.3");
            document.getElementById("paste").dispatchEvent(new Event("input"));
            collect();
            SPCSave.save();
            SPCApp.pair && names.add(SPCApp.flat(SPCApp.pair("Load example", "Tải ví dụ")));
            names.add(SPCApp.flat(SPCApp.pair("Back to my data", "Quay lại dữ liệu của tôi")));
            return SPCHelp.PAGES.flatMap((item) =>
              [...item[column].matchAll(/‹([^›]+)›/g)]
                .filter((match) => !names.has(match[1]))
                .map((match) => item[0] + ": " + match[1]),
            );
          }, column)),
        );
      }
      check("G9", "Help: every button and field it names exists on the screen", !unknown.length, [
        ...new Set(unknown),
      ]);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await page.waitForTimeout(400);
      await page.click("[aria-controls=langMenu]");
      await page.click("[data-lang=vi]");
      // the numbers of each example are on the screen after its button is pressed
      const wrong = [];
      for (const id of await page.evaluate(() => SPCHelp.METHODS.map((method) => method.id))) {
        await page.click("#helpOpen");
        await page.click(`#helpNav [data-topic=${id}]`);
        await page.click("#helpText [data-example]");
        await page.waitForTimeout(300);
        const missing = await page.evaluate((name) => {
          const method = SPCHelp.METHODS.find((item) => item.id === name);
          if (document.getElementById("helpDlg").open) return ["the window stays open"];
          if (document.getElementById("type").value !== method.example) return ["another chart opens"];
          const numbers = (text) => (text.replace(/−/g, "-").match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
          const shown = numbers(
            document.getElementById("stats").innerText +
              " " +
              JSON.stringify(chart.data || []) +
              JSON.stringify((chart.layout.annotations || []).map((item) => item.text)),
          );
          const known = (text) => {
            const digits = (text.split(".")[1] || "").length;
            return shown.some((value) =>
              [value, value * 100].some((size) => Math.abs(size - Number(text)) <= 0.5001 * 10 ** -digits),
            );
          };
          return method.rows
            .flatMap((row) => row[2].replace(/−/g, "-").match(/(?:^|[^\w.])-?\d+(?:\.\d+)?/g) || [])
            .map((text) => text.replace(/^[^\d-]/, "").trim())
            .filter((text) => !known(text));
        }, id);
        if (missing.length) wrong.push(id + ": " + missing.join(", "));
      }
      check(
        "G8",
        "Help: the numbers of every example match the chart its button opens",
        !wrong.length,
        wrong,
      );
      await page.context().close();
    });
  // ---- L: example data of the app itself (the other suites use the fixed copies)
  const exampleFaults = [];
  const examples = (language, part, parts) =>
    suite("L" + language + part, async () => {
      const page = await openPage();
      if (language === "en") await page.evaluate(() => document.querySelector("[data-lang=en]").click());
      await page.waitForTimeout(200);
      const faults = await page.evaluate(
        async ({ language, part, parts }) => {
          const vietnamese = /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i;
          const faults = [];
          const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
          const numbers = (text) => (text.replace(/−/g, "-").match(/\d+\.\d+/g) || []).map(String);
          const found = (text, number) =>
            numbers(text).some((value) =>
              // a share may be written in percent
              [+value, value * 100].some((size) => size.toFixed(number.split(".")[1].length) === number),
            );
          const types = [...document.querySelectorAll("#type option")].map((option) => option.value);
          for (const type of types.filter((_, index) => index % parts === part)) {
            SPCApp.open(type);
            const example = SPCExampleFor(type);
            const before = SPCApp.hasData();
            const button = document.querySelector("#sampleBar button.see");
            if (!example) {
              if (button && !before) faults.push(type + ": button without example");
              continue;
            }
            if (button) button.click();
            await wait(30);
            if (!chart.data?.length && chart.layout?.meta !== "report") faults.push(type + ": no chart");
            if (!example.caption || example.caption.some((text) => !text || text.length > 80))
              faults.push(type + ": caption");
            if (language === "en" && vietnamese.test(example.csv + Object.values(example.v).join()))
              faults.push(type + ": Vietnamese words");
            if (document.getElementById("gtitle") && (chart.layout?.title?.text || "").length > 50)
              faults.push(type + ": title over 50 characters");
          }
          for (const item of SPCExamples.cases.filter((_, index) => index % parts === part)) {
            SPCApp.sample(item.csv, "", item.type, item.v);
            await wait(30);
            const stats = document.getElementById("stats").innerText;
            const answer = item.ans[language === "en" ? 0 : 1];
            const wrong = numbers(answer).filter((number) => !found(stats + " " + item.ask[0], number));
            if (wrong.length) faults.push(`case ${item.id}: ${wrong} not in the results`);
          }
          return faults;
        },
        { language, part, parts },
      );
      exampleFaults.push(...faults.map((fault) => language + " " + fault));
      await page.context().close();
    });
  // ---- K: ribbon tab and context menu of the chart
  const commands = () =>
    suite("K", async () => {
      const page = await openPage(1366, 768);
      const wait = (time = 300) => page.waitForTimeout(time);
      await see(page, "imr");
      await wait(600);
      const spot = (trace, index) =>
        page.evaluate(
          ([trace, index]) => {
            const figure = chart._fullData[trace],
              bounds = chart.getBoundingClientRect(),
              axis = (letter) =>
                chart._fullLayout[(figure[letter + "axis"] || letter).replace(letter, letter + "axis")];
            return [
              bounds.left + axis("x")._offset + axis("x").d2p(figure.x[index]),
              bounds.top + axis("y")._offset + axis("y").d2p(figure.y[index]),
            ];
          },
          [trace, index],
        );
      const right = async (place) => {
        await page.mouse.click(place[0], place[1], { button: "right" });
        return page.$$eval("#chartMenu button", (items) => items.map((item) => item.textContent));
      };
      const box = await page.evaluate(() => {
        const bounds = chart.getBoundingClientRect();
        return [bounds.left, bounds.top, bounds.width, bounds.height];
      });
      const choose = (text) => page.click(`#chartMenu button:has-text("${text}")`);
      const stats = () => page.textContent("#stats");
      const aligned = await page.evaluate(() => {
        const bottom = (selector) => document.querySelector(selector).getBoundingClientRect().bottom;
        return [bottom(".tabs"), bottom(".bar"), document.querySelectorAll("header").length];
      });
      check("K1", "Panel tabs and chart header end on the same line", aligned[0] === aligned[1], aligned);
      const first = await stats();
      const atPoint = await right(await spot(0, 4));
      await choose("Loại khỏi tính toán");
      await page.click("#chartEdit .primary");
      const refused = await page.isVisible("#chartEdit .err");
      await page.fill("#chartEdit textarea", "Mẫu hỏng khi cắt");
      await page.click("#chartEdit .primary");
      await wait();
      const kept = await page.evaluate(() => {
        const numbers = SPCApp.table()
          .slice(1)
          .map((row) => row[+document.getElementById("y").value])
          .filter((value, index) => index !== 4);
        return [
          numbers.reduce((total, value) => total + value) / numbers.length,
          chart.layout.shapes.map((shape) => shape.y0),
          chart.data.at(-1).x,
          chart.data[0].x.length,
        ];
      });
      const text = await stats();
      check(
        "K2",
        "Leaving a point out needs a reason, recalculates, stays visible and is reported",
        atPoint.length <= 12 &&
          refused &&
          kept[1].some((value) => Math.abs(value - kept[0]) < 1e-9) &&
          kept[2].join() === "5" &&
          /Mẫu hỏng khi cắt/.test(text) &&
          !/không phải số/.test(text),
        kept[0].toFixed(4),
      );
      await right(await spot(2, 0));
      await choose("Khôi phục điểm");
      await wait();
      check("K3", "Restoring the point gives the first results again", (await stats()) === first);
      await right([box[0] + 20, box[1] + 120]);
      await choose("Thêm đường tham chiếu");
      await page.fill("#chartEdit [name=value]", "abc");
      await page.keyboard.press("Enter");
      const badNumber = await page.isVisible("#chartEdit .err");
      const level = await page.evaluate(() => chart.data[0].y[0]);
      await page.fill("#chartEdit [name=name]", "Mốc");
      await page.fill("#chartEdit [name=value]", String(level));
      await page.keyboard.press("Enter");
      await wait();
      const line = await page.evaluate(() => [
        document.getElementById("href").value,
        chart.layout.annotations.map((item) => item.text).join("|"),
      ]);
      check(
        "K4",
        "Reference line: bad number refused, stored in one place, named",
        badNumber && /^Mốc = /.test(line[0]) && /Mốc/.test(line[1]),
        line,
      );
      await right([box[0] + 20, box[1] + 120]);
      await choose("Định dạng trục Y");
      await page.fill("#ymin", String(level - 5));
      await page.fill("#ymax", String(level + 5));
      await wait();
      const range = await page.evaluate(() => chart._fullLayout.yaxis.range);
      await page.click("#ribbonTabs [data-tab=chart]");
      await page.click("#ribbon [data-command=reset]");
      await wait();
      check(
        "K5",
        "Axis range is applied and the reset clears range, lines and notes",
        Math.abs(range[0] - level + 5) < 1e-9 &&
          (await page.evaluate(
            () =>
              !document.getElementById("href").value &&
              !document.getElementById("ymin").value &&
              !chart.layout.annotations?.some((item) => /Mốc/.test(item.text)),
          )),
      );
      await page.focus(".plot");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Shift+F10");
      const byKey = await page.evaluate(() => document.activeElement.textContent);
      await page.keyboard.press("ArrowDown");
      const moved = await page.evaluate(() => document.activeElement.textContent);
      await page.keyboard.press("Escape");
      check(
        "K6",
        "Keyboard: arrows pick a point, Shift+F10 opens its menu, Esc returns to the chart",
        byKey === "Xem dòng dữ liệu" &&
          moved !== byKey &&
          (await page.evaluate(() => document.activeElement.className === "plot" && chartMenu.hidden)),
        byKey,
      );
      await page.click("#ribbonTabs [data-tab=chart]");
      await page.click("#ribbon [data-command=legend]");
      await wait();
      const legend = await page.inputValue("#edLegend");
      await page.click("#ribbon [data-command=format]");
      const opened = [await page.isVisible("#pLook"), await page.inputValue("#fmtPart")];
      await page.click("#tabSet");
      await page.selectOption("#rules", "custom");
      await wait();
      await page.evaluate(() =>
        [...document.querySelectorAll("#ruleList input")].forEach((item) => item.checked && item.click()),
      );
      await wait();
      const marked = await page.evaluate(() => chart.data[0].marker.color);
      check(
        "K7",
        "Chart tab: buttons write to the panel, Format opens the right section, single rules work",
        legend === "off" &&
          opened.join() === "true,chart" &&
          (await page.isVisible("#ruleList")) &&
          marked.filter((color) => color !== marked[0]).length === 1,
        [legend, opened],
      );
      await see(page, "surf");
      await page.click("#saveDrop");
      await wait(900);
      const middle = [box[0] + box[2] / 2, box[1] + 200];
      await page.mouse.move(...middle);
      await page.mouse.down({ button: "right" });
      await page.mouse.move(middle[0] + 60, middle[1] + 20, { steps: 4 });
      await page.mouse.up({ button: "right" });
      const dragged = await page.isVisible("#chartMenu");
      await right(middle);
      await wait(100);
      const clicked = await page.locator("#chartMenu button").count();
      await see(page, "pareto");
      await wait(400);
      const scales = await page.evaluate(() => [
        chart.layout.yaxis.range[1] / chart.data[0].y.reduce((total, count) => total + count, 0),
        chart.layout.yaxis2.range[1] / 100,
      ]);
      check(
        "J2",
        "Pareto: 100% stands at the height of the total count",
        Math.abs(scales[0] - scales[1]) < 1e-9,
        scales,
      );
      check("K9", "3D: dragging opens no menu, a click does", !dragged && clicked > 3, [dragged, clicked]);
      await page.context().close();
    });
  // ---- C9…C12, K10…K13: header, ribbon and menus of 0.2.0
  const layout = () =>
    suite("K-layout", async () => {
      const page = await openPage(1366, 768);
      const wait = (time = 300) => page.waitForTimeout(time);
      await see(page, "imr");
      await wait(500);
      const edges = await page.evaluate(() => {
        const bounds = (selector) => document.querySelector(selector).getBoundingClientRect();
        const labels = [...document.querySelectorAll("#ribbon .rg")].map((group) =>
          [...group.querySelectorAll(".foot .rc")].map((item) =>
            Math.round(item.getBoundingClientRect().top),
          ),
        );
        return [
          [bounds("#brand .logo").left, bounds("#ribbon button").left, bounds(".side").left],
          [bounds(".stage").right, bounds("#ribbon").right],
          new Set(labels.flat()).size,
        ];
      });
      check(
        "C9",
        "Logo, first command and panel start on one line; group names stand on one line",
        new Set(edges[0]).size === 1 && edges[2] === 1,
        JSON.stringify(edges),
      );
      await page.click("#ribbonTabs [data-tab=spc]");
      await page.click("#brand");
      check(
        "C10",
        "The logo goes back to Home",
        (await page.getAttribute("#ribbonTabs [data-tab=home]", "aria-selected")) === "true",
      );
      await page.click("#findOpen");
      await wait(350);
      const overlap = await page.evaluate(() => [
        document.querySelector("#finder").getBoundingClientRect().bottom,
        document.querySelector("#ribbon").getBoundingClientRect().top,
      ]);
      await page.keyboard.press("Escape");
      check(
        "C11",
        "Search widens in the tab row and does not cover the ribbon; Esc closes it",
        overlap[0] <= overlap[1] + 1 && !(await page.isVisible("#finder")),
        overlap,
      );
      const launcher = page.locator("#ribbon [data-more]").first();
      await launcher.click();
      const shown = await page.isVisible("#ribbonPop");
      await launcher.click();
      await wait(100);
      check(
        "C12",
        "A second press on the gallery button closes the gallery",
        shown && !(await page.isVisible("#ribbonPop")),
      );
      const area = await page.locator("#chart .nsewdrag").first().boundingBox();
      const empty = [area.x + 60, area.y + 12];
      await page.mouse.click(...empty, { button: "right" });
      const top = await page.locator("#chartMenu button").count();
      await page.click('#chartMenu button:has-text("Thêm")');
      await page.click('#chartSubmenu button:has-text("Ghi chú")');
      const place = [
        await page.inputValue("#chartEdit [name=x]"),
        await page.inputValue("#chartEdit [name=y]"),
      ];
      await page.fill("#chartEdit [name=text]", "Đổi cuộn");
      await page.keyboard.press("Enter");
      await wait();
      check(
        "K10",
        "A note needs only its text: the place is the one that was clicked",
        place.every((value) => Number.isFinite(parseFloat(value))) &&
          (await page.evaluate(() => chart.layout.annotations.some((item) => /Đổi cuộn/.test(item.text)))),
        place,
      );
      await page.mouse.click(empty[0] + 260, empty[1], { button: "right" });
      await page.click('#chartMenu button:has-text("Định dạng")');
      await page.click('#chartSubmenu button:has-text("Trục Y")');
      await wait(200);
      const range = await page.evaluate(() => chart._fullLayout.yaxis.range);
      const shownRange = [
        +(await page.getAttribute("#ymin", "placeholder")),
        +(await page.getAttribute("#ymax", "placeholder")),
      ];
      check(
        "K11",
        "Format shows the values that the chart uses now",
        shownRange.every((value, index) => Math.abs(value - range[index]) < 0.1) &&
          /Bề rộng mạch/.test(await page.getAttribute("#yLabel", "placeholder")),
        shownRange,
      );
      await page.fill("#ymax", "70");
      await wait();
      const oneEnd = await page.evaluate(() => chart._fullLayout.yaxis.range);
      check(
        "K12",
        "One limit of an axis alone is applied; the other end stays automatic",
        oneEnd[1] === 70 && Math.abs(oneEnd[0] - range[0]) < 1,
        oneEnd,
      );
      await page.click("[aria-controls=outMenu]");
      const first = await page.locator("#outMenu button:visible").count();
      await page.click("[aria-controls=outImg]");
      check(
        "K13",
        "Menus have two layers with few commands in the first",
        top <= 4 && first <= 5 && (await page.isVisible("#svg")),
        [top, first],
      );
      await page.context().close();
    });
  // ---- U: Unicode text, view tools, undo, elements on the chart
  const direct = () =>
    suite("U", async () => {
      const page = await openPage(1366, 768);
      const keyboard = await page.context().newCDPSession(page);
      const wait = (time = 350) => page.waitForTimeout(time);
      const notes = () =>
        page.evaluate(() =>
          (chart.layout.annotations || [])
            .filter((item) => item.showarrow && item.visible !== false)
            .map((item) => item.text),
        );
      // an input method builds the word step by step, then hands it over
      const compose = async (word) => {
        for (let length = 1; length <= word.length; length++) {
          await keyboard.send("Input.imeSetComposition", {
            text: word.slice(0, length),
            selectionStart: length,
            selectionEnd: length,
          });
        }
        await keyboard.send("Input.insertText", { text: word });
      };
      const openNote = async () => {
        await page.click("#ribbonTabs [data-tab=chart]");
        await page.click("#ribbon [data-command=note]");
      };
      await see(page, "imr");
      await wait(500);
      await openNote();
      await compose("Đổi cuộn đồng");
      await page.keyboard.press("Enter");
      await wait();
      await openNote();
      await page.fill("#chartEdit [name=text]", "Nhiệt độ ≥ 50 °C; 日本語 🔧");
      await page.click("#saveChart");
      await wait();
      await openNote();
      await compose("Ổn định");
      await page.keyboard.press("Control+s");
      await wait();
      const written = ["Đổi cuộn đồng", "Nhiệt độ ≥ 50 °C; 日本語 🔧", "Ổn định"];
      const typed = await notes();
      await page.reload();
      await wait(600);
      await see(page, "imr");
      await wait(500);
      const kept = await notes();
      check(
        "U1",
        "Notes in Unicode, also by input method: Enter, the Save button and Ctrl+S all keep them",
        typed.join("|") === written.join("|") && kept.join("|") === written.join("|"),
        [typed, "–", kept],
      );
      await openNote();
      await page.fill("#chartEdit [name=text]", "Gõ dở");
      await page.setViewportSize({ width: 1366, height: 440 });
      await wait();
      const stays = (await page.isVisible("#chartEdit")) && (await page.inputValue("#chartEdit [name=text]"));
      await page.keyboard.press("Escape");
      await page.setViewportSize({ width: 1366, height: 768 });
      check(
        "U2",
        "The note editor stays open when a screen keyboard makes the window smaller",
        stays === "Gõ dở",
      );
      await see(page, "heatmap");
      await wait(500);
      await openNote();
      const names = await page.evaluate(() => chart._fullLayout.yaxis._categories);
      await page.fill("#chartEdit [name=text]", "Cần kiểm tra");
      await page.keyboard.press("Enter");
      await wait();
      const onNames = await notes();
      check(
        "U3",
        "A note on an axis of names is accepted",
        names.length > 1 && onNames.join() === "Cần kiểm tra",
        names,
      );
      await page.click("#saveChart");
      await page.click("#tabLook");
      await page.selectOption("#fmtPart", "series:0");
      await page.fill("#edName", "Tên đang gõ");
      await page.evaluate(() => document.dispatchEvent(new Event("spc:stats")));
      await wait(200);
      check(
        "U5",
        "A late drawing keeps the text that is being typed in the Format tab",
        (await page.inputValue("#edName")) === "Tên đang gõ",
      );
      await page.press("#edName", "Tab");
      await wait();
      await page.click("#saveChart");
      const text = "Lỗi;Số\nĐứt mạch;5\nNgắn mạch;7\n";
      const columns = [];
      for (const [name, buffer] of [
        ["utf8", Buffer.from(text + "Đứt mạch;6".normalize("NFD"))],
        ["utf16", Buffer.from("\ufeff" + text + "Đứt mạch;6", "utf16le")],
      ]) {
        await page.setInputFiles("#file", { name: "Dữ liệu " + name + ".csv", mimeType: "text/csv", buffer });
        await wait(500);
        await page.evaluate(() => SPCMenu.go("bar"));
        await wait();
        columns.push(await page.evaluate(() => [...chart.data[0].x].join()));
      }
      check(
        "U4",
        "The same Vietnamese name in composed and decomposed form is one group, in UTF-8 and UTF-16",
        columns.every((item) => item.split(",").sort().join() === "Ngắn mạch,Đứt mạch"),
        columns,
      );

      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await wait(600);
      await see(page, "imr");
      await wait(600);
      const range = () =>
        page.evaluate(() => chart._fullLayout.yaxis.range.map((value) => value.toFixed(3)).join());
      const area = await page.locator("#chart .nsewdrag").first().boundingBox();
      const drag = async (isCancelled) => {
        await page.mouse.move(area.x + 60, area.y + 30);
        await page.mouse.down();
        await page.mouse.move(area.x + 260, area.y + 100, { steps: 6 });
        if (isCancelled) await page.keyboard.press("Escape");
        await page.mouse.up();
        await wait();
      };
      const full = await range();
      await drag();
      const untouched = await range();
      await page.click("[data-view=zoom]");
      await drag(true);
      const cancelled = [await range(), await page.getAttribute("[data-view=zoom]", "aria-pressed")];
      await page.click("[data-view=zoom]");
      await page.keyboard.press("Escape");
      const left = await page.getAttribute("[data-view=zoom]", "aria-pressed");
      check(
        "V1",
        "Dragging without a tool changes nothing; Esc ends the drag and the zoom tool",
        untouched === full && cancelled[0] === full && cancelled[1] === "false" && left === "false",
        [full, untouched, cancelled],
      );
      await page.click("[data-view=zoom]");
      await drag();
      const zoomed = await range();
      await page.keyboard.press("Escape");
      await wait();
      const back = await range();
      await page.click("[data-view=forward]");
      await wait();
      const forward = await range();
      await page.click("[data-view=larger]");
      await wait();
      const larger = await range();
      await page.click("[data-view=back]");
      await wait();
      const again = await range();
      await page.click("[data-view=home]");
      await wait();
      check(
        "V2",
        "Zoom, Esc, next, zoom in, previous and full view go through the views",
        zoomed !== full &&
          back === full &&
          forward === zoomed &&
          larger !== zoomed &&
          again === zoomed &&
          (await range()) === full,
        [full, zoomed, larger],
      );

      const title = () => page.textContent("#chart .gtitle");
      const first = await title();
      const place = await page.locator("#chart .gtitle").boundingBox();
      await page.mouse.click(place.x + 30, place.y + 8);
      await wait();
      await page.keyboard.press("Control+a");
      await compose("Tên đồ thị mới");
      await page.keyboard.press("Enter");
      await wait(700);
      const renamed = await title();
      await page.click("#undo");
      await wait();
      const undone = await title();
      await page.click("#redo");
      await wait();
      const redone = await title();
      await page.click("[data-reset=title]");
      await wait(600);
      check(
        "V3",
        "A new title can be undone, done again and reset with the button beside it",
        renamed === "Tên đồ thị mới" &&
          undone === first &&
          redone === renamed &&
          (await title()) === first &&
          !(await page.isVisible("[data-reset=title]")),
        [first, renamed, undone, redone],
      );
      await page.click("#tabLook");
      await page.selectOption("#fmtPart", "y");
      await page.fill("#ymax", "70");
      await page.press("#ymax", "Tab");
      await wait(700);
      await openNote();
      await page.fill("#chartEdit [name=text]", "A");
      await page.keyboard.press("Enter");
      await wait(700);
      await page.focus(".plot");
      await page.keyboard.press("Control+z");
      await wait();
      const oneBack = [(await notes()).length, await page.inputValue("#ymax")];
      await page.keyboard.press("Control+z");
      await wait();
      check(
        "V4",
        "Ctrl+Z takes back a note, then an axis limit, one at a time",
        oneBack.join() === "0,70" && (await page.inputValue("#ymax")) === "",
        oneBack,
      );

      const at = await page.evaluate(() => {
        const bounds = chart.getBoundingClientRect();
        const { xaxis, yaxis } = chart._fullLayout;
        return [
          bounds.left + xaxis._offset + xaxis.d2p(chart.data[0].x[13]),
          bounds.top + yaxis._offset + yaxis.d2p(chart.data[0].y[13]),
        ];
      });
      await page.mouse.click(...at);
      await wait();
      const quick = await page.locator("#chartQuick button").allTextContents();
      await page.click('#chartQuick button:has-text("Ghi chú")');
      await page.fill("#chartEdit [name=text]", "Sự cố");
      await page.keyboard.press("Enter");
      await wait();
      const label = await page.locator("#chart .annotation-text").first().boundingBox();
      const press = () => page.mouse.click(label.x + label.width / 2, label.y + label.height / 2);
      await press();
      await wait();
      await page.click('#chartQuick button:has-text("Sửa")');
      await page.fill("#chartEdit [name=text]", "Sự cố nguồn");
      await page.keyboard.press("Enter");
      await wait();
      const rewritten = await notes();
      await press();
      await wait();
      await page.keyboard.press("Delete");
      await wait();
      check(
        "V5",
        "A click on a point or a note shows its commands; a note is edited and deleted there",
        quick.length === 4 && rewritten.join() === "Sự cố nguồn" && !(await notes()).length,
        [quick, rewritten],
      );
      await page.click("#ribbonTabs [data-tab=chart]");
      await page.click("#ribbon [data-command=elements]");
      const results = await page.textContent("#stats");
      for (const name of ["Tiêu đề", "Tên trục Y", "Đường giới hạn", "MR"]) {
        await page.click(`#chartMenu button:has-text("${name}")`);
        await wait(250);
      }
      const shown = () =>
        page.evaluate(() => [
          !!chart.layout.title?.text,
          !!chart.layout.yaxis.title?.text,
          chart.layout.shapes.some((shape) => shape.visible !== false),
          chart.data[1].visible !== "legendonly",
        ]);
      const hidden = await shown();
      const isOpen = await page.isVisible("#chartMenu");
      await page.keyboard.press("Escape");
      await page.click("#saveChart");
      await page.evaluate(() => SPCMenu.go("box"));
      await wait();
      await page.evaluate(() => SPCMenu.go("imr"));
      await wait(500);
      const hiddenKept = await shown();
      await page.click("#chartMore");
      await page.click('#chartMenu button:has-text("Hiện lại phần đã ẩn")');
      await wait();
      check(
        "V6",
        "Elements: each part is hidden and shown, is saved, and the results stay the same",
        hidden.join() === "false,false,false,false" &&
          isOpen &&
          hiddenKept.join() === hidden.join() &&
          (await shown()).join() === "true,true,true,true" &&
          (await page.textContent("#stats")) === results,
        [hidden, hiddenKept],
      );
      const sign = await page.locator("#chart .legend .legendtoggle").first().boundingBox();
      await page.mouse.click(sign.x + 8, sign.y + sign.height / 2);
      await wait(800);
      await page.click("#ribbon [data-command=grid]");
      await wait();
      check(
        "V7",
        "A series hidden by its legend symbol stays hidden after the next drawing",
        await page.evaluate(
          () =>
            chart.data.filter((trace) => trace.visible === "legendonly").length === 1 && SPCSave.isDirty(),
        ),
        await page.evaluate(
          ([x, y]) => [
            JSON.stringify(SPCEditor.state()),
            document.elementFromPoint(x, y)?.className?.baseVal,
          ],
          [sign.x + 8, sign.y + sign.height / 2],
        ),
      );
      await page.context().close();
    });
  // ---- N: names
  const naming = () =>
    suite("N", async () => {
      const page = await openPage(1366, 768);
      const bad = await page.evaluate(() => {
        const names = [...document.querySelectorAll("#type option")].flatMap((option) =>
          [Extra.types[option.value]?.name || option.textContent].flat(),
        );
        const places = SPCMenu.TABS.flatMap((tab) => [
          tab[1],
          tab[2],
          ...tab[3].flatMap((group) => [
            group[0],
            group[1],
            ...group[2].flatMap((item) => [item[1], item[2]]),
          ]),
        ]);
        const groups = Object.values(Extra.GROUPS).flat();
        return [...names, ...places, ...groups].filter((name) => /[,;:]/.test(name) || name.length > 42);
      });
      check(
        "N1",
        "Names of tabs, groups and charts: no comma or colon, 42 characters at most",
        !bad.length,
        bad,
      );
      const titles = [];
      for (const [type, expected] of [
        ["capsigma", /^Năng lực theo mức sigma: /],
        ["ttest2", /^Kiểm định t hai mẫu: /],
        ["uncert", /^Ngân sách độ không đảm bảo đo$/],
        ["regress", /^Hồi quy: /],
      ]) {
        await see(page, type);
        await page.waitForTimeout(400);
        const title = await page.evaluate(() => chart.layout.title.text);
        if (!expected.test(title)) titles.push(type + ": " + title);
      }
      await page.click("#findOpen");
      await page.fill("#chartFind", "cpk");
      await page.evaluate(() => window.dispatchEvent(new CustomEvent("resize", { detail: "chart" })));
      await page.setViewportSize({ width: 1366, height: 500 });
      await page.waitForTimeout(200);
      check(
        "U6",
        "The search stays open while typing when a chart is drawn or a screen keyboard opens",
        (await page.isVisible("#chartFind")) && (await page.locator("#chartHits button").count()) > 0,
      );
      await page.setViewportSize({ width: 1366, height: 768 });
      const missed = [];
      for (const [word, type] of [
        ["mann-whitney", "nonpar"],
        ["box-behnken", "rsmplan"],
        ["arrhenius", "accfactor"],
        ["nang luc theo muc sigma", "capsigma"],
      ]) {
        await page.fill("#chartFind", word);
        await page.waitForTimeout(200);
        const name = await page.evaluate(
          (type) => document.querySelector(`#type [value=${type}]`).textContent,
          type,
        );
        if (!(await page.textContent("#chartHits")).includes(name)) missed.push(word);
      }
      check(
        "N2",
        "Titles name the chart in the language of the screen; words of the old names are still found",
        !titles.length && !missed.length,
        [...titles, ...missed],
      );
      await page.context().close();
    });
  // ---- R: results against SciPy, statsmodels and NIST data (tests/reference.json, made by scripts/reference.py)
  const reference = JSON.parse(fs.readFileSync(path.join(__dirname, "reference.json"), "utf8"));
  const setInputs = (page, inputs) =>
    page.evaluate((entries) => {
      for (const [key, value] of Object.entries(entries)) {
        const control = document.querySelector(`#extraCtl [data-k="${key}"]`) || document.getElementById(key);
        control.value = value;
        for (const name of ["input", "change"]) control.dispatchEvent(new Event(name, { bubbles: true }));
      }
    }, inputs);
  const independent = () =>
    suite("R", async () => {
      const page = await openPage(1366, 768);
      const wrong = await page.evaluate((cases) => {
        const bad = [];
        for (const [name, parameters, expected] of cases) {
          if (!SPCValidation.functionFits(name, parameters, expected)) {
            bad.push(
              [name, parameters, SPCValidation.valueOf(name, parameters), expected].join(" ").slice(0, 200),
            );
          }
        }
        return bad;
      }, reference.functions);
      check(
        "R1",
        "Distributions and special functions equal SciPy to 10 digits",
        reference.functions.length > 300 && !wrong.length,
        wrong.length ? wrong : reference.functions.length + " values",
      );
      const different = [];
      let count = 0;
      const screens = Object.entries(reference.screens);
      const compare = async (page) => {
        while (screens.length) {
          const [name, { csv, set, rows }] = screens.shift();
          await page.evaluate(() => localStorage.clear());
          await page.reload();
          await page.waitForTimeout(300);
          await page.setInputFiles("#file", {
            name: "data.csv",
            mimeType: "text/csv",
            buffer: Buffer.from(csv),
          });
          await page.waitForTimeout(300);
          await page.evaluate((type) => SPCMenu.go(type), name.split(":")[0]);
          await page.waitForTimeout(200);
          await setInputs(page, set);
          await page.waitForTimeout(250);
          const shown = await page.innerText("#stats");
          const result = await page.evaluate(
            ([text, expected]) => SPCValidation.compare(text, expected),
            [shown, rows],
          );
          count += result.count;
          keep("reference", name, await page.evaluate(`(${visit})("", true)`));
          different.push(...result.different.map((text) => `${name} ${text}`));
        }
      };
      const others = await Promise.all([openPage(1366, 768), openPage(1366, 768)]);
      await Promise.all([page, ...others].map(compare));
      await Promise.all(others.map((other) => other.context().close()));
      check(
        "R2",
        "Results on the screen equal SciPy and statsmodels, also on the Longley data of NIST",
        count > 60 && !different.length,
        different.length ? different : count + " values, " + reference.madeBy,
      );
      const digits = await page.evaluate(() =>
        SPCValidationCases.nist.map((set) => [
          set.name,
          SPCValidation.nistDigits(set),
          SPCValidation.digitsAsked(set),
        ]),
      );
      const poor = digits.filter(([, reached, asked]) => !(reached >= asked));
      check(
        "R4",
        "Regression, ANOVA, mean and deviation equal the certified values of NIST",
        digits.length > 25 && !poor.length,
        (poor.length ? poor : digits).map(([name, reached]) => `${name} ${reached.toFixed(1)}`),
      );
      // R3: data that hardly vary around a large mean; five digits would show 125000 for every limit
      const measured = Array.from({ length: 50 }, (_, index) => 125000 + ((index * 37) % 23) / 50);
      const mean = measured.reduce((total, value) => total + value, 0) / 50;
      const range =
        measured.slice(1).reduce((total, value, index) => total + Math.abs(value - measured[index]), 0) / 49;
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await page.waitForTimeout(300);
      await page.setInputFiles("#file", {
        name: "large-mean.csv",
        mimeType: "text/csv",
        buffer: Buffer.from("Y\n" + measured.map((value) => value.toFixed(2)).join("\n")),
      });
      await page.waitForTimeout(300);
      await page.evaluate(() => SPCMenu.go("imr"));
      await page.waitForTimeout(300);
      const expectedLimits = [mean, mean + (3 / 1.128) * range, mean - (3 / 1.128) * range];
      const showsLimits = (text) => {
        const shown = (text.match(/12[45]\d{3}\.\d+/g) || []).map(Number);
        return expectedLimits.every((limit) => shown.some((value) => Math.abs(value - limit) < 0.0051));
      };
      const shownText = await page.innerText("#stats");
      const ticks = await page.evaluate(() =>
        [...document.querySelectorAll("#chart .ytick text")].map((tick) => tick.textContent),
      );
      const savedFile = page.waitForEvent("download");
      await page.evaluate(() => document.getElementById("xlsOut").click());
      const book = fs.readFileSync(await (await savedFile).path());
      const sheetText = await page.evaluate((bytes) => {
        const workbook = XLSX.read(Uint8Array.from(bytes), { type: "array" });
        return XLSX.utils.sheet_to_csv(workbook.Sheets[workbook.SheetNames[0]]);
      }, Array.from(book));
      const typed = await page.evaluate(() => [SPCApp.number(1234567), SPCApp.number(0.123456789)]);
      check(
        "R3",
        "Limits keep enough digits when the data hardly vary around a large mean, on the screen and in Excel",
        showsLimits(shownText) &&
          showsLimits(sheetText) &&
          ticks.some((tick) => /^125000\.\d$/.test(tick)) &&
          !ticks.some((tick) => /[k,]/.test(tick)) &&
          typed[0] === "1234567" &&
          typed[1] === "0.12346",
        [shownText.slice(0, 120), sheetText.slice(0, 160), ticks, typed].join(" | "),
      );
      await page.context().close();
    });
  // ---- Q: search leads to the place
  const searching = () =>
    suite("Q", async () => {
      const page = await openPage(1366, 768);
      const choose = async (word, position = 0) => {
        await page.evaluate(() => {
          document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
          document.querySelectorAll(".found").forEach((element) => element.classList.remove("found"));
        });
        await page.keyboard.press("Escape");
        await page.keyboard.press("Control+k");
        await page.fill("#chartFind", word);
        const button = page.locator("#chartHits button").nth(position);
        const name = await button.locator("span").textContent();
        await button.click();
        await page.waitForSelector(".found", { timeout: 2500 }).catch(() => {});
        await page.waitForTimeout(150);
        const place = await page.evaluate(() => {
          const element = document.querySelector(".found");
          const box = element && element.getBoundingClientRect();
          return {
            text: element ? element.textContent.trim() : "",
            id: element ? element.id || element.dataset.command || element.dataset.go || "" : "",
            control: element?.querySelector?.("input, select, textarea")?.id || "",
            seen: !!box && box.width > 0 && box.bottom > 0 && box.top < innerHeight,
            tab: document.querySelector("#ribbonTabs [aria-selected=true]").dataset.tab,
            panel: SPCUI.currentTab(),
            type: document.querySelector("#type").value,
            help: document.querySelector("#helpDlg").open
              ? document.querySelector("#helpText h3").textContent
              : "",
          };
        });
        return { name, ...place };
      };
      const without = await choose("them ghi chu");
      await see(page, "imr");
      await page.waitForTimeout(500);
      const grid = await page.evaluate(() => chart._fullLayout.yaxis.showgrid);
      const problems = [];
      for (const [word, test] of [
        ["ghi chu", (at) => at.tab === "chart" && at.id === "note"],
        ["tham chieu", (at) => at.tab === "chart" && at.id === "line"],
        ["luoi", (at) => at.tab === "chart" && at.id === "grid"],
        ["lsl", (at) => at.panel === "setup" && at.control === "lsl"],
        ["quy tac bat thuong", (at) => at.panel === "setup" && at.control === "rules"],
        ["co diem", (at) => at.panel === "look" && at.control === "edSize"],
        ["truc x min", (at) => at.panel === "look" && at.control === "xmin"],
        ["truc y buoc chia", (at) => at.panel === "look" && at.control === "look-y-step"],
        ["excel", (at) => at.id === "xlsOut"],
        ["svg", (at) => at.id === "svg"],
        ["hoan tac", (at) => at.id === "undo"],
        ["phong vung", (at) => at.text === "" && at.seen],
      ]) {
        const at = await choose(word);
        if (!at.seen || !test(at)) problems.push(word + " → " + JSON.stringify(at));
      }
      check(
        "Q1",
        "Search for a tool: its tab, panel or menu opens and the button or input is marked",
        !problems.length && grid === (await page.evaluate(() => chart._fullLayout.yaxis.showgrid)),
        problems,
      );
      const lost = [];
      for (const [word, type, tab] of [
        ["xbar", "xbar", "spc"],
        ["anova mot yeu to", "anova1", "test"],
        ["bubble", null, null],
      ]) {
        const at = await choose(word);
        if (!at.seen || (type && (at.type !== type || at.tab !== tab))) lost.push(word + JSON.stringify(at));
      }
      check(
        "Q2",
        "Search for a chart: it opens, its tab is shown and its button is marked",
        !lost.length,
        lost,
      );
      await page.evaluate(() => SPCMenu.go("imr"));
      const astray = [];
      for (const [word, title, heading] of [
        ["them ghi chu", "Tùy chỉnh đồ thị", "Thêm ghi chú"],
        ["chon bo quy tac", "Thiết lập phân tích", "Chọn bộ quy tắc"],
      ]) {
        await page.evaluate(() =>
          document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close()),
        );
        await page.keyboard.press("Control+k");
        await page.fill("#chartFind", word);
        const names = await page.locator("#chartHits button span").allTextContents();
        await page.keyboard.press("Escape");
        const at = await choose(word, names.indexOf(`${title} › ${heading}`));
        const inView = await page.evaluate(() => {
          const box = document.querySelector("#helpText").getBoundingClientRect();
          const mark = document.querySelector("#helpText .found")?.getBoundingClientRect();
          return !!mark && mark.top >= box.top && mark.bottom <= box.bottom;
        });
        if (at.help !== title || at.text !== heading || !inView) astray.push(word + JSON.stringify(at));
      }
      check("Q3", "Search for a topic of Help: its article opens at the section", !astray.length, astray);
      await page.evaluate(() =>
        document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close()),
      );
      await page.keyboard.press("Control+k");
      const first = async (word) => {
        await page.fill("#chartFind", word);
        return (await page.locator("#chartHits button span").allTextContents()).join("|");
      };
      const noted = await first("ghi chu");
      const colour = (await first("màu")).split("|")[0];
      check(
        "Q4",
        "Words match from their beginning; letters with marks go first; without a chart the search says so",
        !/Điểm z|nhân nhượng/.test(noted) && /màu/i.test(colour) && /Mở file/.test(without.text),
        [noted, colour, without.text],
      );
      await page.context().close();
    });
  // ---- W: how the parts of a chart look
  const looks = () =>
    suite("W", async () => {
      const page = await openPage(1366, 768);
      const wait = (time = 250) => page.waitForTimeout(time);
      await see(page, "imr");
      await wait(500);
      const results = await page.textContent("#stats");
      await page.click("#ribbonTabs [data-tab=chart]");
      await page.click("#ribbon [data-command=note]");
      await page.fill("#chartEdit [name=text]", "Đổi cuộn {lô 2}");
      await page.fill("#chartEdit [name=size]", "20");
      for (const name of ["bold", "italic", "underline"]) await page.check(`#chartEdit [name=${name}]`);
      await page.fill("#chartEdit [name=color]", "#c62828");
      await page.check("#chartEdit [name=has-fill]");
      await page.uncheck("#chartEdit [name=arrow]");
      await page.click("#chartEdit [type=submit]");
      await wait();
      const note = () =>
        page.evaluate(() => {
          const index = chart.layout.annotations.findIndex((item) => item.name === "spc-note");
          const item = chart._fullLayout.annotations[index];
          return [
            item.text,
            item.font.size,
            item.font.weight,
            item.font.style,
            item.font.lineposition,
            item.font.color,
            item.bgcolor,
            item.showarrow,
          ].join();
        });
      const styled = await note();
      await page.click("#ribbon [data-command=line]");
      await page.fill("#chartEdit [name=value]", "50.2");
      await page.fill("#chartEdit [name=width]", "4");
      await page.fill("#chartEdit [name=color]", "#54954f");
      await page.selectOption("#chartEdit [name=dash]", "dash");
      await page.click("#chartEdit [type=submit]");
      await wait();
      const line = () =>
        page.evaluate(() => {
          const { color, width, dash } = chart.layout.shapes.find((shape) => shape.name === "spc-line").line;
          return [color, width, dash].join();
        });
      const drawn = await line();
      check(
        "W1",
        "A note takes size, colour, bold, italic, underline, fill and arrow; a line colour, width and style",
        styled === "Đổi cuộn {lô 2},20,bold,italic,under,#c62828,#fff4cc,false" && drawn === "#54954f,4,dash",
        [styled, drawn],
      );
      const look = (part, inputs) =>
        page.selectOption("#fmtPart", part).then(async () => {
          for (const [id, value] of Object.entries(inputs)) {
            const isSelect = await page.evaluate(
              (id) => document.getElementById(id).tagName === "SELECT",
              id,
            );
            await (isSelect ? page.selectOption("#" + id, value) : page.fill("#" + id, value));
            await page.press("#" + id, "Tab");
            await wait(60);
          }
        });
      await page.click("#tabLook");
      await look("chart", { "look-chart-font": "serif", "look-chart-plotFill": "#f5f5f5" });
      await look("title", {
        "look-title-textSize": "22",
        "look-title-textFace": "bold",
        "look-title-align": "left",
      });
      await look("y", {
        "look-y-step": "4",
        "look-y-digits": "1",
        "look-y-tickSize": "15",
        "look-y-lineWidth": "3",
        "look-y-grid": "off",
      });
      await look("limits", {
        "look-limits-color": "#c62828",
        "look-limits-width": "3",
        "look-limits-dash": "dot",
      });
      await look("center", { "look-center-color": "#54954f" });
      await look("legend", { "look-legend-size": "17", edLegend: "topleft" });
      await look("series:all", { edWidth: "4", edSize: "9" });
      await look("series:1", { edWidth: "2", edShape: "hv", edEdge: "#1c1c1c", edOpacity: "50" });
      await wait();
      const figure = () =>
        page.evaluate(() => {
          const full = chart._fullLayout;
          const kinds = (kind) =>
            chart.layout.shapes
              .filter((shape) => SPCLook.kindOfLine(shape) === kind)
              .map((shape) => shape.line.color + shape.line.width + shape.line.dash)
              .filter((item, index, all) => all.indexOf(item) === index)
              .join("/");
          return [
            /Times/.test(full.font.family),
            full.plot_bgcolor,
            full.title.font.size + full.title.font.weight + full.title.x,
            [full.yaxis.dtick, full.yaxis.tickformat, full.yaxis.tickfont.size, full.yaxis.linewidth].join(
              " ",
            ),
            full.yaxis.showgrid,
            full.legend.font.size + "/" + full.legend.x,
            kinds("limits"),
            kinds("center").startsWith("#54954f"),
            chart._fullData.map((trace) => trace.line.width + "/" + trace.marker.size).join(" "),
            chart._fullData[1].line.shape + chart._fullData[1].opacity,
          ].join("|");
        });
      const wanted = "true|#f5f5f5|22bold0|4 .1f 15 3|false|17/0.02|#c628283dot|true|4/9 2/9|hv0.5";
      const set = await figure();
      const marked = await page.evaluate(() => new Set(chart.data[0].marker.color).size);
      check(
        "W2",
        "Format: text, axes, limit lines, legend, one series and all series take what is set; red points stay red",
        set === wanted && marked > 1 && (await page.textContent("#stats")) === results,
        [set, marked],
      );
      await page.click("#undo");
      await wait();
      const undone = await figure();
      await page.click("#redo");
      await wait();
      await page.click("#saveChart");
      await page.reload();
      await wait(600);
      await see(page, "imr");
      await wait(500);
      check(
        "W3",
        "The look is undone, done again, saved and there after the page is opened anew",
        undone !== wanted &&
          (await figure()) === wanted &&
          (await note()) === styled &&
          (await line()) === drawn,
        [undone, await figure()],
      );
      await page.click("#tabLook");
      await page.selectOption("#fmtPart", "y");
      await page.fill("#look-y-step", "0.0001");
      await page.press("#look-y-step", "Tab");
      await wait();
      const ticks = await page.evaluate(() => document.querySelectorAll("#chart .ytick").length);
      await page.click('.fmt[data-part="y"] label:has(#look-y-step) .autoTag');
      await wait();
      const automatic = await page.evaluate(() => SPCEditor.look("y.step") === undefined);
      await page.selectOption("#fmtPart", "notes");
      await page.click("#noteList .itemName");
      const reopened = await page.evaluate(() => {
        const field = (name) => document.querySelector(`#chartEdit [name=${name}]`);
        return [
          field("text").value,
          field("size").value,
          field("bold").checked,
          field("arrow").checked,
        ].join();
      });
      await page.keyboard.press("Escape");
      await page.click("#noteList .iconBtn");
      await wait();
      check(
        "W4",
        "A step far too small does no harm; back to automatic; notes are edited and removed in their list",
        ticks < 60 &&
          automatic &&
          reopened === "Đổi cuộn {lô 2},20,true,false" &&
          (await page.inputValue("#annot")) === "",
        [ticks, automatic, reopened],
      );
      await page.context().close();
    });
  // ---- S: saving the changes of a chart
  const saving = () =>
    suite("S", async () => {
      const page = await openPage(1366, 768);
      const wait = (time = 350) => page.waitForTimeout(time);
      const goTo = async (type) => {
        await page.evaluate((type) => SPCMenu.go(type), type);
        await wait();
      };
      const asked = () => page.isVisible("#saveDlg");
      const now = () =>
        page.evaluate(() => ({
          type: document.getElementById("type").value,
          range: chart._fullLayout.yaxis.range,
          axis: chart._fullLayout.yaxis.title.text,
          notes: (chart.layout.annotations || []).filter((item) => item.showarrow).map((item) => item.text),
          noteX: (chart.layout.annotations || []).filter((item) => item.showarrow).map((item) => item.x),
          width: chart.data[0].line?.width,
          points: chart.data[0].y.length,
          dirty: SPCSave.isDirty(),
          ready: saveChart.getAttribute("aria-disabled") === "false",
        }));
      await see(page, "imr");
      await wait(500);
      const start = await now();
      await page.click("#tabLook");
      await page.selectOption("#fmtPart", "y");
      await page.fill("#ymin", "40");
      await page.fill("#ymax", "60");
      await page.fill("#yLabel", "Tên mới");
      await page.selectOption("#fmtPart", "notes");
      await page.click('.fmt[data-part="notes"] summary');
      await page.fill("#annot", "8; 54; Thử");
      await page.selectOption("#fmtPart", "series:0");
      await page.fill("#edWidth", "5");
      await page.press("#edWidth", "Tab");
      await wait();
      const edited = await now();
      await goTo("box");
      const question = (await asked()) && (await page.textContent("#saveText"));
      await page.click("#saveCancel");
      await wait(100);
      const cancelled = await now();
      check(
        "S2",
        "Leaving a changed chart asks, names the changes, and Cancel stays with everything kept",
        !start.ready &&
          edited.ready &&
          /giới hạn trục/.test(question) &&
          /ghi chú/.test(question) &&
          cancelled.type === "imr" &&
          cancelled.notes.join() === "Thử",
        question,
      );
      const isKept = (state) =>
        state.range.join() === "40,60" &&
        state.axis === "Tên mới" &&
        state.notes.join() === "Thử" &&
        state.width === 5 &&
        !state.dirty;
      await goTo("box");
      await page.click("#saveYes");
      await wait();
      const other = await now();
      await goTo("imr");
      check(
        "S3",
        "Save: axis, names, notes and series come back; nothing leaks to the other chart",
        other.type === "box" && !other.notes.length && other.axis !== "Tên mới" && isKept(await now()),
        other.notes,
      );
      await page.selectOption("#fmtPart", "y");
      await page.fill("#ymax", "90");
      await wait();
      await goTo("box");
      await page.click("#saveDrop");
      await wait();
      await goTo("imr");
      check("S4", "Discard: the chart is as it was saved", isKept(await now()));
      await page.reload();
      await wait(600);
      await see(page, "imr");
      await wait(500);
      check("S5", "Saved changes are there after the page was closed and opened", isKept(await now()));
      const note = await page.locator("#chart .annotation").first().boundingBox();
      await page.mouse.move(note.x + note.width / 2, note.y + note.height / 2);
      await page.mouse.down();
      await page.mouse.move(note.x + 90, note.y + 20, { steps: 6 });
      await page.mouse.up();
      await wait();
      const moved = await now();
      await page.keyboard.press("Control+s");
      await goTo("box");
      await goTo("imr");
      const movedKept = await now();
      check(
        "S6",
        "A note moved by hand is saved at its new place with Ctrl+S",
        moved.dirty && moved.noteX[0] !== 8 && movedKept.noteX[0] === moved.noteX[0] && !movedKept.dirty,
        [moved.noteX, movedKept.noteX],
      );
      const area = await page.locator("#chart .nsewdrag").first().boundingBox();
      await page.click("[data-view=zoom]");
      await page.mouse.move(area.x + 40, area.y + 20);
      await page.mouse.down();
      await page.mouse.move(area.x + 240, area.y + 90, { steps: 5 });
      await page.mouse.up();
      await wait(500);
      const zoomed = await now();
      await page.click("#saveChart");
      await wait();
      await goTo("box");
      const quiet = !(await asked());
      await goTo("imr");
      const zoomKept = await now();
      check(
        "S7",
        "A zoomed view can be saved; only zooming is no reason to ask",
        zoomed.ready &&
          !zoomed.dirty &&
          quiet &&
          zoomKept.range.every((value, index) => Math.abs(value - zoomed.range[index]) < 0.2),
        zoomKept.range,
      );
      await page.click("#tabData");
      const table = await page.inputValue("#paste");
      await page.fill("#paste", table.replace("50.2", "45"));
      await wait();
      const corrected = await now();
      await page.click("#saveChart");
      await page.reload();
      await wait(600);
      await see(page, "imr");
      await wait(500);
      const value = await page.evaluate(() => chart.data[0].y[0]);
      check(
        "S8",
        "Editing the sample table keeps the chart as it is set; the table is saved too",
        corrected.type === "imr" && corrected.width === 5 && value === 45,
        value,
      );
      await page.click("#tabLook");
      await page.selectOption("#fmtPart", "title");
      await page.fill("#title", "Chưa lưu");
      await wait();
      await page.setInputFiles("#file", CSV);
      await wait();
      const fileAsked = await asked();
      await page.click("#saveDrop");
      await wait(700);
      const loaded = await page.evaluate(() => [
        document.getElementById("title").value,
        /40/.test(dataInfo.textContent),
      ]);
      check(
        "S9",
        "Opening a file asks first; after Discard the new data starts clean",
        fileAsked && loaded[0] === "" && loaded[1] && !(await now()).dirty,
        loaded,
      );
      await page.click("#ribbonTabs [data-tab=chart]");
      const style = async (command) => {
        await page.click("#ribbonTabs [data-tab=chart]");
        await page.click("#ribbon [data-command=template]");
        await page.click(`#chartMenu button:has-text("${command}")`);
        await wait();
      };
      await goTo("imr");
      await page.click("#tabLook");
      await page.selectOption("#fmtPart", "title");
      await page.fill("#title", "Mẫu A");
      await style("Lưu mẫu");
      await goTo("hist");
      await page.click("#saveDrop");
      await wait();
      await style("Áp dụng mẫu");
      const styled = await page.evaluate(() => [
        document.getElementById("type").value,
        document.getElementById("title").value,
        SPCSave.isDirty(),
      ]);
      check(
        "S11",
        "A style applied to another chart counts as an unsaved change",
        styled.join() === "imr,Mẫu A,true",
        styled,
      );
      await page.click("#saveChart");
      let warned = "";
      page.on("dialog", (dialog) => {
        warned = dialog.type();
        dialog.accept();
      });
      await page.click("#tabLook");
      await page.selectOption("#fmtPart", "title");
      await page.fill("#title", "Chưa lưu");
      await page.reload();
      check("S10", "Closing the page with unsaved changes warns", warned === "beforeunload", warned);
      await page.context().close();
    });
  // ---- H: screens
  const screens = async (list) => {
    for (const [text, value, value2, touch] of list)
      await suite("H-" + text, async () => {
        const page = await openPage(value, value2, { touch });
        await see(page, "imr");
        await page.waitForTimeout(600);
        const result = await page.evaluate(() => {
          const bounds = chart.getBoundingClientRect(),
            bounds2 = document.querySelector(".stage").getBoundingClientRect(),
            small = [
              ...document.querySelectorAll("button,select,input:not([type=checkbox]):not([type=color])"),
            ]
              .filter((item) => {
                const bounds = item.getBoundingClientRect();
                return (
                  bounds.width &&
                  bounds.height &&
                  getComputedStyle(item).visibility === "visible" &&
                  !item.closest("#chart") &&
                  bounds.height < 43.5 &&
                  !item.classList.contains("linkBtn")
                );
              })
              .map((validItem) => validItem.id || validItem.textContent.slice(0, 12));
          return {
            ov: document.documentElement.scrollWidth - innerWidth,
            cw: bounds.width,
            ch: bounds.height,
            fit: bounds.right <= bounds2.right + 1,
            small,
          };
        });
        // the chart may redraw once more on a slow machine: measure again and repeat the move, at most 3 times
        let number = -1;
        for (let step = 0; step < 3 && number !== 13; step++) {
          const result = await page.evaluate((value) => {
            window.__h = -1;
            chart.on("plotly_hover", (item) => {
              window.__h = item.points[0].pointNumber;
            });
            const pointCentre = () => {
              const bounds = chart.querySelectorAll(".points path")[13].getBoundingClientRect();
              return [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2];
            };
            if (pointCentre()[1] > value) chart.scrollIntoView();
            return pointCentre();
          }, value2);
          await page.mouse.move(result[0] - 30, result[1] + 30);
          await page.waitForTimeout(120);
          await page.mouse.move(result[0], result[1]);
          // on a phone the first move can already touch a neighbour, so wait for the point itself
          await page.waitForFunction(() => window.__h === 13, null, { timeout: 2000 }).catch(() => {});
          number = await page.evaluate(() => window.__h);
        }
        check(
          "H1-" + text,
          `${value}×${value2}: no sideways overflow, chart fits, hover hits the point`,
          result.ov <= 0 && result.fit && result.ch >= 370 && number === 13,
          `chart ${Math.round(result.cw)}×${Math.round(result.ch)} px, hover ${number}, overflow ${result.ov}`,
        );
        if (touch)
          check(
            "H2-" + text,
            `${value}×${value2}: touch targets of at least 44 px`,
            !result.small.length,
            result.small,
          );
        if (value <= 1000) {
          await page.evaluate(() => scrollTo(0, 0));
          const panelReaches = (state) =>
            page.waitForSelector("#pSet", { state, timeout: 3000 }).then(
              () => true,
              () => false,
            );
          await page.click("#sideOpen");
          const panelReachesResult = await panelReaches("visible");
          await page.waitForTimeout(250);
          await page.click("#sideClose");
          const panelReachesResult2 = await panelReaches("hidden");
          check(
            "H3-" + text,
            "The settings drawer opens and closes",
            panelReachesResult && panelReachesResult2,
            `open ${panelReachesResult}, close ${panelReachesResult2}`,
          );
        }
        if (text === "tv" || text === "4k") {
          await page.click("#present");
          await page.waitForTimeout(700);
          const result = await page.evaluate(() => {
            const bounds = chart.getBoundingClientRect();
            return {
              side: getComputedStyle(document.querySelector(".side")).display,
              h: bounds.height / innerHeight,
              f: parseFloat(getComputedStyle(stats).fontSize),
            };
          });
          await page.screenshot({ path: path.join(__dirname, "present-" + text + ".png") });
          await page.click("#presentExit");
          await page.waitForTimeout(400);
          check(
            "H4-" + text,
            "Presentation: chart and result only, large text, can be closed",
            result.side === "none" && result.h > 0.7 && result.f >= 20 && (await page.isVisible("#ribbon")),
            `text ${result.f} px, chart height ${Math.round(result.h * 100)}%`,
          );
        }
        await page.context().close();
      });
  };
  // ---- I
  const misc = () =>
    suite("I", async () => {
      const fileSync = fs.readFileSync(path.resolve(process.argv[2]), "utf8");
      check(
        "I1",
        "A single file, no external files",
        !/<script[^>]+src=|<link[^>]+stylesheet/.test(fileSync),
        (fileSync.length / 1e6).toFixed(1) + " MB",
      );
      let page = await openPage();
      const own = await page.evaluate(() => {
        const copy = document.documentElement.cloneNode(true);
        copy.querySelector("#licDlg").remove();
        [...copy.querySelectorAll("script")]
          .filter((item) => item.textContent.length > 4e5)
          .forEach((validItem) => validItem.remove());
        return copy.outerHTML;
      });
      const match =
        own.match(
          /[\w.+-]+@[\w-]+\.(?:com|vn|net|org)\b|script\.google[\w./]*|zalo\.me|(?:github\.com|github\.io)\b[\w./-]*|[\w-]+\.github\.io/gi,
        ) || [];
      check(
        "I2",
        "No contact details or GitHub links (except authors named in library licences)",
        !match.length && own.length > 5e5,
        match.length ? match : `scanned ${(own.length / 1e6).toFixed(1)} MB of app code`,
      );
      await page.context().close();
      page = await openPage(1440, 900, { time: "2040-01-01T10:00:00" });
      await see(page, "imr");
      const drawn = await page.evaluate(() => !!chart.data?.length);
      const shown = await page.evaluate(() => document.body.innerText);
      await page.click("#helpOpen");
      check(
        "I3",
        "No time limit: every function works in 2040, no trial notice",
        drawn &&
          (await page.isVisible("main")) &&
          (await page.isVisible("#helpDlg")) &&
          !/dùng thử|bản thử|hết hạn|gia hạn|\btrial\b|expired/i.test(shown),
      );
      await page.evaluate(() => {
        localStorage.clear();
        localStorage.setItem("veNhanhDuAn", '{"at":"sat"}');
        localStorage.setItem("veNhanhMau", "old");
        localStorage.setItem("spc-tracker-template", "new");
      });
      await page.reload();
      await page.waitForTimeout(400);
      const kept = await page.evaluate(() => [
        localStorage.getItem("spc-tracker-project"),
        localStorage.getItem("spc-tracker-template"),
        localStorage.getItem("veNhanhDuAn"),
        localStorage.getItem("veNhanhMau"),
      ]);
      check(
        "I4",
        "Settings saved by 0.0.1 are kept under the new names",
        kept[0]?.includes("sat") && kept[1] === "new" && kept[2] === null && kept[3] === null,
        kept,
      );
      await page.context().close();
    });
  // ---- Y: accessibility, WCAG 2.2 A and AA, checked by axe-core
  const accessible = () =>
    suite("Y", async () => {
      const axe = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
      const states = [
        ["empty", () => {}],
        ["chart", () => SPCApp.showExample("imr")],
        ["table chart", () => SPCApp.showExample("heatmap")],
        ["format tab", () => document.getElementById("tabLook").click()],
        ["help", () => SPCUI.help("look")],
        ["search", () => document.getElementById("findOpen").click()],
        ...["tasks", "project", "examples", "ai", "profile"].map((name) => [
          name,
          (name) => SPCUI.tool(name),
        ]),
      ];
      const faults = [];
      for (const [width, language] of [
        [1366, "vi"],
        [390, "en"],
      ]) {
        const page = await openPage(width, 800, { bypassCSP: true });
        await page.evaluate((code) => document.querySelector(`[data-lang=${code}]`).click(), language);
        await page.addScriptTag({ content: axe });
        for (const [name, action] of states) {
          await page.evaluate(() =>
            document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close()),
          );
          await page.evaluate(action, name);
          await page.waitForTimeout(300);
          const found = await page.evaluate(async () => {
            const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
            const result = await window.axe.run(document, { runOnly: tags });
            return result.violations.map((fault) => `${fault.id} ${fault.nodes[0].target}`);
          });
          faults.push(...found.map((fault) => `${width} ${name}: ${fault}`));
          if (name === "chart" && !(await page.getAttribute(".plot", "aria-label")))
            faults.push("no chart name");
        }
        await page.context().close();
      }
      check("Y1", "No WCAG 2.2 A or AA fault found by axe-core", !faults.length, faults);
    });
  // ---- T: the accuracy check in the Help window
  const validation = () =>
    suite("T", async () => {
      const page = await openPage(1366, 768);
      await page.setInputFiles("#file", CSV);
      await page.waitForTimeout(300);
      const before = await page.innerText("#stats");
      const openCheck = async () => {
        await page.evaluate(() => SPCUI.help("verify"));
        await page.click("#validationRun");
        await page.waitForSelector("#validationSave:not([hidden])", { timeout: 60000 });
        return page.textContent("#validationState");
      };
      const verdict = await openCheck();
      const [file] = await Promise.all([page.waitForEvent("download"), page.click("#validationSave")]);
      const report = fs.readFileSync(await file.path(), "utf8");
      await page.evaluate(() => helpDlg.close());
      const { version } = require("../package.json");
      check(
        "T1",
        "Accuracy check: every item matches, the report names version and sources, the open chart stays",
        /^Khớp: \d{3} mục/.test(verdict) &&
          report.includes(version) &&
          /NIST StRD/.test(report) &&
          /AIAG MSA/.test(report) &&
          !/Không khớp/.test(report) &&
          (await page.innerText("#stats")) === before,
        verdict,
      );
      // a wrong formula must be reported
      await page.evaluate(() => {
        const { xbar } = Spc;
        Spc.xbar = (...parameters) => {
          const result = xbar(...parameters);
          for (const key of Object.keys(result)) {
            if (typeof result[key] === "number") result[key] *= 1.001;
          }
          return result;
        };
        const { anova } = Extra.stats;
        Extra.stats.anova = (groups) => ({ ...anova(groups), f: anova(groups).f * (1 + 1e-6) });
      });
      const faulty = await openCheck();
      check("T2", "Accuracy check: a wrong formula is reported", /không khớp/.test(faulty), faulty);
      await page.context().close();
    });
  // ---- P: project files and drafts; X: large tables and the background worker
  const scenarios = require("./project.js");
  const faultList = (id, name, found) => check(id, name, !found.length, found.join(" | "));
  const projects = () =>
    suite("P", async () => {
      const [page, other] = [await openPage(), await openPage()];
      const { found, text } = await scenarios.roundTrip(page, other);
      faultList("P1", "A project file brings back data, steps, charts and report in another browser", found);
      await other.close();
      const third = await openPage();
      faultList(
        "P2",
        "Damaged, foreign and newer project files are refused; changed ones and other results are reported",
        await scenarios.badFiles(third, text),
      );
      await third.close();
      faultList("P4", "Saving again writes to the same file without asking", await scenarios.sameFile(page));
      await page.context().close();
    });
  const drafts = () =>
    suite("P-draft", async () => {
      const folder = fs.mkdtempSync(path.join(require("os").tmpdir(), "spc-"));
      let context = null;
      const start = async () => {
        context = await chromium.launchPersistentContext(folder, {
          viewport: { width: 1440, height: 900 },
          env: ENV,
        });
        const [page] = context.pages();
        page.on("pageerror", (item) => pageErrors.push(item.message));
        await page.goto(FILE);
        await page.waitForTimeout(400);
        return page;
      };
      const found = await scenarios.draft(await start(), async () => (await context.close(), start()));
      await context.close();
      fs.rmSync(folder, { recursive: true });
      faultList("P3", "The browser is closed without saving: the draft brings everything back", found);
    });
  const windows = require("./windows.js");
  const trace = require("./trace.js");
  const alone = (id, name, scenario) => () =>
    suite(id, async () => {
      const page = await openPage(1440, 900, { realTime: true });
      faultList(id, name, await scenario(page));
      await page.context().close();
    });
  const reliable = [
    () =>
      suite("S12", async () => {
        const page = await openPage(1440, 900, { realTime: true });
        const second = await page.context().newPage();
        second.on("pageerror", (item) => pageErrors.push(item.message));
        await second.goto(FILE);
        await second.waitForTimeout(400);
        faultList(
          "S12",
          "Two windows: each keeps what the other saved; the same chart follows or asks",
          await windows.twoWindows(page, second),
        );
        await page.context().close();
      }),
    alone(
      "S13",
      "Delete the data on this computer: asks, deletes all of it, keeps the open work",
      windows.forget,
    ),
    alone("I7", "An error of the chart library does not stay for the next charts", windows.recovery),
    alone("F11", "A file that is no table is refused, the old data stay", windows.notTables),
    alone(
      "Y2",
      "Points out of limits: another shape, words for screen readers and in the files",
      windows.alarms,
    ),
    alone("S14", "Change log: data and saved charts with both values; not examples, not looking", trace.log),
    () =>
      suite("S15", async () => {
        const [page, other] = [await openPage(), await openPage()];
        faultList(
          "S15",
          "The change log is in the project file, goes on there, and comes into CSV, HTML and Word",
          await trace.logInFiles(page, other),
        );
        await Promise.all([page, other].map((item) => item.context().close()));
      }),
    alone("Y3", "The start asks three questions; the ribbon works with the arrow keys", trace.start),
    alone("U7", "Letters, words and lines further apart: nothing is cut off", trace.wideText),
    alone("T3", "Signs < and > stay as they are, tags of the user are not tags", windows.signs),
  ];
  const tables = () =>
    suite("P-tables", async () => {
      const [page, other] = [await openPage(), await openPage()];
      faultList(
        "P5",
        "Projects with unusual tables: lines above, no names, decimal commas, uneven rows, merged files",
        await scenarios.oddTables(page, other),
      );
      await Promise.all([page, other].map((item) => item.context().close()));
    });
  // ---- Z: the added languages and the File page (tests/languages.js)
  const languages = require("./languages.js");
  const screensIn = {};
  const inLanguage = (language, part) => () =>
    suite("Z-" + language + part, async () => {
      const page = await openPage();
      const found = await languages.collect(page, language, part, 2);
      screensIn[language] = { ...screensIn[language], ...found };
      await page.context().close();
    });
  const added = () =>
    suite("Z", async () => {
      const [page, other] = [await openPage(), await openPage()];
      faultList(
        "Z3",
        "Names of the user stay as typed in Japanese, Chinese and Korean",
        await languages.userNames(page),
      );
      faultList(
        "Z4",
        "Words in Japanese, Chinese and Korean find charts and commands",
        await languages.search(page),
      );
      await page.context().close();
      const third = await openPage();
      faultList(
        "Z5",
        "A project with a report in Japanese opens again in another browser",
        await languages.project(third, other),
      );
      await Promise.all([third, other].map((item) => item.context().close()));
    });
  const axisLabels = () =>
    suite("D-axis", async () => {
      const page = await openPage();
      const labels = async (type, axis) => {
        await page.evaluate((type) => {
          SPCApp.open(type);
          SPCApp.showExample(type);
        }, type);
        await page.waitForTimeout(400);
        return page.evaluate(
          (axis) =>
            [...document.querySelectorAll(`#chart .${axis}tick text`)]
              .filter((item) => item.textContent && getComputedStyle(item).display !== "none")
              .map((item) => item.textContent),
          axis,
        );
      };
      const shares = await labels("pareto", "y2");
      check(
        "D5",
        "Pareto: the share axis has round values",
        shares.join() === "0%,20%,40%,60%,80%,100%",
        shares,
      );
      const names = await labels("parallel", "x");
      check(
        "D6",
        "Parallel coordinates: every axis has its name, the outer ones too",
        names.length === 5,
        names,
      );
      await page.context().close();
    });
  const filePage = () =>
    suite("Z-file", async () => {
      const page = await openPage();
      faultList(
        "Z6",
        "The File page opens by button, Ctrl+O and search, and shows what is open",
        await languages.filePage(page),
      );
      await page.context().close();
    });
  const WORKER_PARTS = 2;
  const workerFaults = [];
  let workerCount = 0;
  const background = (part) => () =>
    suite("X", async () => {
      const page = await openPage(1440, 900, { realTime: true });
      const { found, count } = await scenarios.inWorker(page, part, WORKER_PARTS);
      workerFaults.push(...found);
      workerCount += count;
      await page.context().close();
    });
  const largeTable = () =>
    suite("X-large", async () => {
      const page = await openPage();
      faultList(
        "X2",
        "30,000 rows: fewer markers, the same results, all points when zoomed in, the work can be stopped",
        await scenarios.large(page),
      );
      await page.context().close();
    });
  // independent scenarios, each on pages of its own; the long ones first, so that all workers end together
  const jobs = [
    ...Array.from({ length: PARTS }, (_, part) => () => suite("A", () => calc(part))),
    ...[0, 1, 2].flatMap((part) => ["vi", "en"].map((language) => () => examples(language, part, 3))),
    ...Array.from({ length: 4 }, () => options),
    ...Array.from({ length: WORKER_PARTS }, (_, part) => background(part)),
    ...["en", "ja", "zh", "ko"].flatMap((language) => [0, 1].map((part) => inLanguage(language, part))),
    added,
    filePage,
    axisLabels,
    largeTable,
    projects,
    ...reliable,
    drafts,
    tables,
    independent,
    validation,
    accessible,
    direct,
    saving,
    menu,
    articles,
    looks,
    searching,
    work,
    commands,
    known,
    layout,
    naming,
    misc,
    data,
    () =>
      screens([
        ["hd", 1280, 720],
        ["laptop", 1366, 768],
        ["fhd", 1920, 1080],
        ["tv", 1920, 1080],
      ]),
    () =>
      screens([
        ["2k", 2560, 1440],
        ["4k", 3840, 2160],
        ["tablet-landscape", 1280, 800, 1],
        ["tablet-portrait", 800, 1280, 1],
        ["phone", 390, 844, 1],
      ]),
  ];
  const worker = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) await job();
  };
  // more scenarios at once than cores gives no speed, only pages that stand still for many seconds
  const workers = Math.max(2, Math.min(6, require("os").availableParallelism()));
  await Promise.all(Array.from({ length: workers }, worker));
  check(
    "L1",
    "Every chart draws its own example in both languages; answers of the cases match the results",
    !exampleFaults.length,
    exampleFaults.slice(0, 12).join(" | "),
  );

  check(
    "X1",
    "Every chart gives the same results and figure when it is calculated in the background",
    workerCount > 140 && !workerFaults.length,
    workerFaults.length ? workerFaults.join(", ") : workerCount + " charts",
  );

  const addedFaults = ["ja", "zh", "ko"].map((language) =>
    [screensIn.en, screensIn[language]].every((found) => Object.keys(found || {}).length > 170)
      ? languages.compare(language, screensIn[language], screensIn.en)
      : { texts: [language + " did not run"], numbers: [language + " did not run"] },
  );
  faultList(
    "Z1",
    "Every chart in Japanese, Chinese and Korean: no text without a translation",
    addedFaults.flatMap(({ texts }) => texts),
  );
  faultList(
    "Z2",
    "Every chart in Japanese, Chinese and Korean: the same numbers and figure as in English",
    addedFaults.flatMap(({ numbers }) => numbers),
  );

  const sorted = (entries) =>
    Object.fromEntries(Object.entries(entries).sort(([a], [b]) => (a < b ? -1 : 1)));
  // an incomplete run must not become the baseline
  if (MAKE_OPTIONS && list.every((item) => item.id !== "O")) {
    fs.writeFileSync(OPTIONS, JSON.stringify(sorted(answered), null, 1) + "\n");
    console.log("options baseline", Object.values(answered).flatMap(Object.keys).length);
  }
  const expectedAnswers = fs.existsSync(OPTIONS) ? JSON.parse(fs.readFileSync(OPTIONS, "utf8")) : {};
  const otherAnswers = [];
  let answerCount = 0;
  for (const type of new Set([...Object.keys(expectedAnswers), ...Object.keys(answered)])) {
    const [expected, found] = [expectedAnswers[type] || {}, answered[type] || {}];
    for (const name of new Set([...Object.keys(expected), ...Object.keys(found)])) {
      answerCount++;
      if (expected[name] === found[name]) continue;
      const same = (from) => expected[name]?.slice(from, from + 8) === found[name]?.slice(from, from + 8);
      otherAnswers.push(`${type} ${name}: ${same(0) ? "figure" : "statistics"}`);
    }
  }
  check(
    "O1",
    "Every value of every option gives the known result",
    answerCount > 1500 && !otherAnswers.length,
    otherAnswers.length ? `${otherAnswers.length}: ${otherAnswers.join(", ")}` : answerCount + " results",
  );
  check(
    "O2",
    "No option ends in an unexpected error or shows NaN, undefined or Infinity, and every scenario changes the chart",
    !broken.length,
    broken,
  );

  const ids = Object.keys(out),
    diff = ids.filter((id) => {
      const baseEntry = base[id],
        outEntry = out[id];
      return (
        !baseEntry ||
        FIELDS.some((field) => norm(baseEntry[field]) !== norm(outEntry[field])) ||
        baseEntry.n !== outEntry.n
      );
    });
  check(
    "A1",
    "Every chart type opens with sample data",
    ids.length === Object.keys(base).length &&
      ids.every((id) => out[id].n > 0 || (base[id].n === 0 && out[id].stats)),
    ids.length + " types",
  );
  check("A2", "Results match the baseline", !diff.length, diff.join(" "));
  const dirtyBad = ids.filter((id) => out[id].dirty);
  check("S1", "No chart type counts as changed before the user changes it", !dirtyBad.length, dirtyBad);
  check("G3", "Chart help has content for every type", !helpBad.length, helpBad.join(" "));
  check(
    "W5",
    "The same look on every chart: all of them draw and no result changes",
    styled.length === ids.length && !styleBad.length,
    styleBad.length ? styleBad : styled.length + " charts",
  );
  const menuBad = ids.filter((id) => out[id].menu.length).map((id) => id + ": " + out[id].menu);
  check(
    "K8",
    "Every chart: at most 12 commands, at most 28 characters, only supported ones",
    !menuBad.length,
    menuBad.join(" | "),
  );
  const lookBad = ids.filter((id) => out[id].look.length).map((id) => id + ": " + out[id].look.slice(0, 3));
  check(
    "J1",
    "Every chart: one font, text of 12 px or more, colours from the palette, no red limit lines, no label on the frame",
    !lookBad.length,
    lookBad.join(" | "),
  );
  check(
    "H5",
    "No type makes the page overflow sideways (1440 px)",
    ids.every((id) => out[id].ov <= 0),
  );
  check("I5", "No JavaScript errors", !pageErrors.length, [...new Set(pageErrors)].slice(0, 4).join(" | "));
  check("I6", "No network calls in normal use", !net.length, net.slice(0, 3));
  if (process.env.DIFF)
    for (const index of diff.slice(0, +process.env.DIFF))
      for (const field of FIELDS)
        if (norm(base[index][field]) !== norm(out[index][field])) {
          const expected = norm(base[index][field]),
            actual = norm(out[index][field]);
          let counter = 0;
          while (expected[counter] === actual[counter]) counter++;
          console.log(
            "DIFF",
            index,
            field,
            "\n  -",
            expected.slice(Math.max(0, counter - 20), counter + 90),
            "\n  +",
            actual.slice(Math.max(0, counter - 20), counter + 90),
          );
        }
  list.sort((first, second) => first.id.localeCompare(second.id, "en", { numeric: true }));
  for (const context of list)
    console.log(
      (context.pass ? "PASS " : "FAIL ") +
        context.id.padEnd(22) +
        context.name +
        (context.note ? "  [" + context.note + "]" : ""),
    );
  const failedCount = list.filter((item) => !item.pass).length;
  console.log(`\nTotal: ${list.length} checks, passed ${list.length - failedCount}, failed ${failedCount}`);
  process.exitCode = failedCount ? 1 : 0;
})();
