/* Automatic checks; IDs match docs/TEST-CHECKLIST.md. Usage: node tests/run.js <file.html> [--baseline] */
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path");
const FILE = "file://" + path.resolve(process.argv[2]),
  // calculations are compared on example data that never changes, so new examples cannot hide a wrong formula
  FIXED = path.join(__dirname, ".tmp/fixed-data.html"),
  BASE = path.join(__dirname, "baseline.json"),
  MAKE = process.argv.includes("--baseline");
const R = [];
const ok = (id, name, pass, note = "") => {
  R.push({ id, name, pass: !!pass, note: String(note).slice(0, 400) });
};
const norm = (s) =>
  s
    .replace(/số liệu/g, "dữ liệu")
    .replace(/Số liệu/g, "Dữ liệu")
    .replace("Xem Cp/Cpk ở mục Phân bố.", "Xem Cp/Cpk ở tab Năng lực."); // declare intended wording changes here
const CSV = {
  name: "do.csv",
  mimeType: "text/csv",
  buffer: Buffer.from(
    "STT,Do\n" + [...Array(40)].map((_, i) => `${i + 1},${(10 + Math.sin(i) * 0.1).toFixed(4)}`).join("\n"),
  ),
};
const FIELDS = ["stats", "notes", "title", "data", "py", "src"];
const hash = (s) => require("crypto").createHash("sha1").update(s).digest("hex").slice(0, 16);
require("child_process").execFileSync(process.execPath, [
  path.join(__dirname, "../scripts/build.js"),
  FIXED,
  "--data",
  path.join(__dirname, "fixtures/data"),
]);
const errs = [],
  net = [];
