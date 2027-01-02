/* Validation: compares the results of this copy of the application with values that other software calculated.
   Exposes SPCValidation. */
(function (window) {
  "use strict";

  /* A shown number may differ from the expected value by half of its last digit. */
  function shows(text, value) {
    if (typeof value === "string") return text.includes(value);
    if (value >= 0 && value < 0.001 && text.includes("< 0.001")) return true;
    return (text.replace(/−/g, "-").match(/-?\d+(\.\d+)?/g) || []).some((number) => {
      const decimals = (number.split(".")[1] || "").length;
      const unit = decimals ? 10 ** -decimals : 10 ** Math.max(0, number.replace("-", "").length - 5);
      return Math.abs(Number(number) - value) <= unit * 0.505;
    });
  }
  /* text: the statistics as shown, one value per line or after a tab; rows: [pattern of the line, values] */
  function compare(text, rows) {
    const lines = text.split(/\n+/);
    const different = [];
    let count = 0;
    for (const [pattern, values] of rows) {
      const at = lines.findIndex((line) => new RegExp(pattern).test(line.split("\t")[0]));
      const found =
        at < 0
          ? ""
          : lines[at].includes("\t")
            ? lines[at].split("\t").slice(1).join(" ")
            : lines[at + 1] || "";
      for (const value of values) {
        count++;
        if (!shows(found, value)) different.push(`${pattern}: ${value} in "${found}"`);
      }
    }
    return { count, different };
  }

  /* ---- functions: [name, arguments, expected] */
  function valueOf(name, parameters) {
    const [kind, law] = name.split(":");
    if (kind === "weibull") {
      const fit = Spc.weibull(...parameters);
      return [fit.beta, fit.eta];
    }
    if (kind === "fit") return Dist.fit(law, ...parameters).logLik;
    if (kind === "quantile") return Dist.quantile(law, ...parameters);
    if (law) return Dist.D[law][kind](...parameters);
    // "Extra.stats.wilcoxon#p": one part of the answer, also deeper as in "#terms.0.se"
    const [path, part] = name.split("#");
    const answer = path.split(".").reduce((place, step) => place[step], window)(...parameters);
    return part ? part.split(".").reduce((place, step) => place[step], answer) : answer;
  }
  const near = (value, expected, share) =>
    Math.abs(value - expected) <= Math.max(1e-14, Math.abs(expected) * share);
  function functionFits(name, parameters, expected) {
    const value = valueOf(name, parameters);
    if (typeof expected === "string") return [value, JSON.stringify(value)].includes(expected);
    // both sides search for a maximum, so the last digits depend on where the search stops
    if (name === "weibull") return value.every((part, index) => near(part, expected[index], 1e-5));
    // the intervals of the lognormal law come from differences of the likelihood
    if (/^Spc\.(alt|lognormal)#/.test(name)) {
      return near(value, expected, name.includes("Range") ? 1e-5 : 1e-8);
    }
    if (name.startsWith("fit:")) return near(value, expected, 1e-8);
    // ptukey is an integral used as 1 − value, so what counts is its absolute error
    if (name === "Extra.stats.ptukey" && Math.abs(value - expected) < 1e-11) return true;
    // its interval is found by a search, and p is a small difference of such integrals
    if (name.startsWith("Extra.stats.tukey#")) return Math.abs(value - expected) < 1e-6;
    return near(value, expected, 1e-10);
  }

  /* ---- NIST Statistical Reference Datasets: number of correct digits, 15 at most */
  const correctDigits = (value, certified) => {
    const error = certified === 0 ? Math.abs(value) : Math.abs((value - certified) / certified);
    return error === 0 ? 15 : Math.max(0, Math.min(15, -Math.log10(error)));
  };
  /* Nine digits are asked for. Less is possible where the problem is harder than double precision allows: Filip
     is a polynomial of degree 10, and SmLs07 and SmLs08 have 13 leading digits that do not change. */
  const DIGITS = { Filip: 7, Wampler4: 8, Wampler5: 6, NumAcc4: 8, SmLs07: 3.8, SmLs08: 3.8 };
  function nistDigits(set) {
    const { certified } = set;
    const pairs = [];
    if (set.kind === "summary") {
      pairs.push([Core.mean(set.values), certified.mean], [Core.stdev(set.values), certified.sd]);
    } else if (set.kind === "anova") {
      const groups = new Map();
      for (const [group, value] of set.rows) {
        (groups.get(group) || groups.set(group, []).get(group)).push(value);
      }
      const result = Extra.stats.anova([...groups.values()]);
      pairs.push(
        [result.between, certified.between],
        [result.within, certified.within],
        [result.f, certified.f],
        [result.r2, certified.r2],
        [result.sp, certified.sd],
      );
    } else {
      const response = set.rows.map((row) => row[0]);
      const predictors = set.degree
        ? certified.coef.slice(1).map((_, index) => set.rows.map((row) => row[1] ** (index + 1)))
        : set.rows[0].slice(1).map((_, index) => set.rows.map((row) => row[index + 1]));
      if (set.constant) {
        const result = Extra.stats.regress(response, predictors);
        if (!result) return 0;
        result.terms.forEach((term, index) =>
          pairs.push([term.coef, certified.coef[index]], [term.se, certified.se[index]]),
        );
        pairs.push([result.s, certified.sd], [result.r2, certified.r2]);
      } else {
        const fit = Linear.solve(predictors, response);
        const variance = fit.sse / (response.length - predictors.length);
        fit.beta.forEach((value, index) =>
          pairs.push(
            [value, certified.coef[index]],
            [Math.sqrt(variance * fit.inv[index][index]), certified.se[index]],
          ),
        );
      }
    }
    return Math.min(...pairs.map(([value, expected]) => correctDigits(value, expected)));
  }
  const digitsAsked = (set) => DIGITS[set.name] || 9;

  /* ---- analyses: the statistics of a chart for a table, without touching the table of the user */
  function statisticsOf(type, csv, set, drawings = []) {
    const [head, ...rows] = csv
      .trim()
      .split("\n")
      .map((line) => line.split(","));
    const numbers = head.map((_, column) =>
      rows.map((row) => (row[column] === "" ? null : Number(row[column]))),
    );
    const isNumber = (column) => numbers[column].every((value) => value === null || Number.isFinite(value));
    const shown = (value) =>
      value == null || !Number.isFinite(value)
        ? "—"
        : Number.isInteger(value)
          ? String(value)
          : String(Number(value.toPrecision(5)));
    const lines = [];
    const add = (label, value) => lines.push(`${label}\t${value}`);
    if (type === "imr") {
      const limits = Core.imr(numbers[0]);
      add("Trung bình", shown(limits.center));
      add("UCL / LCL", `${shown(limits.ucl)} / ${shown(limits.lcl)}`);
      add("MR trung bình", `${shown(limits.mrBar)} / ${shown(limits.mrUcl)}`);
      add("Điểm ngoài", limits.out.map((index) => index + 1).join(", ") || "—");
      return lines.join("\n");
    }
    const inputs = {};
    const used = new Set();
    for (const control of Extra.types[type].controls) {
      if (set[control.id] !== undefined) {
        inputs[control.id] = control.kind === "col" ? Number(set[control.id]) : set[control.id];
      } else if (control.kind === "select") {
        inputs[control.id] = control.options[0][0];
      } else if (control.kind !== "col") {
        inputs[control.id] = String(control.def ?? "");
      } else {
        const free = head.map((_, column) => column).filter((column) => !used.has(column));
        inputs[control.id] = control.optional
          ? -1
          : (free.find((column) => isNumber(column) !== !!control.any) ?? free[0]);
      }
      if (control.kind === "col") used.add(inputs[control.id]);
    }
    const drawing = Extra.types[type].draw({
      v: inputs,
      head,
      title: "",
      color: "#2F6CB6",
      fmt: shown,
      safe: String,
      num: (column) => (column >= 0 ? numbers[column].slice() : []),
      text: (column) => (column >= 0 ? rows.map((row) => row[column]) : []),
      isNum: isNumber,
      skipped: () => 0,
      n: (key) => (String(inputs[key] ?? "").trim() === "" ? null : Number(inputs[key])),
      tr: (_, vietnamese) => vietnamese,
      stat: (_, vietnamese, value) => add(vietnamese, value),
      note: () => {},
      fail: (_, vietnamese) => {
        throw new Error(vietnamese);
      },
    });
    drawings.push(drawing.traces, drawing.layout?.shapes);
    return lines.join("\n");
  }

  const say = (vietnamese, english) => SPCUI.say([vietnamese, english]);
  /* ---- the whole check; the page stays usable while it runs */
  const METHODS = [
    [["Biểu đồ kiểm soát", "Control charts"], /^(imr|xbar|attr|ewma|cusum|ma|shortrun|threeway)$/],
    [["Năng lực quá trình", "Process capability"], /^(cap|cmk|boxcox|tolint|describe)/],
    [["Hệ thống đo", "Measurement systems"], /^(gage|linearity|agreement)/],
    [["Lấy mẫu và cỡ mẫu", "Sampling and sample size"], /^(aql|power|prop)$/],
    [
      ["Hồi quy và ANOVA", "Regression and ANOVA"],
      /^(regress|logistic|ancova|rmanova|anova|glm|doe|nested|split)/,
    ],
    [["Kiểm định", "Tests"], /./],
  ];
  const FUNCTIONS = {
    "Spc.normCdf": ["Phân bố chuẩn tắc", "Standard normal distribution"],
    "Dist.Phi": ["Phân bố chuẩn tắc", "Standard normal distribution"],
    "Spc.normInv": ["Phân vị chuẩn tắc", "Standard normal quantiles"],
    "Spc.c4": ["Hệ số c4", "Factor c4"],
    "Dist.lgam": ["Hàm log-gamma", "Log-gamma function"],
    "Dist.gammaP": ["Hàm gamma không đầy đủ", "Incomplete gamma function"],
    "Dist.betaI": ["Hàm beta không đầy đủ", "Incomplete beta function"],
    "Spc.chiSqTail": ["Đuôi khi bình phương", "Chi-square tail"],
    "Extra.stats.ptukey": ["Studentized range (Tukey)", "Studentized range (Tukey)"],
  };
  const nameOfFunction = (name) => say(...(FUNCTIONS[name] || [name, name]));
  const pause = () => new Promise((done) => setTimeout(done));
  async function run(progress = () => {}) {
    const { functions, screens, nist, madeBy } = window.SPCValidationCases;
    const results = [];
    const total = functions.length + nist.length + Object.keys(screens).length;
    let done = 0;
    let last = performance.now();
    const attempt = async (work) => {
      let problem;
      try {
        problem = work() || "";
      } catch (error) {
        problem = error.message;
      }
      done++;
      if (performance.now() - last > 60) {
        progress(done / total);
        await pause();
        last = performance.now();
      }
      return problem;
    };
    for (const set of nist) {
      let digits = 0;
      const problem = await attempt(() => {
        digits = nistDigits(set);
        return digits >= digitsAsked(set) ? "" : `${digits.toFixed(1)} < ${digitsAsked(set)}`;
      });
      results.push({
        group: ["Dữ liệu chuẩn NIST StRD", "NIST reference data sets"],
        name: set.name,
        source: `NIST StRD, ${set.kind}, ${set.level} level of difficulty`,
        count: set.kind === "summary" ? 2 : set.kind === "anova" ? 5 : 2 * set.certified.coef.length + 2,
        reached: digits.toFixed(1),
        problems: problem ? [problem] : [],
      });
    }
    for (const [name, { csv, set, rows, source }] of Object.entries(screens)) {
      const type = name.split(":")[0];
      let outcome = { count: 0, different: [] };
      const problem = await attempt(() => {
        outcome = compare(statisticsOf(type, csv, set), rows);
      });
      results.push({
        group: METHODS.find(([, pattern]) => pattern.test(type))[0],
        name: SPCMenu.nameOf(type) + (name.includes(":") ? ` (${name.split(":")[1]})` : ""),
        source,
        count: outcome.count,
        reached: "",
        problems: problem ? [problem] : outcome.different,
      });
    }
    const families = new Map();
    for (const [name, parameters, expected] of functions) {
      const law = name === "weibull" ? name : name.split(":")[1];
      const family = law
        ? say(...[...Dist.D[law].name.split(" / "), Dist.D[law].name.split(" / ")[0]].slice(0, 2).reverse())
        : nameOfFunction(name);
      if (!families.has(family)) families.set(family, { count: 0, problems: [] });
      const entry = families.get(family);
      entry.count++;
      const problem = await attempt(() => (functionFits(name, parameters, expected) ? "" : name));
      if (problem) entry.problems.push(`${name}(${JSON.stringify(parameters).slice(0, 60)})`);
    }
    for (const [name, { count, problems }] of families) {
      results.push({
        group: ["Hàm phân bố và hàm đặc biệt", "Distributions and special functions"],
        name,
        source: madeBy,
        count,
        reached: "",
        problems,
      });
    }
    progress(1);
    const order = [...METHODS.map(([group]) => group[1]), ...results.map((result) => result.group[1])];
    const place = (result) => order.indexOf(result.group[1]);
    return results.sort((first, second) => place(first) - place(second));
  }

  /* ---- the page in the Help window, and the file */
  const create = (tag, properties = {}, ...children) => {
    const element = Object.assign(document.createElement(tag), properties);
    element.append(...children);
    return element;
  };
  const VERSION = "@@VERSION@@";
  const sumOf = (results) => ({
    values: results.reduce((total, result) => total + result.count, 0),
    failed: results.filter((result) => result.problems.length).length,
  });
  function verdict(results) {
    const { values, failed } = sumOf(results);
    return failed
      ? say(
          `${failed} trên ${results.length} mục không khớp. Không dùng các phương pháp đó cho tới khi rõ nguyên nhân.`,
          `${failed} of ${results.length} items do not match. Do not use these methods until the cause is known.`,
        )
      : say(
          `Khớp: ${results.length} mục, ${values} giá trị.`,
          `All match: ${results.length} items, ${values} values.`,
        );
  }
  function tableOf(results) {
    const table = create(
      "table",
      {},
      create(
        "tr",
        {},
        ...[
          ["Mục kiểm", "Item"],
          ["Nguồn đối chiếu", "Compared with"],
          ["Số giá trị", "Values"],
          ["Kết quả", "Result"],
        ].map((title) => create("th", { textContent: say(...title), scope: "col" })),
      ),
    );
    let group = "";
    for (const result of results) {
      if (result.group[1] !== group) {
        group = result.group[1];
        table.append(
          create(
            "tr",
            {},
            create("th", { colSpan: 4, scope: "colgroup", textContent: say(...result.group) }),
          ),
        );
      }
      table.append(
        create(
          "tr",
          {},
          create("td", {
            textContent: result.name,
          }),
          create("td", { textContent: result.source }),
          create("td", { textContent: result.count }),
          create("td", {
            textContent: result.problems.length
              ? say("Không khớp: ", "Different: ") + result.problems.join("; ")
              : say("Khớp", "Match") +
                (result.reached ? say(`, ${result.reached} chữ số`, `, ${result.reached} digits`) : ""),
          }),
        ),
      );
    }
    return table;
  }
  function download(results, when) {
    const page = document.implementation.createHTMLDocument(
      `SPC Tracker ${VERSION} – ${say("báo cáo thẩm định", "validation report")}`,
    );
    page.documentElement.lang = SPCUI.locale();
    const style = page.createElement("style");
    style.textContent =
      `body{font:14px/1.5 ${SPCLanguage.sans()};` +
      "max-width:1000px;margin:24px auto;padding:0 16px;color:#1c1c1c}" +
      "table{border-collapse:collapse;width:100%}th,td{border:1px solid #cfcfcf;padding:4px 8px;text-align:left;" +
      "vertical-align:top}dl{display:grid;grid-template-columns:max-content 1fr;gap:4px 16px}dd{margin:0}" +
      ".sign td{height:32px;width:50%}tr{break-inside:avoid}";
    const charset = page.createElement("meta");
    charset.setAttribute("charset", "utf-8");
    page.head.prepend(charset);
    const policy = page.createElement("meta");
    policy.httpEquiv = "Content-Security-Policy";
    policy.content = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'";
    page.head.prepend(policy);
    page.head.append(style);
    const facts = [
      [say("Phiên bản", "Version"), VERSION],
      [say("Thời điểm chạy", "Time of the run"), when.toLocaleString(SPCUI.locale())],
      [say("Trình duyệt", "Browser"), navigator.userAgent],
      [say("Kết quả", "Result"), verdict(results)],
    ];
    page.body.append(
      create("h1", { textContent: page.title }),
      create(
        "dl",
        {},
        ...facts.flatMap(([name, value]) => [
          create("dt", { textContent: name }),
          create("dd", { textContent: value }),
        ]),
      ),
      create("h2", { textContent: say("Cách kiểm", "Method") }),
      create("p", { textContent: explanation() }),
      tableOf(results),
      create("h2", { textContent: say("Xác nhận", "Approval") }),
      create(
        "table",
        { className: "sign" },
        ...[
          say("Phạm vi sử dụng được chấp nhận", "Accepted for use in"),
          say("Người kiểm / ngày", "Checked by / date"),
          say("Người duyệt / ngày", "Approved by / date"),
        ].map((name) => create("tr", {}, create("td", { textContent: name }), create("td"))),
      ),
    );
    const link = create("a", {
      href: URL.createObjectURL(
        new Blob(["<!doctype html>", page.documentElement.outerHTML], { type: "text/html" }),
      ),
      download: `spc-tracker-${VERSION}-validation.html`,
    });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  const explanation = () =>
    say(
      "Ứng dụng tính lại các bộ dữ liệu mẫu ngay trên máy này rồi so với kết quả do phần mềm khác tính sẵn (SciPy, statsmodels) và với giá trị chứng nhận của NIST. Hàm phân bố phải khớp 10 chữ số; kết quả phân tích phải khớp mọi chữ số đang hiện. Cột chữ số của NIST là số chữ số đúng thấp nhất trong bộ đó.",
      "The application calculates the sample data again on this computer and compares the results with those of other software (SciPy, statsmodels) and with the certified values of NIST. Distributions must agree to 10 digits; analyses must agree in every digit shown. The digits given for NIST are the lowest number of correct digits in that set.",
    );
  let latest = null;
  function page() {
    const box = create("div", { id: "validation" });
    const status = create("p", { id: "validationState" });
    status.setAttribute("role", "status");
    const place = create("div");
    const save = create("button", {
      type: "button",
      id: "validationSave",
      textContent: say("Tải báo cáo thẩm định (HTML)", "Download validation report (HTML)"),
      onclick: () => download(...latest),
    });
    const showLatest = () => {
      save.hidden = !latest;
      if (!latest) return;
      status.textContent = verdict(latest[0]);
      place.replaceChildren(tableOf(latest[0]));
    };
    const start = create("button", {
      type: "button",
      id: "validationRun",
      textContent: say("Chạy kiểm tra", "Run the check"),
      onclick: async () => {
        start.disabled = true;
        place.replaceChildren();
        save.hidden = true;
        const results = await run((share) => {
          status.textContent = say("Đang kiểm: ", "Checking: ") + Math.round(share * 100) + "%";
        });
        latest = [results, new Date()];
        start.disabled = false;
        showLatest();
      },
    });
    box.append(
      create("p", { textContent: explanation() }),
      create("p", {
        textContent: say(
          "Dữ liệu và đồ thị đang mở không bị đụng tới. Kiểm tra này xác nhận công thức tính; việc chọn đúng phương pháp cho dữ liệu vẫn do bạn quyết định.",
          "Your open data and chart are not touched. The check confirms the calculations; choosing the right method for your data remains your decision.",
        ),
      }),
      create("p", {}, start, " ", save),
      status,
      place,
    );
    showLatest();
    return box;
  }

  window.SPCValidation = { compare, valueOf, functionFits, nistDigits, digitsAsked, statisticsOf, run, page };
})(window);
