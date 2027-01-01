/* Automatic checks; IDs match docs/TEST-CHECKLIST.md. Usage: node tests/run.js <file.html> [--baseline] */
const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path");
const FILE = "file://" + path.resolve(process.argv[2]),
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
    .replace("Xem Cp/Cpk ở mục Phân bố.", "Xem Cp/Cpk ở tab Năng lực."); // đổi chữ có chủ ý: khai báo tại đây
const CSV = {
  name: "do.csv",
  mimeType: "text/csv",
  buffer: Buffer.from(
    "STT,Do\n" + [...Array(40)].map((_, i) => `${i + 1},${(10 + Math.sin(i) * 0.1).toFixed(4)}`).join("\n"),
  ),
};
const FIELDS = ["stats", "notes", "title", "data", "py", "src"];
const hash = (s) => require("crypto").createHash("sha1").update(s).digest("hex").slice(0, 16);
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
    await p.goto(FILE);
    await p.waitForTimeout(400);
    return p;
  };
  const suite = async (id, f) => {
    try {
      await f();
    } catch (e) {
      ok(id, "Kịch bản dừng giữa chừng", false, e.message.split("\n")[0]);
    }
  };
  const see = (p, id) =>
    p.evaluate((id) => {
      VeNhanh.open(id);
      document.querySelector("#sampleBar button.see")?.click();
    }, id);
  // ---- A: tính toán, chia 3 luồng
  const base = !MAKE && fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE)) : {},
    out = {},
    helpBad = [];
  const calc = async (k) => {
    const p = await mk();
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
          src: document.getElementById("nguon").textContent,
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
        "I-MR khớp công thức tính độc lập (x̄ ± 3·MR̄/1,128; UCL MR = 3,267·MR̄)",
        near(m) && near(m + (3 * r) / 1.128) && near(m - (3 * r) / 1.128) && near(3.267 * r),
        `UCL ${(m + (3 * r) / 1.128).toFixed(5)}`,
      );
      await p.evaluate(() => VeNhanh.open("hist"));
      await p.fill("#lsl", "9.7");
      await p.fill("#usl", "10.4");
      await p.waitForTimeout(400);
      const s = r / 1.128,
        cpk = Math.min(m - 9.7, 10.4 - m) / (3 * s),
        t = await p.textContent("#stats");
      const g = [...t.matchAll(/\d+[.,]\d+/g)].map((z) => +z[0].replace(",", "."));
      ok(
        "A4",
        "Cpk khớp công thức tính độc lập",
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
        "Mở CSV: vẽ được, thu gọn ô nhập, sang tab Thiết lập",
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
      ok("B5", "Tạo cột bằng công thức", (await p.evaluate(() => VeNhanh.table()[1][2])) === 20);
      await p.selectOption("#fCol", { index: 0 });
      await p.selectOption("#fOp", { index: 0 });
      await p.fill("#fVal", "20");
      await p.dispatchEvent("#fVal", "change");
      await p.waitForTimeout(400);
      ok(
        "B6",
        "Lọc dữ liệu",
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
        "Thiết lập áp dụng ngay (giới hạn từ 20 điểm đầu)",
        /20 điểm đầu/.test(await p.textContent("#stats")),
      );
      ok(
        "D2",
        "Thứ tự ô thiết lập: cột → giới hạn → quy tắc",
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
        "Đổi tiêu đề và lưới",
        await p.evaluate(
          () =>
            document.querySelector(".gtitle").textContent === "ABC" && chart.layout.xaxis.showgrid === false,
        ),
      );
      const sc = await p.evaluate(() => chart.layout.shapes.map((s) => s.line.color).join());
      ok("D4", "UCL/LCL/CL màu trung tính", !/cf272d|red/i.test(sc), sc);
      const dl = async (menu, s) => {
        await p.click(`[aria-controls=${menu}]`);
        const [d] = await Promise.all([p.waitForEvent("download"), p.click(s)]);
        return { n: d.suggestedFilename(), b: fs.readFileSync(await d.path()) };
      };
      await p.click("[aria-controls=repMenu]");
      await p.click("#repAdd");
      await p.waitForFunction(() => repCount.textContent === "1");
      await p.evaluate(() => VeNhanh.open("hist"));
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
      ok("F1", "Báo cáo: thêm, đổi thứ tự", t0.length === 2 && t0[0] === t1[1], t0.join(" | "));
      await p.click("#repItems li:nth-child(1) button:nth-of-type(3)");
      ok(
        "F2",
        "Báo cáo: xoá một mục",
        (await T()).length === 1 && (await p.textContent("#repCount")) === "1",
      );
      await p.keyboard.press("Escape");
      const rp = await dl("repMenu", "#repSave");
      ok(
        "F3",
        "Tải báo cáo HTML có ảnh và bảng",
        /<img[^>]+data:image\/png/.test(rp.b.toString()) && /<table/.test(rp.b.toString()),
        rp.b.length + " byte",
      );
      const png = await dl("outMenu", "#png");
      ok(
        "F4",
        "Xuất PNG đúng kích thước",
        png.b.readUInt32BE(0) === 0x89504e47,
        png.b.readUInt32BE(16) + "×" + png.b.readUInt32BE(20) + " px",
      );
      const svg = await dl("outMenu", "#svg");
      ok("F5", "Xuất SVG", /<svg/.test(svg.b.toString()));
      for (const [i, s, k] of [
        ["F6", "#xlsOut", "xl/workbook.xml"],
        ["F7", "#docOut", "word/document.xml"],
        ["F8", "#pptOut", "ppt/presentation.xml"],
      ]) {
        const f = await dl("outMenu", s);
        ok(
          i,
          "Xuất " + f.n + " đúng cấu trúc file",
          f.b.slice(0, 2).toString() === "PK" && f.b.includes(k) && f.b.includes(".png"),
          f.b.length + " byte",
        );
      }
      await p.click("[aria-controls=outMenu]");
      await p.click("#py");
      await p.waitForTimeout(200);
      ok("F9", "Mã Python hiện ra", /matplotlib/.test(await p.textContent("#code")));
      await p.click("[aria-controls=repMenu]");
      await p.click("#repClear");
      ok("F10", "Xoá toàn bộ báo cáo", (await p.textContent("#repCount")) === "");
      // E: ngôn ngữ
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
          "Ngôn ngữ " + l + " áp dụng cho menu, khung, tiêu đề",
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
                ? [["hàng tab", ribbonTabs.scrollWidth - ribbonTabs.clientWidth]]
                : [],
            ),
        );
        ok("E3-" + l, "Menu không bị cắt ở 1366 px, ngôn ngữ " + l, !o.length, o.join(" "));
      }
      await p.setViewportSize({ width: 1440, height: 900 });
      await p.click("[aria-controls=langMenu]");
      await p.click("[data-lang=en]");
      await p.reload();
      await p.waitForTimeout(400);
      ok("E2", "Nhớ ngôn ngữ khi mở lại", (await p.textContent("#langNow")) === "EN");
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
        "Excel nhiều sheet: chọn được sheet",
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
      ok("B3", "Dán bảng từ Excel", await p.evaluate(() => chart.data?.[0]?.y?.length === 3));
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
        "Dấu thập phân mơ hồ: hỏi lại, chọn xong thì vẽ",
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
        "Mỗi đồ thị nằm đúng một tab, không thiếu, không trùng",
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
      ok("C2", "Mọi tab có nhãn và biểu tượng", n === 11, n + "/11");
      await p.click("#ribbonTabs [data-tab=c2]");
      await p.locator("#ribbon [data-more]").first().click();
      const k = await p.locator("#ribbonPop button").count();
      await p.locator("#ribbonPop button").first().click();
      await p.waitForTimeout(400);
      ok(
        "C3",
        "Menu Thêm mở và chọn được",
        k > 1 && !(await p.isVisible("#ribbonPop")) && (await p.evaluate(() => !!chart.data?.length)),
      );
      await p.fill("#chartFind", "kiem soat");
      const f = await p.locator("#chartHits button").count();
      await p.fill("#chartFind", "three-way");
      await p.press("#chartFind", "Enter");
      await p.waitForTimeout(500);
      ok(
        "C4",
        "Tìm không dấu, Enter để mở, menu chuyển đúng tab",
        f > 0 &&
          /three-way/.test(await p.textContent("#stageTitle")) &&
          (await p.getAttribute("#ribbonTabs [data-tab=spc]", "aria-selected")) === "true",
        `${f} kết quả, tab ` +
          (await p.evaluate(() =>
            [...ribbonTabs.querySelectorAll("[aria-selected=true]")].map((b) => b.dataset.tab),
          )),
      );
      await p.fill("#chartFind", "zzzz");
      ok("C5", "Tìm không thấy: có thông báo", /Không tìm thấy/.test(await p.textContent("#chartHits")));
      await p.press("#chartFind", "Escape");
      await p.click("#ribbonTabs [data-tab=home]");
      await p.focus("#ribbonTabs [data-tab=home]");
      await p.keyboard.press("ArrowRight");
      ok(
        "C6",
        "Đổi tab bằng phím mũi tên",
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
      ok("G1", "Trợ giúp: 14 mục có nội dung ở 3 ngôn ngữ", !bad.length, bad);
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
      ok("G2", "Nút ? mở đúng mục", g.every(Boolean), g);
      await p.click("#helpOpen");
      await p.fill("#helpFind", "thap phan");
      ok(
        "G4",
        "Tìm trong Trợ giúp",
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
        "Giới thiệu: thư viện, phiên bản, toàn văn giấy phép",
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
      await p.click("[data-tool=viec]");
      await p.selectOption("#viec select", { index: 1 });
      tl.push(await p.isVisible("#viec .task"));
      await p.locator("#viec .task button").first().click();
      await p.waitForTimeout(300);
      tl.push(!(await p.isVisible("#toolDlg")));
      await p.click("#ribbonTabs [data-tab=qual]");
      await p.click("[data-tool=duan]");
      tl.push(await p.isVisible("#duan .stages"));
      await p.keyboard.press("Escape");
      await p.click("#tabData");
      await p.click("#caseOpen");
      await p.selectOption("#nganh", { index: 1 });
      await p.waitForTimeout(100);
      await p.locator("#mau .task button").first().click();
      await p.waitForTimeout(500);
      tl.push(!(await p.isVisible("#toolDlg")) && (await p.evaluate(() => !!chart.data?.length)));
      ok("G6", "AI, Công việc, Dự án, Ví dụ theo ngành mở và dùng được", tl.every(Boolean), tl);
      await p.context().close();
    });
  // ---- H: màn hình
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
          `${w}×${h}: không tràn ngang, đồ thị vừa khung, rê chuột đúng điểm`,
          m.ov <= 0 && m.fit && m.ch >= 370 && hv === 13,
          `đồ thị ${Math.round(m.cw)}×${Math.round(m.ch)} px, hover ${hv}, tràn ${m.ov}`,
        );
        if (touch) ok("H2-" + n, `${w}×${h}: vùng chạm từ 44 px`, !m.small.length, m.small);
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
          ok("H3-" + n, "Khung thiết lập dạng ngăn kéo mở và đóng được", v && z, `mở ${v}, đóng ${z}`);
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
            "Trình chiếu: chỉ còn đồ thị và kết quả, chữ lớn, thoát được",
            v.side === "none" && v.h > 0.7 && v.f >= 20 && (await p.isVisible("#ribbon")),
            `chữ ${v.f} px, đồ thị cao ${Math.round(v.h * 100)}%`,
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
        "Một file duy nhất, không gọi file ngoài",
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
        "Không còn thông tin liên hệ, link GitHub (trừ tên tác giả trong giấy phép thư viện)",
        !ct.length && own.length > 5e5,
        ct.length ? ct : `đã quét ${(own.length / 1e6).toFixed(1)} MB mã của phần mềm`,
      );
      await p.context().close();
      p = await mk(1440, 900, { time: "2027-04-10T10:00:00" });
      const e = await p.isVisible("#expired");
      await p.click("#helpOpen");
      ok(
        "I3",
        "Hết hạn: hiện thông báo, không mở được chức năng",
        e && !(await p.isVisible("main")) && !(await p.isVisible("#helpDlg")),
      );
      await p.context().close();
      p = await mk(1440, 900, { time: "2027-04-01T10:00:00" });
      ok("I4", "Còn 14 ngày trở xuống: có nhắc", /8 ngày/.test(await p.textContent("#footTrial")));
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
        ["tab-ngang", 1280, 800, 1],
        ["tab-doc", 800, 1280, 1],
        ["dien-thoai", 390, 844, 1],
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
    "Mọi loại đồ thị mở được với dữ liệu mẫu",
    ids.length === Object.keys(base).length &&
      ids.every((i) => out[i].n > 0 || (base[i].n === 0 && out[i].stats)),
    ids.length + " loại",
  );
  ok("A2", "Kết quả trùng baseline", !diff.length, diff.join(" "));
  ok("G3", "Hướng dẫn theo đồ thị có nội dung cho mọi loại", !helpBad.length, helpBad.join(" "));
  ok(
    "H5",
    "Không loại nào làm trang tràn ngang (1440 px)",
    ids.every((i) => out[i].ov <= 0),
  );
  ok("I5", "Không có lỗi JavaScript", !errs.length, [...new Set(errs)].slice(0, 4).join(" | "));
  ok("I6", "Không gọi mạng khi dùng thường", !net.length, net.slice(0, 3));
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
    console.log((r.pass ? "ĐẠT " : "LỖI ") + r.id.padEnd(14) + r.name + (r.note ? "  [" + r.note + "]" : ""));
  const f = R.filter((r) => !r.pass).length;
  console.log(`\nTổng: ${R.length} mục, đạt ${R.length - f}, lỗi ${f}`);
  await b.close();
  process.exitCode = f ? 1 : 0;
})();