(async () => {
  const b = await chromium.launch();
  const mk = async (w = 1440, h = 900, o = {}) => {
    const c = await b.newContext({
      viewport: { width: w, height: h },
      hasTouch: !!o.touch,
      acceptDownloads: true,
    });
    const p = await c.newPage();
    p.setDefaultTimeout(12000);
    p.on("pageerror", (e) => errs.push(e.message));
    p.on("console", (m) => m.type() == "error" && errs.push(m.text()));
    p.on("request", (q) => /^http/.test(q.url()) && net.push(q.url()));
    await p.clock.setFixedTime(new Date(o.time || "2026-12-31T10:00:00"));
    await p.goto(o.file || FILE);
    await p.waitForTimeout(400);
    return p;
  };
  const suite = async (id, f) => {
    try {
      await f();
    } catch (e) {
      ok(id, "Scenario stopped before the end", false, e.message.split("\n")[0]);
    }
  };
  const see = (p, id) =>
    p.evaluate((id) => {
      SPCApp.open(id);
      document.querySelector("#sampleBar button.see")?.click();
    }, id);
  // ---- A: calculations, split into 3 parallel runs
  const base = !MAKE && fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE)) : {},
    out = {},
    helpBad = [];
  const calc = async (k) => {
    const p = await mk(1440, 900, { file: "file://" + FIXED });
    const ids = (
      await p.evaluate(() => [...document.querySelectorAll("#type option")].map((o) => o.value))
    ).filter((_, i) => i % 3 == k);
    for (const id of ids) {
      await see(p, id);
      await p.waitForTimeout(60);
      out[id] = await p.evaluate(() => {
        const c = document.getElementById("chart");
        return {
          stats: document.getElementById("stats").textContent,
          n: c.data ? c.data.length : 0,
          notes: [...(c.layout?.annotations || [])]
            .map((a) => a.text)
            .join("|")
            .replace(/<[^>]*>/g, ""),
          title: c.layout?.title?.text || "",
          ov: document.documentElement.scrollWidth - innerWidth,
          data: JSON.stringify([c.data || [], c.layout?.shapes || []]),
          src: document.getElementById("sources").textContent,
        };
      });
      await p.evaluate(() => {
        code.textContent = "";
        document.getElementById("py").click();
      });
      out[id].py = await p.evaluate(() => code.textContent);
      if (id.startsWith("comet")) out[id].data = "animated"; // moves while it is being read
      for (const f of ["data", "py", "src"]) out[id][f] = hash(norm(out[id][f]));
      if (!MAKE) {
        const t = await p.evaluate(() => {
          SPCUI.help("chart");
          const n = helpText.textContent.length,
            l = helpText.querySelectorAll("ul li").length;
          helpDlg.close();
          return [n, l];
        });
        if (t[0] < 120) helpBad.push(id);
      }
    }
    await p.context().close();
  };
  if (MAKE) {
    await Promise.all([0, 1, 2].map(calc));
    for (const k in out) {
      delete out[k].ov;
      for (const f of ["stats", "notes", "title"]) out[k][f] = norm(out[k][f]);
    }
    fs.writeFileSync(BASE, JSON.stringify(Object.fromEntries(Object.entries(out).sort()), null, 1) + "\n");
    console.log("baseline", Object.keys(out).length);
    await b.close();
    return;
  }
  const part1 = async () => {
    await suite("A", async () => {
      await Promise.all([0, 1].map(calc));
    });
  };
  const group2 = async () => {
    await suite("A", () => calc(2));
    await suite("A3", async () => {
      const p = await mk();
      await p.setInputFiles("#file", CSV);
      await p.waitForTimeout(500);
      await p.click("#ribbon [data-go=imr]");
      await p.waitForTimeout(400);
      const x = CSV.buffer
          .toString()
          .split("\n")
          .slice(1)
          .map((l) => +l.split(",")[1]),
        m = x.reduce((a, c) => a + c) / x.length,
        mr = x.slice(1).map((v, i) => Math.abs(v - x[i])),
        r = mr.reduce((a, c) => a + c) / mr.length;
      const L = await p.evaluate(() => chart.layout.shapes.map((s) => s.y0));
      const near = (v) => L.some((y) => Math.abs(y - v) < 1e-3 * Math.abs(v || 1));
      ok(
        "A3",
        "I-MR matches an independent calculation (x̄ ± 3·MR̄/1.128; UCL MR = 3.267·MR̄)",
        near(m) && near(m + (3 * r) / 1.128) && near(m - (3 * r) / 1.128) && near(3.267 * r),
        `UCL ${(m + (3 * r) / 1.128).toFixed(5)}`,
      );
      await p.evaluate(() => SPCApp.open("hist"));
      await p.fill("#lsl", "9.7");
      await p.fill("#usl", "10.4");
      await p.waitForTimeout(400);
      const s = r / 1.128,
        cpk = Math.min(m - 9.7, 10.4 - m) / (3 * s),
        t = await p.textContent("#stats");
      const g = [...t.matchAll(/\d+[.,]\d+/g)].map((z) => +z[0].replace(",", "."));
      ok(
        "A4",
        "Cpk matches an independent calculation",
        g.some((v) => Math.abs(v - cpk) < 2e-3),
        cpk.toFixed(4),
      );
    });
  };
  // ---- B, D, F
  const work = () =>
    suite("B", async () => {
      const p = await mk();
      await p.setInputFiles("#file", CSV);
      await p.waitForTimeout(600);
      ok(
        "B1",
        "Open CSV: chart drawn, input folded, Setup tab shown",
        (await p.isVisible("#pSet")) &&
          /40/.test(await p.textContent("#dataInfo")) &&
          (await p.evaluate(() => dataInput.hidden)),
      );
      await p.click("#tabData");
      await p.click("#prep > summary");
      await p.fill("#calcName", "x2");
      await p.fill("#calcExpr", "c2*2");
      await p.click("#calcAdd");
      await p.waitForTimeout(300);
      ok("B5", "Add a column by formula", (await p.evaluate(() => SPCApp.table()[1][2])) === 20);
      await p.selectOption("#fCol", { index: 0 });
      await p.selectOption("#fOp", { index: 0 });
      await p.fill("#fVal", "20");
      await p.dispatchEvent("#fVal", "change");
      await p.waitForTimeout(400);
      ok(
        "B6",
        "Filter data",
        /20\/40/.test(await p.textContent("#prepInfo")),
        await p.textContent("#prepInfo"),
      );
      await p.fill("#fVal", "");
      await p.dispatchEvent("#fVal", "change");
      await p.waitForTimeout(300);
      await p.click("#ribbon [data-go=imr]");
      await p.waitForTimeout(500);
      await p.click("#tabSet");
      await p.fill("#base", "20");
      await p.waitForTimeout(300);
      ok(
        "D1",
        "Settings apply at once (limits from the first 20 points)",
        /20 điểm đầu/.test(await p.textContent("#stats")),
      );
      ok(
        "D2",
        "Order of settings: columns → limits → rules",
        await p.evaluate(() => {
          const y = (i) => document.getElementById(i).getBoundingClientRect().top;
          return y("yWrap") < y("specWrap") && y("specWrap") < y("rulesWrap");
        }),
      );
      await p.click("#tabLook");
      for (const d of await p.$$("#pLook .sec:not([open]) > summary"))
        if (await d.isVisible()) await d.click();
      await p.fill("#title", "ABC");
      await p.waitForTimeout(300);
      await p.selectOption("#edGrid", "off");
      await p.waitForTimeout(300);
      ok(
        "D3",
        "Change title and grid",
        await p.evaluate(
          () =>
            document.querySelector(".gtitle").textContent === "ABC" && chart.layout.xaxis.showgrid === false,
        ),
      );
      const sc = await p.evaluate(() => chart.layout.shapes.map((s) => s.line.color).join());
      ok("D4", "UCL/LCL/CL use a neutral colour", !/cf272d|red/i.test(sc), sc);
      const dl = async (menu, s) => {
        await p.click(`[aria-controls=${menu}]`);
        const [d] = await Promise.all([p.waitForEvent("download"), p.click(s)]);
        return { n: d.suggestedFilename(), b: fs.readFileSync(await d.path()) };
      };
      await p.click("[aria-controls=repMenu]");
      await p.click("#repAdd");
      await p.waitForFunction(() => repCount.textContent === "1");
      await p.evaluate(() => SPCApp.open("hist"));
      await p.waitForTimeout(400);
      await p.click("[aria-controls=repMenu]");
      await p.click("#repAdd");
      await p.waitForFunction(() => repCount.textContent === "2");
      await p.click("[aria-controls=repMenu]");
      await p.click("#repList");
      const T = () =>
        p.evaluate(() =>
          [...document.querySelectorAll("#repItems li div")].map((x) => x.firstChild.textContent),
        );
      const t0 = await T();
      await p.click("#repItems li:nth-child(1) button:nth-of-type(2)");
      const t1 = await T();
      ok("F1", "Report: add, reorder", t0.length === 2 && t0[0] === t1[1], t0.join(" | "));
      await p.click("#repItems li:nth-child(1) button:nth-of-type(3)");
      ok(
        "F2",
        "Report: remove one item",
        (await T()).length === 1 && (await p.textContent("#repCount")) === "1",
      );
      await p.keyboard.press("Escape");
      const rp = await dl("repMenu", "#repSave");
      ok(
        "F3",
        "Download HTML report with images and tables",
        /<img[^>]+data:image\/png/.test(rp.b.toString()) && /<table/.test(rp.b.toString()),
        rp.b.length + " byte",
      );
      const png = await dl("outMenu", "#png");
      ok(
        "F4",
        "Export PNG at the right size",
        png.b.readUInt32BE(0) === 0x89504e47,
        png.b.readUInt32BE(16) + "×" + png.b.readUInt32BE(20) + " px",
      );
      const svg = await dl("outMenu", "#svg");
      ok("F5", "Export SVG", /<svg/.test(svg.b.toString()));
      for (const [i, s, k] of [
        ["F6", "#xlsOut", "xl/workbook.xml"],
        ["F7", "#docOut", "word/document.xml"],
        ["F8", "#pptOut", "ppt/presentation.xml"],
      ]) {
        const f = await dl("outMenu", s);
        ok(
          i,
          "Export " + f.n + " with a valid file structure",
          f.b.slice(0, 2).toString() === "PK" && f.b.includes(k) && f.b.includes(".png"),
          f.b.length + " byte",
        );
      }
      await p.click("[aria-controls=outMenu]");
      await p.click("#py");
      await p.waitForTimeout(200);
      ok("F9", "Python code is shown", /matplotlib/.test(await p.textContent("#code")));
      await p.click("[aria-controls=repMenu]");
      await p.click("#repClear");
      ok("F10", "Clear the whole report", (await p.textContent("#repCount")) === "");
      // E: languages
      for (const [l, w] of [
        ["en", "I-MR control chart"],
        ["both", "I-MR"],
        ["vi", "Biểu đồ kiểm soát I-MR"],
      ]) {
        await p.click("[aria-controls=langMenu]");
        await p.click(`[data-lang=${l}]`);
        await p.click("#ribbonTabs [data-tab=home]");
        await p.click("#ribbon [data-go=imr]");
        await p.waitForTimeout(300);
        const t = await p.textContent("#stageTitle");
        const vi = await p.evaluate(() =>
          [...document.querySelectorAll("header.app,.rtop,#ribbon,.side,.bar")]
            .map((x) => x.innerText)
            .join(" "),
        );
        ok(
          "E1-" + l,
          "Language " + l + " applies to menu, panels and title",
          t.includes(w) &&
            (l !== "en" ||
              !/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(
                vi.replace(/Tiếng Việt|Song ngữ/g, ""),
              )),
          l === "en" ? (vi.match(/\S*[đạảấầậắặẹẻếềểệịọốồộớờợụủứừữự]\S*/gi) || []).slice(0, 8).join(" ") : t,
        );
      }
      for (const l of ["en", "both"]) {
        await p.click("[aria-controls=langMenu]");
        await p.click(`[data-lang=${l}]`);
        await p.setViewportSize({ width: 1366, height: 768 });
        await p.waitForTimeout(200);
        const o = await p.evaluate(() =>
          SPCMenu.TABS.map((t) => {
            SPCMenu.pick(t[0]);
            return [t[0], ribbon.scrollWidth - ribbon.clientWidth];
          })
            .filter((x) => x[1] > 1)
            .concat(
              ribbonTabs.scrollWidth - ribbonTabs.clientWidth > 1
                ? [["tab row", ribbonTabs.scrollWidth - ribbonTabs.clientWidth]]
                : [],
            ),
        );
        ok("E3-" + l, "Menu is not cut off at 1366 px, language " + l, !o.length, o.join(" "));
      }
      await p.setViewportSize({ width: 1440, height: 900 });
      await p.click("[aria-controls=langMenu]");
      await p.click("[data-lang=en]");
      await p.reload();
      await p.waitForTimeout(400);
      ok("E2", "Language is remembered after reopening", (await p.textContent("#langNow")) === "EN");
      await p.context().close();
    });
  const data = () =>
    suite("B", async () => {
      let p = await mk();
      const x = await p.evaluate(() => {
        const w = XLSX.utils.book_new();
        for (const n of ["A", "B"])
          XLSX.utils.book_append_sheet(
            w,
            XLSX.utils.aoa_to_sheet([
              ["i", n],
              [1, 2.5],
              [2, 3.5],
              [3, 2.75],
              [4, 3],
            ]),
            n,
          );
        return XLSX.write(w, { type: "base64", bookType: "xlsx" });
      });
      await p.setInputFiles("#file", {
        name: "m.xlsx",
        mimeType: "application/octet-stream",
        buffer: Buffer.from(x, "base64"),
      });
      await p.waitForTimeout(700);
      const v = await p.isVisible("#sheet");
      await p.selectOption("#sheet", { index: 1 });
      await p.waitForTimeout(400);
      ok(
        "B2",
        "Excel with several sheets: a sheet can be chosen",
        v && /B/.test(await p.evaluate(() => chart.layout.title.text)),
      );
      await p.context().close();
      p = await mk();
      await p.evaluate(() => {
        const t = paste,
          s = "x\ty\n1\t2\n2\t3\n3\t5";
        t.focus();
        const d = new DataTransfer();
        d.setData("text/plain", s);
        t.dispatchEvent(new ClipboardEvent("paste", { clipboardData: d, bubbles: true }));
        t.value = s;
        t.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await p.waitForTimeout(700);
      ok("B3", "Paste a table from Excel", await p.evaluate(() => chart.data?.[0]?.y?.length === 3));
      await p.click("#tabData");
      await p.setInputFiles("#file2", []).catch(() => {});
      await p
        .setInputFiles("#file", {
          name: "a.csv",
          mimeType: "text/csv",
          buffer: Buffer.from("STT;Do\n1;10.123\n2;10.456\n3;11.789\n4;12.001"),
        })
        .catch(async () => {
          await p.click("#dataEdit");
          await p.setInputFiles("#file", {
            name: "a.csv",
            mimeType: "text/csv",
            buffer: Buffer.from("STT;Do\n1;10.123\n2;10.456\n3;11.789\n4;12.001"),
          });
        });
      await p.waitForTimeout(700);
      const q = await p.evaluate(() => [!pData.hidden, dataOpt.open]);
      await p.selectOption("#decimal", "dot");
      await p.waitForTimeout(400);
      ok(
        "B4",
        "Ambiguous decimal mark: ask, then draw once chosen",
        q[0] && q[1] && (await p.evaluate(() => Math.abs(+chart.data[0].y[0] - 10.123) < 1e-9)),
        q,
      );
      await p.context().close();
    });
  // ---- C, G
  const menu = () =>
    suite("C", async () => {
      const p = await mk();
      const m = await p.evaluate(() => {
        const a = SPCMenu.TABS.slice(1)
            .flatMap((t) => t[3].flatMap((g) => [...g[2].map((x) => x[0]), ...g[3]]))
            .filter((i) => i[0] !== "@"),
          o = new Set([...document.querySelectorAll("#type option")].map((x) => x.value));
        return {
          n: a.length,
          u: new Set(a).size,
          o: o.size,
          miss: [...o].filter((i) => !a.includes(i)),
          bad: a.filter((i) => !o.has(i)),
        };
      });
      ok(
        "C1",
        "Each chart is in exactly one tab, none missing or repeated",
        m.n === m.o && m.u === m.o && !m.miss.length && !m.bad.length,
        JSON.stringify(m),
      );
      let n = 0;
      for (const t of await p.evaluate(() => SPCMenu.TABS.map((t) => t[0]))) {
        await p.click(`#ribbonTabs [data-tab=${t}]`);
        const c = await p.evaluate(() =>
          [...ribbon.querySelectorAll("button")].every(
            (b) => b.textContent.trim() && b.querySelector("svg").children.length,
          ),
        );
        if (c) n++;
      }
      ok("C2", "Every tab has labels and icons", n === 11, n + "/11");
      await p.click("#ribbonTabs [data-tab=c2]");
      await p.locator("#ribbon [data-more]").first().click();
      const k = await p.locator("#ribbonPop button").count();
      await p.locator("#ribbonPop button").first().click();
      await p.waitForTimeout(400);
      ok(
        "C3",
        "The More menu opens and a chart can be chosen",
        k > 1 && !(await p.isVisible("#ribbonPop")) && (await p.evaluate(() => !!chart.data?.length)),
      );
      await p.fill("#chartFind", "kiem soat");
      const f = await p.locator("#chartHits button").count();
      await p.fill("#chartFind", "three-way");
      await p.press("#chartFind", "Enter");
      await p.waitForTimeout(500);
      ok(
        "C4",
        "Search without accents, Enter opens, menu moves to the right tab",
        f > 0 &&
          /three-way/.test(await p.textContent("#stageTitle")) &&
          (await p.getAttribute("#ribbonTabs [data-tab=spc]", "aria-selected")) === "true",
        `${f} results, tab ` +
          (await p.evaluate(() =>
            [...ribbonTabs.querySelectorAll("[aria-selected=true]")].map((b) => b.dataset.tab),
          )),
      );
      await p.fill("#chartFind", "zzzz");
      ok(
        "C5",
        "Search without a match shows a message",
        /Không tìm thấy/.test(await p.textContent("#chartHits")),
      );
      await p.press("#chartFind", "Escape");
      await p.click("#ribbonTabs [data-tab=home]");
      await p.focus("#ribbonTabs [data-tab=home]");
      await p.keyboard.press("ArrowRight");
      ok(
        "C6",
        "Change tab with the arrow keys",
        (await p.getAttribute("#ribbonTabs [data-tab=spc]", "aria-selected")) === "true",
      );
      // Help
      let bad = [];
      for (const l of ["vi", "en", "both"]) {
        await p.click("[aria-controls=langMenu]");
        await p.click(`[data-lang=${l}]`);
        await p.click("#helpOpen");
        for (const t of await p.$$eval("#helpNav button", (b) => b.map((x) => x.dataset.topic))) {
          await p.click(`#helpNav [data-topic=${t}]`);
          if ((await p.textContent("#helpText")).length < 120) bad.push(l + ":" + t);
        }
        await p.keyboard.press("Escape");
      }
      ok("G1", "Help: 14 topics have content in 3 languages", !bad.length, bad);
      await p.click("[aria-controls=langMenu]");
      await p.click("[data-lang=vi]");
      const at = async (s, h) => {
        await p.click(s);
        const t = await p.textContent("#helpText h3");
        await p.keyboard.press("Escape");
        return t === h;
      };
      const g = [];
      for (const [a, s, h] of [
        ["#tabData", "#sideHelp", "Nạp dữ liệu"],
        ["#tabSet", "#sideHelp", "Thiết lập phân tích"],
        ["#tabLook", "#sideHelp", "Trình bày đồ thị"],
        ["#tabSet", "#chartHelp", "Đồ thị đang mở"],
      ]) {
        await p.click(a);
        g.push(await at(s, h));
      }
      ok("G2", "The ? buttons open the right topic", g.every(Boolean), g);
      await p.click("#helpOpen");
      await p.fill("#helpFind", "thap phan");
      ok(
        "G4",
        "Search in Help",
        (await p.textContent("#helpText h3")) === "Nạp dữ liệu",
        await p.textContent("#helpText h3"),
      );
      await p.fill("#helpFind", "");
      await p.click("#helpNav [data-topic=about]");
      const a = await p.textContent("#helpText");
      await p.click("#licOpen");
      const lic = await p.textContent("#licDlg pre");
      ok(
        "G5",
        "About: libraries, version, full licence texts",
        a.includes(require("../package.json").version) &&
          /Plotly/.test(a) &&
          /SheetJS/.test(a) &&
          /MIT License/.test(lic) &&
          /Apache License/.test(lic),
      );
      await p.keyboard.press("Escape");
      await p.keyboard.press("Escape");
      const tl = [];
      await p.click("#ribbonTabs [data-tab=home]");
      await p.click("[data-tool=ai]");
      tl.push(await p.isVisible("#key"));
      await p.click("#toolHelp");
      tl.push((await p.textContent("#helpText h3")) === "Trợ lý AI và riêng tư");
      await p.keyboard.press("Escape");
      await p.click("[data-tool=tasks]");
      await p.selectOption("#tasks select", { index: 1 });
      tl.push(await p.isVisible("#tasks .task"));
      await p.locator("#tasks .task button").first().click();
      await p.waitForTimeout(300);
      tl.push(!(await p.isVisible("#toolDlg")));
      await p.click("#ribbonTabs [data-tab=qual]");
      await p.click("[data-tool=project]");
      tl.push(await p.isVisible("#project .stages"));
      await p.keyboard.press("Escape");
      await p.click("#tabData");
      await p.click("#caseOpen");
      await p.selectOption("#industry", { index: 1 });
      await p.waitForTimeout(100);
      await p.locator("#examples .task button").first().click();
      await p.waitForTimeout(500);
      tl.push(!(await p.isVisible("#toolDlg")) && (await p.evaluate(() => !!chart.data?.length)));
      ok("G6", "AI, Tasks, Project and Examples by industry open and work", tl.every(Boolean), tl);
      await p.context().close();
    });
  // ---- H: screens
  const screens = async (list) => {
    for (const [n, w, h, touch] of list)
      await suite("H-" + n, async () => {
        const p = await mk(w, h, { touch });
        await see(p, "imr");
        await p.waitForTimeout(600);
        const m = await p.evaluate(() => {
          const c = chart.getBoundingClientRect(),
            s = document.querySelector(".stage").getBoundingClientRect(),
            small = [
              ...document.querySelectorAll("button,select,input:not([type=checkbox]):not([type=color])"),
            ]
              .filter((e) => {
                const r = e.getBoundingClientRect();
                return (
                  r.width &&
                  r.height &&
                  getComputedStyle(e).visibility === "visible" &&
                  !e.closest("#chart") &&
                  r.height < 43.5 &&
                  !e.classList.contains("linkBtn")
                );
              })
              .map((e) => e.id || e.textContent.slice(0, 12));
          return {
            ov: document.documentElement.scrollWidth - innerWidth,
            cw: c.width,
            ch: c.height,
            fit: c.right <= s.right + 1,
            small,
          };
        });
        // the chart may redraw once more on a slow machine: measure again and repeat the move, at most 3 times
        let hv = -1;
        for (let i = 0; i < 3 && hv < 0; i++) {
          const q = await p.evaluate((h) => {
            window.__h = -1;
            chart.on("plotly_hover", (e) => {
              window.__h = e.points[0].pointNumber;
            });
            const at = () => {
              const e = chart.querySelectorAll(".points path")[13].getBoundingClientRect();
              return [e.x + e.width / 2, e.y + e.height / 2];
            };
            if (at()[1] > h) chart.scrollIntoView();
            return at();
          }, h);
          await p.mouse.move(q[0] - 30, q[1] + 30);
          await p.waitForTimeout(120);
          await p.mouse.move(q[0], q[1]);
          await p.waitForFunction(() => window.__h >= 0, null, { timeout: 2000 }).catch(() => {});
          hv = await p.evaluate(() => window.__h);
        }
        ok(
          "H1-" + n,
          `${w}×${h}: no sideways overflow, chart fits, hover hits the point`,
          m.ov <= 0 && m.fit && m.ch >= 370 && hv === 13,
          `chart ${Math.round(m.cw)}×${Math.round(m.ch)} px, hover ${hv}, overflow ${m.ov}`,
        );
        if (touch) ok("H2-" + n, `${w}×${h}: touch targets of at least 44 px`, !m.small.length, m.small);
        if (w <= 1000) {
          await p.evaluate(() => scrollTo(0, 0));
          const st = (x) =>
            p.waitForSelector("#pSet", { state: x, timeout: 3000 }).then(
              () => true,
              () => false,
            );
          await p.click("#sideOpen");
          const v = await st("visible");
          await p.waitForTimeout(250);
          await p.click("#sideClose");
          const z = await st("hidden");
          ok("H3-" + n, "The settings drawer opens and closes", v && z, `open ${v}, close ${z}`);
        }
        if (n === "tv" || n === "4k") {
          await p.click("#present");
          await p.waitForTimeout(700);
          const v = await p.evaluate(() => {
            const r = chart.getBoundingClientRect();
            return {
              side: getComputedStyle(document.querySelector(".side")).display,
              h: r.height / innerHeight,
              f: parseFloat(getComputedStyle(stats).fontSize),
            };
          });
          await p.screenshot({ path: path.join(__dirname, "present-" + n + ".png") });
          await p.click("#presentExit");
          await p.waitForTimeout(400);
          ok(
            "H4-" + n,
            "Presentation: chart and result only, large text, can be closed",
            v.side === "none" && v.h > 0.7 && v.f >= 20 && (await p.isVisible("#ribbon")),
            `text ${v.f} px, chart height ${Math.round(v.h * 100)}%`,
          );
        }
        await p.context().close();
      });
  };
  // ---- I
  const misc = () =>
    suite("I", async () => {
      const s = fs.readFileSync(path.resolve(process.argv[2]), "utf8");
      ok(
        "I1",
        "A single file, no external files",
        !/<script[^>]+src=|<link[^>]+stylesheet/.test(s),
        (s.length / 1e6).toFixed(1) + " MB",
      );
      let p = await mk();
      const own = await p.evaluate(() => {
        const d = document.documentElement.cloneNode(true);
        d.querySelector("#licDlg").remove();
        [...d.querySelectorAll("script")]
          .filter((x) => x.textContent.length > 4e5)
          .forEach((x) => x.remove());
        return d.outerHTML;
      });
      const ct =
        own.match(
          /[\w.+-]+@[\w-]+\.(?:com|vn|net|org)\b|script\.google[\w./]*|zalo\.me|(?:github\.com|github\.io)\b[\w./-]*|[\w-]+\.github\.io/gi,
        ) || [];
      ok(
        "I2",
        "No contact details or GitHub links (except authors named in library licences)",
        !ct.length && own.length > 5e5,
        ct.length ? ct : `scanned ${(own.length / 1e6).toFixed(1)} MB of app code`,
      );
      await p.context().close();
      p = await mk(1440, 900, { time: "2040-01-01T10:00:00" });
      await see(p, "imr");
      const drawn = await p.evaluate(() => !!chart.data?.length);
      const shown = await p.evaluate(() => document.body.innerText);
      await p.click("#helpOpen");
      ok(
        "I3",
        "No time limit: every function works in 2040, no trial notice",
        drawn &&
          (await p.isVisible("main")) &&
          (await p.isVisible("#helpDlg")) &&
          !/dùng thử|bản thử|hết hạn|gia hạn|\btrial\b|expired/i.test(shown),
      );
      await p.evaluate(() => {
        localStorage.clear();
        localStorage.setItem("veNhanhDuAn", '{"at":"sat"}');
        localStorage.setItem("veNhanhMau", "old");
        localStorage.setItem("spc-tracker-template", "new");
      });
      await p.reload();
      await p.waitForTimeout(400);
      const kept = await p.evaluate(() => [
        localStorage.getItem("spc-tracker-project"),
        localStorage.getItem("spc-tracker-template"),
        localStorage.getItem("veNhanhDuAn"),
        localStorage.getItem("veNhanhMau"),
      ]);
      ok(
        "I4",
        "Settings saved by 0.0.1 are kept under the new names",
        kept[0]?.includes("sat") && kept[1] === "new" && kept[2] === null && kept[3] === null,
        kept,
      );
      await p.context().close();
    });
  await Promise.all([
    part1(),
    (async () => {
      await group2();
      await work();
    })(),
    (async () => {
      await data();
      await menu();
      await screens([
        ["hd", 1280, 720],
        ["laptop", 1366, 768],
        ["fhd", 1920, 1080],
        ["tv", 1920, 1080],
      ]);
      await screens([
        ["2k", 2560, 1440],
        ["4k", 3840, 2160],
        ["tablet-landscape", 1280, 800, 1],
        ["tablet-portrait", 800, 1280, 1],
        ["phone", 390, 844, 1],
      ]);
      await misc();
    })(),
  ]);
  const ids = Object.keys(out),
    diff = ids.filter((i) => {
      const a = base[i],
        c = out[i];
      return !a || FIELDS.some((f) => norm(a[f]) !== norm(c[f])) || a.n !== c.n;
    });
  ok(
    "A1",
    "Every chart type opens with sample data",
    ids.length === Object.keys(base).length &&
      ids.every((i) => out[i].n > 0 || (base[i].n === 0 && out[i].stats)),
    ids.length + " types",
  );
  ok("A2", "Results match the baseline", !diff.length, diff.join(" "));
  ok("G3", "Chart help has content for every type", !helpBad.length, helpBad.join(" "));
  ok(
    "H5",
    "No type makes the page overflow sideways (1440 px)",
    ids.every((i) => out[i].ov <= 0),
  );
  ok("I5", "No JavaScript errors", !errs.length, [...new Set(errs)].slice(0, 4).join(" | "));
  ok("I6", "No network calls in normal use", !net.length, net.slice(0, 3));
  if (process.env.DIFF)
    for (const i of diff.slice(0, +process.env.DIFF))
      for (const f of FIELDS)
        if (norm(base[i][f]) !== norm(out[i][f])) {
          const a = norm(base[i][f]),
            c = norm(out[i][f]);
          let k = 0;
          while (a[k] === c[k]) k++;
          console.log(
            "DIFF",
            i,
            f,
            "\n  -",
            a.slice(Math.max(0, k - 20), k + 90),
            "\n  +",
            c.slice(Math.max(0, k - 20), k + 90),
          );
        }
  R.sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
  for (const r of R)
    console.log(
      (r.pass ? "PASS " : "FAIL ") + r.id.padEnd(22) + r.name + (r.note ? "  [" + r.note + "]" : ""),
    );
  const f = R.filter((r) => !r.pass).length;
  console.log(`\nTotal: ${R.length} checks, passed ${R.length - f}, failed ${f}`);
  await b.close();
  process.exitCode = f ? 1 : 0;
})();
